// Guarda toda la app en el teléfono para que abra sin internet. Cambia de versión al publicar una nueva.
const V = 'rao-bee9f47f14';
const FILES = [
"./",
"./icons/icon-180.png",
"./icons/icon-192.png",
"./icons/icon-512.png",
"./icons/maskable-512.png",
"./katex/fonts/KaTeX_AMS-Regular.woff2",
"./katex/fonts/KaTeX_Caligraphic-Bold.woff2",
"./katex/fonts/KaTeX_Caligraphic-Regular.woff2",
"./katex/fonts/KaTeX_Fraktur-Bold.woff2",
"./katex/fonts/KaTeX_Fraktur-Regular.woff2",
"./katex/fonts/KaTeX_Main-Bold.woff2",
"./katex/fonts/KaTeX_Main-BoldItalic.woff2",
"./katex/fonts/KaTeX_Main-Italic.woff2",
"./katex/fonts/KaTeX_Main-Regular.woff2",
"./katex/fonts/KaTeX_Math-BoldItalic.woff2",
"./katex/fonts/KaTeX_Math-Italic.woff2",
"./katex/fonts/KaTeX_SansSerif-Bold.woff2",
"./katex/fonts/KaTeX_SansSerif-Italic.woff2",
"./katex/fonts/KaTeX_SansSerif-Regular.woff2",
"./katex/fonts/KaTeX_Script-Regular.woff2",
"./katex/fonts/KaTeX_Size1-Regular.woff2",
"./katex/fonts/KaTeX_Size2-Regular.woff2",
"./katex/fonts/KaTeX_Size3-Regular.woff2",
"./katex/fonts/KaTeX_Size4-Regular.woff2",
"./katex/fonts/KaTeX_Typewriter-Regular.woff2",
"./katex/katex.min.css",
"./katex/katex.min.js",
"./manifest.webmanifest",
"./index.html"
];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(V).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).catch(() => caches.match('./index.html'))));
});
