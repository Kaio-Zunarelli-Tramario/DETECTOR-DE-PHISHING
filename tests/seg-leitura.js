/* Leitura de prints: a preparação da imagem (js/rolagem.js) e o que fazer com o texto lido (js/parsers.js).
   Uso: node tests/seg-leitura.js   (saída 1 se algo falhar). As imagens são pontos desenhados aqui; nada vem de print de verdade. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const c = { console, URL, Uint8Array, Uint16Array, Uint32Array, Int32Array, Uint8ClampedArray, Math }; c.window = c; vm.createContext(c);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js", "parsers.js", "rolagem.js"].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8"), c, { filename: f }));
const R = c.ISCA.rolagem, P = c.ISCA.parsers; let falhas = 0;
const confere = (n, ok, x = "") => { console.log((ok ? "✓ " : "✗ ") + n + (ok || x === "" ? "" : ": " + x)); if (!ok) falhas++; };
const L = 600, A = 400;
function tela(cor) { const d = new Uint8ClampedArray(L * A * 4); for (let i = 0; i < d.length; i += 4) { d[i] = cor[0]; d[i + 1] = cor[1]; d[i + 2] = cor[2]; d[i + 3] = 255; } return d; }
function caixa(d, x, y, w, h, cor) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { const k = (j * L + i) * 4; d[k] = cor[0]; d[k + 1] = cor[1]; d[k + 2] = cor[2]; } }
const letras = (d, x, y, n, cor) => { for (let i = 0; i < n; i++) caixa(d, x + i * 9, y, 3, 16, cor); }; // risquinhos no lugar das letras
const tom = (r, x, y) => r.cinza[y * L + x];

(async () => {
  // Página branca com faixa preta e, dentro dela, um botão verde: os três na mesma imagem
  const d = tela([255, 255, 255]);
  letras(d, 40, 30, 30, [40, 40, 40]); letras(d, 40, 60, 30, [150, 150, 150]);
  caixa(d, 100, 100, 400, 260, [0, 0, 0]); letras(d, 140, 130, 30, [255, 255, 255]); letras(d, 140, 160, 30, [255, 192, 67]);
  caixa(d, 140, 220, 180, 60, [31, 136, 61]); letras(d, 170, 242, 12, [255, 255, 255]);
  const r = await R.fundoBranco(d, L, A);
  confere("acha os três fundos", r && r.fundos === 3, r && r.fundos);
  if (r) {
    confere("página, faixa preta e botão viram branco", [[10, 10], [300, 340], [150, 230]].every(([x, y]) => tom(r, x, y) === 255));
    [["cinza-escuro no branco", 41, 38], ["cinza-claro no branco", 41, 68], ["branco no preto", 141, 138], ["amarelo no preto", 141, 168], ["branco no verde", 171, 250]]
      .forEach(([n, x, y]) => confere("letra fica escura: " + n, tom(r, x, y) < 150, tom(r, x, y)));
    let risco = 0; for (let y = 90; y < 370; y++) for (const x of [99, 100, 499, 500, 139, 319, 320]) if (y < 125 || y > 290) if (tom(r, x, y) < 200) risco++;
    confere("a borda entre dois fundos não vira risco", risco === 0, risco);
  }
  // Fundo em degradê conta como liso
  const g = tela([0, 0, 0]); for (let y = 0; y < A; y++) caixa(g, 0, y, L, 1, [20 + (y >> 2), 60 + (y >> 2), 150]); letras(g, 60, 180, 30, [255, 255, 255]);
  const rg = await R.fundoBranco(g, L, A);
  confere("degradê: fundo branco, letra escura", rg && tom(rg, 300, 20) === 255 && tom(rg, 61, 188) < 130);
  // Letra borrada: o tom muda aos poucos até o fundo, e mesmo assim não pode sumir
  const b = tela([255, 255, 255]); for (let y = 180; y < 210; y++) for (let x = 60; x < 500; x++) { const v = 255 - 90 * (0.5 + 0.5 * Math.sin((x - 60) / 4)) * Math.sin((y - 180) / 30 * Math.PI); caixa(b, x, y, 1, 1, [v, v, v]); }
  const rb = await R.fundoBranco(b, L, A);
  confere("letra borrada não some no fundo", rb && tom(rb, 66, 195) < 120, rb && tom(rb, 66, 195));
  confere("letra borrada não lida é percebida", rb && R.linhasPuladas(rb.cinza, L, A, []) === 1);
  // Linha que o leitor pulou
  if (r) {
    const lidas = [[38, 28, 312, 48], [38, 58, 312, 78], [138, 128, 412, 148], [138, 158, 412, 178], [168, 240, 280, 260]].map(([x0, y0, x1, y1]) => ({ x0, y0, x1, y1 }));
    confere("tudo lido: nada sobrou", R.linhasPuladas(r.cinza, L, A, lidas) === 0);
    confere("uma linha não lida é percebida", R.linhasPuladas(r.cinza, L, A, lidas.slice(1)) === 1, R.linhasPuladas(r.cinza, L, A, lidas.slice(1)));
    const t = new Uint8ClampedArray(L * A).fill(255); for (let y = 200; y < 203; y++) t.fill(60, y * L + 30, y * L + 560);
    confere("risco de tabela não é linha escrita", R.linhasPuladas(t, L, A, []) === 0);
  }
  // Rabisco dentro de foto não é texto perdido; linha borrada fora da foto é
  {
    let z = 11; const s = () => (z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, W = 1000, H = 700, g = new Uint8ClampedArray(W * H).fill(255);
    for (let y = 60; y < 360; y++) for (let x = 200; x < 800; x++) g[y * W + x] = s() * 230;
    confere("foto não conta como linha pulada", R.faixasPuladas(g, W, H, []).length === 0, JSON.stringify(R.faixasPuladas(g, W, H, [])));
    confere("beirada de foto ao lado de uma caixa lida também não", R.faixasPuladas(g, W, H, [{ x0: 200, y0: 60, x1: 800, y1: 310 }]).length === 0);
    for (let y = 500; y < 536; y++) for (let x = 100; x < 900; x++) { const p = (x - 100) % 100; if (p < 90) g[y * W + x] = 255 - 230 * Math.sin((y - 500) / 36 * Math.PI) * Math.sin(p / 90 * Math.PI); }
    const f = R.faixasPuladas(g, W, H, []); confere("linha borrada é percebida, com o lugar dela", f.length === 1 && !f[0].curta && f[0].y0 >= 490 && f[0].y1 <= 550, JSON.stringify(f));
    const b = new Uint8ClampedArray(W * H).fill(255); for (let y = 200; y < 230; y++) b.fill(20, y * W + 100, y * W + 900); confere("barra lisa não é linha escrita", R.faixasPuladas(b, W, H, []).length === 0);
  }
  // Foto cheia de ruído não tem fundo liso: devolve null e o ISCA usa o jeito comum
  let s = 7; const sorte = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, f = tela([0, 0, 0]);
  for (let i = 0; i < f.length; i += 4) { f[i] = sorte() * 255; f[i + 1] = sorte() * 255; f[i + 2] = sorte() * 255; }
  confere("foto com ruído: null", await R.fundoBranco(f, L, A) === null);
  confere("imagem de 1 ponto não quebra", await R.fundoBranco(new Uint8ClampedArray([9, 9, 9, 255]), 1, 1) === null);

  // O que o leitor entrega
  const li = (text, confidence) => ({ text, confidence });
  const t = P.textoDoOcr({ lines: [li("A sua entrega chega na quarta-feira.\n", 95), li("|\\ ~ RM 2. p2", 12), li("www.loja.example/pedido", 20)] });
  confere("linha de desenho sai, endereço mal lido fica", !/RM/.test(t.texto) && /www\.loja/.test(t.texto), t.texto);
  confere("texto seguro separado do resto", t.certo === "A sua entrega chega na quarta-feira." && t.confCerto === 95);
  confere("metade ilegível: parcial", P.textoDoOcr({ lines: [li("Linha lida com clareza", 95), li("lnha qve nao fo1 l1da bem", 45)] }).parcial === true);
  confere("tudo lido: não é parcial", P.textoDoOcr({ lines: [li("Linha lida com clareza", 95), li("Outra linha boa", 90)] }).parcial === false);
  const foto = P.textoDoOcr({ lines: [li("Volte a ouvir sem pausas e aproveite o plano da casa", 96), li(":\\  N    2 SA  «    x   Fi", 58), li("y  hr  - & 3 on o JN & Ss iy", 41), li("EA EAS TR   ge FT = SNE", 47)] });
  confere("rabisco de foto não vira dúvida nem entra no texto", !foto.duvida && !/SNE|JN/.test(foto.texto), JSON.stringify([foto.duvida, foto.texto]));
  confere("palavra mal lida é dúvida", P.textoDoOcr({ lines: [li("Linha lida com clareza aqui", 95), li("lnha qve nao foi lida bem agora", 45)] }).duvida === true);
  confere("sem linhas: usa o texto inteiro", P.textoDoOcr({ text: " oi ", confidence: 88 }).texto === "oi" && P.textoDoOcr(null).texto === "");

  // Aviso bem lido é aceito mesmo sem palavra de golpe
  const M = (x, n) => P.pareceMensagem(x, n).ok;
  confere("aviso de termos em inglês", M("Terms of service update\nOur updated terms will be effective March 3, 2027.\nRead the terms\nWe have updated our terms for your city.", 92));
  confere("aviso de sistema que falhou", M("[lua-dev/pescador] Verificar precisão e segurança workflow run\nVerificar precisão e segurança: All jobs have failed\nFailed in 3 minutes and 41 seconds", 90));
  confere("aviso curto de uma frase", M("Biblioteca do bairro\nO setor infantil abre mais cedo a partir da segunda semana de fevereiro.\nMais detalhes", 93));
  confere("tela de ajustes continua recusada", !M("Settings\nDisplay and brightness\nSound and vibration\nBattery\nStorage\nAbout this device", 95));
  confere("lixo com nota baixa continua recusado", !M("hoje 12345 online\nvoce sua codigo mensagem\nlll ii", 30));
  confere("texto vazio continua recusado", !M("", 95) && !M("x7 kk", 95));
  confere("ponto perdido dentro de < >", P.cleanOcr("Loja <pedidos@loja example>") === "Loja <pedidos@loja.example>" && P.cleanOcr("Loja <a@loja com br>") === "Loja <a@loja.com.br>");
  console.log(falhas ? `\n${falhas} falha(s)` : "\nLeitura de prints: tudo certo"); process.exit(falhas ? 1 : 0);
})();
