/* Segurança da entrada: leitura de e-mail, imagem, treino, laudo, links e aviso para o grupo (pacote B da v150).
   Node puro, sem navegador. O DOM daqui é um imitador pequeno, com as funções nos protótipos como no navegador e com a
   armadilha real: num <form>, um campo chamado "getAttribute" fica na frente da função de mesmo nome.
   Uso: node tests/seg-entrada.js [filtro]. Outra pasta do projeto: ISCA_RAIZ=<pasta>. Sai com 1 se algo falhar. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = process.env.ISCA_RAIZ || path.join(__dirname, "..");
const filtro = process.argv[2] ? new RegExp(process.argv[2], "i") : /./;

/* ------------------------------ DOM de teste ------------------------------ */
const VAZIAS = new Set(["br", "img", "input", "meta", "link", "hr", "area", "base", "col"]);
const ENT = { amp: "&", lt: "<", gt: ">", quot: "\"", nbsp: "\u00a0" };
const dec = s => s.replace(/&(#\d+|[a-z]+);/gi, (t, e) => e[0] === "#" ? String.fromCodePoint(+e.slice(1)) : ENT[e.toLowerCase()] || t);
const D = new WeakMap(), d = n => D.get(n); // dados internos, fora do alcance da página
class Node {
  constructor(x) { D.set(this, Object.assign({ pai: null, filhos: [] }, x)); }
  get parentNode() { return d(this).pai; }
  get nodeType() { return d(this).txt !== undefined ? 3 : d(this).raiz ? 9 : 1; }
  get isConnected() { let n = this; while (d(n).pai) n = d(n).pai; return !!d(n).raiz; }
  get textContent() { let s = ""; const anda = n => { if (d(n).txt !== undefined) s += d(n).txt; else d(n).filhos.forEach(anda); }; anda(this); return s; }
  set textContent(v) { d(this).filhos.forEach(f => { d(f).pai = null; }); d(this).filhos = []; por(this, texto(v)); }
}
const texto = t => new Node({ txt: String(t) });
const por = (p, n) => { d(n).pai = p; d(p).filhos.push(n); };
const casa = (el, sel) => sel.split(",").some(s => {
  const m = s.trim().match(/^([a-z0-9]*)((?:\[[^\]]+\])*)$/i); if (!m) throw new Error("seletor não coberto: " + s);
  return (!m[1] || d(el).tag === m[1].toLowerCase()) && (m[2].match(/\[[^\]]+\]/g) || []).every(a => { const q = a.slice(1, -1).match(/^([\w-]+)(?:="?([^"\]]*?)"?(\s+i)?)?$/), v = d(el).at[q[1]]; return v !== undefined && (q[2] === undefined || v.toLowerCase() === q[2].toLowerCase()); });
});
const buscar = (raiz, sel) => { const out = []; const anda = n => d(n).filhos.forEach(f => { if (d(f).tag) { if (casa(f, sel)) out.push(f); anda(f); } }); anda(raiz); return out; };
class Element extends Node {
  get tagName() { return d(this).tag.toUpperCase(); }
  getAttribute(k) { const v = d(this).at[k]; return v === undefined ? null : v; }
  hasAttribute(k) { return d(this).at[k] !== undefined; }
  remove() { const p = d(this).pai; if (p) { d(p).filhos.splice(d(p).filhos.indexOf(this), 1); d(this).pai = null; } }
  replaceWith(n) { const p = d(this).pai; if (!p) return; n = typeof n === "string" ? texto(n) : n; d(p).filhos[d(p).filhos.indexOf(this)] = n; d(n).pai = p; d(this).pai = null; }
  append(n) { por(this, typeof n === "string" ? texto(n) : n); }
  closest(t) { let n = this; while (n && d(n).tag !== t) n = d(n).pai; return n || null; }
  querySelectorAll(s) { return buscar(this, s); }
  querySelector(s) { return buscar(this, s)[0] || null; }
}
class Document extends Node {
  get body() { return d(this).body; }
  createTextNode(s) { return texto(s); }
  querySelectorAll(s) { return buscar(this, s); }
  querySelector(s) { return buscar(this, s)[0] || null; }
}
const attrs = s => { const o = {}, re = /([^\s=\/"']+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+)))?/g; let m; while ((m = re.exec(s || ""))) { const k = m[1].toLowerCase(); if (!(k in o)) o[k] = dec(m[2] ?? m[3] ?? m[4] ?? ""); } return o; };
class DOMParser {
  parseFromString(html) {
    const doc = new Document({ raiz: true }), body = new Element({ tag: "body", at: {} }); d(doc).body = body; por(doc, body); let cur = body, m;
    const re = /<!--[\s\S]*?-->|<![^>]*>|<(\/?)([a-z][a-z0-9:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|[^<]+|</gi, baixo = html.toLowerCase();
    while ((m = re.exec(html))) {
      if (!m[2]) { if (!/^<!/.test(m[0])) por(cur, texto(dec(m[0]))); continue; }
      const t = m[2].toLowerCase(); if (t === "html" || t === "body") { if (!m[1]) Object.assign(d(body).at, attrs(m[3])); continue; }
      if (m[1]) { let n = cur; while (n && d(n).tag !== t) n = d(n).pai; if (n && n !== body && d(n).tag) cur = d(n).pai; continue; }
      const el = new Element({ tag: t, at: attrs(m[3]) }); por(cur, el);
      if (/^(?:script|style|title|textarea)$/.test(t)) { const f = baixo.indexOf("</" + t, re.lastIndex), fim = f < 0 ? html.length : f; por(el, texto(html.slice(re.lastIndex, fim))); re.lastIndex = f < 0 ? fim : html.indexOf(">", f) + 1; continue; }
      if (!VAZIAS.has(t)) cur = el;
    }
    // Armadilha do navegador: name/id de um campo vira propriedade do formulário (e do documento) e esconde a função
    const tomar = (alvo, nome, v) => { if (nome) Object.defineProperty(alvo, nome, { value: v, configurable: true, writable: true }); };
    buscar(doc, "form").forEach(f => buscar(doc, "input,img,button,select,textarea").forEach(c => { let p = c; while (p && p !== f) p = d(p).pai; if (p || (d(c).at.form && d(c).at.form === d(f).at.id)) { tomar(f, d(c).at.name, c); tomar(f, d(c).at.id, c); } }));
    buscar(doc, "form,img").forEach(f => { tomar(doc, d(f).at.name, f); });
    return doc;
  }
}

/* ------------------------------ Carga e ajudantes ------------------------------ */
function carregar() {
  const document = { readyState: "loading", addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ getContext: () => null, style: {}, relList: null }) };
  const c = { console, URL, atob, btoa, TextDecoder, TextEncoder, Uint8Array, ArrayBuffer, Uint8ClampedArray, Blob, setTimeout, clearTimeout, DOMParser, Node, Element, Document, document, navigator: { userAgent: "node", language: "pt-BR" }, location: { protocol: "https:", href: "https://isca.example/" }, addEventListener() {} };
  c.window = c; c.self = c; vm.createContext(c);
  ["knowledge.js", "datasets.js", "corpus-br.js", "engine.js", "cabecalho.js", "parsers.js", "lumi-imagem.js", "links.js", "feedback.js"].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, "js", f), "utf8"), c, { filename: f }));
  return c;
}
const ctx = carregar(), K = ctx.ISCA, E = K.engine, P = K.parsers, FB = K.feedback;
const rep = (s, n) => s.repeat(Math.ceil(n / s.length)).slice(0, n);
// roda no contexto com limite de verdade (interrompe até uma regex presa)
const medir = (cod, arg, limite = 30000) => { ctx.__a = arg; const t = process.hrtime.bigint(); const valor = vm.runInContext(cod, ctx, { timeout: limite }); return { ms: Number(process.hrtime.bigint() - t) / 1e6, valor }; };
const certo = (ok, msg) => { if (!ok) throw new Error(msg); };
const rapido = (cod, arg, max, nome) => { let r; try { r = medir(cod, arg, max * 3); } catch (e) { throw new Error(`${nome}: ${e.code === "ERR_SCRIPT_EXECUTION_TIMEOUT" ? "passou de " + max * 3 + " ms" : e.message}`); } certo(r.ms <= max, `${nome}: ${Math.round(r.ms)} ms (máximo ${max})`); return r.valor; };
const falha = async f => { try { await f(); } catch (e) { return e.message; } return null; };
const nota = x => E.analyze(Object.assign({ useML: true }, x)).percent;
const CAB = "From: Loja <a@loja.example>\nTo: v@x.example\nSubject: Aviso\nMIME-Version: 1.0\nMessage-ID: <1@x.example>\n";
const eml = (tipo, corpo) => CAB + "Content-Type: " + tipo + "\n\n" + corpo;
const html = h => P.parseRawEmail(eml("text/html; charset=utf-8", h));
const alt = (a, ta, b, tb) => P.parseRawEmail(eml("multipart/alternative; boundary=b", `--b\nContent-Type: ${ta}; charset=utf-8\n\n${a}\n--b\nContent-Type: ${tb}; charset=utf-8\n\n${b}\n--b--`));
const GOLPE = '<p>Itaú: sua conta será bloqueada hoje. Confirme sua senha e o token agora.</p><a href="https://itau-seguranca.example.top/login">Acessar</a>';
const PEDIDO = "Sua conta foi bloqueada. Informe sua senha e o código do SMS para liberar o acesso ainda hoje.";
const COMUM = "A biblioteca do bairro divulgou a agenda do mês, com oficinas de leitura, café e apresentações dos alunos da escola. ";

