/* Academia, quiz, laudo em PDF, resumo, leitura em voz alta e certificado em inglês e espanhol.
   Uso: node tests/seg-idioma-academia.js  (saída 1 se algo falhar; sem rede e sem navegador) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const raiz = process.env.ALVO || path.join(__dirname, ".."), ler = f => fs.readFileSync(path.join(raiz, f), "utf8"), roda = (c, f) => vm.runInContext(ler(f), c, { filename: f });
let falhas = 0; const ok = (nome, c, x) => { if (c) console.log("ok    " + nome); else { falhas++; console.log("FALHA " + nome + (x === undefined ? "" : " -> " + [].concat(x).slice(0, 8).join(" | ").slice(0, 900))); } };
const J = x => JSON.stringify(x), vai = x => JSON.parse(J(x));

const baixados = [];
const body = { nodeType: 1, querySelectorAll: () => [], getAttribute: () => null, closest: () => null, matches: () => false };
const c = { console, URL, URLSearchParams, setTimeout, clearTimeout, TextEncoder, TextDecoder, NodeFilter: { SHOW_TEXT: 4 }, navigator: { language: "pt-BR" }, btoa: s => Buffer.from(s, "latin1").toString("base64"), atob: s => Buffer.from(s, "base64").toString("latin1") };
c.document = { readyState: "complete", documentElement: {}, body, currentScript: { src: "https://site.example/js/i18n.js?v=9" }, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {},
  createTreeWalker: () => ({ nextNode: () => null }), createElement: () => ({ style: {}, getContext: () => null }), head: { appendChild: s => { baixados.push(s.src); if (c.semRede) return s.onerror(); roda(c, new URL(s.src).pathname.slice(1)); s.onload(); } } };
c.window = c; vm.createContext(c);
["knowledge", "datasets", "corpus-br", "engine", "lumi-imagem", "cabecalho", "i18n", "vovo", "academia", "academia-email", "academia-celular", "academia-redes", "academia-extra", "academia-certificado", "quiz-casos", "quiz"].forEach(f => roda(c, "js/" + f + ".js"));
const K = c.ISCA, L = K.i18n, A = K.academia, H = A._html, Q = K.quiz, E = K.engine, C = A.certificado, mods = A.modulos();
const idioma = async l => { L.definir(l); await L.pronto(); await 0; };

const limpa = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const nos = h => { const o = []; h.replace(/<[^>]*>|[^<]+/g, p => { if (p[0] !== "<") { const t = limpa(p); if (t) o.push(t); } else p.replace(/ (?:aria-label|title|alt|placeholder)="([^"]+)"/g, (m, a) => { o.push(limpa(a)); }); }); return o; };
/* Cada variante de atividade, com cada resposta possível, aberta e corrigida */
function telas() {
  const o = [];
  for (const m of mods) m.posicoes.forEach((vs, pi) => vs.forEach(v => {
    const so = A._sortear(mods.map(x => Object.assign({}, x, { posicoes: x.posicoes.map((p, j) => x === m && j === pi ? [v] : [p[0]]) })), null, A._rng(7)), i = so.itens.findIndex(x => x.at.id === v.id), at = so.itens[i].at, tela = A._naLingua(so), fim = A._naLingua(so, true);
    (at.tipo === "grifar" ? [at.trechos.map(t => t.id)] : at.tipo === "ordenar" ? [at.inicial] : at.opcoes.map(x => x.id)).forEach(r => {
      const st = { resp: r, nota: 0, aviso: "", dica: "aceita" };
      o.push({ id: v.id, h: H.atividade(tela, i, Object.assign({ revelado: false }, st)) + H.atividade(tela, i, Object.assign({}, st, { revelado: true, nota: A._pontuar(at, r) })) + H.erros(fim, so.itens.map((x, j) => (j === i ? 0 : 1)), so.itens.map(() => r), A._esc) });
    });
  }));
  Q.CASOS.forEach(q => { const k = L.completo() ? L.copia(q) : q; [null, true, false].forEach(r => o.push({ id: q.id, h: Q._html({ fase: "jogo", rodada: [k], i: 0, pontos: 0, resp: r }) })); });
  return o;
}
// Nomes inventados e palavras que são iguais nas três línguas
const NOMES = /Aurora|Vitrine|Clara|Voe |Correio Veloz|Mar Azul|Mercado Praça|Marina|Papelaria|Caf[eé]|Bia Moreira|Investe Fácil|Super Utilities|Papel Digital|Casa & Mar|Cantina|Laboratório Vida|Sorriso|Luz do Vale|Escola|Colégio|Clube do Livro|Dois Irmãos|João Lima|Lar Esperança|CineMais|Telegram|WhatsApp|^Papo$|^SMS$|^TRABALHO$|^@|\.example|^\S+\.(pdf|html)$|\S+\.pdf\.html/;
const PT_CERTO = { en: /[ãõ]|\b(você|não|uma|para que|procure|golpe|seu|sua|mensagem|resposta|trechos?|marcou|dica|nota)\b/i, es: /[ãõ]|ç|\b(você|não|uma|procure|golpe|sua|seu|mensagem|resposta|trechos?|marcou|dica|em|dos sinais|foi)\b/i };
const NOME_PROPRIO = /Mercado Praça|São Paulo|João|Irmãos|Seu Antônio|Intermediações|suaempresa/g;

