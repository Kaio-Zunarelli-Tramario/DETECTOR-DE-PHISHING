/* Top da semana — ferramenta do dono (Node, sem dependências, não faz parte do site)

   Uso:  node tools/top-semana.js certificados.json [--semana AAAA-MM-DD] [--dourado pagina.html] [--post pagina.html]

   certificados.json (guarde FORA do projeto: tem nome de gente), copiado do que está em cada imagem:
     [ { "nome": "Nome Inventado", "data": "2026-12-23", "hora": "14:32", "nota": "91,7", "codigo": "ABCD-1234", "dicaLumi": false,
         "foto": "assets/top/nome-curto.webp" } ]          (foto é opcional; veja tools/foto-top.py)

   Confere cada código com a MESMA função do site (js/academia.js), recusa o que não bate, nota abaixo do
   mínimo, repetido, data futura e outra semana. Ordena com a mesma regra da tela (js/top-semana.js) e
   escreve as linhas para colar em "pessoas".
   --semana   qualquer dia da semana desejada (padrão: hoje)
   --dourado  cria uma página local que desenha e baixa o certificado dourado "Top 1 da semana"
   --post     cria uma página local com a imagem do Top para o LinkedIn e os dois textos: o seu e o de quem ganhou

   LIMITE: o código é um resumo público dos dados, calculado no navegador, sem segredo. Ele pega imagem
   editada às pressas, mas quem ler o código do site consegue gerar um código válido para qualquer nota. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm"), { pathToFileURL } = require("url");
const root = path.join(__dirname, "..");

/* As funções do site, sem tela */
function carregar() {
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  for (const f of ["academia.js", "top-semana.js"]) vm.runInContext(fs.readFileSync(path.join(root, "js", f), "utf8"), ctx, { filename: f });
  return { A: ctx.ISCA.academia, T: ctx.ISCA.topSemana };
}
const chave = n => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/* lista: o JSON lido. semana: dia da semana desejada. agora: para recusar data futura. */
function apurar(lista, { semana = new Date(), agora = new Date() } = {}) {
  if (!Array.isArray(lista)) throw new Error("O arquivo precisa ser uma lista: [ { … }, { … } ]");
  const { A, T } = carregar(), aceitos = [], recusados = [];
  const recusa = (o, i, motivo) => recusados.push({ item: i + 1, nome: String((o && o.nome) || "(sem nome)"), motivo });
  lista.forEach((o, i) => {
    if (!o || typeof o !== "object") return recusa(o, i, "não é um certificado");
    if (o.dicaLumi !== undefined && typeof o.dicaLumi !== "boolean") return recusa(o, i, "dicaLumi precisa ser true ou false");
    const r = A._conferir(Object.assign({}, o, { ajuda: o.dicaLumi === true }));
    if (r.erro) return recusa(o, i, r.erro);
    if (!r.ok) {
      const outro = A._conferir(Object.assign({}, o, { ajuda: o.dicaLumi !== true })).ok;
      return recusa(o, i, outro ? `o código só bate com dicaLumi: ${o.dicaLumi !== true}; olhe a imagem de novo` : "o código não bate com nome, data, hora, nota e dica");
    }
    if (!r.dados) return recusa(o, i, A._passou(Math.round(Number(String(o.nota).replace(/[%\s]/g, "").replace(",", ".")) * 10) / 10) ? "nome que o site não aceita" : `nota abaixo de ${A.LIMIAR}%`);
    const d = r.dados, p2 = n => String(n).padStart(2, "0"), q = d.concluidoEm;
    const data = `${q.getFullYear()}-${p2(q.getMonth() + 1)}-${p2(q.getDate())}`, hora = `${p2(q.getHours())}:${p2(q.getMinutes())}`;
    if (!T._dia(String(o.data).trim()) || data !== String(o.data).trim()) return recusa(o, i, "data ou hora que não existe");
    if (q > agora) return recusa(o, i, "data no futuro");
    if (!T._naSemana(data, semana)) return recusa(o, i, "é de outra semana");
    if (/[\p{Cf}\p{Cc}\u2800\u3164\u115f\u1160]/u.test(d.nome) || (/\p{Script=Latin}/u.test(d.nome) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(d.nome))) return recusa(o, i, "nome com letra disfarçada ou invisível");
    aceitos.push({ item: i, original: o, nome: d.nome, percentual: d.percent, data, hora, dica: d.ajudaIA, codigo: d.codigo, foto: T._foto(o.foto) });
  });
  // Do melhor para o pior: assim, de cada pessoa (ou código) fica só o melhor certificado
  aceitos.sort((a, b) => b.percentual - a.percentual || a.dica - b.dica || (a.data + a.hora < b.data + b.hora ? -1 : a.data + a.hora > b.data + b.hora ? 1 : a.item - b.item));
  const vistos = new Set(), pessoas = [];
  for (const p of aceitos) {
    const nome = "n" + chave(p.nome), cod = "c" + p.codigo;
    if (vistos.has(nome) || vistos.has(cod)) { recusa(p.original, p.item, "repetido: vale só o melhor certificado de cada pessoa"); continue; }
    vistos.add(nome).add(cod); pessoas.push(p);
  }
  recusados.sort((a, b) => a.item - b.item);
  return { pessoas, recusados, ordem: T._ordenar(pessoas), periodo: T._periodo(semana), ano: T._semana(semana).fim.getFullYear() };
}
const linha = p => `{ nome: ${JSON.stringify(p.nome)}, percentual: ${p.percentual}, data: "${p.data}", hora: "${p.hora}", dica: ${p.dica}${p.foto ? `, foto: "${p.foto}"` : ""} },`;

