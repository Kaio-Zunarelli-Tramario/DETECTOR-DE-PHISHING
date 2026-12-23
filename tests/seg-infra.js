/* Segurança da infraestrutura: rede, listas públicas, servidor local, robôs do GitHub.
   Uso: node tests/seg-infra.js   (saída 1 se algo falhar)
   O ci.js também usa daqui a regra que procura uso de rede. */
const fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process"), http = require("http");
const root = path.join(__dirname, "..");

/* ---------------- Regra de rede ---------------- */
const REDE = {
  fetch: /(?<![\w$-])fetch\s*(?:\?\.\s*)?\(|\[\s*["'`]fetch["'`]\s*\]|=\s*(?:(?:window|self|globalThis)\s*\.\s*)?fetch\b(?!\s*\()/g,
  outro: /\bXMLHttpRequest\b|\bsendBeacon\b|\bWebSocket\b|\bEventSource\b|\bWebTransport\b|\bRTCPeerConnection\b|\bimportScripts\b/g,
  import: /(?<![\w$."'`-])import\s*(?:\(|["'{*])/g,
  imagem: /\bnew\s+(?:(?:window|self|globalThis)\s*\.\s*)?Image\b|\.\s*(?:src|srcset)\s*=\s*["'`](?:https?:)?\/\//g
};
// Quem pode usar o quê. O trecho logo depois do achado precisa bater com a regra: endereço novo é barrado.
const EXCECOES = {
  "sw.js": { fetch: /^fetch\s*\(\s*req\b/ },                                             // só repete o pedido da própria página
  "js/chat.js": { fetch: /^fetch\s*\(\s*(?:base|ollamaBase)\s*\+\s*"\/api\// },           // Ollama em 127.0.0.1:11434
  "js/app.js": { fetch: /^fetch\s*\(\s*(?:v\.dataset\.src|it\.url)\s*\)/ },               // vídeo do próprio site e imagem já gerada (blob:)
  "extensao/background.js": { fetch: /^fetch\s*\(\s*url\b/ },                             // lista pública e idade do domínio
  "js/links.js": { imagem: /^new Image\(\)/ },                                           // prévia do link, depois de confirmar
  "extensao/isca/links.js": { imagem: /^new Image\(\)/ },
  "extensao/previa.js": { imagem: /^new Image\(\)/ },
  "js/academia-certificado.js": { imagem: /^new Image\(\)/ },                            // figuras do próprio site
  "js/lumi-imagem.js": { imagem: /^new Image\(\)/ },
  "js/pdf.js": { imagem: /^new Image\(\)/ }
};
// Endereços que esses arquivos podem chamar
const ENDERECOS = {
  "js/chat.js": { onde: /["'`]((?:https?:)?\/\/[^"'`\s/]*:\d+[^"'`\s]*)/g, certo: /^http:\/\/(?:127\.0\.0\.1|localhost):11434$/ },
  "extensao/background.js": { onde: /["'`]((?:https?:)?\/\/[^"'`\s]+)/g, certo: /^https:\/\/(?:raw\.githubusercontent\.com\/openphish\/public_feed\/|rdap\.registro\.br\/domain\/$|rdap\.org\/domain\/$)/ }
};
const semComentarios = s => s.replace(/^[ \t]*\/\*[\s\S]*?\*\//gm, "").replace(/^\s*\/\/.*$/gm, "").replace(/([;{},])[ \t]+\/\/ .*$/gm, "$1");
function usoDeRede(arquivo, fonte) {
  const cod = semComentarios(fonte), exc = EXCECOES[arquivo] || {}, ruins = [];
  for (const [tipo, re] of Object.entries(REDE)) for (const m of cod.matchAll(re)) {
    const trecho = cod.slice(m.index, m.index + 60);
    if (exc[tipo] && exc[tipo].test(trecho)) continue;
    ruins.push(trecho.replace(/\s+/g, " "));
  }
  const so = ENDERECOS[arquivo];
  if (so) for (const m of cod.matchAll(so.onde)) if (!so.certo.test(m[1])) ruins.push("endereço " + m[1].slice(0, 80));
  return ruins;
}
function arquivosConferidos(raiz) {
  const js = d => fs.readdirSync(path.join(raiz, d)).filter(f => f.endsWith(".js")).map(f => d + "/" + f);
  return ["sw.js", ...js("js"), ...js("extensao"), ...js("extensao/isca")];
}
module.exports = { usoDeRede, arquivosConferidos };
if (require.main !== module) return;

/* ---------------- Testes ---------------- */
let falhas = 0;
const confere = (nome, certo, extra = "") => { console.log((certo ? "ok   " : "FALHA ") + nome + (certo || extra === "" ? "" : " -> " + extra)); if (!certo) falhas++; };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "isca-infra-"));
const python = ["python", "python3"].find(p => cp.spawnSync(p, ["-I", "-c", "print(1)"], { encoding: "utf8" }).stdout?.trim() === "1");

(async () => {
  // E11: formas de usar a rede
  for (const s of ['fetch("https://x.example")', 'window.fetch("https://x.example")', 'self["fetch"]("https://x.example")', 'globalThis["fetch"](u)', "const f = window.fetch; f(u)", 'navigator.sendBeacon("https://x.example")', "new XMLHttpRequest", "new WebSocket(u)", "new EventSource(u)", 'import("https://x.example/a.js")', 'new Image().src="https://x.example"', 'im.src = "https://x.example/a.png"'])
    for (const arq of ["js/engine.js", "extensao/content.js", "extensao/isca/knowledge.js"]) confere(`rede barrada em ${arq}: ${s}`, usoDeRede(arq, "const a = 1;\n" + s + ";\n").length > 0);
  confere("fetch para fora barrado até nas exceções", usoDeRede("js/chat.js", 'fetch("https://x.example")').length > 0 && usoDeRede("js/app.js", "fetch(url)").length > 0 && usoDeRede("sw.js", 'fetch("https://x.example")').length > 0);
  confere("endereço novo no background.js barrado", usoDeRede("extensao/background.js", 'const U = "https://x.example/a"; fetch(url)').length > 0);
  for (const f of arquivosConferidos(root)) { const r = usoDeRede(f, fs.readFileSync(path.join(root, f), "utf8")); if (r.length) confere("rede em " + f, false, r.join(" | ")); }

  // E10: fluxos do GitHub
  const fluxos = path.join(root, ".github", "workflows");
  for (const f of fs.readdirSync(fluxos)) {
    const y = fs.readFileSync(path.join(fluxos, f), "utf8").replace(/\r/g, "");
    confere(f + ": ações fixadas por SHA", [...y.matchAll(/uses:\s*(\S+)/g)].every(m => /@[0-9a-f]{40}$/.test(m[1])));
    confere(f + ": checkout não guarda o token", (y.match(/actions\/checkout@/g) || []).length === (y.match(/persist-credentials: false/g) || []).length);
    confere(f + ": nenhum texto de fora dentro de comando", !/run:[^\n]*\$\{\{|^\s{10,}(?!GH_TOKEN:).*\$\{\{/m.test(y));
  }
  const at = fs.readFileSync(path.join(fluxos, "atualizar-listas.yml"), "utf8");
  confere("listas: abre pull request", /gh pr create/.test(at) && /^permissions: \{\}/m.test(at));
  confere("listas: todo push vai para um ramo próprio", [...at.matchAll(/git push.*/g)].every(m => /refs\/heads\/\$ramo/.test(m[0])));
  confere("listas: o token só vai para o último passo", at.indexOf("github.token") > at.lastIndexOf("- name:"));

  if (!python) { console.log("aviso: sem Python neste computador; testes das listas e do servidor não rodaram"); if (process.env.CI) confere("Python presente no GitHub", false); }
  else {
    // E10: lista envenenada. Refaz os três arquivos de fora a partir do datasets.js atual
    const src = fs.readFileSync(path.join(root, "js", "datasets.js"), "utf8"), pega = k => JSON.parse(new RegExp("K\\." + k + "=(.+?)(?:\\.split\\(' '\\))?;\\r?\\n").exec(src)[1]);
    const psl = pega("PSL_RULES").split(" "), top = pega("TOP_DOMAINS").split(" "), conf = Object.entries(pega("CONFUSABLES")), hosp = new Set(pega("FREE_HOSTING"));
    const gerar = (nome, { p = psl, t = top, c = conf } = {}, extra = []) => {
      const d = path.join(tmp, nome), out = path.join(d, "datasets.js"); fs.mkdirSync(d);
      fs.copyFileSync(path.join(root, "js", "datasets.js"), out); const antes = fs.readFileSync(out, "utf8");
      fs.writeFileSync(path.join(d, "psl.dat"), "// ===BEGIN ICANN DOMAINS===\n" + p.filter(x => !hosp.has(x)).join("\n") + "\n// ===BEGIN PRIVATE DOMAINS===\n" + p.filter(x => hosp.has(x)).join("\n") + "\n");
      fs.writeFileSync(path.join(d, "top-1m.csv"), t.map((x, i) => `${i + 1},${x}\n`).join(""));
      const hex = s => [...s].map(x => x.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")).join(" ");
      fs.writeFileSync(path.join(d, "confusables.txt"), c.map(([k, v]) => `${hex(k)} ;\t${hex(v)} ;\tMA\n`).join(""));
      const r = cp.spawnSync(python, ["-I", path.join(root, "tools", "gerar-listas.py"), d, out, ...extra], { encoding: "utf8" });
      return { sai: r.status, txt: r.stdout + r.stderr, gravou: fs.readFileSync(out, "utf8") !== antes };
    };
    const g = "entrega-taxa-golpe.example", veneno = [...top.slice(0, 99), g, ...top.slice(99)];
    const barrada = (n, r, re) => confere("lista barrada: " + n, r.sai === 1 && !r.gravou && re.test(r.txt), r.txt.slice(-400));
    { const r = gerar("limpa"); confere("lista sem mudança passa", r.sai === 0 && r.gravou, r.txt.slice(-400)); }
    { const fixos = /^(?:itau|bb|bradesco|santander|nubank|mercadopago|www\.gov|acesso\.gov|fazenda\.gov|caixa\.gov)\.|\.(?:com\.)?br$|^(?:chase|paypal|bankofamerica)\.com$|^irs\.gov$/; let n = 0;
      const r = gerar("normal", { t: top.map((x, i) => i > 2000 && i % 13 === 0 && !fixos.test(x) ? `site-novo${n++}.example` : x) }); confere(`troca comum de ${n} sites passa e mostra quais entraram`, n > 500 && r.sai === 0 && /site-novo5\.example/.test(r.txt), r.txt.slice(-400)); }
    barrada("golpe na posição 100", gerar("tranco", { t: veneno }), /entrega-taxa-golpe/);
    confere("golpe na 100 só passa se uma pessoa aceitar", gerar("aceita", { t: veneno }, ["--aceitar", g]).sai === 0);
    barrada("sem com.br", gerar("psl", { p: psl.filter(x => x !== "com.br") }), /com\.br/);
    barrada("sem itau.com.br", gerar("banco", { t: top.filter(x => x !== "itau.com.br") }), /itau\.com\.br/);
    barrada("sem 20% dos sites", gerar("muda", { t: top.filter((x, i) => i % 5 || i < 1000 || /\.br$|chase|irs|paypal|bankof/.test(x)) }), /mudou/);
    barrada("sem letras cirílicas", gerar("letras", { c: conf.filter(([k]) => !(k >= "\u0400" && k <= "\u04ff")).slice(0, 1300) }), /letras parecidas/);
    barrada("texto estranho no lugar do domínio", gerar("texto", { t: [...top.slice(0, 5000), "a.example @fulano", ...top.slice(5000)] }), /não são domínio/);

    // E12: servidor local
    const porta = 18000 + (process.pid % 2000), srv = cp.spawn(python, ["-I", path.join(root, "tools", "servidor.py"), String(porta), "--sem-abrir"], { stdio: ["ignore", "pipe", "pipe"] });
    try {
      await new Promise((ok, nao) => { srv.stdout.once("data", ok); srv.once("exit", () => nao(new Error("servidor não subiu"))); setTimeout(() => nao(new Error("servidor demorou")), 10000).unref(); });
      const pede = (p, host = "127.0.0.1:" + porta, method = "GET") => new Promise((ok, nao) => { const r = http.request({ host: "127.0.0.1", port: porta, path: p, method, headers: { Host: host }, agent: false }, x => { let b = 0; x.on("data", d => b += d.length); x.on("end", () => ok({ s: x.statusCode, h: x.headers, b })); }); r.on("error", nao); r.end(); });
      for (const h of ["mau.example", "mau.example:" + porta, "127.0.0.1", "127.0.0.1:1", "localhost.mau.example:" + porta]) confere("Host " + h.replace(porta, "PORTA") + " recusado", (await pede("/", h)).s === 403);
      for (const h of ["127.0.0.1:" + porta, "localhost:" + porta]) confere("Host " + h.replace(porta, "PORTA") + " aceito", (await pede("/", h)).s === 200);
      for (const p of ["/index.html?n=1", "/js/engine.js", "/sw.js", "/manifest.webmanifest", "/assets/styles.css", "/extensao/isca-extensao.zip"]) { const r = await pede(p); confere("entrega " + p, r.s === 200 && r.b > 0); }
      const js = await pede("/js/engine.js"); confere("tipo do .js e cabeçalhos", /javascript/.test(js.h["content-type"]) && js.h["x-content-type-options"] === "nosniff" && js.h["x-frame-options"] === "DENY");
      for (const p of ["/.git/config", "/.git", "/%2egit/config", "/js/../.git/config", "/tests/ci.js", "/TESTS/ci.js", "/tests/", "/tools/servidor.py", "/TOOLS~1/servidor.py", "/js/", "/js", "/assets/", "/README.md", "/Abrir%20ISCA.bat", "/index.html::$DATA", "/js/engine.js.", "/js/%2e%2e/tests/ci.js", "/..%5cfora.txt", "/C:/Windows/win.ini", "//..//fora.txt", "/js/a%00.js"]) { const r = await pede(p); confere("nega " + p, r.s === 404, String(r.s)); }
      confere("HEAD também confere o Host", (await pede("/", "mau.example", "HEAD")).s === 403);
      const dois = cp.spawnSync(python, ["-I", path.join(root, "tools", "servidor.py"), String(porta), "--sem-abrir"], { encoding: "utf8", timeout: 8000 });
      confere("porta ocupada: sai com erro (o .bat abre o arquivo)", dois.status === 1, dois.stdout + dois.stderr);
    } catch (e) { confere("servidor local", false, e.message); }
    finally { srv.kill(); }
  }
  const bat = fs.readFileSync(path.join(root, "Abrir ISCA.bat"), "latin1");
  confere("Abrir ISCA.bat usa o servidor protegido", /python -I "%~dp0tools\\servidor\.py"/.test(bat) && !/http\.server/.test(bat));

  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(falhas ? `\n${falhas} falha(s).` : "\nTudo certo.");
  process.exit(falhas ? 1 : 0);
})();