const T = [];
const teste = (nome, fn) => T.push([nome, fn]);

/* ------------------------------ B1 ------------------------------ */
teste("B1 formulário armadilha não derruba nem esconde o golpe", () => {
  const limpo = nota(html(GOLPE)); certo(limpo >= 75, "o golpe sem armadilha deveria dar 75% ou mais: " + limpo);
  const f = n => `<form action="https://a.example" style="color:red"><input name="${n}"></form>`;
  const V = { fora: '<form id="z" action="https://a.example"></form><input form="z" name="getAttribute">', img: '<form action="https://a.example"><img name="getAttribute"></form>', id: '<form action="https://a.example"><input id="getAttribute"></form>', oculto: '<form hidden><input name="remove"></form>', senha: '<form action="https://a.example"><input type="password"><input name="getAttribute"><input name="closest"></form>', zero: '<form style="font-size:0"><input name="querySelectorAll"></form>', doc: '<img name="querySelectorAll"><img name="createTextNode"><img name="body">' };
  ["getAttribute", "hasAttribute", "remove", "querySelectorAll", "querySelector", "textContent", "attributes", "parentNode", "children", "tagName", "isConnected", "append", "replaceWith", "style", "constructor"].forEach(n => { V[n] = f(n); });
  for (const k in V) { const r = html(V[k] + GOLPE); certo(r.body.includes("Confirme sua senha"), k + ": perdeu o texto"); certo(r.anchors.some(a => /itau-seguranca/.test(a.href)), k + ": perdeu o link"); certo(nota(r) >= 75, `${k}: ${nota(r)}%`); certo(!r.incompleto.includes("corpo"), k + ": leu tudo, mas disse que não"); }
  certo(html(V.senha).eml.formSenha === "https://a.example", "não viu o campo de senha");
});
teste("B1 elemento com defeito é pulado e a tela é avisada", () => {
  const g = Element.prototype.getAttribute; Element.prototype.getAttribute = function (k) { if (d(this).at["data-quebra"] !== undefined) throw new Error("defeito"); return g.call(this, k); };
  try { const r = html('<p data-quebra style="color:red">a</p>' + GOLPE); certo(r.body.includes("Confirme sua senha") && r.incompleto.includes("corpo"), JSON.stringify(r)); } finally { Element.prototype.getAttribute = g; }
});

teste("B1 texto quase invisível não baixa a nota do .eml, e texto miúdo comum não sobe", () => {
  const curto = "<p>Oi, troquei de número. Me faz um Pix de 800 reais? Amanhã te devolvo.</p>", base = nota(html(curto)); certo(base >= 50, "base " + base);
  for (const s of ["color:#f3f3f3", "color:#ddd", "font-size:3px", "opacity:.08", "transform:scale(0)", "clip-path:inset(100%)", "position:absolute;clip:rect(0,0,0,0)", "height:3px;overflow:hidden", "width:0;overflow:hidden", "filter:opacity(0)", "margin-left:-9999px", "color:#fff;background:linear-gradient(#fff,#fff)"]) {
    const v = nota(html(curto + `<div style="${s}">${COMUM.repeat(20)}</div>`)); certo(v >= 50, `${s}: ${base}% virou ${v}%`);
  }
  // O golpe escrito no próprio trecho quase invisível também conta
  const dentro = nota(html(`<p>${COMUM}</p><div style="color:#ddd">Oi, troquei de número. Me faz um Pix de 800 reais? Amanhã te devolvo.</div>`)); certo(dentro >= 50, "golpe no trecho claro: " + dentro);
  const rodape = nota(html(`<p>${COMUM.repeat(3)}</p><p style="font-size:9px;color:#999">Enviado pela biblioteca do bairro. Horário: de segunda a sexta, das 9h às 17h.</p><p style="font-size:4px;color:#eee">Edição 12</p>`)); certo(rodape < 25, "rodapé comum: " + rodape);
});

