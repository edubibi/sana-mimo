const CACHE_NAME = 'sana-v3';

const CORE_ASSETS = [
    './index.html?v=3',
    './manifest.json?v=3',
    './css/variables.css?v=3',
    './css/styles.css?v=3',
    './js/storage.js?v=3',
    './js/app.js?v=3',
    './js/modules/appointments.js?v=3',
    './js/modules/medications.js?v=3',
    './js/modules/vitals.js?v=3',
    './assets/icons/icon-192.png?v=3',
    './assets/icons/icon-512.png?v=3',
    './assets/icons/apple-touch-icon.png?v=3',
    './assets/icons/ios-share.png?v=3',
    './assets/images/logo.png?v=3',
    './assets/images/sana_character.jpg?v=3',
    './assets/images/mimo_character.jpg?v=3',
    './assets/images/splash_logo.jpg?v=3'
];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (event) => {
    const request = event.request;

    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;

    // Navegación: red primero, y si no hay conexión, la app guardada.
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request)
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
                    return response;
                })
                .catch(async () => {
                    return (await caches.match('./index.html', { ignoreSearch: true }))
                        || (await caches.match('./', { ignoreSearch: true }));
                })
        );
        return;
    }

    // Resto: caché primero (funciona sin conexión) y actualización en segundo plano.
    event.respondWith(
        caches.match(request, { ignoreSearch: true }).then((cached) => {
            const network = fetch(request)
                .then((response) => {
                    if (response && response.status === 200 && response.type === 'basic') {
                        const copy = response.clone();
                        caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
                    }
                    return response;
                })
                .catch(() => cached);

            return cached || network;
        })
    );
});
