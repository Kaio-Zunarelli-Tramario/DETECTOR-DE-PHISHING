/* ISCA — Service Worker
   Guarda os arquivos do próprio app no aparelho para abrir sem internet.
   Só armazena arquivos do ISCA (código, fontes, modelo de OCR). Nunca guarda
   e-mails, prints ou resultados de análise. */
const VERSION = "isca-v46";
const CORE = [
  "./", "index.html", "manifest.webmanifest",
  "assets/styles.css", "assets/oceano.css", "assets/personagens.css",
  "assets/favicon-32.png", "assets/favicon-64.png", "assets/isca-app-192.png", "assets/isca-app-512.png", "assets/isca-app-maskable-512.png",
  "assets/oceano/fundo.webp", "assets/oceano/cardume.svg", "assets/oceano/recife.svg",
  "vendor/fonts.css", "vendor/lucide.min.js", "vendor/jsQR.min.js", "vendor/jspdf.umd.min.js",
  "vendor/tesseract/tesseract.min.js", "vendor/tesseract/worker.min.js",
  "js/knowledge.js", "js/datasets.js", "js/corpus-br.js", "js/engine.js", "js/parsers.js",
  "js/feedback.js", "js/chat.js", "js/pdf.js", "js/app.js", "js/links.js", "js/tour.js", "js/biblioteca.js", "js/pwa.js",
  "assets/personagens/logo.webp", "assets/personagens/enviar.webp", "assets/personagens/concha-casca.webp", "assets/personagens/concha-corpo.webp", "assets/oceano/bolha0.webp", "assets/oceano/bolha1.webp", "assets/oceano/bolha2.webp", "assets/oceano/bolha3.webp", "assets/oceano/coral-esq.webp", "assets/oceano/cena/fundo.webp", "assets/oceano/cena/ancora.webp", "assets/oceano/cena/bau.webp", "assets/oceano/cena/cavalo-marinho.webp", "assets/oceano/cena/estrela.webp", "assets/oceano/cena/baiacu.webp", "assets/oceano/cena/peixe-anjo.webp", "assets/oceano/cena/peixe-azul.webp", "assets/oceano/cena/peixe-lilas.webp", "assets/oceano/cena/peixe-listrado.webp", "assets/oceano/cena/peixe-perola.webp", "assets/oceano/cena/peixe-rosa.webp", "assets/oceano/cena/peixe-rosa-2.webp", "assets/oceano/cena/peixe-roxo.webp", "assets/oceano/cena/peixe-verde.webp", "assets/oceano/cena/peixe-verde-agua.webp", "assets/oceano/cena/peixe-verde-rosa.webp", "assets/oceano/coral-dir.webp", "assets/personagens/tico-feliz.webp", "assets/personagens/tico-alerta.webp", "assets/personagens/concha-feliz.webp", "assets/personagens/concha-alerta.webp",
  "assets/personagens/siba-feliz.webp", "assets/personagens/siba-alerta.webp", "assets/personagens/lumi-feliz.webp", "assets/personagens/lumi-alerta.webp"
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
