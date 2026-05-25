import { create } from 'zustand';
import { getDb } from '../database/db';

type TimerMode = 'focus' | 'break';

interface TimerState {
  timeLeft: number;
  isActive: boolean;
  isPrompting: boolean;
  mode: TimerMode;
  focusDuration: number; // in seconds
  breakDuration: number;
  activeAutomationHandles: any[];
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  tick: () => void;
  handleTimerComplete: () => void;
  waterDuration: number;
  waterTimeLeft: number;
  showWaterReminder: boolean;
  automationsCache: any[];
  setMode: (mode: TimerMode) => void;
  skipSession: () => void;
  resolvePrompt: (action: 'short_break' | 'long_break' | 'skip') => void;
  setDurations: (focusMin: number, breakMin: number) => void;
  setWaterDuration: (waterMin: number) => void;
  dismissWaterReminder: () => void;
  refreshAutomationsCache: () => Promise<void>;
}

if (typeof window !== 'undefined' && !(window as any).globalWindowHandles) {
  (window as any).globalWindowHandles = [];
}
const getWindowHandles = (): Window[] => {
  return typeof window !== 'undefined' ? (window as any).globalWindowHandles || [] : [];
};

if (typeof window !== 'undefined' && typeof chrome !== 'undefined' && chrome.runtime) {
  // Sync state from background worker periodically or via listener
  chrome.runtime.sendMessage({ type: 'GET_STATE' }, (res: any) => {
    if (res && typeof useTimerStore !== 'undefined') {
      useTimerStore.setState({
        timeLeft: res.timeLeft,
        isActive: res.isActive,
        mode: res.mode,
        focusDuration: res.focusDuration,
        breakDuration: res.breakDuration,
        waterTimeLeft: res.waterTimeLeft,
        waterDuration: res.waterDuration
      });
    }
  });

  chrome.runtime.onMessage.addListener((msg: any) => {
    if (msg.type === 'TIMER_SYNC') {
      const state = msg.state;
      const prevWaterTimeLeft = useTimerStore.getState().waterTimeLeft;
      
      useTimerStore.setState({
        timeLeft: state.timeLeft,
        isActive: state.isActive,
        mode: state.mode,
        waterTimeLeft: state.waterTimeLeft
      });

      // Show water reminder modal in UI if water timer reset
      if (prevWaterTimeLeft === 1 && state.waterTimeLeft === state.waterDuration) {
        useTimerStore.setState({ showWaterReminder: true });
      }
    } else if (msg.type === 'TIMER_TRANSITION') {
      const { action } = msg;
      
      if (action === 'short_break') {
        // We just came from focus
        try {
          const focusDuration = useTimerStore.getState().focusDuration;
          getDb().then(db => {
            if (db.execute) db.execute('INSERT INTO focus_sessions (duration, completed) VALUES (?, ?)', [focusDuration, true]);
          });
        } catch (e) {}
        
        const handles = triggerAutomationsSync('Break Starts');
        useTimerStore.setState(state => ({ activeAutomationHandles: [...state.activeAutomationHandles, ...handles] }));
      } else if (action === 'long_break') {
        // Mode is already updated by background
      } else if (action === 'skip' || action === 'start_focus') {
        // Break ended, auto close
        const handles = getWindowHandles();
        handles.forEach(h => {
          try { if (h && typeof h.close === 'function') h.close(); } catch(e) {}
        });
        handles.length = 0;
        useTimerStore.setState({ activeAutomationHandles: [] });
        
        const newHandles = triggerAutomationsSync('Focus Starts');
        useTimerStore.setState(state => ({ activeAutomationHandles: [...state.activeAutomationHandles, ...newHandles] }));
      }
    }
  });
}

const triggerAutomationsSync = (triggerEvent: string) => {
  const newHandles: any[] = [];
  const { automationsCache } = useTimerStore.getState();
  const activeAutomations = automationsCache.filter(a => a.trigger_event === triggerEvent);
  
  for (const auto of activeAutomations) {
    const isTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
    if (auto.action === 'open_website') {
      if (isTauri) {
        import('@tauri-apps/api/webviewWindow').then(({ WebviewWindow }) => {
          const label = 'auto_window_' + Date.now() + Math.floor(Math.random() * 1000);
          const webview = new WebviewWindow(label, { url: auto.payload });
          getWindowHandles().push(webview as any);
        }).catch(e => console.error(e));
      } else {
        const win = window.open(auto.payload, '_blank');
        if (win) {
          getWindowHandles().push(win);
          newHandles.push(win);
        }
      }
    } else if (isTauri) {
      import('@tauri-apps/plugin-shell').then(({ open }) => {
        if (auto.action === 'open_spotify' || auto.action === 'launch_app') {
          open(auto.payload).catch(e => console.error(e));
        }
      }).catch(e => console.error(e));
    }
  }
  return newHandles;
};

const getStoredDuration = (key: string, defaultVal: number) => {
  if (typeof window !== 'undefined') {
    const val = localStorage.getItem(key);
    if (val) return parseInt(val, 10);
  }
  return defaultVal;
};

