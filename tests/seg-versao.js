/* Uma página é sempre servida inteira de UMA versão.
   Confere o número da versão em todos os lugares, as impressões digitais do sw.js e o comportamento do sw.js e do
   js/pwa.js com cache e servidor de mentira. Sem navegador e sem rede.
   Se falhar por "impressão digital": rode node tools/versao.js (veja o topo daquele arquivo).
   Uso: node tests/seg-versao.js */
const fs = require("fs"), path = require("path"), vm = require("vm"), { webcrypto } = require("crypto");
const { impressao, marcas } = require("../tools/versao.js");
const raiz = path.join(__dirname, ".."), ler = f => fs.readFileSync(path.join(raiz, f), "utf8");
let falhas = 0; const fila = [];
const teste = (nome, fn) => fila.push([nome, fn]), certo = (c, m) => { if (!c) throw new Error(m); };
const html = ler("index.html"), fonteSw = ler("sw.js");
const N = fonteSw.match(/const VERSION = "isca-v(\d+)"/)[1], CORE = eval(fonteSw.match(/const CORE = (\[[\s\S]*?\]);/)[1]), MARCAS = JSON.parse(fonteSw.match(/const MARCAS = (\{[^}]*\});/)[1]);
const pedidosDaPagina = [...html.matchAll(/<(?:script|link|img|source|video)\b[^>]*?\s(?:src|href|poster)="([^"]+)"/g)].map(m => m[1]).filter(u => !/^(?:https?:|data:|blob:|#)/.test(u));