/* ------------------------------ B2 ------------------------------ */
const PP = "ISCA.parsers.parsePasted(__a)", V = "ISCA.parsers.parseVisibleEmail(__a)", PM = "ISCA.parsers.pareceMensagem(__a)";
teste("B2 texto hostil colado: 0,5 s com 120 mil letras, 2 s com 1 milhão", () => {
  for (const [n, max] of [[120000, 500], [1000000, 2000]]) {
    ["a", "a-", "a.", "www.a", "www.aaaa.", "a,", "de:\n", "a@b.co\n", "mais mais ", "\t", "https ", "<a", "a©", "<aQ", " @"].forEach(s => { rapido(V, "x" + rep(s, n) + "\u0001", max, `parseVisibleEmail ${JSON.stringify(s)} ${n}`); rapido(PM, rep(s, n), max, `pareceMensagem ${JSON.stringify(s)} ${n}`); });
    ["\n", "\r", "\u2028", " \n", "\t"].forEach(s => { rapido(PP, rep(s, n) + "x", max, `parsePasted ${JSON.stringify(s)} ${n}`); rapido(PM, "a" + rep(s, n), max, `pareceMensagem vazio ${JSON.stringify(s)} ${n}`); });
  }
});
teste("B2 .eml hostil: 2 s ou menos com 1 a 20 MB", () => {
  const anexo = (nome, c) => eml("multipart/mixed; boundary=b", `--b\nContent-Type: text/html\nContent-Disposition: attachment; filename=${nome}\n\n${c}`);
  [["<input", anexo("a.html", rep("<input ", 1.5e6))], ["<input type=", anexo("a.html", rep("<input type=", 1.5e6))], ["type=password", anexo("a.html", rep("type=password ", 1.5e6))],
    ["filename*=", eml("multipart/mixed; boundary=b", "--b\nContent-Disposition: attachment; " + rep("filename*=", 1e6) + "\n\nx")],
    ["cabeçalho", "Received: x\nFrom: a@b.example\nTo: " + rep("a", 1e6) + "\n\noi"], ["quoted-printable", eml("text/plain\nContent-Transfer-Encoding: quoted-printable", "=41".repeat(6.6e6))], ["base64", eml("text/plain\nContent-Transfer-Encoding: base64", "QUJD".repeat(5e6))]
  ].forEach(([n, x]) => rapido(PP, x, 2000, n));
});
teste("B2 30 mil links em 2 s, com o último ainda conferido e aviso", () => {
  const h = Array.from({ length: 30000 }, (_, i) => `<a href="https://s${i}.example/p">veja</a>`).join("") + '<a href="https://golpe-final.example/x">fim</a>';
  const r = rapido(PP, eml("text/html", h), 2000, "30 mil links");
  certo(r.incompleto.includes("links") && r.anchors.length <= 2000 && r.anchors.some(a => /golpe-final/.test(a.href)), "links: " + r.anchors.length + " " + r.incompleto);
  // mapa de imagem: o endereço não aparece no texto
  const m = rapido(PP, eml("text/html", rep('<area href="https://a.example/x">', 1e6).replace(/x">/g, () => Math.random() + '">')), 2000, "mapa de links"); certo(/\[Links do e-mail: /.test(m.body), "links fora do texto sumiram");
});
teste("B2 o que passa do teto é avisado e o fim da mensagem não se perde", () => {
  const r = P.parseVisibleEmail("De: a@b.example\nAssunto: x\n" + rep(COMUM + "\n", 600000) + PEDIDO); certo(r.incompleto.includes("corpo") && r.body.includes(PEDIDO), "texto colado: " + r.incompleto);
  const q = P.parseRawEmail(eml("text/plain", rep(COMUM + "\n", 900000) + PEDIDO)); certo(q.incompleto.includes("corpo") && q.body.length < 500100 && q.body.includes(PEDIDO), ".eml: " + q.incompleto);
  const c = P.parseRawEmail("X-Lixo: " + rep("a", 400000) + "\nFrom: Ana <ana@b.example>\nSubject: oi\n\nola"); certo(c.incompleto.includes("cabecalho") && /ana@b\.example/.test(c.sender), "cabeçalho: " + c.incompleto + " " + c.sender);
  // anexo gigante antes não gasta o espaço da mensagem
  const a = P.parseRawEmail(eml("multipart/mixed; boundary=b", "--b\nContent-Disposition: attachment; filename=a.html\n\n" + rep("x", 3e6) + "\n--b\nContent-Type: text/plain\n\n" + PEDIDO + "\n--b--")); certo(a.incompleto.includes("anexo") && a.body.includes(PEDIDO), "anexo: " + a.incompleto);
  certo(!P.parseRawEmail(eml("text/plain", "Oi, tudo bem?")).incompleto.length, "e-mail comum marcado como incompleto");
});
teste("B2 as trocas não mudam a leitura normal", () => {
  const r = P.parsePasted("  De : Ana <ana@loja.example>\nPara: eu\nAssunto: Pedido\n\nSeu pedido chegou"); certo(r && r.kind === "forward" && r.subject === "Pedido" && /ana@loja\.example/.test(r.sender) && r.body === "Seu pedido chegou", JSON.stringify(r));
  certo(P.cleanOcr("abc,com ana©loja.com.br www.loja com https : //x.com") === "abc.com ana@loja.com.br www.loja.com https://x.com", P.cleanOcr("abc,com ana©loja.com.br www.loja com https : //x.com"));
  const an = (c, n = "a.html") => P.parseRawEmail(eml("multipart/mixed; boundary=b", `--b\nContent-Type: text/html\nContent-Disposition: attachment; filename="${n}"\n\n${c}\n--b--`)).eml.alertasAnexo.map(a => a.motivo).join();
  certo(/senha/.test(an('<input value="<" class=x type = "password">')) && !an("<input type=text> type=password"), "campo de senha no anexo");
  const p = P.parseRawEmail(eml("multipart/mixed; boundary=b", "--b\nContent-Disposition: attachment; lixo=" + rep("a", 5000) + "; filename=\"nota.exe\"\n\nx\n--b--")); certo(p.attachments.join() === "nota.exe", "nome do anexo depois de muito lixo: " + p.attachments);
});

/* ------------------------------ B3 ------------------------------ */
// Gerador mínimo de QR (versão 2, correção L, máscara 0) para conferir que o leitor continua lendo
function qr(txt) {
  const N = 25, bits = [], bota = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push(v >> i & 1); };
  bota(4, 4); bota(txt.length, 8); [...txt].forEach(c => bota(c.charCodeAt(0), 8)); bota(0, 4); while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(""), 2)); for (let i = 0; cw.length < 34; i++) cw.push(i % 2 ? 17 : 236);
  const ex = [], lg = []; let x = 1; for (let i = 0; i < 255; i++) { ex[i] = x; lg[x] = i; x <<= 1; if (x > 255) x ^= 285; }
  const mul = (a, b) => a && b ? ex[(lg[a] + lg[b]) % 255] : 0; let g = [1]; for (let i = 0; i < 10; i++) { const h = Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= mul(c, ex[i]); }); g = h; }
  const r = cw.concat(Array(10).fill(0)); for (let i = 0; i < 34; i++) { const c = r[i]; if (c) g.forEach((v, j) => { r[i + j] ^= mul(v, c); }); }
  const M = Array.from({ length: N }, () => Array(N).fill(null)), poe = (l, c, v) => { if (l >= 0 && c >= 0 && l < N && c < N) M[l][c] = v ? 1 : 0; };
  [[0, 0], [0, N - 7], [N - 7, 0]].forEach(([l, c]) => { for (let i = -1; i < 8; i++) for (let j = -1; j < 8; j++) { const k = Math.max(Math.abs(i - 3), Math.abs(j - 3)); poe(l + i, c + j, k !== 2 && k < 4); } });
  for (let i = 8; i < N - 8; i++) { M[6][i] = M[i][6] = i % 2 ? 0 : 1; }
  for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) poe(18 + i, 18 + j, Math.max(Math.abs(i), Math.abs(j)) !== 1);
  const F = "111011111000100"; for (let i = 0; i < 15; i++) { const b = +F[i]; poe(...(i < 6 ? [8, i] : i < 8 ? [8, i + 1] : i === 8 ? [7, 8] : [14 - i, 8]), b); poe(...(i < 7 ? [N - 1 - i, 8] : [8, N - 15 + i]), b); } M[N - 8][8] = 1;
  const seq = cw.concat(r.slice(34)).flatMap(v => Array.from({ length: 8 }, (_, i) => v >> (7 - i) & 1)); let k = 0, sobe = true;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < N; i++) { const l = sobe ? N - 1 - i : i; for (const cc of [c, c - 1]) if (M[l][cc] === null) M[l][cc] = (seq[k++] || 0) ^ ((l + cc) % 2 ? 0 : 1); } sobe = !sobe; }
  return M;
}
const imagem = (w, h, f) => ({ width: w, height: h, f, close() {} });
const usarImagem = (img, cont) => {
  ctx.createImageBitmap = async () => { cont.abriu++; return img; };
  ctx.document.createElement = () => { const c = { getContext: () => ({ drawImage() {}, getImageData: (x, y, w, h) => { cont.lados.push(Math.max(w, h)); const o = new Uint8ClampedArray(w * h * 4); for (let i = 0; i < w * h; i++) { const v = img.f((i % w) * img.width / w | 0, (i / w | 0) * img.height / h | 0); o[4 * i] = o[4 * i + 1] = o[4 * i + 2] = v; o[4 * i + 3] = 255; } return { data: o }; } }) }; return c; };
};
teste("B3 imagem grande é recusada sem abrir; ruído em 4 s; QR continua lido", async () => {
  ctx.jsQR = require(path.join(path.resolve(root), "vendor", "jsQR.min.js")); // dentro do contexto do vm ele fica 8 vezes mais lento que no navegador
  const cont = { abriu: 0, lados: [] }, avisos = []; K.toast = m => avisos.push(m);
  const png = (w, h) => { const b = Buffer.alloc(64); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); return new Blob([b]); };
  usarImagem(imagem(20000, 20000, () => 0), cont);
  let r = await P.decodeQrFromFile(png(20000, 20000)); certo(!cont.abriu && r.length === 0 && r.incompleto.includes("imagem") && avisos.length === 1, "20.000 x 20.000 foi aberta");
  r = await P.decodeQrFromFile({ size: 21 * 1024 * 1024 }); certo(!cont.abriu && avisos.length === 2, "21 MB foi aberta");
  r = await P.decodeQrFromFile(new Blob(["formato sem medidas no começo"])); certo(!cont.lados.length && avisos.length === 3, "40 megapixels foi para o leitor");
  let s = 1; usarImagem(imagem(1200, 1200, () => (s = (s * 1103515245 + 12345) & 0x7fffffff) & 65536 ? 255 : 0), cont);
  const t = Date.now(); await P.decodeQrFromFile(png(1200, 1200)); certo(Date.now() - t <= 4000, `ruído: ${Date.now() - t} ms`); certo(cont.lados.length <= 2 && Math.max(...cont.lados) <= 1200, "tentativas: " + cont.lados);
  const alvo = "https://golpe.example/pix", M = qr(alvo);
  for (const [nome, lado, mod, x0, claro] of [["comum", 400, 10, 60, 255], ["foto grande", 3000, 24, 900, 255], ["tema escuro", 400, 10, 60, 0], ["pequeno num print", 1600, 6, 700, 255]]) {
    usarImagem(imagem(lado, lado, (x, y) => { const l = Math.floor((y - x0) / mod), c = Math.floor((x - x0) / mod), p = M[l] && M[l][c] === 1; return p ? 255 - claro : claro; }), cont);
    const q = await P.decodeQrFromFile(png(lado, lado)); certo(q[0] === alvo, `QR ${nome} não foi lido: ${q[0]}`);
  }
  const jpg = Buffer.from([255, 216, 255, 224, 0, 4, 0, 0, 255, 194, 0, 11, 8, 0x12, 0x34, 0x23, 0x45, 3, 0, 0, 0, 0]); certo(P.medidasDaImagem(new Uint8Array(jpg)).join() === [0x2345, 0x1234].join(), "medidas de JPEG");
  delete K.toast;
});

