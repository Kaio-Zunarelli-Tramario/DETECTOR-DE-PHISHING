/* Segurança da tela (pacote C, v150): roda o app.js, o sw.js, o vovo.js e o abertura.js de verdade num DOM de mentira.
   Uso: node tests/seg-tela.js  (saída 1 se algo falhar; sem rede e sem navegador) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = process.env.ALVO || path.join(__dirname, ".."), ler = f => fs.readFileSync(path.join(root, f), "utf8");
const falhas = [];
const testes = [];
const teste = (nome, fn) => testes.push([nome, fn]);
const certo = (cond, msg) => { if (!cond) throw new Error(msg); };
const espera = ms => new Promise(r => setTimeout(r, ms));

/* ---------- DOM de mentira ---------- */
function montar() {
  const nos = new Map(), msgs = [], pedidos = [], docEv = {}, winEv = {}, cachesFalso = {};
  let n = 0;
  const no = id => {
    const at = {}, ev = {}, cl = new Set();
    const base = { id, value: "", checked: id === "toggle-ml", textContent: "", _h: "", dataset: {}, children: [], isConnected: true, at, ev, cl, files: [], open: false, hidden: false, offsetHeight: 80, offsetWidth: 10, clicado: 0,
      get innerHTML() { return this._h; }, set innerHTML(v) { this._h = String(v); this.textContent = this._h.replace(/<[^>]+>/g, ""); },
      get className() { return [...cl].join(" "); }, set className(v) { cl.clear(); String(v).split(/\s+/).filter(Boolean).forEach(x => cl.add(x)); },
      style: { setProperty(k, v) { this[k] = v; } },
      classList: { add: (...a) => a.forEach(x => cl.add(x)), remove: (...a) => a.forEach(x => cl.delete(x)), toggle: (x, f) => { const on = f === undefined ? !cl.has(x) : !!f; on ? cl.add(x) : cl.delete(x); return on; }, contains: x => cl.has(x) },
      setAttribute: (k, v) => { at[k] = String(v); }, getAttribute: k => at[k] ?? null, removeAttribute: k => { delete at[k]; },
      addEventListener: (t, f) => { (ev[t] = ev[t] || []).push(f); }, dispatchEvent() {},
      click() { base.clicado++; (ev.click || []).forEach(f => f({ target: base, preventDefault() {}, stopPropagation() {} })); }, requestSubmit() { base.enviado = true; },
      focus() { ctx.document.activeElement = base; }, closest: () => null, contains: () => false, matches: () => false,
      querySelector: s => get(id + " " + s), querySelectorAll: () => [], appendChild(x) { base.children.push(x); if (id === "chat-body") msgs.push(x); }, append(...x) { base.children.push(...x); }, remove() { base.isConnected = false; }, scrollIntoView() {}, getClientRects: () => [], getBoundingClientRect: () => ({ top: 0, left: 0, width: 0, height: 0 }) };
    return new Proxy(base, { get: (t, k) => k in t ? t[k] : k === "firstElementChild" ? get(id + ">1") : undefined, set: (t, k, v) => { t[k] = v; return true; } });
  };
  const get = id => { if (!nos.has(id)) nos.set(id, no(id)); return nos.get(id); };
  const ctx = { console: { log() {}, error() {}, warn() {} }, URL, atob, btoa, TextDecoder, TextEncoder, AbortController, Response, Blob, setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 5)), clearTimeout };
  ctx.URL = class extends URL { static createObjectURL() { return "blob:x"; } static revokeObjectURL() {} };
  ctx.window = ctx; ctx.self = ctx; ctx.top = ctx;
  ctx.File = class { constructor(p, nome, o) { this.name = nome; this.type = o.type; this.size = p[0].size; this.p = p; } text() { return Promise.resolve("oi"); } };
  ctx.document = { readyState: "loading", addEventListener: (t, f) => { (docEv[t] = docEv[t] || []).push(f); }, dispatchEvent() {}, getElementById: get, querySelector: s => s[0] === "#" && !/[ \[]/.test(s) ? get(s.slice(1)) : get(s), querySelectorAll: () => [], createElement: () => get("novo" + n++), documentElement: get("html"), body: get("body-pagina"), activeElement: null };
  get("#plan-tabs .active").dataset.tab = "now";
  ["result", "falha", "ocr-error", "form-error"].forEach(id => get(id).cl.add("hidden")); // como no index.html
  const guardado = new Map();
  cachesFalso.open = async () => ({ match: async k => guardado.get(k), delete: async k => guardado.delete(k), put: async (k, v) => { guardado.set(k, v); } });
  Object.assign(ctx, { MutationObserver: class { observe() {} }, matchMedia: () => ({ matches: true }), navigator: { userAgent: "x", clipboard: { writeText: async t => { ctx.copiado = t; } } }, location: { hash: "", href: "http://localhost/", protocol: "http:", hostname: "localhost", pathname: "/", search: "" }, history: { replaceState() { ctx.location.hash = ""; } }, caches: cachesFalso,
    requestAnimationFrame: () => 0, performance: { now: () => 0 }, addEventListener: (t, f) => { (winEv[t] = winEv[t] || []).push(f); }, scrollTo() {}, innerWidth: 1300, Event: class {}, getComputedStyle: () => ({}),
    confirm: m => { ctx.perguntou = m; return ctx.resposta; },
    fetch: async (u, o = {}) => { pedidos.push([String(u), o.body]); if (/api\/tags/.test(u)) return { ok: true, json: async () => ({ models: [{ name: "llama3.2:latest", size: 2e9 }] }) }; return new Response('{"message":{"content":"resposta do modelo"}}\n'); } });
  vm.createContext(ctx);
  ["knowledge", "datasets", "corpus-br", "engine", "parsers", "cabecalho", "feedback", "lumi-kb", "lumi-passos", "lumi-imagem", "vovo", "boleto", "links", "chat", "app"].forEach(f => vm.runInContext(ler("js/" + f + ".js"), ctx, { filename: f + ".js" }));
  const visivel = id => !get(id).cl.has("hidden");
  return { ctx, K: ctx.ISCA, get, visivel, msgs, pedidos, docEv, winEv, guardado,
    enviar: () => get("email-form").ev.submit[0]({ preventDefault() {} }),
    limparTela: () => get("btn-clear").ev.click[0]({}),
    quebrar: async fn => { const E = ctx.ISCA.engine, a = E.analyze; E.analyze = () => { throw new Error("quebrou de propósito"); }; try { return await fn(); } finally { E.analyze = a; } } };
}
let T; const tela = () => T || (T = montar());
const BOA = "Mãe, cheguei bem. Vou almoçar aí domingo.", GOLPE = "Seu CPF será suspenso hoje. Regularize: http://regulariza-cpf.example";
function analisarBoa(t) { t.limparTela(); t.get("body").value = BOA; t.enviar(); certo(t.visivel("result") && t.get("verdict-title").textContent.startsWith("Parece seguro"), "a mensagem boa não deu resultado"); }
function soFalha(t, onde) { certo(!t.visivel("result"), onde + ": o resultado antigo continua na tela"); certo(t.visivel("falha"), onde + ": a tela não diz que não conseguiu analisar"); }

