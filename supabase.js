
// THREADLY SUPABASE CONNECTION

const SUPABASE_URL = "https://lzydhdfkhtdryafibwia.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
  "sb_publishable_Z6v7pZWxIAOdEiXEdkHZiQ_N8lF82dv";

// Create the Supabase connection
window.threadlySupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

console.log("Threadly database connected!");