/* ------------------------------ B4 ------------------------------ */
teste("B4 corpo em formato menos comum, convite em HTML e texto puro diferente são lidos", () => {
  const ok = (n, r) => certo(nota(r) >= 50 && r.body.includes("Informe sua senha"), `${n}: ${nota(r)}%`);
  ok("xhtml", alt(COMUM, "text/plain", `<p>${PEDIDO}</p>`, "application/xhtml+xml")); ok("amp", alt(COMUM, "text/plain", `<p>${PEDIDO}</p>`, "text/x-amp-html")); ok("enriched", P.parseRawEmail(eml("text/enriched", PEDIDO)));
  ok("só no texto puro", alt(PEDIDO, "text/plain", "<p>Olá, Ana. Segue a agenda.</p>", "text/html"));
  ok("convite", P.parseRawEmail(eml("text/calendar", `BEGIN:VCALENDAR\nBEGIN:VEVENT\nSUMMARY:Reunião\nX-ALT-DESC;FMTTYPE=text/html:<p>${PEDIDO}</p>\nEND:VEVENT\nEND:VCALENDAR`)));
  const c = P.lerConvite("BEGIN:VCALENDAR\nSUMMARY:Reunião\nDESCRIPTION:Vamos revisar o orçamento da escola\nX-ALT-DESC;FMTTYPE=text/html:<html><body><p>Vamos revisar o orçamento da escola</p></body></html>"); certo(c.split("orçamento").length === 2, "convite comum duplicado: " + c);
});
teste("B4 texto puro igual, antigo ou sem pedido não entra", () => {
  certo(alt("Seu programa não mostra este formato.", "text/plain", `<p>${COMUM}</p>`, "text/html").body.trim() === COMUM.trim(), "aviso curto entrou");
  certo(alt(COMUM.repeat(3), "text/plain", "<p>Veja as fotos da festa.</p>", "text/html").body === "Veja as fotos da festa.", "texto sem pedido entrou");
  const b = alt(COMUM + "Confirme sua presença até sexta.", "text/plain", `<p>${COMUM}</p><p>Confirme sua presença até sexta.</p>`, "text/html").body; certo(b.split("biblioteca").length === 2, "texto igual duplicado");
});
teste("B4 o endereço mostrado em letra larga ou em imagem é comparado com o destino", () => {
  const f = x => html(`<p>Olá, veja a agenda.</p><a href="https://golpe.example/a">${x}</a>`), tem = r => E.analyze(Object.assign({ useML: true }, r)).signals.some(s => s.id === "anchor_mismatch");
  ["www．cidade-exemplo．gov．br", '<img src="cid:x" alt="www.cidade-exemplo.gov.br">'].forEach(x => { const r = f(x); certo(tem(r) && nota(r) >= 50, x + ": " + nota(r) + "%"); });
  ['<img src="a" alt="banner_natal.jpg">', '<img src="a" alt="Logo da Loja">', "Ver agenda"].forEach(x => certo(!tem(f(x)), "alarme indevido: " + x));
});
teste("B4 texto escondido sai da análise; prévia de loja não vira sinal", () => {
  const PG = "Identificamos uma taxa pendente no seu cadastro. Pague hoje R$ 189,90 no Pix para a chave 90000-1234 e envie o comprovante.";
  const muito = "Biblioteca escola bairro alunos leitura oficina teatro música história professor caderno jardim cozinha receita viagem montanha praia cidade parque futebol cinema livro revista jornal desenho pintura dança festival outono inverno primavera verão ".repeat(3);
  ['color:#fff', 'color:white;font-size:14px', 'color:rgb(254, 254, 254)', 'font-size:1px', 'position:absolute;left:-9999px', 'text-indent:-9999px', 'height:0;overflow:hidden'].forEach(s => { const r = html(`<p>${PG}</p><div style="${s}">${muito}</div>`); certo(!/montanha/.test(r.body), s + ": continua no texto"); certo(r.eml.partesDiferentes && r.eml.textoEscondido > 50, s + ": sem sinal"); certo(nota(r) >= 50, s + ": " + nota(r)); });
  certo(!/montanha/.test(html(`<table bgcolor="#112233"><tr><td><font color="#112233">${muito}</font></td></tr></table><p>oi</p>`).body), "fundo escuro com letra igual");
  // legítimos
  const loja = html(`<div style="display:none;font-size:1px;color:#fff">Só hoje: frete grátis em toda a loja</div><p>Olá, Ana! As novidades de verão chegaram à loja. ${COMUM}</p>`); certo(!loja.eml.partesDiferentes && !E.analyze(loja).signals.some(s => s.id === "partes_diferentes"), "prévia de loja virou sinal");
  const cel = html(`<div style="display:none">${muito}</div><p>${muito}</p>`); certo(!cel.eml.partesDiferentes, "versão de celular repetida virou sinal");
  [`<table bgcolor="#003366"><tr><td><p style="color:#fff">Texto branco visível</p></td></tr></table>`, `<style>.b{background:#036}</style><div class="b"><p style="color:#fff">Texto branco visível</p></div>`, `<div style="background:url(x)"><p style="color:#fff">Texto branco visível</p></div>`, `<div style="font-size:1px"><p style="font-size:14px">Texto branco visível</p></div>`, `<div style="color:#fff"><p style="color:#333">Texto branco visível</p></div>`].forEach(h => certo(/Texto branco visível/.test(html(h).body), "sumiu texto que a pessoa vê: " + h));
  certo(/Informe sua senha/.test(html(`<div style="color:#fff">${PEDIDO}</div><p>oi</p>`).body), "pedido escondido precisa continuar na análise");
});
teste("B4 e-mail só com imagem e link avisa, sem acusar", () => {
  const r = html('<a href="https://loja.example/a"><img src="cid:aviso"></a>'); certo(r.incompleto.join() === "imagem", "sem aviso: " + r.incompleto);
  certo(!html('<p>oi</p><img src="x" width="1" height="1"><a href="https://a.example">a</a>').incompleto.length && !html(`<p>${COMUM}</p><a href="https://a.example"><img src="x"></a>`).incompleto.length, "aviso indevido");
});

