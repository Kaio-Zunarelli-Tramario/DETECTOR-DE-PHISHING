/* =====================================================================
   ISCA — Academia ISCA: certificado em imagem PNG
   Desenhado num <canvas> de 2000 × 1414 (proporção A4, deitado), no mesmo
   visual do laudo em PDF: faixa de "fundo do mar" com véu azul-marinho, marca
   do ISCA, título branco, destaque ciano neon, corpo branco de documento e
   rodapé com onda azul-marinho.

   O nome NUNCA é salvo, registrado ou posto em URL: ele é desenhado como texto
   (fillText), vai para o alt da prévia pela propriedade (não por innerHTML) e
   só entra no nome do arquivo como "slug" (sem acentos nem símbolos).
   Só imagens locais do próprio site (assets/); nada vem da rede.

   Funções puras para teste: _quebrarNome, _dataBR, _dataISO, _slug,
   _nomeArquivo, _codigoFmt, _textoLinkedIn, _textoAlt.
   ===================================================================== */
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const K = G.ISCA = G.ISCA || {};
  const A = K.academia = K.academia || {};
  const C = A.certificado = {};

  C.W = 2000; C.H = 1414;
  C.SITE = "https://kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING/";
  C.AVISO = "Certificado do ISCA: comprova a conclusão da trilha Academia ISCA. Não é certificação profissional de nenhuma empresa ou instituição.";
  C.TRILHA = "concluiu a trilha prática de reconhecimento de golpes digitais";

  const pad = n => String(n).padStart(2, "0");
  const fmt = p => (typeof A._fmt === "function" ? A._fmt(p) : String(p).replace(".", ","));

  /* "16 de dezembro de 2026, às 14:32" no horário local */
  C._dataBR = d => A._dataBR(d); // a mesma do código de conferência (js/academia.js)
  /* AAAA-MM-DD no horário local (para o nome do arquivo) */
  C._dataISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  /* Slug do nome: sem acentos, só a-z, 0-9 e hífen, até 40 caracteres */
  C._slug = nome => {
    const s = String(nome == null ? "" : nome).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
    return s || "participante";
  };
  C._nomeArquivo = (nome, d) => `certificado-academia-isca-${C._slug(nome)}-${C._dataISO(d)}.png`;
  /* "ABCD1234" -> "ABCD-1234" */
  C._codigoFmt = c => { const s = String(c == null ? "" : c).toUpperCase().replace(/[^0-9A-Z]/g, ""); return s.length === 8 ? s.slice(0, 4) + "-" + s.slice(4) : s; };

  /* Cabe o nome em até 2 linhas. medir(texto, tamanhoPx) devolve a largura.
     1 linha de o.max até o.min1; senão 2 linhas (quebra entre palavras, a mais
     equilibrada) de o.max2 até o.min2; senão (palavra enorme) corta por letras.
     Devolve { linhas: [..1 ou 2..], tamanho } */
  C._quebrarNome = (nome, larguraMax, medir, o) => {
    o = Object.assign({ max: 112, min1: 84, max2: 92, min2: 56, passo: 2 }, o);
    const t = String(nome == null ? "" : nome).replace(/\s+/g, " ").trim();
    for (let s = o.max; s >= o.min1; s -= o.passo) if (medir(t, s) <= larguraMax) return { linhas: [t], tamanho: s };
    const pal = t.split(" ");
    const duas = s => {
      let best = null;
      for (let i = 1; i < pal.length; i++) {
        const a = pal.slice(0, i).join(" "), b = pal.slice(i).join(" "), w = Math.max(medir(a, s), medir(b, s));
        if (!best || w < best.w) best = { linhas: [a, b], w };
      }
      return best;
    };
    for (let s = o.max2; s >= o.min2; s -= o.passo) { const b = duas(s); if (b && b.w <= larguraMax) return { linhas: b.linhas, tamanho: s }; }
    const cps = Array.from(t); // por "code point": nunca corta um emoji ao meio
    for (let s = o.min2; s >= 12; s -= o.passo) {
      let i = cps.length; while (i > 1 && medir(cps.slice(0, i).join(""), s) > larguraMax) i--;
      const a = cps.slice(0, i).join("").trim(), b = cps.slice(i).join("").trim();
      if (medir(b, s) <= larguraMax) return { linhas: b ? [a, b] : [a], tamanho: s };
    }
    return { linhas: [t], tamanho: 12 };
  };

  const listaMods = d => (d.modulos || []).map(m => `${m.nome} (${fmt(m.percent)}%)`).join(" · ");
  /* Sugestão de post para o LinkedIn: texto puro, sem nome, sem promessa de certificação oficial */
  C._textoLinkedIn = d => {
    const n = (d.modulos || []).length;
    return [
      `Concluí a trilha Academia ISCA, um treino prático para reconhecer golpes digitais, com ${fmt(d.percent)}% de aproveitamento.`,
      `Módulos: ${listaMods(d)}.`,
      `Foram ${n * 4} atividades com casos fictícios: grifar trechos suspeitos, inspecionar links, decidir o que fazer e pôr em ordem os passos de reação.`,
      "O certificado é do próprio ISCA: comprova a conclusão da trilha e não é certificação profissional de nenhuma empresa ou instituição.",
      `Quer treinar também? ${C.SITE} (roda no navegador, nada é salvo)`,
      "#SegurançaDigital #Phishing #GolpesDigitais"
    ].join("\n\n").replace(/[<>]/g, "");
  };
  /* Texto completo do certificado, para o alt da prévia */
  C._textoAlt = d => `Certificado de conclusão, Academia ISCA. Certificamos que ${d.nome} ${C.TRILHA}, com nota final de ${fmt(d.percent)}%. Módulos: ${listaMods(d)}. Concluída em ${C._dataBR(d.concluidoEm)}. Código de conferência: ${C._codigoFmt(d.codigo)}. ${C.AVISO} ${C.SITE} · 100% local · nada é salvo.`;

  /* ----------------------------- Desenho ----------------------------- */
  const FONTE = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const MONO = '"JetBrains Mono", ui-monospace, "Cascadia Code", Consolas, monospace';
  const COR = { ink: "#052a73", panel: "#0a46a0", neon: "#6fdcff", cyan: "#0a86da", text: "#082846", muted: "#466482", line: "#c8e4f5", soft: "#ecf8ff", ok: "#0a9a68", veu: "3, 27, 67" };

  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fonte(g, peso, px, fam) { g.font = `${peso} ${px}px ${fam || FONTE}`; }
  function espaco(g, px) { if ("letterSpacing" in g) g.letterSpacing = px + "px"; }
  function onda(g, x0, x1, y, amp, cor, ate) {
    g.fillStyle = cor; g.beginPath(); g.moveTo(x0, ate);
    for (let x = x0; x <= x1; x += 6) g.lineTo(x, y + Math.sin(x / 86) * amp);
    g.lineTo(x1, ate); g.closePath(); g.fill();
  }
  function bolhas(g, lista) {
    lista.forEach(([x, y, r]) => {
      g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, Math.max(2, r * 0.22), 0, Math.PI * 2); g.fill();
    });
  }
  /* Marca desenhada (se a imagem do logo não carregar): escudo ciano com o anzol */
  function marcaVetor(g, x, y, h) {
    const w = h * 0.86;
    const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, COR.neon); gr.addColorStop(1, COR.cyan);
    g.fillStyle = gr; g.beginPath();
    g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h * 0.16); g.lineTo(x + w, y + h * 0.5);
    g.quadraticCurveTo(x + w, y + h * 0.85, x + w / 2, y + h); g.quadraticCurveTo(x, y + h * 0.85, x, y + h * 0.5);
    g.lineTo(x, y + h * 0.16); g.closePath(); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = h * 0.07; g.lineCap = "round"; g.beginPath();
    g.moveTo(x + w * 0.58, y + h * 0.22); g.lineTo(x + w * 0.58, y + h * 0.62);
    g.arc(x + w * 0.45, y + h * 0.62, w * 0.13, 0, Math.PI * 0.95); g.stroke();
    g.beginPath(); g.arc(x + w * 0.58, y + h * 0.18, h * 0.05, 0, Math.PI * 2); g.stroke();
  }
  function centro(g, s, y, cx) { g.textAlign = "center"; g.fillText(s, cx == null ? C.W / 2 : cx, y); }
  function quebra(g, s, larg) {
    const out = []; let l = "";
    s.split(" ").forEach(p => { const t = l ? l + " " + p : p; if (g.measureText(t).width > larg && l) { out.push(l); l = p; } else l = t; });
    if (l) out.push(l);
    return out;
  }

  /* Desenha o certificado inteiro em canvas (2000 × 1414). img = { logo, tico, fundo } (cada um opcional) */
  C.desenhar = (canvas, d, img) => {
    img = img || {};
    const W = C.W, H = C.H, g = canvas.getContext("2d");
    canvas.width = W; canvas.height = H;
    g.textBaseline = "alphabetic"; espaco(g, 0);
    const F = 36, X0 = F, Y0 = F, IW = W - 2 * F, IH = H - 2 * F, BAND = 456;

    // Moldura: azul-marinho, filete neon por fora e por dentro
    g.fillStyle = COR.ink; g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(111,220,255,.45)"; g.lineWidth = 2; rr(g, 16, 16, W - 32, H - 32, 30); g.stroke();
    g.save(); rr(g, X0, Y0, IW, IH, 24); g.clip();

    // Faixa do topo: o mesmo fundo do mar do site, com véu azul (mais forte à esquerda)
    if (img.fundo) {
      const im = img.fundo, ratio = IW / (BAND - Y0), iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height;
      let sw = iw, sh = iw / ratio; if (sh > ih) { sh = ih; sw = ih * ratio; }
      g.drawImage(im, (iw - sw) / 2, (ih - sh) * 0.3, sw, sh, X0, Y0, IW, BAND - Y0);
    } else {
      const gr = g.createLinearGradient(0, Y0, 0, BAND); gr.addColorStop(0, "#1f9be8"); gr.addColorStop(1, COR.ink);
      g.fillStyle = gr; g.fillRect(X0, Y0, IW, BAND - Y0);
    }
    g.fillStyle = `rgba(${COR.veu}, .32)`; g.fillRect(X0, Y0, IW, BAND - Y0);
    const veu = g.createLinearGradient(X0, 0, X0 + IW * 0.62, 0); veu.addColorStop(0, `rgba(${COR.veu}, .62)`); veu.addColorStop(1, `rgba(${COR.veu}, 0)`);
    g.fillStyle = veu; g.fillRect(X0, Y0, IW, BAND - Y0);

    // Corpo branco de documento, com as ondas do laudo na emenda
    g.fillStyle = "#fff"; g.fillRect(X0, BAND - 40, IW, IH);
    onda(g, X0, X0 + IW, BAND - 34, 12, COR.neon, BAND + 40);
    onda(g, X0, X0 + IW, BAND - 18, 12, "#fff", BAND + 40);

    // Marca e nome do ISCA
    const LX = 110;
    if (img.logo) { const ih = 124, iw = ih * (img.logo.naturalWidth || img.logo.width) / (img.logo.naturalHeight || img.logo.height); g.drawImage(img.logo, LX - 6, 74, iw, ih); }
    else marcaVetor(g, LX, 80, 112);
    g.textAlign = "left"; g.fillStyle = "#fff"; fonte(g, 800, 62); g.fillText("ISCA", LX + 124, 140);
    g.fillStyle = COR.neon; fonte(g, 700, 22); espaco(g, 4); g.fillText("DETECTOR LOCAL DE PHISHING", LX + 126, 178); espaco(g, 0);

    // Título e subtítulo
    g.fillStyle = "#fff"; fonte(g, 800, 92); g.fillText("Certificado de conclusão", LX, 318);
    g.fillStyle = COR.neon; g.fillRect(LX, 342, 150, 7);
    fonte(g, 600, 40); g.fillText("Academia ISCA", LX, 398);

    // Cartão da nota final (como o cartão do medidor no laudo)
    const cx = 1470, cy = 82, cw = 410, ch = 300, mx = cx + cw / 2;
    g.fillStyle = `rgba(${COR.veu}, .8)`; rr(g, cx, cy, cw, ch, 26); g.fill();
    g.strokeStyle = COR.neon; g.lineWidth = 2.5; rr(g, cx, cy, cw, ch, 26); g.stroke();
    g.fillStyle = COR.neon; fonte(g, 700, 22); espaco(g, 4); centro(g, "NOTA FINAL", cy + 56, mx); espaco(g, 0);
    g.fillStyle = "#fff"; const pc = fmt(d.percent) + "%";
    let ps = 118; fonte(g, 800, ps); while (g.measureText(pc).width > cw - 50 && ps > 60) { ps -= 4; fonte(g, 800, ps); }
    centro(g, pc, cy + 186, mx);
    g.fillStyle = COR.ok; rr(g, mx - 150, cy + 214, 300, 52, 26); g.fill();
    g.fillStyle = "#fff"; fonte(g, 700, 22); espaco(g, 3); centro(g, "TRILHA CONCLUÍDA", cy + 248, mx); espaco(g, 0);
    bolhas(g, [[cx - 40, cy + 70, 14], [cx - 70, cy + 130, 8], [cx - 30, cy + 200, 6], [cx + cw + 30, cy + 250, 9]]);

    // "Certificamos que" + NOME
    g.fillStyle = COR.muted; fonte(g, 500, 36); centro(g, "Certificamos que", 548);
    const larg = 1560;
    const q = C._quebrarNome(d.nome, larg, (t, s) => { fonte(g, 800, s); return g.measureText(t).width; });
    g.fillStyle = COR.ink; fonte(g, 800, q.tamanho);
    if (q.linhas.length === 1) centro(g, q.linhas[0], 690 + (q.tamanho - 112) * 0.2);
    else { const lh = q.tamanho * 1.12; centro(g, q.linhas[0], 690 - lh / 2 + q.tamanho * 0.18); centro(g, q.linhas[1], 690 + lh / 2 + q.tamanho * 0.18); }
    const lin = g.createLinearGradient(W / 2 - 360, 0, W / 2 + 360, 0);
    lin.addColorStop(0, "rgba(10,134,218,0)"); lin.addColorStop(0.5, COR.cyan); lin.addColorStop(1, "rgba(10,134,218,0)");
    g.fillStyle = lin; g.fillRect(W / 2 - 360, 790, 720, 4);
    g.fillStyle = COR.text; fonte(g, 500, 36); centro(g, C.TRILHA, 856);

    // Os 3 módulos (cartões escuros como os do laudo)
    const mods = d.modulos || [], gap = 32, mw = 460, mh = 150, my = 904, mx0 = (W - (mods.length * mw + (mods.length - 1) * gap)) / 2;
    mods.forEach((m, i) => {
      const x = mx0 + i * (mw + gap);
      g.fillStyle = COR.ink; rr(g, x, my, mw, mh, 20); g.fill();
      g.fillStyle = COR.neon; rr(g, x + 22, my + 6, mw - 44, 6, 3); g.fill();
      g.textAlign = "left"; fonte(g, 700, 20); espaco(g, 4); g.fillText("MÓDULO " + (i + 1), x + 28, my + 50); espaco(g, 0);
      const pt = fmt(m.percent) + "%"; fonte(g, 800, 40); const pw = g.measureText(pt).width;
      g.textAlign = "right"; g.fillStyle = COR.neon; g.fillText(pt, x + mw - 28, my + 98);
      let ns = 32; fonte(g, 700, ns); while (g.measureText(m.nome).width > mw - 90 - pw && ns > 18) { ns -= 2; fonte(g, 700, ns); }
      g.textAlign = "left"; g.fillStyle = "#fff"; g.fillText(m.nome, x + 28, my + 98);
      g.fillStyle = "rgba(255,255,255,.16)"; rr(g, x + 28, my + 118, mw - 56, 10, 5); g.fill();
      const f = Math.max(0, Math.min(100, m.percent)) / 100;
      if (f > 0) { g.fillStyle = COR.neon; rr(g, x + 28, my + 118, Math.max(10, (mw - 56) * f), 10, 5); g.fill(); }
    });

    // Data, código e aviso
    g.fillStyle = COR.text; fonte(g, 600, 32); centro(g, "Concluída em " + C._dataBR(d.concluidoEm), 1124);
    const r1 = "Código de conferência: ", r2 = C._codigoFmt(d.codigo);
    fonte(g, 500, 28); const w1 = g.measureText(r1).width; fonte(g, 700, 30, MONO); const w2 = g.measureText(r2).width;
    const x1 = (W - w1 - w2) / 2; g.textAlign = "left";
    g.fillStyle = COR.muted; fonte(g, 500, 28); g.fillText(r1, x1, 1172);
    g.fillStyle = COR.ink; fonte(g, 700, 30, MONO); g.fillText(r2, x1 + w1, 1172);
    g.fillStyle = COR.muted; fonte(g, 400, 23);
    quebra(g, C.AVISO, 1240).forEach((l, i) => centro(g, l, 1222 + i * 31));

    // Tico, de leve, no canto
    if (img.tico) { const th = 196, tw = th * (img.tico.naturalWidth || img.tico.width) / (img.tico.naturalHeight || img.tico.height); g.drawImage(img.tico, X0 + IW - tw - 34, 1290 - th - 18, tw, th); }

    // Rodapé (onda azul-marinho, pílula ISCA, endereço e "100% local")
    onda(g, X0, X0 + IW, 1300, 9, COR.ink, H);
    g.fillStyle = COR.neon; rr(g, X0 + 40, 1318, 120, 40, 20); g.fill();
    g.fillStyle = COR.ink; fonte(g, 800, 22); centro(g, "ISCA", 1346, X0 + 100);
    g.textAlign = "left"; g.fillStyle = "#d7eeff"; fonte(g, 500, 24); g.fillText(C.SITE, X0 + 186, 1346);
    g.textAlign = "right"; g.fillStyle = COR.neon; fonte(g, 700, 24); g.fillText("100% local · nada é salvo", X0 + IW - 40, 1346);
    g.restore();
    g.strokeStyle = COR.neon; g.lineWidth = 3; rr(g, X0, Y0, IW, IH, 24); g.stroke();
    return canvas;
  };

  /* ----------------------------- Tela (só no navegador) ----------------------------- */
  if (typeof document === "undefined") return;
  const carregar = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  let imgs = null;
  const imagens = () => imgs || (imgs = Promise.all(["assets/personagens/logo.webp", "assets/personagens/tico-feliz.webp", "assets/oceano/fundo.webp"].map(carregar)).then(([logo, tico, fundo]) => ({ logo, tico, fundo })));
  const fontes = () => (document.fonts && document.fonts.load
    ? Promise.all(["800 92px Inter", "700 22px Inter", "600 32px Inter", "500 28px Inter", "400 23px Inter", '700 30px "JetBrains Mono"'].map(f => document.fonts.load(f).catch(() => null)))
    : Promise.resolve());
  /* PNG: toBlob; sem ele (ou se a tela ficou "suja"), cai para toDataURL */
  const exportar = cv => new Promise((ok, falha) => {
    try {
      if (cv.toBlob) cv.toBlob(b => { if (b) ok({ blob: b, url: URL.createObjectURL(b) }); else { try { ok({ blob: null, url: cv.toDataURL("image/png") }); } catch (e) { falha(e); } } }, "image/png");
      else ok({ blob: null, url: cv.toDataURL("image/png") });
    } catch (e) { falha(e); }
  });
  let atual = null; // { url, blob } da última imagem (só na memória desta página)
  /* Solta a imagem anterior (recomeçar, nova tentativa) */
  A.limparCertificado = () => { if (atual && atual.blob) URL.revokeObjectURL(atual.url); atual = null; };

  async function gerar(d) {
    await fontes();
    const im = await imagens(), cv = document.createElement("canvas");
    C.desenhar(cv, d, im);
    try { return await exportar(cv); }
    catch (e) { C.desenhar(cv, d, {}); return exportar(cv); } // página aberta como arquivo: sem imagens, com a marca desenhada
  }
  function aviso(el, t) { const m = el.querySelector("#ac-cert-msg"); if (m) { m.textContent = ""; setTimeout(() => { m.textContent = t; }, 30); } }
  function baixar(el, d) {
    if (!atual) return;
    const a = document.createElement("a");
    a.href = atual.url; a.download = C._nomeArquivo(d.nome, d.concluidoEm); a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    aviso(el, "Pronto: o certificado foi baixado como imagem PNG.");
  }
  function copiar(el) {
    const ta = el.querySelector("#ac-linkedin"); if (!ta) return;
    const deu = () => aviso(el, "Texto copiado. Cole no LinkedIn e ajuste como quiser.");
    const manual = () => { ta.focus(); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; } if (ok) deu(); else aviso(el, "Não deu para copiar sozinho: o texto está selecionado, use Ctrl+C (ou toque e segure)."); };
    if (G.navigator && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(deu, manual); else manual();
  }

  /* Chamado pelo motor na tela de resultado, quando a trilha libera o certificado */
  A.onCertificado = (d, el) => {
    if (!el || !d || typeof A._libera !== "function" || !A._libera(d)) return;
    const prev = el.querySelector("#ac-cert-prev"), ta = el.querySelector("#ac-linkedin"), bt = el.querySelector('[data-cert="baixar"]'), bc = el.querySelector('[data-cert="copiar"]');
    if (ta) ta.value = C._textoLinkedIn(d);
    if (bc) bc.onclick = () => copiar(el);
    if (bt) { bt.disabled = true; bt.onclick = () => baixar(el, d); }
    A.limparCertificado();
    gerar(d).then(r => {
      if (!el.isConnected) { if (r.blob) URL.revokeObjectURL(r.url); return; }
      atual = r;
      if (prev) {
        const im = new Image();
        im.className = "ac-cert-img"; im.width = C.W; im.height = C.H; im.alt = C._textoAlt(d); im.src = r.url;
        prev.textContent = ""; prev.appendChild(im);
      }
      if (bt) bt.disabled = false;
    }).catch(() => { if (prev) prev.textContent = "Não foi possível desenhar o certificado neste navegador."; });
  };
})();
