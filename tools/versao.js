/* Troca o número da versão em todos os lugares e refaz as impressões digitais do sw.js.
   Uso: node tools/versao.js 156   (versão nova: use a cada publicação)
        node tools/versao.js       (mantém o número e só refaz as impressões digitais)
   Rode por último, depois de juntar tudo: qualquer mudança em index.html, js, assets ou vendor muda a impressão digital.
   Onde o número aparece: index.html (?v= de cada css e js do ISCA), primeira linha de cada css, js/pwa.js, js/app.js, js/capturar.js e sw.js. */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const raiz = path.join(__dirname, "..");
const TEXTO = /\.(?:html|js|css|json|webmanifest|svg|vtt)$/;

// Igual à do sw.js: a quebra de linha do Windows não conta (vendor é guardado byte a byte)
function impressao(arq, corpo) {
  if (TEXTO.test(arq) && !/^vendor\//.test(arq)) corpo = Buffer.from(new TextDecoder().decode(corpo).replace(/\r\n/g, "\n"));
  return crypto.createHash("sha256").update(corpo).digest("hex").slice(0, 16);
}
// Tudo o que o site pode pedir. O vídeo fica fora: é grande e não é guardado no aparelho
function arquivos(base = raiz) {
  const andar = d => fs.readdirSync(path.join(base, d), { withFileTypes: true }).flatMap(x => x.isDirectory() ? andar(d + "/" + x.name) : [d + "/" + x.name]);
  return ["index.html", "manifest.webmanifest", ...["assets", "js", "vendor"].flatMap(andar).filter(f => !/\.(?:mp4|md|txt|sha384)$/.test(f)).sort()];
}
const marcas = (base = raiz) => Object.fromEntries(arquivos(base).map(f => [f, impressao(f, fs.readFileSync(path.join(base, f)))]));
module.exports = { impressao, arquivos, marcas };
if (require.main !== module) return;

const ler = f => fs.readFileSync(path.join(raiz, f), "utf8");
const trocar = (f, re, novo) => { const s = ler(f); if (!re.test(s)) throw new Error("não achei a versão em " + f); re.lastIndex = 0; const t = s.replace(re, novo); if (t !== s) fs.writeFileSync(path.join(raiz, f), t); };
const n = process.argv[2] || ler("sw.js").match(/VERSION = "isca-v(\d+)"/)[1];
if (!/^\d+$/.test(n)) { console.log("Uso: node tools/versao.js <número>"); process.exit(1); }

trocar("index.html", /((?:href|src)="(?:assets|js)\/[\w-]+\.(?:css|js))(?:\?v=\w+)?"/g, `$1?v=${n}"`);
for (const [, nome] of ler("index.html").matchAll(/href="assets\/([\w-]+)\.css\?v=/g)) {
  const f = `assets/${nome}.css`, linha = `:root { --versao-${nome}: ${n}; } /* escrito por tools/versao.js */`;
  if (/^:root \{ --versao-/.test(ler(f))) trocar(f, /^:root \{ --versao-.*?\*\//, linha);
  else fs.writeFileSync(path.join(raiz, f), linha + (ler(f).includes("\r\n") ? "\r\n" : "\n") + ler(f));
}
for (const f of ["js/pwa.js", "js/app.js"]) trocar(f, /const VERSAO = "\d+"/, `const VERSAO = "${n}"`);
trocar("js/capturar.js", /painel-tela\.css\?v=\w+/, `painel-tela.css?v=${n}`);
trocar("sw.js", /const VERSION = "isca-v\d+"/, `const VERSION = "isca-v${n}"`);
const fim = ler("sw.js").includes("\r\n") ? "\r\n" : "\n";
trocar("sw.js", /const MARCAS = \{[^}]*\};/, "const MARCAS = {" + fim + Object.entries(marcas()).map(([f, m]) => `  "${f}": "${m}"`).join("," + fim) + fim + "};");
console.log("Versão " + n + " em todos os lugares, com " + arquivos().length + " arquivos conferidos. Agora: node tests/seg-versao.js");