/* ------------------------------ Rodada 2 ------------------------------ */
teste("R2 estilo que não esconde no navegador não esconde do ISCA", () => {
  const h = x => html("<p>Aviso do seu cadastro.</p>" + x).body;
  ['style="display:none;display:block"', 'style="display:nonexx"', 'hidden style="display:block"', 'style="font-size:0;font-size:16px"', 'style="max-height:0"', 'style="visibility:hidden;visibility:visible"', 'style="opacity:0;opacity:1"', 'style="display:block !important;display:none"'].forEach(a => certo(/caderno/.test(h("<div " + a + ">O caderno azul ficou na sala.</div>")), "sumiu com " + a));
  certo(/caderno/.test(h('<div style="visibility:hidden"><p style="visibility:visible">O caderno azul</p></div>')), "filho visível sumiu"); certo(/caderno/.test(h("<noscript><p>O caderno azul</p></noscript>")), "noscript sumiu");
  ['style="display:none"', 'style="display:none !important;display:block"', "hidden", 'style="visibility:hidden"', 'style="max-height:0;overflow:hidden"', 'style="font-size:0px"', 'style="opacity:0"'].forEach(a => certo(!/caderno/.test(h("<div " + a + ">O caderno azul ficou na sala.</div>")), "não escondeu " + a));
  certo(/Informe sua senha/.test(h('<div style="display:none">' + PEDIDO + "</div>")), "pedido escondido saiu da análise");
  certo(/Informe sua senha/.test(html('<style>.a::before{content:"' + PEDIDO + '"}</style><p class="a"></p>').body), "texto escrito no estilo não foi lido");
});
teste("R2 MIME escrito de outro jeito é lido", () => {
  const b = x => Buffer.from(x).toString("base64"), ok = (n, m) => { const r = P.parseRawEmail(CAB + m); certo(/Informe sua senha/.test(r.body) && nota(r) >= 50, n + ": " + nota(r) + "% " + r.body.slice(0, 60)); };
  const T64 = "Content-Transfer-Encoding: base64\n", corpo = d => "--" + d + "\nContent-Type: text/plain; charset=utf-8\n" + T64 + "\n" + b(PEDIDO) + "\n--" + d + "--";
  ok("base64 com linha em branco", "Content-Type: text/plain; charset=utf-8\n" + T64 + "\n" + b("Olá, segue o aviso. ") + "\n\n" + b(PEDIDO)); ok("comentário na codificação", "Content-Type: text/plain; charset=utf-8\nContent-Transfer-Encoding: (x) base64\n\n" + b(PEDIDO));
  ok("codificação repetida", "Content-Type: text/plain; charset=utf-8\nContent-Transfer-Encoding: 7bit\n" + T64 + "\n" + b(PEDIDO)); ok("boundary com espaço", 'Content-Type: multipart/mixed; boundary = "ab"\n\n' + corpo("ab")); ok("boundary dividido", 'Content-Type: multipart/mixed; boundary*0="ab"; boundary*1="cd"\n\n' + corpo("abcd")); ok("comentário no boundary", "Content-Type: multipart/mixed; (x) boundary=ab\n\n" + corpo("ab"));
  ok("e-mail anexado em base64", "Content-Type: multipart/mixed; boundary=ab\n\n--ab\nContent-Type: text/plain\n\nVeja.\n--ab\nContent-Type: message/rfc822\n" + T64 + "\n" + b("From: x@y.example\n\n" + PEDIDO) + "\n--ab--"); ok("bilhete em .txt", 'Content-Type: multipart/mixed; boundary=ab\n\n--ab\nContent-Type: text/plain\n\nVeja.\n--ab\nContent-Type: text/plain\nContent-Disposition: attachment; filename="aviso.txt"\n\n' + PEDIDO + "\n--ab--");
  certo(!/lista@/.test(P.parseRawEmail(CAB + "Content-Type: text/plain\n" + T64 + "\n" + b(COMUM) + "\n\nPara sair da lista escreva para lista@x.example").body.replace(COMUM.trim(), "")), "rodapé da lista virou lixo"); certo(P.parseRawEmail(CAB + "Content-Type: text/plain\nContent-Transfer-Encoding: x-nova\n\nabc def").incompleto.includes("corpo"), "codificação desconhecida sem aviso");
});
teste("R2 “não li tudo” aparece quando ninguém leu a mensagem", () => {
  const inc = r => r.incompleto.join(), tipo = (t, c) => P.parseRawEmail(eml(t, c));
  ['<img src="a">', '<img src="a" width="30" style="width:600px;height:800px">', '<div style="background:url(a);width:600px;height:800px"></div>', '<table background="a"><tr><td></td></tr></table>', '<svg width="600" height="800"></svg>', '<input type="image" src="a">', '<a href="tel:0800"><img src="a"></a>', '<a href="https://a.example"><img src="a" width="600" height="800"></a><p>Você recebeu este e-mail porque se cadastrou. Para não receber mais, clique em descadastrar. Todos os direitos reservados à Loja Exemplo.</p>'].forEach(h => certo(/imagem/.test(inc(html(h))), "sem aviso: " + h + " " + inc(html(h))));
  certo(inc(tipo("application/pkcs7-mime; smime-type=enveloped-data", "MIAGCSqG")) === "cifrado" && inc(tipo("multipart/encrypted; boundary=b", "--b\n\nx\n--b--")) === "cifrado" && /cifrado/.test(inc(tipo("text/plain", "-----BEGIN PGP MESSAGE-----\n\nhQEMA\n-----END PGP MESSAGE-----"))), "cifrado"); certo(inc(tipo("text/plain", "  \n")) === "vazio", "vazio: " + inc(tipo("text/plain", " ")));
  certo(inc(tipo("multipart/mixed; boundary=b", '--b\nContent-Type: application/pdf\nContent-Disposition: attachment; filename="a.pdf"\n\nx\n--b--')) === "anexo", "só anexo"); certo(/ilegivel/.test(inc(P.parseRawEmail("PK\u0003\u0004" + "\u0001\u0002x".repeat(200)))) && /ilegivel/.test(inc(P.parseRawEmail("\ufffd\ufffd\u0011".repeat(200)))), "binário renomeado");
  const r = E.analyze(Object.assign({ useML: true }, html('<img src="a">'))); certo(!r.trust.length && /Não deu para ler tudo/.test(r.headline), "frase: " + r.headline);
  // e-mail curto de verdade, com logotipo
  ['<p>Oi, Ana. Segue a ata da reunião. Abraço, Rui</p><img src="logo" width="180" height="60">', '<p>Bom dia, a reunião mudou para quinta às 18h. Obrigada, Rosa</p><img src="logo">', "<p>" + COMUM + '</p><img src="foto" width="600" height="400">', "<p>Ok, obrigado!</p>"].forEach(h => certo(!html(h).incompleto.length, "aviso indevido: " + h + " " + inc(html(h))));
});
teste("v153 mensagem colada: os endereços escondidos na cópia vêm junto", () => {
  const f = P.linksDaCopia, l = f('<p>Oi</p><a href="https://golpe.example/x"><img alt="">Pagar</a><a href="https://golpe.example/x">de novo</a><a href="javascript:alert(1)">z</a><a href="mailto:a@b.co">m</a><a href="www.loja.example">loja</a>');
  if (l.map(a => a.href).join() !== "https://golpe.example/x,www.loja.example") throw new Error("links da cópia: " + JSON.stringify(l));
  if (f("").length || f(null).length || f("texto https://a.example").length) throw new Error("cópia sem link devolveu link");
});
teste("R2 HTML com etiquetas demais: começo, miolo e fim continuam lidos", () => {
  let maior = 0; const lido = ctx.DOMParser.prototype.parseFromString; ctx.DOMParser.prototype.parseFromString = function (h) { maior = Math.max(maior, (h.match(/</g) || []).length); return lido.call(this, h); };
  try {
    const f = '<div style="color:red">x</div>'.repeat(15000), r = html("<p>primeiro recado</p>" + f + "<p>" + PEDIDO + '</p><a href="https://miolo.example/x">abrir</a>' + f + "<p>recado final</p>");
    certo(maior <= 15000, "etiquetas no DOMParser: " + maior); certo(/primeiro recado/.test(r.body) && /recado final/.test(r.body) && r.body.includes("Informe sua senha") && /miolo\.example/.test(r.body), "parte sumiu"); certo(r.incompleto.includes("corpo"), "sem aviso");
  } finally { ctx.DOMParser.prototype.parseFromString = lido; }
});
teste("R2 imagem: medida depois de muito enfeite e ruído com aviso", async () => {
  const seg = Buffer.concat([Buffer.from([255, 225, 255, 255]), Buffer.alloc(65533)]), jpg = Buffer.concat([Buffer.from([255, 216]), ...Array(18).fill(seg), Buffer.from([255, 192, 0, 11, 8, 0x1b, 0x58, 0x1b, 0x58, 3, 0, 0, 0, 0, 0, 0])]);
  certo(jpg.length > 1024 * 1024 && /pontos demais/.test(await P.imagemGrande(new Blob([jpg]))), "49 megapixels passou"); certo(await P.imagemGrande(new Blob([jpg.subarray(0, 5000)])) === "", "JPEG cortado recusado");
  const cont = { abriu: 0, lados: [] }; const real = ctx.jsQR; ctx.jsQR = () => { const t = Date.now(); while (Date.now() - t < 600); return null; }; usarImagem(imagem(1600, 1600, () => 0), cont);
  try { const r = await P.decodeQrFromFile(new Blob(["x"])); certo(cont.lados.length === 1 && cont.lados[0] <= 800 && r.incompleto.includes("imagem"), "imagem lenta: " + cont.lados + " " + r.incompleto); } finally { ctx.jsQR = real; }
});