/* ---------- C1 ---------- */
teste("C1 erro na análise esconde o resultado antigo e avisa (botão, histórico, treino)", async () => {
  const t = tela();
  analisarBoa(t); t.get("body").value = "constructor: x"; await t.quebrar(() => t.enviar()); soFalha(t, "Escanear");
  t.enviar(); certo(t.visivel("result") && !t.visivel("falha"), "o aviso de falha não some quando a análise seguinte dá certo");
  await t.quebrar(() => t.get("history").ev.click[0]({ target: { closest: () => ({ dataset: { h: "0" } }) } })); soFalha(t, "histórico");
  analisarBoa(t); await t.quebrar(() => t.get("fb-phish").click()); soFalha(t, "treino");
  t.K.feedback.limpar();
});
teste("C1 erro ao desenhar a tela também esconde", async () => {
  const t = tela(); analisarBoa(t);
  const a = t.K.cabecalho.html; t.K.cabecalho.html = () => { throw new Error("x"); };
  try { t.enviar(); } finally { t.K.cabecalho.html = a; } soFalha(t, "render");
  const E = t.K.engine, b = E.analyze; E.analyze = i => Object.assign(b(i), { percent: NaN }); try { t.enviar(); } finally { E.analyze = b; } soFalha(t, "porcentagem que não é número");
});
teste("C1 arquivo, print, câmera e colar que falham escondem o resultado antigo", async () => {
  const t = tela(), arq = o => Object.assign({ name: "a.eml", type: "", size: 10, text: async () => "Received: x\nFrom: a@b.example\n\noi" }, o);
  const casos = { "leitura do arquivo": arq({ text: () => Promise.reject(new Error("x")) }), "arquivo gigante": arq({ size: 99e6 }), "tipo errado": arq({ name: "a.bin", type: "application/x" }), "print ilegível": arq({ name: "a.png", type: "image/png" }) };
  for (const [nome, f] of Object.entries(casos)) { analisarBoa(t); const p = t.K.analisarArquivo(f); certo(!t.visivel("result"), nome + ": resultado antigo visível durante a leitura"); await p; await espera(5); soFalha(t, nome); }
  analisarBoa(t); await t.quebrar(() => t.K.analisarArquivo(arq({}))); soFalha(t, "e-mail que quebra o motor");
  analisarBoa(t); await t.quebrar(() => t.K.analisarTexto("x", "câmera")); soFalha(t, "câmera");
  const colar = txt => t.docEv.paste.forEach(f => f({ clipboardData: { items: [], getData: () => txt }, target: { tagName: "DIV" }, preventDefault() {} }));
  analisarBoa(t); await t.quebrar(() => colar(GOLPE)); soFalha(t, "colar");
  analisarBoa(t); const P = t.K.parsers, a = P.parsePasted; P.parsePasted = () => { throw new Error("x"); }; try { colar(GOLPE); } finally { P.parsePasted = a; } soFalha(t, "colar com leitor quebrado");
});
teste("C1 mensagem nova colada não herda remetente nem cabeçalho da anterior", () => {
  const t = tela(); t.limparTela();
  t.get("sender").value = "Ana <ana@empresa.example>"; t.get("headers").value = "Authentication-Results: x; dmarc=pass"; t.get("body").value = BOA; t.enviar();
  t.docEv.paste.forEach(f => f({ clipboardData: { items: [], getData: () => GOLPE }, target: { tagName: "DIV" }, preventDefault() {} }));
  certo(t.get("body").value === GOLPE && !t.get("sender").value && !t.get("headers").value, "herdou: " + t.get("sender").value + t.get("headers").value);
});
teste("C1 o texto do aviso não deixa dúvida", () => {
  const m = ler("index.html").match(/<div[^>]*id="falha"[\s\S]*?id="btn-falha-print"/); certo(m, "sem cartão de falha no index.html");
  const s = m[0].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  certo(/Não consegui analisar esta mensagem\. Trate como suspeita: não clique, não pague e confirme pelo canal oficial\./.test(s) && /não (?:quer dizer|significa) que ela é segura/.test(s), "texto: " + s);
  certo(!/%|BAIXO/.test(s) && /role="alert"/.test(m[0]), "cartão com nota ou sem role=alert");
});
teste("C1 leitor de tela sempre lê o que está na tela; foco só quando a pessoa pediu", () => {
  const t = tela(), v = t.get("verdict-title"); t.limparTela();
  t.get("body").value = GOLPE; t.enviar(); t.get("body").value = BOA; t.enviar();
  t.ctx.document.activeElement = null;
  t.get("history").ev.click[0]({ target: { closest: () => ({ dataset: { h: "1" } }) } });
  certo(v.at["aria-label"].includes(v.textContent), `na tela "${v.textContent}", no leitor "${v.at["aria-label"]}"`);
  certo(t.ctx.document.activeElement !== v, "roubou o foco sem a pessoa pedir");
});

