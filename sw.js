const CACHE_NAME = 'sana-v1';
const ASSETS_TO_CACHE = [
    './',
    './index.html',
    './css/variables.css',
    './css/styles.css',
    './js/app.js',
    './js/storage.js',
    './assets/images/sana_character.jpg',
    './assets/images/logo.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(ASSETS_TO_CACHE))
    );
});

self.addEventListener('fetch', (event) => {
    event.respondWith(
        caches.match(event.request)
            .then((response) => response || fetch(event.request))
    );
});