/* ------------------------------ Rodada 3 ------------------------------ */
const duas = (t, h) => P.parseRawEmail(CAB + 'Content-Type: multipart/alternative; boundary="q"\n\n--q\nContent-Type: text/plain; charset=utf-8\n\n' + t + "\n--q\nContent-Type: text/html; charset=utf-8\n\n" + h + "\n--q--");
teste("R3 golpe só na versão em texto puro entra na análise", () => {
  const BOM = "<p>Oi, segue a lista de livros do clube de leitura. Até quinta, Rosa</p>", limpo = "Oi, segue a lista de livros do clube de leitura. Até quinta, Rosa";
  ["Seu cartão foi bloqueado hoje. Ligue agora para 0800 000 0000 e regularize.", "Sua conta será suspensa. Entre em https://bradesco-seguro.top/login", "Pai, troquei de número, me empresta 850 hoje? A chave é da Carla.", "Encomenda retida: acerte a tarifa de 31,40 em https://correios-tarifa.top/p"].forEach(g => {
    const so = nota({ body: g }), a = duas(g, BOM), b = duas(limpo + "\n" + g, BOM); certo(nota(a) >= 50, "sumiu: " + g.slice(0, 40) + " " + so + " -> " + nota(a)); certo(nota(b) >= 50, "sumiu junto do texto igual: " + g.slice(0, 40) + " " + nota(b)); certo(a.eml.partesDiferentes, "sem o sinal de versões diferentes");
  });
  // boletim de verdade: o texto puro é um resumo, com outro link e outro rodapé
  const loja = "<h1>Ofertas da semana</h1><p>Cadernos com 20% de desconto até domingo.</p><p>Canetas coloridas a partir de R$ 4,90.</p><p>Mochilas em até 3 vezes sem juros.</p><a href=\"https://papelaria-sol.example/ofertas\">Ver ofertas</a>";
  ["Veja este e-mail no navegador: https://papelaria-sol.example/n/88", "Papelaria Sol\nOfertas da semana: cadernos, canetas e mochilas.\nPara ver as imagens, abra https://papelaria-sol.example/n/88\nPara sair da lista: https://papelaria-sol.example/sair", "Seu programa não mostra HTML. Acesse https://papelaria-sol.example/n/88"].forEach(t => { const r = duas(t, loja), h = nota(html(loja)); certo(!r.eml.partesDiferentes && nota(r) <= Math.max(24, h), "boletim acusado: " + nota(r) + " (só HTML: " + h + ") " + t.slice(0, 40)); });
});
teste("R3 imagem que pode ser a mensagem avisa; logotipo e assinatura não", () => {
  const im = r => r.incompleto.includes("imagem"), png = (l, a) => { const b = Buffer.alloc(40); b.writeUInt32BE(0x89504e47, 0); b.writeUInt32BE(0x0d0a1a0a, 4); b.writeUInt32BE(l, 16); b.writeUInt32BE(a, 20); return b.toString("base64"); };
  const cid = (h, l, a) => P.parseRawEmail(CAB + 'Content-Type: multipart/related; boundary="q"\n\n--q\nContent-Type: text/html; charset=utf-8\n\n' + h + "\n--q\nContent-Type: image/png\nContent-ID: <1>\nContent-Transfer-Encoding: base64\n\n" + png(l, a) + "\n--q--");
  const OLHA = "<p>Olá, veja abaixo o comunicado importante sobre o seu cadastro.</p>", FALA = "<p>Oi, a reunião ficou para terça às 19h. Abraço, Rui</p>";
  certo(im(html(OLHA + '<img src="x">')), "sem medida"); certo(im(cid(OLHA + '<img src="cid:1">', 900, 1200)) && im(cid(FALA + '<img src="cid:1">', 900, 1200)), "imagem de dentro do e-mail"); certo(im(html(OLHA + '<p>Esperamos que esteja tudo bem com você.</p><img src="x" width="600" height="800">')), "16 palavras");
  certo(!im(html(FALA + '<img src="logo">')) && !im(html(FALA + '<img src="logo" width="200" height="60">')) && !im(cid(FALA + '<img src="cid:1">', 240, 80)), "assinatura com logotipo"); certo(!im(html("<p>" + COMUM + '</p><img src="foto" width="600" height="400">')), "foto da notícia");
});
teste("R3 estilo e cor feitos para travar", () => {
  const t = Date.now(); html('<font color="a' + " ".repeat(200000) + 'b">oi</font>'); html(('<p style="font-size:' + "1".repeat(3900) + '!">oi</p>').repeat(400)); html(('<p style="opacity:1!' + " ".repeat(3900) + 'x">oi</p>').repeat(400)); 
  // O DOM de teste também travaria com as etiquetas abertas: aqui ele lê só o começo, para medir só o ISCA
  const lido = ctx.DOMParser.prototype.parseFromString; ctx.DOMParser.prototype.parseFromString = function (h) { return lido.call(this, h.slice(0, 200)); };
  try { html("<style>a{background:red}</style>" + "<style".repeat(9000) + "a".repeat(600000)); } finally { ctx.DOMParser.prototype.parseFromString = lido; }
  certo(Date.now() - t < 2500, Date.now() - t + " ms");
});

