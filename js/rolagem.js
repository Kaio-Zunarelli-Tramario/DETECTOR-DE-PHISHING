/* ISCA · Contas da "Gravar rolagem" (js/capturar.js)
   Enquanto a pessoa rola o e-mail, só a mensagem se mexe: marcadores, menus e barra do topo ficam parados.
   Aqui o ISCA descobre a área que mexeu, quanto ela andou entre dois quadros e como juntar os pedaços.
   Cada quadro vira uma "assinatura": tons de cinza com COL colunas e todas as linhas. Só contas, sem tela nem rede.
   Mora aqui também a preparação do print para a leitura (fundoBranco), usada por js/app.js. */
(function (K) {
  "use strict";
  const { abs, max, min, floor } = Math; // nomes curtos: a conta roda milhões de vezes
  const COL = 96, DIF = 7; // DIF: diferença de cinza que conta como mudança

  // Pontos RGBA de uma imagem com COL de largura -> assinatura
  function assinatura(rgba, altura) {
    const s = new Uint8Array(COL * altura);
    for (let i = 0, j = 0; i < s.length; i++, j += 4) s[i] = (rgba[j] * 299 + rgba[j + 1] * 587 + rgba[j + 2] * 114) / 1000;
    return { h: altura, s };
  }
  // Quanto da tela mudou entre dois quadros (0 a 1)
  function mudou(a, b) {
    if (a.h !== b.h) return 1;
    let n = 0, t = 0;
    for (let i = 0; i < a.s.length; i += 3) { t++; if (abs(a.s[i] - b.s[i]) > DIF) n++; }
    return n / t;
  }
  // Área que se mexeu ao longo dos quadros: { x0, x1 (colunas), y0, y1 (linhas) }, com o fim incluído; null se quase nada mexeu
  function areaQueMexe(q) {
    if (q.length < 2) return null;
    const h = q[0].h, col = new Uint32Array(COL), pares = q.length - 1;
    for (let k = 1; k < q.length; k++) {
      const a = q[k - 1].s, b = q[k].s;
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < COL; x++, i++) if (abs(a[i] - b[i]) > DIF) col[x]++;
    }
    const maior = max(...col); if (maior < h * 0.03) return null;
    // Faixa de colunas vizinhas que mexeram de verdade (aceita até 4 colunas quietas no meio); fica a que mais mexeu
    const viva = x => col[x] >= maior * 0.08; let melhor = null, ini = -1, fim = -1, soma = 0;
    const fecha = () => { if (ini >= 0 && (!melhor || soma > melhor.soma)) melhor = { x0: ini, x1: fim, soma }; ini = -1; soma = 0; };
    for (let x = 0; x < COL; x++) { if (viva(x)) { if (ini >= 0 && x - fim > 5) fecha(); if (ini < 0) ini = x; fim = x; soma += col[x]; } }
    fecha(); if (!melhor || melhor.x1 - melhor.x0 < 5) return null;
    const lin = new Uint16Array(h);
    for (let k = 1; k < q.length; k++) for (let y = 0; y < h; y++) {
      const a = q[k - 1].s, b = q[k].s; let n = 0;
      for (let x = melhor.x0; x <= melhor.x1; x++) if (abs(a[y * COL + x] - b[y * COL + x]) > DIF) n++;
      if (n >= 2) lin[y]++;
    }
    const piso = max(1, floor(pares * 0.15)); let y0 = -1, y1 = -1;
    for (let y = 0; y < h; y++) if (lin[y] >= piso) { if (y0 < 0) y0 = y; y1 = y; }
    return y0 < 0 || y1 - y0 < h * 0.1 ? null : { x0: melhor.x0, x1: melhor.x1, y0, y1 };
  }
  // Quantas linhas a mensagem andou de "a" para "b" (positivo: rolou para baixo). null se não dá para saber.
  function andou(a, b, ar) {
    const alt = ar.y1 - ar.y0 + 1, larg = ar.x1 - ar.x0 + 1, G = min(16, larg);
    const resumo = q => { // G grupos de colunas: a conta fica leve e continua distinguindo as linhas
      const r = new Float32Array(alt * G), n = new Float32Array(G);
      for (let x = 0; x < larg; x++) n[x * G / larg | 0]++;
      for (let y = 0; y < alt; y++) for (let x = 0; x < larg; x++) { const g = x * G / larg | 0; r[y * G + g] += q.s[(ar.y0 + y) * COL + ar.x0 + x] / n[g]; }
      return r;
    };
    const A = resumo(a), B = resumo(b), folga = max(24, alt * 0.12 | 0);
    let fundo = 0; { const c = new Uint32Array(256); for (let i = 0; i < A.length; i++) c[A[i] | 0]++; fundo = c.indexOf(max(...c)); }
    const nota = (d, passo) => { // diferença média entre os dois quadros, comparada com quanto há escrito ali
      let dif = 0, tinta = 0, n = 0;
      for (let y = max(0, -d); y < alt && y + d < alt; y += passo) for (let g = 0; g < G; g++) { const p = A[(y + d) * G + g], q = B[y * G + g]; dif += abs(p - q); tinta += abs(p - fundo) + abs(q - fundo); n++; }
      return n && tinta / n > 1 ? 2 * dif / tinta : 9; // tudo em branco não prova nada
    };
    // Primeiro uma conta rápida, com poucas linhas, em todos os deslocamentos; depois a conta inteira só nos melhores
    const passo = max(1, alt / 150 | 0), top = [], todas = [];
    for (let d = -(alt - folga); d <= alt - folga; d++) {
      const v = nota(d, min(passo, max(1, (alt - abs(d)) / 40 | 0))) + 0.05 * abs(d) / alt;
      todas.push(v); if (top.length < 12 || v < top[top.length - 1].v) { top.push({ d, v }); top.sort((m, n) => m.v - n.v); if (top.length > 12) top.pop(); }
    }
    let bom = null;
    for (const t of top) { const puro = nota(t.d, 1), v = puro + 0.05 * abs(t.d) / alt; if (!bom || v < bom.v) bom = { d: t.d, v, puro }; }
    // O encaixe certo fica muito abaixo dos errados. Quando rolou mais que uma tela, nenhum encaixa: o melhor é só o menos ruim
    // (página escura no meio de fundo claro parece "igual" em qualquer altura), e aceitar isso escondia o pedaço pulado
    if (bom) bom.med = todas.sort((m, n) => m - n)[todas.length >> 1];
    if (!bom || bom.puro > 0.45 || bom.puro > 0.12 && bom.puro > bom.med * 0.15) return null;
    return bom.d;
  }
  // O assunto e o remetente ficam mais para a esquerda que o corpo e mexem pouca coisa: ficavam de fora, sem aviso. Coluna que anda
  // junto com a mensagem também é mensagem; menu parado e marcador que muda de cor não andam.
  function alarga(ar, pares) {
    const anda = x => {
      let parado = 0, junto = 0;
      for (const [a, b, d] of pares) for (let y = max(ar.y0, ar.y0 - d); y <= min(ar.y1, ar.y1 - d); y++) { const v = b.s[y * COL + x]; parado += abs(a.s[y * COL + x] - v); junto += abs(a.s[(y + d) * COL + x] - v); }
      return parado > 200 && junto < parado * 0.5;
    };
    const r = Object.assign({}, ar);
    for (let x = 0; x < ar.x0; x++) if (anda(x)) { r.x0 = x; break; }
    for (let x = COL - 1; x > ar.x1; x--) if (anda(x)) { r.x1 = x; break; }
    return r;
  }
  /* Junta os quadros: cada faixa diz de que quadro sai, de que linha, quantas linhas e onde entra na imagem final.
     Rolar para cima também vale. "faltou": rolou depressa demais e pode ter ficado um pedaço sem ler. */
  async function costura(q, respirar) { // respirar: pausa entre as contas, para a página não travar
    const ar = areaQueMexe(q); if (!ar) return null;
    const alt = ar.y1 - ar.y0 + 1, faixas = [{ i: 0, de: ar.y0, n: alt, em: 0 }];
    let pos = 0, topo = 0, base = alt, faltou = false, ref = 0; const pares = []; // ref: último quadro que encaixou
    for (let i = 1; i < q.length; i++) {
      if (respirar) await respirar();
      let d = andou(q[ref], q[i], ar);
      if (d === null) {
        if (mudou(q[ref], q[i]) < 0.01) continue;
        // Um quadro tremido no meio da rolagem não é pedaço pulado: se um dos próximos encaixa, usa ele
        for (let j = i + 1; j <= i + 3 && j < q.length && d === null; j++) { d = andou(q[ref], q[j], ar); if (d !== null) i = j; }
      }
      if (d === null) { faltou = true; pos = base + 24; } else { pos += d; if (abs(d) >= 8) pares.push([q[ref], q[i], d]); }
      ref = i;
      if (pos + alt > base) { const de = max(0, base - pos); faixas.push({ i, de: ar.y0 + de, n: alt - de, em: pos + de }); base = pos + alt; }
      if (pos < topo) { const n = min(alt, topo - pos); faixas.push({ i, de: ar.y0, n, em: pos }); topo = pos; }
    }
    faixas.forEach(f => { f.em -= topo; });
    return { area: alarga(ar, pares), faixas, altura: base - topo, faltou };
  }
  // Onde cortar uma imagem comprida para ler em partes: sempre numa linha em branco, para não partir uma frase
  function cortes(a, maximo = 1400) {
    const tinta = y => { let mn = 255, mx = 0; for (let x = 0; x < COL; x++) { const v = a.s[y * COL + x]; if (v < mn) mn = v; if (v > mx) mx = v; } return mx - mn; };
    const o = [0]; let y = 0;
    while (a.h - y > maximo * 1.15) {
      let bom = y + maximo, menor = 1e9;
      for (let k = y + maximo; k > y + maximo * 0.7; k--) { let t = 0; for (let j = -3; j <= 3; j++) t += tinta(min(a.h - 1, k + j)); if (t < menor) { menor = t; bom = k; } if (t < 8) break; }
      o.push(bom); y = bom;
    }
    o.push(a.h); return o;
  }
  /* Prepara o print para a leitura: todo fundo liso (página, faixa preta, botão colorido) vira branco e o que está
     escrito em cima vira escuro, cada pedaço comparado com o fundo dele. Assim um botão verde de letra branca e uma
     faixa preta são lidos na mesma passada que o resto da página, coisa que inverter a imagem inteira não resolve.
     Devolve os tons de cinza, ou null quando quase não há fundo liso (foto de papel, paisagem): aí vale o jeito comum. */
  async function fundoBranco(d, w, h, respirar) {
    const n = w * h, TOM = 3, DERIVA = 14, LADO = 14, FATIA = 256; // LADO: um fundo tem de caber um quadrado assim; traço de letra não cabe
    const cor = new Uint32Array(d.buffer, d.byteOffset, n); // a mesma cor é o caso comum: compara de uma vez
    const longe = (i, j) => { i *= 4; j *= 4; return max(abs(d[i] - d[j]), abs(d[i + 1] - d[j + 1]), abs(d[i + 2] - d[j + 2])); };
    // Vizinho parecido E parecido com o começo da mancha: sem isto, letra borrada ia clareando ponto a ponto até sumir no fundo
    const perto = (i, j, a, b) => cor[i] === cor[j] && a === b || longe(i, j) <= TOM && (cor[a] === cor[b] || longe(a, b) <= DERIVA);
    const pai = new Int32Array(n), raiz = i => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i; };
    for (let y = 0, i = 0; y < h; y++) {
      if (respirar && y % FATIA === 0) await respirar();
      for (let x = 0; x < w; x++, i++) {
        pai[i] = i; if (x) { const a = raiz(i - 1); if (cor[i] === cor[i - 1] || perto(i, i - 1, i, a)) pai[i] = a; }
        if (y && pai[i] !== pai[i - w]) { const a = raiz(i), b = raiz(i - w); if (a !== b && perto(i, i - w, a, b)) if (a < b) pai[b] = a; else pai[a] = b; }
      }
    }
    // Tamanho de cada mancha: pontos, largura, altura e o maior quadrado que cabe dentro
    const num = new Int32Array(n), pts = [0], x0 = [0], x1 = [0], y0 = [0], y1 = [0], quad = [0]; let sq = new Uint8Array(w), ant = new Uint8Array(w);
    for (let y = 0, i = 0; y < h; y++) {
      if (respirar && y % FATIA === 0) await respirar();
      for (let x = 0; x < w; x++, i++) {
        const r = raiz(i); let k = num[r];
        if (r === i) { k = num[i] = pts.length; pts.push(0); x0.push(x); x1.push(x); y0.push(y); y1.push(y); quad.push(0); } else num[i] = k;
        pts[k]++; if (x < x0[k]) x0[k] = x; if (x > x1[k]) x1[k] = x; y1[k] = y;
        const s = sq[x] = x && y && num[i - 1] === k && num[i - w] === k && num[i - w - 1] === k ? min(200, min(sq[x - 1], ant[x], ant[x - 1]) + 1) : 1;
        if (s > quad[k]) quad[k] = s;
      }
      const z = ant; ant = sq; sq = z;
    }
    const fundo = pts.map((p, k) => p >= 2500 && quad[k] >= LADO && x1[k] - x0[k] >= 50 && y1[k] - y0[k] >= 20);
    let liso = 0; pts.forEach((p, k) => { if (fundo[k]) liso += p; });
    if (liso < n * 0.5) return null;
    // Cada ponto que não é fundo aponta para o ponto de fundo mais perto (ida e volta pela imagem)
    const dono = pai, dist = new Uint16Array(n).fill(65000);
    for (let i = 0; i < n; i++) if (fundo[num[i]]) { dono[i] = i; dist[i] = 0; }
    const olha = (i, j, c) => { if (dist[j] + c < dist[i]) { dist[i] = dist[j] + c; dono[i] = dono[j]; } };
    for (let y = 0, i = 0; y < h; y++) {
      if (respirar && y % FATIA === 0) await respirar();
      for (let x = 0; x < w; x++, i++) if (dist[i]) { if (x) olha(i, i - 1, 2); if (y) { olha(i, i - w, 2); if (x) olha(i, i - w - 1, 3); if (x < w - 1) olha(i, i - w + 1, 3); } }
    }
    for (let y = h - 1, i = n - 1; y >= 0; y--) {
      if (respirar && y % FATIA === 0) await respirar();
      for (let x = w - 1; x >= 0; x--, i--) if (dist[i]) { if (x < w - 1) olha(i, i + 1, 2); if (y < h - 1) { olha(i, i + w, 2); if (x) olha(i, i + w - 1, 3); if (x < w - 1) olha(i, i + w + 1, 3); } }
    }
    // Diferença para o fundo, esticada em cada fundo: cinza claro em branco também fica escuro
    const dif = new Uint8Array(n), hist = fundo.map(f => f ? new Uint32Array(256) : null);
    for (let i = 0; i < n; i++) if (dist[i]) {
      const a = i * 4, b = dono[i] * 4, v = max(abs(d[a] - d[b]), abs(d[a + 1] - d[b + 1]), abs(d[a + 2] - d[b + 2]));
      dif[i] = v; if (v > 12) hist[num[dono[i]]][v]++;
    }
    const ganho = hist.map(q => { if (!q) return 1; let t = 0, s = 0, v = 255; for (const x of q) t += x; for (; v > 0; v--) { s += q[v]; if (s > t * 0.1) break; } return 235 / max(60, v); });
    const cinza = new Uint8ClampedArray(n);
    for (let i = 0; i < n; i++) cinza[i] = dist[i] ? 255 - dif[i] * ganho[num[dono[i]]] : 255;
    // Risco fino entre dois fundos é só a borda de um botão ou desenho: sai, para não virar letra solta
    const PERTO = 8, R = 3;
    for (let y = R; y < h - R; y++) for (let x = R, i = y * w + R; x < w - R; x++, i++) {
      if (!dist[i] && !dist[i + 1] && !dist[i + w]) { if (num[i] === num[i + 1] && num[i] === num[i + w]) continue; }
      else if (dist[i] > PERTO || dist[i + 1] > PERTO || dist[i + w] > PERTO) continue;
      const o = dono[i], k = num[o], m = num[dono[i + 1]] !== k ? dono[i + 1] : dono[i + w]; if (num[m] === k || longe(o, m) < 30) continue; // tons vizinhos de um degradê não têm borda
      for (let v = -R; v <= R; v++) cinza.fill(255, i + v * w - R, i + v * w + R + 1);
    }
    return { cinza, fundos: fundo.filter(Boolean).length };
  }
  /* Sobrou linha escrita que o leitor pulou (letra borrada, apagada)? Procura, fora das caixas lidas com segurança, faixas compridas
     e baixas em que o tom sobe e desce como letras ou como palavras borradas. Risco de tabela, barra lisa e desenho não contam, nem o
     que está dentro de uma foto: capa de disco e foto de produto viram riscos que não são texto da mensagem.
     caixas: [{ x0, y0, x1, y1 }] em pontos. Devolve as faixas que sobraram, em pontos ("curta": pouca coisa, não é aviso). */
  function faixasPuladas(cinza, w, h, caixas) {
    const Q = 8, cw = floor(w / Q), ch = floor(h / Q), cel = new Uint8Array(cw * ch);
    for (let y = 0; y < ch * Q; y++) for (let x = 0, i = y * w; x < cw * Q; x++, i++) if (cinza[i] < 215) cel[(y >> 3) * cw + (x >> 3)] = 1;
    const antes = cel.slice(); // antes de tirar o que foi lido
    for (const b of caixas) for (let y = max(0, floor(b.y0 / Q) - 1); y <= min(ch - 1, floor(b.y1 / Q) + 1); y++) for (let x = max(0, floor(b.x0 / Q) - 3); x <= min(cw - 1, floor(b.x1 / Q) + 3); x++) cel[y * cw + x] = 0;
    // Junta quadradinhos vizinhos (até 3 de distância na horizontal, que é o espaço entre palavras)
    const linhas = [], fotos = [], fila = [], soltas = [];
    for (let k = 0; k < cel.length; k++) {
      if (cel[k] !== 1) continue;
      let x0 = cw, x1 = 0, y0 = ch, y1 = 0, n = 0; cel[k] = 2; fila.push(k);
      while (fila.length) {
        const c = fila.pop(), x = c % cw, y = floor(c / cw); n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let b = max(0, y - 1); b <= min(ch - 1, y + 1); b++) for (let a = max(0, x - 3); a <= min(cw - 1, x + 3); a++) if (cel[b * cw + a] === 1) { cel[b * cw + a] = 2; fila.push(b * cw + a); }
      }
      const larg = x1 - x0 + 1, alt = y1 - y0 + 1;
      if (alt > 10 && larg > 10 && n > larg * alt * 0.35) { fotos.push({ x0, x1, y0, y1 }); continue; } // moldura vazia não é foto
      // Encostada, quase inteira, em tinta que a caixa de uma linha lida cobriu: é a beirada de uma foto. O que o corte da imagem
      // partiu ao meio também não conta: quase sempre é a ponta de uma foto
      const encosta = y => { let t = 0; if (y >= 0 && y < ch) for (let x = x0; x <= x1; x++) t += antes[y * cw + x]; return t > larg * 0.7; };
      if (alt >= 2 && alt <= 10 && y0 > 0 && y1 < ch - 1 && !(larg > 6 && (encosta(y0 - 1) || encosta(y1 + 1)))) soltas.push({ x0, x1, y0, y1 });
    }
    // Palavra borrada encolhe e fica longe da vizinha: pedaços na mesma altura, a até 6 quadradinhos, são a mesma linha
    soltas.sort((a, b) => a.x0 - b.x0); const faixas = [];
    for (const s of soltas) {
      const f = faixas.find(f => s.x0 - f.x1 <= 6 && min(f.y1, s.y1) - max(f.y0, s.y0) + 1 >= 0.6 * min(f.y1 - f.y0 + 1, s.y1 - s.y0 + 1) && max(f.y1, s.y1) - min(f.y0, s.y0) < 10);
      if (f) { f.x1 = max(f.x1, s.x1); f.y0 = min(f.y0, s.y0); f.y1 = max(f.y1, s.y1); } else faixas.push(s);
    }
    for (const { x0, x1, y0, y1 } of faixas) {
      const larg = x1 - x0 + 1, alt = y1 - y0 + 1;
      const curta = larg < 20 || larg < alt * 4; // texto de botão ("Ouvir agora"): vale tentar ler de novo, mas pode ser só um ícone
      if (larg < 10 || alt < 2 || alt > 10 || larg < alt * 2.5) continue;
      // Letras: na linha do meio, o tom sobe e desce muitas vezes
      let vezes = 0; for (const p of [0.35, 0.5, 0.65]) {
        const lin = floor((y0 + alt * p) * Q) * w; let ref = cinza[lin + x0 * Q], sobe = 0, n = 0;
        for (let x = x0 * Q; x < (x1 + 1) * Q; x++) { const v = cinza[lin + x]; if (sobe >= 0 && v > ref || sobe <= 0 && v < ref) { if (!sobe && abs(v - ref) < 25) continue; if (!sobe) sobe = v > ref ? 1 : -1; ref = v; } else if (abs(v - ref) >= 25) { sobe = -sobe; ref = v; n++; } }
        vezes = max(vezes, n);
      }
      // Letra nítida: uma subida ou descida a cada 24 pontos. Borrada: só dá para ver as palavras, e a linha precisa ser comprida
      if (vezes >= larg / 3 || !curta && larg >= 40 && larg >= alt * 8 && vezes >= max(6, larg / 20)) linhas.push({ x0, x1, y0, y1, curta });
    }
    return linhas.filter(l => !fotos.some(f => l.x0 >= f.x0 - 2 && l.x1 <= f.x1 + 2 && l.y0 >= f.y0 - 3 && l.y1 <= f.y1 + 3))
      .map(l => ({ x0: l.x0 * Q, y0: l.y0 * Q, x1: (l.x1 + 1) * Q, y1: (l.y1 + 1) * Q, curta: l.curta }));
  }
  const linhasPuladas = (...a) => faixasPuladas(...a).filter(f => !f.curta).length;
  K.rolagem = { COL, assinatura, mudou, areaQueMexe, andou, costura, cortes, fundoBranco, linhasPuladas, faixasPuladas };
})(window.ISCA = window.ISCA || {});
