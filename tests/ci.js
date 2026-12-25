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

const LIMITS = { "casos-teste.js": { acc: 0.95, fp: 2 }, "casos-dificeis.js": { acc: 0.85, fp: 2 }, "casos-cegos.js": { acc: 0.9, fp: 1 }, "casos-cegos-2.js": { acc: 0.93, fp: 4 } };
for (const [file, lim] of Object.entries(LIMITS)) {
  const cases = require("./" + file);
  let right = 0, fp = 0;
  cases.forEach(c => { const p = E.analyze(c).percent >= 50 ? 1 : 0; if (p === c.y) right++; else if (p) fp++; });
  const acc = right / cases.length;
  const msg = `${file}: acurácia ${(acc * 100).toFixed(1)}% (mín. ${lim.acc * 100}%), falsos positivos ${fp} (máx. ${lim.fp})`;
  acc >= lim.acc && fp <= lim.fp ? ok(msg) : fail(msg);
}

// 1a) Detector de links (aba Links do site e da extensão)
{
  ctx.document = { readyState: "loading", addEventListener() {}, getElementById: () => null };
  vm.runInContext(fs.readFileSync(path.join(root, "js", "links.js"), "utf8"), ctx, { filename: "links.js" });
  const casos = require("./casos-links.js");
  const erros = casos.filter(c => { const r = ctx.ISCA.links.analyzeLink(c.url); return c.y ? r.score < 50 : r.score >= 25; });
  const msg = `casos-links.js: ${casos.length - erros.length}/${casos.length} certos (máx. 1 erro)`;
  erros.length <= 1 ? ok(msg) : fail(msg + " — errou: " + erros.map(c => c.url).join(" "));
}

// 1a-2) Prova cega 3: só mede (o mínimo fica abaixo da nota atual para avisar se piorar muito)
{
  const t = require("./casos-cegos-3.js"), L = ctx.ISCA.links;
  const eL = t.links.filter(([y, u]) => { const s = L.analyzeLink(u).score; return y ? s < 50 : s >= 25; }).length;
  const eE = t.emails.filter(c => (E.analyze(c).percent >= 50 ? 1 : 0) !== c.y).length;
  const msg = `casos-cegos-3.js: links ${t.links.length - eL}/${t.links.length}, e-mails ${t.emails.length - eE}/${t.emails.length}`;
  eL <= 5 && eE <= 4 ? ok(msg) : fail(msg);
}

