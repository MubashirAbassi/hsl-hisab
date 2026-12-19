'use strict';
// ============================================================
// HSL Hisab - push notifications
// Every change made in the app tells the "notify" Edge Function,
// which sends a push message to the other accounts' phones.
// ============================================================
const Push = {
  supported() {
    return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  },
  permission() { return ('Notification' in window) ? Notification.permission : 'denied'; },
  myName() {
    let n = '';
    try { n = (localStorage.getItem('hsl_name') || '').trim(); } catch (e) { /* ignore */ }
    if (n) return n;
    const email = (typeof state !== 'undefined' && state.user && state.user.email) || '';
    const p = email.split('@')[0].replace(/[._-]+/g, ' ').trim();
    return p ? p.charAt(0).toUpperCase() + p.slice(1) : 'Someone';
  },
  setName(n) { try { localStorage.setItem('hsl_name', String(n || '').trim().slice(0, 30)); } catch (e) { /* ignore */ } }
};

function b64ToU8(s) {
  const pad = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

// "ready" never finishes if the service worker could not register, so never wait forever
function swReady(ms) {
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise((_, rej) => setTimeout(() => rej(new Error('The app is still starting. Reload the page and try again.')), ms))
  ]);
}

async function pushSubscription() {
  if (!Push.supported()) return null;
  const reg = await swReady(2500);
  return reg.pushManager.getSubscription();
}

async function enablePush() {
  if (!Push.supported()) {
    throw new Error('This browser cannot show notifications. On iPhone, first add the app to the Home Screen.');
  }
  if (typeof VAPID_PUBLIC_KEY === 'undefined' || /YOUR_/.test(VAPID_PUBLIC_KEY)) {
    throw new Error('Notification key is missing (js/push-config.js).');
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') {
    throw new Error('Notifications are blocked. Allow them for this app in the phone/browser settings, then try again.');
  }
  const reg = await swReady(8000);
  let sub = await reg.pushManager.getSubscription();
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(VAPID_PUBLIC_KEY) });
  }
  const j = sub.toJSON();
  if (!j.endpoint || !j.keys || !j.keys.p256dh || !j.keys.auth) throw new Error('Could not read the notification subscription.');
  const del = await SB.from('push_subscriptions').delete().eq('endpoint', j.endpoint);
  if (del.error) throw del.error;
  const ins = await SB.from('push_subscriptions').insert([{
    endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, name: Push.myName()
  }]);
  if (ins.error) throw ins.error;
}

async function disablePush() {
  const sub = await pushSubscription();
  if (!sub) return;
  const del = await SB.from('push_subscriptions').delete().eq('endpoint', sub.endpoint);
  if (del.error) throw del.error;
  await sub.unsubscribe();
}

// read the real message out of a failed function call
async function functionError(error) {
  try {
    if (error && error.context && typeof error.context.json === 'function') {
      const j = await error.context.json();
      if (j && j.error) return String(j.error);
    }
    if (error && error.context && error.context.status === 404) {
      return 'The notify function is not set up in Supabase yet.';
    }
  } catch (e) { /* fall through */ }
  return (error && error.message) || 'Notification service error.';
}

// tell the other accounts about a change. Never blocks or breaks the app.
function notifyChange(text) {
  try {
    if (!SB || !SB.functions) return;
    const p = SB.functions.invoke('notify', { body: { title: 'HSL Hisab', body: Push.myName() + ' ' + text } });
    Promise.resolve(p).then((r) => { if (r && r.error) console.warn('notify failed', r.error); }).catch(() => {});
  } catch (e) { /* ignore */ }
}

async function sendTestPush() {
  const r = await SB.functions.invoke('notify', {
    body: { title: 'HSL Hisab', body: 'Test notification from ' + Push.myName(), test: true }
  });
  if (r.error) throw new Error(await functionError(r.error));
  return r.data;
}
