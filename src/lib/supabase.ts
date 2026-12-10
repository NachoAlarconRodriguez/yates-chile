import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://nnzixzoevxeeuayidyuk.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5ueml4em9ldnhlZXVheWlkeXVrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcwODUwNTksImV4cCI6MjEwMjY2MTA1OX0.XP-HKsMmrauNihtlBN_XCnM74RGY0vFmkSJDcjb-MF0';

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: 'pkce',
  },
});

export async function isAuthenticatedAdminSession(): Promise<boolean> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session) return false;
    const { data, error } = await supabase.rpc('is_admin');
    if (error) return false;
    return Boolean(data);
  } catch {
    return false;
  }
}