/* Página local: a arte e as fontes vão embutidas, porque um arquivo aberto do disco não pode ler os pixels de outro */
function paginaDourada(p, faixa) {
  const embute = (f, tipo) => `data:${tipo};base64,` + fs.readFileSync(path.join(root, f)).toString("base64");
  const js = f => pathToFileURL(path.join(root, "js", f)).href;
  const fontes = [["Inter", "inter", [400, 500, 600, 700]], ["JetBrains Mono", "jbmono", [700]]].flatMap(([nome, arq, pesos]) => pesos.map(w => `@font-face { font-family: "${nome}"; font-weight: ${w}; src: url(${embute(`vendor/fonts/${arq}-${w}.woff2`, "font/woff2")}) format("woff2"); }`)).join("\n");
  const dados = JSON.stringify({ nome: p.nome, percent: p.percentual, quando: `${p.data}T${p.hora}:00`, ajudaIA: p.dica, codigo: p.codigo, faixa }).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Certificado Top 1 da semana</title>
<style>
${fontes}
body { margin: 24px; font-family: Inter, sans-serif; background: #fdf8e8; color: #33230a; }
canvas { display: block; width: 100%; max-width: 1000px; height: auto; margin-top: 16px; }
</style></head><body>
<a id="baixar">Preparando a imagem…</a><canvas id="tela"></canvas>
<script src="${js("academia.js")}"></script>
<script src="${js("academia-certificado.js")}"></script>
<script>
(async () => {
  const p = ${dados}, C = ISCA.academia.certificado, a = document.getElementById("baixar"), tela = document.getElementById("tela");
  const d = { nome: p.nome, percent: p.percent, concluidoEm: new Date(p.quando), ajudaIA: p.ajudaIA, codigo: p.codigo, modulos: [], segundaVia: true, topSemana: p.faixa };
  const base = new Image(); base.src = "${embute("assets/academia/certificado-base.webp", "image/webp")}";
  await Promise.all([base.decode(), ...[400, 500, 600, 700].map(w => document.fonts.load(w + " 40px Inter"))]);
  C.desenhar(tela, d, { base }, "dourado");
  tela.toBlob(b => { a.href = URL.createObjectURL(b); a.download = C._nomeArquivo(d.nome, d.concluidoEm, false, "top-1-da-semana"); a.textContent = "Baixar o certificado dourado (PNG)"; }, "image/png");
})().catch(e => { document.getElementById("baixar").textContent = "Não deu certo: " + e.message; });
</script></body></html>
`;
}

/* Textos prontos para o LinkedIn: o anúncio do autor e uma sugestão para quem ganhou */
const SITE = "https://kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING/", virgula = n => String(n).replace(".", ",");
function textosDoPost(linhas) {
  const primeiros = linhas.filter(x => x.lugar === 1), outros = linhas.filter(x => x.lugar > 1).slice(0, 5 - Math.min(5, primeiros.length)), junta = l => l.map(x => "@" + x.nome).join(", ").replace(/, ([^,]*)$/, " e $1"), n = virgula(primeiros[0].nota);
  return {
    autor: ["Saiu o Top da semana da Academia ISCA!",
      `Parabéns, ${junta(primeiros)}, ${primeiros.length > 1 ? "que dividiram o" : "que ficou em"} 1º lugar com ${n}%.` + (outros.length ? ` E parabéns também a ${junta(outros)}.` : ""),
      "Quer aparecer na próxima semana? Faça a trilha, baixe o seu certificado e me mande por mensagem: " + SITE, "#SegurançaDigital #Phishing #ISCA #TopDaSemana"].join("\n\n"),
    ganhou: ["Fiquei em 1º lugar no Top da semana da Academia ISCA!",
      `Fechei a trilha com ${n}% de aproveitamento, reconhecendo golpes por e-mail, SMS, ligação e Wi-Fi.`,
      "Agradeço ao ISCA pelo treino e pelo reconhecimento. Foram casos fictícios, mas o que aprendi serve para todo dia.",
      "Quer tentar também? Roda no navegador, e nada é salvo: " + SITE, "Projeto criado por @Kaio Zunarelli Tramario", "#SegurançaDigital #Phishing #ISCA #TopDaSemana"].join("\n\n")
  };
}
/* Página local com a imagem do Top (1080 × 1350) e os textos */
function paginaPost(linhas, faixa) {
  const { T } = carregar(), embute = (f, tipo) => `data:${tipo};base64,` + fs.readFileSync(path.join(root, f)).toString("base64");
  const l = linhas.slice(0, 5).map(x => ({ nome: x.nome, nota: virgula(x.nota) + "%", lugar: x.lugar, ini: T._iniciais(x.nome), foto: x.foto && fs.existsSync(path.join(root, x.foto)) ? embute(x.foto, "image/webp") : "" }));
  const seguro = o => JSON.stringify(o).replace(/</g, "\\u003c"), html = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;"), tx = textosDoPost(linhas);
  const fontes = [400, 500, 600, 700].map(w => `@font-face { font-family: Inter; font-weight: ${w}; src: url(${embute(`vendor/fonts/inter-${w}.woff2`, "font/woff2")}) format("woff2"); }`).join("\n");
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Post do Top da semana</title>
<style>
${fontes}
body { margin: 24px; max-width: 760px; font: 16px/1.5 Inter, sans-serif; background: #f3f8fc; color: #0b2237; }
canvas { display: block; width: 100%; max-width: 540px; height: auto; margin: 16px 0; }
textarea { width: 100%; box-sizing: border-box; font: inherit; padding: 12px; }
</style></head><body>
<h1>Post do Top da semana</h1>
<a id="baixar">Preparando a imagem…</a><canvas id="tela" width="1080" height="1350"></canvas>
<h2>Seu texto</h2><textarea rows="12" readonly>${html(tx.autor)}</textarea>
<h2>Sugestão para quem ficou em 1º</h2><textarea rows="15" readonly>${html(tx.ganhou)}</textarea>
<p>No LinkedIn, para marcar alguém de verdade, digite @ e escolha a pessoa na lista.</p>
<script>
(async () => {
  const l = ${seguro(l)}, faixa = ${seguro(faixa)}, a = document.getElementById("baixar"), tela = document.getElementById("tela"), g = tela.getContext("2d");
  const abre = async s => { const i = new Image(); i.src = s; await i.decode(); return i; };
  const [fundo, logo, tico] = await Promise.all([${seguro(embute("assets/oceano/fundo.webp", "image/webp"))}, ${seguro(embute("assets/personagens/logo.webp", "image/webp"))}, ${seguro(embute("assets/personagens/tico-feliz.webp", "image/webp"))}].map(abre));
  const fotos = await Promise.all(l.map(p => p.foto ? abre(p.foto) : null));
  await Promise.all([400, 500, 600, 700].map(w => document.fonts.load(w + " 40px Inter")));
  const cobre = (im, x, y, w, h) => { const e = Math.max(w / im.width, h / im.height), sw = w / e, sh = h / e; g.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, x, y, w, h); };
  const escreve = (t, x, y, peso, px, cor, larg, lado) => { g.fillStyle = cor; g.textAlign = lado || "left"; do g.font = peso + " " + px + "px Inter"; while (larg && g.measureText(t).width > larg && --px > 20); while (larg && g.measureText(t).width > larg) t = t.replace(/.…?$/u, "…"); g.fillText(t, x, y); };
  const caixa = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  cobre(fundo, 0, 0, 1080, 1350);
  let d = g.createLinearGradient(0, 0, 0, 1350); d.addColorStop(0, "rgba(4,36,90,.8)"); d.addColorStop(1, "rgba(2,26,69,.88)"); g.fillStyle = d; g.fillRect(0, 0, 1080, 1350);
  g.drawImage(logo, 60, 54, 76 * logo.width / logo.height, 76);
  escreve("ISCA", 150, 94, 700, 38, "#fff"); escreve("Detector local de phishing", 150, 124, 500, 21, "#9fdcff");
  escreve("Top da semana", 58, 248, 700, 88, "#fff"); escreve("Academia ISCA · " + faixa, 60, 304, 400, 32, "#bfe6ff", 960);
  let y = 345;
  l.forEach((p, i) => {
    const um = p.lugar === 1 && i === 0, h = um ? 216 : 126, r = um ? 76 : 45, nx = um ? 138 : 125, fx = um ? 286 : 230, m = y + h / 2, ouro = p.lugar === 1;
    caixa(62, y, 956, h, 28);
    if (ouro) { d = g.createLinearGradient(62, y, 1018, y + h); d.addColorStop(0, "#8a6512"); d.addColorStop(1, "#5a4310"); g.fillStyle = d; g.strokeStyle = "#f3cf6b"; g.lineWidth = 4; } else { g.fillStyle = "rgba(11,58,125,.9)"; g.strokeStyle = "#3d8fd6"; g.lineWidth = 2; }
    g.fill(); g.stroke();
    const medalha = { 1: ["#fbe7a3", "#d9a22c", "#4a3405"], 2: ["#f3f7fb", "#aebccb", "#22364a"], 3: ["#e9ae7f", "#b4693a", "#3b1d08"] }[p.lugar], rn = um ? 44 : 33;
    g.beginPath(); g.arc(nx, m, rn, 0, 7);
    if (medalha) { d = g.createLinearGradient(0, m - rn, 0, m + rn); d.addColorStop(0, medalha[0]); d.addColorStop(1, medalha[1]); g.fillStyle = d; g.fill(); } else { g.strokeStyle = "#6db8ef"; g.lineWidth = 2; g.stroke(); }
    escreve(p.lugar + "º", nx, m + (um ? 13 : 10), 700, um ? 38 : 28, medalha ? medalha[2] : "#fff", 0, "center");
    g.save(); g.beginPath(); g.arc(fx, m, r, 0, 7); g.clip(); g.fillStyle = "#1c6fb8"; g.fillRect(fx - r, m - r, r * 2, r * 2);
    if (fotos[i]) cobre(fotos[i], fx - r, m - r, r * 2, r * 2); g.restore();
    if (!fotos[i]) escreve(p.ini, fx, m + r * 0.27, 700, r * 0.75, "#fff", 0, "center");
    g.beginPath(); g.arc(fx, m, r, 0, 7); g.strokeStyle = ouro ? "#f3cf6b" : "#9fd4f7"; g.lineWidth = um ? 6 : 3; g.stroke();
    g.font = "700 " + (um ? 62 : 42) + "px Inter"; const x0 = fx + r + 27, larg = 984 - g.measureText(p.nota).width - 28 - x0;
    escreve(p.nota, 984, m + (um ? 22 : 15), 700, um ? 62 : 42, ouro ? "#ffe39a" : "#fff", 0, "right");
    escreve(p.nome, x0, m + (um ? 4 : 13), um ? 700 : 600, um ? 54 : 38, "#fff", larg);
    if (um) escreve("Primeiro lugar da semana", x0, m + 44, 600, 26, "#ffe39a", larg);
    y += h + 16;
  });
  escreve("Parabéns a todos!", 60, 1244, 700, 34, "#fff"); escreve("Treine de graça e apareça aqui também.", 60, 1288, 400, 28, "#fff");
  g.drawImage(tico, 1036 - 170 * tico.width / tico.height, 1146, 170 * tico.width / tico.height, 170);
  tela.toBlob(b => { a.href = URL.createObjectURL(b); a.download = "isca-top-da-semana.png"; a.textContent = "Baixar a imagem do Top (PNG)"; }, "image/png");
})().catch(e => { document.getElementById("baixar").textContent = "Não deu certo: " + e.message; });
</script></body></html>
`;
}

function principal(args) {
  const opc = n => { const i = args.indexOf(n); if (i < 0) return null; const [, v] = args.splice(i, 2); if (!v || v.startsWith("--")) throw new Error(`Falta o valor de ${n}`); return v; };
  const sem = opc("--semana"), saida = opc("--dourado"), post = opc("--post"), arq = args[0];
  if (!arq || args.length !== 1) throw new Error("Uso: node tools/top-semana.js certificados.json [--semana AAAA-MM-DD] [--dourado pagina.html] [--post pagina.html]");
  const semana = sem ? carregar().T._dia(sem) : new Date();
  if (!semana) throw new Error("--semana precisa ser uma data AAAA-MM-DD");
  for (const s of [saida, post].filter(Boolean)) { // a página leva nome de gente: nunca dentro do repositório público
    const rel = path.relative(root, path.resolve(s));
    if (!rel.startsWith("..") && !path.isAbsolute(rel)) throw new Error("Salve a página fora da pasta do projeto: ela tem nome de gente.");
  }
  const r = apurar(JSON.parse(fs.readFileSync(arq, "utf8").replace(/^\uFEFF/, "")), { semana });
  console.log(`Semana de ${r.periodo} de ${r.ano}: ${r.pessoas.length} aceito(s), ${r.recusados.length} recusado(s).`);
  r.recusados.forEach(x => console.log(`  RECUSADO nº ${x.item}, ${x.nome}: ${x.motivo}`));
  if (r.pessoas.length) {
    console.log("\nComo fica na tela:");
    r.ordem.linhas.forEach(x => console.log(`  ${x.lugar}º ${x.nome}: ${String(x.nota).replace(".", ",")}%`));
    console.log('\nPara colar em "pessoas", no js/top-semana.js:');
    r.pessoas.slice(0, 10).forEach(p => console.log("      " + linha(p)));
    if (r.pessoas.length > 10) console.log("  (só os 10 primeiros)");
  }
  if (saida) {
    if (!r.pessoas.length) throw new Error("Sem ninguém aceito, não há certificado dourado.");
    if (r.ordem.linhas[1] && r.ordem.linhas[1].lugar === 1) throw new Error("Há empate no 1º lugar que os dados não resolvem: a página dourada não foi criada.");
    fs.writeFileSync(saida, paginaDourada(r.pessoas[0], `${r.periodo} de ${r.ano}`));
    console.log(`\nCertificado dourado: abra ${path.resolve(saida)} no navegador e clique em Baixar.`);
  }
  if (post) {
    if (!r.pessoas.length) throw new Error("Sem ninguém aceito, não há post.");
    fs.writeFileSync(post, paginaPost(r.ordem.linhas, `${r.periodo} de ${r.ano}`));
    console.log(`\nPost do Top: abra ${path.resolve(post)} no navegador.`);
  }
}
module.exports = { apurar, linha, paginaDourada, paginaPost, textosDoPost, carregar };
if (require.main === module) { try { principal(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); } }
