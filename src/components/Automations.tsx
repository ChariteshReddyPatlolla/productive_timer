import { useState, useEffect } from 'react';
import { Plus, Trash2, Zap, Music, Globe, PlayCircle } from 'lucide-react';
import { getDb } from '../database/db';

interface Automation {
  id: number;
  trigger_event: string;
  action: string;
  payload: string;
}

export const Automations = () => {
  const [automations, setAutomations] = useState<Automation[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [newAuto, setNewAuto] = useState({
    trigger_event: 'Break Starts',
    action: 'open_website',
    payload: ''
  });

  useEffect(() => {
    loadAutomations();
  }, []);

  const loadAutomations = async () => {
    try {
      const db = await getDb();
      if (db.select) {
        const result = await db.select<Automation[]>('SELECT * FROM automations ORDER BY id DESC');
        setAutomations(result);
      }
    } catch (e) {
      console.error("Failed to load automations", e);
    }
  };

  const addAutomation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const db = await getDb();
      if (db.execute) {
        await db.execute('INSERT INTO automations (trigger_event, action, payload) VALUES (?, ?, ?)', 
          [newAuto.trigger_event, newAuto.action, newAuto.payload]);
        loadAutomations();
      } else {
        // Mock fallback
        setAutomations([{ id: Date.now(), trigger_event: newAuto.trigger_event, action: newAuto.action, payload: newAuto.payload }, ...automations]);
      }
      setShowForm(false);
      setNewAuto({ trigger_event: 'Break Starts', action: 'open_website', payload: '' });
    } catch (e: any) {
      console.error(e);
      alert("Failed to save automation: " + (e.message || e.toString()));
    }
  };

  const deleteAutomation = async (id: number) => {
    try {
      const db = await getDb();
      if (db.execute) {
        await db.execute('DELETE FROM automations WHERE id = ?', [id]);
        loadAutomations();
      } else {
        setAutomations(automations.filter(a => a.id !== id));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const getActionIcon = (action: string) => {
    switch(action) {
      case 'open_spotify': return <Music size={18} className="text-[#4edea3]" />;
      case 'open_website': return <Globe size={18} className="text-blue-400" />;
      case 'launch_app': return <PlayCircle size={18} className="text-purple-400" />;
      default: return <Zap size={18} className="text-yellow-400" />;
    }
  };

  const getActionLabel = (action: string) => {
    switch(action) {
      case 'open_spotify': return 'Open Spotify';
      case 'open_website': return 'Open Website';
      case 'launch_app': return 'Launch Application';
      default: return 'Custom Action';
    }
  };

  return (
    <div className="w-full max-w-3xl flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      <div className="w-full bg-[#171f33]/60 border border-white/5 rounded-3xl p-8 mb-8 backdrop-blur-xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-1 h-full bg-[#4edea3]"></div>
        <div className="flex items-start justify-between mb-8">
          <div>
            <h2 className="text-2xl font-serif font-bold text-white mb-2">Automations</h2>
            <p className="text-[#8c909f] text-sm mb-4 leading-relaxed max-w-lg">
              Automate your environment transitions to reduce friction. You can add any action to trigger when your break starts, like opening a specific playlist on Spotify, launching a relaxing game, or opening a website! 
              The application will automatically execute these when your timer transitions.
            </p>
          </div>
          <button 
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 px-4 py-2 bg-[#4edea3] text-[#003824] rounded-lg font-medium hover:bg-[#4edea3]/90 transition-all shadow-[0_0_15px_rgba(78,222,163,0.3)] shrink-0"
          >
            <Plus size={18} />
            <span>New Automation</span>
          </button>
        </div>

        {showForm && (
          <form onSubmit={addAutomation} className="bg-[#0b111e]/80 border border-white/10 rounded-2xl p-6 mb-8 flex flex-col gap-4">
            <h3 className="text-white font-medium mb-2">Create New Automation</h3>
            <div className="flex gap-4">
              <select 
                value={newAuto.trigger_event}
                onChange={e => setNewAuto({...newAuto, trigger_event: e.target.value})}
                className="bg-[#171f33] border border-white/10 rounded-lg p-3 text-white outline-none focus:border-[#4edea3]"
              >
                <option value="Break Starts">When Break Starts</option>
                <option value="Focus Starts">When Focus Starts</option>
              </select>

              <select 
                value={newAuto.action}
                onChange={e => setNewAuto({...newAuto, action: e.target.value})}
                className="bg-[#171f33] border border-white/10 rounded-lg p-3 text-white outline-none focus:border-[#4edea3]"
              >
                <option value="open_website">Open Website / URL</option>
                <option value="open_spotify">Open Spotify</option>
                <option value="launch_app">Launch Application (Tauri)</option>
              </select>
            </div>
            
            <input 
              type="text" 
              placeholder={newAuto.action === 'open_website' ? "https://youtube.com" : (newAuto.action === 'open_spotify' ? "spotify:playlist:xxx or https://open.spotify.com" : "App path or command")}
              required
              value={newAuto.payload}
              onChange={e => setNewAuto({...newAuto, payload: e.target.value})}
              className="w-full bg-[#171f33] border border-white/10 rounded-lg p-3 text-white placeholder-[#8c909f] outline-none focus:border-[#4edea3]"
            />
            
            <div className="flex justify-end gap-3 mt-2">
              <button 
                type="button" 
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-[#8c909f] hover:text-white"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-4 py-2 bg-[#4edea3] text-[#003824] rounded-lg font-medium"
              >
                Save Rule
              </button>
            </div>
          </form>
        )}

        <div className="space-y-4">
          {automations.map(auto => (
            <div key={auto.id} className="bg-[#0b111e]/50 border border-white/5 rounded-2xl p-5 flex items-center justify-between group transition-all hover:bg-[#0b111e]/80">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-full bg-[#171f33] flex items-center justify-center border border-white/5">
                  {getActionIcon(auto.action)}
                </div>
                <div>
                  <p className="text-white font-medium text-sm flex items-center gap-2">
                    When <span className="text-[#4edea3] px-2 py-0.5 rounded bg-[#4edea3]/10 text-xs font-bold uppercase tracking-wider">{auto.trigger_event}</span>
                  </p>
                  <p className="text-[#8c909f] text-xs mt-1">
                    {getActionLabel(auto.action)} <span className="opacity-50 mx-1">•</span> {auto.payload}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => deleteAutomation(auto.id)}
                className="text-[#8c909f] hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}

          {automations.length === 0 && !showForm && (
            <div className="bg-[#0b111e]/50 border border-white/5 rounded-2xl p-8 flex flex-col items-center justify-center text-center">
              <div className="w-12 h-12 rounded-full bg-[#171f33] flex items-center justify-center mb-4 border border-white/5">
                <Zap size={20} className="text-[#8c909f]" />
              </div>
              <p className="text-white font-medium mb-1">No automations configured</p>
              <p className="text-[#8c909f] text-sm">Create an automation to automatically open apps or play music during breaks.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
