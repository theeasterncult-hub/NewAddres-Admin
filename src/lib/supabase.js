import { createClient } from '@supabase/supabase-js';

const env = import.meta.env || {};
export const SUPABASE_URL = env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = env.VITE_SUPABASE_ANON_KEY || '';

export const configured = Boolean(SUPABASE_URL && SUPABASE_KEY);

// Separate storage key so the admin session never mixes with any other app on the same domain.
export const supabase = configured
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'dc-admin-session' },
    })
  : null;