// 1b) Assistente: respostas não podem mostrar HTML escapado (ex.: "&lt;code&gt;" visível na tela)
vm.runInContext(fs.readFileSync(path.join(root, "js", "chat.js"), "utf8"), ctx, { filename: "chat.js" });
{
  const r = E.analyze({ sender: "Suporte Itau <alerta@itau-seguranca-conta.com>", subject: "Sua conta expirou", body: "Prezado cliente, seus dados expiraram. Clique aqui http://itau-atualiza-dados.com/login e confirme sua senha hoje." });
  const bad = ["Por que deu esse resultado?", "Posso clicar no link?", "O remetente é confiável?", "Como denuncio?"]
    .filter(q => /&lt;\/?(code|b|p|ul|li)&gt;/.test(String(ctx.ISCA.chat.localAnswer(q, r))));
  bad.length ? fail("assistente mostra tags HTML cruas em: " + bad.join(" | ")) : ok("assistente sem tags HTML cruas nas respostas");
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
// Única exceção: a prévia opcional de links (WordPress mShots), só imagem e só depois do clique da pessoa
const cspSemPrevia = csp.replace(/(img-src[^;]*) https:\/\/s0\.wp\.com/, "$1");
/https:\/\//.test(cspSemPrevia) ? fail("CSP permite domínio externo: " + csp) : ok("CSP sem domínios externos (fora a imagem da prévia opcional de links)");
// connect-src: só a própria página e o Ollama no próprio PC (nada de http:// ou https:// de fora)
const conn = ((csp.match(/connect-src ([^;]+)/) || [])[1] || "").trim().split(/\s+/);
const LIBERADOS = ["'self'", "blob:", "data:", "http://localhost:11434", "http://127.0.0.1:11434"];
const fora = conn.filter(v => !LIBERADOS.includes(v));
!conn.length || fora.length ? fail("CSP connect-src permite destino não local: " + (fora.join(" ") || "(ausente)")) : ok("CSP connect-src: só a própria página e o Ollama local");
// "Nada é salvo": nenhum código do app usa armazenamento do navegador
const guarda = fs.readdirSync(path.join(root, "js")).filter(f => f.endsWith(".js"))
  .filter(f => /\b(localStorage|sessionStorage|indexedDB)\s*[.[]|\bdocument\.cookie\b/.test(fs.readFileSync(path.join(root, "js", f), "utf8")));
guarda.length ? fail("código usa armazenamento do navegador: " + guarda.join(", ")) : ok("nenhum localStorage, sessionStorage, IndexedDB ou cookie no código");

// 5) Listas embutidas presentes
const K = ctx.ISCA;
(K.PSL_RULES || []).length > 5000 && (K.TOP_DOMAINS || []).length >= 9000 && Object.keys(K.CONFUSABLES || {}).length > 1000
  ? ok(`listas: PSL ${K.PSL_RULES.length}, Tranco ${K.TOP_DOMAINS.length}, confundíveis ${Object.keys(K.CONFUSABLES).length}`)
  : fail("listas embutidas incompletas (datasets.js)");

// 6) Extensão usa a mesma versão do motor que o site
const stale = ["knowledge.js", "datasets.js", "corpus-br.js", "engine.js", "links.js"].filter(f => {
  const a = path.join(root, "js", f), b = path.join(root, "extensao", "isca", f);
  const norm = p => fs.readFileSync(p, "utf8").split(String.fromCharCode(13)).join("");
  return !fs.existsSync(b) || norm(a) !== norm(b);
});
stale.length ? fail("extensão desatualizada (rode python tools/montar-extensao.py): " + stale.join(", ")) : ok("extensão usa o mesmo motor do site");
const mf = JSON.parse(fs.readFileSync(path.join(root, "extensao", "manifest.json"), "utf8"));
// Só o necessário: guardar a lista (storage), atualizar 1x/dia (alarms) e falar com a lista pública e o RDAP
const PERM_OK = ["alarms", "storage"], HOST_OK = ["https://raw.githubusercontent.com/openphish/*", "https://rdap.org/*", "https://rdap.registro.br/*"];
const igual = (x, y) => JSON.stringify((x || []).slice().sort()) === JSON.stringify(y.slice().sort());
igual(mf.permissions, PERM_OK) && igual(mf.host_permissions, HOST_OK) ? ok("extensão pede só storage, alarms e os 3 endereços públicos") : fail("permissões da extensão mudaram: " + JSON.stringify([mf.permissions, mf.host_permissions]));
// Rede: todo arquivo do site e da extensão é conferido; só as exceções escritas em tests/seg-infra.js podem usar
{
  const { usoDeRede, arquivosConferidos } = require("./seg-infra.js");
  const lista = arquivosConferidos(root), achados = lista.flatMap(f => usoDeRede(f, fs.readFileSync(path.join(root, f), "utf8")).map(a => f + ": " + a));
  achados.length ? fail("uso de rede fora das exceções: " + achados.join(" | ")) : ok(`rede: ${lista.length} arquivos conferidos, nada além das exceções declaradas`);
}

// 6b) O .zip que o site oferece para baixar (Configurações → Extensão) tem exatamente os arquivos da extensão
{
  const zlib = require("zlib");
  const zp = path.join(root, "extensao", "isca-extensao.zip");
  const lerZip = buf => { // leitor mínimo de .zip (diretório central)
    let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
    const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16); const out = {};
    for (let k = 0; k < n; k++) {
      const met = buf.readUInt16LE(p + 10), csz = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
      const nome = buf.toString("utf8", p + 46, p + 46 + nl);
      const ini = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), dados = buf.subarray(ini, ini + csz);
      out[nome] = met === 8 ? zlib.inflateRawSync(dados) : dados; p += 46 + nl + xl + cl;
    }
    return out;
  };
  const listar = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(x => x.isDirectory() ? listar(path.join(d, x.name)) : [path.join(d, x.name)]);
  const ext = path.join(root, "extensao");
  const esperados = listar(ext).filter(p => !p.endsWith(".zip") && !p.endsWith("LEIA-ME.md")).map(p => path.relative(ext, p).split(path.sep).join("/"));
  let problema = "";
  if (!fs.existsSync(zp)) problema = "não existe";
  else {
    const z = lerZip(fs.readFileSync(zp)); const cr = String.fromCharCode(13);
    const igual = (a, b, nome) => /\.(js|json|html|css)$/.test(nome) ? a.toString("utf8").split(cr).join("") === b.toString("utf8").split(cr).join("") : a.equals(b);
    const faltam = esperados.filter(n => !z[n] || !igual(z[n], fs.readFileSync(path.join(ext, n)), n));
    const sobram = Object.keys(z).filter(n => !esperados.includes(n));
    if (faltam.length || sobram.length) problema = "diferente: " + faltam.concat(sobram).join(", ");
  }
  problema ? fail("extensao/isca-extensao.zip " + problema + " (rode python tools/montar-extensao.py)") : ok("o .zip da extensão para baixar está atualizado");
}

// 7) Nenhum caractere de controle invisível no código (ex.: backspace no lugar de  numa regex)
const ctrl = fs.readdirSync(path.join(root, "js")).filter(f => f.endsWith(".js")).filter(f => /[ --]/.test(fs.readFileSync(path.join(root, "js", f), "utf8")));
ctrl.length ? fail("caracteres de controle invisíveis em: " + ctrl.join(", ")) : ok("código sem caracteres de controle invisíveis");

// 8) Casos do guia (cabeçalho, fraude de pagamento, interação)
{
  const r = require("child_process").spawnSync(process.execPath, [path.join(__dirname, "guia.js")], { encoding: "utf8" });
  r.status === 0 ? ok("tests/guia.js: casos do guia passam") : fail("tests/guia.js falhou:\n" + r.stdout);
  const ev = require("child_process").spawnSync(process.execPath, [path.join(__dirname, "evasao.js")], { encoding: "utf8" });
  ev.status === 0 ? ok("tests/evasao.js: disfarces de texto não derrubam a detecção") : fail("tests/evasao.js falhou:\n" + ev.stdout);
}

// 9) Testes de segurança (tests/seg-*.js), cada um encerrado se passar de 240 s (só para não ficar preso; os limites de velocidade estão dentro de cada teste)
for (const f of fs.readdirSync(__dirname).filter(f => /^seg-[\w-]+\.js$/.test(f)).sort()) {
  const r = require("child_process").spawnSync(process.execPath, ["--max-old-space-size=1024", path.join(__dirname, f)], { encoding: "utf8", timeout: 240000, killSignal: "SIGKILL", maxBuffer: 16 * 1024 * 1024 });
  r.status === 0 ? ok(`tests/${f}: passa`) : fail(`tests/${f} ${r.error && r.error.code === "ETIMEDOUT" ? "passou de 90 s" : "falhou"}:\n` + String(r.stdout || "").slice(-3000) + String(r.stderr || "").slice(-1000));
}

if (fails.length) { console.log(`\n${fails.length} verificação(ões) falharam.`); process.exit(1); }
console.log("\nTudo certo.");
