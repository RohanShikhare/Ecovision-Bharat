// Live Supabase client commented out for offline mode:
// import { createClient } from '@supabase/supabase-js';
// const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
// const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
// export const supabase = createClient(supabaseUrl, supabaseKey);

import { createClient } from '@supabase/supabase-js';

const isOfflineMode =
  import.meta.env.VITE_OFFLINE_MODE === 'true' ||
  !import.meta.env.VITE_SUPABASE_URL ||
  !import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY;

export const supabase = isOfflineMode
  ? {
      isOffline: true,
      auth: {
        async signInWithOAuth() {
          return {
            data: null,
            error: new Error('Google OAuth is disabled in Offline Mode. Use email/password or Demo Login buttons.'),
          };
        },
        async getSession() {
          return { data: { session: null }, error: null };
        },
        async signOut() {
          return { error: null };
        },
      },
    }
  : createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_DEFAULT_KEY);
