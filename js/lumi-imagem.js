/* =====================================================================
   ISCA — Imagens que a Lumi desenha no seu computador (canvas, sem internet)
   1) Mapa do ataque: do golpista até você, em 6 passos, a partir da última análise.
   2) Aviso para o grupo: imagem quadrada para mandar no WhatsApp da família ou do trabalho,
      com o link desarmado (hxxp e [.]) para ninguém clicar sem querer.
   As partes que não dependem de canvas (montar o conteúdo) ficam em dadosMapa/dadosAviso,
   testáveis em Node.
   ===================================================================== */
(function () {
  const K = (window.ISCA = window.ISCA || {});
  const FONTE = '"Segoe UI", system-ui, -apple-system, Roboto, Arial, sans-serif';
  const desarma = u => String(u || "").replace(/^http/i, "hxxp").replace(/\./g, "[.]");
  /* Desarma todo endereço solto no texto (site.com → site[.]com), com qualquer final: finais novos nascem todo mês,
     então não há lista. Sequência de pedaços com ponto vira endereço se algum pedaço depois do ponto começa com
     duas letras (golpe.page) ou se são quatro números (185.24.66.10). "1.234,00" e "10.30" ficam como estão. */
  const desarmaTexto = t => String(t || "").replace(/http(s?)(?=\s?:)/gi, "hxxp$1")
    .replace(/(?<![\p{L}\p{M}\p{N}-])[\p{L}\p{M}\p{N}-]+(?:[.。．｡][\p{L}\p{M}\p{N}-]+)+/gu, m =>
      /[.。．｡](?:\p{L}\p{M}*){2}|[.。．｡]xn--/iu.test(m) || /^\d{1,3}(?:[.。．｡]\d{1,3}){3}$/.test(m) ? m.replace(/[.。．｡]/g, "[.]") : m);
  const corta = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
  const COR = { low: "#22c55e", med: "#f5c542", high: "#fb7a3c", extreme: "#ff3d6e" };

  // ---------- O que cada imagem diz (sem desenho) ----------
  const PEDIDOS = [
    [["credentials", "mfa", "credential_harvest", "login_terceiro", "hosted_login"], "Sua senha, código ou token"],
    [["bec", "pay_first", "job_fee", "loan_fee", "money_gift", "sinal_pix", "conta_pix", "pix_terceiro", "bank_change", "pix_key", "financial", "advance_fee", "boleto"], "Dinheiro: Pix, boleto ou transferência"],
    [["personal_data"], "Seus dados pessoais (CPF, documento, endereço)"],
    [["card", "card_data"], "Os dados do seu cartão"],
    [["familiar_emergencia", "emotional"], "Um Pix urgente para “ajudar” alguém"],
    [["money_multiplier", "money_return", "get_rich", "crypto", "easy_job", "money_salary"], "Que você “invista” para ganhar muito"],
    [["attachment", "risky_file", "install"], "Que você abra um anexo ou instale um app"],
    [["callback", "voice_ht"], "Que você ligue para um número deles"],
    [["maquininha"], "Que você passe o cartão de novo"]
  ];
  function dadosMapa(r) {
    if (!r) return null;
    const ids = new Set((r.signals || []).map(s => s.id));
    const imp = (r.impersonated || [])[0];
    const s = r.sender || {};
    const disfarce = imp ? `${imp.name} (o oficial é ${imp.site})` : s.display ? `“${desarmaTexto(s.display)}”` : (r.campaigns && r.campaigns[0] && r.campaigns[0].similarity > 0.3 ? r.campaigns[0].campaign : "Alguém que você conhece ou uma empresa");
    const tipo = (r.attackTypes || [])[0];
    const canal = s.email ? `E-mail de ${desarma(s.email)}` : (tipo && tipo.channel && tipo.channel !== "E-mail" ? tipo.channel : "Mensagem (SMS, WhatsApp ou e-mail)");
    // cada gatilho com uma frase diferente da mensagem (sem repetir a mesma citação)
    const usadas = new Set();
    const iscas = (r.gatilhos || []).filter(g => g.ativo).slice(0, 3).map(g => {
      const fr = (g.frases || []).find(f => !usadas.has(f)); if (fr) usadas.add(fr);
      return g.nome + (fr ? `: “${desarmaTexto(corta(fr, 42))}”` : "");
    });
    if (!iscas.length) (r.signals || []).slice(0, 2).forEach(x => iscas.push(desarmaTexto(corta(x.label, 60))));
    const pedidos = PEDIDOS.filter(([lista]) => lista.some(id => ids.has(id) || [...ids].some(i => i.startsWith(id)))).map(p => p[1]).slice(0, 2);
    const urls = (r.urls || []).map(u => desarma(u.display || u.host)).filter(Boolean);
    const fones = (String(r.content || "").match(/\b0800[\s-]?\d{3}[\s-]?\d{4}\b|\(?\d{2}\)?\s?9?\d{4}-?\d{4}\b/g) || []).slice(0, 1);
    const txt = String(r.content || "").toLowerCase();
    const destino = urls.length ? [...new Set(urls)].slice(0, 2).join("  •  ")
      : /qr ?code|qrcode|codigo qr|código qr/.test(txt) ? "Um QR code: no celular, abre uma página falsa, longe dos filtros do e-mail"
      : fones.length ? "Telefone " + fones[0] + ": quem atende é o golpista"
      : /anexo|em anexo|\.(pdf|zip|rar|html?|exe|docm|xlsm)\b/.test(txt) ? "Um anexo: abrir pode instalar vírus ou pedir login falso"
      : /chave pix|pix para|faz(er)? (um )?pix|transfer/.test(txt) ? "Uma conta ou chave Pix do golpista"
      : "Sem link: o golpe segue na conversa com quem mandou";
    const rec = ((r.recommendations && r.recommendations.now) || []).slice(0, 2);
    return {
      pct: r.percent, nivel: r.level.label, cor: COR[r.level.id] || r.level.color,
      titulo: desarmaTexto(corta(r.headline || "Análise da mensagem", 120)),
      passos: [
        { ic: "🎭", t: "Quem finge ser", d: [disfarce] },
        { ic: "📨", t: "Por onde chegou", d: [canal + (tipo ? ` · ${tipo.name}` : "")] },
        { ic: "🎣", t: "A isca (o que mexe com você)", d: iscas.length ? iscas : ["Sem gatilho forte de pressão"] },
        { ic: "🪝", t: "O que querem de você", d: pedidos.length ? pedidos : ["Que você clique ou responda"] },
        { ic: "🌐", t: "Para onde leva", d: [destino] },
        { ic: "🛡️", t: "Você: o que fazer agora", d: rec.length ? rec.map(x => corta(x, 90)) : ["Não clique, não pague e não informe dados."] }
      ]
    };
  }
  function dadosAviso(fonte) {
    if (!fonte) return null;
    if (fonte.tipo === "link") {
      const res = fonte.res, ruins = (res.items || []).filter(i => i.state === "bad" || i.state === "warn").sort((a, b) => (b.pts || 0) - (a.pts || 0));
      return {
        pct: res.score, nivel: res.level.label, cor: COR[res.level.id] || "#ff3d6e", golpe: res.score >= 50,
        titulo: res.score >= 50 ? "Este link é golpe" : res.score >= 25 ? "Cuidado com este link" : "Este link parece seguro",
        alvo: "Link: " + ((res.u && res.u.defanged) || desarma(res.u && res.u.display)),
        sinais: ruins.slice(0, 3).map(i => desarmaTexto(corta(i.title, 110))),
        fazer: res.score >= 25 ? ["Não abra o link nem digite dados nele.", "Entre pelo app ou digitando o site oficial."] : ["Mesmo assim, prefira o app oficial."]
      };
    }
    const r = fonte.r, imp = (r.impersonated || [])[0], camp = r.campaigns && r.campaigns[0] && r.campaigns[0].similarity > 0.3 ? r.campaigns[0].campaign : "";
    const trecho = corta(desarmaTexto(String(r.body || r.content || "").slice(0, 2000)), 150);
    return {
      pct: r.percent, nivel: r.level.label, cor: COR[r.level.id] || r.level.color, golpe: r.percent >= 50,
      titulo: r.percent >= 50 ? (camp ? "Golpe circulando: " + corta(camp, 46) : imp ? `Golpe usando o nome ${imp.name}` : "Golpe circulando") : r.percent >= 25 ? "Mensagem suspeita circulando" : "Esta mensagem parece normal",
      alvo: "“" + trecho + "”",
      sinais: (r.signals || []).slice().sort((a, b) => b.pts - a.pts).slice(0, 3).map(s => desarmaTexto(corta(s.label, 110))),
      fazer: r.percent >= 25 ? ["Não clique, não responda e não faça Pix.", imp ? `Confira no app oficial (${imp.site}).` : "Confirme por outro caminho (ligue para a pessoa ou use o app oficial)."] : ["Na dúvida, confirme pelo app oficial."]
    };
  }
  // ---------- Opções do aviso (o usuário pode personalizar) ----------
  // O recado pronto depende do risco: só diz "é golpe" quando é golpe
  const PUBLICOS = {
    familia: { nome: "Família", recado: {
      golpe: "Gente, chegou isso aqui e é golpe. Não cliquem e não façam Pix!",
      duvida: "Gente, chegou isso aqui e está com cara de golpe. Não cliquem até confirmar por outro caminho.",
      ok: "Gente, conferi isso aqui no ISCA e parece seguro. Mesmo assim, na dúvida, usem o app oficial." } },
    trabalho: { nome: "Trabalho", recado: {
      golpe: "Pessoal, atenção: esta mensagem está circulando e é golpe. Não cliquem nem respondam.",
      duvida: "Pessoal, esta mensagem tem sinais de golpe. Antes de clicar, confirmem com a área responsável.",
      ok: "Pessoal, conferi este link e ele parece seguro. Qualquer dúvida, confirmem pelo canal oficial." } },
    amigos: { nome: "Amigos", recado: {
      golpe: "Galera, cuidado com essa! É golpe, não caiam.",
      duvida: "Galera, essa aqui está estranha. Não cliquem antes de confirmar.",
      ok: "Galera, conferi e parece tranquilo. Mas fiquem espertos mesmo assim." } },
    condominio: { nome: "Condomínio", recado: {
      golpe: "Vizinhos, está circulando este golpe. Não cliquem e avisem os mais velhos.",
      duvida: "Vizinhos, esta mensagem tem cara de golpe. Confirmem com a administração antes de qualquer pagamento.",
      ok: "Vizinhos, conferi este link e ele parece seguro. Pagamentos, sempre pelo canal da administradora." } }
  };
  const tomDe = pct => pct >= 50 ? "golpe" : pct >= 25 ? "duvida" : "ok";
  const tomFonte = f => { const d = dadosAviso(f); return d ? tomDe(d.pct) : "golpe"; };
  const recadoPadrao = (pub, tom) => (PUBLICOS[pub] || PUBLICOS.familia).recado[tom || "golpe"];
  const ehPadrao = t => Object.values(PUBLICOS).some(p => Object.values(p.recado).includes(String(t || "").trim()));
  function opcoesAviso(o, tom) {
    o = o || {}; const pub = PUBLICOS[o.publico] ? o.publico : "familia";
    return { publico: pub, titulo: String(o.titulo || "").trim().slice(0, 90), recado: o.recado === undefined ? recadoPadrao(pub, tom) : String(o.recado).trim().slice(0, 220), link: o.link !== false };
  }
  function textoAviso(fonte, o) {
    const d = dadosAviso(fonte); if (!d) return "";
    o = opcoesAviso(o, tomDe(d.pct));
    const tit = o.titulo || d.titulo;
    return (o.recado ? o.recado + "\n\n" : "") + `⚠️ *${tit}* (${d.pct}% · ${d.nivel})\n\n` + (o.link ? d.alvo + "\n\n" : "") + (d.sinais.length ? (d.golpe ? "*Como reconhecer:*\n" : "*Pontos de atenção:*\n") + d.sinais.map(x => "• " + x).join("\n") + "\n\n" : "") + "*O que fazer:*\n" + d.fazer.map(x => "• " + x).join("\n") + "\n\n_Conferido com o ISCA, detector de golpes que roda no próprio computador._";
  }

  // ---------- Desenho no estilo do laudo em PDF ----------
  // Paleta do laudo: azul-tinta, neon, ciano, texto escuro sobre fundo claro
  const P = { ink: "#052a73", noite: "#031b43", neon: "#6fdcff", cyan: "#0a86da", text: "#082846", muted: "#46647f", line: "#c8e4f5", soft: "#ecf8ff", ok: "#0a9a68", bad: "#d81d52" };
  const COR_LAUDO = { low: "#0c9a6c", med: "#d99a06", high: "#fb7a3c", extreme: "#ff3d6e" };
  const mistura = (hex, t) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (255 - v) * t)); return `rgb(${c.join(",")})`; };
  const IMGS = {};
  function carrega(src) {
    if (!IMGS[src]) IMGS[src] = new Promise(ok => { if (typeof Image === "undefined") return ok(null); const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
    return IMGS[src];
  }
  const recursos = () => Promise.all([carrega("assets/oceano/fundo.webp"), carrega("assets/personagens/logo.webp")]);
  // Endereço do ISCA, discreto no rodapé, para quem recebe a imagem saber onde conferir
  const SITE = "kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING";
  const RODAPE = 112; // altura reservada para o rodapé

  function caixa(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function linhas(c, txt, larg) {
    const out = []; let l = "";
    // Palavra maior que a caixa (link comprido) é quebrada letra a letra, para não vazar da caixa
    const partir = p => { const r = []; let q = ""; for (const ch of p) { if (q && c.measureText(q + ch).width > larg) { r.push(q); q = ch; } else q += ch; } if (q) r.push(q); return r; };
    String(txt).split(/\s+/).filter(Boolean).forEach(p0 => {
      const pedacos = c.measureText(p0).width > larg ? partir(p0) : [p0];
      pedacos.forEach((p, k) => {
        const t = l && k === 0 ? l + " " + p : (k === 0 ? p : null);
        if (t !== null && !(c.measureText(t).width > larg && l)) { l = t; return; }
        if (l) out.push(l); l = p;
      });
    });
    if (l) out.push(l); return out;
  }
  function tela(W, H) { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; return [cv, cv.getContext("2d")]; }
  const fnt = (c, px, peso) => { c.font = `${peso || 400} ${px}px ${FONTE}`; };
  function espaco(c, t, x, y, ls) { for (const ch of t) { c.fillText(ch, x, y); x += c.measureText(ch).width + ls; } }

  // Faixa de cima: a foto do mar do site com véu azul, marca do ISCA, título e cartão do risco
  function cabecalho(c, W, H, [mar, logo], d, kicker, titulo, sub) {
    if (mar) { const ratio = W / H, iw = mar.naturalWidth, ih = mar.naturalHeight; let sw = iw, sh = iw / ratio; if (sh > ih) { sh = ih; sw = ih * ratio; } c.drawImage(mar, (iw - sw) / 2, (ih - sh) * 0.3, sw, sh, 0, 0, W, H); }
    else { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1a8cdc"); g.addColorStop(1, "#083c8c"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    c.fillStyle = "rgba(3, 27, 67, .34)"; c.fillRect(0, 0, W, H);
    const v = c.createLinearGradient(0, 0, W * 0.7, 0); v.addColorStop(0, "rgba(3, 27, 67, .62)"); v.addColorStop(1, "rgba(3, 27, 67, 0)"); c.fillStyle = v; c.fillRect(0, 0, W, H);
    const M = 64;
    if (logo) c.drawImage(logo, M, 40, 58, 58 * logo.naturalHeight / logo.naturalWidth);
    c.fillStyle = "#fff"; fnt(c, 38, 800); c.fillText("ISCA", M + 74, 76);
    c.fillStyle = P.neon; fnt(c, 17, 800); espaco(c, "DETECTOR LOCAL DE PHISHING", M + 75, 100, 1.6);
    // cartão do risco à direita
    const cw = 250, ch = 200, cx = W - M - cw, cy = 40;
    caixa(c, cx, cy, cw, ch, 24); c.fillStyle = "rgba(3, 27, 67, .8)"; c.fill(); c.strokeStyle = P.neon; c.lineWidth = 1.6; c.stroke();
    c.textAlign = "center"; c.fillStyle = P.neon; fnt(c, 16, 800); espacoCentro(c, d.alvoRisco || "CHANCE DE GOLPE", cx + cw / 2, cy + 40, 1.4);
    c.fillStyle = "#fff"; fnt(c, 86, 900); c.fillText(d.pct + "%", cx + cw / 2, cy + 128);
    fnt(c, 22, 800); const pw = c.measureText(d.nivel).width + 46;
    caixa(c, cx + (cw - pw) / 2, cy + 146, pw, 38, 19); c.fillStyle = d.cor; c.fill(); c.fillStyle = "#fff"; c.fillText(d.nivel, cx + cw / 2, cy + 173);
    c.textAlign = "left";
    // título
    const tl = W - 2 * M - cw - 30;
    c.fillStyle = P.neon; fnt(c, 20, 800); espaco(c, kicker, M, 168, 1.6);
    c.fillStyle = "#fff"; fnt(c, 50, 800); let y = 222;
    linhas(c, titulo, tl).slice(0, 2).forEach(l => { c.fillText(l, M, y); y += 58; });
    c.fillStyle = P.neon; c.fillRect(M, y - 38, 84, 4);
    if (sub) { c.fillStyle = "#dcefff"; fnt(c, 24, 500); linhas(c, sub, W - 2 * M).slice(0, 3).forEach(l => { y += 6; c.fillText(l, M, y); y += 30; }); }
    // linha da cor do nível, como no laudo
    c.fillStyle = d.cor; c.fillRect(0, H - 6, W, 6);
  }
  function espacoCentro(c, t, x, y, ls) { c.textAlign = "left"; let w = 0; for (const ch of t) w += c.measureText(ch).width + ls; espaco(c, t, x - (w - ls) / 2, y, ls); c.textAlign = "center"; }
  function alturaCabecalho(W, titulo, sub) {
    const [, c] = tela(10, 10); fnt(c, 50, 800); const nt = Math.min(2, linhas(c, titulo, W - 128 - 280).length);
    fnt(c, 24, 500); const ns = sub ? Math.min(3, linhas(c, sub, W - 128).length) : 0;
    return Math.max(300, 222 + nt * 58 + ns * 36 + 34);
  }
  // Rodapé do laudo: faixa azul-tinta, selo neon "ISCA" e o aviso de que nada saiu do computador
  // Faixa azul com onda; à esquerda o selo, à direita duas linhas com respiro: o aviso e, abaixo, onde conferir
  function rodape(c, W, H, txt) {
    const topo = H - 92;
    c.fillStyle = P.ink; c.beginPath(); c.moveTo(0, topo);
    for (let x = 0; x <= W; x += 20) c.lineTo(x, topo + Math.sin(x / 60) * 5);
    c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
    const meio = topo + 48;
    caixa(c, 44, meio - 20, 118, 40, 20); c.fillStyle = P.neon; c.fill();
    c.fillStyle = P.ink; fnt(c, 21, 900); c.textAlign = "center"; c.fillText("ISCA", 103, meio + 8);
    c.fillStyle = "rgba(111, 220, 255, .35)"; c.fillRect(186, meio - 24, 2, 48);
    c.textAlign = "left"; c.fillStyle = "#e6f4ff"; fnt(c, 19, 600); c.fillText(txt, 212, meio - 6);
    c.fillStyle = "rgba(160, 225, 255, .8)"; fnt(c, 16, 500); c.fillText("Confira você também em " + SITE, 212, meio + 22);
  }
  // Quadro colorido com título em pílula e itens com marcador (o "box" do laudo)
  function medeQuadro(c, itens, L) { fnt(c, 27, 400); return 76 + itens.reduce((a, t) => a + Math.min(4, linhas(c, t, L - 70).length) * 36 + 10, 0); }
  function quadro(c, x, y, L, titulo, itens, cor) {
    const h = medeQuadro(c, itens, L);
    caixa(c, x, y, L, h, 18); c.fillStyle = mistura(cor, 0.92); c.fill(); c.strokeStyle = cor; c.lineWidth = 2.4; c.stroke();
    fnt(c, 21, 800); const tw = c.measureText(titulo.toUpperCase()).width + 44;
    caixa(c, x + 16, y + 16, tw, 36, 18); c.fillStyle = cor; c.fill(); c.fillStyle = "#fff"; c.fillText(titulo.toUpperCase(), x + 38, y + 41);
    let yy = y + 92;
    itens.forEach(t => { fnt(c, 27, 400); linhas(c, t, L - 70).slice(0, 4).forEach((l, k) => { if (!k) { c.fillStyle = cor; c.beginPath(); c.arc(x + 34, yy - 9, 6, 0, 7); c.fill(); } c.fillStyle = P.text; c.fillText(l, x + 54, yy); yy += 36; }); yy += 10; });
    return h;
  }

  async function mapaAtaque(r) {
    const d = dadosMapa(r); if (!d) return null;
    d.cor = COR_LAUDO[r.level.id] || d.cor;
    const res = await recursos();
    const W = 1080, M = 64, L = W - 2 * M;
    const [, med] = tela(10, 10);
    const HH = alturaCabecalho(W, "Do golpista até você", d.titulo);
    const cores = [P.cyan, P.cyan, P.cyan, d.cor, d.cor, P.ok];
    const alturas = d.passos.map(p => medeQuadro(med, p.d, L));
    const H = HH + 50 + alturas.reduce((a, h) => a + h + 52, 0) - 52 + 56 + RODAPE;
    const [cv, c] = tela(W, H);
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    cabecalho(c, W, HH, res, d, "MAPA DO ATAQUE", "Do golpista até você", d.titulo);
    let y = HH + 50;
    d.passos.forEach((p, i) => {
      const h = quadro(c, M, y, L, `${i + 1} · ${p.t}`, p.d, cores[i]);
      y += h;
      if (i < d.passos.length - 1) {
        c.strokeStyle = P.cyan; c.lineWidth = 4; c.beginPath(); c.moveTo(W / 2, y + 8); c.lineTo(W / 2, y + 34); c.stroke();
        c.fillStyle = P.cyan; c.beginPath(); c.moveTo(W / 2 - 12, y + 30); c.lineTo(W / 2 + 12, y + 30); c.lineTo(W / 2, y + 46); c.closePath(); c.fill();
        y += 52;
      }
    });
    rodape(c, W, H, "Mapa feito pela Lumi, no seu navegador · nada foi enviado");
    return cv.toDataURL("image/png");
  }

  async function avisoGrupo(fonteDados, o) {
    const d = dadosAviso(fonteDados); if (!d) return null;
    o = opcoesAviso(o, tomDe(d.pct));
    d.cor = d.pct >= 75 ? COR_LAUDO.extreme : d.pct >= 50 ? COR_LAUDO.high : d.pct >= 25 ? COR_LAUDO.med : COR_LAUDO.low;
    d.alvoRisco = fonteDados.tipo === "link" ? "RISCO DO LINK" : "CHANCE DE GOLPE";
    const res = await recursos();
    const W = 1080, M = 64, L = W - 2 * M;
    const titulo = o.titulo || d.titulo, kicker = d.golpe ? "ALERTA DE GOLPE" : d.pct >= 25 ? "ATENÇÃO" : "CONFERIDO";
    const HH = alturaCabecalho(W, titulo, "");
    const [, med] = tela(10, 10);
    fnt(med, 30, 500); const rl = o.recado ? linhas(med, "“" + o.recado + "”", L - 60).slice(0, 4) : [];
    fnt(med, 28, 400); const alvo = d.alvo.replace(/^Link: /, ""); const tudo = o.link ? linhas(med, alvo, L - 60) : [], al = tudo.slice(0, 4); if (tudo.length > 4) al[3] = al[3].slice(0, -1) + "…";
    const blocoRecado = rl.length ? 40 + rl.length * 40 + 40 : 0, blocoAlvo = al.length ? 50 + al.length * 38 + 40 : 0;
    const qs = d.sinais.length ? medeQuadro(med, d.sinais, L) + 30 : 0, qf = medeQuadro(med, d.fazer, L);
    const H = Math.max(1080, HH + 46 + blocoRecado + blocoAlvo + qs + qf + 56 + RODAPE);
    const [cv, c] = tela(W, H);
    c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
    cabecalho(c, W, HH, res, d, kicker, titulo, "");
    let y = HH + 46;
    if (rl.length) { // recado de quem manda, num balão como o do Tico no laudo
      const h = rl.length * 40 + 34;
      caixa(c, M + 22, y, L - 22, h, 20); c.fillStyle = P.soft; c.fill(); c.strokeStyle = P.cyan; c.lineWidth = 2; c.stroke();
      c.fillStyle = P.soft; c.beginPath(); c.moveTo(M + 24, y + h / 2 - 14); c.lineTo(M, y + h / 2); c.lineTo(M + 24, y + h / 2 + 14); c.closePath(); c.fill();
      c.strokeStyle = P.cyan; c.beginPath(); c.moveTo(M + 22, y + h / 2 - 14); c.lineTo(M, y + h / 2); c.lineTo(M + 22, y + h / 2 + 14); c.stroke();
      c.fillStyle = P.ink; fnt(c, 30, 600); rl.forEach((l, k) => c.fillText(l, M + 54, y + 46 + k * 40));
      y += h + 40;
    }
    if (al.length) { // a mensagem ou o link, desarmado, com a faixa lateral da cor do risco
      const h = al.length * 38 + 50;
      c.fillStyle = P.soft; c.fillRect(M, y, L, h); c.fillStyle = d.cor; c.fillRect(M, y, 8, h);
      c.fillStyle = P.muted; fnt(c, 17, 800); espaco(c, fonteDados.tipo === "link" ? "O LINK (DESARMADO)" : "A MENSAGEM", M + 30, y + 30, 1.4);
      c.fillStyle = P.text; fnt(c, 28, 400); al.forEach((l, k) => c.fillText(l, M + 30, y + 68 + k * 38));
      y += h + 40;
    }
    if (d.sinais.length) { y += quadro(c, M, y, L, d.golpe ? "Como reconhecer" : "Pontos de atenção", d.sinais, d.cor) + 30; }
    quadro(c, M, y, L, "O que fazer", d.fazer, P.ok);
    rodape(c, W, H, "Conferido com o ISCA, no próprio computador · não clique em links de mensagens");
    return cv.toDataURL("image/png");
  }

  // A última coisa analisada (mensagem ou link) vira a fonte do aviso para o grupo
  let fonte = null;
  const usar = f => { fonte = f; };
  const sa = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const RE_MAPA = /mapa (do |de )?(ataque|golpe)|mapa mental|(desenh|diagrama|fluxo|esquema|linha do tempo).{0,25}(ataque|golpe)|como (o )?(golpista|golpe|ataque|criminoso).{0,20}(chegou|atac|funcion|fez)|caminho do (golpe|ataque)/;
  const RE_AVISO = /(imagem|figura|card|cartaz|cartao|arte|alerta|aviso|print).{0,40}(grupo|familia|whats|zap|compartilh|mandar|enviar|postar)|(mandar|enviar|avisar|alertar).{0,25}(grupo|familia|parentes|amigos)|aviso (pro|para o) grupo/;
  function intencao(q) { const t = sa(q); return RE_MAPA.test(t) ? "mapa" : RE_AVISO.test(t) ? "aviso" : null; }
  K.lumiImg = { dadosMapa, dadosAviso, textoAviso, mapaAtaque, avisoGrupo, opcoesAviso, PUBLICOS, tomFonte, recadoPadrao, ehPadrao, desarma, desarmaTexto, usar, fonteAtual: () => fonte, intencao };
})();
