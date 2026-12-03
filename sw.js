/* ISCA — Service Worker
   Guarda os arquivos do próprio app no aparelho para abrir sem internet.
   Só armazena arquivos do ISCA (código, fontes, modelo de OCR). Nunca guarda
   e-mails, prints ou resultados de análise. */
const VERSION = "isca-v10";
const CORE = [
  "./", "index.html", "manifest.webmanifest",
  "assets/styles.css", "assets/oceano.css", "assets/icon.svg", "assets/icon-192.png", "assets/icon-512.png",
  "assets/oceano/escudo.svg", "assets/oceano/fundo.webp", "assets/oceano/peixe-anjo.svg", "assets/oceano/peixe-papagaio.svg", "assets/oceano/peixe-rosa.svg", "assets/oceano/cardume.svg", "assets/oceano/recife.svg",
  "vendor/fonts.css", "vendor/lucide.min.js", "vendor/jsQR.min.js", "vendor/jspdf.umd.min.js",
  "vendor/tesseract/tesseract.min.js", "vendor/tesseract/worker.min.js",
  "js/knowledge.js", "js/datasets.js", "js/corpus-br.js", "js/engine.js", "js/parsers.js",
  "js/feedback.js", "js/chat.js", "js/pdf.js", "js/app.js", "js/links.js", "js/pwa.js"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // nada de terceiros
  const immutable = /\/vendor\//.test(url.pathname); // bibliotecas e modelo de OCR: não mudam
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (immutable) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    }
    // Código do app: tenta a versão mais nova; sem internet, usa a guardada
    try {
      const res = await fetch(req, { cache: "no-cache" });
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch {
      const hit = await cache.match(req, { ignoreSearch: true }) || (req.mode === "navigate" ? await cache.match("index.html") : null);
      if (hit) return hit;
      throw new Error("offline");
    }
  })());
});

self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); });
