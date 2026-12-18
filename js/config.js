// ============================================================
// HSL Hisab - Supabase connection
// Replace the two values below, then save.
// Where to find them: Supabase > Project Settings > API
//   SUPABASE_URL      = "Project URL"         (https://xxxx.supabase.co)
//   SUPABASE_ANON_KEY = "anon public" key     (long text starting with eyJ...)
// ============================================================
const SUPABASE_URL = "https://kyicalrubqejepjwrwsr.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt5aWNhbHJ1YnFlamVwandyd3NyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1ODcxNTgsImV4cCI6MjExMzE2MzE1OH0.7JoFpbdBol_BsV6kQ-_sff9EHzZDnyplcOsa5-2eJtY";

// ---- do not edit below this line ----
let SB = null;
let CONFIG_ERROR = "";
(function initSupabase() {
  try {
    if (typeof supabase === "undefined") {
      CONFIG_ERROR =
        "Could not load the Supabase library. Check your internet connection and reload.";
      return;
    }
    if (SUPABASE_URL.includes("YOUR_") || SUPABASE_ANON_KEY.includes("YOUR_")) {
      CONFIG_ERROR =
        "App is not configured yet. Open js/config.js and paste your Supabase URL and anon key.";
      return;
    }
    // new URL(...).origin also fixes a pasted ".../rest/v1/" or trailing slash
    const origin = new URL(SUPABASE_URL.trim()).origin;
    SB = supabase.createClient(origin, SUPABASE_ANON_KEY.trim());
  } catch (e) {
    CONFIG_ERROR =
      "Invalid Supabase URL in js/config.js. It should look like https://abcdxyz.supabase.co";
  }
})();
