/* =====================================================================
   ISCA — Academia ISCA: certificado em imagem PNG
   A arte do certificado (assets/academia/certificado-base.webp) já traz tudo o que
   é fixo; o <canvas> (2000 × 1500, 4:3) só escreve por cima o nome, as notas, as
   barras, a data e o código. Sem a arte, cai para um desenho em vetor.

   O nome NUNCA é salvo, registrado ou posto em URL: ele é desenhado como texto
   (fillText), vai para o alt da prévia pela propriedade (não por innerHTML) e
   só entra no nome do arquivo como "slug" (sem acentos nem símbolos).
   Só imagens locais do próprio site (assets/); nada vem da rede.

   Funções puras para teste: _quebrarNome, _dataBR, _dataISO, _slug,
   _nomeArquivo, _codigoFmt, _textoLinkedIn, _textoAlt,
   _titulos, _semNome, _urlPost, _urlPerfil.

   LinkedIn: um site não consegue anexar imagem a um post por endereço. Por isso o
   botão copia o PNG e abre o LinkedIn com o texto; a pessoa cola a imagem lá.
   "feed/?shareActive=true&text=" não é documentado pelo LinkedIn: se um dia o texto
   não vier preenchido, o botão Copiar texto resolve. O aplicativo de celular ignora
   esse endereço, então no celular usamos o compartilhar do próprio aparelho.
   ===================================================================== */
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const K = G.ISCA = G.ISCA || {};
  const A = K.academia = K.academia || {};
  const C = A.certificado = {};

  C.W = 2000; C.H = 1500; // tamanho da arte base; as posições abaixo estão em 1152 × 864 e escalam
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
  /* Texto do post no idioma da interface; {n} é a nota */
  const tr = t => (K.i18n && K.i18n.traduz ? K.i18n.traduz(t) : t);
  const nota = p => (K.i18n && K.i18n.idioma && K.i18n.idioma() === "en" ? fmt(p).replace(",", ".") : fmt(p));
  C._titulos = d => [
    "Concluí a Academia ISCA com {n}% de aproveitamento.",
    "Treinei para reconhecer golpes digitais antes de cair neles.",
    "Você reconheceria um golpe digital? Eu treinei para isso."
  ].map(t => tr(t).replace("{n}", nota(d.percent)));
  /* O nome da pessoa já está na imagem e não pode ir num endereço: sai do título que ela escrever.
     Nome completo em qualquer caixa; cada parte (3 letras ou mais) só como foi escrita no certificado. */
  C._semNome = (titulo, nome) => {
    const limpa = s => String(s == null ? "" : s).normalize("NFC").replace(/\s+/g, " ").trim();
    const re = (s, f) => new RegExp("(^|[^\\p{L}\\p{N}])" + s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}])", f);
    const n = limpa(nome); let t = limpa(titulo);
    if (n) { t = t.replace(re(n, "giu"), "$1"); n.split(" ").filter(p => Array.from(p).length >= 3 && !/^(das|dos)$/i.test(p)).forEach(p => { t = t.replace(re(p, "gu"), "$1"); }); }
    return t.replace(/\s+/g, " ").replace(/ ([,.!?:;])/g, "$1").replace(/^[\s,.:;-]+/, "").trim().replace(/^\p{Ll}/u, c => c.toUpperCase());
  };
  /* Post pronto: texto puro, sem nome, sem promessa de certificação oficial */
  C._textoLinkedIn = (d, titulo) => [
    C._semNome(titulo, d.nome) || C._titulos(d)[0],
    tr("Nota final: {n}%.").replace("{n}", nota(d.percent)) + " " + (d.modulos || []).map(m => `${tr(m.nome)} (${nota(m.percent)}%)`).join(" · "),
    tr("Foi um treino prático, com casos fictícios. O certificado do ISCA comprova meu compromisso com a segurança digital."),
    tr("Quer testar? O detector de golpes e a Academia rodam no navegador, e nada é salvo:") + " " + C.SITE,
    "#SegurançaDigital #Phishing #ISCA #DetectorDePhishing"
  ].join("\n\n").replace(/[<>]/g, "");
  C._urlPost = texto => "https://www.linkedin.com/feed/?shareActive=true&text=" + encodeURIComponent(texto);
  /* O LinkedIn avisa que esses campos podem não vir mais preenchidos: a tela diz o que escrever */
  C._urlPerfil = d => "https://www.linkedin.com/profile/add?" + new URLSearchParams({ startTask: "CERTIFICATION_NAME", name: "Academia ISCA", organizationName: "ISCA", issueYear: d.concluidoEm.getFullYear(), issueMonth: d.concluidoEm.getMonth() + 1, certUrl: C.SITE });
  /* Texto completo do certificado, para o alt da prévia */
  C._textoAlt = d => `Certificado de conclusão, Academia ISCA. Certificamos que ${d.nome} ${C.TRILHA}, com nota final de ${fmt(d.percent)}%. Módulos: ${listaMods(d)}. Concluída em ${C._dataBR(d.concluidoEm)}. Código de conferência: ${C._codigoFmt(d.codigo)}${d.ajudaIA ? ", com dica da Lumi" : ""}. ${C.AVISO} ${C.SITE} · 100% local · nada é salvo.`;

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

  /* Desenha o certificado inteiro em canvas (2000 × 1500, 4:3).
     img = { logo, fundo, tico, concha, lumi, siba, coralE, coralD } (cada um opcional) */
  const proporcional = (im, h) => h * (im.naturalWidth || im.width) / (im.naturalHeight || im.height);
  function cobrir(g, im, x, y, w, h, fy) {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, r = w / h;
    let sw = iw, sh = iw / r; if (sh > ih) { sh = ih; sw = ih * r; }
    g.drawImage(im, (iw - sw) / 2, (ih - sh) * (fy == null ? 0.5 : fy), sw, sh, x, y, w, h);
  }
  function personagem(g, im, x, base, h) { if (!im) return; const w = proporcional(im, h); g.drawImage(im, x, base - h, w, h); return w; }
  /* Selo recortado (como um selo de medalha), centro (x, y), raio r */
  function selo(g, x, y, r) {
    g.beginPath();
    for (let i = 0; i <= 720; i++) { const a = i / 720 * Math.PI * 2, rr2 = r + Math.cos(a * 30) * r * 0.035; const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.closePath();
  }
  /* Reserva: se a arte base não carregar, desenha tudo em vetor (2000 × 1500) */
  const desenharVetor = (canvas, d, img) => {
    img = img || {};
    const W = 2000, H = 1500, g = canvas.getContext("2d");
    canvas.width = W; canvas.height = H;
    g.textBaseline = "alphabetic"; espaco(g, 0);

    // Fundo do mar em toda a página (o mesmo do site), com véu azul no topo para o título
    if (img.fundo) cobrir(g, img.fundo, 0, 0, W, H, 0.35);
    else { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#1f9be8"); gr.addColorStop(0.55, "#0a46a0"); gr.addColorStop(1, COR.ink); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    const veu = g.createLinearGradient(0, 0, 0, 560); veu.addColorStop(0, `rgba(${COR.veu}, .55)`); veu.addColorStop(1, `rgba(${COR.veu}, .05)`);
    g.fillStyle = veu; g.fillRect(0, 0, W, 560);
    const veuL = g.createLinearGradient(0, 0, W * 0.6, 0); veuL.addColorStop(0, `rgba(${COR.veu}, .45)`); veuL.addColorStop(1, `rgba(${COR.veu}, 0)`);
    g.fillStyle = veuL; g.fillRect(0, 0, W, 520);
    bolhas(g, [[1420, 150, 18], [1450, 210, 10], [1900, 110, 16], [1915, 360, 10], [110, 640, 16], [140, 690, 9], [1880, 900, 12]]);

    // Marca e nome do ISCA
    const LX = 108;
    if (img.logo) g.drawImage(img.logo, LX - 4, 62, proporcional(img.logo, 100), 100); else marcaVetor(g, LX, 66, 92);
    g.textAlign = "left"; g.fillStyle = "#fff"; fonte(g, 800, 56); g.fillText("ISCA", LX + 112, 128);
    g.fillStyle = COR.neon; fonte(g, 700, 21); espaco(g, 4); g.fillText("DETECTOR LOCAL DE PHISHING", LX + 114, 162); espaco(g, 0);

    // Título e subtítulo
    g.save(); g.shadowColor = "rgba(0,20,60,.45)"; g.shadowBlur = 18; g.shadowOffsetY = 4;
    g.fillStyle = "#fff"; fonte(g, 800, 98); g.fillText("Certificado de conclusão", LX, 330);
    g.restore();
    g.fillStyle = COR.neon; fonte(g, 600, 42); g.fillText("Academia ISCA", LX, 404);

    // Selo da nota final
    const sx = 1672, sy = 238, sr = 196;
    g.save(); g.shadowColor = "rgba(111,220,255,.55)"; g.shadowBlur = 40;
    const sg = g.createRadialGradient(sx - 50, sy - 60, 20, sx, sy, sr); sg.addColorStop(0, "#3fb4f2"); sg.addColorStop(0.65, "#0d5fc0"); sg.addColorStop(1, "#073e93");
    g.fillStyle = sg; selo(g, sx, sy, sr); g.fill(); g.restore();
    g.strokeStyle = COR.neon; g.lineWidth = 5; selo(g, sx, sy, sr); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 2.5; g.beginPath(); g.arc(sx, sy, sr - 30, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "#d8f4ff"; fonte(g, 700, 30); espaco(g, 4); centro(g, "NOTA FINAL", sy - 62, sx); espaco(g, 0);
    g.fillStyle = "#fff"; const pc = fmt(d.percent) + "%";
    let ps = 118; fonte(g, 800, ps); while (g.measureText(pc).width > sr * 1.62 && ps > 60) { ps -= 4; fonte(g, 800, ps); }
    centro(g, pc, sy + 46, sx);
    const fw = 340, fh = 62, fy = sy + 92;
    const fg = g.createLinearGradient(0, fy, 0, fy + fh); fg.addColorStop(0, "#9ae9ff"); fg.addColorStop(1, "#3cbcf0");
    g.save(); g.shadowColor = "rgba(0,20,60,.35)"; g.shadowBlur = 14; g.shadowOffsetY = 4;
    g.fillStyle = fg; rr(g, sx - fw / 2, fy, fw, fh, fh / 2); g.fill(); g.restore();
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2; rr(g, sx - fw / 2, fy, fw, fh, fh / 2); g.stroke();
    g.fillStyle = COR.ink; fonte(g, 800, 25); espaco(g, 2); centro(g, "TRILHA CONCLUÍDA", fy + 41, sx); espaco(g, 0);

    // Cartão claro do documento, com a borda de cima em onda
    const KX = 160, KW = W - 2 * KX, KT = 478, KB = 1372;
    const cartao = () => { g.beginPath(); g.moveTo(KX, KB - 24); g.lineTo(KX, KT + 30);
      for (let x = KX; x <= KX + KW; x += 8) g.lineTo(x, KT + Math.sin((x - KX) / KW * Math.PI * 2.2) * 22);
      g.lineTo(KX + KW, KB - 24); g.arcTo(KX + KW, KB, KX + KW - 24, KB, 24); g.lineTo(KX + 24, KB); g.arcTo(KX, KB, KX, KB - 24, 24); g.closePath(); };
    g.save(); g.shadowColor = "rgba(0,20,60,.35)"; g.shadowBlur = 40; g.shadowOffsetY = 10;
    g.fillStyle = "rgba(244,251,255,.93)"; cartao(); g.fill(); g.restore();
    g.strokeStyle = "rgba(111,220,255,.9)"; g.lineWidth = 4; cartao(); g.stroke();

    // Corais nos cantos de baixo (atrás dos personagens)
    if (img.coralE) g.drawImage(img.coralE, -20, H - 80 - 250, proporcional(img.coralE, 250), 250);
    if (img.coralD) { const w = proporcional(img.coralD, 250); g.drawImage(img.coralD, W - w + 20, H - 80 - 250, w, 250); }

    // "Certificamos que" + NOME
    g.fillStyle = COR.text; fonte(g, 500, 38); centro(g, "Certificamos que", 590);
    const q = C._quebrarNome(d.nome, 1480, (t, s) => { fonte(g, 800, s); return g.measureText(t).width; }, { max: 104, min1: 80, max2: 84, min2: 52 });
    g.fillStyle = COR.ink; fonte(g, 800, q.tamanho);
    if (q.linhas.length === 1) centro(g, q.linhas[0], 712 + (q.tamanho - 104) * 0.2);
    else { const lh = q.tamanho * 1.1; centro(g, q.linhas[0], 712 - lh / 2 + q.tamanho * 0.16); centro(g, q.linhas[1], 712 + lh / 2 + q.tamanho * 0.16); }
    // Ornamento de ondas sob o nome
    [[COR.cyan, 0, 4], ["rgba(111,220,255,.9)", 16, 3]].forEach(([cor, dy, lw]) => {
      g.strokeStyle = cor; g.lineWidth = lw; g.lineCap = "round"; g.beginPath();
      for (let x = -170; x <= 170; x += 4) { const y = 796 + dy + Math.sin(x / 34) * 7 * (1 - Math.abs(x) / 200); if (x === -170) g.moveTo(W / 2 + x, y); else g.lineTo(W / 2 + x, y); }
      g.stroke();
    });
    g.fillStyle = COR.text; fonte(g, 500, 36); centro(g, C.TRILHA, 884);

    // Os 3 módulos (cartões brancos com barra de progresso)
    const mods = d.modulos || [], gap = 26, mw = 468, mh = 150, my = 936, mx0 = (W - (mods.length * mw + (mods.length - 1) * gap)) / 2;
    mods.forEach((m, i) => {
      const x = mx0 + i * (mw + gap);
      g.save(); g.shadowColor = "rgba(0,40,90,.18)"; g.shadowBlur = 18; g.shadowOffsetY = 5;
      g.fillStyle = "#fff"; rr(g, x, my, mw, mh, 20); g.fill(); g.restore();
      g.strokeStyle = COR.line; g.lineWidth = 2; rr(g, x, my, mw, mh, 20); g.stroke();
      g.textAlign = "left"; g.fillStyle = COR.cyan; fonte(g, 700, 22); espaco(g, 3); g.fillText("MÓDULO " + (i + 1), x + 30, my + 46); espaco(g, 0);
      const pt = fmt(m.percent) + "%"; fonte(g, 800, 42); const pw = g.measureText(pt).width;
      g.textAlign = "right"; g.fillStyle = COR.ink; g.fillText(pt, x + mw - 30, my + 98);
      let ns = 30; fonte(g, 600, ns); while (g.measureText(m.nome).width > mw - 84 - pw && ns > 18) { ns -= 2; fonte(g, 600, ns); }
      g.textAlign = "left"; g.fillStyle = COR.text; g.fillText(m.nome, x + 30, my + 96);
      g.fillStyle = "#dcebf5"; rr(g, x + 30, my + 116, mw - 60, 12, 6); g.fill();
      const f = Math.max(0, Math.min(100, m.percent)) / 100;
      if (f > 0) { const bg = g.createLinearGradient(x + 30, 0, x + mw - 30, 0); bg.addColorStop(0, COR.cyan); bg.addColorStop(1, COR.neon); g.fillStyle = bg; rr(g, x + 30, my + 116, Math.max(12, (mw - 60) * f), 12, 6); g.fill(); }
    });

    // Data, código e aviso
    g.fillStyle = COR.ink; fonte(g, 700, 34); centro(g, "Concluída em " + C._dataBR(d.concluidoEm), 1166);
    const r1 = "Código de conferência: ", r2 = C._codigoFmt(d.codigo);
    fonte(g, 500, 28); const w1 = g.measureText(r1).width; fonte(g, 700, 30, MONO); const w2 = g.measureText(r2).width;
    const x1 = (W - w1 - w2) / 2; g.textAlign = "left";
    g.fillStyle = COR.muted; fonte(g, 500, 28); g.fillText(r1, x1, 1214);
    g.fillStyle = COR.ink; fonte(g, 700, 30, MONO); g.fillText(r2, x1 + w1, 1214);
    g.fillStyle = COR.muted; fonte(g, 400, 23);
    quebra(g, C.AVISO, 820).forEach((l, i) => centro(g, l, 1262 + i * 31));

    // A turma do ISCA embaixo: Concha e Lumi à esquerda, Tico e Siba à direita
    personagem(g, img.concha, 36, 1394, 222);
    personagem(g, img.lumi, 318, 1384, 160);
    personagem(g, img.tico, 1410, 1388, 175);
    if (img.siba) personagem(g, img.siba, W - proporcional(img.siba, 250) - 30, 1398, 250);

    // Rodapé: faixa azul-marinho com a pílula ISCA e o endereço
    const RY = 1424;
    g.fillStyle = `rgba(${COR.veu}, .92)`; g.fillRect(0, RY, W, H - RY);
    g.fillStyle = "rgba(111,220,255,.6)"; g.fillRect(0, RY, W, 3);
    g.fillStyle = COR.neon; rr(g, 74, RY + 18, 124, 40, 20); g.fill();
    g.fillStyle = COR.ink; fonte(g, 800, 22); centro(g, "ISCA", RY + 46, 136);
    g.textAlign = "left"; g.fillStyle = "#d7eeff"; fonte(g, 500, 25); g.fillText(C.SITE, 226, RY + 47);
    g.textAlign = "right"; g.fillStyle = COR.neon; fonte(g, 700, 24); g.fillText("100% local · nada é salvo", W - 74, RY + 47);
    return canvas;
  };


  /* Certificado sobre a arte do ISCA (assets/academia/certificado-base.webp, 1152 × 864).
     A arte já traz tudo o que é fixo; aqui só entram nome, notas, barras, data e código,
     nas mesmas posições, cores e tamanhos da arte original. Coordenadas em pixels da arte. */
  const ARTE = {
    nome: { cx: 576, base: 412, max: 64, larg: 860, cor: "#163f7f" },
    selo: { cx: 968, base: 173, max: 52, larg: 162 },
    mods: [{ x0: 176, x1: 409 }, { x0: 459, x1: 692 }, { x0: 743, x1: 976 }],
    pct: { base: 590, px: 22, cor: "#173a63" },
    barra: { y: 601, h: 9, trilho: "#cfe1ea", de: "#3c97d1", ate: "#5ad5e3" },
    data: { base: 671, px: 18, cor: "#0b2237" },
    codigo: { base: 697, px: 15.5, cor1: "#56656d", cor2: "#0a1c2e" }
  };
  /* A arte usa um peso mais forte que o Inter 700 local: um contorno fino da mesma cor engrossa a letra */
  function cheio(g, t, x, y, cor, lw) { g.textAlign = "center"; g.fillStyle = cor; g.fillText(t, x, y); g.save(); g.strokeStyle = cor; g.lineWidth = lw; g.lineJoin = "round"; g.strokeText(t, x, y); g.restore(); }
  C.desenhar = (canvas, d, img) => {
    img = img || {};
    if (!img.base) return desenharVetor(canvas, d, img);
    const g = canvas.getContext("2d"), A2 = ARTE;
    canvas.width = C.W; canvas.height = C.H;
    g.imageSmoothingEnabled = true; if ("imageSmoothingQuality" in g) g.imageSmoothingQuality = "high";
    g.drawImage(img.base, 0, 0, C.W, C.H);
    g.save(); g.scale(C.W / 1152, C.H / 864); g.textBaseline = "alphabetic"; espaco(g, 0);

    // Nota final no selo
    const pc = fmt(d.percent) + "%";
    let ps = A2.selo.max; fonte(g, 700, ps); while (g.measureText(pc).width > A2.selo.larg && ps > 30) { ps -= 1; fonte(g, 700, ps); }
    cheio(g, pc, A2.selo.cx, A2.selo.base, "#fff", 1.1);

    // Nome (encolhe e, se precisar, quebra em 2 linhas)
    const N = A2.nome;
    const q = C._quebrarNome(d.nome, N.larg, (t, s2) => { fonte(g, 700, s2); return g.measureText(t).width; }, { max: N.max, min1: 46, max2: 46, min2: 26, passo: 1 });
    g.fillStyle = N.cor; fonte(g, 700, q.tamanho);
    const lin = q.linhas.length === 1 ? [[q.linhas[0], N.base]] : (() => { const c = N.base - 19, lh = q.tamanho * 1.12; return [[q.linhas[0], c - lh / 2 + q.tamanho * 0.36], [q.linhas[1], c + lh / 2 + q.tamanho * 0.36]]; })();
    lin.forEach(([t, y]) => cheio(g, t, N.cx, y, N.cor, q.tamanho / 55));

    // Notas e barras dos módulos
    (d.modulos || []).slice(0, 3).forEach((m, i) => {
      const M = A2.mods[i], B = A2.barra;
      g.textAlign = "right"; g.fillStyle = A2.pct.cor; fonte(g, 700, A2.pct.px); g.fillText(fmt(m.percent) + "%", M.x1 - 1, A2.pct.base);
      g.fillStyle = B.trilho; rr(g, M.x0, B.y, M.x1 - M.x0, B.h, B.h / 2); g.fill();
      const f = Math.max(0, Math.min(100, m.percent)) / 100;
      if (f > 0) { const gr = g.createLinearGradient(M.x0, 0, M.x0 + (M.x1 - M.x0) * 0.78, 0); gr.addColorStop(0, B.de); gr.addColorStop(1, B.ate); g.fillStyle = gr; rr(g, M.x0, B.y, Math.max(B.h, (M.x1 - M.x0) * f), B.h, B.h / 2); g.fill(); }
    });

    // Data e código de conferência
    g.fillStyle = A2.data.cor; fonte(g, 700, A2.data.px); centro(g, "Concluída em " + C._dataBR(d.concluidoEm), A2.data.base, 576);
    const K2 = A2.codigo, r1 = "Código de conferência: ", r2 = C._codigoFmt(d.codigo), r3 = d.ajudaIA ? "  ·  com dica da Lumi" : "";
    fonte(g, 500, K2.px); const w1 = g.measureText(r1).width, w3 = r3 ? g.measureText(r3).width : 0; fonte(g, 700, K2.px); const w2 = g.measureText(r2).width;
    const x1 = 576 - (w1 + w2 + w3) / 2; g.textAlign = "left";
    g.fillStyle = K2.cor1; fonte(g, 500, K2.px); g.fillText(r1, x1, K2.base);
    g.fillStyle = K2.cor2; fonte(g, 700, K2.px); g.fillText(r2, x1 + w1, K2.base);
    if (r3) { g.fillStyle = "#1f6fb2"; fonte(g, 600, K2.px); g.fillText(r3, x1 + w1 + w2, K2.base); }
    g.restore();
    return canvas;
  };

  /* ----------------------------- Tela (só no navegador) ----------------------------- */
  if (typeof document === "undefined") return;
  const carregar = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  let imgs = null;
  const ARQ = { base: "academia/certificado-base", logo: "personagens/logo", fundo: "oceano/fundo", tico: "personagens/tico-feliz", concha: "personagens/concha-feliz", lumi: "personagens/lumi-feliz", siba: "personagens/siba-feliz", coralE: "oceano/coral-esq", coralD: "oceano/coral-dir" };
  const imagens = () => imgs || (imgs = Promise.all(Object.keys(ARQ).map(k => carregar("assets/" + ARQ[k] + ".webp").then(im => [k, im]))).then(par => { const o = {}; par.forEach(([k, im]) => { if (im) o[k] = im; }); return o; }));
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
    const deu = () => aviso(el, "Texto copiado. Agora é só colar no post.");
    const manual = () => { ta.focus(); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; } if (ok) deu(); else aviso(el, "Não deu para copiar sozinho: o texto está selecionado, use Ctrl+C (ou toque e segure)."); };
    if (G.navigator && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(deu, manual); else manual();
  }

  /* Abre numa aba nova dentro do próprio clique (link de verdade: o bloqueador de janelas não barra) */
  function abrir(url) {
    const a = document.createElement("a");
    a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
    document.body.appendChild(a); a.click(); a.remove();
  }
  const noCelular = () => !!(G.matchMedia && G.matchMedia("(hover: none) and (pointer: coarse)").matches);
  function compartilhar(el, d) {
    const texto = el.querySelector("#ac-linkedin").value, blob = atual && atual.blob, nav = G.navigator || {};
    if (blob && noCelular() && nav.share && nav.canShare) {
      const files = [new File([blob], "certificado-academia-isca.png", { type: "image/png" })];
      if (nav.canShare({ files })) {
        // alguns aplicativos ficam só com a imagem: o texto vai também para a área de transferência
        if (nav.clipboard && nav.clipboard.writeText) nav.clipboard.writeText(texto).catch(() => {});
        nav.share({ files, text: texto }).then(
          () => aviso(el, "Se o texto não aparecer no post, é só colar: ele já está copiado."),
          e => { if (!e || e.name !== "AbortError") aviso(el, "O celular não abriu o compartilhar. Baixe o certificado e copie o texto."); });
        return;
      }
    }
    // a cópia começa ANTES de abrir a aba: depois a página perde o foco e o navegador recusaria
    let copia;
    try { copia = blob && nav.clipboard && nav.clipboard.write && G.ClipboardItem ? nav.clipboard.write([new G.ClipboardItem({ "image/png": blob })]) : Promise.reject(); } catch (e) { copia = Promise.reject(e); }
    abrir(C._urlPost(texto));
    copia.then(
      () => aviso(el, "A imagem já está copiada: aperte Ctrl+V no post."),
      () => { if (atual) { baixar(el, d); aviso(el, "A imagem foi baixada: anexe o arquivo ao post."); } else aviso(el, "O LinkedIn abriu só com o texto: a imagem não ficou pronta."); });
  }
  let repintar = null; // refaz títulos e texto quando o idioma muda
  function ligarPost(el, d) {
    const q = s => el.querySelector(s), meu = q("#ac-titulo-meu"), ta = q("#ac-linkedin"), sem = q("#ac-semnome");
    if (!meu || !ta) return;
    const pintar = () => {
      const tit = C._titulos(d), r = q('[name="ac-titulo"]:checked'), eMeu = !!r && r.value === "meu";
      el.querySelectorAll("[data-titulo]").forEach(s => { s.textContent = tit[+s.dataset.titulo]; });
      meu.hidden = !eMeu;
      const tirou = eMeu && C._semNome(meu.value, d.nome) !== C._semNome(meu.value, "");
      const msg = tirou ? "Tirei seu nome do texto: ele já está na imagem." : "";
      if (sem.dataset.m !== msg) { sem.dataset.m = msg; sem.textContent = msg; }
      ta.value = C._textoLinkedIn(d, eMeu ? meu.value : tit[r ? +r.value : 0]);
    };
    el.querySelectorAll('[name="ac-titulo"]').forEach(r => { r.onchange = () => { pintar(); if (r.value === "meu") meu.focus(); }; });
    meu.oninput = pintar;
    repintar = () => { if (el.isConnected) pintar(); else repintar = null; };
    pintar();
    if (noCelular()) q("#ac-post-dica").textContent = "Escolha o LinkedIn na lista do celular: a imagem vai junto e o texto fica copiado. Nada é publicado sem você confirmar lá.";
    q('[data-cert="compartilhar"]').onclick = () => compartilhar(el, d);
    q('[data-cert="copiar"]').onclick = () => copiar(el);
    const p = q('[data-cert="perfil"]'); p.href = C._urlPerfil(d);
    p.onclick = () => aviso(el, "Se o formulário abrir vazio, escreva Academia ISCA no nome e ISCA na organização.");
  }
  if (typeof MutationObserver !== "undefined") new MutationObserver(() => { if (repintar) repintar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  /* Chamado pelo motor na tela de resultado, quando a trilha libera o certificado */
  A.onCertificado = (d, el) => {
    if (!el || !d || typeof A._libera !== "function" || !A._libera(d)) return;
    const prev = el.querySelector("#ac-cert-prev"), bt = el.querySelector('[data-cert="baixar"]'), bs = el.querySelector('[data-cert="compartilhar"]');
    ligarPost(el, d);
    if (bs) bs.disabled = true; // só até a imagem ficar pronta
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
      if (bs) bs.disabled = false;
    }).catch(() => { if (bs) bs.disabled = false; if (prev) prev.textContent = "Não foi possível desenhar o certificado neste navegador."; });
  };
})();
