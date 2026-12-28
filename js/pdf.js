/* =====================================================================
   ISCA — Laudo PDF "threat report" (gerado 100% no navegador com jsPDF)
   ===================================================================== */
(function () {
  const K = window.ISCA;

  // jsPDF (fontes padrão) só entende Latin-1: troca o resto por equivalentes
  function safe(s) {
    return String(s ?? "")
      .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/…/g, "...")
      .replace(/[•·]/g, "-").replace(/→/g, "->").replace(/≠/g, "!=").replace(/⋮/g, "(...)").replace(/×/g, "x")
      .replace(/[^\x09\x0A\x0D\x20-\x7E -ÿ]/g, "");
  }
  // Tudo o que vem da mensagem sai desarmado (hxxp e [.]): alguns leitores de PDF transformam endereço escrito em link
  const MAX_CAMPO = 500;
  const desarma = s => { s = String(s ?? ""); return K.lumiImg && K.lumiImg.desarmaTexto ? K.lumiImg.desarmaTexto(s) : s.replace(/http(s?)(?=\s?:)/gi, "hxxp$1").replace(/\.(?=\S)/g, "[.]"); };
  const campo = s => { s = String(s ?? ""); return desarma(s.length > MAX_CAMPO ? s.slice(0, MAX_CAMPO) + "..." : s); };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  // Paleta "fundo do mar"
  const C = {
    ink: [5, 42, 115], panel: [10, 70, 160], grid: [40, 120, 200], neon: [111, 220, 255], cyan: [10, 134, 218],
    text: [8, 40, 70], muted: [70, 100, 130], line: [200, 228, 245], soft: [236, 248, 255], white: [255, 255, 255],
    coral: [255, 122, 61], sand: [233, 212, 160], ok: [10, 154, 104], bad: [216, 29, 82]
  };

  // Imagens do laudo (o jsPDF não lê SVG/WebP): convertidas uma vez, aqui no navegador
  const IMG = {};
  function loadImg(src, cb) {
    if (typeof Image === "undefined") return;
    const im = new Image();
    im.onload = () => { try { cb(im); } catch { /* sem imagem: o laudo usa o degradê */ } };
    im.src = src;
  }
  function prepare() {
    // Logo e personagens (Tico, Concha, Doutor Siba e Lumi) que aparecem no laudo
    ["tico-feliz", "tico-alerta", "concha-feliz", "concha-alerta", "siba-feliz", "siba-alerta", "lumi-feliz", "lumi-alerta", "logo"].forEach(n => { if (!IMG[n]) loadImg("assets/personagens/" + n + ".webp?v=23", im => {
      // reduzidas para o laudo ficar leve (o maior desenho no PDF tem uns 3 cm)
      const k = Math.min(1, 260 / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      IMG[n] = { data: c.toDataURL("image/png"), w: c.width, h: c.height }; if (n === "logo") IMG.escudo = IMG[n]; }); });
    if (!IMG.capa) loadImg("assets/oceano/fundo.webp", im => {
      // recorte "cover" do mesmo fundo do site, na proporção de cada faixa do laudo
      const crop = (ratio, w, fy) => {
        const c = document.createElement("canvas"); c.width = w; c.height = Math.round(w / ratio);
        const iw = im.naturalWidth, ih = im.naturalHeight;
        let sw = iw, sh = iw / ratio; if (sh > ih) { sh = ih; sw = ih * ratio; }
        c.getContext("2d").drawImage(im, (iw - sw) / 2, (ih - sh) * fy, sw, sh, 0, 0, c.width, c.height);
        return { data: c.toDataURL("image/jpeg", 0.8), w: c.width, h: c.height };
      };
      IMG.capa = crop(210 / 96, 1400, 0.3);
      IMG.faixa = crop(210 / 16, 1200, 0.12);
      IMG.final = crop(182 / 46, 1200, 0.62);
    });
  }
  function lerp(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
  const SEV = { critical: ["CRÍTICO", "#ff3d6e"], high: ["ALTO", "#fb7a3c"], med: ["MÉDIO", "#d99a06"], low: ["BAIXO", "#0c9a6c"] };

  // Inglês e espanhol: só o texto do ISCA é traduzido (js/idiomas-laudo.js). Assunto, remetente, corpo e evidências saem como vieram
  const T = s => (K.i18n && K.i18n.frase ? K.i18n.frase(s) : s);
  const lingua = () => (K.i18n && K.i18n.completo && K.i18n.completo() ? K.i18n.idioma() : "pt");

  function generate(r, extra) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const W = 210, H = 297, M = 14, CW = W - 2 * M;
    const lv = hex(r.level.color === "#2ee6a6" ? "#0c9a6c" : r.level.color === "#fbbf24" ? "#d99a06" : r.level.color);
    const date = extra.date || new Date(), p2 = n => String(n).padStart(2, "0"); // hora do aparelho: toISOString daria a de Londres
    const local = `${date.getFullYear()}-${p2(date.getMonth() + 1)}-${p2(date.getDate())}T${p2(date.getHours())}:${p2(date.getMinutes())}`;
    const id = "ISCA-" + local.slice(0, 10).replace(/-/g, "") + "-" + Math.abs(hashCode(r.content + r.sender.raw)).toString(36).toUpperCase().slice(0, 6).padStart(6, "0");
    let y = 0;

    const font = (size, style = "normal", color = C.text, face = "helvetica") => { doc.setFont(face, style); doc.setFontSize(size); doc.setTextColor(...color); };
    const text = (s, x, yy, o) => doc.text(safe(s), x, yy, o);
    const lines = (s, w) => doc.splitTextToSize(safe(s), w);

    // Água em degradê + raios de luz + bolhas
    function water(x, yy, w, h, top = [31, 155, 232], bottom = [5, 42, 115]) {
      const n = 40;
      for (let i = 0; i < n; i++) { doc.setFillColor(...lerp(top, bottom, i / (n - 1))); doc.rect(x, yy + (h * i) / n, w, h / n + 0.3, "F"); }
    }
    function bubbles(list) {
      doc.setDrawColor(255, 255, 255); doc.setLineWidth(0.3);
      list.forEach(([bx, by, br]) => { doc.circle(bx, by, br, "S"); doc.setFillColor(255, 255, 255); doc.circle(bx - br * 0.35, by - br * 0.35, Math.max(0.25, br * 0.22), "F"); });
    }
    function wave(yy, color, amp = 2.2) {
      doc.setFillColor(...color);
      const pts = []; for (let x = 0; x <= W; x += 3) pts.push([x, yy + Math.sin(x / 9) * amp]);
      doc.lines(pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]).concat([[0, 30], [-W, 0]]), 0, pts[0][1], [1, 1], "F", true);
    }
    function drawImg(name, x, yy, w, h) { const im = IMG[name]; if (!im) return; doc.addImage(im.data, /^data:image\/jpeg/.test(im.data) ? "JPEG" : "PNG", x, yy, w, h || (w * im.h) / im.w); }
    const alpha = a => { if (doc.setGState) doc.setGState(new doc.GState({ opacity: a })); };

    function pageChrome(first) {
      if (!first) {
        if (IMG.faixa) { drawImg("faixa", 0, 0, W, 16); alpha(0.45); doc.setFillColor(3, 27, 67); doc.rect(0, 0, W, 16, "F"); alpha(1); }
        else water(0, 0, W, 16, [26, 140, 220], [8, 60, 140]);
        doc.setFillColor(...lv); doc.rect(0, 16, W, 0.9, "F");
        if (IMG.escudo) drawImg("escudo", M, 3.6, 7.6);
        font(9, "bold", C.white); text("ISCA  |  " + T("Laudo de Phishing"), M + (IMG.escudo ? 10 : 0), 9.6);
        font(8, "normal", [215, 238, 255]); text(id + "   |   " + T("Risco") + " " + T(r.level.label) + " " + r.percent + "%", W - M, 9.6, { align: "right" });
        y = 26;
      }
    }
    function footer() {
      const n = doc.getNumberOfPages();
      for (let i = 1; i <= n; i++) {
        doc.setPage(i);
        wave(H - 11, C.ink, 1.4);
        doc.setFillColor(...C.neon); doc.roundedRect(4, H - 8.5, 22, 6.5, 3, 3, "F");
        font(7.5, "bold", C.ink); text("ISCA", 15, H - 4, { align: "center" });
        font(7, "normal", [190, 225, 250]);
        text(T("Processado localmente no navegador - nenhum dado foi enviado ou armazenado"), 32, H - 3.8);
        text(`${T("PÁG")} ${String(i).padStart(2, "0")}/${String(n).padStart(2, "0")}`, W - M, H - 3.8, { align: "right" });
      }
    }
    function ensure(h) { if (y + h > H - 16) { doc.addPage(); pageChrome(false); } }
    const mood = n => n + (r.percent >= 50 ? "-alerta" : "-feliz"); // em risco alto ninguém sorri
    // Título de seção: faixa escura como os cartões da capa, número em bolha neon e bolhas à direita
    // need: espaço mínimo para o título não ficar sozinho no pé da página
    function section(num, title, need = 50) {
      ensure(need);
      y += 4;
      const h = 10;
      doc.setFillColor(...C.ink); doc.roundedRect(M, y, CW, h, 3, 3, "F");
      for (let i = 0; i < 24; i++) { alpha(0.03 + i * 0.012); doc.setFillColor(...C.cyan); doc.rect(M + CW * 0.45 + i * (CW * 0.55 - 3) / 24, y, (CW * 0.55 - 3) / 24 + 0.05, h, "F"); }
      alpha(1);
      bubbles([[W - M - 12, y + 3.4, 1.2], [W - M - 7, y + 6.6, 0.75], [W - M - 18, y + 7.2, 0.55], [W - M - 24, y + 3, 0.45]]);
      doc.setFillColor(...C.neon); doc.circle(M + 6.5, y + h / 2, 3.7, "F");
      font(8.5, "bold", C.ink); text(num, M + 6.5, y + h / 2 + 1.1, { align: "center" });
      font(10.5, "bold", C.white); text(T(title).toUpperCase(), M + 13.5, y + h / 2 + 1.3);
      y += h + 6;
    }
    // Personagem com balão de fala (mesmo estilo do recado do Tico na capa)
    function tip(who, label, msg, col = C.cyan) {
      font(8.8, "normal", C.text);
      const bx = M + 27, bw = CW - 27, ml = lines(T(msg), bw - 10), bh = 10 + ml.length * 4, hh = Math.max(bh, 21);
      ensure(hh + 4);
      const by = y + (hh - bh) / 2, fill = lerp(col, [255, 255, 255], 0.9);
      drawImg(mood(who), M, y + hh / 2 - 11, 23);
      doc.setFillColor(...fill); doc.setDrawColor(...col); doc.setLineWidth(0.45); doc.roundedRect(bx, by, bw, bh, 3.5, 3.5, "FD");
      doc.setFillColor(...fill); doc.triangle(bx + 0.3, by + bh / 2 - 2.2, bx - 3.6, by + bh / 2, bx + 0.3, by + bh / 2 + 2.2, "F");
      font(7.5, "bold", col); text(T(label).toUpperCase(), bx + 5, by + 5.6);
      font(8.8, "normal", C.text); ml.forEach((l, i) => text(l, bx + 5, by + 10.2 + i * 4));
      y += hh + 5;
    }
    // Cabeçalho de tabela (faixa escura com rótulos neon)
    function thead(cols) {
      doc.setFillColor(...C.ink); doc.roundedRect(M, y, CW, 7, 2, 2, "F"); doc.rect(M, y + 4, CW, 3, "F");
      font(7, "bold", C.neon); cols.forEach(([l, x, a]) => text(T(l), x, y + 4.7, a ? { align: a } : undefined));
      y += 7;
    }
    function tend() { doc.setDrawColor(...C.line); doc.setLineWidth(0.4); doc.line(M, y, W - M, y); y += 7; }
    // Quadro colorido com título em pílula e itens com marcador
    function boxH(items) { font(8.8, "normal", C.text); return 13 + items.reduce((a, s) => a + lines(s, CW - 15).length * 4 + 1.3, 0); }
    function box(title, items, col) {
      title = T(title);
      font(8.8, "normal", C.text);
      const ls = items.map(s => lines(s, CW - 15));
      const h = boxH(items);
      ensure(h + 4);
      doc.setFillColor(...lerp(col, [255, 255, 255], 0.92)); doc.setDrawColor(...col); doc.setLineWidth(0.45); doc.roundedRect(M, y, CW, h, 3, 3, "FD");
      font(8, "bold", C.white); const tw = doc.getTextWidth(safe(title.toUpperCase()));
      doc.setFillColor(...col); doc.roundedRect(M + 3, y + 3, tw + 9, 6.2, 3.1, 3.1, "F"); text(title.toUpperCase(), M + 7.5, y + 7.3);
      let yy = y + 15;
      ls.forEach(l => { doc.setFillColor(...col); doc.circle(M + 6.5, yy - 1.1, 1.05, "F"); font(8.8, "normal", C.text); l.forEach(t => { text(t, M + 10, yy); yy += 4; }); yy += 1.3; });
      y += h + 4;
    }
    function para(s, size = 9, color = C.text, indent = 0, style = "normal", face = "helvetica") {
      font(size, style, color, face);
      lines(s, CW - indent).forEach(l => { ensure(size * 0.45 + 1); text(l, M + indent, y); y += size * 0.43; });
    }

    /* ------------------------------ CAPA ------------------------------ */
    const HH = 96;
    if (IMG.capa) drawImg("capa", 0, 0, W, HH);
    else water(0, 0, W, HH);
    // véu azul para o texto ficar legível sobre a foto (mais forte à esquerda)
    doc.setFillColor(3, 27, 67);
    alpha(0.28); doc.rect(0, 0, W, HH, "F");
    for (let i = 0; i < 26; i++) { alpha(0.5 * (1 - i / 26)); doc.rect(i * 5, 0, 5.05, HH, "F"); }
    alpha(1);

    // marca
    if (IMG.escudo) drawImg("escudo", M, 9, 11);
    font(16, "bold", C.white); text("ISCA", M + 15, 16.5);
    font(7.5, "bold", C.neon); text(T("DETECTOR LOCAL DE PHISHING"), M + 15, 21.5);

    font(8, "bold", C.neon); text(T("RELATÓRIO DE ANÁLISE"), M, 38);
    font(24, "bold", C.white); text(T("Laudo de Phishing"), M, 48);
    doc.setFillColor(...C.neon); doc.rect(M, 52, 16, 0.8, "F");
    const meta = [
      ["ID", id],
      ["DATA", date.toLocaleString({ pt: "pt-BR", en: "en-US", es: "es-419" }[lingua()]).replace(/\u202f/g, " ")],
      ["ORIGEM", campo(T(r.meta.source).replace(/^arquivo /, () => T("arquivo") + " ")).slice(0, 60) + "   |   " + T("confiança") + " " + T(r.confidence)],
      ["MOTOR", T("Heurística + IA local (" + K.engine.AI_INFO.docs + " amostras)")]
    ];
    meta.forEach(([k, v], i) => {
      font(7, "bold", C.neon); text(T(k), M, 60 + i * 6);
      font(9, "normal", C.white); text(v, M + 20, 60 + i * 6);
    });

    // cartão do medidor (inteiro dentro da faixa, alinhado à margem direita)
    const cx0 = W - M - 66, cy0 = 22, cw0 = 66, ch0 = 64, gx = cx0 + cw0 / 2, gy = cy0 + 34, gr = 19;
    alpha(0.78); doc.setFillColor(3, 27, 67); doc.roundedRect(cx0, cy0, cw0, ch0, 5, 5, "F"); alpha(1);
    doc.setDrawColor(...C.neon); doc.setLineWidth(0.3); doc.roundedRect(cx0, cy0, cw0, ch0, 5, 5, "S");
    font(7, "bold", C.neon); text(T("CHANCE DE GOLPE"), gx, cy0 + 8, { align: "center" });
    doc.setLineCap && doc.setLineCap("butt");
    [["#0c9a6c", 180, 135], ["#d99a06", 135, 90], ["#fb7a3c", 90, 45], ["#ff3d6e", 45, 0]].forEach(([c, a0, a1]) => {
      doc.setDrawColor(...hex(c)); doc.setLineWidth(3.4);
      for (let a = a0 - 1; a > a1 + 1; a -= 1.5) {
        const b = Math.max(a1 + 1, a - 1.6), r0 = a * Math.PI / 180, r1 = b * Math.PI / 180;
        doc.line(gx + gr * Math.cos(r0), gy - gr * Math.sin(r0), gx + gr * Math.cos(r1), gy - gr * Math.sin(r1));
      }
    });
    const ang = (180 - r.percent * 1.8) * Math.PI / 180;
    doc.setDrawColor(...C.white); doc.setLineWidth(1); doc.setLineCap && doc.setLineCap("round");
    doc.line(gx, gy, gx + (gr - 6) * Math.cos(ang), gy - (gr - 6) * Math.sin(ang));
    doc.setFillColor(...C.white); doc.circle(gx, gy, 1.8, "F");
    font(9, "normal", [190, 225, 250]); text("0", gx - gr, gy + 5, { align: "center" }); text("100", gx + gr, gy + 5, { align: "center" });
    font(22, "bold", C.white); text(r.percent + "%", gx, gy + 13, { align: "center" });
    doc.setFillColor(...lv); doc.roundedRect(gx - 20, gy + 17, 40, 7.5, 3.7, 3.7, "F");
    font(8.5, "bold", C.white); text((lingua() === "en" ? T(r.level.label) + " " + T("Risco") : T("Risco") + " " + T(r.level.label)).toUpperCase(), gx, gy + 22, { align: "center" });

    wave(HH - 3, lv, 1.4);
    wave(HH - 1.4, C.white, 1.4);

    y = HH + 6;
    // Veredito
    doc.setFillColor(...C.soft); doc.setDrawColor(...lv); doc.setLineWidth(0.6);
    font(10.5, "bold", C.text); // mede com a letra em que vai escrever
    const vLines = lines(r.level.id === "low" && r.meta && r.meta.numeroNovo ? T(r.headline) : T(r.level.summary), CW - 12);
    const vh = 12 + vLines.length * 4.4;
    doc.rect(M, y, CW, vh, "F"); doc.setFillColor(...lv); doc.rect(M, y, 2, vh, "F");
    font(8, "bold", lv); text(T("VEREDITO"), M + 7, y + 6);
    font(10.5, "bold", C.text); vLines.forEach((l, i) => text(l, M + 7, y + 11.5 + i * 4.4));
    y += vh + 6;
    // Recado do Tico (reação conforme o resultado)
    {
      const ph = r.percent >= 50, med = !ph && r.percent >= 25, nn = !ph && !med && r.meta && r.meta.numeroNovo, nm = ph || med || nn ? "tico-alerta" : "tico-feliz";
      const msg = ph ? "Opa! Isso tem cara de golpe. Não clique, não responda e não pague."
        : med ? "Hmm, tem algo estranho aqui. Confirme com a empresa por outro canal antes de clicar ou responder."
        : nn ? "Quem diz que trocou de número pode ser golpista. Ligue para o número antigo e ouça a voz da pessoa antes de responder."
        : "Tudo tranquilo por aqui! Mesmo assim, nunca passe senha ou código por e-mail.";
      const bc = ph ? C.bad : med || nn ? [200, 130, 0] : C.ok, bx = M + 36, bw = CW - 36;
      font(9.5, "normal", C.text); const ml = lines(T(msg), bw - 10); const bh = 10 + ml.length * 4.3;
      drawImg(nm, M, y - 3, 32);
      doc.setFillColor(...lerp(bc, [255, 255, 255], 0.9)); doc.setDrawColor(...bc); doc.setLineWidth(0.5); doc.roundedRect(bx, y + 2, bw, bh, 4, 4, "FD");
      doc.triangle(bx, y + 9, bx - 4, y + 11, bx, y + 13, "F");
      font(8, "bold", bc); text(T(ph ? "TICO ESTÁ EM ALERTA" : med ? "TICO FICOU DESCONFIADO" : "TICO APROVOU"), bx + 5, y + 7.5);
      font(9.5, "normal", C.text); ml.forEach((l, i) => text(l, bx + 5, y + 12.3 + i * 4.3));
      y += Math.max(bh + 6, 28);
    }

    // Cards de métricas
    const cards = [
      ["SINAIS", String(r.signals.length), r.signals.filter(s => s.sev === "critical").length + " " + T("críticos")],
      ["LINKS", String(r.urls.length), r.urls.filter(u => u.flags.length).length + " " + T("com alerta")],
      ["IA LOCAL", Math.round(r.parts.ml * 100) + "%", r.useML ? "LR + Naive Bayes" : T("desativada")],
      ["PLATAFORMA", r.platform.id === "unknown" ? "?" : r.platform.name.split(" ")[0], T(r.platform.id === "unknown" ? "não identificada" : "detectada")]
    ];
    const cw = (CW - 9) / 4;
    cards.forEach((c, i) => {
      const x = M + i * (cw + 3);
      doc.setFillColor(...C.ink); doc.roundedRect(x, y, cw, 20, 3, 3, "F");
      doc.setFillColor(...(i === 0 ? lv : C.neon)); doc.roundedRect(x + 3, y + 0.8, cw - 6, 0.9, 0.4, 0.4, "F");
      font(6.5, "bold", C.neon); text(T(c[0]), x + 3, y + 5.5);
      font(c[1].length > 6 ? 12 : 15, "bold", C.white); text(c[1].slice(0, 12), x + 3, y + 13.2);
      font(6.5, "normal", [190, 225, 250]); text(c[2], x + 3, y + 17.5);
    });
    y += 26;

    /* ------------------- RESUMO: o que preocupa x o que está ok ------------------- */
    {
      const bad = r.signals.slice(0, 7).map(sg => campo(T(sg.label)));
      const good = (r.trust || []).map(t => campo(T(t)));
      r.msChecklist.filter(c => c.status === "clear").forEach(c => { const t = T(c.text); good.push(T("Sem sinal de:") + " " + t.charAt(0).toLowerCase() + t.slice(1)); });
      if (r.headers.present) ["spf", "dkim", "dmarc"].forEach(k => { if (/pass/.test(r.headers.auth[k] || "")) good.push(k.toUpperCase() + " " + T("confere (remetente autenticado)")); });
      if (!r.urls.some(u => u.flags.length) && r.urls.length) good.push(T("Links sem alertas extras"));
      const semRuim = !bad.length; if (semRuim) bad.push(T("Nenhum sinal suspeito encontrado pelas regras"));
      const half = (CW - 4) / 2;
      font(8, "normal", C.text); // mede as linhas com a mesma fonte usada para escrever
      const colH = list => list.slice(0, 7).reduce((h, t) => h + lines(t, half - 12).length * 3.8 + 1.2, 0);
      const goodL = good.slice(0, 7);
      const bh = Math.max(colH(bad), colH(goodL.length ? goodL : ["-"])) + 19;
      ensure(bh + 4);
      [[M, "O QUE PREOCUPA (A MELHORAR)", bad, C.bad, "X"], [M + half + 4, "O QUE ESTÁ OK", goodL.length ? goodL : [T("Nada a favor encontrado: trate com cautela")], C.ok, "OK"]].forEach(([x, title, list, col, mark]) => {
        doc.setFillColor(...lerp(col, [255, 255, 255], 0.9)); doc.setDrawColor(...col); doc.setLineWidth(0.5);
        doc.roundedRect(x, y, half, bh, 3, 3, "FD");
        doc.setFillColor(...col); doc.roundedRect(x + 3, y + 3, half - 6, 6.5, 3, 3, "F");
        font(8, "bold", C.white); text(T(title) + "  (" + (semRuim && col === C.bad ? 0 : list.length) + ")", x + 6, y + 7.5);
        let yy = y + 15;
        list.slice(0, 7).forEach(t => {
          // ícone centralizado na altura da 1ª linha (centro óptico de letra 8pt = base - 1mm)
          const cyM = yy - 1.0, fs = mark === "OK" ? 5.2 : 6.5;
          doc.setFillColor(...col); doc.circle(x + 6, cyM, 2.1, "F");
          font(fs, "bold", C.white); text(semRuim && col === C.bad ? "OK" : mark, x + 6, cyM + fs * 0.3528 * 0.36, { align: "center" });
          font(8, "normal", C.text); lines(t, half - 12).forEach(l => { text(l, x + 10, yy); yy += 3.8; });
          yy += 1.2;
        });
        const nm = mark === "OK" ? (r.percent >= 50 ? "concha-alerta" : "concha-feliz") : (r.percent >= 50 ? "siba-alerta" : "siba-feliz"); // em risco alto ninguém sorri
        doc.setFillColor(...lerp(col, [255, 255, 255], 0.9)); doc.roundedRect(x + half - 27, y + 2, 24, 8.5, 3, 3, "F");
        drawImg(nm, x + half - 24, y - 9, 22);
      });
      y += bh + 5;
      // O que fazer agora (3 passos)
      const now = r.recommendations.now.slice(0, 3);
      const nl = now.map(t => lines(T(t), CW - 40)); // espaço à direita para a Lumi
      const nh = 10 + nl.reduce((h, l) => h + l.length * 3.9 + 1, 0);
      ensure(nh + 3);
      doc.setFillColor(...lerp(C.coral, [255, 255, 255], 0.88)); doc.setDrawColor(...C.coral); doc.roundedRect(M, y, CW, nh, 3, 3, "FD");
      font(8, "bold", C.coral); text(T("O QUE FAZER AGORA"), M + 5, y + 6);
      drawImg(r.percent >= 50 ? "lumi-alerta" : "lumi-feliz", M + CW - 26, y - 8, 22);
      let yy = y + 11;
      nl.forEach((ls, i) => { font(8.5, "bold", C.coral); text(String(i + 1) + ".", M + 5, yy); font(8.5, "normal", C.text); ls.forEach(l => { text(l, M + 11, yy); yy += 3.9; }); yy += 1; });
      y += nh + 4;
    }

    /* ------------------------------ 01 ALVO ------------------------------ */
    section("01", "Alvo analisado");
    tip("siba", "Doutor Siba: quem mandou de verdade?", r.sender.reg
      ? `O nome que aparece no "De:" pode ser qualquer um. Quem manda de verdade é o domínio real: ${campo(r.sender.reg)}. Compare com o site oficial da empresa.`
      : "Não veio remetente. Então olhe com ainda mais cuidado para o link e para o que a mensagem pede.", C.cyan);
    const kv = [
      ["Remetente", campo(r.sender.raw) || T("(não informado)")],
      ["Domínio real", (campo(r.sender.reg) || "-") + "  (" + T(r.sender.provider.name) + ")"],
      ["Assunto", campo(r.subject) || T("(não informado)")],
      ["Plataforma", T(r.platform.name) + (r.platform.evidence.length ? "  - " + campo(r.platform.evidence.slice(0, 2).map(T).join("; ")) : "")],
      ["Marcas citadas", r.brandsMentioned.join(", ") || "-"],
      ["Autenticação", r.headers.present ? campo(`SPF=${r.headers.auth.spf || "?"}  DKIM=${r.headers.auth.dkim || "?"}  DMARC=${r.headers.auth.dmarc || "?"}`) : T("cabeçalhos não fornecidos")]
    ];
    if (r.headers.replyTo) kv.push(["Reply-To", campo(r.headers.replyTo)]);
    thead([["CAMPO", M + 4], ["O QUE O ISCA VIU", M + 44]]);
    kv.forEach(([k, v], i) => {
      font(9, "normal", C.text); const vl = lines(v, CW - 48), h = vl.length * 4.2 + 4.4;
      ensure(h);
      doc.setFillColor(...(i % 2 ? C.white : C.soft)); doc.rect(M, y, CW, h, "F");
      font(7.3, "bold", C.muted); text(T(k).toUpperCase(), M + 4, y + 5.2);
      font(9, k === "Domínio real" ? "bold" : "normal", C.text); vl.forEach((l, j) => text(l, M + 44, y + 5.2 + j * 4.2));
      y += h;
    });
    // Lendo o cabeçalho: só quando o cabeçalho foi colado
    const cab = K.cabecalho ? K.cabecalho.modelo(r, K.engine) : { present: false };
    if (cab.present) {
      y += 5; ensure(30);
      thead([["CABEÇALHO", M + 4], ["O QUE O ISCA LEU", M + 44]]);
      const cl = cab.linhas.map(l => [l.campo, (l.ok === true ? "[ok] " : l.ok === false ? "[" + T("atenção") + "] " : "") + desarma(l.valor) + (l.porque ? "  -  " + T(l.porque) : ""), l.ok === false]);
      cab.auth.forEach(a => cl.push([a.nome, (desarma(a.valor) || T("não informado")) + (a.dominio ? "  (" + T("avaliou") + " " + desarma(a.dominio) + ")" : ""), false]));
      if (cab.alinhado) cl.push(["Alinhamento", cab.alinhado === "autenticação falhou" ? T(cab.alinhado) : T(cab.alinhado) + " " + T("com o remetente"), false]);
      if (cab.nota) cl.push(["Nota", desarma(T(cab.nota)), false]);
      cl.forEach(([k, v, aviso], i) => {
        font(9, aviso ? "bold" : "normal", C.text); const vl = lines(v, CW - 48), h = vl.length * 4.2 + 4.4;
        ensure(h);
        doc.setFillColor(...(i % 2 ? C.white : C.soft)); doc.rect(M, y, CW, h, "F");
        font(7.3, "bold", C.muted); text(T(k).toUpperCase(), M + 4, y + 5.2);
        font(9, aviso ? "bold" : "normal", aviso ? C.coral : C.text); vl.forEach((l, j) => text(l, M + 44, y + 5.2 + j * 4.2));
        y += h;
      });
      if (cab.caminho.length) {
        y += 4; ensure(20);
        thead([["CAMINHO DA MENSAGEM (mais recente primeiro)", M + 4]]);
        font(8, "normal", C.muted); lines(T(cab.leitura), CW - 8).forEach(l => { ensure(4.5); text(l, M + 4, y + 4); y += 4; });
        y += 2;
        cab.caminho.forEach((c, i) => {
          const t = (i + 1) + ". " + desarma(c.de) + (c.ip ? " [" + desarma(c.ip) + "]" : "") + "  ->  " + desarma(c.por) + (c.entregou ? "   << " + T("chegou de fora aqui") : "");
          font(9, c.entregou ? "bold" : "normal", C.text); const vl = lines(t, CW - 12), h = vl.length * 4.2 + 3;
          ensure(h); vl.forEach((l, j) => text(l, M + 6, y + 4 + j * 4.2)); y += h;
        });
        if (cab.omitidos) { font(8, "normal", C.muted); ensure(5); text(T(`Mais ${cab.omitidos} passagens antigas não mostradas.`), M + 6, y + 4); y += 5; }
      }
      y += 2; font(8.5, "bold", C.text); lines(T(cab.frase), CW - 8).forEach(l => { ensure(4.5); text(l, M + 4, y + 4); y += 4.4; });
    }
    if (r.simulation) { y += 3; font(8.5, "bold", C.text); lines(T("Cabeçalho " + r.simulation.cabecalho + ": tem a marca de uma ferramenta de teste de conscientização. Se a sua empresa faz esses testes, provavelmente é um. Mesmo assim, trate como golpe: não clique e denuncie pelo botão de phishing. A porcentagem não muda."), CW - 8).forEach(l => { ensure(4.5); text(l, M + 4, y + 4); y += 4.4; }); }
    tend();

    /* ------------------------------ 02 MOTOR ------------------------------ */
    section("02", "Motor de decisão");
    tip("lumi", "Lumi: como cheguei nesse número", "Eu junto três opiniões: as regras de segurança (55%), a IA treinada aqui mesmo no navegador (30%) e a semelhança com golpes conhecidos (15%).", [120, 80, 220]);
    {
      const bars = [
        ["Heurística (regras) - peso 55%", r.parts.heuristic, T(r.parts.heuristicPoints + " pontos de sinais")],
        ["IA local (TF-IDF + LR + NB) - peso 30%", r.useML ? r.parts.ml : 0, r.useML ? `LR ${Math.round(r.parts.lr * 100)}% | NB ${Math.round(r.parts.nb * 100)}%` : T("desativada")],
        ["Similaridade com campanhas - peso 15%", r.parts.similarity, r.campaigns[0] ? T(r.campaigns[0].campaign) : "-"],
        ["RESULTADO FINAL", r.percent / 100, T("nível") + " " + T(r.level.label)]
      ];
      font(8, "normal", C.muted);
      const terms = r.aiTerms.length && r.useML ? lines(T("Termos que mais pesaram para a IA:") + " " + campo(r.aiTerms.slice(0, 8).join(", ")), CW - 10) : [];
      const ch = 7 + 3 * 13 + 15 + (terms.length ? terms.length * 3.5 + 2 : 0);
      ensure(ch + 3);
      doc.setFillColor(...C.soft); doc.setDrawColor(...C.line); doc.setLineWidth(0.3); doc.roundedRect(M, y, CW, ch, 3, 3, "FD");
      let yy = y + 7; const bx = M + 5, bw = CW - 10;
      bars.forEach(([lab, v, sub], i) => {
        const fin = i === 3, bh = fin ? 4.2 : 2.6;
        font(fin ? 9 : 8.5, fin ? "bold" : "normal", C.text); text(T(lab), bx, yy);
        font(fin ? 10 : 8.5, "bold", fin ? lv : C.text); text(Math.round(v * 100) + "%", bx + bw, yy, { align: "right" });
        yy += 2.2;
        doc.setFillColor(...C.line); doc.roundedRect(bx, yy, bw, bh, bh / 2, bh / 2, "F");
        doc.setFillColor(...(fin ? lv : C.cyan)); doc.roundedRect(bx, yy, Math.max(bh, bw * v), bh, bh / 2, bh / 2, "F");
        yy += bh + 3.4; font(7, "normal", C.muted); text(sub, bx, yy); yy += fin ? 5 : 5.2;
      });
      if (terms.length) { font(8, "italic", C.muted); terms.forEach(l => { text(l, bx, yy); yy += 3.5; }); }
      y += ch + 6;
    }

    /* ------------------------------ 03 VETORES ------------------------------ */
    section("03", "Vetores de ataque identificados");
    if (!r.attackTypes.length) para(T("Nenhum vetor de ataque dominante identificado."), 9, C.muted);
    r.attackTypes.forEach(t => {
      font(8.3, "normal", C.muted); const dl = lines(T(t.desc), CW - 12);
      const srcY = 14 + dl.length * 3.8 + 0.6, h = srcY + 3.4;
      ensure(h + 3);
      doc.setFillColor(...C.soft); doc.setDrawColor(...C.line); doc.setLineWidth(0.3); doc.roundedRect(M, y, CW, h, 2.5, 2.5, "FD");
      doc.setFillColor(...C.cyan); doc.roundedRect(M, y, 1.6, h, 0.8, 0.8, "F");
      font(9.5, "bold", C.text); text(T(t.name), M + 5, y + 6.2);
      doc.setFillColor(...C.cyan); doc.roundedRect(W - M - 18, y + 2.6, 14, 5.2, 2.6, 2.6, "F");
      font(7.8, "bold", C.white); text(Math.round(t.share * 100) + "%", W - M - 11, y + 6.1, { align: "center" });
      doc.setFillColor(...C.line); doc.roundedRect(M + 5, y + 8.8, CW - 27, 1.3, 0.6, 0.6, "F");
      doc.setFillColor(...C.cyan); doc.roundedRect(M + 5, y + 8.8, Math.max(1.3, (CW - 27) * t.share), 1.3, 0.6, 0.6, "F");
      font(8.3, "normal", C.muted); dl.forEach((l, i) => text(l, M + 5, y + 14 + i * 3.8));
      font(7, "normal", C.cyan); text(T("Fontes:") + " " + t.sources.map(s => K.SOURCES[s].name.split(" ")[0]).join(", "), M + 5, y + srcY);
      y += h + 3;
    });
    // Gatilhos de engenharia social: só explica, a porcentagem não muda
    {
      const gat = r.gatilhos || [], on = gat.filter(g => g.ativo);
      ensure(12); font(9.5, "bold", C.text); text(T("Gatilhos usados"), M, y + 4); y += 7;
      para(on.length ? on.map(g => T(g.nome)).join(", ") + "." : T("Nenhum dos seis gatilhos de engenharia social (urgência, autoridade, medo, sigilo, rotina de trabalho, curiosidade ou recompensa) apareceu no texto."), 9, C.text);
      on.forEach(g => para("- " + T(g.nome) + (g.frases.length ? ': "' + campo(g.frases[0]) + '"' : "") + " - " + T(g.explica), 8.3, C.muted, 3));
      if (on.length && r.level.id === "low") para(T("Poucos sinais - isso é comum em e-mail legítimo. Se algo pedir pressa, sigilo ou dinheiro, confira por outro canal."), 8.3, C.muted);
      else if (on.length >= 2) para(T("Golpes costumam juntar 2 ou mais gatilhos. Se sentir pressa, medo ou sigilo, pare e confira por outro canal."), 8.3, C.muted);
    }
    y += 2;

    /* ------------------------------ 04 SINAIS ------------------------------ */
    section("04", `Sinais encontrados (${r.signals.length})`);
    if (!r.signals.length) para(T("Nenhum padrão suspeito específico identificado pelas regras."), 9, C.muted);
    else {
      const crit = r.signals.filter(s => s.sev === "critical").length, alto = r.signals.filter(s => s.sev === "high").length;
      tip("tico", "Tico explica os sinais", crit || alto
        ? `Achei ${crit ? crit + (crit > 1 ? " sinais críticos" : " sinal crítico") : ""}${crit && alto ? " e " : ""}${alto ? alto + (alto > 1 ? " altos" : " alto") : ""}. Cada sinal soma pontos: quanto mais grave, mais pesa no resultado.`
        : "Só apareceram sinais leves. Cada um soma alguns pontos, mas sozinhos não condenam a mensagem.", crit ? C.bad : [200, 130, 0]);
      const head = () => thead([["NÍVEL", M + 4], ["SINAL E EVIDÊNCIA", M + 29], ["PONTOS", W - M - 4, "right"]]);
      ensure(24); head();
      r.signals.forEach((s, i) => {
        const [lab, c0] = SEV[s.sev] || SEV.low, col = hex(c0);
        font(9, "bold", C.text); const tl = lines(campo(T(s.label)), CW - 48);
        font(7.5, "normal", C.muted, "courier"); const ml = s.matches.length ? lines(T("evidência:") + " " + campo(s.matches.slice(0, 4).join(" | ")), CW - 48) : [];
        const h = 6.9 + (tl.length - 1) * 4.3 + (ml.length ? 5 + (ml.length - 1) * 3.5 : 0) + 3.6;
        if (y + h > H - 16) { doc.addPage(); pageChrome(false); head(); }
        doc.setFillColor(...(i % 2 ? C.white : C.soft)); doc.rect(M, y, CW, h, "F");
        doc.setFillColor(...col); doc.rect(M, y, 1.2, h, "F");
        const b0 = y + 6.9;
        doc.roundedRect(M + 4, b0 - 3.8, 20, 5.3, 2.65, 2.65, "F");
        font(6.8, "bold", C.white); text(T(lab), M + 14, b0 - 0.3, { align: "center" });
        font(9, "bold", C.text); tl.forEach((l, j) => text(l, M + 29, b0 + j * 4.3));
        const e0 = b0 + (tl.length - 1) * 4.3 + 5;
        font(7.5, "normal", C.muted, "courier"); ml.forEach((l, j) => text(l, M + 29, e0 + j * 3.5));
        font(9, "bold", col); text("+" + s.pts, W - M - 4, b0, { align: "right" });
        y += h;
      });
      tend();
    }

    /* ------------------------------ 05 LINKS ------------------------------ */
    section("05", `Links identificados (${r.urls.length}) - desarmados`);
    if (r.meta.linkEscondido || r.meta.linkTalvez) para(T("A análise foi feita por uma imagem, e a imagem não mostra para onde um botão leva.") + " " + T(r.meta.linkEscondido ? "O botão desta mensagem ainda não foi conferido." : "Se a mensagem tiver botão ou link, ele ainda não foi conferido.") + (r.urls.length ? " " + T("Abaixo, só os endereços que estavam escritos na imagem, desarmados.") : ""), 9, C.muted), y += 2;
    else if (!r.urls.length) para(T(/OCR|câmera/i.test(r.meta.source) ? "Nenhum endereço escrito foi lido na imagem." : "Nenhum link encontrado no conteúdo."), 9, C.muted);
    else para(T("Os links abaixo foram desarmados (hxxp e [.]) para ninguém clicar sem querer."), 8, C.muted), y += 2;
    r.urls.slice(0, 14).forEach(u => {
      font(7.8, "normal", C.neon, "courier"); const ul = lines(campo(u.defanged), CW - 8);
      font(7.8, "normal", C.text); const fl = u.flags.length ? lines(campo(u.flags.map(f => T(f.label)).join(" | ")), CW - 8) : [T("sem alertas extras na URL")];
      const h = 5 + ul.length * 3.6 + 3 + fl.length * 3.7 + 2.5;
      ensure(h + 3);
      const bad = u.flags.length, col = bad ? hex("#e0335f") : C.ok;
      doc.setFillColor(...lerp(col, [255, 255, 255], 0.92)); doc.setDrawColor(...col); doc.setLineWidth(0.35); doc.roundedRect(M, y, CW, h, 2.5, 2.5, "FD");
      doc.setFillColor(...C.ink); doc.roundedRect(M, y, CW, ul.length * 3.6 + 4.6, 2.5, 2.5, "F"); doc.rect(M, y + 2, CW, ul.length * 3.6 + 2.6, "F");
      font(7.8, "normal", C.neon, "courier"); ul.forEach((l, i) => text(l, M + 4, y + 4.6 + i * 3.6));
      let yy = y + ul.length * 3.6 + 8.6;
      font(7.8, "normal", bad ? col : C.muted); fl.forEach(l => { text(l, M + 4, yy); yy += 3.7; });
      y += h + 3;
    });
    y += 2;

    /* ------------------------------ 06 CAMPANHAS ------------------------------ */
    section("06", "Golpes conhecidos mais parecidos com este e-mail");
    {
      const top = r.campaigns[0];
      tip("siba", "Doutor Siba compara com golpes conhecidos", top
        ? `O mais parecido é "${top.campaign}" (${Math.round(top.similarity * 100)}% igual). Golpista costuma reciclar o mesmo roteiro, só troca a marca.`
        : "Não achei nenhum golpe conhecido parecido. Isso não quer dizer que é seguro: pode ser um golpe novo.", C.cyan);
      if (r.campaigns.length) {
        const head = () => thead([["SEMELHANÇA", M + 4], ["GOLPE CONHECIDO E EXEMPLO", M + 31]]);
        ensure(20); head();
        r.campaigns.forEach((c, i) => {
          // cor própria (não o azul do número da seção): quanto mais parecido, mais quente
          const sim = Math.round(c.similarity * 100), sc = hex(sim >= 60 ? "#e0335f" : sim >= 35 ? "#e0761f" : "#6b7a90");
          font(7.8, "normal", C.muted); const sl = lines(T("Exemplo do golpe:") + " " + c.sample, CW - 35).slice(0, 2);
          const h = 6.6 + 4.6 + sl.length * 3.6 + 2;
          if (y + h > H - 16) { doc.addPage(); pageChrome(false); head(); }
          doc.setFillColor(...(i % 2 ? C.white : C.soft)); doc.rect(M, y, CW, h, "F");
          const b0 = y + 6.6;
          doc.setFillColor(...lerp(sc, [255, 255, 255], 0.88)); doc.setDrawColor(...sc); doc.setLineWidth(0.35); doc.roundedRect(M + 3, b0 - 4.1, 23, 5.6, 2.8, 2.8, "FD");
          font(8, "bold", sc); text(sim + "% " + T("igual"), M + 14.5, b0 - 0.2, { align: "center" });
          font(9, "bold", C.text); text(T(c.campaign), M + 31, b0);
          font(7.8, "normal", C.muted); sl.forEach((l, j) => text(l, M + 31, b0 + 4.6 + j * 3.6));
          y += h;
        });
        tend();
      }
    }
    if (r.trust && r.trust.length) box("Evidências a favor da legitimidade", r.trust.map(t => campo(T(t))), C.ok);
    (r.facts || []).slice(0, 3).forEach(fx => box("Oficialmente - " + fx.brand, fx.facts.map(T).concat(fx.source ? [T("Fonte:") + " " + fx.source.name + " - " + fx.source.url] : []), C.cyan));

    /* ------------------------------ 07 CHECKLIST ------------------------------ */
    section("07", "Checklist Microsoft - 10 sinais de phishing");
    {
      const found = r.msChecklist.filter(c => c.status === "found").length;
      tip("concha", "Concha confere a lista", `${found} de 10 sinais da lista da Microsoft apareceram. O "depende" é o que só você sabe, por exemplo, se estava esperando essa mensagem.`, found >= 3 ? C.bad : C.ok);
      const head = () => thead([["#", M + 4], ["SINAL DE PHISHING", M + 12], ["SITUAÇÃO", W - M - 4, "right"]]);
      ensure(20); head();
      r.msChecklist.forEach((c, i) => {
        const st = c.status === "found" ? [T("PRESENTE"), hex("#ff3d6e")] : c.status === "clear" ? [T("AUSENTE"), hex("#0c9a6c")] : [T("DEPENDE"), C.muted];
        font(8.6, c.status === "found" ? "bold" : "normal", C.text); const tl = lines(T(c.text), CW - 44);
        const h = 6.4 + (tl.length - 1) * 4 + 2.6;
        if (y + h > H - 16) { doc.addPage(); pageChrome(false); head(); }
        doc.setFillColor(...(i % 2 ? C.white : C.soft)); doc.rect(M, y, CW, h, "F");
        const b0 = y + 5.6;
        font(8.6, "bold", C.muted); text(String(c.id), M + 4, b0);
        font(8.6, c.status === "found" ? "bold" : "normal", c.status === "found" ? C.text : C.muted); tl.forEach((l, j) => text(l, M + 12, b0 + j * 4));
        doc.setFillColor(...st[1]); doc.roundedRect(W - M - 24, b0 - 3.7, 20, 5, 2.5, 2.5, "F");
        font(6.6, "bold", C.white); text(st[0], W - M - 14, b0 - 0.4, { align: "center" });
        y += h;
      });
      tend();
    }

    /* ------------------------------ 08 PLANO ------------------------------ */
    {
      const rec = { now: r.recommendations.now.map(T), safe: r.recommendations.safe.map(T), ifClicked: r.recommendations.ifClicked.map(T), report: r.recommendations.report }, ph = r.percent >= 50;
      section("08", "Plano de ação", 52 + boxH(rec.now));
      tip("lumi", "Lumi monta o seu plano", ph ? "Siga na ordem: primeiro não clique, depois denuncie. Se você já clicou ou passou algum dado, vá direto para o último quadro." : "Mesmo parecendo tranquilo, o caminho mais seguro é sempre o oficial: app ou endereço digitado por você.", [120, 80, 220]);
      box("Agora", rec.now, C.coral);
      box("Como denunciar - " + rec.report.platform, rec.report.steps.map(T).concat(rec.report.channels.map(c => T(c.name) + ": " + T(c.how) + (c.url ? " (" + c.url + ")" : ""))), C.cyan);
      box("Acessar com segurança", rec.safe, C.ok);
      box("Se você já clicou ou informou dados", rec.ifClicked, C.bad);
    }

    /* ------------------------------ 09 CONTEUDO ------------------------------ */
    section("09", "Conteúdo analisado (trecho)");
    const content = (r.subject ? T("Assunto") + ": " + String(r.subject).slice(0, MAX_CAMPO) + "\n\n" : "") + (r.body || T("(vazio)"));
    font(7.8, "normal", C.text, "courier");
    const cl = lines(desarma(content.slice(0, 2600)) + (content.length > 2600 ? "\n[... " + T("truncado") + " ...]" : ""), CW - 8);
    ensure(20);
    doc.setFillColor(...C.ink); doc.roundedRect(M, y, CW, 8, 2.5, 2.5, "F"); doc.rect(M, y + 4, CW, 4, "F");
    doc.setFillColor(...C.coral); doc.circle(M + 5, y + 4, 1.1, "F"); doc.setFillColor(...C.sand); doc.circle(M + 9, y + 4, 1.1, "F"); doc.setFillColor(...C.neon); doc.circle(M + 13, y + 4, 1.1, "F");
    font(7, "bold", C.neon); text(T("MENSAGEM ANALISADA  |  SÓ LEITURA, LINKS NÃO CLICÁVEIS"), M + 18, y + 5.1);
    y += 8 + 4.5;
    let i0 = 0;
    while (i0 < cl.length) {
      const avail = Math.max(1, Math.floor((H - 18 - y) / 3.6) - 1);
      const chunk = cl.slice(i0, i0 + avail);
      if (chunk.length < 2 && i0 < cl.length - 1) { doc.addPage(); pageChrome(false); continue; }
      doc.setFillColor(...C.soft); doc.rect(M, y - 4.5, CW, chunk.length * 3.6 + 4, "F");
      doc.setFillColor(...C.cyan); doc.rect(M, y - 4.5, 0.8, chunk.length * 3.6 + 4, "F");
      font(7.8, "normal", C.text, "courier"); chunk.forEach((l, i) => text(l, M + 4, y + i * 3.6));
      y += chunk.length * 3.6 + 3; i0 += chunk.length;
      if (i0 < cl.length) { doc.addPage(); pageChrome(false); }
    }
    y += 3;

    /* ------------------------------ FONTES ------------------------------ */
    // A lista continua na página seguinte quando não cabe: nenhuma fonte fica por baixo do rodapé
    {
      section("10", "Base de conhecimento e aviso", 70);
      tip("concha", "Concha: um recado importante", "Este laudo é indicativo: não prova que é fraude nem garante que é seguro. Ele foi feito offline pelo ISCA, e o conteúdo do e-mail nunca saiu deste computador.", C.ok);
      font(7.8, "normal", C.muted);
      // as páginas "br_" (calibragem brasileira) ficam só no Sobre, para o laudo não ficar comprido
      const src = Object.entries(K.SOURCES).filter(([k]) => !k.startsWith("br_")).map(([, s]) => lines(s.name + " - " + s.url, CW - 12));
      const alt = l => l.length * 3.5 + 1, LIM = H - 18;
      for (let i = 0; i < src.length;) {
        if (y + 8 + alt(src[i]) > LIM) { doc.addPage(); pageChrome(false); }
        let j = i, sh = 8; while (j < src.length && y + sh + alt(src[j]) <= LIM) sh += alt(src[j++]);
        doc.setFillColor(...C.soft); doc.setDrawColor(...C.line); doc.setLineWidth(0.3); doc.roundedRect(M, y, CW, sh, 3, 3, "FD");
        let yy = y + 6;
        for (; i < j; i++) { doc.setFillColor(...C.cyan); doc.circle(M + 5, yy - 1, 0.9, "F"); font(7.8, "normal", C.muted); src[i].forEach(t => { text(t, M + 8.5, yy); yy += 3.5; }); yy += 1; }
        y += sh + 6;
      }
    }

    // Painel de despedida com a turma: fecha todo laudo, sempre no pé da última página
    {
      const ph = 46; ensure(ph + 4);
      const py = H - 16 - ph - 2;
      if (IMG.final) drawImg("final", M, py, CW, ph); else water(M, py, CW, ph);
      doc.setFillColor(3, 27, 67); alpha(0.35); doc.rect(M, py, CW, ph, "F");
      for (let i = 0; i < 20; i++) { alpha(0.45 * (1 - i / 20)); doc.rect(M + i * 4, py, 4.05, ph, "F"); }
      alpha(1);
      doc.setDrawColor(...C.neon); doc.setLineWidth(0.4); doc.roundedRect(M, py, CW, ph, 3, 3, "S");
      bubbles([[M + 88, py + 9, 1.3], [M + 93, py + 15, 0.8], [M + 84, py + 20, 0.6]]);
      font(7.5, "bold", C.neon); text(T("A TURMA DO ISCA LEMBRA"), M + 7, py + 12);
      font(15, "bold", C.white); text(T("Na dúvida, não clique."), M + 7, py + 21);
      font(9, "normal", [215, 238, 255]); lines(T("Abra o app ou digite você mesmo o endereço oficial. E conte para alguém: golpe que a gente conhece não pega."), 74).forEach((l, i) => text(l, M + 7, py + 28 + i * 4.2));
      [["siba", 24], ["concha", 22], ["lumi", 22], ["tico", 26]].forEach(([n, w], i) => drawImg(mood(n), M + 89 + i * 22, py + ph - 5 - w * 0.95, w));
    }

    footer();
    const stamp = local.replace(/[:T]/g, "-");
    doc.save(`${T("laudo-phishing")}-${T(r.level.label).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()}-${stamp}.pdf`);
    return id;
  }

  function hashCode(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

  K.pdf = { generate, prepare, IMG };
  prepare();
})();
