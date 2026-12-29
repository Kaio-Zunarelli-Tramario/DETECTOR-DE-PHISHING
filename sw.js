/* ISCA — Service Worker
   Guarda os arquivos do próprio app no aparelho para abrir sem internet.
   Só armazena arquivos do ISCA (código, fontes, modelo de OCR). Nunca guarda
   e-mails, prints ou resultados de análise. A única exceção dura um instante:
   quando você compartilha uma mensagem com o app instalado (WhatsApp, SMS…),
   ela é entregue à página por aqui, sem sair do aparelho, e apagada na leitura
   (ou, se a página não abrir, na próxima abertura depois de 10 minutos ou na atualização).

   Uma página é sempre servida inteira de UMA versão. O GitHub Pages guarda cada arquivo por até 10 minutos,
   separado dos outros, e ignora o "?v=": logo depois de publicar, ele entrega arquivos novos misturados com velhos.
   Por isso cada versão traz a impressão digital de todos os seus arquivos (MARCAS). Se algum vier diferente, a versão
   nova não é instalada, a anterior continua inteira e o ISCA tenta de novo depois.
   Mudou qualquer arquivo do site? Rode: node tools/versao.js <número novo> */
const COMPARTILHADO = "isca-compartilhado";
const PRAZO = 10 * 60 * 1000, MAX_LETRAS = 500000, MAX_ENDERECO = 4000, MAX_IMAGEM = 20 * 1024 * 1024;
const ARQUIVOS = "isca-arquivos"; // um só para todas as versões: o arquivo que não mudou (modelo de OCR, figuras) não é baixado de novo
const VERSION = "isca-v159";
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

