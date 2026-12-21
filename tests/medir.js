/* Mede o motor num conjunto qualquer (array de {y,sender,subject,body}).
   Uso: node tests/medir.js tests/casos-brasil-2026.js [--erros] [--json saida.json] */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const ctx = { console, URL, atob }; ctx.window = ctx; vm.createContext(ctx);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js", "cabecalho.js"].forEach(f => { const p = path.join(root, "js", f); if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f }); });
const E = ctx.ISCA.engine;
const arq = process.argv[2], casos = require(path.resolve(arq)), erros = process.argv.includes("--erros");
const ji = process.argv.indexOf("--json");
let fn50 = 0, fp25 = 0, fp50 = 0; const pcts = [];
casos.forEach((c, i) => { const p = E.analyze(Object.assign({ useML: true }, c)).percent; pcts.push(p);
  if (c.y && p < 50) { fn50++; if (erros) console.log(`  perdido ${p}% | ${c.sender} | ${c.body.slice(0, 80)}`); }
  if (!c.y && p >= 25) { fp25++; if (erros) console.log(`  falso ${p}% | ${c.sender} | ${c.body.slice(0, 80)}`); }
  if (!c.y && p >= 50) fp50++; });
const g = casos.filter(c => c.y).length, l = casos.length - g;
console.log(`${path.basename(arq)}: golpes pegos (≥50%) ${g - fn50}/${g} · legítimos em Baixo (<25%) ${l - fp25}/${l} · legítimos ≥50% ${fp50}/${l}`);
if (ji > 0) fs.writeFileSync(process.argv[ji + 1], JSON.stringify(pcts));