const CASOS = [
  { sender: "Itaú <alerta@itau-seguranca-conta.example>", subject: "Sua conta será bloqueada hoje", body: "Prezado cliente, clique em http://itau.com.br.atualiza-dados.example/login e confirme sua senha em 24 horas. Risco", headers: "Received: from a.example (a.example [203.0.113.5]) by mx.b.example; Mon, 1 Dec 2026 10:00:00 -0300\nAuthentication-Results: mx.b.example; spf=fail smtp.mailfrom=itau-seguranca-conta.example; dkim=none; dmarc=fail\nReturn-Path: <x@outro.example>\nReply-To: y@mais.example\nFrom: Itaú <alerta@itau-seguranca-conta.example>\nMessage-ID: <1@zzz.example>\n" },
  { sender: "Agenda <a@correio.example>", subject: "Certificamos que", body: "Preciso que você faça uma transferência urgente para um fornecedor ainda hoje. Mantenha sigilo." },
  { sender: "", subject: "", body: "Oi mãe, troquei de número, salva esse", source: "print (OCR)" },
  { sender: "Mariana <mariana@empresa.example>", subject: "Pauta de amanhã", body: "Olá pessoal, segue o relatório mensal para revisão antes da reunião de amanhã às 10h." }
];
const analises = () => CASOS.map((x, i) => { const r = E.analyze(Object.assign({ source: "texto", useML: true }, x)); if (i === 0) r.simulation = { cabecalho: "X-Teste" }; if (i === 1) r.meta.linkEscondido = true; if (i === 2) r.meta.linkTalvez = true; return r; });

/* PDF: jsPDF de verdade; anota cada texto escrito, com a largura e a margem */
roda(c, "vendor/jspdf.umd.min.js"); roda(c, "js/pdf.js");
const Real = c.jspdf.jsPDF; let escrito = [], arquivo = "", fora = [];
c.jspdf = { jsPDF: function (o) {
  const d = new Real(o), t = d.text.bind(d), W = d.internal.pageSize.getWidth();
  d.text = (s, x, y, op) => { const w = d.getTextWidth(String(s)), al = (op && op.align) || "left", ini = al === "right" ? x - w : al === "center" ? x - w / 2 : x; escrito.push(String(s)); if (ini < 0 || ini + w > W + 0.5) fora.push(s); return t(s, x, y, op); };
  d.save = n => { arquivo = n; }; return d;
} };
const laudo = r => { escrito = []; K.pdf.generate(r, { date: new Date(2026, 11, 27, 14, 5) }); return escrito; };

/* Resumo e indicadores: o trecho do js/app.js com um clique de mentira */
const app = ler("js/app.js"), H2 = {}; c.$ = id => ({ addEventListener: (e, f) => { H2[id] = f; } }); c.state = {}; c.toast = () => {}; c.navigator.clipboard = { writeText: async t => { c.copiado = t; } };
vm.runInContext("(function(){const K=ISCA;" + app.match(/const VERSAO = "[^"]*";/)[0] + app.slice(app.indexOf("  const NAO_LI = "), app.indexOf("\n", app.indexOf("  const SEVC = "))) + "\n" + app.slice(app.indexOf("  const T = t =>"), app.indexOf('  $("btn-ioc")')) + "})()", c);
const resumo = async r => { c.state.last = r; await H2["btn-copy"](); return c.copiado + "\n" + K.indicadores(r); };

