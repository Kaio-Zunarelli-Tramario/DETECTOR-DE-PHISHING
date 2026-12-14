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