/* ---------- C2 ---------- */
teste("C2 parte não lida aparece em uma linha e tira o verde", () => {
  const t = tela(); t.limparTela(); const E = t.K.engine, a = E.analyze; let visto;
  E.analyze = i => { visto = i.incompleto; const r = a(i); r.meta.incompleto = ["links"]; return r; };
  try { t.get("body").value = BOA; t.enviar(); } finally { E.analyze = a; }
  certo(Array.isArray(visto), "não passa input.incompleto ao motor");
  certo(t.visivel("nao-li") && /Só li parte dos links/.test(t.get("nao-li").innerHTML), "sem a linha: " + t.get("nao-li").innerHTML);
  certo(!/seguro/i.test(t.get("verdict-title").textContent), "título diz seguro: " + t.get("verdict-title").textContent);
  certo(!/--low/.test(t.get("verdict").style["--lv"]), "continua verde"); certo(!/aprovou/.test(t.get("tico-react-title").textContent), "Tico aprovou");
  certo(!/normal/.test(t.K.vovo.frases({ percent: 3, signals: [], meta: { incompleto: ["links"] } }).frases[0]), "a vovó ouve que é normal");
  analisarBoa(t); certo(!t.visivel("nao-li"), "a linha ficou depois de uma leitura completa");
});
teste("C2 o que o leitor de arquivo não leu chega ao motor e zera na próxima", async () => {
  const t = tela(), P = t.K.parsers, a = P.parseRawEmail, E = t.K.engine, b = E.analyze; const vistos = [];
  P.parseRawEmail = x => Object.assign(a(x), { incompleto: ["imagem"] }); E.analyze = i => { vistos.push([...(i.incompleto || [])]); return b(i); };
  try {
    await t.K.analisarArquivo({ name: "a.eml", type: "", size: 9, text: async () => "Received: x\nFrom: a@b.example\nSubject: oi\n\noi" });
    certo(t.visivel("nao-li") && /imagem/.test(t.get("nao-li").innerHTML), "sem aviso de imagem");
    t.limparTela(); t.get("body").value = BOA; t.enviar();
  } finally { P.parseRawEmail = a; E.analyze = b; }
  certo(vistos[0].join() === "imagem" && !vistos[1].length, JSON.stringify(vistos));
});

