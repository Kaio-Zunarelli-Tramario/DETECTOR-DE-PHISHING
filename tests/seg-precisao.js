/* Precisão do motor: a mesma ideia de golpe contada com outras palavras, os parecidos de verdade e o tempo.
   Mensagens fictícias, escritas para este teste. Uso: node tests/seg-precisao.js [-v] */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ctx = { console, URL, atob }; ctx.window = ctx; vm.createContext(ctx);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js"].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8"), ctx, { filename: f }));
const E = ctx.ISCA.engine, CORPUS = ctx.ISCA.CORPUS, V = process.argv.includes("-v");
let falhas = 0;
const ver = (n, ok, d) => { if (!ok) falhas++; if (!ok || V) console.log((ok ? "✓ " : "✗ ") + n + (d ? " → " + d : "")); };
// Vale o melhor de 3: o computador pode estar ocupado com outra coisa
const tempo = (max, fn) => { let m = Infinity; for (let i = 0; i < 3 && m > max; i++) { const t = Date.now(); fn(); m = Math.min(m, Date.now() - t); } return m; };
const diz = r => r.percent + "% [" + r.signals.map(s => s.id) + "]";

/* 1. Golpes: pedido + desculpa + pressa, segredo ou outra conta */
[
  ["pagamento para outra pessoa", "Bom dia, aqui é da pousada. O sistema do hotel caiu, então a diária de 380 precisa ir hoje para a chave da minha sócia"],
  ["taxa antes de entregar", "Você foi aprovado para a vaga de estoquista! Para garantir o uniforme, pague 75 ainda hoje. O valor volta no primeiro salário"],
  ["repete o código", "Mandei um código por engano para o seu celular. Pode me passar os seis números que chegaram?"],
  ["parente com número novo", "Vó, troquei de número. Preciso pagar o mecânico agora, me empresta 540? Te devolvo amanhã"],
  ["recado de parente", "Dona Célia, seu genro furou o pneu e pediu para a senhora adiantar o guincho, 280, nesta chave aqui"],
  ["devolver em outra conta", "O Pix que eu te mandei caiu dobrado. Devolve a metade neste outro número, por favor, é urgente"],
  ["remédio do internado", "Aqui é do hospital. O convênio negou o exame do seu pai e o laboratório cobra 890 agora para liberar"]
].forEach(([n, body]) => { const r = E.analyze({ body }); ver("golpe: " + n, r.percent >= 50, diz(r)); });

/* 2. Parecidos de verdade: quase as mesmas palavras, sem a armadilha */
[
  ["mãe pede Pix comum", "Filho, faz o pix da feira pra mim? Deu 64, é a mesma chave de sempre"],
  ["amigos dividem a conta", "O rodízio deu 71 pra cada. Quem puder me manda até domingo, sem pressa"],
  ["RH com prazo", "Entregue a cópia do comprovante de residência no RH até sexta, das 8h às 17h"],
  ["cobrança real", "A mensalidade de janeiro vence no dia 10. O boleto é o mesmo de sempre, no aplicativo da escola"],
  ["aviso contra golpe", "Atenção, moradores: tem gente se passando pelo síndico e pedindo Pix. Não paguem, confirmem na portaria"],
  ["vaga sem custo", "Você foi aprovado para a vaga de estoquista! O uniforme é por nossa conta. Traga a carteira de trabalho na segunda"],
  ["parente troca de número", "Vó, troquei de número. Anota aí, depois te ligo por vídeo para você ver a bebê"],
  ["dica de chave Pix", "Você pode cadastrar uma nova chave Pix no aplicativo quando quiser. Nenhuma ação é necessária"]
].forEach(([n, body]) => { const r = E.analyze({ body }); ver("legítima: " + n, r.percent < 50, diz(r)); });

/* 3. A IA generaliza: 5 rodadas, cada uma aprende sem ver a parte em que é testada */
{
  let g = 0, G = 0, l = 0, L = 0;
  for (let k = 0; k < 5; k++) {
    const ai = E.buildAI(CORPUS.filter((_, i) => i % 5 !== k));
    CORPUS.forEach((r, i) => { if (i % 5 !== k) return; const m = ai.nota(r[0]); if (r[1]) { G++; if (m >= 0.5) g++; } else { L++; if (m >= 0.5) l++; } });
  }
  ver("IA em textos que não viu", g / G >= 0.88 && l / L <= 0.12, `golpes ${(100 * g / G).toFixed(1)}%, legítimas acusadas ${(100 * l / L).toFixed(1)}%`);
}

/* 4. Tempo */
{ const ms = tempo(600, () => E.buildAI(CORPUS)); ver("treino da IA até 600 ms", ms <= 600, ms + " ms, " + CORPUS.length + " exemplos"); }
{
  const N = 120000, rep = s => s.repeat(Math.ceil(N / s.length)).slice(0, N);
  ["1.", "paga ", "pague a taxa antes ", "seu marido pediu ", "reserva de metade ", "devolve neste ", "numero do verso ", "ligue ", "me passa o codigo ", "troca a conta ", "nao mudamos ", "o convenio nega ", "senha so ", "qr do banco "].forEach(s => {
    const ms = tempo(3000, () => E.analyze({ body: rep(s) })); ver("120 mil letras de “" + s.trim() + "”", ms <= 3000, ms + " ms");
  });
}
console.log(falhas ? `\n${falhas} falha(s) na precisão.` : "Precisão: tudo certo.");
process.exit(falhas ? 1 : 0);
