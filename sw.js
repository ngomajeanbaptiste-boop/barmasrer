// BarMaster – service worker : garde l'application sur l'appareil pour l'ouvrir sans Internet.
// À chaque mise à jour du site, augmentez le numéro de version ci-dessous.
const CACHE = 'barmaster-v5';
const FILES = ['./', './index.html', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];
const DEMO_SCOPE = new URL('demo/', self.registration.scope).href;

self.addEventListener('install', (event) => {
    event.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
    // Supprime les anciennes versions de la vraie appli (sans toucher à celles de la démo)
    event.waitUntil(caches.keys()
        .then(keys => Promise.all(keys.filter(k => k.startsWith('barmaster-v') && k !== CACHE).map(k => caches.delete(k))))
        .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
    const req = event.request;
    const url = new URL(req.url);
    if (req.method !== 'GET' || url.origin !== location.origin || url.href.startsWith(DEMO_SCOPE)) return;

    if (req.mode === 'navigate') {
        // Page : version en mémoire tout de suite (fonctionne hors ligne), mise à jour en arrière-plan
        event.respondWith(caches.open(CACHE).then(async cache => {
            const cached = await cache.match('./index.html');
            const fresh = fetch(req).then(res => { if (res.ok) cache.put('./index.html', res.clone()); return res; }).catch(() => null);
            return cached || (await fresh) || new Response('Hors ligne', { status: 503 });
        }));
        return;
    }
    event.respondWith(caches.match(req).then(cached => cached || fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
    })));
});