/* ---------- C3 ---------- */
teste("C3 crise nunca vai ao Ollama e a falha da resposta não trava a conversa", async () => {
  const t = tela(), C = t.K.chat, u0 = C.urgente, l0 = C.localAnswer;
  C.urgente = q => /quero morrer/.test(q) ? "<p>Ligue 188</p>" : null;
  const perguntar = async q => { t.get("chat-input").value = q; t.get("chat-form").ev.submit[0]({ preventDefault() {} }); await espera(40); };
  try {
    await C.probeOllama();
    t.get("ollama-model").ev.change[0]({ target: { value: "llama3.2:latest" } }); certo(!/local/i.test(t.get("chat-engine").textContent) && /Ollama neste computador/.test(t.get("chat-engine").textContent), "rótulo: " + t.get("chat-engine").textContent);
    t.pedidos.length = 0; await perguntar("quero morrer");
    certo(!t.pedidos.length, "a crise foi para o modelo"); const tudo = () => [...Array(400).keys()].map(i => t.get("novo" + i).innerHTML).join("\n"); certo(/Ligue 188/.test(tudo()), "não mostrou a ajuda");
    await perguntar("o que é phishing?"); certo(t.pedidos.length === 1 && !/quero morrer/.test(t.pedidos[0][1]), "a crise foi junto na pergunta seguinte");
    C.urgente = () => { throw new Error("x"); }; t.pedidos.length = 0; await perguntar("oi"); certo(!t.pedidos.length, "sem a checagem de crise, não pode mandar ao modelo");
    C.urgente = () => null; t.get("ollama-model").ev.change[0]({ target: { value: "" } }); C.localAnswer = () => { throw new Error("x"); }; await perguntar("oi"); certo(/Não consegui responder/.test(tudo()), "erro na resposta deixa os três pontinhos para sempre");
  } finally { C.urgente = u0; C.localAnswer = l0; }
});

/* ---------- C4 e C6 ---------- */
teste("C4 na dúvida, nunca ligar para o número da mensagem", () => {
  const f = tela().K.vovo.frases, m = f({ percent: 30, signals: [{ id: "x", label: "x" }] }).frases;
  certo(/verso do cartão/.test(m[2]) && /não use o telefone nem o link/i.test(m[2]), m[2]);
  const s = f({ percent: 80, signals: [{ id: "sextortion", label: "x" }, { id: "crypto", label: "x" }] }).frases.join(" "); certo(!/dinheiro fácil/.test(s) && /ameaça/.test(s), s);
  certo(!/Não achei sinais/.test(f({ percent: 10, signals: [{ id: "x", label: "x" }] }).frases[1]), "nega sinal que existe"); certo(/Não achei sinais/.test(f({ percent: 1, signals: [] }).frases[1]), "sem sinal deve dizer que não achou");
});
teste("C6 quem já pagou acha ajuda sem analisar nada e no risco baixo", async () => {
  const t = tela(); analisarBoa(t); certo(t.visivel("btn-jacliquei"), "botão escondido no BAIXO");
  t.limparTela(); const antes = t.msgs.length; t.get("btn-ja-cai").click(); await espera(20); certo(t.msgs.length > antes, "o atalho não abre nada");
  certo(/id="btn-ja-cai"[^>]*>[\s\S]{0,80}Já paguei ou cliquei/.test(ler("index.html")), "sem o botão na entrada");
});

