/* Idioma: a interface inteira tem inglês e espanhol, a frase do resultado também, e voltar ao português devolve o texto igualzinho.
   Uso: node tests/seg-idioma.js  (saída 1 se algo falhar; sem rede e sem navegador) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = process.env.ALVO || path.join(__dirname, ".."), ler = f => fs.readFileSync(path.join(root, f), "utf8");
const certo = (c, m) => { if (!c) throw new Error(m); }, norm = s => s.replace(/\s+/g, " ").trim();
const mostra = l => l.length + ": " + l.slice(0, 12).join(" | ");

/* ---------- DOM de mentira, só com o que o i18n.js usa ---------- */
const guardado = new Map(), uma = (k, f) => { if (!guardado.has(k)) guardado.set(k, f()); return guardado.get(k); };
const combina = (el, c) => { // seletor simples: tag, #id, .classe, [atributo], :not(.classe)
  const { nunca, nega, partes } = uma("c" + c, () => ({ nunca: /[+>~]|:first/.test(c), nega: (c.match(/:not\(\.([\w-]+)\)/) || [])[1], partes: c.replace(/:not\([^)]*\)/, "").match(/[#.]?[\w-]+|\[[^\]]+\]/g) || [] }));
  return !nunca && !(nega && el.classe.includes(nega)) && partes.every(p => p[0] === "#" ? el.at.id === p.slice(1) : p[0] === "." ? el.classe.includes(p.slice(1)) : p[0] === "[" ? p.slice(1, -1) in el.at : el.tag === p);
};
const casa = (el, sel) => uma("s" + sel, () => sel.split(",").map(s => s.trim().split(/\s+/))).some(s => {
  const p = [...s]; if (!combina(el, p.pop())) return false;
  let a = el.parentElement; while (p.length) { const q = p.pop(); while (a && !combina(a, q)) a = a.parentElement; if (!a) return false; a = a.parentElement; }
  return true;
});
class El {
  constructor(tag, at = {}, pai = null) { Object.assign(this, { nodeType: 1, tag, at, parentElement: pai, filhos: [], classe: (at.class || "").split(/\s+/), dataset: {}, classList: { toggle() {} } }); if (pai) pai.filhos.push(this); }
  texto(v) { const t = { nodeType: 3, nodeValue: v, parentElement: this }; this.filhos.push(t); return t; }
  matches(s) { return casa(this, s); }
  closest(s) { const c = this.perto || (this.perto = new Map()); if (!c.has(s)) c.set(s, casa(this, s) ? this : this.parentElement ? this.parentElement.closest(s) : null); return c.get(s); }
  getAttribute(a) { return a in this.at ? this.at[a] : null; }
  setAttribute(a, v) { this.at[a] = v; }
  todos() { return this.filhos.flatMap(f => f.nodeType === 1 ? [f, ...f.todos()] : [f]); }
  querySelectorAll(s) { return this.todos().filter(e => e.nodeType === 1 && casa(e, s)); }
}
const body = new El("body");
{ // index.html de verdade
  const h = ler("index.html").replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/g, ""), i = h.indexOf("<body");
  const sai = s => s.replace(/&nbsp;/g, "\u00a0").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
  let pai = body;
  for (const m of h.slice(h.indexOf(">", i) + 1, h.indexOf("</body>")).matchAll(/<(\/?)([a-z0-9]+)((?:[^>"]|"[^"]*")*)>|([^<]+)/gi)) {
    if (m[4]) { pai.texto(sai(m[4])); continue; }
    if (m[1]) { let e = pai; while (e && e.tag !== m[2]) e = e.parentElement; if (e && e.parentElement) pai = e.parentElement; continue; }
    const at = {}; for (const a of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) at[a[1]] = sai(a[2] || "");
    const e = new El(m[2], at, pai); if (!/^(input|img|br|hr|meta|link|source|track|wbr|path)$/.test(m[2])) pai = e;
  }
}
const document = { readyState: "complete", body, documentElement: {}, getElementById: () => null, querySelectorAll: () => [], createTreeWalker: r => { const l = r.todos().filter(x => x.nodeType === 3); let i = 0; return { nextNode: () => l[i++] || null }; } };
const ctx = { console, URL, document, navigator: { language: "pt-BR" }, NodeFilter: { SHOW_TEXT: 4 } }; ctx.window = ctx; vm.createContext(ctx);
const fonte = ler("js/i18n.js");
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js", "i18n.js"].forEach(f => vm.runInContext(ler("js/" + f), ctx, { filename: f }));
const { i18n, engine: E } = ctx.ISCA;

/* ---------- textos ---------- */
const tabela = n => vm.runInNewContext("(" + fonte.match(new RegExp("const " + n + " = (\\[[\\s\\S]*?\\n  \\]);"))[1] + ")");
const D = tabela("D"), M = tabela("M");
const IGUAIS = new Set(D.filter(l => norm(l[0]) === norm(l[1]) || norm(l[0]) === norm(l[2])).map(l => norm(l[0])));
const NEUTRO = /^(ISCA|Tico|Lumi|Concha|Ctrl|Star|PT|EN|ES|Português|English|Español|9 min|Kaio Zunarelli Tramario|Gmail|Yahoo Mail|Proton Mail|Outlook \/ .*|Apple Mail .*|UOL \/ .*|SMS|CVV 188|PDF|×|&times;|APWG.*)$/;
const FORA = "code,textarea,[translate],.mono,.src-tag,.fontes-lista,#ollama-wrap";
const foto = r => r.todos().flatMap(x => x.nodeType === 3 ? [x.nodeValue] : ["placeholder", "title", "aria-label", "alt"].map(a => x.getAttribute(a) || ""));
const sobra = (r, l) => { // o que continua igual ao português
  i18n.definir("pt"); const nos = [], pt = [];
  r.todos().forEach(x => { if (x.nodeType === 3) { if (!x.parentElement.closest(FORA)) { nos.push(() => x.nodeValue); pt.push(x.nodeValue); } } else if (!x.closest(FORA)) ["placeholder", "title", "aria-label", "alt"].forEach(a => { if (x.getAttribute(a)) { nos.push(() => x.getAttribute(a)); pt.push(x.getAttribute(a)); } }); });
  i18n.definir(l); const falta = pt.filter((t, i) => { const n = norm(t); return /[A-Za-zÀ-ú]{2}/.test(n) && nos[i]() === t && !IGUAIS.has(n) && !NEUTRO.test(n) && !/^[\w./:@-]+\.\w+\S*$/.test(n); });
  i18n.definir("pt"); return [...new Set(falta.map(norm))];
};
const lista = textos => { const r = new El("div", {}, body); textos.forEach(t => new El("p", {}, r).texto(t)); return r; };
const solta = r => body.filhos.splice(body.filhos.indexOf(r), 1);
const nosDois = r => { const f = ["en", "es"].flatMap(l => sobra(r, l).map(t => l + " " + t)); certo(!f.length, "sem tradução " + mostra(f)); };

const CASOS = [
  { sender: "Itaú <alerta@itau-seguranca-conta.example>", subject: "Sua conta será bloqueada hoje", body: "Prezado cliente, clique em http://itau.com.br.atualiza-dados.example/login e confirme sua senha em 24 horas." },
  { sender: "Roberto - Diretor <diretor.roberto@correio.example>", subject: "Pedido confidencial", body: "Preciso que você faça uma transferência urgente para um fornecedor ainda hoje. Estou em reunião e não posso falar. Mantenha sigilo." },
  { sender: "Correios <aviso@entrega-taxa.example>", subject: "Encomenda retida", body: "Sua encomenda está retida. Pague a taxa de R$ 39,90 por PIX em até 48 horas: https://bit.ly/taxa-exemplo" },
  { sender: "Mariana <mariana@empresa.example>", subject: "Pauta de amanhã", body: "Olá pessoal, segue o relatório mensal para revisão antes da reunião de amanhã às 10h. Abraços, Mariana" }
];
const testes = {
  "tabelas inteiras, sem repetição e com as mesmas marcas": () => {
    const vistos = new Set(), ruins = [];
    for (const [nome, t] of [["D", D], ["M", M]]) for (const l of t) {
      if (l.length !== 3 || l.some(x => typeof x !== "string" || !x.trim())) ruins.push("vazio " + l[0]);
      if (nome === "M") { const k = l.map(x => (x.match(/[#$@]\d/g) || []).sort().join()); if (!k[0] || k[0] !== k[1] || k[0] !== k[2]) ruins.push("marcas " + l[0]); if (vistos.has(l[0])) ruins.push("repetido " + l[0]); vistos.add(l[0]); }
    }
    certo(!ruins.length, mostra(ruins));
  },
  "a página inteira (index.html) tem inglês e espanhol": () => nosDois(body),
  "a frase do resultado, os sinais e o que fazer têm inglês e espanhol": () => {
    const t = new Set(); for (const c of CASOS) { const r = E.analyze(c); t.add(r.headline); [].concat(...Object.values(r.recommendations)).forEach(x => t.add(typeof x === "string" ? x : (x && x.text) || "")); r.signals.forEach(s => t.add(s.label)); }
    const r = lista([...t].filter(Boolean)); try { nosDois(r); } finally { solta(r); }
  },
  "frase montada: número, nome e trecho entram no lugar certo": () => {
    const p = [["Você acertou 7 de 9", "You got 7 of 9 right", "Acertaste 7 de 9"], ["Ana Exemplo, você fez 91,7%", "Ana Exemplo, you scored 91.7%", "Ana Exemplo, sacaste 91,7%"], ["Suspeito (o domínio real é $& x.example). Confirme pelo app ou site oficial antes de agir.", "Suspicious (the real domain is $& x.example). Check on the official app or site before acting.", null]];
    const r = lista(p.map(x => x[0])), v = i => r.filhos[i].filhos[0].nodeValue;
    try { i18n.definir("en"); p.forEach((x, i) => certo(v(i) === x[1], v(i))); i18n.definir("es"); p.forEach((x, i) => certo(!x[2] || v(i) === x[2], v(i))); } finally { i18n.definir("pt"); solta(r); }
  },
  "frase com um pedaço desconhecido fica toda em português, e a mensagem da pessoa nunca muda": () => {
    const r = lista(["Suspeito (algo que ninguém traduziu). Confirme pelo app ou site oficial antes de agir."]), m = new El("div", { id: "text-hl" }, r).texto("Fechar"), q = new El("q", {}, r).texto("Fechar"), b = new El("button", {}, r).texto("Fechar"), a = r.filhos[0].filhos[0], pt = a.nodeValue;
    try { i18n.definir("en"); certo(a.nodeValue === pt, a.nodeValue); certo(m.nodeValue === "Fechar" && q.nodeValue === "Fechar", "traduziu a mensagem"); certo(b.nodeValue === "Close", b.nodeValue); } finally { i18n.definir("pt"); solta(r); }
  },
  "português → inglês → espanhol → português devolve tudo igual": () => {
    const r = lista([...D.map(l => l[0]), "  Você acertou 7 de 9\n ", "Limpar", ...CASOS.map(c => E.analyze(c).headline)]), antes = foto(body);
    try { for (const l of ["en", "es", "en", "pt"]) i18n.definir(l); const depois = foto(body), d = antes.filter((x, i) => x !== depois[i]); certo(!d.length, "mudou " + mostra(d)); } finally { solta(r); }
  }
};
let ruins = 0;
for (const n in testes) try { testes[n](); console.log("ok    " + n); } catch (e) { ruins++; console.log("FALHA " + n + ": " + e.message); }
console.log(`${Object.keys(testes).length - ruins}/${Object.keys(testes).length}`); process.exit(ruins ? 1 : 0);
