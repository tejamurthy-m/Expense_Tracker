import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

export const DEMO_USER_ID = '11111111-1111-1111-1111-111111111111';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    /^https?:\/\/.+/.test(supabaseUrl) &&
    !supabaseUrl.includes('your_supabase_project_url') &&
    !supabaseAnonKey.includes('your_supabase_publishable_key')
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
