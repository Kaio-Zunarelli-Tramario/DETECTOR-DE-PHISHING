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
  (e.semSinais || []).forEach(s => { if (ids.includes(s)) erros.push(`sinal indevido ${s}`); });
  if (erros.length) { falhas.push(c.id); console.log(`✗ ${c.id} ${r.percent}% [${ids.join(",")}] — ${erros.join("; ")}`); }
  else console.log(`✓ ${c.id} ${r.percent}%`);
});

/* Testes nomeados extras: { nome, fn(analisar, E) } — fn lança Error se falhar. */
const NOMEADOS = [];
NOMEADOS.forEach(t => {
  try { t.fn(analisar, E); console.log("✓ " + t.nome); }
  catch (err) { falhas.push(t.nome); console.log(`✗ ${t.nome} — ${err.message}`); }
});

if (falhas.length) { console.log(`\n${falhas.length} falha(s): ${falhas.join(", ")}`); process.exit(1); }
console.log("\nGuia: tudo certo.");