/* ---------- C5 ---------- */
const LOCAL = { name: "Microsoft Maria - Portuguese (Brazil)", lang: "pt-BR", localService: true }, ONLINE = { name: "Microsoft Thalita Online (Natural) - Portuguese (Brazil)", lang: "pt-BR", localService: false };
teste("C5 voz do aparelho primeiro; online só por escolha e com aviso", async () => {
  const t = tela(), c = t.ctx, V = t.K.vovo, ditas = []; c.SpeechSynthesisUtterance = function (x) { this.x = x; };
  const usar = vs => { c.speechSynthesis = { getVoices: () => vs, cancel() {}, resume() {}, speak: u => ditas.push(u) }; };
  usar([ONLINE, LOCAL]); certo(V.vozLocal() === LOCAL, "escolheu " + V.vozLocal().name);
  usar([ONLINE]); certo(!V.vozLocal(), "usou voz online sem a pessoa escolher");
  const antes = new Set(t.get("body-pagina").children); V.abrir({ percent: 80, signals: [], impersonated: [] });
  const el = t.get("body-pagina").children.find(x => !antes.has(x)), q = s => el.querySelector(s);
  await espera(150); certo(!ditas.length, "falou sozinho"); certo(q(".vovo-nota").hidden === false, "não avisa que falta voz no aparelho");
  const sel = q(".vovo-voz").querySelector("select"); sel.value = ONLINE.name; sel.ev.change[0](); await espera(150);
  certo(!ditas.length, "leu pela internet antes de a pessoa ver o aviso"); certo(q(".vovo-online").hidden === false, "sem aviso da voz online");
  q(".vovo-ouvir").ev.click[0](); await espera(150); certo(ditas.length && ditas[0].voice === ONLINE, "a voz escolhida não fala");
  const m = el.innerHTML; certo(/serviço de voz do navegador/.test(m) && /sai do computador/.test(m) && !/Microsoft/.test(m), "aviso errado"); V.fechar();
});

