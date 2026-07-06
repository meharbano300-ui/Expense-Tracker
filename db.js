// db.js — Supabase client for the backend.
// Replaces the old MongoDB/Mongoose connection entirely.
// Uses the SERVICE ROLE key so the server has full access (bypasses RLS).
// NEVER expose SUPABASE_SERVICE_ROLE_KEY to the frontend.

const { createClient } = require('@supabase/supabase-js');
// Some @supabase/supabase-js versions build an internal Realtime (websocket)
// client on startup that requires Node's *native* WebSocket (Node 22+).
// This app doesn't use Supabase Realtime, but we still pass the `ws`
// package in so the server doesn't crash on older Node versions (18/20/21).
const WebSocket = require('ws');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase = null;
let initError = null;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  initError = 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY is not set in .env';
  console.error('⚠️ ', initError);
} else {
  supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: WebSocket },
  });
}

// Quick connectivity check used by server.js on startup (doesn't crash the
// server if it fails — it just logs a clear warning, same pattern as the
// chat app fix).
async function checkConnection() {
  if (!supabase) throw new Error(initError);
  const { error } = await supabase.from('transactions').select('id').limit(1);
  if (error) throw error;
  return true;
}

module.exports = { supabase, checkConnection };
