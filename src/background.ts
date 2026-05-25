let interval: any = null;

// Initial state
let state = {
  isActive: false,
  timeLeft: 25 * 60,
  mode: 'focus', // 'focus', 'short_break', 'long_break'
  focusDuration: 25 * 60,
  breakDuration: 5 * 60,
  waterDuration: 20 * 60,
  waterTimeLeft: 20 * 60,
};

// Initialize state from storage
chrome.storage.local.get(['timerState'], (result: any) => {
  if (result.timerState) {
    state = { ...state, ...result.timerState };
    if (state.isActive) {
      startTimer();
    }
  }
  updateBadge();
});

const saveState = () => {
  chrome.storage.local.set({ timerState: state });
  // Broadcast to all active tabs (for content scripts)
  chrome.tabs.query({}, (tabs: any[]) => {
    tabs.forEach((tab: any) => {
      if (tab.id) {
        chrome.tabs.sendMessage(tab.id, { type: 'TIMER_SYNC', state }).catch(() => {});
      }
    });
  });
};

const formatTime = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
};

const updateBadge = () => {
  if (state.isActive) {
    chrome.action.setBadgeText({ text: formatTime(state.timeLeft) });
    chrome.action.setBadgeBackgroundColor({ color: state.mode === 'focus' ? '#4edea3' : '#4e9ede' });
  } else {
    chrome.action.setBadgeText({ text: '' });
  }
};

const tick = () => {
  if (!state.isActive) return;

  // Water timer
  if (state.waterTimeLeft > 0) {
    state.waterTimeLeft--;
  } else {
    chrome.tabs.query({}, (tabs: any[]) => {
      tabs.forEach((tab: any) => {
        if (tab.id) chrome.tabs.sendMessage(tab.id, { type: 'SHOW_HYDRATION_MSG' }).catch(() => {});
      });
    });
    state.waterTimeLeft = state.waterDuration;
  }

  // Main timer
  if (state.timeLeft > 0) {
    state.timeLeft--;
  } else {
    // Timer finished
    state.isActive = false;
    clearInterval(interval);
    
    // Broadcast session complete to all tabs so they can show the modal
    chrome.tabs.query({}, (tabs: any[]) => {
      tabs.forEach((tab: any) => {
        if (tab.id) chrome.tabs.sendMessage(tab.id, { type: 'SHOW_SESSION_COMPLETE' }).catch(() => {});
      });
    });
  }

  updateBadge();
  saveState();
};

const startTimer = () => {
  if (!state.isActive) {
    state.isActive = true;
    interval = setInterval(tick, 1000);
    saveState();
  }
};

const pauseTimer = () => {
  state.isActive = false;
  clearInterval(interval);
  updateBadge();
  saveState();
};

const resetTimer = (mode: string) => {
  state.mode = mode;
  state.isActive = false;
  state.timeLeft = mode === 'focus' ? state.focusDuration : state.breakDuration;
  clearInterval(interval);
  updateBadge();
  saveState();
};

chrome.runtime.onMessage.addListener((request: any, _sender: any, sendResponse: any) => {
  switch (request.type) {
    case 'START_TIMER':
      startTimer();
      break;
    case 'PAUSE_TIMER':
      pauseTimer();
      break;
    case 'SET_MODE':
      resetTimer(request.mode);
      break;
    case 'UPDATE_SETTINGS':
      state.focusDuration = request.focusDuration;
      state.breakDuration = request.breakDuration;
      state.waterDuration = request.waterDuration;
      if (!state.isActive) {
        state.timeLeft = state.mode === 'focus' ? state.focusDuration : state.breakDuration;
        state.waterTimeLeft = state.waterDuration;
      }
      saveState();
      break;
    case 'RESOLVE_PROMPT':
      if (request.action === 'short_break') {
        state.mode = 'break';
        state.timeLeft = state.breakDuration;
        startTimer();
      } else if (request.action === 'long_break') {
        state.mode = 'focus';
        state.timeLeft = state.focusDuration;
        pauseTimer();
      } else if (request.action === 'skip' || request.action === 'start_focus') {
        state.mode = 'focus';
        state.timeLeft = state.focusDuration;
        startTimer();
      }
      // Broadcast transition to all tabs so automations can run
      chrome.tabs.query({}, (tabs: any[]) => {
        tabs.forEach((tab: any) => {
          if (tab.id) chrome.tabs.sendMessage(tab.id, { type: 'TIMER_TRANSITION', action: request.action }).catch(() => {});
        });
      });
      break;
    case 'GET_STATE':
      sendResponse(state);
      break;
  }
  return true;
});