// Escrito por tools/versao.js. Não edite à mão.
const MARCAS = {
  "index.html": "db41f30303b32a3e",
  "manifest.webmanifest": "9776a384c0320161",
  "assets/academia.css": "086227ff6892c4c5",
  "assets/academia/certificado-base.webp": "332aec9ac7d96e56",
  "assets/favicon-32.png": "c8891865a8c75d76",
  "assets/favicon-64.png": "0247c9e6918e0796",
  "assets/intro.css": "36b9cf6a64861fd3",
  "assets/isca-app-192.png": "2fc09accb4f06beb",
  "assets/isca-app-512.png": "3fcac9eb1e09117a",
  "assets/isca-app-maskable-512.png": "8d91fabb3d684caf",
  "assets/isca-link.jpg": "f709de126a727b7f",
  "assets/oceano.css": "de6acdf4a6e2de0f",
  "assets/oceano/bolha0.webp": "299b3b027871249b",
  "assets/oceano/bolha1.webp": "95916e2ced44502d",
  "assets/oceano/bolha2.webp": "6ada4ae66f4565a1",
  "assets/oceano/bolha3.webp": "0111304035626072",
  "assets/oceano/cardume.svg": "7d9a2b621f4526f8",
  "assets/oceano/coral-dir.webp": "1f38121424bcc726",
  "assets/oceano/coral-esq.webp": "d06d7590ed2e8251",
  "assets/oceano/fundo-golpe.webp": "af4b7976094c9acc",
  "assets/oceano/fundo.webp": "9a791e23b99ae5e9",
  "assets/oceano/recife.svg": "a0664cd82ed9704a",
  "assets/painel-tela.css": "d6861f66871af608",
  "assets/personagens.css": "66be679241286490",
  "assets/personagens/concha-alerta.webp": "4d84865267f79726",
  "assets/personagens/concha-casca.webp": "a3af262a57d0ae79",
  "assets/personagens/concha-corpo.webp": "4627fa1cb977a259",
  "assets/personagens/concha-feliz.webp": "313a18ffbef5b19a",
  "assets/personagens/enviar.webp": "c3c26be75a3c3c61",
  "assets/personagens/estrela.webp": "30fbb44ea0381ba0",
  "assets/personagens/logo.webp": "8102e373574e6351",
  "assets/personagens/lumi-alerta.webp": "a3caf37a2dd77f19",
  "assets/personagens/lumi-feliz.webp": "1c8fe09883431dac",
  "assets/personagens/siba-alerta.webp": "4fead8215fa3dbab",
  "assets/personagens/siba-feliz.webp": "67e6cd89dc3c60fd",
  "assets/personagens/tico-alerta.webp": "35725bcc457bfe93",
  "assets/personagens/tico-feliz.webp": "7ea248784484a01f",
  "assets/styles.css": "6db07674c6299a51",
  "assets/video/isca-tour-capa.webp": "ca9d15d39d20b56c",
  "js/abertura.js": "d58eddc05a986e7b",
  "js/academia-celular.js": "a7578b11eef1bed2",
  "js/academia-certificado.js": "c54f27c6b986c058",
  "js/academia-email.js": "7c75877540cbf7dd",
  "js/academia-extra.js": "3b61325a92eb09fa",
  "js/academia-redes.js": "4657a0ca68a4311f",
  "js/academia.js": "f972a1d6a59a131f",
  "js/app.js": "8011c5cc972912b2",
  "js/biblioteca.js": "0576f9ca9e8de729",
  "js/boleto.js": "b712efcdcc082053",
  "js/cabecalho.js": "a69a26942e870dab",
  "js/capturar.js": "29745a1160948de7",
  "js/chat.js": "41ed4157e039d1da",
  "js/corpus-br.js": "90776bad4a43e411",
  "js/datasets.js": "474d6f84a5f6aa00",
  "js/engine.js": "ce36447fbc63f395",
  "js/feedback.js": "8ec0a2e5a4e57677",
  "js/i18n.js": "338d23b6381c8e2c",
  "js/idiomas-academia.js": "ab56ac018f8a4d14",
  "js/idiomas-laudo.js": "c68cc09f18efde3f",
  "js/intro.js": "83653c58dc24b540",
  "js/knowledge.js": "e3e023200107eac9",
  "js/links.js": "ef5bef6ebeac2d1e",
  "js/lumi-en.js": "57f9e330949dcb9c",
  "js/lumi-es.js": "d368e7f967bb5866",
  "js/lumi-idiomas.js": "a041a0e9cd762497",
  "js/lumi-imagem.js": "5d7383ff23a449e2",
  "js/lumi-kb.js": "87de146012906b9e",
  "js/lumi-passos.js": "1eb67509d7e6c039",
  "js/parsers.js": "d63ac5713b3731b0",
  "js/pdf.js": "cf86d414580fa960",
  "js/pwa.js": "e1489c9ef1e199f8",
  "js/quiz-casos.js": "e7a76f04d5a8e59d",
  "js/quiz.js": "5ae4f91136450ebb",
  "js/rolagem.js": "8f466c7c13fd1e10",
  "js/top-semana.js": "5bc73f380a0d3ec2",
  "js/tour.js": "680ee44bc47c74e9",
  "js/vovo.js": "8e8714088f2bc492",
  "vendor/fonts.css": "48b2a55bf6e3a9f2",
  "vendor/fonts/inter-400.woff2": "dd05e326cf8eac3b",
  "vendor/fonts/inter-500.woff2": "b0e7558f4710a1e2",
  "vendor/fonts/inter-600.woff2": "62553d159189834a",
  "vendor/fonts/inter-700.woff2": "aac638f7503cebb0",
  "vendor/fonts/jbmono-400.woff2": "7c53386f55c866c1",
  "vendor/fonts/jbmono-500.woff2": "4765dee1c0be507c",
  "vendor/fonts/jbmono-600.woff2": "1cd6778760d101a5",
  "vendor/fonts/jbmono-700.woff2": "ed8b8f71b22bf3b6",
  "vendor/jsQR.min.js": "32214c74ee92d37d",
  "vendor/jspdf.umd.min.js": "e6551fcdc32f09d6",
  "vendor/lucide.min.js": "1b22c6c04a1c69b7",
  "vendor/tesseract/core/tesseract-core-lstm.wasm.js": "8f04aa0cc81e7bde",
  "vendor/tesseract/core/tesseract-core-simd-lstm.wasm.js": "ce20eda9533cbed1",
  "vendor/tesseract/lang/eng.traineddata.gz": "45b4cb346724ac17",
  "vendor/tesseract/lang/por.traineddata.gz": "dacebc1386ddaaf8",
  "vendor/tesseract/tesseract.min.js": "a8e29918d098b2b0",
  "vendor/tesseract/worker.min.js": "aca1229639fc9907"
};

const NUMERO = VERSION.replace("isca-v", "");
const endereco = arq => new URL(arq, self.registration.scope).href;
const chave = (arq, marca) => endereco(arq) + "?marca=" + marca;
const chaveVersao = n => endereco("versao.json") + "?n=" + n;

