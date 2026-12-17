/* GesTalk offline worker (Dec 2026). Lets the installed app open without a network.
   Scope: the app folder. The push worker keeps its own scope (push/) and is never touched here.
   - App files (html, js, json): network first, so a new deploy shows at once; the cache is the offline fallback.
   - Files that never change for a version (fonts, images, wasm, the 3D hand): cache first.
   - Never cached: Supabase (data, auth, realtime), anything not GET, the speech/translation models
     (they have their own cache), and the push worker. */
const VERSION = 'nidham-offline-v3';
const SHELL = ['./', 'index.html', 'manifest.json', 'favicon.png', 'icons/Icon-192.png', 'flutter_bootstrap.js', 'flutter.js',
  'main.dart.js', 'version.json', 'usb_rig.js', 'nidham_captions.js?v=7', 'nidham_conv.js?v=2', 'nidham_ring.js?v=2',
  'assets/FontManifest.json', 'assets/AssetManifest.bin.json', 'assets/AssetManifest.bin', 'assets/NOTICES',
  // Flutter's engine (only present when the build keeps it local; missing files are skipped)
  'canvaskit/canvaskit.js', 'canvaskit/canvaskit.wasm', 'canvaskit/chromium/canvaskit.js', 'canvaskit/chromium/canvaskit.wasm',
  'canvaskit/skwasm.js', 'canvaskit/skwasm.wasm',
  'hand3d.html', 'hand3d/three.module.min.js', 'hand3d/hand.glb', 'hand3d/jsm/environments/RoomEnvironment.js',
  'hand3d/jsm/loaders/GLTFLoader.js', 'hand3d/jsm/geometries/RoundedBoxGeometry.js', 'hand3d/jsm/utils/BufferGeometryUtils.js'];

// every file is tried on its own: one missing file must not stop the others
async function precache() {
  const c = await caches.open(VERSION);
  const one = u => fetch(u, { cache: 'reload' }).then(r => (r.ok ? c.put(u, r) : null)).catch(() => null);
  await Promise.all(SHELL.map(one));
  try { // the fonts the app uses (Inter, Space Grotesk, JetBrains Mono, icons)
    const fm = await (await fetch('assets/FontManifest.json')).json();
    await Promise.all(fm.flatMap(f => f.fonts.map(x => one('assets/' + x.asset))));
  } catch (err) {}
}
const CACHE_FIRST = /\.(?:png|jpg|jpeg|webp|svg|ico|ttf|otf|woff2?|wasm|glb)$/i;
const SKIP_HOSTS = /supabase\.co|huggingface\.co|hf\.co|cdn-lfs|openai|anthropic/i;

self.addEventListener('install', e => {
  e.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('nidham-offline-') && k !== VERSION) await caches.delete(k);
    await self.clients.claim();
  })());
});

const scopeUrl = () => new URL(self.registration.scope);

async function put(req, res) {
  if (!res || !(res.ok || res.type === 'opaque')) return res;
  const c = await caches.open(VERSION);
  c.put(req, res.clone()).catch(() => {});
  return res;
}

async function networkFirst(req, fallbackIndex) {
  try {
    return await put(req, await fetch(req));
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: fallbackIndex });
    if (hit) return hit;
    if (fallbackIndex) {
      const idx = await caches.match(new URL('index.html', scopeUrl()).href) || await caches.match(scopeUrl().href);
      if (idx) return idx;
    }
    throw err;
  }
}

async function cacheFirst(req) {
  const hit = await caches.match(req);
  if (hit) return hit;
  return put(req, await fetch(req));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (SKIP_HOSTS.test(url.hostname)) return;
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  const scope = scopeUrl();
  const own = url.origin === scope.origin;
  if (own && url.pathname.startsWith(scope.pathname + 'push/')) return;
  if (own && !url.pathname.startsWith(scope.pathname)) return;
  // Flutter's engine files from Google's CDN (when the build uses it): they are versioned, keep them
  const flutterCdn = /(^|\.)gstatic\.com$/.test(url.hostname);
  if (!own && !flutterCdn) return;

  if (req.mode === 'navigate') { e.respondWith(networkFirst(req, true)); return; }
  if (flutterCdn || CACHE_FIRST.test(url.pathname)) { e.respondWith(cacheFirst(req)); return; }
  e.respondWith(networkFirst(req, false));
});
