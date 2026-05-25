import { useEffect, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { DashboardMode } from './components/DashboardMode';
import { supabase } from './database/supabase';

function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060b14] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[#4edea3] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <>
      {!session ? <AuthScreen /> : <DashboardMode />}
    </>
  );
}

export default App;
