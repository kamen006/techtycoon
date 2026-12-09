// Magnát 3D – service worker: hra jde nainstalovat jako aplikace a hrát i bez internetu.
const VERZE = 'magnat3d-v1';
const ZAKLAD = ['./', './index.html', './manifest.webmanifest', './ikony/ikona-192.png', './ikony/ikona-512.png', './ikony/favicon.png'];
const KNIHOVNY = [
  'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
  ...['shaders/CopyShader.js','shaders/LuminosityHighPassShader.js','shaders/GammaCorrectionShader.js',
      'postprocessing/EffectComposer.js','postprocessing/RenderPass.js','postprocessing/ShaderPass.js','postprocessing/UnrealBloomPass.js']
    .map(p => 'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/' + p)
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERZE).then(async c => {
    await c.addAll(ZAKLAD);
    await Promise.all(KNIHOVNY.map(u => c.add(new Request(u, { mode: 'no-cors' })).catch(() => {})));
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== VERZE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return;
  const vlastni = u.origin === location.origin;
  if (vlastni && (r.mode === 'navigate' || u.pathname.endsWith('.html') || u.pathname.endsWith('/'))) {
    // stránka hry: nejdřív internet (ať máš vždy nejnovější verzi), bez internetu uložená kopie
    e.respondWith(fetch(r).then(res => { const k = res.clone(); caches.open(VERZE).then(c => c.put(r, k)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match('./index.html'))));
    return;
  }
  const knihovna = /cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|fonts\.(googleapis|gstatic)\.com/.test(u.host);
  if (vlastni || knihovna) {
    // knihovny, písma a obrázky: z uložené kopie, jinak stáhnout a uložit
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const k = res.clone(); caches.open(VERZE).then(c => c.put(r, k)); }
      return res;
    })));
  }
});
