/* Top da semana — ferramenta do dono (Node, sem dependências, não faz parte do site)

   Uso:  node tools/top-semana.js certificados.json [--semana AAAA-MM-DD] [--dourado pagina.html]

   certificados.json (guarde FORA do projeto: tem nome de gente), copiado do que está em cada imagem:
     [ { "nome": "Nome Inventado", "data": "2026-12-23", "hora": "14:32", "nota": "91,7", "codigo": "ABCD-1234", "dicaLumi": false } ]

   Confere cada código com a MESMA função do site (js/academia.js), recusa o que não bate, nota abaixo do
   mínimo, repetido, data futura e outra semana. Ordena com a mesma regra da tela (js/top-semana.js) e
   escreve as linhas para colar em "pessoas".
   --semana   qualquer dia da semana desejada (padrão: hoje)
   --dourado  cria uma página local que desenha e baixa o certificado dourado "Top 1 da semana"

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
    aceitos.push({ item: i, original: o, nome: d.nome, percentual: d.percent, data, hora, dica: d.ajudaIA, codigo: d.codigo });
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
const linha = p => `{ nome: ${JSON.stringify(p.nome)}, percentual: ${p.percentual}, data: "${p.data}", hora: "${p.hora}", dica: ${p.dica} },`;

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

function principal(args) {
  const opc = n => { const i = args.indexOf(n); if (i < 0) return null; const [, v] = args.splice(i, 2); if (!v || v.startsWith("--")) throw new Error(`Falta o valor de ${n}`); return v; };
  const sem = opc("--semana"), saida = opc("--dourado"), arq = args[0];
  if (!arq || args.length !== 1) throw new Error("Uso: node tools/top-semana.js certificados.json [--semana AAAA-MM-DD] [--dourado pagina.html]");
  const semana = sem ? carregar().T._dia(sem) : new Date();
  if (!semana) throw new Error("--semana precisa ser uma data AAAA-MM-DD");
  if (saida) { // a página leva o nome de uma pessoa: nunca dentro do repositório público
    const rel = path.relative(root, path.resolve(saida));
    if (!rel.startsWith("..") && !path.isAbsolute(rel)) throw new Error("Salve a página dourada fora da pasta do projeto: ela tem o nome da pessoa.");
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
}
module.exports = { apurar, linha, paginaDourada, carregar };
if (require.main === module) { try { principal(process.argv.slice(2)); } catch (e) { console.error(e.message); process.exit(1); } }