/* ---------- Regras escritas nos arquivos ---------- */
teste("todo css e js do ISCA leva o mesmo ?v= no index.html", () => {
  const nossos = pedidosDaPagina.filter(u => /^(?:assets|js)\/.*\.(?:css|js)\b/.test(u)); certo(nossos.length > 30, "só achei " + nossos.length);
  const ruins = nossos.filter(u => !u.endsWith("?v=" + N)); certo(!ruins.length, `diferente de ?v=${N}: ` + ruins.join(", "));
});
teste("sw.js, app.js, pwa.js e cada css dizem a mesma versão", () => {
  for (const f of ["js/app.js", "js/pwa.js"]) certo(ler(f).includes(`const VERSAO = "${N}"`), f + " com outra versão");
  for (const [, n] of html.matchAll(/href="assets\/([\w-]+)\.css/g)) certo(ler(`assets/${n}.css`).startsWith(`:root { --versao-${n}: ${N}; }`), n + ".css sem a versão na primeira linha");
});
teste("CORE tem tudo o que o index.html carrega, sem repetir", () => {
  const falta = [...new Set(pedidosDaPagina.map(u => u.split("?")[0]))].filter(u => !CORE.includes(u) && !/\.mp4$|^extensao\//.test(u)); certo(!falta.length, "fora do CORE: " + falta.join(", "));
  certo(new Set(CORE).size === CORE.length, "arquivo repetido no CORE"); const sem = CORE.filter(f => f !== "./" && !MARCAS[f]); certo(!sem.length, "sem impressão digital: " + sem.join(", "));
});
teste("impressões digitais batem com os arquivos (senão: node tools/versao.js)", () => {
  const agora = marcas(), dif = [...new Set([...Object.keys(agora), ...Object.keys(MARCAS)])].filter(f => agora[f] !== MARCAS[f]);
  certo(!dif.length, "impressão digital velha, rode node tools/versao.js: " + dif.slice(0, 8).join(", "));
});
teste("quebra de linha do Windows não muda a impressão digital; vendor é byte a byte", () => {
  certo(impressao("js/a.js", Buffer.from("a\r\nb")) === impressao("js/a.js", Buffer.from("a\nb")), "js"); certo(impressao("vendor/a.js", Buffer.from("a\r\nb")) !== impressao("vendor/a.js", Buffer.from("a\nb")), "vendor");
});

/* ---------- Service worker com cache e servidor de mentira ---------- */
const BASE = "https://app.example/isca/";
// Conteúdo pequeno: cada versão tem "<arquivo> v<n>"; o vendor é igual em todas
const conteudo = (arq, n) => arq === "index.html" ? `<script src="js/pwa.js?v=${n}"></script>` : /^vendor\//.test(arq) ? "biblioteca " + arq : `${arq} v${n}`;
const fonte = n => fonteSw.replace(/const VERSION = "[^"]+"/, `const VERSION = "isca-v${n}"`).replace(/const MARCAS = \{[^}]*\}/, () => "const MARCAS = " + JSON.stringify(Object.fromEntries(Object.keys(MARCAS).map(f => [f, impressao(f, Buffer.from(conteudo(f, n)))]))));
function mundo() { return { loja: new Map(), serve: () => N, foraDoAr: false, pedidos: [] }; }
function worker(m, n, src = fonte(n)) {
  const url = r => typeof r === "string" ? new URL(r, BASE).href : r.url;
  const novo = () => { const d = new Map(); return { d, async put(r, x) { d.set(url(r), x); }, async match(r) { const x = d.get(url(r)); return x && x.clone(); }, async delete(r) { return d.delete(url(r)); }, async keys() { return [...d.keys()].map(u => ({ url: u })); } }; };
  const caches = { async open(k) { if (!m.loja.has(k)) m.loja.set(k, novo()); return m.loja.get(k); }, async keys() { return [...m.loja.keys()]; }, async delete(k) { return m.loja.delete(k); } };
  const h = {}, self = { location: new URL(BASE + "sw.js"), registration: { scope: BASE }, clients: { claim() {} }, skipWaiting() { self.pulou = true; }, addEventListener: (t, f) => { h[t] = f; } };
  const buscar = async r => { if (m.foraDoAr) throw new TypeError("sem internet"); certo(r.cache === "reload", "aceitaria a cópia do navegador"); const arq = r.url.slice(BASE.length).split("?")[0] || "index.html"; m.pedidos.push(arq); return new Response(conteudo(arq, m.serve(arq)), { headers: { "content-type": "text/plain" } }); };
  vm.runInNewContext(src, { self, caches, URL, Date, Set, setTimeout() {}, crypto: webcrypto, TextEncoder, TextDecoder, Uint8Array, Response, fetch: buscar, Request: class { constructor(u, o) { this.url = new URL(u, BASE).href; Object.assign(this, o); } } });
  const ev = async (t, x = {}) => { let p; const extras = []; h[t]({ ...x, waitUntil: q => extras.push(q), respondWith: q => { p = q; } }); if (!p) await Promise.all(extras); return p && await p; };
  return { ev, self, atende: t => !!h[t], pedir: async (u, mode = "no-cors") => { const r = await ev("fetch", { request: { method: "GET", url: BASE + u, mode } }); return r && await r.text(); } };
}
const instalar = async (m, n, src) => { const w = worker(m, n, src); await w.ev("install"); await w.ev("activate"); return w; };

teste("conjunto misturado é recusado e a versão anterior continua inteira", async () => {
  for (const velho of ["index.html", "assets/personagens.css", "js/app.js"]) {
    const m = mundo(); m.serve = () => 1; const w1 = await instalar(m, 1); m.serve = arq => arq === velho ? 1 : 2; const w2 = worker(m, 2); let erro = ""; await w2.ev("install").catch(e => { erro = e.message; });
    certo(erro.includes(velho), "instalou com " + velho + " velho"); certo(!w2.self.pulou, "ativou uma versão recusada");
    for (const f of ["index.html", "assets/personagens.css?v=1", "js/app.js?v=1"]) certo(await w1.pedir(f) === conteudo(f.split("?")[0], 1), "a versão 1 mudou: " + f);
    m.serve = () => 2; const w3 = await instalar(m, 2); certo(w3.self.pulou && await w3.pedir("js/app.js?v=2") === "js/app.js v2", "não instalou depois que o servidor ficou inteiro");
  }
});
teste("a página vem de uma versão só, mesmo com o servidor já em outra", async () => {
  const m = mundo(); m.serve = () => 1; const w = await instalar(m, 1); m.serve = () => 2; m.pedidos.length = 0;
  for (const u of ["", "index.html", "index.html?nova=rede"]) certo(await w.pedir(u, "navigate") === conteudo("index.html", 1), "página de outra versão: " + u);
  for (const f of CORE) if (f !== "./") certo(await w.pedir(f) === conteudo(f, 1), "de outra versão: " + f);
  certo(!m.pedidos.length, "foi à rede: " + m.pedidos.join(", "));
});
teste("troca no meio da abertura: a página velha recebe os arquivos dela", async () => {
  const m = mundo(); m.serve = () => 1; await instalar(m, 1); m.serve = () => 2; const w2 = await instalar(m, 2);
  certo(await w2.pedir("assets/personagens.css?v=1") === "assets/personagens.css v1" && await w2.pedir("js/app.js?v=1") === "js/app.js v1", "misturou"); certo(await w2.pedir("js/app.js?v=2") === "js/app.js v2", "não serve a nova");
  m.serve = () => 3; await instalar(m, 3); const c = [...m.loja.get("isca-arquivos").d.keys()]; certo(!c.some(u => u.endsWith("?n=1")) && c.some(u => u.endsWith("?n=2")), "guarda versões demais ou perdeu a anterior");
});
teste("index.html com número diferente do sw.js é recusado (evita recarregar em círculo)", async () => {
  const m = mundo(); m.serve = () => 1; let erro = ""; await worker(m, 2, fonte(1).replace('"isca-v1"', '"isca-v2"')).ev("install").catch(e => { erro = e.message; }); certo(/outra versão/.test(erro), "aceitou");
});
teste("sem internet abre inteira; o vídeo e o que não é do app não são guardados", async () => {
  const m = mundo(); m.serve = () => 1; const w = await instalar(m, 1); m.foraDoAr = true;
  certo(await w.pedir("", "navigate") === conteudo("index.html", 1) && await w.pedir("js/app.js?v=1") === "js/app.js v1", "não abriu"); certo(await w.pedir("nao-existe", "navigate") === conteudo("index.html", 1), "endereço errado sem internet");
  certo(await w.pedir("assets/video/isca-tour.mp4") === undefined && await w.pedir("extensao/isca-extensao.zip") === undefined, "se meteu no que não é dele");
});
teste("modelo de OCR e bibliotecas atravessam as versões sem baixar de novo, só se forem os certos", async () => {
  const lang = Object.keys(MARCAS).find(f => /tesseract\/lang\//.test(f)), m = mundo(); m.serve = () => 1; certo(lang && !CORE.includes(lang), "modelo no CORE");
  const w = await instalar(m, 1); await w.pedir(lang); m.serve = () => 2; m.pedidos.length = 0; const w2 = await instalar(m, 2); certo(await w2.pedir(lang) === conteudo(lang, 2), "modelo errado"); certo(!m.pedidos.some(f => /^vendor\//.test(f)), "baixou de novo: " + m.pedidos.filter(f => /^vendor/.test(f)));
  // vindo da versão 154 (um cache por versão): aproveita o certo e larga o que foi alterado
  const v = mundo(); v.serve = () => 2; const cache = { d: new Map(Object.entries({ [lang]: conteudo(lang, 1), "vendor/lucide.min.js": "alterado", "js/app.js": "js/app.js v1" }).map(([f, t]) => [BASE + f, new Response(t)])), async keys() { return [...this.d.keys()].map(u => ({ url: u })); }, async match(r) { return this.d.get(r.url).clone(); } };
  v.loja.set("isca-v154", cache); const w3 = await instalar(v, 2); certo(!v.loja.has("isca-v154"), "sobrou o cache antigo"); certo(!v.pedidos.includes(lang) && v.pedidos.includes("vendor/lucide.min.js"), "não aproveitou ou aceitou alterado");
  certo(await w3.pedir(lang) === conteudo(lang, 2) && await w3.pedir("vendor/lucide.min.js") === conteudo("vendor/lucide.min.js", 2) && await w3.pedir("js/app.js?v=2") === "js/app.js v2", "serviu errado");
});
teste("?n= inventado não enche o aparelho", async () => {
  const m = mundo(); m.serve = () => 1; const w = await instalar(m, 1), d = m.loja.get("isca-arquivos").d, antes = d.size; for (let i = 0; i < 200; i++) { await w.pedir("index.html?n=" + i, "navigate"); await w.pedir("js/app.js?v=" + (1000 + i)); } certo(d.size === antes, `de ${antes} para ${d.size}`);
});

/* ---------- js/pwa.js: quando recarrega sozinho e quando só avisa ---------- */
function pagina({ v = N, css = N, busca = "", hash = "", campo = "", resultado = false, worker: comWorker = true } = {}) {
  const ouv = {}, swOuv = {}, idas = [], avisos = [], perguntas = [], K = { toast: t => avisos.push(t) }, controller = { postMessage: x => perguntas.push(x) };
  const el = { classList: { contains: () => !resultado, remove() {} } }, link = { getAttribute: () => "assets/oceano.css?v=" + v };
  const c = { K, ISCA: K, URL, setTimeout: f => f(), matchMedia: () => ({ matches: true }), getComputedStyle: () => ({ getPropertyValue: () => ` ${css}` }), addEventListener: (t, f) => { (ouv[t] = ouv[t] || []).push(f); },
    location: { protocol: "https:", pathname: "/isca/", search: busca, hash, replace: u => idas.push(u) }, history: { state: null, replaceState: (a, b, u) => { c.endereco = u; } },
    navigator: comWorker ? { userAgent: "", serviceWorker: { controller, addEventListener: (t, f) => { swOuv[t] = f; }, register: async () => ({ addEventListener() {} }) } } : { userAgent: "" },
    document: { currentScript: { src: BASE + "js/pwa.js" + (v ? "?v=" + v : "") }, readyState: "loading", documentElement: {}, addEventListener() {}, getElementById: id => id === "result" ? el : null, querySelectorAll: s => /link/.test(s) ? [link] : [{ value: campo, defaultValue: "" }] } };
  c.window = c; vm.runInNewContext(ler("js/pwa.js"), c);
  return { idas, avisos, perguntas, c, ev: t => (ouv[t] || []).forEach(f => f({})), worker: n => swOuv.message({ data: { isca: n } }), trocou: () => swOuv.controllerchange() };
}
teste("página inteira não recarrega; sem service worker também confere", () => {
  const p = pagina(); p.ev("load"); p.worker(N); certo(!p.idas.length && !p.avisos.length && p.perguntas.length === 1, "mexeu à toa"); p.trocou(); certo(p.perguntas.length === 2, "não perguntou a versão ao trocar");
  for (const o of [{ css: "1" }, { v: "1", css: "1" }, { v: "" }]) { const q = pagina({ ...o, worker: false }); certo(q.idas.length === 1 && q.idas[0] === "/isca/?nova=rede", JSON.stringify(o) + " -> " + q.idas); }
});
teste("nunca recarrega em círculo e limpa o endereço", () => {
  const p = pagina({ css: "1", busca: "?shot=1&nova=rede" }); certo(!p.idas.length && p.avisos.length === 1, "tentou pela rede duas vezes"); p.ev("load"); certo(p.c.endereco === "/isca/?shot=1", p.c.endereco);
  p.worker("999"); certo(p.idas.length === 1 && /nova=999$/.test(p.idas[0]), "não trocou pelo app guardado"); p.worker("999"); certo(p.idas.length === 1, "repetiu");
  const q = pagina({ busca: "?nova=999" }); q.worker("998"); q.worker("997"); certo(!q.idas.length && q.avisos.length === 1, "círculo"); q.ev("load"); certo(q.c.endereco === "/isca/", q.c.endereco);
});
teste("versão nova: recarrega se ninguém mexeu; senão avisa e não perde nada", () => {
  const p = pagina(); p.worker("999"); certo(p.idas[0] === "/isca/?nova=999", "não recarregou");
  const casos = { digitou: [{ campo: "texto" }], resultado: [{ resultado: true }], compartilhado: [{ hash: "#compartilhado" }], tecla: [{}, "keydown"], toque: [{}, "pointerdown"], colou: [{}, "paste"], soltou: [{}, "drop"] };
  for (const [nome, [o, e]] of Object.entries(casos)) { const q = pagina(o); if (e) q.ev(e); q.worker("999"); certo(!q.idas.length, "recarregou com " + nome); certo(q.avisos.length === 1 && /recarregue a página/.test(q.avisos[0]), "não avisou: " + nome); }
});

(async () => {
  for (const [nome, fn] of fila) { try { await fn(); console.log("ok    " + nome); } catch (e) { falhas++; console.log("FALHA " + nome + " -> " + e.message); } }
  console.log(falhas ? falhas + " falha(s)" : "tudo certo"); process.exit(falhas ? 1 : 0);
})();
