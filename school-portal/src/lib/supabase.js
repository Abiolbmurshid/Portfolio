import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
const hasPlaceholder = (value = '') => value.includes('YOUR_PROJECT_ID') || value.includes('REPLACE_ME');

export const isSupabaseConfigured = Boolean(url && key && !hasPlaceholder(url) && !hasPlaceholder(key));
export const supabase = isSupabaseConfigured
  ? createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;
export const passportBucket = 'student-passports';
