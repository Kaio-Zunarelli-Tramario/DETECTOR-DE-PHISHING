/* Verificações automáticas (rodam no GitHub a cada envio).
   Falha se: a precisão cair, algum arquivo de terceiros for alterado,
   o app instalável apontar para arquivo inexistente ou a página
   voltar a carregar algo de site externo. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const crypto = require("crypto");

const root = path.join(__dirname, "..");
const fails = [];
const ok = msg => console.log("✓ " + msg);
const fail = msg => { console.log("✗ " + msg); fails.push(msg); };

// 1) Motor carrega e mede precisão
const ctx = { console, URL };
ctx.window = ctx;
vm.createContext(ctx);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js", "parsers.js", "feedback.js"].forEach(f =>
  vm.runInContext(fs.readFileSync(path.join(root, "js", f), "utf8"), ctx, { filename: f }));
const E = ctx.ISCA.engine;

const LIMITS = { "casos-teste.js": { acc: 0.95, fp: 2 }, "casos-dificeis.js": { acc: 0.85, fp: 2 }, "casos-cegos.js": { acc: 0.9, fp: 1 } };
for (const [file, lim] of Object.entries(LIMITS)) {
  const cases = require("./" + file);
  let right = 0, fp = 0;
  cases.forEach(c => { const p = E.analyze(c).percent >= 50 ? 1 : 0; if (p === c.y) right++; else if (p) fp++; });
  const acc = right / cases.length;
  const msg = `${file}: acurácia ${(acc * 100).toFixed(1)}% (mín. ${lim.acc * 100}%), falsos positivos ${fp} (máx. ${lim.fp})`;
  acc >= lim.acc && fp <= lim.fp ? ok(msg) : fail(msg);
}

// 2) Arquivos de terceiros não foram alterados
const sums = fs.readFileSync(path.join(root, "vendor", "CHECKSUMS.sha384"), "utf8").trim().split(/\r?\n/);
let bad = 0;
sums.forEach(line => {
  const [hash, file] = line.split(/\s{2}/);
  const p = path.join(root, "vendor", file);
  if (!fs.existsSync(p)) { fail("vendor ausente: " + file); bad++; return; }
  const h = crypto.createHash("sha384").update(fs.readFileSync(p)).digest("base64");
  if (h !== hash) { fail("vendor alterado: " + file); bad++; }
});
if (!bad) ok(`${sums.length} arquivos de terceiros conferem com CHECKSUMS.sha384`);

// 3) Service worker só lista arquivos que existem
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
const core = JSON.parse(sw.match(/const CORE = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
const missing = core.filter(f => f !== "./" && !fs.existsSync(path.join(root, f)));
missing.length ? fail("sw.js lista arquivos inexistentes: " + missing.join(", ")) : ok(`sw.js: ${core.length} arquivos do app existem`);

// 4) Página não carrega nada de fora
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const ext = (html.match(/<(?:script|link)[^>]+(?:src|href)="https?:\/\/[^"]+"/g) || []);
ext.length ? fail("index.html carrega recursos externos: " + ext.join(" ")) : ok("index.html não carrega nenhum recurso externo");
const csp = (html.match(/Content-Security-Policy" content="([^"]+)"/) || [])[1] || "";
/https:\/\//.test(csp) ? fail("CSP permite domínio externo: " + csp) : ok("CSP sem domínios externos");

// 5) Listas embutidas presentes
const K = ctx.ISCA;
(K.PSL_RULES || []).length > 5000 && (K.TOP_DOMAINS || []).length >= 9000 && Object.keys(K.CONFUSABLES || {}).length > 1000
  ? ok(`listas: PSL ${K.PSL_RULES.length}, Tranco ${K.TOP_DOMAINS.length}, confundíveis ${Object.keys(K.CONFUSABLES).length}`)
  : fail("listas embutidas incompletas (datasets.js)");

// 6) Extensão usa a mesma versão do motor que o site
const stale = ["knowledge.js", "datasets.js", "corpus-br.js", "engine.js"].filter(f => {
  const a = path.join(root, "js", f), b = path.join(root, "extensao", "isca", f);
  const norm = p => fs.readFileSync(p, "utf8").split(String.fromCharCode(13)).join("");
  return !fs.existsSync(b) || norm(a) !== norm(b);
});
stale.length ? fail("extensão desatualizada (rode python tools/montar-extensao.py): " + stale.join(", ")) : ok("extensão usa o mesmo motor do site");
const mf = JSON.parse(fs.readFileSync(path.join(root, "extensao", "manifest.json"), "utf8"));
(mf.permissions || []).length || mf.host_permissions ? fail("extensão pede permissões extras") : ok("extensão não pede nenhuma permissão");

if (fails.length) { console.log(`\n${fails.length} verificação(ões) falharam.`); process.exit(1); }
console.log("\nTudo certo.");