/* ------------------------------ B5 ------------------------------ */
teste("B5 treino com defeito ou grande demais é recusado inteiro", async () => {
  FB.limpar(); FB.confiar("escola.example", "Escola");
  const antes = JSON.stringify(FB.estado()), recusa = async (n, x, re) => { const m = await falha(() => FB.importData(x)); certo(m && re.test(m), `${n}: ${m}`); certo(JSON.stringify(FB.estado()) === antes, n + ": importou pela metade"); };
  const bom = ["texto de exemplo bom", 1], NAO = /não é um treino do ISCA/, GRANDE = /grande demais.*Nada foi importado/;
  for (const v of [{}, 0, NaN, true, "x", { a: 1 }]) for (const k of ["exemplos", "confiaveis", "bloqueados"]) await recusa(k + " " + JSON.stringify(v), Object.assign({ exemplos: [bom], confiaveis: ["novo.example"] }, { [k]: v }), NAO);
  for (const v of [null, undefined, 0, NaN, {}, [], true, [null], { a: 1 }]) { await recusa("exemplo " + JSON.stringify(v), { exemplos: [bom, v] }, NAO); await recusa("endereço " + JSON.stringify(v), { exemplos: [bom], confiaveis: ["novo.example", v] }, NAO); await recusa("chave " + JSON.stringify(v), { bloqueados: [{ chave: "novo.example" }, { chave: v }] }, NAO); }
  for (const v of [null, undefined, 0, "x", {}, true]) await recusa("arquivo " + JSON.stringify(v), v, NAO);
  await recusa("501 exemplos", { exemplos: Array(501).fill(bom) }, GRANDE); await recusa("501 endereços", { bloqueados: Array(501).fill("a.example") }, GRANDE); await recusa("exemplo gigante", { exemplos: [bom, ["a".repeat(480000), 1]] }, GRANDE);
  const t = Date.now(); await recusa("60 mil", { exemplos: Array.from({ length: 60000 }, (_, i) => ["palavra" + i, 1]) }, GRANDE); await recusa("150 mil", { confiaveis: Array.from({ length: 150000 }, (_, i) => i + "z.example") }, GRANDE); certo(Date.now() - t < 500, "recusa demorou " + (Date.now() - t));
  certo(/1 MB/.test(await falha(() => FB.importFile({ size: 1.1 * 1024 * 1024, text: async () => "[]" }))), "arquivo de 1,1 MB"); certo(NAO.test(await falha(() => FB.importFile({ size: 5, text: async () => "{oi" }))), "JSON quebrado");
  const r = await FB.importFile({ size: 99, text: async () => JSON.stringify({ exemplos: [bom, bom, ["Oi, segue a ata da reunião. " + "palavra ".repeat(400), 0, "x", "constructor", null]], confiaveis: [{ chave: "loja-boa.example", nome: { a: 1 } }], bloqueados: ["golpe-ruim.example", "gov.br", "google.com"] }) });
  certo(r.exemplos === 2 && r.listas === 2, JSON.stringify(r)); const e = FB.estado(); certo(e.exemplos[1][0].length <= 1500 && e.exemplos[1][3] === null && e.confiaveis[0].nome === "", "dados não conferidos"); FB.limpar();
});
teste("B5 máscara de dados rápida e sem sobra de CPF no corte", () => {
  ["a", "a.", "a@", "1"].forEach(s => rapido("ISCA.feedback.anonymize(__a)", rep(s, 1e6), 500, "anonymize " + s));
  for (let i = 1480; i < 1500; i++) certo(!/111\.?444/.test(FB.anonymize("palavra ".repeat(200).slice(0, i) + " 111.444.777-35 fim " + "x ".repeat(500))), "sobrou CPF no corte " + i);
});
teste("B5 'Era golpe' não bloqueia site honesto só citado", () => {
  FB.limpar(); const clinica = { sender: "Clínica <contato@clinica-exemplo.com.br>", subject: "Sua consulta", body: "Olá, Ana. Sua consulta está marcada para quinta às 14h. Endereço e telefone em https://clinica-exemplo.com.br/contato", useML: true }, antes = nota(clinica);
  const g = E.analyze({ sender: "Itau <aviso@itau-seguranca-conta.top>", subject: "Conta bloqueada", body: "Sua conta foi bloqueada. Confirme sua senha em https://itau-atualiza-dados.top/login hoje. Veja também http://clinica-exemplo.com.br/contato e https://www.google.com", useML: true });
  const pv = FB.previaBloqueio(g); certo(pv.bloquear.includes("itau-atualiza-dados.top") && pv.bloquear.includes("itau-seguranca-conta.top") && pv.deixar.join() === "clinica-exemplo.com.br", JSON.stringify(pv));
  const m = FB.add(g, 1); certo(m.bloqueados.slice().sort().join() === pv.bloquear.slice().sort().join() && !m.bloqueados.some(x => /google|clinica/.test(x)), JSON.stringify(m.bloqueados));
  const depois = nota(clinica); certo(antes < 25 && depois < 25 && depois - antes <= 3, `clínica: ${antes}% → ${depois}%`); m.desfazer(); certo(FB.count() === 0, "desfazer"); FB.limpar();
});

