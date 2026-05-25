import { useState } from 'react';
import { useTimerStore } from '../store/useTimerStore';

export const SettingsPanel = () => {
  const { focusDuration, breakDuration, waterDuration, setDurations, setWaterDuration } = useTimerStore();
  const [focusMin, setFocusMin] = useState(Math.floor(focusDuration / 60));
  const [breakMin, setBreakMin] = useState(Math.floor(breakDuration / 60));
  const [waterMin, setWaterMin] = useState(Math.floor(waterDuration / 60));
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSave = () => {
    setDurations(focusMin, breakMin);
    setWaterDuration(waterMin);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  return (
    <div className="w-full max-w-3xl flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500 text-white">
      <div className="w-full bg-[#171f33]/60 border border-white/5 rounded-3xl p-8 mb-8 backdrop-blur-xl">
        <h2 className="text-2xl font-serif font-bold text-white mb-6">Settings</h2>
        
        <div className="space-y-6">
          <div className="bg-[#0b111e]/50 border border-white/5 rounded-2xl p-6">
            <h3 className="text-white font-medium mb-4">Timer Configuration</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#8c909f]">Focus Duration (minutes)</span>
                <input 
                  type="number" 
                  value={focusMin} 
                  onChange={e => setFocusMin(Number(e.target.value))}
                  className="w-20 bg-[#171f33] border border-white/10 rounded-lg p-2 text-center outline-none focus:border-[#4edea3] text-white"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#8c909f]">Break Duration (minutes)</span>
                <input 
                  type="number" 
                  value={breakMin} 
                  onChange={e => setBreakMin(Number(e.target.value))}
                  className="w-20 bg-[#171f33] border border-white/10 rounded-lg p-2 text-center outline-none focus:border-[#4edea3] text-white"
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#8c909f]">Water Reminder (minutes)</span>
                <input 
                  type="number" 
                  value={waterMin} 
                  onChange={e => setWaterMin(Number(e.target.value))}
                  className="w-20 bg-[#171f33] border border-white/10 rounded-lg p-2 text-center outline-none focus:border-[#4edea3] text-white"
                />
              </div>
            </div>
            
            <button onClick={handleSave} className="mt-6 w-full py-3 bg-[#4edea3] text-[#003824] rounded-xl font-bold hover:bg-[#4edea3]/90 transition-all shadow-[0_0_15px_rgba(78,222,163,0.3)]">
              {showSuccess ? "✓ Saved Successfully!" : "Save Durations"}
            </button>
          </div>

          <div className="bg-[#0b111e]/50 border border-white/5 rounded-2xl p-6">
            <h3 className="text-white font-medium mb-4">System Integration</h3>
            
            <div className="space-y-4 opacity-50 pointer-events-none">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-[#8c909f]">Launch on startup (Coming Soon)</span>
                <div className="w-10 h-6 bg-[#222a3d] rounded-full relative cursor-not-allowed">
                  <div className="w-4 h-4 bg-[#8c909f] rounded-full absolute left-1 top-1"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
