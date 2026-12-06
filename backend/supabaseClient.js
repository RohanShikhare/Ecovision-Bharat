const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const isOfflineMode =
  process.env.OFFLINE_MODE === 'true' ||
  !process.env.SUPABASE_URL ||
  !process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase;

if (isOfflineMode) {
  console.log('📦 Backend running in OFFLINE MODE with local dummy database (backend/offline_db.json)');
  supabase = require('./offlineSupabase');
} else {
  // Live Supabase connection (disabled in offline mode by commenting env vars or setting OFFLINE_MODE=true)
  // const { createClient } = require('@supabase/supabase-js');
  // const supabaseUrl = process.env.SUPABASE_URL;
  // // Backend must use SERVICE_ROLE_KEY to bypass RLS for server-side workflows.
  // const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  //
  // if (!supabaseKey) {
  //   throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY in backend/.env');
  // }
  //
  // supabase = createClient(supabaseUrl, supabaseKey);
  const { createClient } = require('@supabase/supabase-js');
  supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
}

module.exports = supabase;
