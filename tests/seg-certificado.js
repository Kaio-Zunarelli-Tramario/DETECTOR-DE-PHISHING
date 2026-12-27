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
  remove() {} focus() {} select() {} addEventListener() {} scrollIntoView() {}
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
    clipboard: { write: i => { log.push(["imagem", i[0].tipos.join(), i[0].blob]); return (copia === "ok" ? Promise.resolve() : copia === "lenta" ? espera(60) : Promise.reject(new Error("não"))).then(() => { log.push(["copiou"]); }); }, writeText: t => { log.push(["texto", t]); return Promise.resolve(); } },
    canShare: () => canShare,
    share: o => { log.push(["share", o]); return share === "ok" ? Promise.resolve() : Promise.reject(Object.assign(new Error("x"), { name: share })); }
  };
  const g = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === "fillText" ? x => textos.push([x, o.fillStyle]) : k === "getImageData" ? (x, y, w, h) => { if (semPixels) throw new Error("SecurityError"); return { data: new Uint8ClampedArray(w * h * 4) }; } : k === "measureText" ? t => ({ width: t.length * 5 }) : () => ({ addColorStop() {} }), set: (o, k, v) => { o[k] = v; return true; } });
  ctx.document = {
    body: new No("body"), documentElement: new No("html"),
    createElement: tag => { const n = new No(tag); if (tag === "canvas") { n.getContext = () => g; n.toBlob = f => f({ tipo: "png", textos: textos.splice(0) }); } if (tag === "a") n.click = () => log.push([n.download ? "baixou" : "abriu", n.href, n.target, n.rel, n.download]); return n; }
  };
  vm.createContext(ctx);
  vm.runInContext("window.ISCA = { academia: { _fmt: p => String(p).replace('.', ','), _dataBR: () => 'data', _libera: () => true } };", ctx);
  vm.runInContext(ler("js/academia-certificado.js"), ctx, { filename: "academia-certificado.js" });
  Object.assign(ctx.ISCA.academia.certificado, { W: 40, H: 30 }); // tela pequena: aqui só importa o que é escrito
  const q = {}, no = s => q[s] || (q[s] = new No(s));
  const radios = ["0", "1", "2", "meu"].map((v, i) => { const r = new No("input"); r.value = v; r.checked = !i; return r; });
  const spans = [0, 1, 2].map(n => { const s = new No("span"); s.dataset.titulo = String(n); return s; });
  const el = { isConnected: true, querySelector: s => s === '[name="ac-titulo"]:checked' ? radios.find(r => r.checked) : no(s), querySelectorAll: s => s === "[data-titulo]" ? spans : s === '[name="ac-cor"]' ? cores : radios };
  const cores = ctx.ISCA.academia.certificado._publicos().map((x, i) => { const r = new No("input"); r.value = x.id; r.checked = !i; return r; });
  ctx.ISCA.academia[d.segundaVia ? "onSegundaVia" : "onCertificado"](d, el);
  const antes = no('[data-cert="compartilhar"]').disabled;
  await espera(40);
  const escolhe = (v, t) => { radios.forEach(r => { r.checked = r.value === v; }); if (t != null) no("#ac-titulo-meu").value = t; radios.find(r => r.value === v).onchange(); };
  const clica = async () => { log.length = 0; no('[data-cert="compartilhar"]').onclick(); const naHora = log.map(l => l[0]).join(); await espera(140); return { log, naHora, ordem: log.map(l => l[0]).join(), msg: no("#ac-cert-msg").textContent }; };
  const cor = id => { cores.forEach(r => { r.checked = r.value === id; }); cores.find(r => r.value === id).onchange(); };
  return { cor, recusa: () => { copia = "não"; }, blobs, log, el, A: ctx.ISCA.academia, C: ctx.ISCA.academia.certificado, no, spans, antes, escolhe, clica };
}

