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
  // Desarma qualquer endereço solto no texto (site.com → site[.]com), para nada na imagem virar link
  const desarmaTexto = t => String(t || "").replace(/https?:\/\/\S+/gi, m => desarma(m)).replace(/\b([a-z0-9-]+)((?:\.[a-z0-9-]+)*\.(?:com|net|org|br|xyz|top|online|site|app|info|io|me|shop|store|live|link|click|co|cc|ru|cn|tk|ml|ga|cf|gq|pw|vip|club|icu|buzz|sbs|cfd))\b/gi, (m, a, r) => a + r.replace(/\./g, "[.]"));
  const corta = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
  const COR = { low: "#22c55e", med: "#f5c542", high: "#fb7a3c", extreme: "#ff3d6e" };

  // ---------- O que cada imagem diz (sem desenho) ----------
  const PEDIDOS = [
    [["credentials", "mfa", "credential_harvest", "login_terceiro", "hosted_login"], "Sua senha, código ou token"],
    [["personal_data"], "Seus dados pessoais (CPF, documento, endereço)"],
    [["card", "card_data"], "Os dados do seu cartão"],
    [["pay_first", "job_fee", "loan_fee", "money_gift", "sinal_pix", "conta_pix", "bank_change", "pix_key", "financial", "advance_fee", "boleto"], "Dinheiro: Pix, boleto ou depósito"],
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
    const disfarce = imp ? `${imp.name} (o oficial é ${imp.site})` : s.display ? `“${s.display}”` : (r.campaigns && r.campaigns[0] && r.campaigns[0].similarity > 0.3 ? r.campaigns[0].campaign : "Alguém que você conhece ou uma empresa");
    const tipo = (r.attackTypes || [])[0];
    const canal = s.email ? `E-mail de ${desarma(s.email)}` : (tipo && tipo.channel && tipo.channel !== "E-mail" ? tipo.channel : "Mensagem (SMS, WhatsApp ou e-mail)");
    const iscas = (r.gatilhos || []).filter(g => g.ativo).slice(0, 3).map(g => g.nome + (g.frases && g.frases[0] ? `: “${desarmaTexto(corta(g.frases[0], 42))}”` : ""));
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
      titulo: corta(r.headline || "Análise da mensagem", 120),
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
    const trecho = corta(desarmaTexto(String(r.body || r.content || "").replace(/www\.\S+/gi, m => m.replace(/\./g, "[.]"))), 150);
    return {
      pct: r.percent, nivel: r.level.label, cor: COR[r.level.id] || r.level.color, golpe: r.percent >= 50,
      titulo: r.percent >= 50 ? (camp ? "Golpe circulando: " + corta(camp, 46) : imp ? `Golpe usando o nome ${imp.name}` : "Golpe circulando") : r.percent >= 25 ? "Mensagem suspeita circulando" : "Esta mensagem parece normal",
      alvo: "“" + trecho + "”",
      sinais: (r.signals || []).slice().sort((a, b) => b.pts - a.pts).slice(0, 3).map(s => desarmaTexto(corta(s.label, 110))),
      fazer: r.percent >= 25 ? ["Não clique, não responda e não faça Pix.", imp ? `Confira no app oficial (${imp.site}).` : "Confirme por outro caminho (ligue para a pessoa ou use o app oficial)."] : ["Na dúvida, confirme pelo app oficial."]
    };
  }
  function textoAviso(fonte) {
    const d = dadosAviso(fonte); if (!d) return "";
    return `⚠️ *${d.titulo}* (${d.pct}% · ${d.nivel})\n\n${d.alvo}\n\n` + (d.sinais.length ? "*Sinais:*\n" + d.sinais.map(x => "• " + x).join("\n") + "\n\n" : "") + "*O que fazer:*\n" + d.fazer.map(x => "• " + x).join("\n") + "\n\n_Conferido com o ISCA, detector de golpes que roda no próprio computador._";
  }

  // ---------- Desenho ----------
  function caixa(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function linhas(c, txt, larg) {
    const out = []; let l = "";
    String(txt).split(/\s+/).forEach(p => { const t = l ? l + " " + p : p; if (c.measureText(t).width > larg && l) { out.push(l); l = p; } else l = t; });
    if (l) out.push(l); return out;
  }
  function fundo(c, W, H) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0b3a6e"); g.addColorStop(1, "#04142b");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "rgba(120, 200, 255, .07)"; [[90, 140, 60], [W - 120, 260, 90], [160, H - 220, 110], [W - 80, H - 120, 50]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); });
  }
  function rodape(c, W, H, txt) {
    c.fillStyle = "rgba(200, 230, 255, .75)"; c.font = `500 24px ${FONTE}`; c.textAlign = "center";
    c.fillText(txt, W / 2, H - 34); c.textAlign = "left";
  }
  function selo(c, x, y, d, esq) {
    c.font = `800 30px ${FONTE}`; const t = `${d.pct}% · ${d.nivel}`, w = c.measureText(t).width + 44, x0 = esq ? x : x - w;
    caixa(c, x0, y, w, 52, 26); c.fillStyle = d.cor; c.globalAlpha = .18; c.fill(); c.globalAlpha = 1; c.strokeStyle = d.cor; c.lineWidth = 2; c.stroke();
    c.fillStyle = d.cor; c.fillText(t, x0 + 22, y + 37);
  }
  function tela(W, H) { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; return [cv, cv.getContext("2d")]; }

  function mapaAtaque(r) {
    const d = dadosMapa(r); if (!d) return null;
    const W = 1080, M = 60, LW = W - 2 * M - 120;
    // mede a altura de cada passo antes de desenhar
    const [, med] = tela(10, 10); med.font = `400 27px ${FONTE}`;
    const blocos = d.passos.map(p => { const ls = p.d.flatMap(t => linhas(med, t, LW)).slice(0, 4); return { ...p, ls, h: 74 + ls.length * 36 }; });
    med.font = `700 34px ${FONTE}`; const tl = linhas(med, d.titulo, W - 2 * M).slice(0, 3);
    const H = 250 + tl.length * 44 + blocos.reduce((s, b) => s + b.h + 46, 0) + 70;
    const [cv, c] = tela(W, H); fundo(c, W, H);
    c.fillStyle = "#8debff"; c.font = `800 28px ${FONTE}`; c.fillText("MAPA DO ATAQUE", M, 92);
    c.fillStyle = "#fff"; c.font = `900 50px ${FONTE}`; c.fillText("Do golpista até você", M, 152);
    selo(c, W - M, 56, d);
    c.fillStyle = "#d7ecff"; c.font = `700 34px ${FONTE}`; tl.forEach((l, i) => c.fillText(l, M, 220 + i * 44));
    let y = 250 + tl.length * 44;
    blocos.forEach((b, i) => {
      const ultimo = i === blocos.length - 1;
      caixa(c, M, y, W - 2 * M, b.h, 22);
      c.fillStyle = ultimo ? "rgba(34, 197, 94, .14)" : "rgba(255, 255, 255, .07)"; c.fill();
      c.strokeStyle = ultimo ? "rgba(34, 197, 94, .7)" : i === 3 || i === 4 ? d.cor : "rgba(140, 200, 255, .35)"; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = "#fff"; c.font = `44px ${FONTE}`; c.fillText(b.ic, M + 28, y + 62);
      c.fillStyle = "#8debff"; c.font = `800 24px ${FONTE}`; c.fillText(`${i + 1}. ${b.t.toUpperCase()}`, M + 106, y + 46);
      c.fillStyle = "#fff"; c.font = `400 27px ${FONTE}`; b.ls.forEach((l, k) => c.fillText(l, M + 106, y + 86 + k * 36));
      y += b.h;
      if (!ultimo) { // seta para o próximo passo
        c.strokeStyle = "rgba(140, 220, 255, .8)"; c.lineWidth = 4; c.beginPath(); c.moveTo(W / 2, y + 6); c.lineTo(W / 2, y + 38); c.stroke();
        c.fillStyle = "rgba(140, 220, 255, .9)"; c.beginPath(); c.moveTo(W / 2 - 12, y + 28); c.lineTo(W / 2 + 12, y + 28); c.lineTo(W / 2, y + 44); c.closePath(); c.fill();
      }
      y += 46;
    });
    rodape(c, W, H, "Feito pela Lumi, do ISCA, no seu computador · nada foi enviado");
    return cv.toDataURL("image/png");
  }

  function avisoGrupo(fonte) {
    const d = dadosAviso(fonte); if (!d) return null;
    const W = 1080, H = 1080, M = 64, L = W - 2 * M;
    const [cv, c] = tela(W, H); fundo(c, W, H);
    // faixa de alerta
    const cor = d.golpe ? "#ff3d6e" : d.pct >= 25 ? "#f5c542" : "#22c55e";
    c.fillStyle = cor; caixa(c, 0, 0, W, 150, 0); c.fill();
    c.fillStyle = d.golpe || d.pct < 25 ? "#fff" : "#1d1300"; c.font = `900 58px ${FONTE}`; c.textAlign = "center";
    c.fillText(d.golpe ? "⚠️ ALERTA DE GOLPE" : d.pct >= 25 ? "⚠️ ATENÇÃO" : "✅ PARECE SEGURO", W / 2, 98); c.textAlign = "left";
    // desenha o corpo duas vezes: a primeira só mede, a segunda centraliza na altura que sobra
    const corpo = (c, y) => {
      c.textAlign = "left";
      c.fillStyle = "#fff"; c.font = `900 50px ${FONTE}`; linhas(c, d.titulo, L).slice(0, 2).forEach(l => { c.fillText(l, M, y + 44); y += 60; });
      selo(c, M, y + 16, d, true); y += 100;
      c.font = `400 31px ${FONTE}`; const al = linhas(c, d.alvo, L - 60).slice(0, 4);
      const ah = 44 + al.length * 40; caixa(c, M, y, L, ah, 18); c.fillStyle = "rgba(255, 255, 255, .08)"; c.fill(); c.strokeStyle = "rgba(255, 255, 255, .25)"; c.lineWidth = 2; c.stroke();
      c.fillStyle = "#e6f4ff"; al.forEach((l, k) => c.fillText(l, M + 30, y + 52 + k * 40)); y += ah + 56;
      const lista = (tit, itens, ic) => {
        if (!itens.length) return;
        c.fillStyle = "#8debff"; c.font = `800 27px ${FONTE}`; c.fillText(tit, M, y); y += 50;
        itens.forEach(t => { c.font = `400 32px ${FONTE}`; linhas(c, t, L - 56).slice(0, 2).forEach((l, k) => { c.fillStyle = "#fff"; if (!k) c.fillText(ic, M, y); c.fillText(l, M + 52, y); y += 42; }); y += 8; });
        y += 22;
      };
      lista("COMO RECONHECER", d.sinais, "🚩");
      lista("O QUE FAZER", d.fazer, "✅");
      return y;
    };
    const [, med] = tela(W, H), topo = 190, fim = H - 90;
    const alt = corpo(med, 0);
    corpo(c, topo + Math.max(0, (fim - topo - alt) / 2));
    rodape(c, W, H, "Conferido com o ISCA, que roda no próprio computador · não clique em links de mensagens");
    return cv.toDataURL("image/png");
  }

  // A última coisa analisada (mensagem ou link) vira a fonte do aviso para o grupo
  let fonte = null;
  const usar = f => { fonte = f; };
  const sa = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const RE_MAPA = /mapa (do |de )?(ataque|golpe)|mapa mental|(desenh|diagrama|fluxo|esquema|linha do tempo).{0,25}(ataque|golpe)|como (o )?(golpista|golpe|ataque|criminoso).{0,20}(chegou|atac|funcion|fez)|caminho do (golpe|ataque)/;
  const RE_AVISO = /(imagem|figura|card|cartaz|cartao|arte|alerta|aviso|print).{0,40}(grupo|familia|whats|zap|compartilh|mandar|enviar|postar)|(mandar|enviar|avisar|alertar).{0,25}(grupo|familia|parentes|amigos)|aviso (pro|para o) grupo/;
  function intencao(q) { const t = sa(q); return RE_MAPA.test(t) ? "mapa" : RE_AVISO.test(t) ? "aviso" : null; }
  K.lumiImg = { dadosMapa, dadosAviso, textoAviso, mapaAtaque, avisoGrupo, desarma, usar, fonteAtual: () => fonte, intencao };
})();
