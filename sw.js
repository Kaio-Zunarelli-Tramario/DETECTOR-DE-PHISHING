/* ISCA — Service Worker
   Guarda os arquivos do próprio app no aparelho para abrir sem internet.
   Só armazena arquivos do ISCA (código, fontes, modelo de OCR). Nunca guarda
   e-mails, prints ou resultados de análise. A única exceção dura um instante:
   quando você compartilha uma mensagem com o app instalado (WhatsApp, SMS…),
   ela é entregue à página por aqui, sem sair do aparelho, e apagada na hora. */
const COMPARTILHADO = "isca-compartilhado";
const VERSION = "isca-v148";
const CORE = [
  "./", "index.html", "manifest.webmanifest",
  "assets/styles.css", "assets/oceano.css", "assets/intro.css", "assets/personagens.css", "assets/academia.css",
  "assets/favicon-32.png", "assets/favicon-64.png", "assets/isca-app-192.png", "assets/isca-app-512.png", "assets/isca-app-maskable-512.png",
  "assets/oceano/fundo.webp", "assets/oceano/cardume.svg", "assets/oceano/recife.svg",
  "vendor/fonts.css", "vendor/lucide.min.js", "vendor/jsQR.min.js", "vendor/jspdf.umd.min.js",
  "vendor/tesseract/tesseract.min.js", "vendor/tesseract/worker.min.js",
  "js/knowledge.js", "js/datasets.js", "js/corpus-br.js", "js/engine.js", "js/parsers.js", "js/cabecalho.js",
  "js/feedback.js", "js/lumi-kb.js", "js/lumi-passos.js", "js/lumi-imagem.js", "js/vovo.js", "js/boleto.js", "js/capturar.js", "js/i18n.js", "js/chat.js", "js/pdf.js", "js/app.js", "js/intro.js", "js/links.js", "js/tour.js", "js/biblioteca.js", "js/academia.js", "js/academia-email.js", "js/academia-celular.js", "js/academia-redes.js", "js/academia-extra.js", "js/academia-certificado.js", "js/quiz-casos.js", "js/quiz.js", "js/pwa.js",
  "assets/personagens/logo.webp", "assets/personagens/enviar.webp", "assets/personagens/concha-casca.webp", "assets/personagens/concha-corpo.webp", "assets/oceano/bolha0.webp", "assets/oceano/bolha1.webp", "assets/oceano/bolha2.webp", "assets/oceano/bolha3.webp", "assets/oceano/coral-esq.webp", "assets/oceano/coral-dir.webp", "assets/personagens/tico-feliz.webp", "assets/academia/certificado-base.webp", "assets/oceano/fundo-golpe.webp", "assets/personagens/tico-alerta.webp", "assets/personagens/concha-feliz.webp", "assets/personagens/concha-alerta.webp",
  "assets/personagens/siba-feliz.webp", "assets/personagens/siba-alerta.webp", "assets/personagens/lumi-feliz.webp", "assets/personagens/lumi-alerta.webp", "assets/personagens/estrela.webp", "assets/video/isca-tour-capa.webp"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k !== COMPARTILHADO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  // "Compartilhar com o ISCA": o celular manda a mensagem para cá; ela fica só no aparelho
  if (req.method === "POST" && url.origin === self.location.origin && /\/compartilhar$/.test(url.pathname)) {
    e.respondWith((async () => {
      const c = await caches.open(COMPARTILHADO);
      try {
        const f = await req.formData();
        const dados = { title: String(f.get("title") || ""), text: String(f.get("text") || ""), url: String(f.get("url") || "") };
        await c.put("compartilhado.json", new Response(JSON.stringify(dados), { headers: { "content-type": "application/json" } }));
        const arq = f.get("arquivo");
        if (arq && typeof arq === "object" && arq.size) await c.put("compartilhado.bin", new Response(arq, { headers: { "content-type": arq.type || "application/octet-stream", "x-nome": encodeURIComponent(arq.name || "arquivo") } }));
        else await c.delete("compartilhado.bin");
      } catch (_) { /* nada legível: a página abre normal */ }
      return Response.redirect(new URL("index.html#compartilhado", self.registration.scope).href, 303);
    })());
    return;
  }
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // nada de terceiros
  if (/\.mp4$/.test(url.pathname)) return; // o vídeo não é guardado: é grande e vem em pedaços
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
