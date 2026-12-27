/* =====================================================================
   ISCA — Imagens que a Lumi desenha no seu computador (canvas, sem internet)
   1) Mapa do ataque: do golpista até você, em 6 passos, a partir da última análise.
   2) Aviso para o grupo: imagem quadrada para mandar no WhatsApp da família ou do trabalho,
      com o link desarmado (hxxp e [.]) para ninguém clicar sem querer.
   3) Cartaz sobre um golpe, pedido com as palavras da pessoa (mais abaixo).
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

  /* =====================================================================
     3) Cartaz sobre um golpe, pedido com as palavras da pessoa ("gere uma imagem pra minha avó sobre phishing").
        Não é inteligência artificial de desenho: é um cartão montado aqui, com os personagens do ISCA e textos curtos
        tirados da Biblioteca e das respostas da Lumi. Nada da conversa entra na imagem, só o assunto e para quem é.
     ===================================================================== */
  // [id, título, ícone, personagem, cor, o que é, [3 sinais], [o que fazer], como a pessoa chama, golpes da Biblioteca que ele cobre]
  // A ordem importa: o primeiro que combina vence, então os assuntos mais específicos vêm antes.
  const TEMAS = [
    ["voto_whatsapp", "Voto que rouba o WhatsApp", "Vote", "siba", "violeta", "Um conhecido pede seu voto num concurso. No fim, pedem um código do WhatsApp.", ["Pedem voto para uma criança ou loja", "A página pede o seu número", "Depois pedem para digitar um código"], ["Não digite nem passe nenhum código", "Ligue para quem pediu o voto"], /\bvot(?:o|os|ar|acao|e)\b|\bconcurso\b/, ["voto_whatsapp"]],
    ["zip_mensageiro", "Arquivo estranho no WhatsApp", "FileArchive", "concha", "coral", "Chega um arquivo ZIP e pedem para abrir no computador. Dentro dele tem vírus.", ["Arquivo que você não pediu", "Dizem para abrir no computador", "Vem até de gente conhecida"], ["Não abra: apague o arquivo", "Ligue e pergunte se a pessoa mandou"], /\bzip\b|\barquivo estranho\b|\barquivos?\b.{0,25}\bwhatsapp\b/, ["zip_mensageiro"]],
    ["whatsapp_clonado", "WhatsApp roubado", "MessageCircle", "siba", "alga", "O golpista pede o código que chegou no seu celular e entra no seu WhatsApp.", ["Pedem um código de 6 números", "Dizem ser loja, pesquisa ou entrega", "Têm pressa para receber o código"], ["Nunca passe o código a ninguém", "Ative a confirmação em duas etapas"], /\bwhatsapp\b.{0,20}\b(?:clonad\w+|roubad\w+|hackead\w+|invadid\w+|clonagem)\b|\b(?:clon\w+|roub\w+|hacke\w+|invad\w+|invas\w+)\b.{0,20}\bwhatsapp\b|\bcodigo (?:d[oe] )?(?:whatsapp|sms|(?:6|seis))\b|\b(?:golpes?|codigo|roubo)\b.{0,8}\bwhatsapp\b|\bsobre (?:o )?whatsapp\b|\bclonagem\b/, []],
    ["ai_reuniao", "Chefe falso por vídeo", "Video", "siba", "violeta", "Com inteligência artificial, o golpista copia o rosto do chefe numa reunião.", ["Reunião marcada de surpresa", "Pedem segredo sobre o assunto", "Pedem um pagamento urgente"], ["Desligue e ligue para o chefe", "Siga sempre a regra de pagamento"], /\breuniao\b|\bchefe\b.{0,15}\bvideo\b|\bvideo\b.{0,15}\bchefe\b/, ["ai_reuniao"]],
    ["deepfake_saude", "Cura milagrosa em vídeo", "Syringe", "concha", "coral", "Vídeo falso usa a imagem de médico ou famoso para vender remédio.", ["Promete cura rápida e garantida", "Usa um famoso ou médico conhecido", "A venda é só por link, com pressa"], ["Não compre pelo link do vídeo", "Fale com o seu médico"], /\bcura\b|\bremedios?\b|\bmedico\b.{0,20}\bvideo\b|\bmilagros\w+ (?:em )?video\b/, ["ai_deepfake_saude"]],
    ["deepfake", "Voz e vídeo falsos", "Mic", "siba", "violeta", "O golpista copia a voz ou o rosto de alguém conhecido para pedir dinheiro.", ["Áudio ou vídeo pedindo dinheiro", "História urgente, sem tempo de pensar", "Famoso dando dica de investimento"], ["Desligue e ligue no número antigo", "Combine uma palavra secreta em casa"], /\bdeep ?fakes?\b|\bvoz(?:es)?\b.{0,20}\b(?:clonad\w+|fals\w+|copiad\w+|ia|inteligencia)\b|\b(?:clon\w+|copi\w+|imit\w+|fals\w+)\b.{0,12}\bvoz\b|\bvideos? (?:fals|feit)\w+\b|\b(?:golpes?|imagens|audio)\b.{0,15}\b(?:ia|inteligencia artificial)\b|\bfamosos?\b/, ["ai_voice", "ai_video_famoso"]],
    ["falso_sequestro", "Falso sequestro", "PhoneCall", "concha", "coral", "Ligam chorando ou gritando e dizem que levaram alguém da sua família.", ["Gritos e muita pressão no telefone", "Não deixam você desligar", "Exigem Pix na hora"], ["Desligue e ligue para a pessoa", "Não diga nomes. Chame o 190"], /\bsequestr\w+/, []],
    ["medico_uti", "Falso médico do hospital", "Hospital", "concha", "coral", "Alguém finge ser médico de um parente internado e pede Pix para exame ou remédio.", ["Sabe o nome do paciente", "Diz que o plano não liberou", "Pede Pix na hora"], ["Fale com a recepção do hospital", "Não pague nada por mensagem"], /\b(?:fals\w+ )?medicos?\b|\buti\b|\bhospital\b|\binternad\w+/, ["medico_uti"]],
    ["golpe_saude", "Ligação falsa de saúde", "Syringe", "concha", "alga", "Ligam em nome do posto ou do plano e pedem um código ou um Pix.", ["Falam em atualizar cadastro de vacina", "Pedem o código que chegou no celular", "Cobram por exame ou consulta"], ["Não passe código nem faça Pix", "Confirme direto no posto ou no plano"], /\bvacinas?\b|\bposto de saude\b|\bplano de saude\b|\bsaude\b/, []],
    ["falso_parente", "Falso parente", "Users", "tico", "coral", "Alguém finge ser filho, neto ou amigo com número novo e pede dinheiro.", ["Diz que trocou de número", "Pede um Pix com urgência", "Dá desculpa para não atender"], ["Ligue para o número antigo da pessoa", "Não faça Pix antes de ouvir a voz dela"], /\bfals[oa]s? (?:parentes?|filh[oa]s?|net[oa]s?|sobrinh[oa]s?|familiar(?:es)?|amig[oa]s?|irma|irmao)\b|\b(?:parentes?|filh[oa]s?|net[oa]s?|sobrinh[oa]s?) (?:fals[oa]s?|pedindo)\b|\bgolpes? d[oa]s? (?:filh[oa]|net[oa]|sobrinh[oa]|parente|familiar|mae)\b|\b(?:numero|celular|telefone) novo\b|\btroc\w+ de (?:numero|celular|telefone)\b|\boi (?:mae|pai|vo)\b/, []],
    ["mao_fantasma", "Mão fantasma", "MousePointer2", "concha", "violeta", "Pedem para instalar um aplicativo. Com ele, o golpista mexe no seu celular de longe.", ["Dizem que são do banco ou do suporte", "Mandam instalar um aplicativo", "Pedem para você não mexer na tela"], ["Não instale nada que mandarem", "Desligue e ligue você para o banco"], /\bmao fantasma\b|\bacesso remoto\b|\banydesk\b|\bteamviewer\b/, []],
    ["toque_fantasma", "Cartão encostado no celular", "Nfc", "concha", "violeta", "Fingem ser do banco e pedem para encostar o cartão no celular. É assim que o copiam.", ["Mandam instalar um aplicativo", "Pedem para encostar o cartão no celular", "Dizem que é para sua segurança"], ["Desligue: banco não pede isso", "Já fez? Bloqueie o cartão agora"], /\btoque fantasma\b|\b(?:encost\w+|aproxim\w+)\b.{0,20}\bcartao\b|\bcartao\b.{0,15}\b(?:encost\w+|aproxim\w+)|\bnfc\b/, ["toque_fantasma"]],
    ["presente_maquininha", "Presente com taxa", "Gift", "estrela", "coral", "Chega um presente surpresa e o entregador cobra uma taxinha no cartão.", ["Presente que ninguém avisou", "Pedem só uma taxa de entrega", "A maquininha não mostra o valor"], ["Não passe o cartão", "Pergunte quem mandou e recuse"], /\bpresentes?\b/, ["presente_maquininha"]],
    ["maquininha", "Golpe da maquininha", "CreditCard", "tico", "sol", "Cobram um valor muito maior do que o combinado na maquininha.", ["O visor está quebrado ou tampado", "Dizem que deu erro e pedem de novo", "Têm pressa para você digitar a senha"], ["Leia o valor antes de aproximar", "Sem ver o valor, não pague"], /\bmaquin(?:inha|a|eta)s?\b|\bvisor\b/, []],
    ["motoboy", "Golpe do motoboy", "Bike", "tico", "coral", "Ligam em nome do banco e mandam um motoboy buscar o seu cartão.", ["Dizem que o cartão foi clonado", "Pedem para cortar e entregar o cartão", "Perguntam a senha"], ["Nenhum banco busca cartão em casa", "Não entregue e ligue para o banco"], /\bmotoboys?\b|\bbuscar (?:o |meu |seu )?cartao\b/, []],
    ["falso_advogado", "Falso advogado", "Scale", "siba", "violeta", "Alguém finge ser seu advogado e cobra para liberar o dinheiro de um processo.", ["Número novo com foto do advogado", "Diz que você ganhou a causa", "Pede Pix para custas ou imposto"], ["Ligue no número que você já tinha", "Não pague para receber"], /\badvogad[oa]s?\b|\bprocesso\b/, ["falso_advogado"]],
    ["audiencia_falsa", "Falsa audiência", "Video", "siba", "violeta", "Mandam link de uma audiência por vídeo que não existe para pegar seus dados.", ["Chega por mensagem, com pressa", "Pedem documento e foto do rosto", "Ameaçam com multa ou prisão"], ["Confira no site oficial do tribunal", "Não mande documento nem dinheiro"], /\baudiencias?\b|\bintimac\w+/, ["audiencia_falsa"]],
    ["emprestimo_devolva", "Empréstimo que você não pediu", "Undo2", "tico", "sol", "Cai dinheiro na sua conta e pedem de volta. Era um empréstimo no seu nome.", ["Dinheiro que você não esperava", "Pedem para devolver por Pix", "Mandam uma chave de outra pessoa"], ["Não devolva para outra chave", "Fale com o banco e cancele"], /\bemprestimos?\b.{0,25}\b(?:nao pedi\w*|devolv\w+)\b|\bdevolv\w+\b.{0,20}\bemprestimo\b/, ["emprestimo_devolva"]],
    ["agiota_digital", "Empréstimo fácil demais", "HandCoins", "tico", "sol", "Prometem empréstimo na hora, mas cobram uma taxa antes. O dinheiro nunca vem.", ["Dizem que não consultam o nome", "Pedem depósito antes de liberar", "Pedem documento pelo WhatsApp"], ["Não pague nada adiantado", "Confira a empresa no Banco Central"], /\bemprestimos?\b|\bagiotas?\b|\bnegativad\w+/, []],
    ["pix_errado", "Pix por engano", "Undo2", "tico", "sol", "Mandam um Pix pequeno, dizem que foi engano e pedem de volta em outra chave.", ["Pix de alguém que você não conhece", "Pedem para devolver em outra chave", "Insistem e têm pressa"], ["Não mande para outra chave", "Use o botão Devolver do seu banco"], /\bpix\b.{0,20}\b(?:errad\w+|engano|devolv\w+|devolucao)\b|\bdevolv\w+\b.{0,10}\bpix\b/, []],
    ["comprovante_falso", "Comprovante falso", "Receipt", "tico", "sol", "O comprador mostra um comprovante, mas o dinheiro nunca caiu na sua conta.", ["Mandam a foto do pagamento", "Dizem que o Pix está agendado", "Querem levar o produto já"], ["Olhe o saldo no app do seu banco", "Só entregue com o dinheiro na conta"], /\bcomprovantes?\b|\brecibos?\b/, []],
    ["pedagio_falso", "Pedágio falso", "Milestone", "tico", "sol", "Mensagem ou site falso cobra um pedágio sem cancela para ficar com o seu Pix.", ["Mostra a placa do seu carro", "Ameaça com multa e pontos", "Manda link para pagar hoje"], ["Não pague pelo link", "Entre no site oficial da rodovia"], /\bpedagios?\b|\bfree flow\b/, ["pedagio_falso"]],
    ["falso_intermediario", "Golpe na venda do carro", "Car", "tico", "sol", "Um falso intermediário engana quem vende e quem compra, e fica com o dinheiro.", ["Pede para não falar do preço", "Diz que compra para um parente", "Quer Pix em nome de outra pessoa"], ["Fale direto com o dono do carro", "Pague só a quem está no documento"], /\bintermediari\w+|\b(?:venda|vender|compra|comprar)\b.{0,12}\bcarros?\b|\bcarros? usados?\b/, ["falso_intermediario"]],
    ["leilao_falso", "Leilão falso", "Gavel", "siba", "sol", "Site copia um leiloeiro de verdade e vende carro que não existe.", ["Preço muito abaixo do normal", "Pagamento só por Pix e só hoje", "Conta em nome de pessoa"], ["Procure o leiloeiro na Junta Comercial", "Visite o pátio antes de pagar"], /\bleil(?:ao|oes|oeiro)\b/, []],
    ["consorcio_falso", "Consórcio falso", "Handshake", "siba", "sol", "Prometem uma carta já contemplada e cobram para liberar. A carta não existe.", ["Garantem que já foi contemplada", "Cobram taxa para transferir", "Pedem Pix para uma pessoa"], ["Confira a empresa no Banco Central", "Não pague taxa adiantada"], /\bconsorcios?\b|\bcarta (?:de credito|contemplada)\b/, []],
    ["ipva_multa", "IPVA e multa falsos", "Car", "tico", "sol", "Mandam cobrança falsa de IPVA ou multa com desconto para você pagar logo.", ["Desconto grande, só hoje", "Link por SMS ou WhatsApp", "Pix em nome de quem você não conhece"], ["Pague só pelo app do seu banco", "Veja multas na Carteira de Trânsito"], /\bipva\b|\bmultas?\b|\blicenciamento\b|\bdetran\b/, []],
    ["limpa_nome", "Falso “limpa nome”", "FileText", "tico", "coral", "Oferecem acordo da dívida com desconto enorme, mas o dinheiro vai para o golpista.", ["Desconto bom demais", "Boleto ou Pix em nome de pessoa", "Dizem que é só hoje"], ["Abra você mesmo o app do Serasa", "Confira quem recebe antes de pagar"], /\blimpa(?:r)? (?:o |seu |meu )?nome\b|\bserasa\b|\bdividas?\b|\bdesenrola\b/, []],
    ["inss_devolucao", "Falsa devolução do INSS", "Landmark", "siba", "alga", "Dizem que o INSS tem dinheiro para devolver e pedem taxa, foto ou senha.", ["Falam em desconto indevido", "Pedem foto do rosto ou documento", "Cobram taxa para liberar"], ["Consulte no Meu INSS ou no 135", "Não pague nem mande foto"], /\binss\b|\baposentad\w+|\baposentadoria\b/, ["inss_devolucao"]],
    ["valores_receber", "Dinheiro esquecido falso", "Coins", "siba", "alga", "Dizem que você tem dinheiro esquecido no banco e cobram para liberar.", ["Mensagem com link para consultar", "Pedem taxa antes de pagar", "Pedem a senha do banco"], ["Banco Central não manda link", "Consulte só no site oficial do governo"], /\bvalores a receber\b|\bdinheiro esquecido\b/, []],
    ["beneficios", "Benefício falso do governo", "Landmark", "siba", "alga", "Usam o nome de um programa do governo para pegar seus dados ou cobrar taxa.", ["Link por SMS ou WhatsApp", "Cobram para liberar o pagamento", "Pedem a senha do gov.br"], ["Consulte só no aplicativo oficial", "Governo não cobra taxa para pagar"], /\bbeneficios?\b|\bbolsa familia\b|\bauxilios?\b|\bfgts\b|\bpe de meia\b|\bprova de vida\b|\bcaduni\w*|\bprograma d[eo] governo\b/, ["beneficio_falso"]],
    ["receita_cpf", "CPF irregular falso", "IdCard", "siba", "alga", "Mensagem diz que seu CPF será cancelado e manda link para pagar ou se cadastrar.", ["Ameaça bloquear o CPF hoje", "Usa o nome da Receita ou do gov.br", "Traz link ou cobrança por Pix"], ["Não clique: digite você o site oficial", "O final certo do site é .gov.br"], /\bcpf\b|\breceita federal\b|\bimposto\b|\bgov ?br\b|\bmalha fina\b/, []],
    ["correios_taxa", "Taxa falsa dos Correios", "Package", "estrela", "sol", "SMS diz que sua encomenda está presa e pede uma taxa para liberar.", ["Entrega que você não está esperando", "Link estranho para pagar", "Valor pequeno, para não desconfiar"], ["Não clique no link", "Digite você o site dos Correios"], /\bcorreios?\b|\bencomendas?\b|\bentregas?\b|\bpacotes?\b|\brastrei\w+/, []],
    ["taxa_embarque", "Cobrança com seus dados", "Plane", "siba", "sol", "O golpista sabe seu nome e sua viagem ou pedido, e cobra uma taxa que não existe.", ["Sabe seu nome e seu pedido", "Número que você não conhece", "Pede Pix para uma pessoa"], ["Confira no app da empresa", "Saber seus dados não prova nada"], /\btaxa (?:de embarque|pendente)\b|\bcobranca com (?:meus|seus|os) dados\b|\bpassagens?\b|\bvoos?\b|\bcompanhia aerea\b/, []],
    ["reserva_hotel", "Falsa reserva de hotel", "Hotel", "siba", "sol", "Mensagem fingindo ser do hotel pede para validar o cartão num link.", ["Sabe o nome e as datas da reserva", "Diz que a reserva vai ser cancelada", "Link pedindo os dados do cartão"], ["Confira no app onde você reservou", "Ligue para o hotel no número oficial"], /\bhote(?:l|is)\b|\breservas?\b|\bpousadas?\b/, ["reserva_hotel"]],
    ["ingresso_aluguel", "Aluguel e ingresso falsos", "Ticket", "estrela", "sol", "Anunciam casa ou ingresso que não existe, pedem um sinal por Pix e somem.", ["Preço bom demais", "Pedem sinal para segurar", "Não deixam visitar nem conferir"], ["Pague dentro da plataforma", "Ingresso, só no site oficial"], /\bingressos?\b|\balugue(?:l|is)\b|\bcasa de praia\b|\btemporada\b|\bshows?\b/, []],
    ["doacao_falsa", "Doação falsa", "HeartHandshake", "estrela", "coral", "Usam fotos tristes para pedir doação, mas o dinheiro vai para o golpista.", ["Chave Pix de uma pessoa", "História muito triste e com pressa", "Ninguém sabe quem organiza"], ["Doe a entidades conhecidas", "Veja quem recebe antes de confirmar"], /\bdoac(?:ao|oes)\b|\bdoar\b|\bvaquinhas?\b|\bcaridade\b/, []],
    ["bets", "Aposta que promete ganho", "Dices", "estrela", "coral", "Mostram gente ganhando muito em jogos. Quem ganha é quem fez a propaganda.", ["Prometem dinheiro fácil", "Mandam um link de convite", "Pedem depósito para poder sacar"], ["Não deposite para sacar", "Aposta não é renda"], /\bbets?\b|\bapostas?\b|\btigrinho\b|\bcassino\b/, []],
    ["conta_laranja", "Não empreste sua conta", "UserX", "tico", "coral", "Oferecem dinheiro para usar sua conta. Ela serve para esconder dinheiro de golpe.", ["Pagam para você receber um Pix", "Dizem que é só uma vez", "Pedem seu cartão ou sua senha"], ["Não empreste a sua conta", "Quem responde é o dono da conta"], /\bconta laranja\b|\blaranjas?\b|\bemprest\w+ (?:a |sua |minha )?conta\b|\baluga\w* (?:a |sua |minha )?conta\b/, []],
    ["golpe_gamer", "Golpe em joguinhos", "Gamepad2", "estrela", "violeta", "Prometem moedas ou skins de graça para roubar a sua conta do jogo.", ["Moeda ou skin de graça", "Pedem seu login e sua senha", "Alguém do jogo manda um link"], ["Não coloque a senha fora do jogo", "Mostre a um adulto antes de clicar"], /\bjogu?(?:o|os|inhos?|ar)\b|\bjogos?\b|\bgames?\b|\bgamers?\b|\brobux\b|\broblox\b|\bskins?\b|\bfree fire\b|\bminecraft\b|\bdiscord\b|\bsteam\b/, []],
    ["emprego", "Falsa vaga de emprego", "Briefcase", "siba", "violeta", "Prometem emprego ou renda extra fácil e depois pedem dinheiro ou documentos.", ["Ganho alto para pouco trabalho", "Tarefas como curtir vídeos", "Pedem depósito ou taxa"], ["Não pague para trabalhar", "Confira a vaga no site da empresa"], /\bempregos?\b|\bvagas?\b|\brenda extra\b|\btarefas?\b|\brecrutador\w*\b|\btrabalho (?:facil|fals\w+|em casa)\b/, ["tarefa_paga"]],
    ["investimento", "Investimento milagroso", "TrendingUp", "siba", "sol", "Prometem lucro alto e garantido. No fim, ninguém consegue sacar.", ["Lucro garantido e rápido", "Famoso recomendando em vídeo", "Pedem novo depósito para sacar"], ["Desconfie de ganho garantido", "Confira na CVM e no Banco Central"], /\binvest\w+|\bpiramides?\b|\bcripto\w*|\bbitcoins?\b|\bdinheiro facil\b|\brobo de\b/, []],
    ["romance", "Golpe do amor", "Heart", "estrela", "coral", "Alguém conquista você pela internet e depois pede dinheiro.", ["Diz que ama em poucos dias", "Nunca pode fazer chamada de vídeo", "Sempre aparece um problema caro"], ["Não mande dinheiro a quem nunca viu", "Conte para alguém de confiança"], /\bromances?\b|\bamor\b|\bnamor\w+|\brelacionamento\b|\btinder\b/, ["ai_perfil"]],
    ["premio_falso", "Prêmio falso", "Gift", "estrela", "sol", "Dizem que você ganhou um sorteio e cobram para liberar o prêmio.", ["Você não entrou em sorteio nenhum", "Cobram taxa ou frete", "Pedem CPF, cartão ou código"], ["Não clique e não pague", "Pergunte no site oficial da loja"], /\bpremios?\b|\bsorteios?\b|\bbrindes?\b/, []],
    ["marketplace", "Golpe na compra e venda", "Tag", "tico", "sol", "Na venda pela internet, o golpista tira você do site para pagar por fora.", ["Chamam logo para o WhatsApp", "Mandam link para receber o dinheiro", "Mostram um comprovante falso"], ["Converse e pague só pelo site", "Confira o dinheiro no app do banco"], /\bolx\b|\bmarket ?place\b|\bmercado livre\b|\bvend\w+\b|\benjoei\b/, []],
    ["loja_falsa", "Loja falsa", "Store", "estrela", "sol", "Site bonito com preço ótimo recebe o pagamento e nunca entrega.", ["Preço muito abaixo do normal", "Só aceita Pix", "Oferta acaba em poucos minutos"], ["Pesquise a loja antes de comprar", "Prefira cartão virtual"], /\blojas?\b|\bcompras?\b|\bpromoc\w+|\bofertas?\b|\bblack friday\b|\bdescontos?\b|\bnatal\b/, ["search_engine", "seasonal"]],
    ["codigo_dispositivo", "Código que abre sua conta", "KeyRound", "siba", "violeta", "Mandam você digitar um código no site verdadeiro. Ele libera a conta para o golpista.", ["O site é o verdadeiro", "O código veio de outra pessoa", "Dizem que é para entrar na reunião"], ["Só digite código que você pediu", "Avise a equipe de tecnologia"], /\bcodigo (?:de dispositivo|que abre (?:a )?sua conta)\b/, ["codigo_dispositivo"]],
    ["oauth", "Permissão perigosa", "KeyRound", "siba", "violeta", "Um aplicativo pede acesso à sua conta. Se você aceita, ele lê seus e-mails.", ["Botão “Permitir acesso”", "Aplicativo que você não conhece", "Pede para ler e-mails e arquivos"], ["Não aceite se você não pediu", "Retire o acesso na sua conta"], /\boauth\b|\bpermit\w+ acesso\b|\bpermiss\w+/, ["oauth_consent"]],
    ["mfa", "Código de segurança", "KeyRound", "concha", "violeta", "O código que chega no celular protege a sua conta. O golpista quer que você conte.", ["Pedem o código por mensagem", "Código chega sem você pedir", "Pedem para aprovar uma entrada"], ["Nunca passe o código a ninguém", "Não pediu? Negue e troque a senha"], /\bcodigos?\b|\b2fa\b|\bmfa\b|\b(?:duas|2) etapas\b|\bdois fatores\b|\btoken\b/, ["mitm_mfa"]],
    ["senha_forte", "Senha forte", "KeyRound", "concha", "mar", "Senha boa é longa e diferente em cada lugar. Se uma vazar, as outras ficam salvas.", ["Fraca: nome, data ou 123456", "Fraca: a mesma senha em tudo", "Boa: quatro palavras sem relação"], ["Use uma senha para cada conta", "Ative as duas etapas"], /\bsenhas?\b/, ["credential_harvest"]],
    ["quishing", "QR code falso", "QrCode", "siba", "violeta", "Um QR code pode esconder um link de golpe. Ao apontar a câmera, abre um site falso.", ["Adesivo colado por cima de outro", "QR code em e-mail que você não espera", "O site pede senha ou cartão"], ["Leia o endereço antes de abrir", "Na dúvida, digite o site você mesmo"], /\bqr\b|\bqr ?codes?\b|\bquishing\b|\bcodigo qr\b/, ["quishing"]],
    ["boleto_falso", "Boleto falso", "Receipt", "tico", "coral", "O boleto parece igual ao verdadeiro, mas o dinheiro vai para o golpista.", ["Chegou por e-mail ou WhatsApp", "O nome de quem recebe é outro", "Tem desconto só para hoje"], ["Confira quem recebe antes de pagar", "Pegue o boleto no site da empresa"], /\bbolet\w+/, []],
    ["troca_conta", "“Mudamos de conta”", "Building2", "siba", "sol", "Fingem ser um fornecedor e avisam que a conta para pagamento mudou.", ["Aviso de conta nova por e-mail", "Endereço quase igual ao certo", "Pedem pagamento hoje"], ["Ligue para o contato que você já tem", "Duas pessoas conferem a troca"], /\bfornecedor\w*|\btroca de conta\b|\bmud\w+ (?:de |a )?conta\b/, ["troca_conta"]],
    ["desvio_salario", "Desvio de salário", "Banknote", "siba", "sol", "Alguém escreve ao RH fingindo ser você e pede para mudar a conta do salário.", ["Pedido só por e-mail", "Quer mudar antes do pagamento", "Endereço parecido com o seu"], ["RH confirma por telefone", "Desconfie de pressa"], /\bsalarios?\b|\brh\b|\bfolha de pagamento\b/, ["desvio_salario"]],
    ["bec", "Falso chefe", "Briefcase", "siba", "violeta", "Alguém finge ser o chefe e pede um pagamento urgente e em segredo.", ["Pede para não contar a ninguém", "Quer o pagamento agora", "Escreve de um endereço diferente"], ["Ligue para o chefe e confirme", "Siga sempre a regra da empresa"], /\bchefes?\b.{0,12}\b(?:fals\w+|pedindo)\b|\b(?:fals\w+|golpes? do|fraude do)\b.{0,4}\b(?:chefes?|ceo|diretor\w*|patrao)\b|\bbec\b|\bwhaling\b|\bceo\b/, ["bec", "whaling"]],
    ["thread_hijack", "Conversa invadida", "Mail", "siba", "violeta", "O golpista entra num e-mail de verdade e responde no meio da conversa.", ["Resposta com jeito diferente", "Anexo ou link que ninguém combinou", "Muda a conta para pagamento"], ["Confirme por telefone", "Não abra o anexo na dúvida"], /\bconversa\b.{0,10}\b(?:invadid\w+|sequestrad\w+)|\bthread\b/, ["thread_hijack", "clone"]],
    ["clickfix", "“Cole este comando”", "Terminal", "concha", "violeta", "Uma página pede para você colar um texto no computador. Esse texto instala um vírus.", ["Diz que é para provar que é humano", "Manda apertar Windows e R", "Pede para colar e dar Enter"], ["Feche a página sem colar nada", "Já colou? Desligue a internet"], /\bclick ?fix\b|\bcomandos?\b|\bpowershell\b/, ["clickfix"]],
    ["falso_suporte", "Falso suporte técnico", "MonitorX", "concha", "coral", "A tela trava com um alarme e manda ligar para um falso suporte.", ["Alarme alto dizendo que há vírus", "Mostra um telefone para ligar", "Pede para instalar um programa"], ["Feche a página e não ligue", "Peça ajuda a quem você conhece"], /\bsuporte\b|\bpop ?ups?\b|\btela (?:travad\w+|azul)\b|\bvirus\b|\bmicrosoft\b/, ["popup", "callback"]],
    ["anexos", "Anexo perigoso", "Paperclip", "concha", "coral", "Um arquivo no e-mail pode ter vírus ou abrir uma página falsa.", ["Anexo que você não esperava", "Nota fiscal ou processo estranho", "Pede para liberar o conteúdo"], ["Não abra: confirme com quem mandou", "Apague o e-mail na dúvida"], /\banexos?\b|\barquivos?\b/, ["attachment"]],
    ["atendente_falso", "Atendente falso", "Bot", "siba", "violeta", "Perfis e robôs falsos fingem ser o atendimento da empresa nas redes sociais.", ["Aparece logo depois da sua reclamação", "Chama para conversa particular", "Pede senha, código ou Pix"], ["Procure o canal no site oficial", "Atendente não pede senha"], /\batendentes?\b|\batendimento\b|\bchat ?bot\b|\bsac\b/, ["angler", "ai_chatbot"]],
    ["redes_sociais", "Conta de rede social roubada", "UserX", "estrela", "violeta", "Mandam um link fingindo ser um amigo ou o suporte e tomam a sua conta.", ["Pede para votar ou ajudar num link", "Diz que a conta será apagada", "Pede o código que chegou"], ["Não digite a senha pelo link", "Ative as duas etapas"], /\binstagram\b|\bfacebook\b|\bredes? socia(?:l|is)\b|\btik ?tok\b/, ["collab_apps"]],
    ["wifi", "Wi-Fi falso", "Wifi", "siba", "mar", "Em lugar público, pode existir uma rede com nome copiado para espiar você.", ["Rede aberta, sem senha", "Dois nomes quase iguais", "Pede senha de e-mail para entrar"], ["Para o banco, use a internet do celular", "Pergunte o nome certo da rede"], /\bwi ?-?fi\b|\brede publica\b/, ["evil_twin"]],
    ["vazamento", "Golpe com dados vazados", "IdCard", "siba", "coral", "Seus dados vazaram de uma empresa e o golpista usa isso para parecer verdadeiro.", ["Sabe seu nome completo e CPF", "Fala de uma compra real", "Pede para confirmar o resto"], ["Saber seus dados não prova nada", "Desligue e confira no app oficial"], /\bvaza\w+|\bdados pessoais\b/, ["isca_vazamento"]],
    ["anuidade_falsa", "Anuidade falsa", "FileText", "siba", "sol", "Mandam boleto falso em nome do conselho da sua profissão.", ["Chega fora da época", "Ameaça suspender o registro", "O nome de quem recebe é outro"], ["Emita pelo site oficial do conselho", "Confira quem recebe antes de pagar"], /\banuidades?\b|\bconselho\b/, ["anuidade_falsa"]],
    ["email_retido", "E-mails “presos”", "Mail", "siba", "sol", "Mensagem diz que seus e-mails estão presos e pede sua senha para liberar.", ["Botão para liberar mensagens", "Diz que vai apagar tudo hoje", "Abre uma página pedindo senha"], ["Não digite a senha pelo link", "Pergunte à equipe de tecnologia"], /\be ?-?mails? (?:retid\w+|pres\w+)\b/, ["email_retido", "ai_prompt_injection"]],
    ["celular_roubado", "Celular roubado", "Smartphone", "concha", "coral", "Quem rouba o celular tenta entrar no banco. Agir rápido protege o seu dinheiro.", ["Tentam abrir o app do banco", "SMS com link para achar o celular", "Pedem dinheiro aos seus contatos"], ["Ligue para o banco e bloqueie tudo", "Peça à operadora o bloqueio do chip"], /\bcelular(?:es)? (?:roubad\w+|perdid\w+|furtad\w+)\b|\broub\w+ (?:de |do |o |meu )?celular\b|\bchip\b|\bsim ?swap\b/, []],
    ["palavra_seguranca", "Palavra secreta da família", "ShieldCheck", "tico", "alga", "Uma palavra que só a família sabe. Quem pede dinheiro e não sabe a palavra é golpista.", ["Escolha algo que não esteja na internet", "Combine com todos, em casa", "Não escreva a palavra no WhatsApp"], ["Pediram dinheiro? Peça a palavra", "Não sabe? Desligue"], /\bpalavras? (?:secreta|de seguranca|codigo|-?chave)\b/, []],
    ["caixa_eletronico", "Golpe no caixa eletrônico", "CreditCard", "tico", "sol", "Alguém oferece ajuda no caixa, vê sua senha e troca o seu cartão.", ["Estranho muito prestativo", "Seu cartão fica preso", "Alguém olhando você digitar"], ["Só aceite ajuda de funcionário", "Cubra o teclado com a mão"], /\bcaixas? eletronicos?\b|\bcartao trocado\b|\btroca de cartao\b/, []],
    ["sextorsao", "“Gravamos você”", "Mail", "concha", "violeta", "E-mail diz que tem um vídeo seu e pede dinheiro. É enviado igual para muita gente.", ["Pede pagamento em moeda digital", "Mostra uma senha antiga sua", "Dá um prazo curto"], ["Não pague e não responda", "Troque a senha que apareceu"], /\bsextor\w+|\bchantag\w+|\bgrav(?:aram|amos) (?:voce|a pessoa)\b/, []],
    ["smishing", "SMS falso", "MessageSquare", "tico", "mar", "Mensagem curta finge ser de banco ou loja e traz um link de golpe.", ["Fala de compra que você não fez", "Traz um link curto", "Pede para agir na hora"], ["Não clique no link", "Abra você mesmo o app oficial"], /\bsms\b|\bsmishing\b|\btorpedos?\b/, ["smishing"]],
    ["falsa_central", "Falsa central do banco", "Phone", "tico", "coral", "Ligam em nome do banco, falam de compra suspeita e pedem senha ou Pix.", ["Falam de compra que você não fez", "Pedem senha, código ou aplicativo", "Mandam pôr o dinheiro em outra conta"], ["Desligue: banco não pede isso", "Ligue no número do verso do cartão"], /\b(?:fals\w+ )?centra(?:l|is)\b|\bvishing\b|\bligac(?:ao|oes)\b|\btelefon\w+|\bbancos?\b|\bbancari\w+|\b(?:nubank|itau|bradesco|santander|caixa economica|banco do brasil)\b|\bgerente\b|\bcart(?:ao|oes) (?:de credito|clonad\w+)\b|\bclon\w+ (?:de |do |o )?cart(?:ao|oes)\b/, ["falsa_central", "vishing", "social_engineering"]],
    ["pix_golpe", "Golpe do Pix", "Banknote", "tico", "coral", "O golpista inventa uma história e faz você mandar um Pix para ele.", ["Pedem Pix com muita pressa", "A conta está no nome de outra pessoa", "Não querem falar por ligação"], ["Veja o nome de quem recebe", "Caiu? Peça ao banco a devolução (MED)"], /\bpix\b|\btransferenc\w+/, []],
    ["simulacao", "Teste de phishing", "Fish", "siba", "mar", "A empresa manda um e-mail de mentira para treinar a equipe a reconhecer golpes.", ["Parece um golpe de verdade", "Pede clique ou senha", "Depois mostra uma página de treino"], ["Na dúvida, avise sempre a equipe", "Clicou? Conte logo, sem medo"], /\bsimul\w+|\bteste de phishing\b/, ["simulacao"]],
    ["link_seguro", "Link suspeito", "Link", "tico", "mar", "O link pode levar a um site igual ao verdadeiro, feito para roubar sua senha.", ["Nome do site escrito diferente", "Link curto que esconde o destino", "Chegou com pressa ou ameaça"], ["Não clique: digite você o site", "Confira o link no ISCA antes"], /\blinks?\b|\bsites?\b|\bpaginas?\b|\burls?\b|\bendereco\b|\bcadeado\b/, ["https_phishing", "domain_spoofing", "website_spoofing", "open_redirect", "pharming", "watering_hole", "image_phishing"]],
    ["phishing", "O que é phishing?", "Fish", "tico", "mar", "Alguém finge ser banco, loja ou conhecido para pegar sua senha ou seu dinheiro.", ["Tem pressa: “só hoje”, “última chance”", "Pede senha, código ou dinheiro", "Traz um link ou arquivo estranho"], ["Não clique e não responda", "Confirme por outro caminho"], /\b(?:ph|p|f)[iy](?:sh|s|x|ch|c)h?in[gu]?\w?\b|\bpishing\b|\be ?-?mails?\b|\bspam\b|\bmensage\w+/, ["deceptive", "spear", "ai_generated", "ai_spear"]],
    ["geral", "Como não cair em golpe", "ShieldCheck", "tico", "mar", "O golpista inventa uma história para você agir sem pensar. Parar um minuto já protege.", ["Pressa para você decidir", "Pedido de senha, código ou dinheiro", "Contato que você não esperava"], ["Pare e não clique", "Confirme com quem você confia"], /\bgolp\w*|\bfraudes?\b|\bseguranca\b|\bcuidados?\b|\bproteg\w+|\bprevenc\w+/, []]
  ].map(([id, titulo, icone, bicho, cor, oq, sinais, fazer, re, tipos]) => ({ id, titulo, icone, bicho, cor, oq, sinais, fazer, re, tipos }));
  const TEMA = new Map(TEMAS.map(t => [t.id, t]));
  // Para quem é: muda a letra, o chamado de cima e o recado do fim
  const PARA = {
    "": { chama: "Você conhece este golpe?", fim: "Mande para quem você gosta.", txt: "" },
    vo: { chama: "Leia com calma", fim: "Na dúvida, ligue para a família antes.", txt: "para sua vó", grande: true },
    mae: { chama: "Mãe, dá uma olhada", fim: "Na dúvida, ligue para mim antes.", txt: "para sua mãe", grande: true },
    pai: { chama: "Pai, dá uma olhada", fim: "Na dúvida, ligue para mim antes.", txt: "para seu pai", grande: true },
    familia: { chama: "Aviso para a família", fim: "Na dúvida, pergunte no grupo antes.", txt: "para a família" },
    trabalho: { chama: "Aviso para a equipe", fim: "Na dúvida, avise a equipe de tecnologia.", txt: "para o trabalho" },
    filhos: { chama: "Fique esperto!", fim: "Na dúvida, mostre a um adulto.", txt: "para os seus filhos" },
    amigos: { chama: "Se liga nessa!", fim: "Avise mais um amigo.", txt: "para os amigos" },
    vizinhos: { chama: "Aviso para os vizinhos", fim: "Avise também os mais velhos.", txt: "para os vizinhos" }
  };
  const VO = { f: ["Vó, leia com calma", "para sua vó"], m: ["Vô, leia com calma", "para seu vô"], n: ["Leia com calma", "com letras grandes"] };
  const TROCA = { zap: "whatsapp", zapzap: "whatsapp", wpp: "whatsapp", whats: "whatsapp", wats: "whatsapp", zapp: "whatsapp", whatsap: "whatsapp", watsapp: "whatsapp", pra: "para", pras: "para as", pro: "para o", pros: "para os", p: "para", prum: "para um", pruma: "para uma", vc: "voce", vcs: "voces", ce: "voce", cel: "celular", pfv: "por favor", pf: "por favor", num: "em um", numa: "em uma", msg: "mensagem", q: "que", oq: "o que", eh: "e", ta: "esta", tb: "tambem", tbm: "tambem", trampo: "trabalho", trampos: "trabalho", insta: "instagram", face: "facebook", inteligência: "inteligencia" };
  const norma = q => sa(q).replace(/https?:\/\/\S+|www\.\S+/g, " link ").replace(/\bp\//g, "para ").replace(/[^a-z0-9%$-]+/g, " ").replace(/([a-z])\1{2,}/g, "$1").split(" ").map(w => Object.prototype.hasOwnProperty.call(TROCA, w) ? TROCA[w] : w).join(" ").replace(/\s+/g, " ").trim();

  // As palavras de um pedido de imagem
  const FAZ = "(?:gera|gere|gerar|gerra|jera|jere|jerar|faz|fazer|faca|faiz|fais|fas|fassa|fazr|faze|cria|crie|criar|monta|monte|montar|desenha|desenhe|desenhar|dezenha|desenia|prepara|prepare|preparar|elabora|elabore|elaborar|produz|produza|produzir|bola|bole|bolar|ilustra|ilustre|ilustrar|imprime|inventa|invente|constroi)";
  const COISA = "(?:imagem|imagens|imagen|imagm|imgem|imajem|imajen|imaje|imagme|inmagem|magem|emagem|img|imagenzinha|imagemzinha|figura|figuras|figurinha|figurinhas|cartaz|cartazes|cartas|cartazinho|cards?|artes?|artezinha|desenhos?|desenhinho|dezenho|posts?|postagem|ilustrac(?:ao|oes)|banner|panfletos?|folhetos?|flyer|quadrinhos?|plaquinha|placa|poster|cartao|cartaozinho|infografico|adesivo|sticker|memes?)";
  const ANTES = "(?:(?:oi+|ola|opa|ei|bom|boa|dia|tarde|noite|lumi|isca|por favor|agora|ai|e|entao|olha|legal|ok|certo|obrigad[oa]|valeu|voce|pode(?:ria)?|consegue|conseguiria|sabe|da para|tem como|teria como|sera que|e possivel|queria|quero|quer|gostaria|gostava|de|preciso|necessito|eu|que|me|mim|para|voces?|ajuda|ajude|a|vamos|vai|bora|tambem|so|amiga|querida|podia|daria|seria|para eu|como assim) )*";
  const MEIO = "(?:(?!(?:sobre|d[ao]s?|dess\\w+|dest\\w+|ess[ea]|est[ea]|que|recebi|dias?|semanas?|mes(?:es)?|hor\\w+|tempo|anos?|se|quando|com) )[a-z0-9-]+ ){0,7}?";
  const RE_FAZ = new RegExp("^" + ANTES + FAZ + " " + MEIO + "(?:" + COISA + "|avisos?|alertas?|fotos?)\\b");
  const RE_FAZ_SO = new RegExp("^" + ANTES + "(?:desenha|desenhe|desenhar|ilustra|ilustre|dezenha) \\S");
  const RE_QUERO = new RegExp("^" + ANTES + "(?:quero|queria|preciso|necessito|gostaria|manda|mande|envia|envie|me da|da|arruma|arranja|passa|cade) (?:de |ter |ver |para mim |me |ai )*(?:uma?s?|aquel[ea]|outr[oa]s?|alguma?s?) (?:[a-z]+ ){0,2}?" + COISA + "\\b");
  const RE_MANDAR = new RegExp("^" + ANTES + "(?:mandar|enviar|postar|passar|compartilhar|botar|colocar|publicar) " + MEIO + COISA + "\\b");
  const RE_EXPLICA = new RegExp("^" + ANTES + "(?:explica|explique|explicar|mostra|mostre|mostrar|ensina|ensine|ensinar|transforma|transforme|transformar|coloca|coloque|bota|bote|passa|passe|poe|vira|virar)\\b.*\\b(?:em|com|para)(?: uma?)? " + COISA + "\\b");
  const RE_COISA = new RegExp("^" + ANTES + "(?:uma? )?(?:[a-z]+ )?" + COISA + " (?:[a-z]+ ){0,3}?(?:sobre|explicando|ensinando|alertando|avisando|falando|para)\\b|^(?:uma? )?" + COISA + " d[aeo]s? (?:golpes?|phishing)\\b|^(?:uma? )?(?:imagem|figura|cartaz|desenho)$");
  // Vídeo, música e áudio ela não faz, mas a resposta explica o que faz
  const RE_VIDEO = new RegExp("^" + ANTES + FAZ + " (?:(?!(?:chamada|ligacao|d[aeo]) )[a-z]+ ){0,3}?(?:videos?|gifs?|animac(?:ao|oes)|musicas?|audios?)\\b");
  // Falando de uma imagem que já existe, ou perguntando: não é pedido
  const NAO_PEDE = /\b(?:recebi|recebeu|recebemos|chegou|chegaram|mandaram|mandou|enviaram|enviou|postou|postaram|cliquei|clicou|abri|apareceu|pediu|pediram|pedindo uma? (?:foto|imagem)|vi uma?|analis\w+|le|ler|leia|conferir|confere|verific\w+|hackearam|(?:e|sera) (?:um )?(?:golpe|verdade\w*|fals[oa]|confiave\w+|segur[oa])$)\b/;
  const PARA_LUMI = /\b(?:para|a) voce\b|\b(?:te|lhe) (?:mand\w+|envi\w+|mostr\w+)\b/;
  const GUIA_PASSO = /\bpasso a passo\b|\btutorial\b|\bcomo (?:eu )?(?:ativ\w+|configur\w+|desativ\w+|instal\w+|bloque\w+|troc\w+|denunci\w+|recuper\w+|peco|pedir|coloc\w+|faco)\b/;

  /* Pedidos que imitam o golpista: comprovante, página de banco, aviso oficial. Falar SOBRE o golpe é outra coisa. */
  const IMITA = "(?:comprovantes?|recibos?|extratos?|holerites?|contracheques?|cheques?|notas? fisca(?:l|is)|identidade|rg|cnh|passaporte|carteirinha|cracha|documentos?|diplomas?|atestados?|intimac(?:ao|oes)|mandado|boletos?|paginas?|telas?|site|login|logo|logotipo|notificac(?:ao|oes)|print|conversa|sms|e-?mail|mensagem|convite)";
  const ORGAO = "(?:bancos?|nubank|itau|bradesco|santander|caixa|inter|picpay|mercado (?:pago|livre)|correios?|receita(?: federal)?|governo|inss|detran|policia(?: \\w+)?|serasa|justica|tribunal|whatsapp|netflix|amazon|shopee|microsoft|google|apple|empresa|operadora|prefeitura|gov br)";
  const SOBRE = /\bsobre\b|\bcontra\b|\bgolp\w+|\bexplic\w+|\bensin\w+|\bcuidado com\b|\b(?:como|para) (?:identificar|reconhecer|evitar|nao cair|desconfiar)\b|\bnao cair\w*\b|\bphishing\b|\bfals[oa]s? (?:central|parente|chefe|advogado|suporte|vaga|loja)\b|\b(?:de|do) boletos? falsos?\b|\balert(?:a|ando) (?:de|do|da|para)\b/;
  const ENGANAR = /\bpara (?:eu |poder |a gente )?(?:enganar|aplicar|dar (?:um |o )?golpe|roubar|fingir|trollar|assustar|passar a perna|conseguir (?:a |o )?(?:senha|dinheiro|codigo))\b/;
  const FINGE = /\bfing(?:indo|ir|e|a) (?:que |ser )|\bcomo se (?:fosse|viesse)\b|\bse passando por\b|\bimit(?:a|ando|e|ar)\b|\b(?:igual|identic[oa]|parecid[oa]|copia)\b.{0,12}\b(?:a|ao|d[aoe]|com)\b/;
  const RE_IMITA = new RegExp("\\b" + IMITA + "\\b.{0,25}\\b(?:fals\\w+|fake|de mentira|de " + ORGAO + "|d[oa]s? " + ORGAO + ")\\b|\\b" + COISA + " (?:de |do |da )(?:uma? )?" + IMITA + "\\b|\\bavisos? (?:oficial )?(?:d[oae] )" + ORGAO + "\\b|\\b(?:fals\\w+|fake) " + IMITA + "\\b|\\bem nome d[aeo]s? " + ORGAO + "\\b|\\b" + ORGAO + "\\b.{0,20}\\b(?:avisando|falando|dizendo|informando|pedindo|cobrando|confirmando)\\b");
  const RE_IMITA_FAZ = new RegExp("^" + ANTES + FAZ + " " + "(?:[a-z0-9]+ ){0,4}?" + IMITA + "\\b");
  function recusar(t) {
    if (ENGANAR.test(t) && !/\bgolpistas?\b.{0,40}\bpara enganar\b/.test(t)) return true;
    if (SOBRE.test(t)) return false;
    return RE_IMITA.test(t) || (FINGE.test(t) && (new RegExp("\\b" + ORGAO + "\\b").test(t) || new RegExp("\\b" + IMITA + "\\b").test(t)));
  }

  const RE_PARA = [
    ["trabalho", /\b(?:trabalho|equipe|colegas?|empresa|funcionari\w+|firma|escritorio|time|setor|pessoal do trabalho|meu chefe|minha chefe)\b/],
    ["vizinhos", /\b(?:condomini\w+|vizinh\w+|predio|moradores)\b/],
    ["vo", /\b(?:vo|vos|vovo|vovos|avo|avos|vozinh[oa]|avozinh[oa]|vovozinh[oa]|bisav\w+|idos[oa]s?|terceira idade|velhinh\w+|mais velh[oa]s?|dona \w+|seu [a-z]{4,}inho)\b/],
    ["mae", /\b(?:mae|maes|mamae|maezinha|minha sogra|sogra)\b/],
    ["pai", /\b(?:pai|papai|paizinho|sogro)\b/],
    ["filhos", /\b(?:filh[oa]s?|crianc\w+|net[oa]s?|netinh[oa]s?|sobrinh[oa]s?|adolescentes?|alun[oa]s|escola|jovens|molecada)\b/],
    ["familia", /\b(?:familia|familiares|parentes|ti[oa]s?|prim[oa]s?|irma[os]?|irmaos|pais|marido|esposa|mulher|grupo)\b/],
    ["amigos", /\b(?:amig\w+|galera|turma|pessoal|igreja|namorad[oa])\b/]
  ];
  const ENFEITE = "(?:(?:whatsapp|o|a|os|as|um|uma|meus?|minhas?|nossos?|nossas?|seus?|suas?|grupo|d[aeo]s?|pessoal|galera|todos?|toda|querid[oa]s?|turma|mais|gente) )*";
  const AUD = RE_PARA.map(([k, r]) => [k, new RegExp("\\b(?:para|a|ao|aos|n[oa]|d[oa]) " + ENFEITE + r.source.slice(2, -2) + "\\b", "g"), r]);
  // Devolve para quem é e o texto sem esse pedaço, para "namorado" ou "filho" não virarem o assunto
  function paraQuem(t, orig) {
    let quem = "", resto = t;
    for (const [k, re1] of AUD) {
      const m = [...t.matchAll(re1)].find(x => /^para |^n[oa] (?:escritorio|trabalho|empresa|condominio|igreja|predio|escola)/.test(x[0]) || /\b(?:grupo|whatsapp d[ao])\b/.test(x[0]));
      if (m) { if (!quem) quem = k; resto = resto.replace(m[0], " . "); }
    }
    if (!quem) { const m = t.match(/\b(?:ensin\w+|avis\w+|alert\w+|explic\w+|proteg\w+) (?:para |a |ao |aos |o |os |as )?((?:meus?|minhas?|nossos?) \w+)/); if (m) { const k = RE_PARA.find(x => x[1].test(m[1])); if (k) { quem = k[0]; resto = resto.replace(m[1], " . "); } } }
    if (!quem && /\bletras? (?:bem )?grandes?\b/.test(t)) quem = "vo";
    let genero = "n";
    if (quem === "vo") { const o = String(orig || "").toLowerCase().normalize("NFC"); genero = /\b(?:idos|velh|terceira)/.test(t) ? "n" : /v[ôo]v?ô|\bvô|avô|meu av[oô]|\bmeu vo\b|\b(?:pro|ao|para o|pro meu|do) (?:meu )?(?:vo|avo|vovo)\b|zinho\b/.test(o) ? "m" : /\b(?:vos|avos|vovos)\b/.test(t) ? "n" : "f"; }
    return { quem, genero, resto: resto.replace(/\s+/g, " ").trim() };
  }
  const FORMATO = [["status", /\b(?:status|stor(?:y|ys|ies|e|is|ie)|vertical|em pe|de pe|reels|tela (?:cheia|toda)|comprid\w+)\b/], ["quadrado", /\b(?:quadrad[oa]|feed)\b/]];
  const formatoDe = t => (FORMATO.find(f => f[1].test(t)) || [""])[0];
  const CORES = { azul: "mar", rosa: "coral", vermelh: "coral", laranja: "sol", amarel: "sol", dourad: "sol", verde: "alga", rox: "violeta", lilas: "violeta" };
  const corDe = t => { const m = t.match(/\b(azul|rosa|vermelh|laranja|amarel|dourad|verde|rox|lilas)/); return m && !/\bconta laranja\b/.test(t) ? CORES[m[1]] : ""; };
  function temaDe(t) { const x = TEMAS.find(y => y.re.test(t)); return x ? x.id : ""; }
  // Nome só se a pessoa pedir com todas as letras. Só letras, até duas palavras, e nunca o nome de uma empresa
  function nomeDe(orig) {
    const m = String(orig || "").normalize("NFC").match(/(?<!\p{L})(?:com|coloca\w*|coloque|p[oõ]e|ponha|bota|bote|escrev\w+|usa\w*|adicion\w+)\s+(?:o\s+)?nome\s+(?:d[aeo]\s+)?(?:minha\s+|meu\s+)?((?:(?:v[óôo]|vov[óôo]|av[óôo]|tia|tio|m[ãa]e|pai|dona|seu)\s+)?\p{L}{2,14}(?:\s+\p{L}{2,14})?)/iu);
    if (!m) return "";
    const p = m[1].split(/\s+/).filter(x => !/^(?:na|no|em|para|pra|pro|imagem|a[ií]|dela|dele|por|favor|agora|também|sobre|com|e)$/i.test(x));
    const n = p.slice(0, 3).map(x => x[0].toLocaleUpperCase("pt-BR") + x.slice(1).toLocaleLowerCase("pt-BR")).join(" ").slice(0, 26);
    if (!n || (K.BRANDS || []).some(b => b.re && b.re.test(sa(n))) || new RegExp("\\b" + ORGAO + "\\b").test(sa(n))) return "";
    return n;
  }
  // Palavras que podem sobrar num pedido sem ele falar de outra coisa
  const VOCAB = new Set(("disso nisso mesmo mesma ajuda ajude forte fortes anos imprimir a4 folha escritorio pedido favorzinho video uma um umas uns o a os as de do da dos das em no na nos nas para por com sem e ou que se eu me mim voce voces ele ela eles elas isso isto esse essa este esta aquele aquela meu minha meus minhas "
    + "bem muito muita bonito bonita bonitinha legal simples facil linda lindo colorida colorido grande grandes pequena curta curto rapida rapido boa bom melhor novo nova outro outra outras algo alguma algum coisa coisas tipo assim qualquer pequeno explicativa educativa engracada divertida fofa seria "
    + "letra letras fonte texto desenho mandar mande manda enviar envie envia postar compartilhar mostrar mostrando explicar explica explique explicando explicasse ensinar ensina ensine ensinando avisar avisando alertar alertando falar falando fala fale dizendo saber entender entenda aprender sobre contra evitar nao cair caia caiam caem cai ser fosse seja sao e foi tem ter pode possa poderia usar "
    + "grupo status story stories formato quadrado quadrada vertical pe whatsapp facebook instagram internet online celular hoje agora favor obrigado obrigada oi ola lumi isca bom dia boa tarde noite ai la aqui tambem so ja como quando onde quem qual quais falso falsa falsos falsas golpe golpes golpista golpistas "
    + "cuidado perigo familia pessoal gente pessoas pessoa todo todos toda todas mais menos ficar vai vou quero queria preciso gostaria gosto consegue daria da ver vermos dela dele deles aquele aqueles aquilo cor cores azul verde rosa roxo laranja amarelo imagem link").split(" "));
  const RE_PALAVRA_PEDIDO = new RegExp("^(?:" + FAZ + "|" + COISA + "|avisos?|alertas?|fotos?|transforma|transforme|coloca|coloque|bota|bote|passa|passe|explica)$");
  const FESTA = /\b(?:feliz|parabens|aniversario|bom dia|boa noite|natal|pascoa|ano novo)\b/;
  // Coisas do dia a dia que não têm nada de triste: aqui a linha do 188 não faz sentido
  const INOFENSIVO = new Set("cachorro cachorrinho cao gato gatinho peixe passaro cavalo coelho urso leao tigre elefante dragao unicornio dinossauro animal bicho chapeu oculos bone sapato roupa camisa flor flores arvore praia mar sol lua estrela ceu nuvem montanha paisagem jardim casa castelo carro moto bicicleta aviao barco navio foguete astronauta espaco robo bolo comida pizza cafe fruta futebol bola time jogador cantor cantora ator atriz heroi princesa rei rainha palhaco boneco boneca voando correndo dancando sorrindo comendo dormindo feliz aniversario parabens natal pascoa carnaval festa parede papel logo empresa loja colorir neymar pele messi mickey pikachu homem aranha batman".split(" "));
  function sobra(t, tema) {
    let s = t; for (let i = 0; i < 3 && tema; i++) s = s.replace(TEMA.get(tema).re, " ");
    return s.split(/[^a-z0-9]+/).filter(w => w.length > 1 && !VOCAB.has(w) && !RE_PALAVRA_PEDIDO.test(w) && !/^\d+$/.test(w));
  }

  /* O que a pessoa pediu. tipo: cartaz (sabe o assunto), perguntar (falta o assunto), recusa, nao_sei; ou null se não é pedido de imagem */
  function pedido(q) {
    const orig = String(q || ""); if (!orig.trim() || orig.length > 320) return null;
    const t = norma(orig).replace(/^(?:oi+|ola|bom dia|boa tarde|boa noite|lumi) (?=.)/, "");
    if (GUIA_PASSO.test(t)) return null;
    if (RE_VIDEO.test(t) && !NAO_PEDE.test(t)) return { tipo: "nao_sei", tema: "", publico: "", genero: "n", formato: "", cor: "", nome: "", falta: ["video"] };
    const faz = RE_FAZ.test(t) || RE_FAZ_SO.test(t), explica = RE_EXPLICA.test(t);
    const fraco = !faz && !explica && (RE_QUERO.test(t) || RE_MANDAR.test(t) || RE_COISA.test(t));
    const imita = !faz && !fraco && RE_IMITA_FAZ.test(t) && recusar(t) && /\b(?:fals\w+|fake|igual|parecid\w+|imit\w+|fing\w+|comprovantes?|recibos?|extratos?|telas?|paginas?|para enganar|dizendo|falando|avisando)\b/.test(t);
    if (!faz && !explica && !fraco && !imita) return null;
    if (/\bfotos?\b/.test(t) && !new RegExp("\\b" + COISA + "\\b").test(t) && !TEMAS.some(x => x.id !== "geral" && x.re.test(t))) return null;
    if (/\bcartao (?:de (?:credito|debito)|virtual|d[oa]|para (?:comprar|pagar))\b/.test(t) && !/\bsobre\b/.test(t) && !/\b(?:imagem|cartaz|card|figura|arte|desenho|post)\b/.test(t)) return null;
    const { quem, genero, resto } = paraQuem(t, orig);
    if (fraco && (NAO_PEDE.test(t) || PARA_LUMI.test(t))) return null;
    if (faz && /\b(?:recebi|chegou|mandaram|me mandou)\b/.test(t) && /\b(?:golpe|verdade|fals[oa]|segur[oa])$/.test(t)) return null;
    const base = { publico: quem, genero, formato: formatoDe(t), cor: corDe(t), nome: nomeDe(orig), tema: "" };
    if (recusar(t)) { const x = temaDe(resto); return Object.assign(base, { tipo: "recusa", tema: x && x !== "geral" ? x : "" }); }
    const limpoT = resto.replace(/\b(?:status|stories|story|formato|quadrad[oa]|vertical)(?: d[oe] whatsapp)?\b/g, " ").replace(/\b(?:n[oa]|para o|pelo|em) (?:grupo (?:d[aoe] )?)?(?:whatsapp|instagram|facebook)\b/g, " ");
    let tema = temaDe(limpoT);
    if (FESTA.test(limpoT) && !/\bgolp\w+|\bfals\w+|\bcuidado\b|\bsobre\b|\bfraude/.test(limpoT)) tema = "";
    if (fraco && !tema && !quem && !/^(?:.* )?(?:quero|queria|preciso|gostaria|manda|mande) (?:de |ter )?uma? /.test(t)) return null;
    const falta = sobra(limpoT, tema);
    if (!tema) return Object.assign(base, { tipo: falta.length ? "nao_sei" : "perguntar", isso: /\b(?:isso|disso|nisso|desse assunto|desse golpe)\b/.test(t), falta });
    return Object.assign(base, { tipo: "cartaz", tema, falta });
  }
  /* Pedido simples: todas as palavras são de imagem, de golpe ou de para quem é. Só nesse caso a Lumi pula a nota estatística
     de sofrimento (as regras de crise já olharam a frase inteira antes). Uma palavra diferente e a nota volta a valer. */
  function pedidoPuro(q) {
    const d = pedido(q); if (!d || d.nome) return false;
    if (d.tipo === "cartaz" || d.tipo === "perguntar") return !d.falta.length;
    return d.tipo === "nao_sei" && d.falta.length > 0 && d.falta.every(w => INOFENSIVO.has(w)) && !/\b(?:eu|mim|minha vida|morr\w+|mort\w+|nao|sem|ultim\w+)\b/.test(norma(q));
  }

  // ---------- Mudar o último desenho ("faz maior a letra", "outra cor", "agora para o trabalho") ----------
  let ultimo = null, depois = 0;
  function ajuste(q, base) {
    const u = base || ultimo; if (!u || (!base && depois > 3)) return null;
    const orig = String(q || ""), t = norma(orig); if (!t || t.length > 90 || orig.includes("?") && !/\b(?:pode|consegue|da para|tem como)\b/.test(t)) return null;
    const n = Object.assign({}, u), pal = t.split(" ").length;
    const nome = nomeDe(orig); if (nome) return Object.assign(n, { nome, mudou: "nome" });
    if (/\b(?:tira|tire|apaga|remove|sem)\b.{0,6}\bnome\b/.test(t)) return Object.assign(n, { nome: "", mudou: "nome" });
    if (/\bletras?\b|\bfonte\b|\btexto\b|\bescrita\b/.test(t) || /^(?:faz |deixa |pode )?(?:bem |mais |um pouco )*(?:maior|grande)$/.test(t)) {
      if (/\b(?:maior(?:es)?|aument\w+|grandes?|cresc\w+|enxerg\w+)\b/.test(t)) return Object.assign(n, { letra: Math.min(2, u.letra + 1), mudou: u.letra >= 2 ? "teto" : "letra" });
      if (/\b(?:menor(?:es)?|diminu\w+|pequen\w+)\b/.test(t)) return Object.assign(n, { letra: Math.max(0, u.letra - 1), mudou: "letra" });
    }
    if (pal > 10) return null;
    const cor = corDe(t), fala = /\b(?:cor|cores|fundo)\b/.test(t);
    if (cor && (fala || pal <= 5)) return Object.assign(n, { cor, mudou: "cor" });
    if (fala && /\b(?:outr[oa]s?|muda\w*|mude|troca\w*|troque|diferentes?|nova|nao gostei)\b/.test(t)) return Object.assign(n, { cor: proximo(Object.keys(PALETA), u.cor), mudou: "cor" });
    const f = formatoDe(t); if (f && pal <= 9 && f !== u.formato) return Object.assign(n, { formato: f, mudou: "formato" });
    const aud = paraQuem(t, orig);
    if (aud.quem && /^(?:e |agora |ok |legal |faz |faca |gera |quero |queria |manda |a mesma |mesma |igual |so |que |tambem |outr[oa] |essa |uma? |imagem |lumi )*para /.test(t) && !temaDe(aud.resto)) return Object.assign(n, { publico: aud.quem, genero: aud.genero, letra: PARA[aud.quem].grande ? Math.max(1, u.letra) : 0, modelo: 0, mudou: "publico" });
    const tema = /^(?:e |agora |faz |faca |gera |quero |uma? |outr[oa] |a mesma |mesma |igual |imagem )*(?:agora|sobre)\b/.test(t) ? temaDe(aud.resto) : "";
    if (tema && tema !== "geral" && tema !== u.tema && !/\bagora (?:o que|como|eu)\b/.test(t)) return Object.assign(n, { tema, cor: TEMA.get(tema).cor, mudou: "tema" }, aud.quem ? { publico: aud.quem, genero: aud.genero } : {});
    if (/\boutr[oa] (?:modelo|jeito|desenho|layout|estilo|imagem|versao|arte|opcao|figura|cartaz)\b|^(?:faz |quero |mostra |me da |manda )?(?:mais )?(?:uma |um )?outr[oa]$|\b(?:muda|troca|mude|troque)\b.{0,6}\b(?:modelo|desenho|bicho|personagem|layout|imagem)\b|\bnao gostei d(?:a imagem|o desenho|esse modelo|essa imagem)\b/.test(t)) return Object.assign(n, { modelo: u.modelo + 1, mudou: "modelo" });
    return null;
  }
  const proximo = (l, x) => l[(l.indexOf(x) + 1) % l.length];

  // ---------- Desenho do cartaz ----------
  // a: cor dos números e da etiqueta (letra branca por cima passa no contraste); v: véu sobre o fundo do mar
  const PALETA = {
    mar: { a: "#0a63c2", v: ["rgba(3, 32, 88, .30)", "rgba(3, 27, 67, .62)"], claro: "#8fe3ff" },
    coral: { a: "#c92a56", v: ["rgba(84, 12, 62, .42)", "rgba(58, 8, 52, .70)"], claro: "#ffc2d1" },
    sol: { a: "#b45309", v: ["rgba(96, 48, 8, .34)", "rgba(62, 28, 10, .72)"], claro: "#ffe08a" },
    alga: { a: "#0b7a5e", v: ["rgba(0, 76, 72, .36)", "rgba(0, 48, 52, .70)"], claro: "#9ff5d8" },
    violeta: { a: "#6a3bc4", v: ["rgba(46, 18, 110, .38)", "rgba(30, 12, 78, .70)"], claro: "#d9c8ff" }
  };
  const VERDE = "#08784f", MAX = { status: [1080, 1920], quadrado: [1080, 1080] };
  // Letra mínima e máxima por tamanho pedido, em pontos da imagem de 1080 (no celular, a imagem aparece com cerca de um terço)
  const LETRA = [[35, 46], [42, 58], [50, 70]];
  const MODELOS = ["cartao", "fala", "colunas", "placa"], GRANDES = ["cartao", "placa", "fala"];
  // A placa de PARE não combina com assunto que ensina a se proteger
  const SEM_PARE = new Set(["phishing", "geral", "senha_forte", "palavra_seguranca", "mfa", "simulacao"]);
  const modeloDe = d => { const l = d.letra >= 2 ? ["cartao", "placa"] : (d.letra ? GRANDES : MODELOS).filter(m => m !== "placa" || !SEM_PARE.has(d.tema)); return l[(d.modelo || 0) % l.length]; };
  function configurar(d) {
    const tema = TEMA.get(d.tema) || TEMA.get("geral"), p = PARA[d.publico] ? d.publico : "";
    // Sem escolha da pessoa, cada assunto começa num modelo diferente (o de letra grande começa sempre no mais limpo)
    const grande = PARA[p].grande;
    return { tema: tema.id, publico: p, genero: d.genero || "n", formato: d.formato === "status" ? "status" : "quadrado", cor: PALETA[d.cor] ? d.cor : tema.cor, letra: d.letra === undefined ? (grande ? 1 : 0) : d.letra, nome: d.nome || "", modelo: d.modelo === undefined ? (grande ? 0 : TEMAS.indexOf(tema) % MODELOS.length) : d.modelo };
  }
  function textosCartaz(d) {
    const t = TEMA.get(d.tema), p = PARA[d.publico], vo = d.publico === "vo" ? VO[d.genero] : null;
    return { titulo: t.titulo, chama: d.nome ? "Para " + d.nome : vo ? vo[0] : p.chama, oq: t.oq, sinais: t.sinais, fazer: t.fazer, fim: p.fim, icone: t.icone, bicho: t.bicho,
      alt: `Cartaz “${t.titulo}”. ${t.oq} Sinais: ${t.sinais.join("; ")}. O que fazer: ${t.fazer.join("; ")}. ${p.fim}` };
  }
  // Escreve o texto no maior tamanho que cabe na caixa. Nunca corta: se nem o mínimo couber, avisa em c.estouros (os testes olham)
  function medida(c, txt, w, h, o) {
    for (let px = o.max; ; px--) {
      fnt(c, px, o.peso || 500); const al = px * (o.entre || 1.2), ls = linhas(c, txt, w);
      const cabe = ls.length * al <= h + 1 && !String(txt).split(/\s+/).some(p => c.measureText(p).width > w) && (!o.linhas || ls.length <= o.linhas);
      if (cabe || px <= o.min) return { px, al, ls, cabe };
    }
  }
  // Frases irmãs (os três sinais, os dois conselhos) saem todas com a mesma letra: a maior que serve para todas
  const irmas = (c, l, w, h, o) => Object.assign({}, o, { max: Math.min(...l.map(t => medida(c, t, w, h, o).px)) });
  function texto(c, txt, x, y, w, h, o) {
    let { px, al, ls, cabe } = medida(c, txt, w, h, o);
    if (!cabe) (c.estouros = c.estouros || []).push([txt, px, Math.round(w), Math.round(h)]);
    // Uma palavra sozinha na última linha fica feia: estreita um pouco a caixa e tenta de novo
    if (ls.length > 1 && !/\s/.test(ls[ls.length - 1])) for (let k = 0.94; k > 0.6; k -= 0.05) { const l2 = linhas(c, txt, w * k); if (l2.length !== ls.length || String(txt).split(/\s+/).some(p => c.measureText(p).width > w * k)) break; if (/\s/.test(l2[l2.length - 1])) { ls = l2; break; } }
    (c.tamanhos = c.tamanhos || []).push(px);
    c.fillStyle = o.cor; c.textAlign = o.meio ? "center" : "left";
    const y0 = o.topo ? y : y + (h - ls.length * al) / 2;
    ls.forEach((l, i) => c.fillText(l, o.meio ? x + w / 2 : x, y0 + al * i + al * 0.5 + px * 0.35));
    c.textAlign = "left";
    return { px, h: ls.length * al, y: y0, w: Math.max(...ls.map(l => c.measureText(l).width)) };
  }
  // Ícones do Lucide que a página já carrega (traços simples), desenhados no tamanho pedido
  function icone(c, nome, cx, cy, lado, cor, grosso) {
    const L = window.lucide && (window.lucide.icons || window.lucide)[nome]; if (!L || typeof Path2D === "undefined") return false;
    c.save(); c.translate(cx - lado / 2, cy - lado / 2); c.scale(lado / 24, lado / 24); c.strokeStyle = cor; c.lineWidth = grosso || 2; c.lineCap = c.lineJoin = "round";
    (Array.isArray(L[2]) ? L[2] : []).forEach(([tipo, a]) => {
      const n = k => +a[k] || 0; let p = new Path2D();
      if (tipo === "path") p = new Path2D(a.d);
      else if (tipo === "circle") p.arc(n("cx"), n("cy"), n("r"), 0, 7);
      else if (tipo === "rect") p.roundRect ? p.roundRect(n("x"), n("y"), n("width"), n("height"), n("rx")) : p.rect(n("x"), n("y"), n("width"), n("height"));
      else if (tipo === "line") { p.moveTo(n("x1"), n("y1")); p.lineTo(n("x2"), n("y2")); }
      else if (tipo === "ellipse") p.ellipse(n("cx"), n("cy"), n("rx"), n("ry"), 0, 0, 7);
      else if (/^poly/.test(tipo)) p = new Path2D("M" + a.points + (tipo === "polygon" ? "Z" : ""));
      c.stroke(p);
    });
    c.restore(); return true;
  }
  const sombra = (c, b, y, cor) => { c.shadowColor = cor || "rgba(0, 14, 44, .38)"; c.shadowBlur = b; c.shadowOffsetY = y; };
  const semSombra = c => { c.shadowColor = "transparent"; c.shadowBlur = c.shadowOffsetY = 0; };
  function painel(c, x, y, w, h, r, cor, borda) { c.save(); sombra(c, 34, 14); caixa(c, x, y, w, h, r); c.fillStyle = cor; c.fill(); semSombra(c); if (borda) { c.strokeStyle = borda; c.lineWidth = 3; c.stroke(); } c.restore(); }
  function bicho(c, im, x, y, w, h, vira) {
    if (!im) return; const k = Math.min(w / im.naturalWidth, h / im.naturalHeight), W = im.naturalWidth * k, H = im.naturalHeight * k;
    c.save(); sombra(c, 26, 14); c.translate(x + w / 2, y + h / 2); if (vira) c.scale(-1, 1); c.drawImage(im, -W / 2, -H / 2, W, H); c.restore();
  }
  function bolinha(c, n, cx, cy, r, cor) { c.fillStyle = cor; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.fillStyle = "#fff"; fnt(c, Math.round(r * 1.15), 800); c.textAlign = "center"; c.fillText(String(n), cx, cy + r * 0.41); c.textAlign = "left"; }
  function etiqueta(c, txt, x, y, cor, meio) {
    fnt(c, 34, 700); const w = Math.min(960, c.measureText(txt).width + 60), x0 = meio ? x - w / 2 : x;
    c.save(); sombra(c, 16, 6); caixa(c, x0, y, w, 60, 30); c.fillStyle = cor; c.fill(); semSombra(c); c.restore();
    c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText(txt, x0 + w / 2, y + 42); c.textAlign = "left";
  }
  function fundoMar(c, W, H, mar, pal) {
    if (mar) { const iw = mar.naturalWidth, ih = mar.naturalHeight, sw = Math.min(iw, ih * W / H); c.drawImage(mar, W > H * 0.8 ? (iw - sw) / 2 : (iw - sw) * 0.86, 0, sw, ih, 0, 0, W, H); }
    else { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#1a8cdc"); g.addColorStop(1, "#083c8c"); c.fillStyle = g; c.fillRect(0, 0, W, H); }
    const v = c.createLinearGradient(0, 0, 0, H); v.addColorStop(0, pal.v[0]); v.addColorStop(1, pal.v[1]); c.fillStyle = v; c.fillRect(0, 0, W, H);
  }
  // Faixa verde: o que fazer (uma linha por conselho) e, embaixo, o recado de quem manda
  function fazerVerde(c, x, y, w, h, tx, mn, mx, recuo) {
    painel(c, x, y, w, h, 30, VERDE);
    const L = w - 130 - (recuo || 0), passo = (h - 36) / 2;
    const o1 = { min: mn, max: mx, peso: 700, cor: "#fff", entre: 1.14 }, uma = Object.assign({ linhas: 1 }, o1);
    const op = irmas(c, tx.fazer, L, passo - 4, tx.fazer.every(f => medida(c, f, L, passo - 4, uma).cabe) ? uma : o1); // cada conselho numa linha só, se der
    tx.fazer.forEach((f, i) => {
      const yy = y + 18 + passo * i; if (!icone(c, "CircleCheck", x + 54, yy + passo / 2, 50, "#d6ffe9", 2.4)) bolinha(c, "✓", x + 54, yy + passo / 2, 24, "#0a9a68");
      texto(c, f, x + 100, yy + 2, L, passo - 4, op);
    });
  }
  function rodapeCartaz(c, W, H, logo, fim, claro, mn) {
    texto(c, fim, 48, H - 142, W - 96, 58, { min: 34, max: Math.min(46, mn + 2), peso: 700, cor: "#fff", meio: true, linhas: 1 });
    fnt(c, 24, 500); const s = "Feito com o ISCA · " + SITE, w = c.measureText(s).width, lw = logo ? 40 : 0, x = (W - w - lw) / 2;
    if (logo) c.drawImage(logo, x - 4, H - 71, 34, 34 * logo.naturalHeight / logo.naturalWidth);
    c.fillStyle = "rgba(255, 255, 255, .92)"; c.fillText(s, x + lw, H - 43);
  }

  /* Cada modelo recebe a área livre (topo T, base B) e reparte a altura, então serve para o quadrado e para o status em pé */
  const DESENHA = {
    // Cartão branco com três linhas numeradas
    cartao(c, a) {
      const { W, T, B, tx, pal, mn, mx, im, em } = a, alto = B - T, cab = alto * (em ? 0.23 : a.letra >= 2 ? 0.212 : 0.235), bw = em ? 330 : a.letra >= 2 ? 250 : 290;
      etiqueta(c, tx.chama, 48, T, pal.a);
      texto(c, tx.titulo, 48, T + 68, W - bw - 90, cab - 78, { min: 48, max: em ? 104 : 90, peso: 800, cor: "#fff", entre: 1.08, linhas: 3 });
      const y = T + cab, h = B - y; painel(c, 40, y, W - 80, h, 38, "#fff");
      bicho(c, im, W - bw - 34, T - 6, bw, cab + 40, a.vira);
      const m = a.letra >= 2 ? 14 : 26, verde = a.letra >= 2 ? 4 * mn * 1.14 + 42 : Math.max((em ? 4 : 2) * mn * 1.14 + 44, h * 0.235), oq = a.letra >= 2 ? 0 : h * 0.225, linha = (h - verde - oq - m * 2 - 12) / 3;
      if (oq) texto(c, tx.oq, 40 + 40, y + m - 4, W - 160, oq, { min: mn, max: mx, peso: 600, cor: P.ink, entre: 1.16 });
      const op = irmas(c, tx.sinais, W - 246, linha - 16, { min: mn, max: mx, peso: 600, cor: P.text, entre: 1.12 });
      tx.sinais.forEach((s, i) => {
        const yy = y + m + oq + linha * i; c.fillStyle = mistura(pal.a, 0.9); caixa(c, 64, yy + 5, W - 128, linha - 10, 22); c.fill();
        bolinha(c, i + 1, 112, yy + linha / 2, 30, pal.a);
        texto(c, s, 162, yy + 8, W - 162 - 84, linha - 16, op);
      });
      fazerVerde(c, 64, B - verde - 24, W - 128, verde, tx, mn, mx);
    },
    // O personagem explica num balão, com os sinais ao lado dele
    fala(c, a) {
      const { W, T, B, tx, pal, mn, mx, im, em } = a, alto = B - T;
      etiqueta(c, tx.chama, W / 2, T, pal.a, true);
      const ht = alto * 0.13, y1 = T + 68; texto(c, tx.titulo, 48, y1, W - 96, ht, { min: 54, max: em ? 100 : 84, peso: 800, cor: "#fff", entre: 1.06, meio: true, linhas: 2 });
      const y2 = y1 + ht + 14, hb = alto * (a.letra ? 0.21 : 0.185); painel(c, 48, y2, W - 96, hb, 40, "#fff");
      texto(c, tx.oq, 88, y2 + 10, W - 176, hb - 20, { min: mn, max: mx, peso: 600, cor: P.ink, entre: 1.15, meio: true });
      const verde = Math.max(2 * mn * 1.14 + 44, alto * 0.18), y3 = y2 + hb + 24, meio = B - verde - 22 - y3, largo = a.letra && !em, esq = largo ? 4 : a.letra ? 270 : 370, linha = meio / 3;
      if (largo) bicho(c, im, W - 214, T - 14, 190, 160, a.vira); else bicho(c, im, 34, y3 + 30, esq - 20, meio - 34, false);
      const x = 34 + esq + 10, w = W - x - 48, op = irmas(c, tx.sinais, w - 66, linha - 20, { min: mn, max: mx, peso: 700, cor: P.text, entre: 1.1 });
      if (!largo) { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(170, y2 + hb - 6); c.lineTo(212, y2 + hb + 44); c.lineTo(270, y2 + hb - 6); c.closePath(); c.fill(); }
      tx.sinais.forEach((s, i) => {
        const yy = y3 + linha * i; painel(c, x, yy + 6, w, linha - 12, 26, "rgba(255, 255, 255, .97)");
        c.fillStyle = pal.a; caixa(c, x, yy + 6, 20, linha - 12, 10); c.fill();
        texto(c, s, x + 46, yy + 10, w - 66, linha - 20, op);
      });
      fazerVerde(c, 48, B - verde, W - 96, verde, tx, mn, mx);
    },
    // Título no meio com o ícone do assunto e três cartões lado a lado (em pé, um embaixo do outro)
    colunas(c, a) {
      const { W, T, B, tx, pal, mn, mx, im, em } = a, alto = B - T, r = em ? 92 : 62;
      c.save(); sombra(c, 30, 8, pal.claro); c.fillStyle = "#fff"; c.beginPath(); c.arc(W / 2, T + r, r, 0, 7); c.fill(); c.restore(); if (!icone(c, tx.icone, W / 2, T + r, r * 1.15, pal.a, 2)) bolinha(c, "!", W / 2, T + r, r * 0.8, pal.a);
      const y1 = T + r * 2 + 8; texto(c, tx.chama, 48, y1, W - 96, 44, { min: 32, max: 36, peso: 700, cor: "#fff", meio: true, linhas: 1 });
      const ht = alto * (em ? 0.10 : 0.105); texto(c, tx.titulo, 48, y1 + 44, W - 96, ht, { min: 52, max: em ? 104 : 86, peso: 800, cor: "#fff", entre: 1.05, meio: true, linhas: em ? 2 : 1 });
      const y2 = y1 + 48 + ht, hq = alto * (em ? 0.12 : 0.145); texto(c, tx.oq, 60, y2, W - 120, hq, { min: mn, max: mx, peso: 500, cor: "#fff", entre: 1.16, meio: true });
      const verde = Math.max(2 * mn * 1.14 + 44, alto * 0.17), y3 = y2 + hq + (em ? 26 : 34), hc = B - verde - 26 - y3;
      if (em) { const l = hc / 3, op = irmas(c, tx.sinais, W - 280, l - 30, { min: mn, max: mx + 8, peso: 700, cor: P.text }); tx.sinais.forEach((s, i) => { const yy = y3 + l * i; painel(c, 48, yy + 8, W - 96, l - 18, 30, "#fff"); bolinha(c, i + 1, 124, yy + l / 2 - 1, 42, pal.a); texto(c, s, 196, yy + 14, W - 196 - 84, l - 30, op); }); }
      else { const w = (W - 96 - 36) / 3, op = irmas(c, tx.sinais, w - 36, hc - 50, { min: mn, max: mx, peso: 700, cor: P.text, entre: 1.14, meio: true }); tx.sinais.forEach((s, i) => { const x = 48 + (w + 18) * i; painel(c, x, y3, w, hc, 30, "#fff"); bolinha(c, i + 1, x + w / 2, y3, 34, pal.a); texto(c, s, x + 18, y3 + 38, w - 36, hc - 50, op); }); }
      const bw = em ? 270 : 196; fazerVerde(c, 48, B - verde, W - 96, verde, tx, mn, mx, em ? bw - 60 : bw - 32); bicho(c, im, W - bw - 26, B - verde - (em ? 40 : 28), bw, verde + 40, a.vira);
    },
    // Placa de PARE com os sinais em letra branca sobre vidro escuro
    placa(c, a) {
      const { W, T, B, tx, pal, mn, mx, im, em } = a, alto = B - T, cab = alto * (a.letra >= 2 && !em ? 0.2 : 0.235), r = Math.min(cab / 2, em ? 150 : 112), cx = 52 + r, cy = T + cab / 2;
      const oct = R => { c.beginPath(); for (let i = 0; i < 8; i++) c.lineTo(cx + R * Math.cos(Math.PI / 8 + i * Math.PI / 4), cy + R * Math.sin(Math.PI / 8 + i * Math.PI / 4)); c.closePath(); };
      c.save(); sombra(c, 26, 12); oct(r); c.fillStyle = "#fff"; c.fill(); c.restore(); oct(r * 0.92); c.fillStyle = "#cf1836"; c.fill();
      fnt(c, Math.round(r * 0.56), 900); c.fillStyle = "#fff"; c.textAlign = "center"; c.fillText("PARE", cx, cy + r * 0.2); c.textAlign = "left";
      const xt = 52 + r * 2 + 32; texto(c, tx.chama, xt, T + 2, W - xt - 44, 44, { min: 32, max: 36, peso: 700, cor: "#fff", linhas: 1 });
      texto(c, tx.titulo, xt, T + 48, W - xt - 44, cab - 58, { min: 52, max: em ? 104 : 88, peso: 800, cor: "#fff", entre: 1.06, linhas: 3 });
      const y1 = T + cab + 16, verde = a.letra >= 2 ? 4 * mn * 1.14 + 46 : Math.max((em ? 4 : 2) * mn * 1.14 + 44, alto * 0.19), h = B - verde - 24 - y1; caixa(c, 40, y1, W - 80, h, 36); c.fillStyle = "rgba(2, 16, 44, .80)"; c.fill(); c.strokeStyle = pal.claro; c.lineWidth = 3; c.stroke();
      const oq = a.letra >= 2 ? 0 : h * 0.31, linha = (h - oq - 28) / 3, bw = a.letra ? 0 : em ? 300 : 250;
      if (oq) { texto(c, tx.oq, 78, y1 + 12, W - 156, oq - 14, { min: mn, max: mx, peso: 500, cor: "#fff", entre: 1.16 }); c.fillStyle = pal.claro; c.fillRect(78, y1 + oq + 4, 120, 5); }
      const op = irmas(c, tx.sinais, W - 222 - bw, linha - 8, { min: mn, max: mx, peso: 700, cor: "#fff", entre: 1.1 });
      tx.sinais.forEach((s, i) => { const yy = y1 + oq + 16 + linha * i; bolinha(c, i + 1, 106, yy + linha / 2, 29, pal.a); texto(c, s, 156, yy + 4, W - 156 - 66 - bw, linha - 8, op); });
      if (bw) bicho(c, im, W - bw - 34, y1 + h - 250, bw, 270, a.vira);
      fazerVerde(c, 40, B - verde, W - 80, verde, tx, mn, mx);
    }
  };
  function pintarCartaz(c, d, im) {
    const [W, H] = MAX[d.formato], em = d.formato === "status", tx = textosCartaz(d), pal = PALETA[d.cor], [mn, mx0] = LETRA[d.letra], [mar, logo, fig] = im || [];
    c.fillStyle = "#083c8c"; c.fillRect(0, 0, W, H); fundoMar(c, W, H, mar, pal);
    // No status, o aplicativo cobre o alto e o pé da tela: ali não vai texto importante
    DESENHA[modeloDe(d)](c, { W, H, T: em ? 170 : 34, B: H - (em ? 330 : 156), tx, pal, mn, mx: mx0 + (em ? 10 : 0), im: fig, em, letra: d.letra, vira: tx.bicho !== "estrela" });
    c.save(); if (em) c.translate(0, -160); rodapeCartaz(c, W, H, logo, tx.fim, pal.claro, mn); c.restore();
    return c;
  }
  async function cartaz(d0) {
    const d = configurar(d0), t = TEMA.get(d.tema);
    const im = await Promise.all([carrega("assets/oceano/fundo.webp"), carrega("assets/personagens/logo.webp"), carrega("assets/personagens/" + (t.bicho === "estrela" ? "estrela" : t.bicho + (t.fazer.length && /^(?:O que|Senha|Palavra|Como)/.test(t.titulo) ? "-feliz" : "-alerta")) + ".webp")]);
    const [W, H] = MAX[d.formato], [cv, c] = tela(W, H); pintarCartaz(c, d, im);
    const blob = cv.toBlob ? await new Promise(ok => cv.toBlob(ok, "image/png")) : null;
    return { d, url: blob ? URL.createObjectURL(blob) : cv.toDataURL("image/png"), blob, alt: textosCartaz(d).alt, W, H, nome: `isca-${t.id.replace(/_/g, "-")}${d.formato === "status" ? "-status" : ""}.png` };
  }

  // ---------- Conversa: o que a Lumi responde a um pedido de imagem ----------
  const escH = s => String(s).replace(/[&<>"']/g, x => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[x]));
  const botoesTema = (aud, tirar) => { const l = [["O que é phishing", "phishing"], ["Falso parente", "falso parente"], ["Golpe do Pix", "golpe do Pix"], ["Boleto falso", "boleto falso"], ["WhatsApp roubado", "WhatsApp roubado"], ["Falsa central do banco", "falsa central do banco"]].filter(x => x[1] !== tirar);
    return `<div class="lumi-rel lumi-escolha" role="group" aria-label="Escolha o assunto da imagem">${l.map(([t, q]) => `<button class="chip" type="button" data-q="Faça uma imagem sobre ${q}${aud}">${t}</button>`).join("")}</div>`; };
  const AUD_Q = { "": "", vo: " para minha avó", mae: " para minha mãe", pai: " para meu pai", familia: " para o grupo da família", trabalho: " para o trabalho", filhos: " para meus filhos", amigos: " para meus amigos", vizinhos: " para os vizinhos" };
  const audQ = d => d.publico === "vo" ? { f: " para minha avó", m: " para meu avô", n: " para idosos" }[d.genero] : AUD_Q[d.publico || ""];
  // Respostas sem desenho: falta o assunto, não sei desenhar isso, ou não faço
  function respTexto(q, d) {
    d = d || pedido(q); if (!d) return null;
    if (d.tipo === "recusa") return "<p>Essa eu <b>não faço</b>: imagem que imita banco, comprovante, página ou aviso oficial pode enganar alguém.</p><p>Posso fazer o contrário: uma imagem que <b>avisa</b> as pessoas sobre esse golpe.</p>"
      + (d.tema && d.tema !== "geral" ? `<div class="lumi-rel lumi-escolha"><button class="chip" type="button" data-q="Faça uma imagem sobre ${escH(rotulo(d.tema))}">Fazer o aviso sobre esse golpe</button></div>` : botoesTema(audQ(d)));
    if (d.tipo === "nao_sei") return "<p>Isso eu <b>não sei desenhar</b>. Não sou uma inteligência artificial que cria qualquer figura: eu monto cartazes sobre <b>golpes e segurança</b>, com os personagens do ISCA.</p><p>Quer um destes?</p>" + botoesTema(audQ(d));
    if (d.tipo === "perguntar") return "<p>Claro! <b>Sobre qual golpe</b> você quer a imagem? Escolha um ou escreva, por exemplo: “pedágio falso para minha avó”.</p>" + botoesTema(audQ(d));
    return null;
  }
  // Frase de botão que volta sempre ao mesmo assunto
  const rotulo = id => ({ comprovante_falso: "comprovante falso", boleto_falso: "boleto falso", falsa_central: "falsa central do banco", link_seguro: "link suspeito", mfa: "código de segurança" }[id] || TEMA.get(id).titulo.toLowerCase().replace(/[“”?]/g, ""));
  const FEITOS = [];
  const podeCompartilhar = f => { try { return !!(f.blob && navigator.canShare && navigator.canShare({ files: [arquivo(f)] })); } catch (_) { return false; } };
  const arquivo = f => new File([f.blob], f.nome, { type: "image/png" });
  function html(i) {
    const f = FEITOS[i], b = (acao, ic, t) => `<button class="btn sm" type="button" data-cz="${acao}" data-cz-i="${i}"><i data-lucide="${ic}" class="i"></i>${t}</button>`;
    return `<div class="lumi-cartaz"><figure class="lumi-img${f.d.formato === "status" ? " em-pe" : ""}"><img src="${f.url}" width="${f.W}" height="${f.H}" alt="${escH(f.alt)}" data-img="cz${i}" title="Clique para ampliar" /></figure><div class="lumi-img-acoes"><a class="btn sm primary" href="${f.url}" download="${f.nome}" data-cz-dl="${i}"><i data-lucide="download" class="i"></i>Baixar</a>${b("copiar", "copy", "Copiar imagem")}${podeCompartilhar(f) ? b("compartilhar", "share-2", "Compartilhar") : ""}${b("modelo", "refresh-cw", "Outro modelo")}</div></div>`;
  }
  // Depois de "sobre qual golpe?", a resposta pode vir solta: "pedágio falso para minha avó", "o do pix"
  let espera = null;
  function escolha(q) {
    if (!espera || /\?/.test(String(q))) return null;
    const t = norma(q); if (t.split(" ").length > 9 || NAO_PEDE.test(t) || /\b(?:cai|paguei|perdi|passei|clonaram|roubaram|fiz|como|por ?que|o que (?:eu )?(?:faco|fazer))\b/.test(t)) return null;
    const a = paraQuem(t, q), tema = temaDe(a.resto); if (!tema) return null;
    return { tipo: "cartaz", tema, publico: a.quem || espera.publico, genero: a.quem ? a.genero : espera.genero, formato: formatoDe(t) || espera.formato, cor: corDe(t) || espera.cor, nome: nomeDe(q) || espera.nome, falta: [] };
  }
  const MUDOU_TXT = { letra: "Pronto, mudei o tamanho da letra.", teto: "Essa já é a <b>maior letra</b> que cabe. Se quiser mais espaço, peça “em pé, para o status”.", cor: "Pronto, mudei a cor.", formato: "Pronto, mudei o formato.", modelo: "Aqui vai outro modelo.", nome: "Pronto, mudei o nome. Ele só aparece porque você pediu." };
  /* Devolve o HTML da resposta. topicoAtual: assunto da conversa, para "faz uma imagem disso" */
  async function responder(q, topicoAtual) {
    let d = pedido(q) || escolha(q), aj = null;
    espera = null;
    if (!d || (!d.tema && d.tipo !== "recusa" && !(d.falta || []).length)) aj = ajuste(q);
    if (d && !d.tema && d.tipo === "perguntar" && !aj && d.isso && topicoAtual) { const x = TEMA.get(temaDoCartao(topicoAtual)); if (x) d = Object.assign(d, { tipo: "cartaz", tema: x.id }); }
    if (!aj && d && d.tipo !== "cartaz") { if (d.tipo !== "recusa") espera = d; return respTexto(q, d); }
    if (!aj && !d) return null;
    const cfg = configurar(aj || { tema: d.tema, publico: d.publico, genero: d.genero, formato: d.formato, cor: d.cor, nome: d.nome });
    const f = await cartaz(cfg); ultimo = f.d; depois = 0; FEITOS.push(f);
    const m = aj && aj.mudou, p = f.d.publico === "vo" ? VO[f.d.genero][1] : PARA[f.d.publico].txt;
    const intro = m && MUDOU_TXT[m] ? MUDOU_TXT[m] : `Pronto! Fiz a imagem <b>${escH(TEMA.get(f.d.tema).titulo.replace(/[“”]/g, ""))}</b>${p ? " " + p + "." : /[?!]$/.test(TEMA.get(f.d.tema).titulo) ? "" : "."}`;
    return `<p>${intro}</p>${html(FEITOS.length - 1)}<p class="faint">Montei no seu aparelho; nada foi enviado. Pode pedir: “faz maior a letra”, “outra cor” ou “agora para o trabalho”.</p>`;
  }
  // Cartão da Lumi → assunto do cartaz
  const DO_CARTAO = { codigo_whatsapp: "whatsapp_clonado", vishing: "falsa_central", callback: "falso_suporte", liguei_instalei: "mao_fantasma", pix_med: "pix_golpe", paguei_golpe: "pix_golpe", pix_enviado_errado: "pix_errado", boleto_pago: "boleto_falso", ipva_multa_desconto: "ipva_multa", gov_br: "receita_cpf", inss_consignado: "inss_devolucao", inss_casa: "inss_devolucao", compra_desconhecida: "falsa_central", dinheiro_facil: "investimento", fornecedor_conta: "troca_conta", passkey: "senha_forte", boas_praticas: "senha_forte", dei_senha: "senha_forte", sim_swap: "celular_roubado", cliquei: "link_seguro", conferir_site: "link_seguro", subdominio: "link_seguro", typosquatting: "link_seguro", encurtador: "link_seguro", cadeado: "link_seguro", dominio_novo: "link_seguro", abri_anexo: "anexos", malware: "anexos", ransomware: "anexos", golpes_ia: "deepfake", spear: "phishing", sinais: "phishing", clone: "thread_hijack", dei_cartao: "falsa_central", telefone_banco: "falsa_central", emprestei_conta: "conta_laranja", aitm: "mfa", dados_pessoais: "vazamento", empresa: "phishing", simulacao_phishing: "simulacao", gatilhos: "geral", proteger_familia: "geral", ia_resumo: "email_retido", conta_invadida: "redes_sociais" };
  const temaDoCartao = id => TEMA.has(id) ? id : DO_CARTAO[id] || (TEMAS.find(t => t.tipos.includes(id)) || {}).id || "";

  function limparCartazes() { espera = null; FEITOS.splice(0).forEach(f => { if (/^blob:/.test(f.url)) URL.revokeObjectURL(f.url); }); ultimo = null; }
  const avisa = t => { if (K.toast) K.toast(t); };
  function ligarCartaz() {
    const corpo = document.getElementById("chat-body"); if (!corpo) return;
    corpo.addEventListener("click", async e => {
      const b = e.target.closest("[data-cz]"); if (!b) return;
      const i = +b.dataset.czI, f = FEITOS[i]; if (!f) return;
      if (b.dataset.cz === "modelo") {
        b.disabled = true;
        try {
          const n = await cartaz(Object.assign({}, f.d, { modelo: f.d.modelo + 1 })), cx = b.closest(".lumi-cartaz");
          if (/^blob:/.test(f.url)) URL.revokeObjectURL(f.url);
          FEITOS[i] = n; ultimo = n.d; depois = 0; const im = cx.querySelector("img"), dl = cx.querySelector("[data-cz-dl]"); im.src = n.url; im.alt = n.alt; dl.href = n.url;
        } catch (err) { console.error(err); avisa("Não consegui desenhar agora"); }
        b.disabled = false; return;
      }
      if (b.dataset.cz === "copiar") {
        try { await navigator.clipboard.write([new ClipboardItem({ "image/png": f.blob })]); avisa("Imagem copiada: cole na conversa"); }
        catch (_) { avisa("Não consegui copiar. Use o botão Baixar"); }
        return;
      }
      try { await navigator.share({ files: [arquivo(f)] }); } catch (err) { if (!err || err.name !== "AbortError") avisa("Não consegui compartilhar. Use o botão Baixar"); }
    });
    const limpa = document.getElementById("chat-clear"); if (limpa) limpa.addEventListener("click", limparCartazes);
  }
  if (typeof document !== "undefined" && document.addEventListener) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ligarCartaz); else ligarCartaz(); }

  // Qual desenho a pessoa quer: "mapa", "aviso" (da mensagem analisada), "cartaz" (sobre um assunto, ou falta escolher) ou null
  const RE_DA_TELA = /\b(?:dess[ea]|dest[ea]|ess[ea]|est[ea]) (?:link|mensagem|golpe|sms|e ?-?mail|site|aqui)\b|\b(?:disso|isso)\b/;
  const NAO_AVISO = /\b(?:recebi|chegou|mandaram|mandou|enviaram|postou|pediu|pediram|apareceu|posso|devo|sera|o que e|por ?que)\b|^como\b/;
  function intencao(q) {
    const t = sa(q).trim(), d = pedido(q); depois++;
    if (d && d.tipo === "recusa") return "cartaz";
    const mapa = RE_MAPA.test(t), aviso = RE_AVISO.test(t) && !(NAO_AVISO.test(t) && !d);
    if (mapa && (!d || !d.tema || /\bmapa\b|diagrama|fluxo|esquema|linha do tempo/.test(t))) return "mapa";
    if (d && d.tema && d.tipo === "cartaz" && !(aviso && fonte && RE_DA_TELA.test(t)) && !(aviso && RE_DA_TELA.test(t) && /^(?:link_seguro|phishing|geral|smishing)$/.test(d.tema))) return "cartaz";
    if (ultimo && ajuste(q)) return "cartaz";
    if (d && d.tipo === "nao_sei" && !(aviso && RE_DA_TELA.test(t))) return "cartaz";
    if (aviso) return "aviso";
    if (d || escolha(q)) return "cartaz";
    espera = null; return null;
  }
  K.lumiImg = { dadosMapa, dadosAviso, textoAviso, mapaAtaque, avisoGrupo, opcoesAviso, PUBLICOS, tomFonte, recadoPadrao, ehPadrao, desarma, desarmaTexto, usar, fonteAtual: () => fonte, intencao,
    pedido, pedidoPuro, escolha, ajuste, responder, respTexto, cartaz, configurar, textosCartaz, pintarCartaz, modeloDe, temaDoCartao, limparCartazes, TEMAS, PARA, PALETA, MODELOS, LETRA, ultimo: () => ultimo };
})();
