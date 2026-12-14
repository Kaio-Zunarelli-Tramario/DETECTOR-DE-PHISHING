/* Roda tests/casos-guia.js: confere faixa de % e ids de sinais de cada caso.
   Uso: node tests/guia.js
   Para estender: adicione casos em casos-guia.js, ou testes nomeados em NOMEADOS. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const ctx = { console, URL };
ctx.window = ctx;
vm.createContext(ctx);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js"].forEach(f => {
  const p = path.join(root, "js", f);
  if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f });
});
const E = ctx.ISCA.engine;
const analisar = c => E.analyze(Object.assign({ useML: true }, c));
const falhas = [];

require("./casos-guia.js").forEach(c => {
  const r = analisar(c), ids = r.signals.map(s => s.id), e = c.espera || {}, erros = [];
  if (e.min != null && r.percent < e.min) erros.push(`esperava ≥${e.min}%`);
  if (e.max != null && r.percent > e.max) erros.push(`esperava ≤${e.max}%`);
  (e.sinais || []).forEach(s => { if (!ids.includes(s)) erros.push(`faltou sinal ${s}`); });
  Object.entries(e.pts || {}).forEach(([id, v]) => { const s = r.signals.find(x => x.id === id); if (!s || s.pts !== v) erros.push(`sinal ${id} esperava ${v} pts, veio ${s ? s.pts : "ausente"}`); });
  (e.semSinais || []).forEach(s => { if (ids.includes(s)) erros.push(`sinal indevido ${s}`); });
  if (erros.length) { falhas.push(c.id); console.log(`✗ ${c.id} ${r.percent}% [${ids.join(",")}] — ${erros.join("; ")}`); }
  else console.log(`✓ ${c.id} ${r.percent}%`);
});

/* Testes nomeados extras: { nome, fn(analisar, E) } — fn lança Error se falhar. */
const NOMEADOS = [
  { nome: "simulacao-so-por-cabecalho", fn: (analisar) => {
    const base = { sender: "Suporte TI <suporte@portal-colaborador.example>", subject: "Sua senha expira hoje", body: "Prezado colaborador, sua senha expira hoje. Clique aqui para manter a mesma senha: https://portal-colaborador.example/renovar e informe seu login e senha para evitar o bloqueio da conta." };
    const hdr = h => "From: Suporte TI <suporte@portal-colaborador.example>\nTo: ana.lima@minhaempresa.example\n" + h + "\nSubject: Sua senha expira hoje\n";
    const sem = analisar(Object.assign({}, base, { headers: hdr("X-Mailer: Exemplo") }));
    if (sem.simulation !== null) throw new Error("sem cabeçalho de simulação deveria ser null");
    ["X-Simulacao-Phishing: campanha", "X-PHISHTEST: 1", "X-Phish-Sim: ok", "X-KnowBe4-Id: 123", "X-Gophish-Contact: a"].forEach(h => {
      const r = analisar(Object.assign({}, base, { headers: hdr(h) }));
      if (!r.simulation || !r.simulation.cabecalho) throw new Error("faltou simulation para " + h);
      if (r.percent !== sem.percent) throw new Error(`% mudou com ${h}: ${sem.percent} -> ${r.percent}`);
      if (!/teste de conscientização/.test(r.headline)) throw new Error("headline sem aviso de teste para " + h);
    });
    const brando = analisar({ sender: "Suporte TI <suporte@minhaempresa.example>", subject: "Treinamento", body: "Olá, tudo bem? Segue o calendário do treinamento da semana.", headers: hdr("X-Simulacao-Phishing: campanha") });
    if (!brando.simulation) throw new Error("faltou simulation no caso brando");
    if (brando.percent < 50 && /de verdade/.test(brando.headline)) throw new Error("headline não pode dizer 'phishing de verdade' abaixo de 50%: " + brando.headline);
    const corpo = analisar(Object.assign({}, base, { body: base.body + " Esta é uma simulação de phishing de conscientização. X-Simulacao-Phishing: campanha", headers: hdr("X-Mailer: Exemplo") }));
    if (corpo.simulation !== null) throw new Error("texto no corpo não pode ativar simulação");
    const corpoSemHdr = analisar(Object.assign({}, base, { body: base.body + " X-Simulacao-Phishing: campanha" }));
    if (corpoSemHdr.simulation !== null) throw new Error("corpo sem cabeçalhos não pode ativar simulação");
  } },
  { nome: "cabecalho-parcial-sem-erro", fn: (analisar) => {
    const r = analisar({ sender: "Ana <ana@empresa.example>", subject: "Oi", body: "Olá, tudo bem?", headers: "Received: from a.example (a.example [198.51.100.1])\n  by mx.empresa.example with ESMTP;\n  Mon, 14 Dec 2026 09:00:00 -0300\nReceived: from b.example (b.example [198.51.100.2])\n  by a.example\n  with SMTP; Mon, 14 Dec 2026 08:59:00 -0300\n" });
    if (r.headers.alinhado !== null) throw new Error("alinhado deveria ser null, veio " + r.headers.alinhado);
    if (!Array.isArray(r.headers.received) || r.headers.received.length !== 2) throw new Error("received deveria ter 2, veio " + (r.headers.received && r.headers.received.length));
  } }
];
NOMEADOS.forEach(t => {
  try { t.fn(analisar, E); console.log("✓ " + t.nome); }
  catch (err) { falhas.push(t.nome); console.log(`✗ ${t.nome} — ${err.message}`); }
});

if (falhas.length) { console.log(`\n${falhas.length} falha(s): ${falhas.join(", ")}`); process.exit(1); }
console.log("\nGuia: tudo certo.");
