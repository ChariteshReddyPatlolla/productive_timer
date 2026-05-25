import { useState, useEffect } from 'react';

import { useTimerStore } from '../store/useTimerStore';
import { TodoList } from './TodoList';
import { Analytics } from './Analytics';
import { Automations } from './Automations';
import { SettingsPanel } from './SettingsPanel';
import { Zap, Timer as TimerIcon, Network, Activity, Settings, X, Play, Pause, CheckCircle2, Coffee, LogOut } from 'lucide-react';
import { motion } from 'framer-motion';
import { getDb } from '../database/db';

interface Task {
  id: number;
  title: string;
  completed: boolean;
  estimate: string;
}

export const DashboardMode = () => {

  const { isActive, timeLeft, focusDuration, breakDuration, startTimer, pauseTimer, skipSession, isPrompting, resolvePrompt } = useTimerStore();
  const [activeTab, setActiveTab] = useState('focus');
  const [completedTasks, setCompletedTasks] = useState<Task[]>([]);
  const [pendingTasks, setPendingTasks] = useState<Task[]>([]);
  const [focusQuality, setFocusQuality] = useState(0);
  const [totalDeepWork, setTotalDeepWork] = useState({ h: 0, m: 0 });
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    if (activeTab === 'focus') {
      loadCompletedTasks();
    }
  }, [activeTab]);

  const loadCompletedTasks = async () => {
    try {
      const db = await getDb();
      if (db.select) {
        const dbUrl = import.meta.env.VITE_DB_URL || '';
        const isPostgres = dbUrl.startsWith('postgres');
        const trueVal = isPostgres ? true : 1;
        const result = await db.select<Task[]>('SELECT * FROM tasks WHERE completed = ? ORDER BY id DESC LIMIT 3', [trueVal]);
        setCompletedTasks(result);
        
        const falseVal = isPostgres ? false : 0;
        const pending = await db.select<Task[]>('SELECT * FROM tasks WHERE completed = ? ORDER BY id DESC LIMIT 3', [falseVal]);
        setPendingTasks(pending);
        
        const allTasks = await db.select<Task[]>('SELECT * FROM tasks');
        const total = allTasks.length;
        const completedCount = allTasks.filter(t => t.completed).length;
        setFocusQuality(total > 0 ? Math.round((completedCount / total) * 100) : 0);

        const sessions = await db.select<{duration: number}[]>('SELECT * FROM focus_sessions');
        let totalSec = 0;
        sessions.forEach(s => totalSec += s.duration);
        setTotalDeepWork({
          h: Math.floor(totalSec / 3600),
          m: Math.floor((totalSec % 3600) / 60)
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const navItems = [
    { id: 'focus', label: 'Deep Work', icon: TimerIcon },
    { id: 'tasks', label: 'Task Flow', icon: Network },
    { id: 'performance', label: 'Performance', icon: Activity },
    { id: 'automations', label: 'Automations', icon: Zap },
  ];

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const progress = (focusDuration - timeLeft) / focusDuration;

  return (
    <div 
      className="w-full h-full flex text-[#dae2fd]" 
      style={{ background: 'radial-gradient(circle at center, #10192b 0%, #060b14 100%)' }}
      data-tauri-drag-region
    >
      {/* LEFT SIDEBAR */}
      <aside className="w-64 border-r border-white/5 flex flex-col pt-8 bg-[#0b111e]/50 backdrop-blur-md z-10">
        <div className="px-6 mb-8 flex items-center gap-3" data-tauri-drag-region>
          <div className="w-8 h-8 rounded-lg bg-surface-bright flex items-center justify-center border border-white/10">
            <div className="w-4 h-4 text-white">
               {/* Logo placeholder - infinity loop icon approximation */}
               <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 9l-6 6 6 6"/><path d="M20 9l-6 6 6 6"/><path d="M4 15h16"/></svg>
            </div>
          </div>
          <div>
            <h1 className="font-semibold text-lg tracking-tight text-white leading-tight" data-tauri-drag-region>FlowState</h1>
            <p className="text-[10px] text-[#8c909f] uppercase tracking-wider">Deep Work Portal</p>
          </div>
        </div>

        <div className="px-4 mb-8">
        </div>
        
        <nav className="flex-1 px-4 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isSelected = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                  isSelected 
                    ? 'border border-[#4edea3]/30 bg-[#4edea3]/5 text-[#4edea3]' 
                    : 'text-[#8c909f] hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon size={18} />
                <span className="text-sm font-medium">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 space-y-2 text-[#8c909f]">
          {/* Support and Account removed */}
        </div>
      </aside>

      {/* CENTER CONTENT */}
      <main className="flex-1 p-8 flex flex-col overflow-y-auto relative z-0">
        {/* Top Header Bar */}
        <div className="w-full flex items-center justify-end mb-12">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowSettings(!showSettings)} 
              className={`w-10 h-10 rounded-full border flex items-center justify-center transition-all ${showSettings ? 'bg-[#4edea3]/10 text-[#4edea3] border-[#4edea3]/30' : 'bg-[#171f33]/80 border-white/5 text-[#8c909f] hover:text-white hover:bg-[#31394d]'}`}
            >
              <Settings size={18} />
            </button>
          </div>
        </div>

        {showSettings ? (
          <div className="w-full flex flex-col items-center max-w-2xl mx-auto pt-8">
            <SettingsPanel />
          </div>
        ) : activeTab === 'focus' && (
          <div className="w-full flex flex-col items-center max-w-2xl mx-auto">
            {/* Big Timer */}
            <div className="w-full bg-[#171f33]/40 border border-white/5 rounded-[2rem] p-12 flex flex-col items-center relative mb-8 backdrop-blur-xl">
              <h2 className="text-[#4edea3] text-xs font-bold tracking-[0.2em] mb-8 uppercase">Deep Work Protocol</h2>
              
              <div className="relative w-72 h-72 flex items-center justify-center mb-12">
                <svg className="absolute w-full h-full transform -rotate-90 overflow-visible">
                  <circle
                    cx="144"
                    cy="144"
                    r="130"
                    className="stroke-[#222a3d] fill-none"
                    strokeWidth="6"
                  />
                  <motion.circle
                    cx="144"
                    cy="144"
                    r="130"
                    className="fill-none stroke-[#4edea3]"
                    strokeWidth="6"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: progress }}
                    transition={{ duration: 0.5, ease: "linear" }}
                    style={{
                      filter: `drop-shadow(0 0 12px rgba(78, 222, 163, 0.4))`
                    }}
                  />
                </svg>
                <div className="text-8xl font-serif font-bold tracking-tight text-white drop-shadow-lg">
                  {formatTime(timeLeft)}
                </div>
              </div>

              <div className="flex items-center gap-6">
                <button 
                  onClick={skipSession}
                  className="w-14 h-14 rounded-full bg-[#222a3d] border border-white/10 flex items-center justify-center text-white hover:bg-[#31394d] transition-all"
                >
                  <X size={24} />
                </button>
                <button 
                  onClick={isActive ? pauseTimer : startTimer}
                  className="w-16 h-16 rounded-full bg-[#4edea3] flex items-center justify-center text-[#003824] hover:bg-[#4edea3]/90 transition-all shadow-[0_0_20px_rgba(78,222,163,0.3)]"
                >
                  {isActive ? <Pause size={28} className="fill-current" /> : <Play size={28} className="fill-current ml-1" />}
                </button>
              </div>
            </div>
          </div>
        )}

        {!showSettings && (
          <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
            {activeTab === 'performance' && <Analytics />}
            {activeTab === 'automations' && <Automations />}
            {activeTab === 'tasks' && <TodoList />}
          </div>
        )}
      </main>

      {/* RIGHT SIDEBAR / WIDGETS - Only show on focus tab */}
      {!showSettings && activeTab === 'focus' && (
        <aside className="w-80 border-l border-white/5 p-8 flex flex-col gap-6 overflow-y-auto bg-[#0b111e]/30 z-10">
          
          {/* Daily Pulse */}
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg text-white font-serif">Daily Pulse</h3>
            <button className="text-[#8c909f]">•••</button>
          </div>

          <div className="bg-[#171f33]/80 border border-white/10 rounded-2xl p-6">
            <div className="flex items-start justify-between mb-6">
              <div>
                <p className="text-[10px] text-[#8c909f] mb-1">Focus Quality</p>
                <p className="text-3xl font-bold font-serif text-white">{focusQuality}%</p>
              </div>
              <Activity size={18} className="text-[#4edea3]" />
            </div>

            <div className="flex items-end justify-between h-20 gap-2">
              <div className="w-full flex items-center justify-center h-full">
                <span className="text-xs text-[#8c909f]">Based on Tasks</span>
              </div>
            </div>
          </div>

          {/* Tasks Overview */}
          <div 
            onClick={() => setActiveTab('tasks')}
            className="bg-[#171f33]/80 border border-white/10 rounded-2xl p-6 relative overflow-hidden mt-4 cursor-pointer hover:border-[#4edea3]/50 transition-all group"
          >
            <div className="absolute top-0 left-0 w-1 h-full bg-[#4edea3]"></div>
            <div className="flex items-center justify-between mb-6">
              <h4 className="text-xs font-bold text-[#4edea3] tracking-widest uppercase">Up Next</h4>
              <span className="text-xs text-[#8c909f] opacity-0 group-hover:opacity-100 transition-opacity">View All →</span>
            </div>
            
            <div className="space-y-4 mb-8">
              {pendingTasks.length > 0 ? pendingTasks.map(task => (
                <div key={task.id} className="flex gap-4">
                  <div className="w-5 h-5 rounded-md border border-white/20 flex-shrink-0 mt-0.5"></div>
                  <div>
                    <p className="text-sm text-white font-medium mb-1">{task.title}</p>
                    <p className="text-xs text-[#8c909f]">{task.estimate ? task.estimate : 'No estimate'}</p>
                  </div>
                </div>
              )) : (
                <p className="text-xs text-[#8c909f] text-center italic">No pending tasks.</p>
              )}
            </div>

            <h4 className="text-xs font-bold text-[#8c909f] tracking-widest uppercase mb-4">Completed Today</h4>
            <div className="space-y-4">
              {completedTasks.length > 0 ? completedTasks.map(task => (
                <div key={task.id} className="flex gap-4 opacity-50">
                  <CheckCircle2 size={18} className="text-[#4edea3] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-white font-medium mb-1 line-through">{task.title}</p>
                  </div>
                </div>
              )) : (
                <p className="text-xs text-[#8c909f] text-center italic">No tasks completed yet.</p>
              )}
            </div>

            <div className="mt-8 pt-4 border-t border-white/10 flex items-center justify-between">
              <p className="text-xs text-[#8c909f]">Total Deep Work</p>
              <p className="text-xs text-white font-bold font-serif">{totalDeepWork.h}h {totalDeepWork.m}m</p>
            </div>
          </div>
        </aside>
      )}

      {/* End of Session Prompt Modal */}
      {isPrompting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#060b14]/80 backdrop-blur-md" data-tauri-drag-region>
          <div className="bg-[#171f33] border border-[#222a3d] rounded-[2rem] p-8 max-w-[420px] w-full flex flex-col items-center shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="w-16 h-16 rounded-full bg-[#4edea3]/10 flex items-center justify-center mb-6">
              <Coffee className="text-[#4edea3]" size={28} />
            </div>
            <h2 className="text-xl font-bold text-white mb-2 text-center">Session Complete</h2>
            <p className="text-[#8c909f] text-sm text-center mb-10 px-4">
              Deep work interval reached. Choose your recovery phase.
            </p>
            
            <div className="w-full flex flex-col gap-4">
              <button 
                onClick={() => resolvePrompt('short_break')}
                className="w-full flex items-center justify-between py-4 px-6 rounded-2xl bg-[#4edea3] text-[#003824] hover:bg-[#4edea3]/90 transition-all shadow-[0_0_20px_rgba(78,222,163,0.2)]"
              >
                <div className="flex items-center gap-3">
                  <TimerIcon size={20} />
                  <span className="font-bold">Take a Short Break</span>
                </div>
                <span className="text-xs font-bold bg-black/10 px-2 py-1 rounded-md">{Math.floor(breakDuration / 60)} MIN</span>
              </button>

              <button 
                onClick={() => resolvePrompt('long_break')}
                className="w-full flex items-center gap-3 py-4 px-6 rounded-2xl border border-white/10 bg-[#1e273a] text-white hover:bg-[#2a3449] transition-all"
              >
                <LogOut size={20} className="text-[#8c909f]" />
                <span className="font-semibold text-sm">End Session / Long Break</span>
              </button>
            </div>

            <button 
              onClick={() => resolvePrompt('skip')}
              className="mt-8 text-xs font-bold text-[#8c909f] tracking-widest hover:text-white transition-colors uppercase"
            >
              Skip Break
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
