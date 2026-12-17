/* Mede o motor e o detector de links no conjunto novo (tests/casos-novos.js).
   Uso: node tests/novos.js [--erros] */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const ctx = { console, URL, atob }; ctx.window = ctx; vm.createContext(ctx);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js", "cabecalho.js"].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, "js", f), "utf8"), ctx, { filename: f }));
ctx.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, readyState: "complete" };
vm.runInContext(fs.readFileSync(path.join(root, "js", "links.js"), "utf8"), ctx, { filename: "links.js" });
const E = ctx.ISCA.engine, L = ctx.ISCA.links;
const casos = require("./casos-novos.js"), erros = process.argv.includes("--erros");
const r = { fp50: 0, fn50: 0, fp25: 0, fn25: 0 };
casos.forEach(c => { const p = E.analyze(Object.assign({ useML: true }, c)).percent;
  if (c.y && p < 50) { r.fn50++; if (erros) console.log(`  perdido ${p}% | ${c.sender} | ${c.body.slice(0, 70)}`); }
  if (!c.y && p >= 25) { r.fp25++; if (erros) console.log(`  falso ${p}% | ${c.sender} | ${c.body.slice(0, 70)}`); }
  if (!c.y && p >= 50) r.fp50++; });
const g = casos.filter(c => c.y).length, l = casos.length - g;
console.log(`Mensagens: golpes perdidos (<50%) ${r.fn50}/${g} · legítimos ≥25% ${r.fp25}/${l} · legítimos ≥50% ${r.fp50}/${l}`);
let lf = 0, lg = 0;
casos.links.forEach(c => { const s = L.analyzeLink(c.url).score;
  if (c.y && s < 50) { lg++; if (erros) console.log(`  link perdido ${s} | ${c.url}`); }
  if (!c.y && s >= 25) { lf++; if (erros) console.log(`  link falso ${s} | ${c.url}`); } });
console.log(`Links: golpes perdidos ${lg}/${casos.links.filter(c => c.y).length} · legítimos ≥25 ${lf}/${casos.links.filter(c => !c.y).length}`);
