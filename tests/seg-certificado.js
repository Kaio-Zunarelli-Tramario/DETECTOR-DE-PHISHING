/* Certificado -> LinkedIn e Top da semana.
   Uso: node tests/seg-certificado.js   (saída 1 se algo falhar) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), ler = f => fs.readFileSync(path.join(root, f), "utf8");
let falhas = 0;
const confere = (nome, certo, extra = "") => { console.log((certo ? "ok   " : "FALHA ") + nome + (certo || extra === "" ? "" : " -> " + extra)); if (!certo) falhas++; };
const espera = ms => new Promise(r => setTimeout(r, ms));

/* DOM de mentira: só o que estes dois arquivos usam */
class No {
  constructor(tag) { this.tag = tag; this.filhos = []; this.attrs = {}; this.dataset = {}; this.isConnected = true; this.value = ""; this._t = ""; }
  set textContent(v) { this.filhos = []; this._t = String(v); }
  get textContent() { return this._t + this.filhos.map(f => f.textContent).join(""); }
  set innerHTML(v) { throw new Error("innerHTML usado"); }
  appendChild(x) { this.filhos.push(x); return x; }
  setAttribute(k, v) { this.attrs[k] = v; }
  remove() {} focus() {} select() {}
  todos(tag) { return this.filhos.flatMap(f => [...(f.tag === tag ? [f] : []), ...f.todos(tag)]); }
}
const NOME = "Marina D'Ávila Souza", QUANDO = new Date(2026, 11, 16, 14, 32);
const dados = { nome: NOME, percent: 87.5, concluidoEm: QUANDO, codigo: "ABCD1234", modulos: [{ nome: "E-mail", percent: 100 }, { nome: "SMS e ligação", percent: 75 }] };

/* Carrega o certificado num navegador de mentira e devolve o que aconteceu no clique */
async function tela({ celular = false, copia = "ok", share = "ok", canShare = true } = {}) {
  const log = [], ctx = { console, URLSearchParams, setTimeout, clearTimeout };
  ctx.window = ctx;
  ctx.URL = { createObjectURL: () => "blob:x", revokeObjectURL() {} };
  ctx.File = class { constructor(p, n, o) { this.name = n; this.type = o.type; } };
  ctx.ClipboardItem = class { constructor(o) { this.tipos = Object.keys(o); } };
  ctx.Image = class extends No { set src(v) { this._s = v; setTimeout(() => this.onload && this.onload(), 0); } get src() { return this._s; } };
  ctx.matchMedia = () => ({ matches: celular });
  ctx.navigator = {
    clipboard: { write: i => { log.push(["imagem", i[0].tipos.join()]); return copia === "ok" ? Promise.resolve() : Promise.reject(new Error("não")); }, writeText: t => { log.push(["texto", t]); return Promise.resolve(); } },
    canShare: () => canShare,
    share: o => { log.push(["share", o]); return share === "ok" ? Promise.resolve() : Promise.reject(Object.assign(new Error("x"), { name: share })); }
  };
  const g = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === "measureText" ? t => ({ width: t.length * 5 }) : () => ({ addColorStop() {} }), set: (o, k, v) => { o[k] = v; return true; } });
  ctx.document = {
    body: new No("body"), documentElement: new No("html"),
    createElement: tag => { const n = new No(tag); if (tag === "canvas") { n.getContext = () => g; n.toBlob = f => f({ tipo: "png" }); } if (tag === "a") n.click = () => log.push([n.download ? "baixou" : "abriu", n.href, n.target, n.rel]); return n; }
  };
  vm.createContext(ctx);
  vm.runInContext("window.ISCA = { academia: { _fmt: p => String(p).replace('.', ','), _dataBR: () => 'data', _libera: () => true } };", ctx);
  vm.runInContext(ler("js/academia-certificado.js"), ctx, { filename: "academia-certificado.js" });
  const q = {}, no = s => q[s] || (q[s] = new No(s));
  const radios = ["0", "1", "2", "meu"].map((v, i) => { const r = new No("input"); r.value = v; r.checked = !i; return r; });
  const spans = [0, 1, 2].map(n => { const s = new No("span"); s.dataset.titulo = String(n); return s; });
  const el = { isConnected: true, querySelector: s => s === '[name="ac-titulo"]:checked' ? radios.find(r => r.checked) : no(s), querySelectorAll: s => s === "[data-titulo]" ? spans : radios };
  ctx.ISCA.academia.onCertificado(dados, el);
  const antes = no('[data-cert="compartilhar"]').disabled;
  await espera(40);
  const escolhe = (v, t) => { radios.forEach(r => { r.checked = r.value === v; }); if (t != null) no("#ac-titulo-meu").value = t; radios.find(r => r.value === v).onchange(); };
  const clica = async () => { log.length = 0; no('[data-cert="compartilhar"]').onclick(); const naHora = log.map(l => l[0]).join(); await espera(80); return { log, naHora, msg: no("#ac-cert-msg").textContent }; };
  return { C: ctx.ISCA.academia.certificado, no, spans, antes, escolhe, clica };
}

