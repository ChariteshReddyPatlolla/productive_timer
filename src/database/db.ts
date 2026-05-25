import { supabase } from './supabase';

export const getDb = async () => {
  return {
    execute: async (query: string, bindValues: any[] = []) => {
      const { data: session } = await supabase.auth.getSession();
      const user_id = session.session?.user.id;
      if (!user_id) throw new Error("Unauthorized");

      console.log("[Supabase] DB Execute:", query, bindValues);
      
      try {
        if (query.includes('INSERT INTO tasks')) {
          const { error } = await supabase.from('tasks').insert({
            title: bindValues[0],
            description: bindValues[1],
            estimate: bindValues[2],
            category: bindValues[3],
            completed: bindValues[4] ? true : false,
            tags: bindValues[5] || '[]',
            user_id
          });
          if (error) throw error;
        } else if (query.includes('UPDATE tasks SET completed')) {
          const { error } = await supabase.from('tasks')
            .update({ completed: bindValues[0] ? true : false })
            .eq('id', bindValues[1])
            .eq('user_id', user_id);
          if (error) throw error;
        } else if (query.includes('INSERT INTO automations')) {
          const { error } = await supabase.from('automations').insert({
            trigger_event: bindValues[0],
            action: bindValues[1],
            payload: bindValues[2],
            user_id
          });
          if (error) throw error;
        } else if (query.includes('DELETE FROM automations')) {
          const { error } = await supabase.from('automations')
            .delete()
            .eq('id', bindValues[0])
            .eq('user_id', user_id);
          if (error) throw error;
        } else if (query.includes('INSERT INTO focus_sessions')) {
          const { error } = await supabase.from('focus_sessions').insert({
            duration: bindValues[0],
            completed: bindValues[1] ? true : false,
            user_id
          });
          if (error) throw error;
        }
        return { lastInsertId: 1, rowsAffected: 1 };
      } catch (err) {
        console.error("Supabase Execute Error:", err);
        throw err;
      }
    },
    
    select: async <T>(query: string, bindValues: any[] = []): Promise<T> => {
      const { data: session } = await supabase.auth.getSession();
      const user_id = session.session?.user.id;
      if (!user_id) return [] as any as T;

      console.log("[Supabase] DB Select:", query, bindValues);
      
      try {
        if (query.includes('SELECT * FROM tasks WHERE completed')) {
          const val = bindValues[0];
          const completed = (val === true || val === 1 || val === '1');
          const { data, error } = await supabase.from('tasks')
            .select('*')
            .eq('completed', completed)
            .eq('user_id', user_id)
            .order('timestamp', { ascending: false })
            .limit(5);
          if (error) throw error;
          return data as any as T;
        } else if (query.includes('SELECT * FROM tasks')) {
          const { data, error } = await supabase.from('tasks')
            .select('*')
            .eq('user_id', user_id)
            .order('timestamp', { ascending: false });
          if (error) throw error;
          return data as any as T;
        } else if (query.includes('SELECT action, payload FROM automations WHERE trigger_event')) {
          const { data, error } = await supabase.from('automations')
            .select('action, payload')
            .eq('trigger_event', bindValues[0])
            .eq('user_id', user_id);
          if (error) throw error;
          return data as any as T;
        } else if (query.includes('SELECT * FROM automations')) {
          const { data, error } = await supabase.from('automations')
            .select('*')
            .eq('user_id', user_id)
            .order('id', { ascending: false });
          if (error) throw error;
          return data as any as T;
        } else if (query.includes('SELECT * FROM focus_sessions')) {
          const { data, error } = await supabase.from('focus_sessions')
            .select('*')
            .eq('user_id', user_id);
          if (error) throw error;
          return data as any as T;
        }
        return [] as any as T;
      } catch (err) {
        console.error("Supabase Select Error:", err);
        return [] as any as T;
      }
    }
  };
};

export const initDb = async () => {
  console.log("Database initialized (Supabase). No schema init needed locally.");
};
