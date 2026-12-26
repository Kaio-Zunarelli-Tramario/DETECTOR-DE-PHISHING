/* ISCA · Contas da "Gravar rolagem" (js/capturar.js)
   Enquanto a pessoa rola o e-mail, só a mensagem se mexe: marcadores, menus e barra do topo ficam parados.
   Aqui o ISCA descobre a área que mexeu, quanto ela andou entre dois quadros e como juntar os pedaços.
   Cada quadro vira uma "assinatura": tons de cinza com COL colunas e todas as linhas. Só contas, sem tela nem rede. */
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
    const passo = max(1, alt / 150 | 0), top = [];
    for (let d = -(alt - folga); d <= alt - folga; d++) {
      const v = nota(d, min(passo, max(1, (alt - abs(d)) / 40 | 0))) + 0.05 * abs(d) / alt;
      if (top.length < 12 || v < top[top.length - 1].v) { top.push({ d, v }); top.sort((m, n) => m.v - n.v); if (top.length > 12) top.pop(); }
    }
    let bom = null;
    for (const t of top) { const puro = nota(t.d, 1), v = puro + 0.05 * abs(t.d) / alt; if (!bom || v < bom.v) bom = { d: t.d, v, puro }; }
    if (!bom || bom.puro > 0.45) return null;
    return bom.d;
  }
  /* Junta os quadros: cada faixa diz de que quadro sai, de que linha, quantas linhas e onde entra na imagem final.
     Rolar para cima também vale. "faltou": rolou depressa demais e pode ter ficado um pedaço sem ler. */
  async function costura(q, respirar) { // respirar: pausa entre as contas, para a página não travar
    const ar = areaQueMexe(q); if (!ar) return null;
    const alt = ar.y1 - ar.y0 + 1, faixas = [{ i: 0, de: ar.y0, n: alt, em: 0 }];
    let pos = 0, topo = 0, base = alt, faltou = false;
    for (let i = 1; i < q.length; i++) {
      if (respirar) await respirar();
      const d = andou(q[i - 1], q[i], ar);
      if (d === null) { if (mudou(q[i - 1], q[i]) < 0.01) continue; faltou = true; pos = base + 24; } else pos += d;
      if (pos + alt > base) { const de = max(0, base - pos); faixas.push({ i, de: ar.y0 + de, n: alt - de, em: pos + de }); base = pos + alt; }
      if (pos < topo) { const n = min(alt, topo - pos); faixas.push({ i, de: ar.y0, n, em: pos }); topo = pos; }
    }
    faixas.forEach(f => { f.em -= topo; });
    return { area: ar, faixas, altura: base - topo, faltou };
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
  K.rolagem = { COL, assinatura, mudou, areaQueMexe, andou, costura, cortes };
})(window.ISCA = window.ISCA || {});
