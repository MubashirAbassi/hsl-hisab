'use strict';
// ============================================================
// Sign-in / sign-out and which screen is visible
// ============================================================

function showScreen(name) {
  $('splash').hidden       = name !== 'splash';
  $('login-screen').hidden = name !== 'login';
  $('app').hidden          = name !== 'app';
}

function showLoginError(msg) {
  const el = $('login-error');
  if (!msg) { el.hidden = true; el.textContent = ''; return; }
  el.textContent = msg;
  el.hidden = false;
}

function resetLoginForm() {
  $('login-pass').value = '';
  $('login-btn').disabled = false;
  $('login-btn').textContent = 'Sign in';
}

function enterApp(user) {
  showLoginError('');
  resetLoginForm();
  showScreen('app');
  startApp(user);
}

function enterLogin(message) {
  stopApp();
  resetLoginForm();
  showLoginError(message || '');
  showScreen('login');
}

function loginMessage(error) {
  const m = (error && error.message) || String(error);
  if (/invalid login credentials/i.test(m)) return 'Wrong email or password.';
  if (/email not confirmed/i.test(m)) return 'This email is not confirmed yet. In Supabase open Authentication > Users and confirm it (or switch off "Confirm email" under Providers > Email).';
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(m)) return 'No internet connection. Please try again.';
  return m;
}

async function doLogin(ev) {
  if (ev) ev.preventDefault();
  if (!SB) { showLoginError(CONFIG_ERROR); return; }
  const email = $('login-email').value.trim();
  const pass  = $('login-pass').value;
  const btn   = $('login-btn');
  showLoginError('');
  if (!email || !pass) { showLoginError('Please enter your email and password.'); return; }

  btn.disabled = true;
  btn.textContent = 'Signing in...';
  try {
    const { data, error } = await SB.auth.signInWithPassword({ email, password: pass });
    if (error) throw error;
    enterApp(data.user || (data.session && data.session.user) || { email });
  } catch (e) {
    showLoginError(loginMessage(e));
    btn.disabled = false;
    btn.textContent = 'Sign in';
  }
}

async function doLogout() {
  enterLogin();                       // hide the app first so the sign-out event is ignored
  try { await SB.auth.signOut(); } catch (e) { /* local session is cleared anyway */ }
}

$('login-form').addEventListener('submit', doLogin);

(async function init() {
  if (!SB) {
    showScreen('login');
    showLoginError(CONFIG_ERROR);
    $('login-btn').disabled = true;
    return;
  }
  try {
    // never leave the splash spinning forever on a dead connection
    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000));
    const { data } = await Promise.race([SB.auth.getSession(), timeout]);
    if (data && data.session) enterApp(data.session.user);
    else showScreen('login');
  } catch (e) {
    showScreen('login');
  }
  // session ended elsewhere (expired / signed out in another tab)
  SB.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT' && !$('app').hidden) {
      enterLogin('You were signed out. Please sign in again.');
    }
  });
})();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
