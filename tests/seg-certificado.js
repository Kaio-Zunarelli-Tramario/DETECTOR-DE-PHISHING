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
async function tela({ celular = false, copia = "ok", share = "ok", canShare = true, d = dados, semPixels = false } = {}) {
  const log = [], textos = [], blobs = [], ctx = { console, URLSearchParams, setTimeout, clearTimeout };
  ctx.window = ctx;
  ctx.URL = { createObjectURL: b => { blobs.push(b); return "blob:" + blobs.length; }, revokeObjectURL() {} };
  ctx.File = class { constructor(p, n, o) { this.name = n; this.type = o.type; } };
  ctx.ClipboardItem = class { constructor(o) { this.tipos = Object.keys(o); this.blob = o["image/png"]; } };
  ctx.Image = class extends No { set src(v) { this._s = v; setTimeout(() => this.onload && this.onload(), 0); } get src() { return this._s; } };
  ctx.matchMedia = () => ({ matches: celular });
  ctx.navigator = {
    clipboard: { write: i => { log.push(["imagem", i[0].tipos.join(), i[0].blob]); return copia === "ok" ? Promise.resolve() : Promise.reject(new Error("não")); }, writeText: t => { log.push(["texto", t]); return Promise.resolve(); } },
    canShare: () => canShare,
    share: o => { log.push(["share", o]); return share === "ok" ? Promise.resolve() : Promise.reject(Object.assign(new Error("x"), { name: share })); }
  };
  const g = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === "fillText" ? x => textos.push([x, o.fillStyle]) : k === "getImageData" ? (x, y, w, h) => { if (semPixels) throw new Error("SecurityError"); return { data: new Uint8ClampedArray(w * h * 4) }; } : k === "measureText" ? t => ({ width: t.length * 5 }) : () => ({ addColorStop() {} }), set: (o, k, v) => { o[k] = v; return true; } });
  ctx.document = {
    body: new No("body"), documentElement: new No("html"),
    createElement: tag => { const n = new No(tag); if (tag === "canvas") { n.getContext = () => g; n.toBlob = f => f({ tipo: "png", textos: textos.splice(0) }); } if (tag === "a") n.click = () => log.push([n.download ? "baixou" : "abriu", n.href, n.target, n.rel]); return n; }
  };
  vm.createContext(ctx);
  vm.runInContext("window.ISCA = { academia: { _fmt: p => String(p).replace('.', ','), _dataBR: () => 'data', _libera: () => true } };", ctx);
  vm.runInContext(ler("js/academia-certificado.js"), ctx, { filename: "academia-certificado.js" });
  Object.assign(ctx.ISCA.academia.certificado, { W: 40, H: 30 }); // tela pequena: aqui só importa o que é escrito
  const q = {}, no = s => q[s] || (q[s] = new No(s));
  const radios = ["0", "1", "2", "meu"].map((v, i) => { const r = new No("input"); r.value = v; r.checked = !i; return r; });
  const spans = [0, 1, 2].map(n => { const s = new No("span"); s.dataset.titulo = String(n); return s; });
  const el = { isConnected: true, querySelector: s => s === '[name="ac-titulo"]:checked' ? radios.find(r => r.checked) : no(s), querySelectorAll: s => s === "[data-titulo]" ? spans : s === '[name="ac-cor"]' ? cores : radios };
  const cores = ctx.ISCA.academia.certificado.TEMAS.map((x, i) => { const r = new No("input"); r.value = x.id; r.checked = !i; return r; });
  ctx.ISCA.academia[d.segundaVia ? "onSegundaVia" : "onCertificado"](d, el);
  const antes = no('[data-cert="compartilhar"]').disabled;
  await espera(40);
  const escolhe = (v, t) => { radios.forEach(r => { r.checked = r.value === v; }); if (t != null) no("#ac-titulo-meu").value = t; radios.find(r => r.value === v).onchange(); };
  const clica = async () => { log.length = 0; no('[data-cert="compartilhar"]').onclick(); const naHora = log.map(l => l[0]).join(); await espera(80); return { log, naHora, msg: no("#ac-cert-msg").textContent }; };
  const cor = id => { cores.forEach(r => { r.checked = r.value === id; }); cores.find(r => r.value === id).onchange(); };
  return { cor, blobs, log, el, A: ctx.ISCA.academia, C: ctx.ISCA.academia.certificado, no, spans, antes, escolhe, clica };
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

  // Cores do certificado
  t = await tela(); const C = t.C, CLAROS = ["#ffffff", "#f6fbfe", "#ecf8ff"];
  confere("seis temas, azul oceano primeiro, nomes e ids diferentes", C.TEMAS.length === 6 && C.TEMAS[0].id === "oceano" && new Set(C.TEMAS.map(x => x.id)).size === 6 && new Set(C.TEMAS.map(x => x.nome)).size === 6 && C._tema("nada").id === "oceano");
  const fonteCert = ler("js/academia-certificado.js");
  for (const x of C.TEMAS) {
    const T = C._tinta(x.id), tab = C._tabela(x.id); let pior = 0;
    const L = (i, tb) => C._lum("#" + [0, 1, 2].map(j => tb[i * 3 + j].toString(16).padStart(2, "0")).join(""));
    for (let i = 0; i <= 1023; i++) { const p = i / 1023, y = p <= 0.04045 ? p / 12.92 : ((p + 0.055) / 1.055) ** 2.4; pior = Math.max(pior, Math.abs(Math.log((L(i, tab) + 0.05) / (y + 0.05)))); }
    confere(`${x.nome}: trocar o matiz não muda a luminância (contraste igual ao da arte)`, pior < 0.03, pior.toFixed(4));
    // [texto, fundo] de tudo o que o canvas escreve, já com a cor do tema
    const pares = [];
    ["#163f7f", "#173a63", "#0b2237", "#56656d", "#0a1c2e", "#1a639f", "#0b6cb4", "#44545e", "#052a73", "#082846", "#466482"].forEach(c => CLAROS.forEach(f => pares.push([c, f])));
    ["#ffffff", "#d8f4ff"].forEach(c => ["#1668bd", "#0d5fc0", "#073e93"].forEach(f => pares.push([c, f])));
    ["#ffffff", "#6fdcff"].forEach(c => ["#0a46a0", "#052a73"].forEach(f => pares.push([c, f])));
    ["#9ae9ff", "#3cbcf0", "#6fdcff"].forEach(f => pares.push(["#052a73", f]));
    const min = pares.map(([a, b]) => [C._contraste(T(a), T(b)), a + " em " + b]).sort((a, b) => a[0] - b[0])[0];
    confere(`${x.nome}: textos com 4,5:1 ou mais (menor ${min[0].toFixed(1)})`, min[0] >= 4.5, min.join(" "));
    confere(`${x.nome}: as cores do teste ainda são as do código`, pares.flat().every(c => c === "#ffffff" || c === "#ecf8ff" || fonteCert.includes(c)), pares.flat().filter(c => !fonteCert.includes(c)).join());
  }
  // Na arte, o fundo do título chega a 0,31 de luminância e o do selo a 0,36; as letras têm 0,62 ou mais
  let menor = 99; for (let f = 0; f <= 0.36; f += 0.01) for (const l of [0.74, 0.87, 0.99]) menor = Math.min(menor, (C._tom(l, true) + 0.05) / (C._tom(f, true) + 0.05));
  confere(`título e selo da arte: fundo escurecido dá 4,5:1 ou mais (menor ${menor.toFixed(1)})`, menor >= 4.5);
  confere("o escurecido cobre título e selo, e não toca no cartão branco", [[240, 120], [680, 175], [110, 330], [1235, 330], [400, 400], [1600, 190], [1770, 190]].every(p => C._zona(...p) > 0.9) && [[1000, 480], [1000, 700], [300, 1000], [1250, 420]].every(p => C._zona(...p) === 0));
  confere("coral, alga e personagem laranja não trocam de cor; o mar troca", C._azul(180, 60, 200) === 0 && C._azul(60, 160, 60) === 0 && C._azul(240, 120, 30) === 0 && C._azul(20, 110, 190) === 1);
  confere("azul oceano guarda as cores de hoje", C._tinta("oceano")("#163f7f") === "#163f7f" && C._tinta("sol")("#163f7f") !== "#163f7f");
  const corNome = b => b.textos.find(x => x[0] === NOME)[1], corAntes = corNome(t.blobs[0]);
  t.cor("sol"); confere("trocar a cor: botões esperam a imagem nova", t.no('[data-cert="baixar"]').disabled && t.no('[data-cert="compartilhar"]').disabled);
  t.cor("coral"); await espera(60);
  const nova = t.blobs[t.blobs.length - 1];
  confere("troca rápida: vale só a última cor", corNome(nova) === C._tinta("coral")("#163f7f") && corNome(nova) !== corAntes && !t.no('[data-cert="baixar"]').disabled);
  r = await t.clica(); confere("LinkedIn copia a imagem na cor escolhida", r.log[0][2] === nova);
  t.log.length = 0; t.no('[data-cert="baixar"]').onclick(); confere("baixar usa a imagem na cor escolhida", t.log[0][0] === "baixou" && t.log[0][1] === "blob:" + t.blobs.length);
  t = await tela({ semPixels: true }); t.cor("verde"); await espera(60);
  confere("sem acesso aos pixels (arquivo local): desenho reserva, na cor escolhida", t.blobs.length > 0 && t.blobs[t.blobs.length - 1].textos.some(x => x[0] === "Certificado de conclusão") && corNome(t.blobs[t.blobs.length - 1]) === C._tinta("verde")("#052a73"));

  // 2ª via, depois de conferir
  const ca = {}; ca.window = ca; vm.createContext(ca); vm.runInContext(ler("js/academia.js"), ca, { filename: "academia.js" });
  const AC = ca.ISCA.academia, confDe = (nome, x = {}) => { const o = Object.assign({ nome, data: "2026-12-16", hora: "14:32", nota: "87,5", ajuda: false }, x); o.codigo = AC._codigo(nome.replace(/\s+/g, " ").trim(), AC._dataBR(QUANDO), AC._fmt(Number(o.nota.replace(",", "."))), o.ajuda); return o; };
  let cf = AC._conferir(confDe(NOME, { ajuda: true })), v2 = cf.dados;
  confere("código bate: dados da 2ª via são só os conferidos", cf.ok && v2.nome === NOME && +v2.concluidoEm === +QUANDO && v2.percent === 87.5 && v2.ajudaIA === true && v2.modulos.length === 0 && v2.segundaVia === true);
  confere("não bate, falta dado ou nota sem certificado: sem 2ª via", [Object.assign(confDe(NOME), { nota: "88" }), Object.assign(confDe(NOME), { hora: "14:33" }), Object.assign(confDe(NOME), { ajuda: true }), Object.assign(confDe(NOME), { data: "" }), confDe(NOME, { nota: "50" })].every(o => !AC._conferir(o).dados));
  t = await tela({ d: v2 }); const esc2 = t.blobs[0].textos.map(x => x[0]);
  confere("2ª via: escreve nome, nota, data, código, dica e o aviso; nenhuma nota de módulo", [NOME, "87,5%", "2ª via", "CONCLUÍDA EM"].every(x => esc2.includes(x)) && esc2.includes(C._codigoFmt(v2.codigo)) && esc2.some(x => /DICA DA LUMI/.test(x)) && esc2.filter(x => /%/.test(x)).length === 1, esc2.join(" | "));
  t.log.length = 0; t.no('[data-cert="baixar"]').onclick(); confere("2ª via: baixa o PNG", t.log[0][0] === "baixou");
  confere("2ª via: descrição da imagem não cita notas de módulo", /2ª via, sem as notas por módulo/.test(C._textoAlt(v2)) && !/Módulos:|undefined/.test(C._textoAlt(v2)));
  const nVia = t.blobs.length; t.cor("grafite"); t.A.limparCertificado(); await espera(60); t.log.length = 0; t.no('[data-cert="baixar"]').onclick();
  confere("mudou um campo: nada mais para baixar, nem de desenho atrasado", t.log.length === 0 && t.blobs.length === nVia, t.log.join());
  for (const n of ["J", "Ana Lúcia Çelik", "Maximiliana Aparecida de Vasconcelos Albuquerque Figueiredo", "W".repeat(60), "Zé 🐙👩‍👩‍👧", "<img src=x onerror=alert(1)>"]) {
    t = await tela({ d: Object.assign({}, v2, { nome: n }) });
    const junto = t.blobs[0].textos.map(x => x[0]).join("").replace(/\s/g, "");
    confere("nome seguro e inteiro: " + n.slice(0, 30), junto.includes(n.replace(/\s/g, "")) && /^certificado-academia-isca-[a-z0-9-]+-2026-12-16-2a-via\.png$/.test(C._nomeArquivo(n, QUANDO, true)));
  }
  const fA = ler("js/academia.js"), dig = fA.slice(fA.indexOf("function aoDigitar"), fA.indexOf("function aoEnviar"));
  confere("tela: esconde ao digitar, mostra só com dados, e o Top da semana continua", dig.includes("segundaVia(null)") && dig.includes('$("ac-top").hidden = true') && fA.includes("segundaVia(r.dados)") && /id="ac-via"[^>]*hidden/.test(fA) && fA.includes("box.hidden = !sim"));
  ca.ISCA.academia.certificado = C; const pv = AC._html.cert(), vh = AC._html.via();
  confere("cores: seis botões de rádio com nome visível, nos dois lugares", [pv, vh].every(h => (h.match(/type="radio" name="ac-cor"/g) || []).length === 6 && C.TEMAS.every(x => h.includes(`<span>${x.nome}</span>`)) && /<legend>Cor do certificado<\/legend>/.test(h) && (h.match(/name="ac-cor"[^>]*checked/g) || []).length === 1));
  confere("2ª via avisada ao lado do botão", /2ª via/.test(vh) && vh.includes('aria-describedby="ac-via-nota"'));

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
  confere("top-semana.js na página e no sw.js", html.includes('src="js/top-semana.js?v=') && html.includes('id="top-semana"') && sw.includes('"js/top-semana.js"'));
  const og = (/og:image" content="([^"]+)"/.exec(html) || [])[1] || "", arq = og.replace(t.C.SITE, "");
  confere("og:title e og:image (arquivo existe e é pequeno)", /og:title/.test(html) && og.startsWith(t.C.SITE) && fs.existsSync(path.join(root, arq)) && fs.statSync(path.join(root, arq)).size < 300000, og);
  const dic = {}; vm.runInNewContext(i18n.slice(i18n.indexOf("const D = ["), i18n.indexOf("const IDX")).replace("const D", "D"), dic);
  const tem = new Set(dic.D.filter(l => l[1] && l[2]).map(l => l[0]));
  const cert = ler("js/academia-certificado.js"), top = ler("js/top-semana.js"), bloco = ler("js/academia.js").match(/H\.previa = \(\) => `([\s\S]*?)`;\r?\n  H\.resultado/)[1];
  const textos = [...cert.matchAll(/aviso\(el, "([^"]+)"\)/g), ...cert.matchAll(/\btr\("([^"]+)"\)/g), ...cert.matchAll(/^ {4}"([^"]+\.)",?\r?$/gm), ...cert.matchAll(/(?:textContent = |tirou \? )"([^"]{9,})"/g), ...top.matchAll(/el\([^"]*"[^"]+", "[^"]*", "([^"]+)"\)/g), ...top.matchAll(/"span", "", "([^"]+)"/g), ...bloco.matchAll(/>([^<>$`{}]*[a-zà-ú]{3}[^<>$`{}]*)</g), ...C.TEMAS.map(x => [0, x.nome]), ...bloco.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)].map(m => m[1].trim());
  const sem = textos.filter(x => !tem.has(x));
  confere(`textos novos com inglês e espanhol (${textos.length})`, textos.length > 25 && !sem.length, sem.join(" | "));

  console.log(falhas ? `\n${falhas} falha(s).` : "\nCertificado e top: tudo certo.");
  process.exit(falhas ? 1 : 0);
})();
