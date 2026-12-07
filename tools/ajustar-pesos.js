/* Ajusta os pesos da pontuação (js/engine.js, bloco PESOS) com dados de TREINO.
   Uso:  node tools/ajustar-pesos.js            (mostra o resultado)
         node tools/ajustar-pesos.js --gravar   (grava no engine.js)

   Dados usados (nunca os conjuntos cegos):
   - tests/casos-teste.js e tests/casos-dificeis.js (e-mails completos, peso 3);
   - os exemplos da base da IA (js/corpus-br.js), cada um avaliado por uma IA treinada
     SEM ele (validação cruzada em 5 partes), para a nota da IA não ser "decorada".
   Método: começa dos pesos escolhidos à mão e ajusta um de cada vez (descida por
   coordenadas) para reduzir os erros de veredito (alarme falso conta 3 vezes; a mistura
   regras/IA/semelhança sempre soma 1), com uma penalidade que segura cada
   peso perto do valor original. Assim só muda o que os dados realmente pedem. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const ctx = { console, URL };
ctx.window = ctx;
vm.createContext(ctx);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js"].forEach(f =>
  vm.runInContext(fs.readFileSync(path.join(root, "js", f), "utf8"), ctx, { filename: f }));
const K = ctx.ISCA, E = K.engine;
const base = JSON.parse(JSON.stringify(E.PESOS_PADRAO));

// ---------- Monta os exemplos de treino (sinais + nota da IA) ----------
const amostras = [];
["casos-teste.js", "casos-dificeis.js"].forEach(f => require(path.join(root, "tests", f)).forEach(c => {
  amostras.push({ y: c.y, w: 3, F: E.analyze(c).feat });
}));
const corpus = K.CORPUS;
const FOLDS = 5;
for (let k = 0; k < FOLDS; k++) {
  const treino = corpus.filter((_, i) => i % FOLDS !== k);
  const ai = E.buildAI(treino);
  corpus.forEach((r, i) => {
    if (i % FOLDS !== k) return;
    amostras.push({ y: r[1], w: 1, F: E.analyze({ body: r[0], _ai: ai }).feat });
  });
}

// ---------- Objetivo ----------
const contagem = {};
amostras.forEach(a => new Set(a.F.sig.map(s => s[0])).forEach(g => { contagem[g] = (contagem[g] || 0) + 1; }));
const grupos = Object.keys(contagem).filter(g => contagem[g] >= 8).sort();
const LAMBDA = 0.002;
const CUSTO_ALARME = 3; // alarme falso pesa o triplo de um golpe perdido
const escalares = ["escala", "wH", "wML", "wSim", "simMult", "legitDamp", "confOficial", "confReput", "pisoCrit", "pisoCrit2", "tetoZero", "tetoFraco"];
const LIMITE = { wH: [0.2, 0.9], wML: [0.05, 0.6], wSim: [0, 0.4], legitDamp: [0.4, 1], confOficial: [0.2, 1], confReput: [0.3, 1], pisoCrit: [0.5, 0.75], pisoCrit2: [0.6, 0.9], tetoZero: [0.05, 0.3], tetoFraco: [0.3, 0.55], escala: [30, 90], simMult: [1, 2.5] };

function erro(P) {
  // Erros de veredito (≥ 50% = golpe), com alarme falso custando CUSTO_ALARME,
  // mais a penalidade que segura cada peso perto do valor escolhido à mão.
  let c = 0, n = 0;
  amostras.forEach(a => { const g = E.scoreFeat(a.F, P).percent >= 50 ? 1 : 0; n += a.w; if (g !== a.y) c += a.w * (a.y ? 1 : CUSTO_ALARME); });
  let pen = 0;
  escalares.forEach(k => { pen += ((P[k] - base[k]) / base[k]) ** 2; });
  grupos.forEach(g => { pen += ((P.mult[g] === undefined ? 1 : P.mult[g]) - 1) ** 2; });
  return c / n + LAMBDA * pen;
}
function acerto(P) {
  let ok = 0, fp = 0, n0 = 0;
  amostras.forEach(a => { const g = E.scoreFeat(a.F, P).percent >= 50 ? 1 : 0; if (g === a.y) ok++; if (!a.y) { n0++; if (g) fp++; } });
  return `acerto ${(100 * ok / amostras.length).toFixed(1)}%, alarmes falsos ${fp}/${n0}`;
}

// ---------- Descida por coordenadas ----------
const P = JSON.parse(JSON.stringify(base));
grupos.forEach(g => { P.mult[g] = 1; });
const MISTURA = ["wH", "wML", "wSim"];
const FATORES = [0.6, 0.8, 0.9, 0.95, 1.05, 1.1, 1.25, 1.5];
let atual = erro(P);
const inicio = atual;
for (let rodada = 0; rodada < 12; rodada++) {
  let melhorou = false;
  escalares.forEach(k => {
    const v0 = P[k];
    let melhor = JSON.stringify(P);
    FATORES.forEach(f => {
      const [lo, hi] = LIMITE[k];
      const tentativa = JSON.parse(melhor);
      tentativa[k] = Math.min(hi, Math.max(lo, v0 * f));
      if (MISTURA.includes(k)) { const t = tentativa.wH + tentativa.wML + tentativa.wSim; MISTURA.forEach(m => { tentativa[m] /= t; }); } // a mistura soma sempre 1
      const e = erro(tentativa);
      if (e < atual - 1e-6) { atual = e; melhorou = true; melhor = JSON.stringify(tentativa); }
    });
    Object.assign(P, JSON.parse(melhor));
  });
  grupos.forEach(g => {
    const v0 = P.mult[g];
    let melhor = v0;
    FATORES.forEach(f => {
      P.mult[g] = Math.min(2, Math.max(0.3, v0 * f));
      const e = erro(P);
      if (e < atual - 1e-6) { atual = e; melhorou = true; melhor = P.mult[g]; }
    });
    P.mult[g] = melhor;
  });
  if (!melhorou) break;
}

// ---------- Resultado ----------
const r3 = x => Math.round(x * 1000) / 1000;
const saida = {};
escalares.forEach(k => { if (r3(P[k]) !== base[k]) saida[k] = r3(P[k]); });
saida.mult = {};
grupos.forEach(g => { if (Math.abs(P.mult[g] - 1) > 0.02) saida.mult[g] = r3(P.mult[g]); });
console.log(`Exemplos de treino: ${amostras.length} · grupos de sinais ajustáveis: ${grupos.length}`);
console.log(`Custo (erros + penalidade): ${inicio.toFixed(4)} → ${atual.toFixed(4)}`);
console.log(`Antes: ${acerto(base)} · Depois: ${acerto(P)}`);
console.log("Pesos que mudaram:");
escalares.forEach(k => { if (saida[k] !== undefined) console.log(`  ${k}: ${base[k]} → ${saida[k]}`); });
Object.entries(saida.mult).forEach(([g, v]) => console.log(`  pontos de "${g}" × ${v}  (aparece em ${contagem[g]} exemplos)`));

if (process.argv.includes("--gravar")) {
  const p = path.join(root, "js", "engine.js");
  const s = fs.readFileSync(p, "utf8");
  const bloco = `/* PESOS:inicio */\n  // Gerado por tools/ajustar-pesos.js em ${new Date().toISOString().slice(0, 10)} com ${amostras.length} exemplos de treino (sem os conjuntos cegos).\n  const PESOS_APRENDIDOS = ${JSON.stringify(saida)};\n  /* PESOS:fim */`;
  const novo = s.replace(/\/\* PESOS:inicio \*\/[\s\S]*?\/\* PESOS:fim \*\//, bloco);
  if (novo === s) throw new Error("marcadores PESOS não encontrados");
  fs.writeFileSync(p, novo);
  console.log("Gravado em js/engine.js");
}
