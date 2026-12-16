/* nidham_ring.js - "ring my phone with a gesture" (13 Dec 2026), phone web app.
   Way 1 (app open): a loud two-tone ring made with Web Audio + vibration where the browser allows it
     (Android Chrome; iPhone Safari has no vibration). iPhone only plays sound after a tap: armSound() must run
     inside a tap (the app's "Enable ring sound" button), once per app start.
   Way 2 (phone locked): Web Push. The service worker push/nidham_push_sw.js shows a notification; subscribe()
     returns the subscription that the app saves in the table push_subs. On iPhone this needs iOS 16.4+ and the app
     ADDED TO THE HOME SCREEN (Share -> Add to Home Screen), opened from that icon.

   window.NidhamRing:
     armSound() -> bool            unlock audio (call inside a tap)
     armed                         sound unlocked?
     ring(seconds)                 ring now (default 20 s) until stop() ; ringing
     stop()
     pushSupport() -> string       'ok' | why not
     permission() -> string        'granted' | 'denied' | 'default' | 'unsupported'
     subscribe(vapidPublicKey) -> Promise<string JSON {endpoint, p256dh, auth}>   (asks for permission: call in a tap)
     unsubscribe() -> Promise<bool>
     testNotification() -> Promise<string>   local notification through the service worker (no server)          */
(function (root) {
  'use strict';
  let ctx = null, timer = null, stopAt = 0, nodes = [];
  const R = { armed: false, ringing: false };

  R.armSound = function () {
    try {
      if (!ctx) ctx = new (root.AudioContext || root.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource();   // a silent sample unlocks iOS
      s.buffer = b; s.connect(ctx.destination); s.start(0);
      R.armed = true;
    } catch (e) { R.armed = false; }
    return R.armed;
  };

  function burst(t0) {                       // one "ring": 2 s of 440/480 Hz pulses (like a phone), then 1 s quiet
    const g = ctx.createGain(); g.connect(ctx.destination); g.gain.setValueAtTime(0, t0);
    for (let k = 0; k < 2; k++) {
      const a = t0 + k * 1.0;
      g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(0.9, a + 0.02);
      g.gain.setValueAtTime(0.9, a + 0.8); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.85);
    }
    for (const f of [440, 480, 880]) {
      const o = ctx.createOscillator(); o.type = f === 880 ? 'square' : 'sine'; o.frequency.value = f;
      const og = ctx.createGain(); og.gain.value = f === 880 ? 0.12 : 0.5;
      o.connect(og); og.connect(g); o.start(t0); o.stop(t0 + 2.0); nodes.push(o);
    }
  }

  R.ring = function (seconds) {
    R.stop();
    if (!ctx) R.armSound();
    if (!ctx) return false;
    if (ctx.state === 'suspended') ctx.resume();
    stopAt = Date.now() + 1000 * (seconds || 20);
    R.ringing = true;
    const loop = () => {
      if (!R.ringing || Date.now() > stopAt) { R.stop(); return; }
      burst(ctx.currentTime + 0.05);
      try { if (navigator.vibrate) navigator.vibrate([800, 200, 800]); } catch (e) {}
      timer = setTimeout(loop, 3000);
    };
    loop();
    return true;
  };

  R.stop = function () {
    R.ringing = false;
    if (timer) clearTimeout(timer); timer = null;
    for (const o of nodes) { try { o.stop(); } catch (e) {} }
    nodes = [];
    try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) {}
  };

  // ---------------- Web Push ----------------
  const SW_URL = 'push/nidham_push_sw.js', SW_SCOPE = 'push/';   // own scope: Flutter keeps its worker for the app
  R.pushSupport = function () {
    if (!('serviceWorker' in navigator)) return 'this browser has no service workers';
    if (!('PushManager' in root)) {
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
      const standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
      if (ios && !standalone) return 'iPhone: add the app to the Home Screen (Share -> Add to Home Screen) and open it from there';
      return 'this browser has no Web Push (iPhone needs iOS 16.4 or newer)';
    }
    if (!('Notification' in root)) return 'this browser has no notifications';
    return 'ok';
  };
  R.permission = function () { return 'Notification' in root ? Notification.permission : 'unsupported'; };

  function b64uToBytes(s) {
    const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(b, c => c.charCodeAt(0));
  }
  function bytesToB64u(buf) {
    let s = ''; for (const c of new Uint8Array(buf)) s += String.fromCharCode(c);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function reg() {
    const base = new URL(document.baseURI);
    return navigator.serviceWorker.register(new URL(SW_URL, base).pathname, { scope: new URL(SW_SCOPE, base).pathname });
  }

  R.subscribe = async function (vapid) {
    const why = R.pushSupport(); if (why !== 'ok') throw new Error(why);
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') throw new Error('notifications not allowed (' + perm + ')');
    const r = await reg(); await navigator.serviceWorker.ready.catch(() => {});
    let sub = await r.pushManager.getSubscription();
    if (!sub) sub = await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64uToBytes(vapid) });
    return JSON.stringify({ endpoint: sub.endpoint, p256dh: bytesToB64u(sub.getKey('p256dh')), auth: bytesToB64u(sub.getKey('auth')) });
  };

  R.unsubscribe = async function () {
    if (!('serviceWorker' in navigator)) return false;
    const base = new URL(document.baseURI);
    const r = await navigator.serviceWorker.getRegistration(new URL(SW_SCOPE, base).pathname);
    const sub = r && await r.pushManager.getSubscription();
    return sub ? sub.unsubscribe() : false;
  };

  R.testNotification = async function () {
    if (R.permission() !== 'granted') return 'notifications are not allowed yet';
    const r = await reg();
    await r.showNotification('GesTalk', { body: 'Test: this is how a ring looks when the phone is locked.', tag: 'nidham-ring' });
    return 'shown';
  };

  // a ring tapped in a notification opens the app with #ring: ring here too
  if (/[#&]ring\b/.test(location.hash)) setTimeout(() => { R.armSound(); R.ring(10); }, 500);
  try {
    navigator.serviceWorker.addEventListener('message', e => {
      if (e.data && e.data.nidham === 'ring') { R.armSound(); R.ring(10); }
    });
  } catch (e) {}

  root.NidhamRing = R;
})(typeof window !== 'undefined' ? window : this);
