import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const FloatingTimer = () => {
  const [state, setState] = useState<any>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [showWaterPrompt, setShowWaterPrompt] = useState(false);

  useEffect(() => {
    // Initial fetch
    chrome.runtime.sendMessage({ type: 'GET_STATE' }, (res: any) => {
      if (res) setState(res);
    });

    // Listen for live updates
    const listener = (msg: any) => {
      if (msg.type === 'TIMER_SYNC') {
        setState(msg.state);
      } else if (msg.type === 'SHOW_SESSION_COMPLETE') {
        setShowPrompt(true);
      } else if (msg.type === 'SHOW_HYDRATION_MSG') {
        setShowWaterPrompt(true);
      }
    };
    chrome.runtime.onMessage.addListener(listener);
    return () => chrome.runtime.onMessage.removeListener(listener);
  }, []);

  if (!state) return null;

  const handleResolve = (action: string) => {
    chrome.runtime.sendMessage({ type: 'RESOLVE_PROMPT', action });
    setShowPrompt(false);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const isFocus = state.mode === 'focus';

  return (
    <>
      {state.isActive && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: 999999,
          background: 'rgba(23, 31, 51, 0.85)',
          backdropFilter: 'blur(10px)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          borderRadius: '16px',
          padding: '12px 20px',
          color: 'white',
          fontFamily: 'system-ui, sans-serif',
          boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          pointerEvents: 'none'
        }}>
          <div style={{
            width: '12px',
            height: '12px',
            borderRadius: '50%',
            backgroundColor: isFocus ? '#4edea3' : '#4e9ede',
            boxShadow: `0 0 10px ${isFocus ? '#4edea3' : '#4e9ede'}`
          }} />
          <span style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>
            {formatTime(state.timeLeft)}
          </span>
          <span style={{ fontSize: '12px', color: '#8c909f', textTransform: 'uppercase', letterSpacing: '1px' }}>
            {isFocus ? 'Focus' : 'Break'}
          </span>
        </div>
      )}

      {showPrompt && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(6, 11, 20, 0.8)',
          backdropFilter: 'blur(10px)',
          zIndex: 1000000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{
            background: '#171f33',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '24px',
            padding: '32px',
            maxWidth: '400px',
            width: '100%',
            textAlign: 'center',
            color: 'white',
            fontFamily: 'system-ui, sans-serif',
            boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
          }}>
            {isFocus ? (
              <>
                <h2 style={{ fontSize: '24px', fontWeight: 'bold', margin: '0 0 8px 0' }}>Session Complete!</h2>
                <p style={{ color: '#8c909f', margin: '0 0 24px 0' }}>Deep work interval reached. Choose your recovery phase.</p>
                <button 
                  onClick={() => handleResolve('short_break')}
                  style={{ width: '100%', padding: '16px', background: '#4edea3', color: '#003824', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer', marginBottom: '12px', boxShadow: '0 0 15px rgba(78,222,163,0.3)' }}
                >Take a Short Break</button>
                <button 
                  onClick={() => handleResolve('skip')}
                  style={{ width: '100%', padding: '16px', background: 'transparent', color: '#e2e8f0', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer', marginBottom: '12px' }}
                >Skip Break (Continue Focus)</button>
                <button 
                  onClick={() => handleResolve('long_break')}
                  style={{ width: '100%', padding: '16px', background: 'transparent', color: '#8c909f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}
                >End Session / Long Break</button>
              </>
            ) : (
              <>
                <h2 style={{ fontSize: '24px', fontWeight: 'bold', margin: '0 0 8px 0' }}>Break Finished!</h2>
                <p style={{ color: '#8c909f', margin: '0 0 24px 0' }}>Time to get back to deep work.</p>
                <button 
                  onClick={() => handleResolve('start_focus')}
                  style={{ width: '100%', padding: '16px', background: '#4e9ede', color: '#00284d', border: 'none', borderRadius: '12px', fontWeight: 'bold', fontSize: '16px', cursor: 'pointer', marginBottom: '12px', boxShadow: '0 0 15px rgba(78,158,222,0.3)' }}
                >Continue Focus</button>
              </>
            )}
          </div>
        </div>
      )}

      {showWaterPrompt && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          zIndex: 1000000,
          background: '#171f33',
          border: '1px solid #4e9ede',
          borderRadius: '16px',
          padding: '20px',
          color: 'white',
          fontFamily: 'system-ui, sans-serif',
          boxShadow: '0 10px 30px rgba(78, 158, 222, 0.2)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          width: '300px'
        }}>
          <h3 style={{ margin: 0, color: '#4e9ede', fontSize: '18px' }}>💧 Hydration Check</h3>
          <p style={{ margin: 0, fontSize: '14px', color: '#8c909f' }}>It's time to drink a glass of water and stay hydrated!</p>
          <button 
            onClick={() => setShowWaterPrompt(false)}
            style={{
              padding: '10px',
              background: '#4e9ede',
              color: '#00284d',
              border: 'none',
              borderRadius: '8px',
              fontWeight: 'bold',
              cursor: 'pointer',
              marginTop: '8px'
            }}
          >
            I drank water!
          </button>
        </div>
      )}
    </>
  );
};

const init = () => {
  const container = document.createElement('div');
  container.id = 'focusflow-extension-root';
  document.body.appendChild(container);
  
  const root = createRoot(container);
  root.render(<FloatingTimer />);
};

// Initialize after DOM is ready
if (document.readyState === 'complete') {
  init();
} else {
  window.addEventListener('load', init);
}
