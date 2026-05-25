import { useState, useEffect } from 'react';
import { Check, Plus, Clock, Zap, Paperclip, MoreVertical, Users } from 'lucide-react';
import { getDb } from '../database/db';

interface Task {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  estimate: string;
  category: string;
  tags: string; // JSON string in DB
  timestamp: string;
}

export const TodoList = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isWebMock, setIsWebMock] = useState(false);
  
  const [showNewTaskForm, setShowNewTaskForm] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    estimate: '',
    category: 'Deep Work'
  });

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const db = await getDb();
      if (db.select) {
        const result = await db.select<Task[]>('SELECT * FROM tasks ORDER BY id DESC');
        setTasks(result);
      } else {
        setIsWebMock(true);
        // Load mock data if no db support (web environment)
        setTasks([
          {
            id: 1,
            title: 'Architecture Review: Neural Engine',
            description: 'Review the latest documentation for the core synchronization layer and optimize latency spikes.',
            completed: false,
            estimate: '2h est',
            category: 'Deep Work',
            tags: '["Design-Doc.pdf"]',
            timestamp: new Date().toISOString()
          },
          {
            id: 4,
            title: 'Finalize Design Tokens',
            description: 'Export all JSON assets for the engineering handoff.',
            completed: true,
            estimate: '45m est',
            category: 'Deep Work',
            tags: '[]',
            timestamp: new Date(Date.now() - 86400000).toISOString()
          }
        ]);
      }
    } catch (e: any) {
      console.error(e);
      alert("Failed to load tasks: " + (e.message || e.toString()));
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.title.trim()) return;

    try {
      const db = await getDb();
      if (db.execute) {
        const dbUrl = import.meta.env.VITE_DB_URL || '';
        const isPostgres = dbUrl.startsWith('postgres');
        const falseVal = isPostgres ? false : 0;
        
        await db.execute(
          'INSERT INTO tasks (title, description, estimate, category, completed, tags) VALUES (?, ?, ?, ?, ?, ?)', 
          [newTask.title, newTask.description, newTask.estimate, newTask.category, falseVal, '[]']
        );
        loadTasks();
      } else {
        const newTaskRecord: Task = {
          id: Date.now(),
          title: newTask.title,
          description: newTask.description,
          estimate: newTask.estimate,
          category: newTask.category,
          completed: false,
          tags: '[]',
          timestamp: new Date().toISOString()
        };
        setTasks([newTaskRecord, ...tasks]);
      }
      setNewTask({ title: '', description: '', estimate: '', category: 'Deep Work' });
      setShowNewTaskForm(false);
    } catch (e: any) {
      console.error(e);
      alert("Failed to save task: " + (e.message || e.toString()));
    }
  };

  const toggleTask = async (id: number, currentCompleted: boolean) => {
    if (isWebMock) {
      setTasks(tasks.map(t => t.id === id ? { ...t, completed: !currentCompleted } : t));
      return;
    }
    try {
      const db = await getDb();
      if (db.execute) {
        const dbUrl = import.meta.env.VITE_DB_URL || '';
        const isPostgres = dbUrl.startsWith('postgres');
        const updateVal = isPostgres ? !currentCompleted : (!currentCompleted ? 1 : 0);
        await db.execute('UPDATE tasks SET completed = ? WHERE id = ?', [updateVal, id]);
        loadTasks();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const activeTasks = tasks.filter(t => !t.completed);
  const completedTasks = tasks.filter(t => t.completed);

  return (
    <div className="w-full flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl">
      
      {/* Header */}
      <div className="w-full flex items-start justify-between mb-12">
        <div>
          <h2 className="text-3xl font-bold font-serif text-white mb-2">Focus Flow</h2>
          <p className="text-[#8c909f]">You have {activeTasks.length} deep work tasks remaining for today.</p>
        </div>
        <button 
          onClick={() => setShowNewTaskForm(!showNewTaskForm)}
          className="flex items-center gap-2 px-6 py-2.5 bg-white text-[#171f33] rounded-lg font-bold hover:bg-gray-200 transition-all shadow-[0_0_15px_rgba(255,255,255,0.1)]"
        >
          <Plus size={18} />
          <span>NEW TASK</span>
        </button>
      </div>

      {showNewTaskForm && (
        <div className="w-full bg-[#171f33]/80 border border-white/5 border-l-4 border-l-[#4edea3] rounded-2xl p-6 mb-10">
          <form onSubmit={handleCreateTask} className="flex flex-col gap-4">
            <input 
              type="text" 
              placeholder="Task Title" 
              required
              value={newTask.title}
              onChange={(e) => setNewTask({...newTask, title: e.target.value})}
              className="w-full bg-transparent border-b border-white/10 pb-2 text-xl text-white placeholder-[#8c909f] outline-none focus:border-[#4edea3] transition-colors"
            />
            <input 
              type="text" 
              placeholder="Description (optional)" 
              value={newTask.description}
              onChange={(e) => setNewTask({...newTask, description: e.target.value})}
              className="w-full bg-[#0b111e]/50 border border-white/5 rounded-lg p-3 text-sm text-white placeholder-[#8c909f] outline-none focus:border-[#4edea3]/50"
            />
            <div className="flex items-center gap-4">
              <input 
                type="text" 
                placeholder="Estimate (e.g. 2h)" 
                value={newTask.estimate}
                onChange={(e) => setNewTask({...newTask, estimate: e.target.value})}
                className="w-40 bg-[#0b111e]/50 border border-white/5 rounded-lg p-3 text-sm text-white placeholder-[#8c909f] outline-none focus:border-[#4edea3]/50"
              />
              <select 
                value={newTask.category}
                onChange={(e) => setNewTask({...newTask, category: e.target.value})}
                className="bg-[#0b111e]/50 border border-white/5 rounded-lg p-3 text-sm text-white outline-none focus:border-[#4edea3]/50"
              >
                <option value="Deep Work">Deep Work</option>
                <option value="Meeting">Meeting</option>
                <option value="Quick Task">Quick Task</option>
              </select>
              <div className="flex-1"></div>
              <button 
                type="button" 
                onClick={() => setShowNewTaskForm(false)}
                className="px-6 py-2 rounded-lg text-[#8c909f] hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-6 py-2 rounded-lg bg-[#4edea3] text-[#003824] font-medium shadow-[0_0_15px_rgba(78,222,163,0.2)] hover:bg-[#4edea3]/90 transition-colors"
              >
                Save Task
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Today Section */}
      <div className="w-full mb-10">
        <div className="flex items-center gap-4 mb-6">
          <h3 className="text-xl text-white">Today</h3>
          <div className="flex-1 h-[1px] bg-white/5"></div>
          <span className="text-[10px] font-bold tracking-widest text-[#4edea3] bg-[#4edea3]/10 px-3 py-1 rounded uppercase">ACTIVE</span>
        </div>

        <div className="space-y-4">
          {activeTasks.map((task, index) => {
            const borderColors = ['border-l-white', 'border-l-orange-400', 'border-l-gray-400'];
            const borderColor = borderColors[index % borderColors.length];
            const parsedTags = task.tags ? JSON.parse(task.tags) : [];

            return (
              <div 
                key={task.id} 
                className={`bg-[#171f33]/80 border border-white/5 border-l-4 ${borderColor} rounded-2xl p-6 flex items-start gap-4 hover:bg-[#171f33] transition-all`}
              >
                <button 
                  onClick={() => toggleTask(task.id, task.completed)}
                  className="w-6 h-6 rounded-md border border-white/20 flex items-center justify-center flex-shrink-0 mt-1 hover:border-[#4edea3] transition-colors group"
                >
                  <Check size={14} className="text-[#4edea3] opacity-0 group-hover:opacity-50 transition-opacity" />
                </button>
                
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <h4 className="text-lg text-white font-medium mb-2">{task.title}</h4>
                    <button className="text-[#8c909f] hover:text-white transition-colors">
                      <MoreVertical size={18} />
                    </button>
                  </div>
                  <p className="text-[#8c909f] text-sm mb-4 leading-relaxed">{task.description}</p>
                  
                  <div className="flex flex-wrap items-center gap-3">
                    {task.estimate && (
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#222a3d] border border-white/5 text-[#8c909f] text-xs font-medium">
                        <Clock size={12} />
                        <span>{task.estimate}</span>
                      </div>
                    )}
                    
                    {task.category === 'Deep Work' && (
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#4edea3]/10 border border-[#4edea3]/20 text-[#4edea3] text-xs font-medium">
                        <Zap size={12} />
                        <span>Deep Work</span>
                      </div>
                    )}

                    {task.category === 'Meeting' && (
                      <div className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-medium">
                        <Users size={12} />
                        <span>Meeting</span>
                      </div>
                    )}
                    
                    {parsedTags.map((tag: string, i: number) => (
                      <div key={i} className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#222a3d] border border-white/5 text-[#8c909f] text-xs font-medium">
                        <Paperclip size={12} />
                        <span>{tag}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
          {activeTasks.length === 0 && (
             <div className="text-center py-10 text-[#8c909f]">No active tasks for today. You're all caught up!</div>
          )}
        </div>
      </div>

      {/* Completed Section */}
      <div className="w-full">
        <div className="flex items-center gap-4 mb-6">
          <h3 className="text-xl text-[#8c909f]">Completed</h3>
          <div className="flex-1 h-[1px] bg-white/5"></div>
          <span className="text-[10px] font-bold tracking-widest text-white/30 px-3 py-1 rounded uppercase">DONE</span>
        </div>

        <div className="space-y-4">
          {completedTasks.map((task) => (
            <div 
              key={task.id} 
              className="bg-[#171f33]/30 border border-white/5 rounded-2xl p-6 flex items-start gap-4"
            >
              <button 
                onClick={() => toggleTask(task.id, task.completed)}
                className="w-6 h-6 rounded-md bg-[#4edea3] flex items-center justify-center flex-shrink-0 mt-1 hover:bg-[#4edea3]/80 transition-colors"
              >
                <Check size={14} className="text-[#003824]" />
              </button>
              
              <div className="flex-1 opacity-50">
                <h4 className="text-lg text-white font-medium mb-2 line-through">{task.title}</h4>
                <p className="text-[#8c909f] text-sm leading-relaxed">{task.description}</p>
              </div>
            </div>
          ))}
          {completedTasks.length === 0 && (
             <div className="text-center py-10 text-[#8c909f]">No completed tasks to show.</div>
          )}
        </div>
      </div>

    </div>
  );
};