export const useTimerStore = create<TimerState>((set, get) => ({
  timeLeft: getStoredDuration('focusDuration', 25 * 60),
  isActive: false,
  isPrompting: false,
  mode: 'focus',
  focusDuration: getStoredDuration('focusDuration', 25 * 60),
  breakDuration: getStoredDuration('breakDuration', 5 * 60),
  waterDuration: getStoredDuration('waterDuration', 20 * 60),
  waterTimeLeft: getStoredDuration('waterDuration', 20 * 60),
  showWaterReminder: false,
  automationsCache: [],
  activeAutomationHandles: [],

  startTimer: () => {
    if (typeof chrome !== 'undefined' && chrome.runtime) chrome.runtime.sendMessage({ type: 'START_TIMER' });
    set({ isActive: true });
  },
  pauseTimer: () => {
    if (typeof chrome !== 'undefined' && chrome.runtime) chrome.runtime.sendMessage({ type: 'PAUSE_TIMER' });
    set({ isActive: false });
  },
  resetTimer: () => {
    const { mode, focusDuration, breakDuration } = get();
    if (typeof chrome !== 'undefined' && chrome.runtime) chrome.runtime.sendMessage({ type: 'SET_MODE', mode });
    set({ 
      isActive: false, 
      timeLeft: mode === 'focus' ? focusDuration : breakDuration 
    });
  },
  
  setDurations: (focusMin: number, breakMin: number) => {
    const newFocus = focusMin * 60;
    const newBreak = breakMin * 60;
    const { waterDuration } = get();
    if (typeof window !== 'undefined') {
      localStorage.setItem('focusDuration', newFocus.toString());
      localStorage.setItem('breakDuration', newBreak.toString());
    }
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({ type: 'UPDATE_SETTINGS', focusDuration: newFocus, breakDuration: newBreak, waterDuration });
    }
    set({
      focusDuration: newFocus,
      breakDuration: newBreak,
    });
    const { isActive, resetTimer } = get();
    if (!isActive) resetTimer();
  },

  setWaterDuration: (min: number) => {
    const sec = min * 60;
    const { focusDuration, breakDuration } = get();
    if (typeof window !== 'undefined') localStorage.setItem('waterDuration', sec.toString());
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({ type: 'UPDATE_SETTINGS', focusDuration, breakDuration, waterDuration: sec });
    }
    set({ waterDuration: sec, waterTimeLeft: sec });
  },

  dismissWaterReminder: () => set({ showWaterReminder: false }),

  setMode: (newMode) => {
    const { focusDuration, breakDuration, isActive } = get();
    if (typeof chrome !== 'undefined' && chrome.runtime) chrome.runtime.sendMessage({ type: 'SET_MODE', mode: newMode });
    set({ 
      mode: newMode, 
      timeLeft: newMode === 'focus' ? focusDuration : breakDuration,
      isActive: isActive, // Keep active state
      isPrompting: false
    });
  },

  skipSession: () => {
    const { mode, setMode } = get();
    if (mode === 'break') {
      const handles = getWindowHandles();
      handles.forEach(h => {
        try { if (h && typeof h.close === 'function') h.close(); } catch(e) {}
      });
      handles.length = 0;
      set({ activeAutomationHandles: [] });
    }
    
    const nextMode = mode === 'focus' ? 'break' : 'focus';
    const triggerEvent = mode === 'focus' ? 'Break Starts' : 'Focus Starts';
    setMode(nextMode);
    
    const handles = triggerAutomationsSync(triggerEvent);
    set(state => ({ activeAutomationHandles: [...state.activeAutomationHandles, ...handles] }));
  },

  resolvePrompt: (action: 'short_break' | 'long_break' | 'skip') => {
    const { setMode } = get();
    if (action === 'short_break') {
      setMode('break');
      set({ isActive: true });
      const handles = triggerAutomationsSync('Break Starts');
      set(state => ({ activeAutomationHandles: [...state.activeAutomationHandles, ...handles] }));
    } else if (action === 'long_break') {
      setMode('focus');
      set({ isActive: false }); // Reset to focus but keep paused
    } else if (action === 'skip') {
      setMode('focus');
      set({ isActive: true });
    }
    set({ isPrompting: false });
  },

  handleTimerComplete: async () => {
    const { mode, focusDuration, setMode } = get();
    
    if (mode === 'focus') {
      try {
        const db = await getDb();
        if (db.execute) {
          await db.execute('INSERT INTO focus_sessions (duration, completed) VALUES (?, ?)', [focusDuration, true]);
        }
      } catch (e) {
        console.error("Failed to save session", e);
      }
      set({ isPrompting: true });
    } else {
      // Break ended, auto close
      const handles = getWindowHandles();
      handles.forEach(h => {
        try { if (h && typeof h.close === 'function') h.close(); } catch(e) {}
      });
      handles.length = 0;
      set({ activeAutomationHandles: [] });
      
      setMode('focus');
      const { startTimer } = get();
      startTimer(); // Auto-continue to focus
      
      // Trigger focus automations
      const newHandles = triggerAutomationsSync('Focus Starts');
      set(state => ({ activeAutomationHandles: [...state.activeAutomationHandles, ...newHandles] }));
    }
  },

  tick: async () => {
    // Deprecated for background timer, but kept for legacy web
  },

  refreshAutomationsCache: async () => {
    try {
      const db = await getDb();
      if (db.select) {
        const automations = await db.select<any[]>('SELECT * FROM automations');
        set({ automationsCache: automations });
      }
    } catch (e) {
      console.error("Failed to load automations", e);
    }
  }
}));


