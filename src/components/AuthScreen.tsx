import { useState } from 'react';
import { supabase } from '../database/supabase';

export const AuthScreen = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMsg('');

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        setMsg('Signup successful! You can now log in.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-[#060b14]">
      <div className="bg-[#171f33] border border-white/5 rounded-3xl p-10 max-w-md w-full shadow-2xl">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#4edea3] to-[#008f5d] flex items-center justify-center shadow-[0_0_20px_rgba(78,222,163,0.3)] mb-4">
            <span className="text-white text-2xl font-bold">F</span>
          </div>
          <h2 className="text-2xl font-bold text-white">Welcome to FocusFlow</h2>
          <p className="text-[#8c909f] mt-2 text-center text-sm">
            {isLogin ? 'Sign in to sync your productivity data across devices.' : 'Create an account to start tracking your focus.'}
          </p>
        </div>

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <input 
              type="email" 
              placeholder="Email Address" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#0b111e] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#4edea3] transition-colors"
              required
            />
          </div>
          <div>
            <input 
              type="password" 
              placeholder="Password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#0b111e] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#4edea3] transition-colors"
              required
            />
          </div>
          
          {error && <div className="text-red-400 text-sm text-center bg-red-400/10 py-2 rounded-lg">{error}</div>}
          {msg && <div className="text-[#4edea3] text-sm text-center bg-[#4edea3]/10 py-2 rounded-lg">{msg}</div>}
          
          <button 
            type="submit" 
            disabled={loading}
            className="w-full py-3 bg-[#4edea3] text-[#003824] rounded-xl font-bold hover:bg-[#4edea3]/90 transition-all shadow-[0_0_15px_rgba(78,222,163,0.3)] disabled:opacity-50"
          >
            {loading ? 'Processing...' : (isLogin ? 'Sign In' : 'Sign Up')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-[#8c909f] hover:text-white text-sm transition-colors"
          >
            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
          </button>
        </div>
      </div>
    </div>
  );
};
