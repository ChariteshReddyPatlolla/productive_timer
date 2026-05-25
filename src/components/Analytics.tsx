import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { getDb } from '../database/db';

interface SessionRecord {
  id: number;
  duration: number; // in seconds
  completed: boolean;
  timestamp: string;
}

export const Analytics = () => {
  const [lineData, setLineData] = useState([
    { day: 'Mon', value: 0 },
    { day: 'Tue', value: 0 },
    { day: 'Wed', value: 0 },
    { day: 'Thu', value: 0 },
    { day: 'Fri', value: 0 },
    { day: 'Sat', value: 0 },
    { day: 'Sun', value: 0 },
  ]);

  const [barData, setBarData] = useState([
    { day: 'M', completed: 0, pending: 0 },
    { day: 'T', completed: 0, pending: 0 },
    { day: 'W', completed: 0, pending: 0 },
    { day: 'T', completed: 0, pending: 0 },
    { day: 'F', completed: 0, pending: 0 },
    { day: 'S', completed: 0, pending: 0 },
    { day: 'S', completed: 0, pending: 0 },
  ]);

  const [totalDeepWork, setTotalDeepWork] = useState({ h: 0, m: 0 });
  const [flowPercentage, setFlowPercentage] = useState(0);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const db = await getDb();
      if (!db.select) return; // if mock DB in web mode

      const sessions = await db.select<SessionRecord[]>('SELECT * FROM focus_sessions');
      const tasks = await db.select<any[]>('SELECT * FROM tasks');

      // Aggregate sessions into lineData
      let totalSeconds = 0;
      sessions.forEach(s => totalSeconds += s.duration);
      setTotalDeepWork({
        h: Math.floor(totalSeconds / 3600),
        m: Math.floor((totalSeconds % 3600) / 60)
      });
      
      const completedCount = tasks.filter(t => t.completed).length;
      const totalCount = tasks.length;
      const flow = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
      setFlowPercentage(flow);

      // Populate charts for the last 7 days
      const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const today = new Date();
      const newBarData: any[] = [];
      const newLineData: any[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dayStr = days[d.getDay()][0]; // 'M', 'T', 'W' etc.
        const fullDayStr = days[d.getDay()]; // 'Mon', 'Tue' etc.
        
        newBarData.push({ dateStr: d.toDateString(), day: dayStr, completed: 0, pending: 0 });
        newLineData.push({ dateStr: d.toDateString(), day: fullDayStr, value: 0 });
      }

      const parseSqlDate = (dateStr: string | undefined) => {
        if (!dateStr) return new Date();
        if (dateStr.includes('T')) return new Date(dateStr);
        return new Date(dateStr.replace(' ', 'T') + 'Z'); // SQLite CURRENT_TIMESTAMP is UTC
      };

      tasks.forEach((t: any) => {
        const tDate = parseSqlDate(t.timestamp).toDateString();
        const bItem = newBarData.find(b => b.dateStr === tDate);
        if (bItem) {
          const isCompleted = t.completed === true || t.completed === 1 || t.completed === '1';
          if (isCompleted) {
            bItem.completed++;
          } else {
            bItem.pending++;
          }
        }
      });

      sessions.forEach((s: any) => {
        if (!s.timestamp) return;
        const sDate = parseSqlDate(s.timestamp).toDateString();
        const lItem = newLineData.find(l => l.dateStr === sDate);
        if (lItem) {
          lItem.value += s.duration / 60; // Convert to minutes
        }
      });
      
      // Round line values
      newLineData.forEach(l => l.value = Math.round(l.value));

      setBarData(newBarData as any);
      setLineData(newLineData as any);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="w-full max-w-3xl flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Top Card: 72% FLOW */}
      <div className="w-full max-w-md bg-[#171f33]/60 border border-white/5 rounded-3xl p-8 flex flex-col items-center mb-8 backdrop-blur-xl">
        <div className="relative w-40 h-40 flex items-center justify-center mb-6">
          <svg className="absolute w-full h-full transform -rotate-90 overflow-visible">
            <circle cx="80" cy="80" r="70" className="stroke-[#222a3d] fill-none" strokeWidth="12" />
            <motion.circle
              cx="80"
              cy="80"
              r="70"
              className="fill-none stroke-[#4edea3]"
              strokeWidth="12"
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 0.72 }}
              transition={{ duration: 1, ease: "easeOut" }}
              style={{ filter: `drop-shadow(0 0 12px rgba(78, 222, 163, 0.4))` }}
            />
          </svg>
          <div className="flex flex-col items-center">
            <span className="text-4xl font-bold font-serif text-[#4edea3] drop-shadow-[0_0_10px_rgba(78,222,163,0.3)]">{flowPercentage}%</span>
            <span className="text-xs font-bold tracking-widest text-[#8c909f] mt-1">FLOW</span>
          </div>
        </div>
        <p className="text-sm font-medium text-white mb-2">Overall Task Flow</p>
        <p className="text-sm font-semibold text-white">Based on completed tasks</p>
      </div>

      {/* TIME PRODUCTIVITY Line Chart */}
      <div className="w-full bg-[#171f33]/60 border border-white/5 rounded-3xl p-8 mb-8 backdrop-blur-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1 h-full bg-[#4edea3]"></div>
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xs font-bold tracking-widest text-[#8c909f] uppercase">Time Productivity</h3>
          <button className="text-[#8c909f]">•••</button>
        </div>
        <div className="mb-8 flex items-baseline gap-3">
          <span className="text-4xl font-bold font-serif text-white">{totalDeepWork.h}h {totalDeepWork.m}m</span>
          <span className="text-[#8c909f] text-sm">Deep Work</span>
        </div>
        <div className="w-full h-48">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={lineData} margin={{ top: 20, right: 10, left: 10, bottom: 0 }}>
              <defs>
                <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>
              <XAxis dataKey="dateStr" tickFormatter={(val) => (val && typeof val === 'string') ? val.split(' ')[0][0] : ''} stroke="#8c909f" tick={{ fill: '#8c909f', fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis stroke="#8c909f" tick={{ fill: '#8c909f', fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} width={30} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#171f33', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }} 
                itemStyle={{ color: '#4edea3' }}
              />
              <Line 
                type="monotone" 
                dataKey="value" 
                stroke="#4edea3" 
                strokeWidth={3} 
                dot={{ r: 4, fill: '#171f33', stroke: '#4edea3', strokeWidth: 2 }} 
                activeDot={{ r: 6, fill: '#4edea3', stroke: '#fff', strokeWidth: 2 }}
                filter="url(#glow)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* TASK FLOW Bar Chart */}
      <div className="w-full bg-[#171f33]/60 border border-white/5 rounded-3xl p-8 backdrop-blur-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1 h-full bg-white/20"></div>
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xs font-bold tracking-widest text-[#8c909f] uppercase">Task Flow</h3>
          <button className="text-[#8c909f]">▼</button>
        </div>
        <div className="flex items-center gap-6 mb-8">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#4edea3]"></div>
            <span className="text-sm font-medium text-white">Completed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#31394d]"></div>
            <span className="text-sm font-medium text-[#8c909f]">Pending</span>
          </div>
        </div>
        <div className="w-full h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} barSize={40} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <XAxis dataKey="dateStr" tickFormatter={(val) => (val && typeof val === 'string') ? val.split(' ')[0][0] : ''} stroke="#8c909f" tick={{ fill: '#8c909f', fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} />
              <YAxis stroke="#8c909f" tick={{ fill: '#8c909f', fontSize: 12, fontWeight: 600 }} axisLine={false} tickLine={false} width={30} />
              <Tooltip 
                cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                contentStyle={{ backgroundColor: '#171f33', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px' }} 
              />
              <Bar dataKey="completed" stackId="a" fill="#4edea3" radius={[0, 0, 4, 4]} />
              <Bar dataKey="pending" stackId="a" fill="#31394d" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
};
