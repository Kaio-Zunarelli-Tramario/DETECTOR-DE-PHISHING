/* ISCA — Service Worker
   Guarda os arquivos do próprio app no aparelho para abrir sem internet.
   Só armazena arquivos do ISCA (código, fontes, modelo de OCR). Nunca guarda
   e-mails, prints ou resultados de análise. A única exceção dura um instante:
   quando você compartilha uma mensagem com o app instalado (WhatsApp, SMS…),
   ela é entregue à página por aqui, sem sair do aparelho, e apagada na leitura
   (ou, se a página não abrir, na próxima abertura depois de 10 minutos ou na atualização). */
const COMPARTILHADO = "isca-compartilhado";
const PRAZO = 10 * 60 * 1000, MAX_LETRAS = 500000, MAX_ENDERECO = 4000, MAX_IMAGEM = 20 * 1024 * 1024;
const VERSION = "isca-v151";
const CORE = [
  "./", "index.html", "manifest.webmanifest",
  "assets/styles.css", "assets/oceano.css", "assets/intro.css", "assets/personagens.css", "assets/painel-tela.css", "assets/academia.css",
  "assets/favicon-32.png", "assets/favicon-64.png", "assets/isca-app-192.png", "assets/isca-app-512.png", "assets/isca-app-maskable-512.png",
  "assets/oceano/fundo.webp",
  "vendor/fonts.css", "vendor/lucide.min.js", "vendor/jsQR.min.js", "vendor/jspdf.umd.min.js",
  "vendor/tesseract/tesseract.min.js", "vendor/tesseract/worker.min.js",
  "js/abertura.js", "js/knowledge.js", "js/datasets.js", "js/corpus-br.js", "js/engine.js", "js/parsers.js", "js/cabecalho.js",
  "js/feedback.js", "js/lumi-kb.js", "js/lumi-passos.js", "js/lumi-imagem.js", "js/vovo.js", "js/boleto.js", "js/rolagem.js", "js/capturar.js", "js/i18n.js", "js/chat.js", "js/pdf.js", "js/app.js", "js/intro.js", "js/links.js", "js/tour.js", "js/biblioteca.js", "js/academia.js", "js/academia-email.js", "js/academia-celular.js", "js/academia-redes.js", "js/academia-extra.js", "js/academia-certificado.js", "js/top-semana.js", "js/quiz-casos.js", "js/quiz.js", "js/pwa.js",
  "assets/personagens/logo.webp", "assets/personagens/enviar.webp", "assets/personagens/concha-casca.webp", "assets/personagens/concha-corpo.webp", "assets/oceano/bolha0.webp", "assets/oceano/bolha1.webp", "assets/oceano/bolha2.webp", "assets/oceano/bolha3.webp", "assets/oceano/coral-esq.webp", "assets/oceano/coral-dir.webp", "assets/personagens/tico-feliz.webp", "assets/academia/certificado-base.webp", "assets/oceano/fundo-golpe.webp", "assets/personagens/tico-alerta.webp", "assets/personagens/concha-feliz.webp", "assets/personagens/concha-alerta.webp",
  "assets/personagens/siba-feliz.webp", "assets/personagens/siba-alerta.webp", "assets/personagens/lumi-feliz.webp", "assets/personagens/lumi-alerta.webp", "assets/personagens/estrela.webp", "assets/video/isca-tour-capa.webp"
];

// "reload": sem isso, a versão nova podia guardar a biblioteca velha que estava no cache do navegador
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))).then(() => self.skipWaiting()));
});

async function apagarCompartilhado() {
  const c = await caches.open(COMPARTILHADO);
  await c.delete("compartilhado.json"); await c.delete("compartilhado.bin");
}
// O navegador pode desligar este arquivo antes do prazo: por isso a idade também é conferida a cada abertura do ISCA
async function apagarVelho() {
  const c = await caches.open(COMPARTILHADO), r = await c.match("compartilhado.json");
  if (r && !(Date.now() - (await r.json().catch(() => ({}))).quando < PRAZO)) await apagarCompartilhado();
}
// O compartilhar do sistema chega sem página de origem. Se veio de uma página, só vale a do próprio ISCA.
function origemPropria(ref) {
  if (!ref || ref === "about:client") return true;
  try { return new URL(ref).origin === self.location.origin; } catch (_) { return false; }
}

self.addEventListener("activate", e => {
  e.waitUntil(apagarCompartilhado().catch(() => {}).then(() => caches.keys()).then(keys => Promise.all(keys.filter(k => /^isca-/.test(k) && k !== VERSION && k !== COMPARTILHADO).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  const url = new URL(req.url);
  // "Compartilhar com o ISCA": o celular manda a mensagem para cá; ela fica só no aparelho
  if (req.method === "POST" && url.origin === self.location.origin && /\/compartilhar$/.test(url.pathname)) {
    const inicio = new URL("index.html", self.registration.scope).href;
    if (!origemPropria(req.referrer)) { e.respondWith(Response.redirect(inicio, 303)); return; } // outro site tentando pôr uma mensagem aqui
    e.respondWith((async () => {
      try {
        const c = await caches.open(COMPARTILHADO), f = await req.formData();
        await apagarCompartilhado();
        const campo = n => { const v = f.get(n); return typeof v === "string" ? v : ""; }, title = campo("title"), text = campo("text"), link = campo("url");
        const dados = { title: title.slice(0, MAX_ENDERECO), text: text.slice(0, MAX_LETRAS - 2 * MAX_ENDERECO), url: link.slice(0, MAX_ENDERECO), quando: Date.now() };
        if (dados.title.length < title.length || dados.text.length < text.length || dados.url.length < link.length) dados.cortado = true;
        const arq = f.get("arquivo"), temArq = arq && typeof arq === "object" && arq.size;
        if (temArq && arq.size > MAX_IMAGEM) dados.grande = true;
        await c.put("compartilhado.json", new Response(JSON.stringify(dados), { headers: { "content-type": "application/json" } }));
        if (temArq && !dados.grande) await c.put("compartilhado.bin", new Response(arq, { headers: { "content-type": arq.type || "application/octet-stream", "x-nome": encodeURIComponent(arq.name || "arquivo") } }));
        setTimeout(() => apagarVelho().catch(() => {}), PRAZO);
      } catch (_) { /* nada legível: a página abre normal */ }
      return Response.redirect(inicio + "#compartilhado", 303);
    })());
    return;
  }
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // nada de terceiros
  if (/\.mp4$/.test(url.pathname)) return; // o vídeo não é guardado: é grande e vem em pedaços
  if (req.mode === "navigate") e.waitUntil(apagarVelho().catch(() => {}));
  const chave = url.origin + url.pathname; // sem o "?...": senão cada endereço inventado viraria uma cópia nova no aparelho
  const immutable = /\/vendor\//.test(url.pathname); // bibliotecas e modelo de OCR: não mudam
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (immutable) {
      const hit = await cache.match(chave);
      if (hit) return hit;
      const res = await fetch(req, { cache: "no-cache" });
      if (res.status === 200) cache.put(chave, res.clone()).catch(() => {});
      return res;
    }
    // Código do app: tenta a versão mais nova; sem internet, usa a guardada
    try {
      const res = await fetch(req, { cache: "no-cache" });
      if (res.status === 200) cache.put(chave, res.clone()).catch(() => {});
      return res;
    } catch {
      const hit = await cache.match(chave) || (req.mode === "navigate" ? await cache.match("index.html") : null);
      if (hit) return hit;
      throw new Error("offline");
    }
  })());
});

self.addEventListener("message", e => { if (e.data === "skipWaiting") self.skipWaiting(); });
