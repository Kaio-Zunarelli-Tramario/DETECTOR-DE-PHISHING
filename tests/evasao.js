/* Teste de disfarces: pega golpes que o ISCA já reconhece, esconde o texto de várias formas e mede quantos pontos o
   disfarce tira. Não precisa de dados novos e não usa os conjuntos cegos.
   Uso: node tests/evasao.js [--tabela]   (sai com erro se algum disfarce derrubar golpes demais) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..");
const ctx = { console, URL, atob, unescape, encodeURIComponent, decodeURIComponent }; ctx.window = ctx; vm.createContext(ctx);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js"].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, "js", f), "utf8"), ctx, { filename: f }));
const E = ctx.ISCA.engine;
const pct = c => E.analyze(Object.assign({ useML: true }, c)).percent;
// Mexe só no texto, nunca dentro de link ou e-mail
const foraDeLink = (t, fn) => t.split(/(https?:\/\/\S+|\S+@\S+|\S+\.\S{2,})/).map((x, i) => i % 2 ? x : fn(x)).join("");
const entre = s => t => foraDeLink(t, x => x.replace(/([a-zà-ÿ])(?=[a-zà-ÿ])/gi, "$1" + s));
const mapa = m => t => foraDeLink(t, x => [...x].map(c => m[c] || c).join(""));
const CIR = { a: "а", e: "е", o: "о", p: "р", c: "с", i: "і", s: "ѕ", x: "х", y: "у" };
const DISFARCES = {
  "invisível entre as letras (200B)": entre("\u200b"),
  "junção invisível (2060)": entre("\u2060"),
  "hífen opcional (00AD)": entre("\u00ad"),
  "letras cirílicas iguais às nossas": mapa(CIR),
  "só o “a” cirílico": mapa({ a: "а" }),
  "letras matemáticas em negrito": t => foraDeLink(t, x => x.replace(/[a-z]/g, c => String.fromCodePoint(0x1d41a + c.charCodeAt(0) - 97)).replace(/[A-Z]/g, c => String.fromCodePoint(0x1d400 + c.charCodeAt(0) - 65))),
  "letras largas (fullwidth)": t => foraDeLink(t, x => x.replace(/[A-Za-z]/g, c => String.fromCharCode(c.charCodeAt(0) + 0xfee0))),
  "texto riscado (0336)": entre("\u0336"),
  "números no lugar de letras": mapa({ a: "4", e: "3", o: "0" }),
  "letras separadas": t => foraDeLink(t, x => x.replace(/[a-zà-ÿ]{4,}/gi, w => w.split("").join("."))),
  "texto comum colado no fim": t => t + "\n\n" + "O encontro do clube de leitura acontece na biblioteca do bairro, com café e bolo. ".repeat(12)
};
const casos = require("./casos-teste.js").filter(c => c.y && c.body).map(c => ({ c, p: pct(c) })).filter(x => x.p >= 60).slice(0, 40);
let ruim = 0; const linhas = [];
for (const [nome, fn] of Object.entries(DISFARCES)) {
  let pegos = 0, perda = 0;
  casos.forEach(({ c, p }) => { const q = pct(Object.assign({}, c, { subject: fn(c.subject || ""), body: fn(c.body) })); if (q >= 50) pegos++; perda += Math.max(0, p - q); });
  const taxa = pegos / casos.length; linhas.push([nome, pegos, (perda / casos.length).toFixed(1)]);
  if (taxa < 0.85) ruim++;
}
console.log(process.argv.includes("--tabela") ? "| Disfarce | Golpes ainda pegos | Pontos perdidos em média |\n|---|---|---|\n" + linhas.map(l => `| ${l[0]} | ${l[1]} de ${casos.length} | ${l[2].replace(".", ",")} |`).join("\n") : linhas.map(l => `${l[0]}: ${l[1]}/${casos.length} pegos, perde ${l[2]} pontos`).join("\n"));
if (ruim) { console.log(`Disfarces: ${ruim} abaixo de 85%.`); process.exit(1); }
console.log("Disfarces: tudo certo.");