(async () => {
  // Computador
  let t = await tela(), r = await t.clica(), texto = t.no("#ac-linkedin").value;
  confere("botão espera a imagem ficar pronta", t.antes === true && t.no('[data-cert="compartilhar"]').disabled === false);
  confere("primeiro copia, depois baixa; nenhuma aba abre sozinha", r.naHora === "imagem" && r.ordem === "imagem,copiou,baixou", r.ordem);
  confere("a imagem copiada é PNG", r.log[0][1] === "image/png");
  const abre = t.no("#ac-passos-abrir"), u = new URL(abre.href), blocoPassos = (/<section class="ac-passos"[\s\S]*?<\/section>/.exec(ler("js/academia.js")) || [""])[0];
  confere("abre o LinkedIn em aba nova com noopener", u.origin === "https://www.linkedin.com" && u.pathname === "/feed/" && u.searchParams.get("shareActive") === "true" && /id="ac-passos-abrir" target="_blank" rel="noopener noreferrer"/.test(blocoPassos));
  confere("a caixa mostra os passos e o nome do arquivo baixado, com a cor", t.no("#ac-passos").hidden === false && t.no("#ac-passos-arq").textContent === r.log[2][4] && /-oceano\.png$/.test(r.log[2][4]), r.log[2][4]);
  confere("quatro passos: abrir, anexar o arquivo, marcar o autor, publicar", (blocoPassos.match(/<li/g) || []).length === 4 && ["Abrir o LinkedIn", "ícone de foto", "última letra do nome", "publique"].every((x, i, l) => blocoPassos.indexOf(x) > (i ? blocoPassos.indexOf(l[i - 1]) : 0)));
  confere("o texto do endereço é igual ao da prévia", u.searchParams.get("text") === texto);
  confere("o texto leva o link público e a nota", texto.includes(t.C.SITE) && texto.includes("87,5%"));
  confere("cópia confirmada: a caixa oferece o Ctrl+V", t.no("#ac-passos-cola").hidden === false && r.msg === "A imagem foi baixada. Siga os passos abaixo.", r.msg);
  t.no('[data-cert="copiar"]').onclick(); await espera(60);
  confere("copiar o texto avisa que a imagem saiu e tira o Ctrl+V da caixa", /no lugar da imagem/.test(t.no("#ac-cert-msg").textContent) && t.no("#ac-passos-cola").hidden === true && t.no("#ac-passos").hidden === false);
  r = await t.clica(); confere("compartilhar de novo: copia outra vez e não baixa repetido", r.ordem === "imagem,copiou" && t.no("#ac-passos-cola").hidden === false, r.ordem);
  { const x = await tela(); x.no('[data-cert="copiar"]').onclick(); await espera(60); confere("texto copiado antes da imagem: aviso simples", x.no("#ac-cert-msg").textContent === "Texto copiado. Agora é só colar no post."); }
  { const x = await tela({ copia: "lenta" }), y = await x.clica(); confere("cópia demorada: nada aparece como pronto antes de ela terminar", y.naHora === "imagem" && y.ordem === "imagem,copiou,baixou"); }
  confere("três títulos prontos e diferentes", new Set(t.spans.map(s => s.textContent)).size === 3 && t.spans.every(s => s.textContent && !s.textContent.includes("{")));
  t.escolhe("1"); confere("trocar o título troca a prévia e o endereço do passo 1", t.no("#ac-linkedin").value.startsWith(t.spans[1].textContent) && new URL(abre.href).searchParams.get("text") === t.no("#ac-linkedin").value);

  // Nome nunca vai no endereço
  t.escolhe("meu", "marina d'ávila souza e Marina, Souza: consegui!");
  r = await t.clica();
  const dec = decodeURIComponent(t.no("#ac-passos-abrir").href);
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
  confere("cópia recusada: baixa a imagem e não fala em imagem copiada", r.ordem === "imagem,baixou" && t.no("#ac-passos").hidden === false && t.no("#ac-passos-cola").hidden === true, r.ordem + " " + r.msg);

  t = await tela(); await t.clica(); t.recusa(); t.cor("verde"); await espera(60); r = await t.clica();
  confere("copiou uma cor e a cópia da nova foi recusada: não fala em Ctrl+V", r.ordem === "imagem,baixou" && t.no("#ac-passos").hidden === false && t.no("#ac-passos-cola").hidden === true, r.ordem);

  // Celular
  t = await tela({ celular: true }); r = await t.clica();
  const s = r.log.find(l => l[0] === "share");
  confere("celular: usa o compartilhar do aparelho com imagem e texto", r.naHora === "texto,share" && s[1].files[0].type === "image/png" && s[1].text === t.no("#ac-linkedin").value, r.naHora);
  confere("celular: o nome não vai no nome do arquivo", !/marina/i.test(s[1].files[0].name));
  confere("celular: a dica não fala em Ctrl+V", !/Ctrl/.test(t.no("#ac-post-dica").textContent));
  t = await tela({ celular: true, share: "AbortError" }); r = await t.clica(); confere("celular: desistir não mostra erro", r.msg === "", r.msg);
  t = await tela({ celular: true, share: "NotAllowedError" }); r = await t.clica(); confere("celular: erro explica o que fazer", /Baixe o certificado/.test(r.msg));
  t = await tela({ celular: true, canShare: false }); r = await t.clica(); confere("celular sem compartilhar: segue o caminho do computador", r.naHora === "imagem" && t.no("#ac-passos").hidden === false && t.no("#ac-passos-cola").hidden === true, r.naHora);

  // Cores do certificado
  t = await tela(); const C = t.C, CLAROS = ["#ffffff", "#f6fbfe", "#ecf8ff"];
  confere("seis temas, azul oceano primeiro, nomes e ids diferentes", C.TEMAS.length === 6 && C.TEMAS[0].id === "oceano" && new Set(C.TEMAS.map(x => x.id)).size === 6 && new Set(C.TEMAS.map(x => x.nome)).size === 6 && C._tema("nada").id === "oceano");
  confere("dourado reservado: existe no código e não está entre os públicos", C._tema("dourado").reservado === true && C._publicos().length === 5 && !C._publicos().some(x => x.id === "dourado"));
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
  r = await t.clica(); confere("LinkedIn copia e baixa a imagem na cor escolhida", r.log[0][2] === nova && r.log[2][1] === "blob:" + t.blobs.length && /-coral\.png$/.test(r.log[2][4]));
  t.cor("sol"); const some = t.no("#ac-passos").hidden; await espera(80);
  confere("trocar a cor depois de compartilhar: a caixa some e a tela explica", some && t.no("#ac-passos").hidden && /trocou a cor/.test(t.no("#ac-cert-msg").textContent));
  r = await t.clica(); confere("compartilhar de novo leva a cor nova", r.log[0][2] === t.blobs[t.blobs.length - 1] && /-sol\.png$/.test(r.log[2][4]));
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
  confere("tela: esconde ao digitar, mostra só com dados, e o Top da semana continua", dig.includes("segundaVia(null)") && dig.includes('$("ac-top").hidden = true') && fA.includes("segundaVia(r.dados)") && /id="ac-via"[^>]*hidden/.test(fA) && fA.includes('$("ac-top").hidden = !(r.dados && url && T._naSemana(v("data")))'));
  confere("Top da semana: nada do dono na tela pública", !/Sou o Kaio|top-copiar|ac-top-linha|edit\/main/.test(fA) && /id="ac-top" hidden/.test(fA));
  ca.ISCA.academia.certificado = C; const pv = AC._html.cert(), vh = AC._html.via();
  confere("cores: cinco botões de rádio com nome visível, nos dois lugares", [pv, vh].every(h => (h.match(/type="radio" name="ac-cor"/g) || []).length === 5 && !/dourado/i.test(h) && C._publicos().every(x => h.includes(`<span>${x.nome}</span>`)) && /<legend>Cor do certificado<\/legend>/.test(h) && (h.match(/name="ac-cor"[^>]*checked/g) || []).length === 1));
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
  for (const x of ["http://www.linkedin.com/in/abc", "https://linkedin.com.golpe.example/in/abc", "https://www.linkedin.com/company/abc", "javascript:alert(1)", "https://www.linkedin.com/in/abc?x=1", "https://www.linkedin.com/in/../x", null]) confere("endereço recusado: " + x, T._linkedin(x) === "");
  const o = T._ordenar([{ nome: "Caso C", percentual: 80 }, { nome: "Caso B", acertos: 9, total: 10 }, { nome: "Caso A", percentual: 90 }, { nome: "", percentual: 99 }, { nome: "Caso D", percentual: 101 }, { nome: "Caso E", acertos: 1, total: 0 }]).linhas;
  confere("ordem, empate justo e linhas inválidas fora", o.map(x => x.lugar + x.nome).join() === "1Caso A,1Caso B,3Caso C", JSON.stringify(o));
  const doze = T._ordenar(Array.from({ length: 12 }, (_, i) => ({ nome: "Caso " + i, percentual: 70 })));
  confere("no máximo 10, avisando o empate que ficou de fora", doze.linhas.length === 10 && doze.empate === true);

  const lug = l => T._ordenar(l).linhas.map(x => x.lugar + x.nome).join();
  const P = (nome, hora, dica, data = DIA) => ({ nome, percentual: 90, data, hora, dica });
  confere("empate: sem dica vem antes; depois, quem terminou primeiro", lug([P("A", "08:00", true), P("B", "10:00", false), P("C", "09:00", false), P("D", "23:00", false, "2026-12-22")]) === "1D,2C,3B,4A");
  confere("empate com a dica de alguém desconhecida: todos juntos", lug([P("A", "08:00", true), P("B", "10:00", false), P("C", "09:00")]) === "1A,1B,1C");
  confere("empate com hora faltando ou inválida: a dica separa, a hora não", lug([P("A", "08:00", true), P("B", "99:00", false), P("C", "09:00", false)]) === "1B,1C,3A");
  confere("tudo igual: mesma posição", lug([P("B", "10:00", false), P("A", "10:00", false)]) === "1A,1B");
  confere("a tela explica o desempate só quando ele existe", /vem antes quem não usou dica/.test(monta({ linkedin: "", pessoas: [P("A", "08:00", true), P("B", "10:00", false)] }).textContent) && !/vem antes/.test(monta({ linkedin: "", pessoas: [P("A"), P("B")] }).textContent));

  // Foto do Top: só arquivo do próprio site; sem foto, iniciais
  for (const x of ["https://exemplo.example/a.webp", "assets/top/../x.webp", "assets/top/a.svg", "assets/top/Ana.webp", "javascript:alert(1)", "//x.example/a.webp", 5]) confere("foto recusada: " + x, T._foto(x) === "");
  a = monta({ linkedin: "", pessoas: [{ nome: "Ana Maria de Teste", percentual: 90, data: DIA, foto: "assets/top/ana-teste.webp" }, { nome: "Zé", percentual: 80, data: DIA, foto: "https://exemplo.example/a.webp" }] });
  confere("foto do próprio site aparece; de fora, ficam as iniciais", a.todos("img").length === 1 && a.todos("img")[0].src === "assets/top/ana-teste.webp" && a.textContent.includes("AT") && a.textContent.includes("Z"));

  // Ferramenta do dono (só nomes inventados)
  const F = require("../tools/top-semana.js"), cAC = (nome, data, hora, nota, dicaLumi = false) => ({ nome, data, hora, nota, dicaLumi, codigo: AC._codigo(nome, AC._dataBR(new Date(data + "T" + hora + ":00")), nota, dicaLumi) });
  const bom = cAC("Caso Bom", DIA, "10:00", "91,7"), agora = new Date(2026, 11, 26, 12), apura = l => F.apurar(l, { semana: hoje, agora }), motivo = o => (apura([o]).recusados[0] || {}).motivo || "aceito";
  confere("ferramenta: aceita o certificado certo", apura([bom]).pessoas.length === 1 && apura([Object.assign({}, bom, { nota: 91.7, codigo: bom.codigo.toLowerCase() })]).pessoas.length === 1);
  for (const [nome, o, re] of [["nome trocado", { ...bom, nome: "Caso Mau" }, /não bate/], ["nota trocada", { ...bom, nota: "95" }, /não bate/], ["hora trocada", { ...bom, hora: "10:01" }, /não bate/], ["dica escondida", { ...cAC("Caso Dica", DIA, "10:00", "80", true), dicaLumi: false }, /dicaLumi: true/], ["dica como texto", { ...bom, dicaLumi: "não" }, /true ou false/], ["nota 69,9", cAC("Caso Baixo", DIA, "10:00", "69,9"), /abaixo de 70/], ["outra semana", cAC("Caso Velho", "2026-12-20", "10:00", "90"), /outra semana/], ["futuro", cAC("Caso Futuro", "2026-12-27", "10:00", "90"), /futuro/], ["data que não existe", { ...cAC("Caso Data", "2026-12-23", "10:00", "90"), data: "2026-11-53" }, /não existe|não bate/], ["código curto", { ...bom, codigo: "ABC" }, /8 letras/], ["vazio", null, /não é um certificado/]]) confere("ferramenta recusa: " + nome, re.test(motivo(o)), motivo(o));
  const ap = apura([cAC("Caso Bom", DIA, "09:00", "80"), bom, bom, cAC("CASO BÓM", DIA, "08:00", "75"), cAC("Caso Z", DIA, "09:00", "91,7")]);
  confere("ferramenta: repetidos saem, fica o melhor, e a ordem é a da tela", ap.pessoas.map(p => p.nome).join() === "Caso Z,Caso Bom" && ap.recusados.length === 3 && ap.recusados.every(x => /repetido/.test(x.motivo)) && ap.ordem.linhas.map(x => x.lugar + x.nome).join() === "1Caso Z,2Caso Bom");
  const asp = apura([cAC('Ana "Nina" Reis', DIA, "09:00", "91,7", true)]).pessoas[0], lida = vm.runInNewContext("[" + F.linha(asp) + "]")[0];
  confere("ferramenta: a linha é código válido e aceita pela tela", lida.nome === 'Ana "Nina" Reis' && lida.percentual === 91.7 && lida.data === DIA && lida.hora === "09:00" && lida.dica === true && T._ordenar([lida]).linhas.length === 1);
  const pag = F.paginaDourada({ ...asp, nome: "</script><b>Caso" }, "21 a 27 de dezembro de 2026");
  confere("página dourada: usa o tema dourado e o nome não vira HTML", pag.includes('"dourado"') && pag.includes("21 a 27 de dezembro de 2026") && !pag.includes("</script><b>"));
  const lp = [{ nome: "Ana <b>Reis", nota: 91.7, lugar: 1, foto: "" }, { nome: "Zé Lima", nota: 80, lugar: 2, foto: "" }], pp = F.paginaPost(lp, "21 a 27 de dezembro de 2026"), tp = F.textosDoPost(lp);
  confere("post do Top: nome não vira HTML, textos com nota e link", !pp.includes("Ana <b>Reis") && /com 91,7%/.test(tp.autor) && /@Zé Lima/.test(tp.autor) && /1º lugar/.test(tp.ganhou) && tp.ganhou.includes("https://kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING/"));
  confere("post do Top: empate no 1º lugar", /@A e @B, que dividiram o 1º lugar/.test(F.textosDoPost([{ nome: "A", nota: 90, lugar: 1 }, { nome: "B", nota: 90, lugar: 1 }]).autor));
  t = await tela({ d: Object.assign({}, v2, { topSemana: "21 a 27 de dezembro de 2026" }) });
  confere("certificado do Top 1 escreve o título no lugar da 2ª via", (l => l.includes("Top 1 da semana") && l.some(x => x.includes("21 a 27 de dezembro de 2026")) && l.includes("Parabéns pelo seu esforço!") && !l.includes("2ª via"))(t.blobs[0].textos.map(x => x[0])));

  // Página: arquivos, traduções e prévia do link
  const html = ler("index.html"), sw = ler("sw.js"), i18n = ler("js/i18n.js");
  confere("top-semana.js na página e no sw.js", html.includes('src="js/top-semana.js?v=') && html.includes('id="top-semana"') && sw.includes('"js/top-semana.js"'));
  const og = (/og:image" content="([^"]+)"/.exec(html) || [])[1] || "", arq = og.replace(t.C.SITE, "");
  confere("og:title e og:image (arquivo existe e é pequeno)", /og:title/.test(html) && og.startsWith(t.C.SITE) && fs.existsSync(path.join(root, arq)) && fs.statSync(path.join(root, arq)).size < 300000, og);
  const dic = {}; vm.runInNewContext(i18n.slice(i18n.indexOf("const D = ["), i18n.indexOf("const IDX")).replace("const D", "D"), dic);
  const tem = new Set(dic.D.filter(l => l[1] && l[2]).map(l => l[0]));
  const cert = ler("js/academia-certificado.js"), top = ler("js/top-semana.js"), bloco = ler("js/academia.js").match(/H\.previa = \(\) => `([\s\S]*?)`;\r?\n  H\.resultado/)[1];
  const textos = [...[...cert.matchAll(/\baviso\(el, ([^\n]*)/g)].flatMap(m => [...m[1].matchAll(/"([^"]{9,})"/g)]).filter(m => m[1][0] !== "#"), ...cert.matchAll(/\btr\("([^"]+)"\)/g), ...cert.matchAll(/^ {4}"([^"]+\.)",?\r?$/gm), ...cert.matchAll(/(?:textContent = |tirou \? )"([^"]{9,})"/g), ...top.matchAll(/el\([^"]*"[^"]+", "[^"]*", "([^"]+)"\)/g), ...top.matchAll(/"span", "", "([^"]+)"/g), ...bloco.matchAll(/>([^<>$`{}]*[a-zà-ú]{3}[^<>$`{}]*)</g), ...C._publicos().map(x => [0, x.nome]), ...[...fA.matchAll(/id="ac-top" hidden><span>([^<]+)<\/span> <a [^>]+>([^<]+)</g)].flatMap(m => [[0, m[1]], [0, m[2]]]), ...bloco.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g)].map(m => m[1].trim());
  const sem = textos.filter(x => !tem.has(x));
  confere(`textos novos com inglês e espanhol (${textos.length})`, textos.length > 25 && !sem.length, sem.join(" | "));

  console.log(falhas ? `\n${falhas} falha(s).` : "\nCertificado e top: tudo certo.");
  process.exit(falhas ? 1 : 0);
})();