// Impressão digital do conteúdo. Nos textos, a quebra de linha do Windows não conta (igual em tools/versao.js)
async function impressao(arq, corpo) {
  if (/\.(?:html|js|css|json|webmanifest|svg|vtt)$/.test(arq) && !/^vendor\//.test(arq)) corpo = new TextEncoder().encode(new TextDecoder().decode(corpo).replace(/\r\n/g, "\n"));
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", corpo))].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
}
// Só vai para o aparelho o arquivo que bate com a impressão digital da versão
async function baixar(cache, arq, marca) {
  const req = new Request(endereco(arq) + "?v=" + marca, { cache: "reload" }), res = await fetch(req), corpo = await res.arrayBuffer();
  const pronta = () => new Response(corpo, { status: res.status, headers: { "content-type": res.headers.get("content-type") || "" } });
  const certo = res.status === 200 && await impressao(arq, corpo) === marca;
  if (certo) await cache.put(chave(arq, marca), pronta());
  return { certo, resposta: pronta() };
}
// Até a versão 154 cada versão tinha um cache só dela: aproveita o que não mudou
async function herdar(cache) {
  for (const nome of (await caches.keys()).filter(k => /^isca-v\d+$/.test(k))) {
    const velho = await caches.open(nome);
    for (const r of await velho.keys()) {
      const arq = (typeof r === "string" ? r : r.url).split("?")[0].slice(self.registration.scope.length), marca = Object.hasOwn(MARCAS, arq) && MARCAS[arq];
      if (!marca || await cache.match(chave(arq, marca))) continue;
      const res = await velho.match(r), corpo = await res.arrayBuffer();
      if (await impressao(arq, corpo) === marca) await cache.put(chave(arq, marca), new Response(corpo, { headers: { "content-type": res.headers.get("content-type") || "" } }));
    }
  }
}

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(ARQUIVOS);
    await herdar(cache).catch(() => {});
    await Promise.all([...new Set(CORE.map(a => a === "./" ? "index.html" : a))].map(async arq => {
      if (!await cache.match(chave(arq, MARCAS[arq])) && !(await baixar(cache, arq, MARCAS[arq])).certo) throw new Error("versão " + NUMERO + " ainda incompleta no servidor: " + arq);
    }));
    // A página precisa dizer a mesma versão daqui: senão ela se acharia velha e recarregaria à toa
    const pagina = await (await cache.match(chave("index.html", MARCAS["index.html"]))).text();
    if (!pagina.includes('js/pwa.js?v=' + NUMERO + '"')) throw new Error("index.html de outra versão");
    await cache.put(chaveVersao(NUMERO), new Response(JSON.stringify({ quando: Date.now(), marcas: MARCAS })));
    await self.skipWaiting(); // seguro: a página aberta pede "?v=<versão dela>" e continua recebendo os arquivos dela
  })());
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

// Ficam esta versão e a anterior (para a página que ainda estava abrindo com ela)
async function limpar() {
  const cache = await caches.open(ARQUIVOS), itens = (await cache.keys()).map(r => typeof r === "string" ? r : r.url), outras = [];
  for (const u of itens.filter(u => u.startsWith(chaveVersao("")) && u !== chaveVersao(NUMERO))) outras.push({ u, ...await (await cache.match(u)).json() });
  const anterior = outras.sort((x, y) => y.quando - x.quando)[0], ficam = new Set([chaveVersao(NUMERO)]);
  for (const [arq, marca] of Object.entries(MARCAS)) ficam.add(chave(arq, marca));
  if (anterior) { ficam.add(anterior.u); for (const [arq, marca] of Object.entries(anterior.marcas)) ficam.add(chave(arq, marca)); }
  await Promise.all(itens.filter(u => !ficam.has(u)).map(u => cache.delete(u)));
}
self.addEventListener("activate", e => {
  e.waitUntil(apagarCompartilhado().catch(() => {}).then(() => caches.keys()).then(keys => Promise.all(keys.filter(k => /^isca-/.test(k) && k !== ARQUIVOS && k !== COMPARTILHADO).map(k => caches.delete(k)))).then(() => limpar().catch(() => {})).then(() => self.clients.claim()));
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
  const raiz = self.registration.scope;
  if (!url.href.startsWith(raiz)) return; // outro site do mesmo endereço
  const arq = (url.origin + url.pathname).slice(raiz.length) || "index.html"; // sem o "?...": senão cada endereço inventado viraria uma cópia nova no aparelho
  if (!Object.hasOwn(MARCAS, arq)) { // não faz parte do app (extensão para baixar, endereço que não existe)
    if (req.mode === "navigate") e.respondWith(fetch(req).catch(async () => await (await caches.open(ARQUIVOS)).match(chave("index.html", MARCAS["index.html"])) || Response.error()));
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(ARQUIVOS), v = /\.(?:js|css)$/.test(arq) && url.searchParams.get("v");
    let marca = MARCAS[arq];
    if (v && v !== NUMERO) { // página aberta com outra versão: recebe os arquivos dela
      const outra = await cache.match(chaveVersao(v));
      if (outra) marca = (await outra.json()).marcas[arq] || marca;
    }
    return await cache.match(chave(arq, marca)) || (await baixar(cache, arq, marca)).resposta;
  })());
});

// A página pergunta qual versão está valendo, para saber se ficou para trás
self.addEventListener("message", e => { if (e.data === "versao" && e.source) e.source.postMessage({ isca: NUMERO }); });