/* ------------------------------ B6 e B7 ------------------------------ */
const FINAIS = ["golpe.page", "golpe.dev/pix", "golpe.pro", "golpe.tech", "golpe.space", "golpe.zip", "golpe.ai", "golpe.ly/x", "golpe.bio", "golpe.cloud", "golpe.win", "golpe.com.br", "golpe.xyz"];
teste("B6 nenhum endereço sai vivo no aviso; valores e horas intactos", () => {
  const D6 = K.lumiImg.desarmaTexto, vivo = t => /https?:|[\p{L}\p{N}-][.。．｡]\p{L}{2,}|\d+\.\d+\.\d+\.\d+/iu.test(t);
  FINAIS.concat("http://golpe.page/a.b?c=d", "HTTPS://GOLPE.PAGE", "itaú.com.br", "golpe。page", "golpe.xn--p1ai", "185.24.66.10/pix", "veja...golpe.page", "(golpe.page)", "ana@golpe.page", "_golpe.page", "a.b.c.golpe.page", "wa.me/55", "http://localhost:80/x").forEach(l => {
    certo(!vivo(D6("pague em " + l + " hoje")), "vivo: " + D6(l)); certo(D6(D6(l)) === D6(l), "não pode desarmar duas vezes: " + D6(D6(l)));
    const r = E.analyze({ sender: `${l} <a@golpe.page>`, body: `Urgente: pague o Pix agora em ${l} ou a conta será bloqueada`, useML: true }); certo(!vivo(K.lumiImg.textoAviso({ tipo: "msg", r }).replace(/Confira no app oficial \([^)]*\)/, "")), "aviso: " + l); certo(!vivo(K.lumiImg.dadosMapa(r).passos.slice(0, 5).map(p => p.d.join(" ")).join(" ").replace(/\(o oficial é [^)]*\)/, "")), "mapa: " + l);
  });
  ["R$ 1.234,00", "R$ 1.234.567,89", "às 10.30", "10.30h", "versão 2.0", "S.A.", "23.12.2026", "111.444.777-35"].forEach(x => certo(D6(x) === x, x + " virou " + D6(x)));
  ["a", "a.", "a-", "a.b", "1.", "http:", ".a", "\u0301"].forEach(s => rapido("ISCA.lumiImg.desarmaTexto(__a)", rep(s, 500000), 1000, "desarmaTexto " + s));
});
let paginas = 0, pdf = "";
const laudo = x => { vm.runInContext("ISCA.pdf.generate(ISCA.engine.analyze(Object.assign({useML:true},__a)),{date:new Date(0)})", Object.assign(ctx, { __a: x }), { timeout: 20000 }); return pdf; };
teste("B7 laudo sem endereço vivo da mensagem, curto e rápido", () => {
  vm.runInContext(fs.readFileSync(path.join(root, "vendor", "jspdf.umd.min.js"), "utf8"), ctx); vm.runInContext(fs.readFileSync(path.join(root, "js", "pdf.js"), "utf8"), ctx);
  ctx.jspdf.jsPDF.API.save = function () { paginas = this.getNumberOfPages(); pdf = this.output(); };
  const u = n => `https://mal${n}.evil.page/x`;
  const t = laudo({ sender: `${u(1)} <a@evil.page>`, subject: "Conta bloqueada " + u(2), body: `Itaú: confirme sua senha hoje em ${u(3)} ou evil.zip`, headers: `From: ${u(4)} <a@evil.page>\nReply-To: ${u(5)} <b@evil.page>\nReturn-Path: <c@evil.page>\nReceived: from ${u(6)} (1.2.3.4) by evil.page\nMessage-ID: <${u(7)}@evil.page>\nAuthentication-Results: evil.page; spf=pass smtp.mailfrom=evil.page; dkim=pass header.d=evil.page`, source: u(8) + ".eml", attachments: [u(9) + ".exe"] });
  certo(t.startsWith("%PDF-") && /hxxps:/.test(t), "laudo não saiu"); const m = t.match(/[^\n]*(?:https?:\/\/[^\n]*evil|evil\.(?:page|zip))[^\n]*/gi); certo(!m, "endereço vivo: " + (m || []).slice(0, 5).join(" | "));
  laudo({ body: "oi", sender: "a@b.example", headers: "From: a@b.example\n" + rep("Received: from a.example (1.1.1.1) by b.example\n", 900000) }); certo(paginas <= 15, paginas + " páginas com 20 mil Received");
  laudo({ sender: "W".repeat(1900) + " <a@b.example>", subject: "W".repeat(4000), body: "oi" }); certo(paginas <= 15, paginas + " páginas com campos gigantes");
});
teste("B7 cabeçalho gigante na tela", () => {
  const M = "ISCA.cabecalho.html({headers:__a},ISCA.engine,ISCA.engine.escapeHtml)", h = x => Object.assign({ present: true, from: "a@b.example", auth: {}, authDom: {}, received: [] }, x);
  ["a", "a.", "a-", " ", ">"].forEach(s => { const r = rapido(M, h({ messageId: rep(s, 300000) }), 1000, "Message-ID " + s); certo(r.length < 5000, "Message-ID sem corte na tela"); });
  const R = Array.from({ length: 20000 }, (_, i) => ({ de: "s" + i + ".example", ip: null, por: "x.example" })), m = K.cabecalho.modelo({ headers: h({ received: R }) }, E); certo(m.caminho.length === 30 && m.caminho[0].de === "s19999.example" && m.omitidos === 19970, "saltos: " + m.caminho.length);
  const n = K.cabecalho.modelo({ headers: h({ from: "a@loja.example", messageId: "1@loja.example>", returnPath: "x@outra.example" }) }, E); certo(n.linhas.find(l => l.campo === "Message-ID").ok === true && n.linhas.find(l => l.campo === "Return-Path").ok === false, "comparação de domínio mudou");
});

/* ------------------------------ B8 e B9 ------------------------------ */
teste("B8 prévia: só site público, sem dado pessoal (tabela igual à da extensão)", () => {
  const L = K.links.limparPrevia;
  [["https://ana:segredo@loja.example/a?x=1#y", "https://loja.example/a"], ["https://loja.example:8443/a", "https://loja.example/a"], ["https://loja.example/u/ana@mail.example/ok", "https://loja.example/"], ["https://loja.example/cpf/111.444.777-35", "https://loja.example/"], ["https://loja.example/r/A1b2C3d4E5f6G7h8I9j0K1", "https://loja.example/"],
    ["http://192.168.0.1/admin", ""], ["http://localhost/", ""], ["http://impressora/", ""], // até aqui, a tabela combinada
    ["https://loja.example/u/ana%40mail.example", "https://loja.example/"], ["https://loja.example/u/ana%2540mail.example", "https://loja.example/"], ["https://loja.example/x%ZZ", "https://loja.example/"], ["https://loja.example/r/550e8400-e29b-41d4-a716-446655440000", "https://loja.example/"], ["https://loja.example/como-se-proteger-de-golpes", "https://loja.example/como-se-proteger-de-golpes"], ["loja.example/login", "http://loja.example/login"],
    ["http://nas.local/", ""], ["http://localhost./", ""], ["http://2130706433/", ""], ["http://0x7f.1/", ""], ["http://10.0.0.5/", ""], ["http://172.20.1.1/", ""], ["http://169.254.169.254/latest", ""], ["http://[::1]/", ""], ["http://[::ffff:10.0.0.1]/", ""], ["file:///c:/x", ""], ["javascript:alert(1)", ""], ["http://8.8.8.8/x", "http://8.8.8.8/x"], ["", ""]
  ].forEach(([a, b]) => certo(L(a) === b, `${a} → ${L(a)} (esperado ${b || "recusa"})`));
  certo(!K.links.analyzeLink("http://192.168.0.1/admin").preview && K.links.analyzeLink("https://ana:segredo@loja.example/a?x=1").preview === "https://loja.example/a", "botão da prévia");
});
teste("B9 link gigante é cortado e avisado", () => {
  ["%25", ":", "-", "a.", "/", "@"].forEach(s => { const r = rapido("ISCA.links.analyzeLink(__a)", "https://a.example/" + rep(s, 1e6), 1000, "link de 1 MB com " + s); certo(s !== "%25" || r.items.some(i => i.title === "Endereço gigante"), "sem aviso: " + s); });
  certo(!K.links.analyzeLink("https://loja.example/" + "a".repeat(300)).items.some(i => i.title === "Endereço gigante"), "aviso indevido"); const r = K.links.analyzeLink("veja https://loja.example/a " + "texto ".repeat(9000)); certo(r.u.host === "loja.example" && !r.items.some(i => i.title === "Endereço gigante"), "texto longo com link curto");
});

(async () => {
  let ruins = 0; const t0 = Date.now();
  for (const [nome, fn] of T) { if (!filtro.test(nome)) continue; const t = Date.now(); try { try { await fn(); } catch (e1) { console.log(`  de novo: ${nome} — ${e1.message}`); await fn(); } console.log(`✓ ${nome} (${Date.now() - t} ms)`); } catch (e) { ruins++; console.log(`✗ ${nome}: ${e.message}`); if (process.env.DETALHE) console.log(e.stack); } }
  console.log(ruins ? `\n${ruins} falha(s).` : `\nTudo certo em ${((Date.now() - t0) / 1000).toFixed(1)} s.`); process.exit(ruins ? 1 : 0);
})();