/* ---------- C7 e C8: service worker ---------- */
function sw(src = ler("sw.js"), loja = new Map(), servidor = { v: "ANTIGA", http: new Map() }) {
  const base = "https://app.example/isca/", key = r => typeof r === "string" ? new URL(r, base).href : r.url;
  const baixar = async (u, o) => { if (!(o && /no-cache|reload|no-store/.test(o.cache || "")) && servidor.http.has(u)) return new Response(servidor.http.get(u)); servidor.http.set(u, servidor.v); return new Response(servidor.v); };
  const novo = () => { const m = new Map(); return { m, async put(r, x) { m.set(key(r), x); }, async delete(r) { return m.delete(key(r)); }, async keys() { return [...m.keys()]; }, async match(r, o) { const k = key(r); if (o && o.ignoreSearch) { for (const [a, v] of m) if (a.split("?")[0] === k.split("?")[0]) return v.clone(); return; } const v = m.get(k); return v && v.clone(); }, async addAll(l) { for (const u of l) m.set(key(u), await baixar(key(u), typeof u === "string" ? null : u)); } }; };
  const caches = { async open(k) { if (!loja.has(k)) loja.set(k, novo()); return loja.get(k); }, async keys() { return [...loja.keys()]; }, async delete(k) { return loja.delete(k); } };
  const h = {}, tempos = [], self = { location: new URL(base + "sw.js"), registration: { scope: base }, clients: { claim() {} }, skipWaiting() {}, addEventListener: (t, f) => { h[t] = f; } };
  vm.runInNewContext(src, { self, caches, URL, Date, setTimeout: (f, ms) => { tempos.push([f, ms]); return 0; }, clearTimeout() {}, Request: class { constructor(u, o) { this.url = new URL(u, base).href; this.cache = o && o.cache; } }, Response: class extends Response { static redirect(u, s) { return new Response(null, { status: s, headers: { location: u } }); } }, fetch: (r, o) => baixar(r.url, o) });
  const ev = async (t, x = {}) => { let p; const extras = []; h[t]({ ...x, waitUntil: q => extras.push(q), respondWith: q => { p = q; } }); if (!p) await Promise.all(extras); return p && await p; };
  const compartilhar = (campos, referrer) => { const f = new FormData(); Object.entries(campos).forEach(([k, v]) => f.set(k, v)); return ev("fetch", { request: { method: "POST", url: base + "compartilhar", referrer, formData: async () => f } }); };
  return { ev, loja, servidor, tempos, compartilhar, guardado: async () => { const c = await caches.open("isca-compartilhado"); return [await c.match("compartilhado.json"), await c.match("compartilhado.bin")]; }, abrir: u => ev("fetch", { request: { method: "GET", url: base + u, mode: "no-cors" } }) };
}
teste("C7 compartilhar: outra origem não grava; o sistema grava", async () => {
  for (const ref of ["https://site-malicioso.example/", "http://app.example/isca/", "lixo"]) { const s = sw(), r = await s.compartilhar({ text: "x" }, ref); certo(!(await s.guardado())[0], "gravou de " + ref); certo(r.status === 303 && !/#compartilhado/.test(r.headers.get("location")), "não voltou para a tela normal"); }
  for (const ref of ["", "https://app.example/isca/"]) { const s = sw(), r = await s.compartilhar({ text: "oi" }, ref); certo((await s.guardado())[0] && /#compartilhado$/.test(r.headers.get("location")), "não gravou com referrer '" + ref + "'"); }
});
teste("C7 tetos: 500 mil letras e imagem de 20 MB, sem esconder que cortou", async () => {
  const s = sw(); await s.compartilhar({ text: "a".repeat(600000), title: "b".repeat(9000) }, ""); const d = await (await s.guardado())[0].json();
  certo(d.text.length + d.title.length + d.url.length <= 500000 && d.cortado === true, "texto " + d.text.length + " cortado=" + d.cortado);
  const g = sw(); await g.compartilhar({ arquivo: new File([new Uint8Array(21 * 1024 * 1024)], "p.png", { type: "image/png" }) }, ""); const [j, b] = await g.guardado(); certo(!b && (await j.json()).grande === true, "guardou imagem de 21 MB ou não avisa");
  const p = sw(); await p.compartilhar({ arquivo: new File([new Uint8Array(1000)], "p.png", { type: "image/png" }) }, ""); certo((await p.guardado())[1], "imagem comum não foi guardada");
});
teste("C7 o guardado some na atualização e depois de 10 minutos", async () => {
  const s = sw(); await s.compartilhar({ text: "segredo" }, ""); await s.ev("activate"); certo(!(await s.guardado())[0], "ficou depois de atualizar");
  const t = sw(); await t.compartilhar({ text: "segredo" }, ""); const x = t.tempos.find(([, ms]) => ms === 600000); certo(x, "sem prazo de 10 minutos"); const velho = async w => { const c = w.loja.get("isca-compartilhado"), d = await (await w.guardado())[0].json(); d.quando -= 600001; await c.put("compartilhado.json", new Response(JSON.stringify(d))); }; await velho(t); await x[0](); await espera(5); certo(!(await t.guardado())[0], "o prazo não apaga");
  // o navegador pode desligar o service worker antes do prazo: a próxima abertura confere a idade
  const u = sw(); await u.compartilhar({ text: "segredo" }, ""); await velho(u);
  await u.ev("fetch", { request: { method: "GET", url: "https://app.example/isca/index.html", mode: "navigate" } }); await espera(5); certo(!(await u.guardado())[0], "velho sobrevive à próxima abertura");
});
teste("C7 a tela lê uma vez, apaga, diz de onde veio e não troca o que a pessoa escreveu", async () => {
  const t = tela(), c = t.ctx, chegar = async d => { t.guardado.set("compartilhado.json", new Response(JSON.stringify(d))); c.location.hash = "#compartilhado"; await t.winEv.hashchange[0](); await espera(10); };
  t.limparTela(); c.perguntou = null; await chegar({ title: "", text: GOLPE, url: "" });
  certo(t.get("body").value === GOLPE && t.visivel("result"), "o uso normal deixou de analisar sozinho"); certo(!c.perguntou, "perguntou à toa"); certo(!t.guardado.size, "não apagou depois de ler"); certo(/Recebido pelo Compartilhar/.test(t.get("toast-msg").textContent), t.get("toast-msg").textContent);
  c.perguntou = null; await chegar({ title: "", text: BOA + " Beijo", url: "" }); certo(!c.perguntou && t.get("body").value.endsWith("Beijo"), "perguntou por um texto que já estava analisado");
  t.get("body").value = "rascunho da pessoa"; c.resposta = false; await chegar({ title: "", text: GOLPE, url: "" }); certo(c.perguntou && t.get("body").value === "rascunho da pessoa", "trocou o rascunho sem deixar"); certo(!t.guardado.size, "recusado, mas continua guardado");
  c.resposta = true; await chegar({ title: "", text: GOLPE, url: "" }); certo(t.get("body").value === GOLPE, "aceitou e não trocou");
  t.limparTela(); await chegar({ title: "", text: BOA, url: "", cortado: true }); certo(t.visivel("nao-li"), "cortou o texto e não avisou");
  analisarBoa(t); await chegar({ title: "", text: "", url: "", grande: true }); soFalha(t, "imagem grande demais");
  analisarBoa(t); t.guardado.set("compartilhado.json", new Response("{quebrado")); c.location.hash = "#compartilhado"; await t.winEv.hashchange[0](); soFalha(t, "compartilhado ilegível");
});
teste("C8 atualização recebe a biblioteca nova e ?n= não enche o cache", async () => {
  const s = sw(); await s.ev("install"); await s.ev("activate"); s.servidor.v = "CORRIGIDA";
  const n = sw(ler("sw.js").replace(/const VERSION = "[^"]+"/, 'const VERSION = "isca-v999"'), s.loja, s.servidor); await n.ev("install"); await n.ev("activate");
  certo(await (await n.abrir("vendor/jspdf.umd.min.js")).text() === "CORRIGIDA", "instalou a biblioteca antiga do cache do navegador");
  const c = s.loja.get("isca-v999"), antes = c.m.size; for (let i = 0; i < 500; i++) { await n.abrir("index.html?n=" + i); await n.abrir("vendor/jsQR.min.js?n=" + i); } await espera(5); certo(c.m.size === antes, `cache foi de ${antes} para ${c.m.size}`);
});

/* ---------- C9 ---------- */
teste("C9 dentro de moldura o app some e aparece o link direto", () => {
  const rodar = dentro => { const cl = new Set(), corpo = [], ouv = [], c = { location: { search: "", href: "https://app.example/isca/#x", origin: "https://app.example", pathname: "/isca/" }, document: { documentElement: { classList: { add: x => cl.add(x) } }, addEventListener: (_, f) => ouv.push(f), createElement: () => ({ setAttribute() {}, append(...x) { this.f = x; } }), body: { appendChild: x => corpo.push(x), prepend: x => corpo.push(x) } } }; c.window = c; c.self = c; c.top = dentro ? {} : c; vm.runInNewContext(ler("js/abertura.js"), c); ouv.forEach(f => f()); return { cl, corpo }; };
  const d = rodar(true), f = rodar(false); certo(d.cl.has("emoldurado") && d.corpo.length === 1, "não esconde o app"); certo(/Abra o ISCA direto/.test(JSON.stringify(d.corpo)), "sem o link"); certo(!f.cl.has("emoldurado") && !f.corpo.length && f.cl.has("abrindo"), "fora da moldura mudou");
  certo(/html\.emoldurado body > :not\(\.moldura\)\s*\{[^}]*display:\s*none\s*!important/.test(ler("assets/oceano.css")), "sem a regra que esconde");
});
teste("C9 arquivo solto fora do quadro é analisado, não aberto pelo navegador", async () => {
  const t = tela(); analisarBoa(t); let parou = 0;
  const arq = { name: "a.eml", type: "", size: 9, text: async () => "Received: x\nFrom: a@b.example\nSubject: oi\n\n" + GOLPE };
  const e = o => Object.assign({ defaultPrevented: false, preventDefault() { parou++; }, target: { closest: () => null }, dataTransfer: { types: ["Files"], files: [arq] } }, o), soltar = x => (t.docEv.drop || []).forEach(f => f(x));
  (t.docEv.dragover || []).forEach(f => f(e())); soltar(e()); await espera(20); certo(parou === 2, "o navegador abriria o arquivo"); certo(t.get("body").value.includes("regulariza-cpf"), "não analisou");
  t.limparTela(); soltar(e({ defaultPrevented: true })); await espera(10); certo(!t.get("body").value, "analisou duas vezes o que o quadro ou a Lumi já receberam");
  parou = 0; soltar(e({ target: { closest: () => ({}) }, dataTransfer: { types: ["text/plain"], files: [] } })); certo(!parou, "impediu arrastar texto para um campo");
});

/* ---------- C10 ---------- */
teste("C10 contraste das cores de risco e botões >= 4,5", () => {
  const h = x => [0, 2, 4].map(i => parseInt(x.slice(1 + i, 3 + i), 16)), L = c => { const [r, g, b] = h(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; }, cr = (a, b) => { a = L(a); b = L(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
  const oc = ler("assets/oceano.css"), pe = ler("assets/personagens.css"), vals = k => [...oc.matchAll(new RegExp("^\\s*--" + k + ":\\s*(#[0-9a-f]{6}|var\\(--oc-orange\\))", "gmi"))].map(m => m[1][0] === "#" ? m[1] : oc.match(/--oc-orange:\s*(#[0-9a-f]{6})/i)[1]);
  for (const k of ["low", "med", "high", "extreme"]) { const [e, c] = vals(k); for (const [n, cor, f] of [["escuro", e, "#06326f"], ["claro", c, "#f2fbff"]]) certo(cr(cor, f) >= 4.5, `${n} ${k}: ${cr(cor, f).toFixed(2)}`); }
  const b = pe.match(/\.tour-bubble \.btn\.primary \{[^}]*background: (#[0-9a-f]{6})/i)[1]; certo(cr("#ffffff", b) >= 4.5, "passo a passo: " + cr("#ffffff", b).toFixed(2));
  for (const s of ["\\.tr-tag\\.golpe", "\\.tr-x:hover"]) { const m = oc.match(new RegExp(s + " \\{ background: ([^;]+);")); certo(m && m[1][0] === "#" && cr("#ffffff", m[1]) >= 4.5, s + ": letra branca sobre " + (m && m[1])); }
});
teste("C10 nomes dos botões e aviso do andamento do print", () => {
  const h = ler("index.html"); certo(/id="ocr-status"[^>]*role="status"/.test(h), "andamento do print sem role=status");
  const ruins = [...h.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].filter(([, a, d]) => !/aria-label=/.test(a) && !d.replace(/<[^>]+>/g, "").replace(/&times;|×/g, "").trim()).map(m => m[1].slice(0, 80)); certo(!ruins.length, "botão sem nome: " + ruins.join(" | "));
  const app = ler("js/app.js"); certo(!/class="tr-x"(?![^>]*aria-label)/.test(app), "× do treino sem nome"); certo(!/Lendo texto do print… \$\{/.test(app), "o leitor de tela falaria cada porcentagem");
  certo(!/Você interagiu\?|<b>Assistente local<\/b>/.test(app), "a tela cita um nome que não existe");
});
teste("C10 janela da vovó: resto inerte e foco de volta", () => {
  const t = tela(), corpo = t.get("body-pagina"), lado = t.get("lado"), quem = t.get("btn-qualquer"); corpo.children.push(lado); quem.focus();
  const antes = new Set(corpo.children); t.K.vovo.abrir({ percent: 1, signals: [] }); const el = corpo.children.find(x => !antes.has(x)); certo(lado.inert === true, "o Tab escapa da janela"); certo(!el.inert, "a própria janela ficou inerte");
  t.K.vovo.fechar(); certo(lado.inert === false, "a página ficou travada"); certo((t.ctx.document.activeElement || {}).id === "btn-qualquer", "o foco não voltou"); lado.inert = false;
});
teste("C10 passos de emergência e textos novos em inglês e espanhol", () => {
  const src = ler("js/i18n.js"), D = eval(src.match(/const D = (\[[\s\S]*?\n  \]);/)[1]), n = s => s.replace(/\s+/g, " ").trim(), S = new Set(D.map(l => n(l[0]))), E = tela().K.engine, falta = [];
  const ver = s => { if (!S.has(n(s))) falta.push(s); };
  for (const body of [BOA, "Preciso que você faça uma transferência urgente de R$ 48.000 para um fornecedor hoje. Pedido confidencial, não comente com ninguém.", "Mudamos a conta bancária do fornecedor. Pague o boleto na nova conta."]) { const i = E.analyze({ body }).recommendations.interacao; ["paguei", "senha", "cliquei", "liguei"].forEach(k => i[k].forEach(ver)); }
  const h = [null, "paguei", "senha", "cliquei", "liguei"].map(k => E.interacaoHtml(E.analyze({ body: BOA }).recommendations, k, x => x)).join(""); [...h.matchAll(/>([^<]{4,})</g)].forEach(m => ver(m[1]));
  const f = ler("index.html").match(/<div[^>]*id="falha"[\s\S]*?<\/button>/)[0]; [...f.matchAll(/>([^<]*[a-zà-ú]{3}[^<]*)</gi)].forEach(m => ver(m[1]));
  [...ler("js/app.js").match(/const NAO_LI = \{[^}]*\}/)[0].matchAll(/"([^"]+)"/g)].forEach(m => ver(m[1]));
  if (process.env.LISTA) console.log([...new Set(falta)].join("\n")); certo(!falta.length, falta.length + " sem tradução: " + falta.slice(0, 5).join(" | "));
});
teste("C10 resumo e indicadores dizem quando e com qual versão", async () => {
  const t = tela(), v = ler("sw.js").match(/VERSION = "isca-v([^"]+)"/)[1]; analisarBoa(t); await t.get("btn-copy").ev.click[0](); await espera(5);
  for (const s of [t.ctx.copiado, t.K.indicadores(t.K.engine.analyze({ body: BOA }))]) certo(new RegExp("\\b" + v + "\\b").test(s) && /\d{2}\/\d{2}\/\d{4}/.test(s), `sem data ou versão ${v}: ${String(s).slice(0, 160)}`);
});
teste("CSP intacta", () => {
  const c = ler("index.html").match(/Content-Security-Policy" content="([^"]+)"/)[1]; certo(!/script-src[^;]*'unsafe-(?:inline|eval)'/.test(c) && /default-src 'none'/.test(c), "CSP afrouxada");
  ["js/app.js", "js/vovo.js", "js/abertura.js", "js/i18n.js", "js/pwa.js"].forEach(f => certo(!/\b(?:localStorage|sessionStorage|indexedDB)\s*[.[]|document\.cookie/.test(ler(f)), f + " guarda dados"));
});

(async () => {
  for (const [nome, fn] of testes) { try { await fn(); console.log("✓ " + nome); } catch (e) { falhas.push(nome); console.log("✗ " + nome + "\n    " + (process.env.PILHA ? e.stack : e.message)); } }
  console.log(falhas.length ? `\nTela: ${falhas.length} de ${testes.length} falharam.` : `\nTela: ${testes.length} de ${testes.length} certos.`);
  process.exit(falhas.length ? 1 : 0);
})();