(async () => {
  // Computador
  let t = await tela(), r = await t.clica(), texto = t.no("#ac-linkedin").value;
  confere("botão espera a imagem ficar pronta", t.antes === true && t.no('[data-cert="compartilhar"]').disabled === false);
  confere("copia a imagem e abre a aba no mesmo clique, nesta ordem", r.naHora === "imagem,abriu", r.naHora);
  confere("a imagem copiada é PNG", r.log[0][1] === "image/png");
  const [, url, alvo, rel] = r.log[1], u = new URL(url);
  confere("abre o LinkedIn em aba nova com noopener", u.origin === "https://www.linkedin.com" && u.pathname === "/feed/" && u.searchParams.get("shareActive") === "true" && alvo === "_blank" && /noopener/.test(rel));
  confere("o texto do endereço é igual ao da prévia", u.searchParams.get("text") === texto);
  confere("o texto leva o link público e a nota", texto.includes(t.C.SITE) && texto.includes("87,5%"));
  confere("aviso de Ctrl+V", r.msg === "A imagem já está copiada: aperte Ctrl+V no post.", r.msg);
  confere("três títulos prontos e diferentes", new Set(t.spans.map(s => s.textContent)).size === 3 && t.spans.every(s => s.textContent && !s.textContent.includes("{")));
  t.escolhe("1"); confere("trocar o título troca a prévia", t.no("#ac-linkedin").value.startsWith(t.spans[1].textContent));

  // Nome nunca vai no endereço
  t.escolhe("meu", "marina d'ávila souza e Marina, Souza: consegui!");
  r = await t.clica();
  const dec = decodeURIComponent(r.log[1][1]);
  confere("o nome sai do título escrito pela pessoa", !/marina|souza|ávila/i.test(dec) && dec.includes("consegui!"), dec.slice(0, 140));
  confere("a tela conta que tirou o nome", /Tirei seu nome/.test(t.no("#ac-semnome").textContent));
  t.escolhe("meu", "Meu título"); confere("título próprio sem o nome fica como foi escrito", t.no("#ac-linkedin").value.startsWith("Meu título\n") && t.no("#ac-semnome").textContent === "");
  t.escolhe("meu", "  "); confere("título próprio vazio usa o primeiro pronto", t.no("#ac-linkedin").value.startsWith(t.spans[0].textContent));
  confere("nome só sai como palavra inteira", t.C._semNome("Mariana treinou", "Ana") === "Mariana treinou" && t.C._semNome("Anabela e Ana", "Ana") === "Anabela e");
  confere("nome com símbolos não quebra a busca", t.C._semNome("oi (x+ fim", "(x+") === "Oi fim");
  const p = new URL(t.no('[data-cert="perfil"]').href);
  confere("Adicionar ao perfil: campos certos e sem o nome", p.origin + p.pathname === "https://www.linkedin.com/profile/add" && p.searchParams.get("startTask") === "CERTIFICATION_NAME" && p.searchParams.get("issueYear") === "2026" && p.searchParams.get("issueMonth") === "12" && !/marina|souza/i.test(p.href));

  // Cópia recusada: baixa a imagem
  t = await tela({ copia: "não" }); r = await t.clica();
  confere("cópia recusada: abre o LinkedIn e baixa a imagem", r.log.map(l => l[0]).join() === "imagem,abriu,baixou" && /anexe/.test(r.msg), r.log.map(l => l[0]).join() + " " + r.msg);

  // Celular
  t = await tela({ celular: true }); r = await t.clica();
  const s = r.log.find(l => l[0] === "share");
  confere("celular: usa o compartilhar do aparelho com imagem e texto", r.naHora === "texto,share" && s[1].files[0].type === "image/png" && s[1].text === t.no("#ac-linkedin").value, r.naHora);
  confere("celular: o nome não vai no nome do arquivo", !/marina/i.test(s[1].files[0].name));
  confere("celular: a dica não fala em Ctrl+V", !/Ctrl/.test(t.no("#ac-post-dica").textContent));
  t = await tela({ celular: true, share: "AbortError" }); r = await t.clica(); confere("celular: desistir não mostra erro", r.msg === "", r.msg);
  t = await tela({ celular: true, share: "NotAllowedError" }); r = await t.clica(); confere("celular: erro explica o que fazer", /Baixe o certificado/.test(r.msg));
  t = await tela({ celular: true, canShare: false }); r = await t.clica(); confere("celular sem compartilhar: segue o caminho do computador", r.naHora === "imagem,abriu", r.naHora);

  // Top da semana
  const cx = {}; cx.window = cx; vm.createContext(cx); vm.runInContext(ler("js/top-semana.js"), cx, { filename: "top-semana.js" });
  const T = cx.ISCA.topSemana, doc = { createElement: x => new No(x), createTextNode: x => { const n = new No("#t"); n._t = x; return n; } };
  const monta = d => { const a = new No("section"); T._montar(doc, a, d, new Date(2026, 11, 26)); return a; };
  confere("LinkedIn do autor: vazio ou um perfil válido", T.DADOS.linkedin === "" || T._linkedin(T.DADOS.linkedin) !== "");
  confere("todas as pessoas do arquivo são válidas", T._ordenar(T.DADOS.pessoas).linhas.length === Math.min(10, T.DADOS.pessoas.length));
  const hoje = new Date(2026, 11, 26), DIA = "2026-12-23";
  let a = monta({ linkedin: "", pessoas: [] });
  confere("vazio: mensagem simpática e rodapé sem link", /Pode ser você\./.test(a.textContent) && /Quer aparecer no top da semana\? Mande seu certificado para Kaio Zunarelli Tramario no LinkedIn\./.test(a.textContent) && !a.todos("a").length && !a.todos("li").length);
  a = monta({ linkedin: "https://www.linkedin.com/in/exemplo-teste", pessoas: [{ nome: "<b>x</b>", percentual: 50, data: DIA }, { nome: "Semana passada", percentual: 99, data: "2026-12-20" }, { nome: "Sem data", percentual: 99 }] });
  confere("com endereço: link seguro; nome entra como texto", a.todos("a")[0].href === "https://www.linkedin.com/in/exemplo-teste" && /noopener/.test(a.todos("a")[0].rel) && a.textContent.includes("<b>x</b>"));
  confere("semana vira sozinha: só segunda a domingo de agora", !/Semana passada|Sem data/.test(a.textContent) && a.textContent.includes("21 a 27 de dezembro") && T._naSemana("2026-12-27", hoje) && !T._naSemana("2026-12-28", hoje) && T._periodo(new Date(2026, 11, 30)) === "28 de dezembro a 3 de janeiro", a.textContent);
  confere("linha pronta para o top é código válido", (l => { const p = vm.runInNewContext("[" + l + "]")[0]; return p.nome === 'Ana "Nina" Reis' && p.percentual === 91.7 && p.data === DIA; })(T._linha({ nome: ' Ana  "Nina" Reis ', percentual: 91.7, data: DIA })));
  for (const x of ["http://www.linkedin.com/in/abc", "https://linkedin.com.golpe.example/in/abc", "https://www.linkedin.com/company/abc", "javascript:alert(1)", "https://www.linkedin.com/in/abc?x=1", "https://www.linkedin.com/in/../x", null]) confere("endereço recusado: " + x, T._linkedin(x) === "");
  const o = T._ordenar([{ nome: "Caso C", percentual: 80 }, { nome: "Caso B", acertos: 9, total: 10 }, { nome: "Caso A", percentual: 90 }, { nome: "", percentual: 99 }, { nome: "Caso D", percentual: 101 }, { nome: "Caso E", acertos: 1, total: 0 }]).linhas;
  confere("ordem, empate justo e linhas inválidas fora", o.map(x => x.lugar + x.nome).join() === "1Caso A,1Caso B,3Caso C", JSON.stringify(o));
  const doze = T._ordenar(Array.from({ length: 12 }, (_, i) => ({ nome: "Caso " + i, percentual: 70 })));
  confere("no máximo 10, avisando o empate que ficou de fora", doze.linhas.length === 10 && doze.empate === true);

  // Página: arquivos, traduções e prévia do link
  const html = ler("index.html"), sw = ler("sw.js"), i18n = ler("js/i18n.js");
  confere("top-semana.js na página e no sw.js", html.includes('src="js/top-semana.js"') && html.includes('id="top-semana"') && sw.includes('"js/top-semana.js"'));
  const og = (/og:image" content="([^"]+)"/.exec(html) || [])[1] || "", arq = og.replace(t.C.SITE, "");
  confere("og:title e og:image (arquivo existe e é pequeno)", /og:title/.test(html) && og.startsWith(t.C.SITE) && fs.existsSync(path.join(root, arq)) && fs.statSync(path.join(root, arq)).size < 300000, og);
  const dic = {}; vm.runInNewContext(i18n.slice(i18n.indexOf("const D = ["), i18n.indexOf("const IDX")).replace("const D", "D"), dic);
  const tem = new Set(dic.D.filter(l => l[1] && l[2]).map(l => l[0]));
  const cert = ler("js/academia-certificado.js"), top = ler("js/top-semana.js"), bloco = ler("js/academia.js").match(/H\.cert = \(\) => `([\s\S]*?)`;\r?\n  H\.resultado/)[1];
  const textos = [...cert.matchAll(/aviso\(el, "([^"]+)"\)/g), ...cert.matchAll(/\btr\("([^"]+)"\)/g), ...cert.matchAll(/^ {4}"([^"]+\.)",?\r?$/gm), ...cert.matchAll(/(?:textContent = |tirou \? )"([^"]{9,})"/g), ...top.matchAll(/el\([^"]*"[^"]+", "[^"]*", "([^"]+)"\)/g), ...top.matchAll(/"span", "", "([^"]+)"/g), ...bloco.matchAll(/>([^<>$`{}]*[a-zà-ú]{3}[^<>$`{}]*)</g), ...bloco.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)].map(m => m[1].trim());
  const sem = textos.filter(x => !tem.has(x));
  confere(`textos novos com inglês e espanhol (${textos.length})`, textos.length > 25 && !sem.length, sem.join(" | "));

  console.log(falhas ? `\n${falhas} falha(s).` : "\nCertificado e top: tudo certo.");
  process.exit(falhas ? 1 : 0);
})();
