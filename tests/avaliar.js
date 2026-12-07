/* Mede a precisão do motor no conjunto de teste.
   Uso:  node tests/avaliar.js            (motor completo)
         node tests/avaliar.js --sem-ia   (só regras)
         node tests/avaliar.js --erros    (lista os erros) */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const ctx = { console, URL };
ctx.window = ctx;
vm.createContext(ctx);
const files = (process.env.ISCA_FILES || "knowledge.js,datasets.js,corpus-br.js,engine.js").split(",");
files.forEach(f => {
  const p = path.join(root, "js", f);
  if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, "utf8"), ctx, { filename: f });
});
const E = ctx.ISCA.engine;
const which = process.argv.includes("--cegos2") ? "./casos-cegos-2.js" : process.argv.includes("--cegos") ? "./casos-cegos.js" : process.argv.includes("--dificeis") ? "./casos-dificeis.js" : "./casos-teste.js";
const cases = require(which);
const useML = !process.argv.includes("--sem-ia");

function metrics(th) {
  let tp = 0, fp = 0, tn = 0, fn = 0;
  cases.forEach(c => {
    const r = E.analyze(Object.assign({ useML }, c));
    const p = r.percent >= th ? 1 : 0;
    if (p && c.y) tp++; else if (p && !c.y) fp++; else if (!p && c.y) fn++; else tn++;
  });
  const precision = tp / Math.max(1, tp + fp), recall = tp / Math.max(1, tp + fn);
  return { th, tp, fp, tn, fn, acc: (tp + tn) / cases.length, precision, recall, f1: 2 * precision * recall / Math.max(1e-9, precision + recall), fpr: fp / Math.max(1, fp + tn) };
}

const pct = x => (x * 100).toFixed(1) + "%";
console.log(`Casos: ${cases.length} (${cases.filter(c => c.y).length} golpes, ${cases.filter(c => !c.y).length} legítimos) · IA ${useML ? "ligada" : "desligada"} · treino: ${E.AI_INFO.docs} exemplos`);
[["≥ 50% (Alto/Extremo = golpe)", 50], ["≥ 25% (Médio já conta como golpe)", 25]].forEach(([lbl, th]) => {
  const m = metrics(th);
  console.log(`${lbl}: acurácia ${pct(m.acc)} · precisão ${pct(m.precision)} · recall ${pct(m.recall)} · F1 ${pct(m.f1)} · falsos positivos ${m.fp}/${m.fp + m.tn} · golpes perdidos ${m.fn}/${m.fn + m.tp}`);
});
const lv = { BAIXO: [0, 0], "MÉDIO": [0, 0], ALTO: [0, 0], EXTREMO: [0, 0] };
cases.forEach(c => { const r = E.analyze(Object.assign({ useML }, c)); lv[r.level.label][c.y]++; });
console.log("Nível → [legítimos, golpes]:", JSON.stringify(lv));
if (process.argv.includes("--erros")) {
  cases.forEach(c => {
    const r = E.analyze(Object.assign({ useML }, c));
    const bad = c.y ? r.percent < 50 : r.percent >= 25;
    if (bad) console.log(`${c.y ? "PERDIDO " : "ALARME  "} ${String(r.percent).padStart(2)}% ${r.level.label.padEnd(7)} | ${c.subject} | H=${r.parts.heuristicPoints} ml=${r.parts.ml.toFixed(2)} | ${r.signals.map(s => s.id).join(",")}`);
  });
}