(async () => {
  ok("em português nenhum arquivo de idioma é baixado", baixados.length === 0 && !L.completo());
  const ptTelas = telas(), ptNos = ptTelas.map(x => nos(x.h)), rs = analises(), ptPdf = rs.map(r => laudo(r).join("\n")), ptRes = []; for (const r of rs) ptRes.push(await resumo(r));
  const DADOS = { nome: "Ana Júlia", percent: 95.8, concluidoEm: new Date(2026, 11, 27, 14, 5), codigo: A._codigo("Ana Júlia", A._dataBR(new Date(2026, 11, 27, 14, 5)), A._fmt(95.8), false), modulos: mods.map(m => ({ nome: m.nome, percent: 90 })) };
  const ptAlt = C._textoAlt(DADOS), gab = J(mods);

  // Mesmas regras de tests/guia.js para os arquivos da Academia: nada salvo, nenhum telefone ou endereço que não esteja no original
  for (const f of ["idiomas-academia", "idiomas-laudo"]) { const t = ler("js/" + f + ".js"); ok(f + ": não guarda nem envia dados", !/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest|\beval\(/.test(t)); }
  const linhas = [], cont = L.conteudo; L.conteudo = x => linhas.push(...x); const som = L.somar; L.somar = () => {}; roda(c, "js/idiomas-academia.js"); L.conteudo = cont; L.somar = som;
  const provas = t => (t.match(/\+?[\d()][\d() .-]{6,}\d|[\w.+-]*@\w[\w.-]*|(?:[\w-]+\.)+example\S*|\{\{\w+\}\}/g) || []).map(x => x.replace(/[.,;:!?”"')\]]+$/, "").trim()).sort().join(), tortas = linhas.filter(l => l.length !== 3 || l.some(x => !x) || provas(l[0]) !== provas(l[1]) || provas(l[0]) !== provas(l[2]));
  ok("telefones, endereços e marcas iguais nas três línguas (" + linhas.length + " linhas)", !tortas.length, tortas.map(l => l[0]));
  c.semRede = true; await idioma("en"); ok("sem rede: fica em português, sem erro", !L.completo() && J(telas()) === J(ptTelas));
  c.semRede = false; baixados.length = 0;
  for (const l of ["en", "es"]) {
    await idioma(l);
    const tt = telas(), iguais = new Set(), restos = new Set(); let forma = 0;
    tt.forEach((x, i) => { const n = nos(x.h); if (n.length !== ptNos[i].length) forma++; n.forEach((t, j) => {
      const v = L.frase(t), solto = v.replace(NOME_PROPRIO, "").replace(/\S*\.example\S*|\S*@\S*/g, "");
      if (t === ptNos[i][j] && v === t && /[A-Za-zÀ-ú]{3}/.test(t) && !NOMES.test(t) && l === "en") iguais.add(x.id + ": " + t);
      if (PT_CERTO[l].test(solto) && !(l === "es" && /^Nota|^nota|\bnota\b/.test(solto)) && !NOMES.test(t)) restos.add(x.id + ": " + v);
    }); });
    ok(l + ": " + tt.length + " telas com a mesma forma do português", forma === 0, forma);
    ok(l + ": nada ficou igual ao português", !iguais.size, [...iguais]); ok(l + ": nenhuma palavra portuguesa solta", !restos.size, [...restos]);

    ok(l + ": barra de destino", ["Destino real", "Detalhe", "Detalhes", "Identificador de chamada", "Detalhes da rede", "O que significa o pedido"].every(r => { const t = L.frase(r + " de “Ver pedido”:"); return t.includes("“Ver pedido”") && (l === "es" ? /^(Destino|Detalle|Identificador|Qué)/ : /^(Real|Details|Caller|Network|What)/).test(t); }));
    const ruins = []; for (const m of mods) m.posicoes.flat().forEach(v => { const t = L.copia(v), ids = x => J((x.opcoes || x.trechos || x.passos || []).map(o => [o.id, o.certa, o.parcial, o.suspeito])); if (t.id !== v.id || t.tipo !== v.tipo || ids(t) !== ids(v)) ruins.push(v.id); });
    Q.CASOS.forEach(q => { const t = L.copia(q); if (t.id !== q.id || t.golpe !== q.golpe) ruins.push(q.id); });
    ok(l + ": respostas certas e ids iguais", !ruins.length, ruins); ok(l + ": os casos originais não mudam", J(mods) === gab);

    // Trilha começada neste idioma: guarda, recarrega e continua igual
    const s = A._sortear(mods, null, A._rng(3)), certa = at => at.tipo === "grifar" ? at.trechos.filter(x => x.suspeito).map(x => x.id) : at.tipo === "ordenar" ? at.passos.map(p => p.id) : at.opcoes.find(o => o.certa).id;
    A._naLingua(s); const g = vai({ v: 1, em: Date.now(), fim: 0, i: 2, rev: true, resp: null, resps: s.itens.slice(0, 3).map(x => certa(x.at)), notas: [1, 1, 1], ajudas: [], itens: A._resumir(s) }), volta = A._retratoOk(g, mods);
    ok(l + ": a trilha continua depois de recarregar", volta && volta.i === 2 && volta.notas.every(x => x === 1) && J(A._remontar(mods, g.itens).itens) === J(s.itens));

    // Laudo
    fora = []; const pdf = rs.map(laudo), txt = pdf.map(p => p.join("\n")), glifo = [...new Set(txt.join("").replace(/[\x20-\xff\n]/g, ""))];
    ok(l + ": laudo sem letra que a fonte não tem", !glifo.length, glifo); ok(l + ": laudo cabe na página", !fora.length, fora);
    const junto = txt.map(t => t.replace(/\s+/g, " "));
    ok(l + ": assunto, remetente e corpo do laudo como vieram", /Sua conta será bloqueada hoje/.test(junto[0]) && /confirme sua senha/.test(junto[0]) && junto[1].includes("Certificamos que") && junto[1].includes("Agenda <a@correio") && /Mantenha sigilo/.test(junto[1]));
    const titulos = l === "en" ? ["Phishing Report", "ANALYSIS REPORT", "SCAM CHANCE", "Action plan", "Known scams", "phishing-report"] : ["Informe de phishing", "INFORME DE ANÁLISIS", "PROBABILIDAD DE ESTAFA", "Plan de acción", "Estafas conocidas", "informe-phishing"];
    ok(l + ": laudo com os títulos no idioma", titulos.every(t => (junto[0] + " " + arquivo).toLowerCase().includes(t.toLowerCase())), titulos.filter(t => !(junto[0] + " " + arquivo).toLowerCase().includes(t.toLowerCase())));
    const f0 = L.frase, sem = new Set(), COMUM = /^(SPF|DKIM|DMARC|Reply-To|Return-Path|Message-ID|LINKS|Gmail|Google Safe Browsing|Microsoft Edge|APWG.*|Smishing \(SMS\)|Callback.*|BEC.*)$/, golpes = new Set(rs.flatMap(r => r.campaigns.map(k => k.campaign)));
    L.frase = t => { const v = f0(t); if (l === "en" && v === t && /[A-Za-zÀ-ú]{3}/.test(t) && !COMUM.test(t) && !golpes.has(t)) sem.add(t); return v; };
    rs.forEach(laudo); const res = []; for (const r of rs) { res.push(await resumo(r)); K.vovo.frases(r).frases.forEach(L.frase); } L.frase = f0;
    ok(l + ": laudo, resumo e leitura em voz alta sem frase esquecida", !sem.size, [...sem]);
    ok(l + ": resumo no idioma, com o assunto como veio", res.every(t => (l === "en" ? /ISCA — Phishing analysis:[\s\S]*What to do:/ : /ISCA — Análisis de phishing:[\s\S]*Qué hacer:/).test(t)) && res[0].includes("Sua conta será bloqueada hoje"));

    // Certificado
    const alt = C._textoAlt(DADOS); ok(l + ": certificado no idioma, mesmo nome e mesmo código", (l === "en" ? /This certifies that Ana Júlia completed .*learning path.*95\.8%.*December 27, 2026 at 14:05/ : /Certificamos que Ana Júlia completó .*95,8%.*27 de diciembre de 2026, a las 14:05/).test(alt) && alt.includes(C._codigoFmt(DADOS.codigo)), alt);
    ok(l + ": o código confere", A._conferir({ nome: "Ana Júlia", data: "2026-12-27", hora: "14:05", nota: "95,8", codigo: C._codigoFmt(DADOS.codigo), ajudaIA: false }).ok === true);
    ok(l + ": certificado do Top da semana fica em português", C._quando(Object.assign({ topSemana: "x" }, DADOS), DADOS.concluidoEm) === A._dataBR(DADOS.concluidoEm));
  }
  ok("dois arquivos, do próprio site e com a versão, baixados uma vez só (os da Lumi têm teste próprio)", J(baixados.filter(u => !/\/lumi-/.test(u))) === J(["https://site.example/js/idiomas-academia.js?v=9", "https://site.example/js/idiomas-laudo.js?v=9"]), baixados);
  L.definir("pt"); ok("voltar ao português devolve tudo igual", J(telas()) === J(ptTelas) && J(analises().map(r => laudo(r).join("\n"))) === J(ptPdf) && C._textoAlt(DADOS) === ptAlt);
  console.log(falhas ? "\n" + falhas + " falha(s)." : "\nTudo certo."); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
