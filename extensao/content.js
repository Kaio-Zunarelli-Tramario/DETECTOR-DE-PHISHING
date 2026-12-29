/* =====================================================================
   ISCA — extensão para Gmail e Outlook na web
   Lê o e-mail ABERTO na tela e roda o mesmo motor do site, aqui mesmo.
   Este arquivo não usa a internet. A lista completa do que sai do computador,
   para onde e quando, está no começo do background.js e no LEIA-ME.md.
   ===================================================================== */
(function () {
  if (window.__iscaLoaded === true) return; // "=== true": um elemento da página com esse id não desliga a extensão
  window.__iscaLoaded = true;
  const K = window.ISCA, E = K.engine;
  const host = location.hostname;
  const isGmail = host === "mail.google.com" || (host === "localhost" && /gmail/.test(location.search));

  /* ------------------------- Leitura do e-mail ------------------------- */
  // Endereço completo do link. Só troca pelo destino quando o motor reconhece o redirecionador pelo domínio REAL (lista fechada:
  // Safe Links, Proofpoint, Google…): "google.golpe.example/url?q=itau" é site do golpista e fica como está.
  // Países em que a busca do Google existe. "google.zip" ou "google.top" qualquer um registra: o final precisa estar aqui
  const GOOGLE = new Set(("com ad ae com.af com.ag al am co.ao com.ar as at com.au az ba com.bd be bf bg com.bh bi bj com.bn com.bo com.br bs bt co.bw by com.bz ca cat cd cg ch ci co.ck cl cm cn com.co co.cr com.cu cv com.cy cz de dj dk dm com.do dz com.ec ee com.eg es com.et fi com.fj fm fr ge gg com.gh com.gi gl gm gr com.gt gy com.hk hn hr ht hu co.id ie co.il im co.in iq is it je com.jm jo co.jp co.ke com.kh ki kg co.kr com.kw kz la com.lb li lk co.ls lt lu lv com.ly co.ma md me mg mk com.mm mn com.mt mu mv mw com.mx com.my co.mz com.na com.ng com.ni ne nl no com.np nr nu co.nz com.om com.pa com.pe com.pg com.ph com.pk pl pn com.pr ps pt com.py com.qa ro rs ru rw com.sa com.sb sc se com.sg sh si sk com.sl sm sn so sr st com.sv td tg co.th com.tj tl tm tn to com.tr tt com.tw co.tz com.ua co.ug co.uk com.uy co.uz com.vc co.ve co.vi com.vn vu ws co.za co.zm co.zw").split(" "));
  const nomeGoogle = h => (/^(?:www\.|translate\.)?google\.(.+?)\.?$/.exec(h) || [])[1];
  // Google falso no link, ou dentro de outro embrulho: devolve o endereço dele, escrito de um jeito que o motor não troca pelo "destino"
  function googleFalso(href) {
    let s = String(href).slice(0, 8192);
    for (let i = 0; i < 4; i++) {
      for (const p of s.split(/(?=https?:\/\/)/i).slice(0, 50)) { // cada endereço escrito dentro do link
        if (!/^https?:\/\/(?:www\.|translate\.)?google\./i.test(p)) continue;
        let u; try { u = new URL(p); } catch { continue; }
        const fim = nomeGoogle(u.hostname);
        if (fim && !GOOGLE.has(fim)) return u.origin + "/" + u.pathname + (u.hostname.startsWith("translate.") ? "" : u.search);
      }
      let d; try { d = decodeURIComponent(s); } catch { break; }
      if (d === s) break;
      s = d;
    }
    return "";
  }
  // Lê o endereço como o navegador, já consertado: "https:/golpe.example" e "golpe.example" são o site golpe.example, não uma página do Gmail
  function ler(href) {
    const t = String(href || "").trim();
    try { return new URL(t); } catch { /* sem "https:" na frente, ou não é endereço */ }
    return new URL(/^[a-z0-9\u00a1-\uffff-]+(?:\.[a-z0-9\u00a1-\uffff-]+)+(?:[:/?#]|$)/i.test(t) ? "https://" + t : t, location.href);
  }
  // Clique de anúncio do Google. O destino vem em "adurl"; quando não vem, o endereço não diz para onde leva
  const cliqueAnuncio = u => /(?:^|\.)(?:googleadservices\.com|doubleclick\.net)$/.test(u.hostname) || (GOOGLE.has(nomeGoogle(u.hostname)) && /^\/(?:aclk|pagead\/)/.test(u.pathname));
  function destinoAnuncio(u) {
    if (!cliqueAnuncio(u)) return "";
    for (const v of u.searchParams.getAll("adurl").reverse()) try { const d = ler(v); if (v.trim() && /^https?:$/.test(d.protocol) && d.hostname !== location.hostname) return d.href; } catch { /* tenta o outro */ }
    return "";
  }
  function semSaberDestino(href) { try { const u = ler(href); return cliqueAnuncio(u) && !destinoAnuncio(u); } catch { return false; } }
  function realHref(href) {
    let u; try { u = ler(href); } catch { return String(href || "").trim(); }
    try {
      const an = destinoAnuncio(u);
      if (an) return an;
      const un = E.unwrapUrl(u.href);
      // Embrulhado demais (mais de 3 camadas) ou destino opaco: fica o original, para o motor avisar que não dá para conferir
      if (un && un.via && !un.profundo && !un.opaco && /^https?:/i.test(un.url)) return un.url;
    } catch { /* fica o original */ }
    return u.href;
  }
  // É este que a extensão usa: Google falso nunca é trocado pelo "destino" que ele declara
  function destino(href) {
    let u; try { u = ler(href); } catch { return realHref(href); }
    return googleFalso(u.href) || realHref(href);
  }
  // Outros endereços do mesmo link que também precisam ser olhados: o original, quando foi trocado pelo destino, e o destino que
  // um redirecionador do Google traz sem "https://" (google.com/url?q=golpe.example/login)
  function outrosDestinos(href) {
    const l = [];
    try {
      const u = ler(href), final = destino(href);
      if (final !== u.href && !/\.(?:outlook|proofpoint|cudasvc|sophos|cisco)\.com$|^urldefense\.com$/.test(u.hostname)) l.push(u.href);
      if (GOOGLE.has(nomeGoogle(u.hostname)) && u.pathname === "/url") for (const k of ["q", "url"]) for (const v of u.searchParams.getAll(k)) {
        const d = v.trim().replace(/^[\\/]+/, "");
        if (/^[a-z0-9\u00a1-\uffff-]+(?:\.[a-z0-9\u00a1-\uffff-]+)+(?:[:/?#]|$)/i.test(d)) l.push(new URL("https://" + d).href);
        else if (/^https?:/i.test(d) && new URL(d).href !== final) l.push(new URL(d).href); // segundo destino no mesmo link
      }
    } catch { /* endereço inválido: só o principal */ }
    return [...new Set(l)].slice(0, 3);
  }
  // Link que não leva a lugar nenhum: vazio, só "#", ou "http://?lid=abc" (sem site: o navegador não abre). O que o navegador
  // conserta para um site de verdade ("http:///golpe.example", "//golpe.example", "http:\\golpe.example") não entra aqui.
  function semDestino(cru) {
    const t = String(cru || "").replace(/[\t\n\r]/g, "").replace(/^[\0-\x20]+|[\0-\x20]+$/g, "");
    if (!t || t[0] === "#") return true;
    if (!/^https?:[\\/\s]*(?:[?#]|$)/i.test(t)) return false;
    try { new URL(t); return false; } catch { return true; }
  }
  // Nota de um link: a pior entre o destino e os outros endereços dele
  function notaLink(href, ctx) {
    const rs = [destino(href), ...outrosDestinos(href)].map(h => K.links.analyzeLink(h, ctx));
    const bons = rs.filter(r => r && !r.error);
    return bons.length ? bons.reduce((a, b) => b.score > a.score ? b : a) : rs[0];
  }

  const visible = el => !!el && el.offsetParent !== null && el.getClientRects().length > 0;
  const lastVisible = sel => [...document.querySelectorAll(sel)].filter(visible).pop() || null;
  const SEL_CORPO = isGmail ? "div.a3s" : '[id^="UniqueMessageBody"], div[aria-label="Corpo da mensagem"], div[aria-label="Message body"], div[aria-label="Cuerpo del mensaje"]';
  const ANEXO = '.hq, .aQH, .aZo, .aQA, .aQw, [download_url], [role="listbox"], [role="option"], [aria-label*="anexo" i], [aria-label*="attachment" i]';
  const MAX_MENSAGENS = 5, MAX_LINKS = 300, MAX_SITES = 120, MAX_MEDIDOS = 2000;

  // Mensagens abertas na tela, na ordem em que aparecem. Um "corpo" dentro de outro é texto do remetente: não conta.
  const corposAbertos = () => [...document.querySelectorAll(SEL_CORPO)].filter(b => visible(b) && !(b.parentElement && b.parentElement.closest(SEL_CORPO)));
  // desistiu: esperou o corpo carregar e ele não veio (ver rodar). anuncioNaTela: { anunciante, site } quando a tela é um anúncio
  let desistiu = false, corposLidos = [], anuncioNaTela = null;
  function mensagensAbertas() {
    const l = lerTela(), a = l.find(m => m.anuncio);
    corposLidos = l.map(m => m.bodyEl).filter(Boolean);
    anuncioNaTela = a ? { anunciante: a.anunciante, site: a.site } : null;
    return l;
  }
  function lerTela() {
    const inteira = lerInteira();
    if (inteira) return [inteira];
    const lidas = lerMensagens();
    if (!isGmail || lidas.some(m => m.temEndereco)) return lidas; // e-mail de verdade na tela: nunca é tratado como anúncio
    const anuncio = lerAnuncio();
    if (anuncio) return !anuncio.abrindo || desistiu ? [anuncio] : [];
    return lidas.length ? lidas : soCabecalho();
  }
  function lerMensagens() {
    const todos = corposAbertos();
    if (!todos.length) return [];
    let corpos = todos;
    // Conversa longa: no Gmail a mais nova é a última; no Outlook pode ser a primeira ou a última
    if (todos.length > MAX_MENSAGENS) corpos = isGmail ? todos.slice(-MAX_MENSAGENS) : [todos[0], ...todos.slice(1 - MAX_MENSAGENS)];
    const lidas = corpos.map(isGmail ? readGmail : readOutlook).filter(Boolean);
    if (lidas.length < todos.length) lidas.forEach(m => m.incompleto.push("conversa"));
    return lidas;
  }

  // O remetente e o selo azul só saem do CABEÇALHO, que o Gmail desenha: nunca do corpo, do assunto ou do nome de um anexo
  function cabecalhoGmail(body) {
    const msg = body.closest(".adn, .gs") || document;
    return { msg, from: [...msg.querySelectorAll("span.gD[email]")].filter(e => !body.contains(e) && !e.closest(ANEXO) && (msg !== document || visible(e))).pop() || null };
  }
  const temEndereco = from => !!from && /[^\s@]@[^\s@]/.test(from.getAttribute("email") || "");
  function readGmail(body) {
    const subject = lastVisible("h2.hP"), { msg, from } = cabecalhoGmail(body);
    // Sem o título na tela, só vale com o cabeçalho completo na mesma mensagem (e nunca num rascunho)
    if (!subject && (msg === document || !temEndereco(from) || body.closest('[contenteditable="true"], [role="textbox"]'))) return null;
    const comId = body.closest("[data-message-id]") || body.closest("[data-legacy-message-id]");
    return {
      id: comId ? comId.getAttribute("data-message-id") || comId.getAttribute("data-legacy-message-id") : "",
      sender: from ? `${from.getAttribute("name") || from.textContent.trim()} <${from.getAttribute("email")}>` : "",
      nome: from ? (from.getAttribute("name") || from.textContent || "").trim() : "",
      subject: subject ? subject.textContent.trim() : "", bodyEl: body, verified: gmailVerificado(msg, body, from), temEndereco: temEndereco(from),
      incompleto: gmailCortou(msg, body) ? ["corpo"] : []
    };
  }

  // Mensagem aberta cujo corpo não apareceu na página (ou está num quadro de outro site): analisa o cabeçalho e avisa que faltou o texto
  function soCabecalho() {
    const assunto = lastVisible("h2.hP");
    if (!assunto || corposAbertos().length) return [];
    const msg = [...document.querySelectorAll(".adn")].filter(visible).pop();
    const from = msg && [...msg.querySelectorAll("span.gD[email]")].filter(e => !e.closest(ANEXO)).pop();
    if (!temEndereco(from) || (!desistiu && !quadros(msg).length)) return [];
    const nome = (from.getAttribute("name") || from.textContent || "").trim();
    return [{ id: msg.getAttribute("data-message-id") || "", sender: `${nome} <${from.getAttribute("email")}>`, nome, subject: assunto.textContent.trim(), bodyEl: null, verified: false, temEndereco: true, incompleto: ["corpo"] }];
  }

  // "Ver toda a mensagem" abre uma página simples do Gmail (view=lg), sem as partes da tela comum: uma tabela por mensagem,
  // com quem enviou na primeira linha e o texto na última. Tabela dentro de outra é texto do remetente: não conta.
  function lerInteira() {
    if (!isGmail || !/[?&]view=(?:lg|pt)(?:&|$)/.test(location.search || "")) return null;
    const tab = [...document.querySelectorAll("table.message")].filter(t => visible(t) && !t.parentElement.closest("table.message")).pop();
    if (!tab) return null;
    const linhas = [...tab.querySelectorAll("tr")].filter(l => l.closest("table") === tab);
    if (linhas.length < 2) return null;
    const m = /^(.*)<\s*([^<>\s]+@[^<>\s]+)\s*>$/.exec(plano((linhas[0].querySelector("td") || linhas[0]).textContent).slice(0, 700));
    const titulo = [...document.querySelectorAll("b")].find(b => b.closest(".maincontent") && !tab.contains(b));
    return { id: "inteira", sender: m ? `${m[1].trim()} <${m[2]}>` : "", nome: m ? m[1].trim() : "", subject: titulo ? plano(titulo.textContent) : "", bodyEl: linhas[linhas.length - 1], verified: false, temEndereco: !!m, incompleto: [] };
  }

  /* ---- Quadros (iframe): o conteúdo de outro site não pode ser lido daqui ---- */
  const quadros = raiz => (nomeTag(raiz) === "iframe" ? [raiz] : [...raiz.querySelectorAll("iframe")]).filter(f => { if (!visible(f)) return false; const r = f.getBoundingClientRect(); return r.width >= 100 && r.height >= 50; });
  function dentroDoQuadro(f) {
    try { const b = f.contentDocument && f.contentDocument.body; return b && ((b.innerText || "").trim() || b.querySelector("a[href], img")) ? b : null; } catch { return null; }
  }

  /* ---- Anúncio aberto (abas Promoções e Social do Gmail): não é e-mail, não tem assunto nem endereço de e-mail ----
     Pistas, todas da moldura do Gmail e nunca do conteúdo: o botão "Salvar na caixa de entrada" fora da lista e, logo depois dele,
     o nome do anunciante e o site. Na lista, num rascunho, numa janela ou nas configurações, não vale. */
  const SALVAR = /^(?:salvar (?:na|em|na sua|em sua) caixa de entrada|save to (?:your |the )?inbox|guardar en (?:la |tu )?(?:recibidos|bandeja de entrada))$/i;
  const VIZINHO = /^(?:excluir|delete|eliminar|(?:voltar|back|volver|atr[aá]s)(?:\s.{0,40})?)$/i;
  const BOTAO = 'button, [role="button"], [role="menu"], [role="menuitem"], [role="toolbar"], [role="tooltip"]';
  const MOLDURA = '.zA, [role="row"], [role="grid"], [role="dialog"], [role="menu"], [role="navigation"], [role="complementary"], [role="contentinfo"], [role="banner"], [role="tooltip"], [role="textbox"], [contenteditable="true"]';
  const SITE = /^(?:https?:\/\/)?(?:[\p{L}\p{N}-]+\.)+[\p{L}][\p{L}\p{N}-]+(?::\d+)?(?:[/?#]\S*)?$/u;
  const ETIQUETA = /^(?:an[uú]ncios?|patrocinad[oa]s?|ads?|sponsored|publicidad|[^\p{L}\p{N}]*|\d[\d.,\s–-]*(?:de|of)\s[\d.,\s]+)$/iu;
  const COM_ROTULO = 'button, a, [role="button"], [role="link"], [aria-label], [data-tooltip], [title]';
  const rotulos = e => [e.getAttribute("aria-label"), e.getAttribute("data-tooltip"), e.getAttribute("title"), e.matches('button, a, [role="button"], [role="link"]') ? e.textContent : ""].map(t => plano(String(t || "").slice(0, 200)));
  const botaoSalvar = () => [...document.querySelectorAll(COM_ROTULO)].filter(e => rotulos(e).some(t => SALVAR.test(t)) && visible(e) && !e.closest(MOLDURA) && !e.closest(SEL_CORPO)).pop() || null;
  const enderecoSite = t => { try { return new URL(/^https?:/i.test(t) ? t : "https://" + t).href; } catch { return ""; } };
  const donoSite = t => { try { return E.registeredDomain(new URL(enderecoSite(t)).hostname); } catch { return ""; } };
  // Tem conteúdo de anúncio? (o menu ⋮ e os botões da moldura não contam)
  const temConteudo = e => visible(e) && !e.closest(MOLDURA) && !e.closest(BOTAO) && (nomeTag(e) === "iframe" ? quadros(e).length > 0
    : plano(e.textContent).length >= 20 || !!e.querySelector("a[href]") || quadros(e).length > 0 || [e, ...e.querySelectorAll("img")].some(i => nomeTag(i) === "img" && !i.closest(BOTAO) && i.getBoundingClientRect().width > 60));
  function lerAnuncio() {
    const botao = isGmail && botaoSalvar();
    if (!botao) return null;
    // Sobe a partir do botão até o bloco que tem o endereço do anunciante (ou o quadro do anúncio) depois dele
    let folhas = [], vizinho = false, achou = false, n = 0;
    for (let p = botao.parentElement; p && p !== document.documentElement && !achou && n < 30; p = p.parentElement, n++) {
      const todos = [...p.querySelectorAll("*")], depois = todos.slice(todos.indexOf(botao) + 1).filter(e => !botao.contains(e));
      if (n < 6 && !vizinho) vizinho = todos.some(e => e.matches(COM_ROTULO) && rotulos(e).some(t => VIZINHO.test(t)));
      folhas = [];
      for (const e of depois) {
        if (folhas.length >= 12 || e.closest(SEL_CORPO)) break;
        if (!temTexto(e) || !visible(e) || e.closest(BOTAO) || e.closest(MOLDURA)) continue;
        const t = plano([...e.childNodes].filter(ehTexto).map(valor).join("").slice(0, 400)).replace(/…$/, "");
        if (!ETIQUETA.test(t)) folhas.push({ e, t: t.slice(0, 300) });
      }
      achou = folhas.some(f => SITE.test(f.t)) || depois.some(e => nomeTag(e) === "iframe" && !!e.closest('[role="main"]') && !e.closest(MOLDURA) && quadros(e).length > 0);
    }
    if (!vizinho && !achou) return null;
    // O Gmail escreve o nome e, logo embaixo, o site. O nome quem escolhe é o anunciante, e pode imitar um site.
    // Dois sites diferentes seguidos, ou site longe do começo: não dá para saber qual é o do Gmail. Confere todos e avisa.
    const i = folhas.findIndex(f => SITE.test(f.t)), prox = i >= 0 && folhas[i + 1] && SITE.test(folhas[i + 1].t) ? folhas[i + 1] : null;
    let nome = "", site = "", duvidas = [], fim = null;
    if (i === 0) { fim = prox || folhas[0]; if (prox) { nome = folhas[0].t; site = prox.t; } else duvidas = [folhas[0].t]; }
    else if (i > 0) {
      nome = folhas[i - 1].t; fim = folhas[i];
      if (i > 2 || (prox && donoSite(prox.t) !== donoSite(folhas[i].t))) duvidas = [folhas[i].t, ...(prox ? [prox.t] : [])]; else site = folhas[i].t;
    }
    // Conteúdo: o que vem depois do cabeçalho
    let partes = [], h = fim && fim.e;
    if (h) for (; h.parentElement && h !== document.body && !h.matches('[role="main"]'); h = h.parentElement) {
      const irmaos = [...h.parentElement.children];
      partes = irmaos.slice(irmaos.indexOf(h) + 1).filter(temConteudo);
      if (partes.length) break;
    }
    const main = lastVisible('[role="main"]');
    let corpo = partes.length === 1 ? partes[0] : partes.length ? h.parentElement : !fim && main && temConteudo(main) ? main : null;
    const qs = corpo ? quadros(corpo) : [], lido = qs.length === 1 ? dentroDoQuadro(qs[0]) : null, falta = [];
    if (qs.length) {
      if (lido && plano(corpo.innerText).length < 20) corpo = lido;
      else { falta.push("corpo"); if (!corpo.querySelector("a[href]") && !corpo.querySelector(SEL_CORPO) && folhas.slice(fim ? folhas.indexOf(fim) + 1 : 0).map(f => f.t).join("").length < 20) corpo = null; } // só o quadro: nada legível
    }
    if (!corpo && !falta.length) falta.push("corpo");
    // Anúncio nunca tem selo de remetente
    return { id: "anuncio", anuncio: true, anunciante: nome, site, sender: site, nome, subject: nome, sites: site ? [site] : duvidas, bodyEl: corpo, verified: false, incompleto: falta, abrindo: !corpo && !qs.length };
  }

  // Selo azul do Gmail ("O remetente deste e-mail confirmou que é o proprietário do domínio…"): a frase inteira, desde o começo
  const SELO = /^\s*(?:o remetente deste e-?mail confirmou que (?:e|é) o propriet[aá]rio d|(?:o )?remetente verificado\s*\.?\s*$|verified sender\s*\.?\s*$|(?:the )?sender of this e-?mail has verified that they own|(?:el )?remitente de este (?:correo(?: electr[oó]nico)?|mensaje) ha (?:verificado|confirmado) que )/i;
  function gmailVerificado(msg, body, from) {
    // Sem saber quem enviou, ou com um nome que imita a frase do selo, não há selo
    const selo = t => SELO.test(String(t || "").slice(0, 700)); // nome gigante não pode travar a página
    if (!from || msg === document || selo(from.getAttribute("name")) || selo(from.textContent)) return false;
    // Bloco do cabeçalho: sobe do remetente até antes de encostar no corpo, no assunto ou nos anexos
    let bloco = from;
    for (let p = from.parentElement; p && p !== msg.parentElement; p = p.parentElement) {
      if (p.contains(body) || p.querySelector("h2.hP") || p.matches(ANEXO) || p.querySelector(ANEXO)) break;
      bloco = p;
    }
    for (const el of bloco.querySelectorAll("img, svg, [role='img'], [aria-label], [data-tooltip], [alt]")) {
      if (from === el || from.contains(el) || el.closest("[email]")) continue; // nome do remetente ou de um destinatário: quem envia escolhe
      if (["aria-label", "data-tooltip", "alt", "title"].some(a => selo(el.getAttribute(a)))) return true;
      if (el.tagName === "IMG" && /^https:\/\/[\w.-]+\.gstatic\.com\/[^?#]*verified/i.test(el.getAttribute("src") || "")) return true;
    }
    return false;
  }

  // "[Mensagem cortada] Ver toda a mensagem": o Gmail não mostrou o e-mail inteiro
  const FIM_CORTADO = /\[?(?:mensagem cortada|message clipped)\]?\s*(?:(?:ver|exibir|view)[^\n]{0,40})?\s*$/i;
  const gmailCortou = (msg, body) => !!((msg === document ? body : msg).querySelector('.iX, a[href*="view=lg"]') || FIM_CORTADO.test((body.textContent || "").slice(-200)));

  // Remetente no Outlook: quem envia escolhe o nome, que pode imitar um endereço ("Maria <maria@empresa.example>").
  // Só vale quando TODO endereço escrito perto do nome (texto, title, aria-label) é o mesmo e está na forma "Nome <endereço>".
  // Senão o remetente fica sem confirmar: a tela avisa e a nota é a pior entre os endereços achados.
  const ENDERECO = /[^\s<>()[\]"“”',;:]+@[^\s<>()[\]"“”',;:]+\.[^\s<>()[\]"“”',;:.]{2,}/g;
  function remetenteOutlook(textos, duvidoso) {
    const achados = new Set(textos.flatMap(t => t.match(ENDERECO) || []).map(x => x.toLowerCase()));
    if (achados.size === 1 && !duvidoso) { const t = textos.find(x => /^[^<>\n]{0,200}<[^<>\s]+@[^<>\s]+>$/.test(x)); if (t) return { sender: t, duvidas: [] }; }
    // O texto inteiro também é experimentado: endereço dentro do nome é sinal de golpe
    const inteiro = textos.find(x => x.length <= 300 && /@[^<>]*>?.*<[^<>\s]+@[^<>\s]+>$/.test(x) && new Set((x.match(ENDERECO) || []).map(y => y.toLowerCase())).size > 1);
    return { sender: "", duvidas: [...(inteiro ? [inteiro] : []), ...[...achados].slice(0, 3).map(x => `<${x}>`)] };
  }

  const plano = t => String(t || "").replace(/\s+/g, " ").trim(), semRe = t => plano(t).replace(/^(?:(?:re|res|enc|fw|fwd)\s*:\s*)+/i, "");
  function readOutlook(body) {
    const pane = body.closest('[role="main"]') || document.body;
    const subjEl = pane.querySelector('[role="heading"][aria-level="2"], .allowTextSelection[role="heading"]') || lastVisible('span[title][class*="subject" i]');
    const assunto = subjEl ? plano(subjEl.textContent) : "";
    // O cabeçalho da mensagem fica logo antes do corpo dela: sobe de bloco em bloco e lê só o que está entre o corpo anterior e este
    let rem = { sender: "", duvidas: [] };
    // Linha dos destinatários ("Para: …") não é remetente. Cada bloco é olhado uma vez só (podem ser milhares de nomes)
    const paraQuem = new Map();
    const destinatario = (x, bloco) => {
      if (!x || x === bloco) return false;
      if (!paraQuem.has(x)) paraQuem.set(x, /^(?:para|to|cc|cco|bcc)\s*:/i.test(plano(x.getAttribute("aria-label")) || plano(String(x.textContent || "").slice(0, 80))) || destinatario(x.parentElement, bloco));
      return paraQuem.get(x);
    };
    // Texto do bloco sem a parte dos destinatários: o bloco de cima junta "De" e "Para"
    const textoDe = (x, bloco) => {
      let r = "";
      for (const n of x.childNodes) {
        if (r.length > 5000) break;
        r += n.nodeType === 3 ? n.nodeValue || "" : n.nodeType === 1 && !destinatario(n, bloco) ? textoDe(n, bloco) : "";
      }
      return r;
    };
    for (let bloco = body.parentElement; bloco; bloco = bloco.parentElement) {
      let antes = [], outro = null;
      for (const e of bloco.querySelectorAll('*')) {
        if (e === body) break;
        if (outro && outro.contains(e)) continue;
        if (e.matches(SEL_CORPO)) { outro = e; antes = []; continue; }
        antes.push(e);
      }
      const textos = []; let duvidoso = false;
      for (const e of antes) {
        if (e.contains(body)) continue;
        const cru = [e.getAttribute("title"), e.getAttribute("aria-label"), e.childNodes.length > 40 || !String(e.textContent || "").includes("@") ? "" : textoDe(e, bloco)];
        if (!cru.some(t => t && t.includes("@")) || e.querySelector(SEL_CORPO) || e.closest(ANEXO)) continue;
        if (subjEl && (e === subjEl || e.contains(subjEl) || subjEl.contains(e))) continue;
        if (destinatario(e, bloco)) continue;
        for (const x of cru) {
          // Só 700 letras de cada texto são lidas. Se sobrou endereço (ou texto demais) para trás, o remetente fica sem confirmar
          const todo = String(x || ""), t = plano(todo.slice(0, 700));
          if (todo.length > 5000 || todo.indexOf("@", 700) >= 0) { duvidoso = true; if (!t.includes("@")) textos.push(""); }
          if (!t.includes("@") || (assunto && semRe(t) === semRe(assunto))) continue;
          textos.push(t);
          // Sem saber qual é o título do e-mail, um endereço dentro de um título pode ser só o assunto
          if (!subjEl && e.closest('[role="heading"]')) duvidoso = true;
        }
      }
      if (textos.length) { rem = remetenteOutlook(textos, duvidoso); break; }
      paraQuem.clear();
      if (bloco === pane) break;
    }
    const nome = rem.sender.replace(/<[^<>]*>/g, "").trim() || rem.sender || (rem.duvidas.length ? "remetente não confirmado" : "");
    return { id: body.getAttribute("id") || "", sender: rem.sender, duvidas: rem.duvidas, nome, subject: assunto, bodyEl: body, incompleto: [] };
  }

  function readSelection() {
    const sel = String(window.getSelection() || "").trim();
    return sel.length > 20 ? { id: "selecao", sender: "", nome: "", subject: "", bodyText: sel, incompleto: [], selecao: true } : null;
  }

  // Cerca de 150 caracteres antes e depois do link, no bloco em que ele está (o texto de cada bloco é lido uma vez só)
  function emVolta(a, blocos) {
    const bloco = a.closest("td, p, li, div") || a.parentElement;
    if (!blocos.has(bloco)) blocos.set(bloco, ((bloco && bloco.innerText) || "").replace(/\s+/g, " "));
    const t = blocos.get(bloco), x = (a.innerText || "").replace(/\s+/g, " ").trim();
    const i = x ? t.indexOf(x) : -1;
    return i < 0 ? t.slice(0, 300) : t.slice(Math.max(0, i - 150), i + x.length + 150);
  }
  // Link desenhado na tela, mas invisível: transparente, minúsculo ou jogado para fora.
  // (O Gmail esconde a parte citada de respostas com display:none: isso não conta, porque não é desenhado.)
  function escondido(a, raiz) {
    const r = a.getBoundingClientRect();
    if (!a.getClientRects().length) return false;
    let op = 1;
    for (let el = a; el && el !== raiz; el = el.parentElement) op *= parseFloat(getComputedStyle(el).opacity || "1");
    const cs = getComputedStyle(a);
    return op < 0.1 || parseFloat(cs.fontSize) < 3 && !a.querySelector("img") || (r.width < 2 && r.height < 2) || r.right < -500 || cs.visibility === "hidden";
  }

  /* ---- Texto que a tela não mostra: serve para confundir a análise, então não entra nela ---- */
  const nomeTag = el => String(el.tagName || "").toLowerCase();
  const ehTexto = n => !n.tagName && n.nodeType !== 8;
  const valor = n => String(n.nodeValue ?? n);
  const temTexto = el => [...el.childNodes].some(n => ehTexto(n) && valor(n).trim());
  const canais = c => { const m = /^rgba?\(([^)]+)\)/.exec(c || ""); if (!m) return null; const v = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); return { r: v[0], g: v[1], b: v[2], a: v.length > 3 ? v[3] : 1 }; };
  // Quase invisível (letra de 3px, cinza-clarinho no branco, caixa de 3px, recorte, texto empurrado para fora): é dúvida, não certeza
  const RECORTE = /inset\(\s*(?:[5-9]\d|\d{3,})(?:\.\d+)?%|circle\(\s*0/, CORTE_ANTIGO = /rect\(\s*0(?:px)?[\s,]+0(?:px)?[\s,]+0(?:px)?[\s,]+0(?:px)?\s*\)/, FILTRO_SOME = /opacity\(\s*(?:0?\.[01]\d*|0|1?\d(?:\.\d+)?%)\s*\)/;
  // Devolve { fora: elementos invisíveis, duvida: algum saiu pela cor ou por estar quase invisível (vale conferir também com ele), faltou: não deu para medir todos }
  function textoInvisivel(raiz) {
    let els = [raiz, ...raiz.querySelectorAll("*")].filter(el => !/^(?:script|style)$/.test(nomeTag(el)) && temTexto(el)
      && (el.getClientRects().length || getComputedStyle(el).display === "contents")); // o que nem é desenhado (resposta recolhida) já fica fora do innerText
    const faltou = els.length > MAX_MEDIDOS;
    // Muitos pedaços: mede primeiro os maiores, que são os que mais pesam na análise
    if (faltou) { const peso = new Map(els.map(el => [el, [...el.childNodes].reduce((n, c) => n + (ehTexto(c) ? valor(c).length : 0), 0)])); els = els.sort((a, b) => peso.get(b) - peso.get(a)).slice(0, MAX_MEDIDOS); }
    const estilos = new Map(), estilo = el => { if (!estilos.has(el)) estilos.set(el, getComputedStyle(el)); return estilos.get(el); };
    const caixas = new Map([[raiz, { op: 1, some: false, talvez: false }]]), rr = raiz.getBoundingClientRect();
    const caixa = el => { // opacidade somada e caixa fechada (altura 0) dos blocos em volta
      if (caixas.has(el)) return caixas.get(el);
      const pilha = []; let x = el;
      while (x && !caixas.has(x)) { pilha.push(x); x = x.parentElement; }
      let c = x ? caixas.get(x) : { op: 1, some: false, talvez: false };
      while (pilha.length) {
        const e = pilha.pop(), cs = estilo(e), o = parseFloat(cs.opacity);
        const r = e.getBoundingClientRect(), fecha = /hidden|clip/.test(cs.overflow || "");
        c = { op: c.op * (Number.isFinite(o) ? o : 1), some: c.some || cs.display === "none" || (fecha && r.height <= 1),
          talvez: c.talvez || (fecha && (r.height <= 4 || r.width <= 4)) || (cs.transform && cs.transform !== "none" && (r.height < 1 || r.width < 1)) || RECORTE.test(cs.clipPath || "") || CORTE_ANTIGO.test(cs.clip || "")
            || FILTRO_SOME.test(cs.filter || "") || parseFloat(cs.textIndent) <= -400 || (r.width > 0 && (r.right < rr.left - 100 || r.left < rr.left - 1000 || r.bottom < rr.top - 300)) };
        caixas.set(e, c);
      }
      return c;
    };
    const fundo = el => { // cor de fundo que aparece atrás do texto; null = não dá para saber (imagem, degradê)
      for (let x = el; x; x = x.parentElement) {
        const cs = estilo(x), c = canais(cs.backgroundColor);
        if (cs.backgroundImage && cs.backgroundImage !== "none") return "figura";
        if (c && c.a > 0.9) return c;
        if (c && c.a > 0) return null;
      }
      return null;
    };
    const fora = new Set(); let duvida = false;
    for (const el of els) {
      const cs = estilo(el), c = caixa(el);
      if (c.some || c.op < 0.05 || /hidden|collapse/.test(cs.visibility || "") || parseFloat(cs.fontSize) <= 2) { fora.add(el); continue; }
      if (c.talvez || c.op < 0.2 || parseFloat(cs.fontSize) < 6) { fora.add(el); duvida = true; continue; }
      const letra = canais(cs.webkitTextFillColor || cs.color);
      if (!letra) continue;
      const f = letra.a < 0.05 ? letra : fundo(el);
      // Letra branca em cima de figura ou degradê: não dá para ver a cor de trás, então é dúvida
      const igual = f === "figura" ? Math.min(letra.r, letra.g, letra.b) >= 235 : f && Math.max(Math.abs(f.r - letra.r), Math.abs(f.g - letra.g), Math.abs(f.b - letra.b)) <= 40;
      if (letra.a < 0.05 || igual) { fora.add(el); duvida = true; }
    }
    return { fora, duvida, faltou };
  }
  const BLOCO = /^(?:address|article|blockquote|center|dd|div|dl|dt|footer|form|h[1-6]|header|hr|li|ol|p|pre|section|table|tbody|td|th|tr|ul)$/;
  // O mesmo que innerText, pulando o texto direto dos elementos invisíveis
  function textoSem(raiz, fora) {
    let o = "";
    const anda = el => {
      for (const n of el.childNodes) {
        if (ehTexto(n)) { if (!fora.has(el)) o += valor(n).replace(/\s+/g, " "); continue; }
        const tag = nomeTag(n);
        if (!tag || /^(?:script|style|template|noscript)$/.test(tag)) continue;
        if (tag === "br") { o += "\n"; continue; }
        if (!n.getClientRects().length && getComputedStyle(n).display !== "contents") continue; // não desenhado
        const b = BLOCO.test(tag);
        if (b && o && !o.endsWith("\n")) o += "\n";
        anda(n);
        if (b && !o.endsWith("\n")) o += "\n";
      }
    };
    anda(raiz);
    return o.trim();
  }

  // Quanto da mensagem está em figura (px²): imagens somadas, imagem de fundo e desenhos. Pontinho de rastreio e emoji não contam
  const palavras = t => (String(t).replace(/https?:\/\/\S+/g, " ").match(/[\p{L}\p{N}]{2,}/gu) || []).length;
  function areaFiguras(corpo) {
    let area = 0, n = 0;
    for (const el of [corpo, ...corpo.querySelectorAll("*")]) {
      if (++n > MAX_MEDIDOS) break;
      const tag = nomeTag(el), figura = /^(?:img|svg|canvas|video|object|embed)$/.test(tag) || (tag === "input" && /^image$/i.test(el.getAttribute("type") || ""));
      if (!figura && !el.getAttribute("background") && !/url\(/.test(getComputedStyle(el).backgroundImage || "")) continue;
      if (el.closest(".an1, [data-emoji]")) continue;
      const r = el.getBoundingClientRect();
      if (figura && el.naturalWidth === 0 && r.width * r.height < 2500) { // bloqueada ou carregando: usa o tamanho escrito
        const l = parseFloat(el.getAttribute("width")), a = parseFloat(el.getAttribute("height"));
        area += l > 3 && a > 3 ? l * a : l <= 3 || a <= 3 ? 0 : el.closest("a[href]") ? 60000 : 20000;
      } else if (r.width > 3 && r.height > 3) area += r.width * r.height;
    }
    return area;
  }
  // Mensagem com pouca coisa escrita: diz o que não deu para ler. Texto curto com um logo é comum e não conta
  function poucoTexto(corpo, texto, temAnexo) {
    const n = palavras(texto), area = n < 40 ? areaFiguras(corpo) : 0, l = [];
    if (area >= (n >= 15 ? 200000 : n ? 60000 : 1)) l.push("imagem");
    if (temAnexo && n < 40) l.push("anexo");
    if (!n && !l.length) l.push("vazio");
    return l;
  }
  // Nomes dos anexos que o Gmail ou o Outlook mostram na mensagem (o conteúdo não é lido)
  function anexosDe(corpo) {
    let caixa = corpo.closest(".adn, .gs");
    if (!caixa && !isGmail) { caixa = corpo.parentElement; while (caixa && caixa.parentElement && caixa.getAttribute("role") !== "main" && caixa.parentElement.querySelectorAll(SEL_CORPO).length < 2) caixa = caixa.parentElement; }
    if (!caixa) return [];
    const els = [...caixa.querySelectorAll(isGmail ? "[download_url], .aZo" : '[role="option"], [aria-label*="anexo" i], [aria-label*="attachment" i]')].filter(e => !corpo.contains(e) && !e.contains(corpo));
    return [...new Set(els.map(e => ((/^[^:]*:([^:]+):/.exec(e.getAttribute("download_url") || "") || [])[1] || e.getAttribute("aria-label") || e.textContent || "anexo").trim().slice(0, 200)))].slice(0, 30);
  }

  // Links do corpo, sem repetir. Passou do teto: primeiro os que não são de site oficial nem dos mais acessados
  let setConhecidos = null;
  const conhecidos = () => setConhecidos || (setConhecidos = new Set([...(K.TOP_DOMAINS || []), ...(K.BRANDS || []).flatMap(b => b.domains || [])]));
  // Links do corpo, sem repetir. Aqui só se escolhe a ordem e o que cabe; quem julga cada link é o motor.
  // "itau-seguranca.example": site desconhecido com nome de marca conhecida passa na frente
  let nomesMarca = null;
  const citaMarca = h => (nomesMarca || (nomesMarca = [...new Set((K.BRANDS || []).flatMap(b => b.domains || []).map(d => d.split(".")[0]).filter(n => n.length > 3))])).some(n => h.includes(n));
  // Tipos que não abrem site nem arquivo: não são analisados e não pedem aviso
  const INOFENSIVO = /^(?:mailto|tel|sms|callto|whatsapp|tg|skype|geo|maps|webcal|facetime|cid|about|chrome-extension):/i;
  // Quantos sites diferentes cabem no tempo combinado. Cada site novo custa alguns ms ao motor: mede nesta máquina, uma vez
  let msPorSite = 0;
  function cabemSites(amostra) {
    if (!msPorSite) { const l = amostra.slice(0, 10), t = performance.now(); l.forEach(h => E.inspectUrl(h)); msPorSite = Math.max(0.5, (performance.now() - t) / Math.max(1, l.length)); }
    return Math.max(40, Math.min(MAX_SITES, Math.floor(1000 / msPorSite)));
  }
  let sobraLinks = MAX_LINKS, sobraSites = Infinity; // somando todas as mensagens abertas da conversa, para não travar a página
  function lerLinks(corpo, incompleto) {
    const crus = [...corpo.querySelectorAll("a[href], area[href]")], vistos = new Set(), hosts = new Map();
    if (crus.length > 5000) incompleto.push("links");
    let l = [];
    const junta = (a, text, href) => {
      const chave = href + "\n" + text;
      if (vistos.has(chave)) return;
      vistos.add(chave); l.push({ a, text, href });
    };
    for (const a of crus.slice(0, 5000)) {
      const cru = a.getAttribute("href");
      if (semDestino(cru)) continue;
      const aqui = destino(cru), href = semDestino(aqui) ? cru : aqui;
      if (!/^(?:https?|javascript|data|blob|vbscript|file):/i.test(href)) { if (/^[a-z][a-z0-9+.-]*:/i.test(href) && !INOFENSIVO.test(href)) incompleto.push("tipo"); continue; }
      junta(a, (a.innerText || "").trim().slice(0, 200), href);
      outrosDestinos(cru).filter(h => !semDestino(h)).forEach(h => junta(a, "", h));
    }
    const site = h => { try { return new URL(h).hostname; } catch { return ""; } };
    const conhecido = h => { if (!hosts.has(h)) hosts.set(h, !!h && conhecidos().has(E.registeredDomain(h))); return hosts.get(h); };
    if (l.length > 30) {
      // Na frente: o que não é http, o texto que mostra outro site e os sites desconhecidos. O motor olha todos os que forem
      const mostra = x => { const m = /(?:[a-z0-9-]+\.)+[a-z]{2,}/i.exec(x.text); return !!m && E.registeredDomain(m[0].toLowerCase()) !== E.registeredDomain(x.host); };
      l.forEach(x => { x.host = site(x.href); x.peso = !/^https?:/i.test(x.href) ? 0 : conhecido(x.host) ? 3 : citaMarca(x.host) || mostra(x) ? 1 : 2; });
      l.sort((x, y) => x.peso - y.peso);
      // Um link de cada site antes de repetir: 300 páginas de um site não empurram o site do golpe para fora
      const ja = new Set(), primeiros = [], resto = [];
      l.forEach(x => { if (ja.has(x.host)) resto.push(x); else { ja.add(x.host); primeiros.push(x); } });
      l = primeiros.concat(resto);
      const total = l.length, novos = primeiros.filter(x => x.peso === 1 || x.peso === 2).map(x => x.href);
      if (novos.length > 40) {
        if (sobraSites === Infinity) sobraSites = cabemSites(novos);
        const cabe = new Set(novos.slice(0, Math.max(30, sobraSites)).map(site)); sobraSites -= cabe.size;
        l = l.filter(x => x.peso === 0 || x.peso === 3 || cabe.has(x.host));
      }
      l = l.slice(0, Math.max(30, sobraLinks)); sobraLinks -= l.length;
      if (l.length < total) incompleto.push("links");
    }
    const blocos = new Map();
    return l.map(x => ({ text: x.text, href: x.href, around: emVolta(x.a, blocos), oculto: escondido(x.a, corpo) }));
  }

  // Monta o que vai para o motor. Em geral uma entrada; duas quando há texto quase invisível (vale a pior nota)
  function entradas(d) {
    const incompleto = [...d.incompleto], textos = [];
    let anchors = [], anexos = [];
    if (d.bodyEl) {
      const inteiro = (d.bodyEl.innerText || "").trim(), inv = textoInvisivel(d.bodyEl);
      textos.push(inv.fora.size ? textoSem(d.bodyEl, inv.fora) : inteiro);
      // Cor igual à do fundo ou letra miúda pode ser engano nosso (texto por cima de outra caixa): confere também com ele
      if (inv.duvida) textos.push(inteiro);
      if (inv.faltou && inv.fora.size) incompleto.push("corpo");
      if (quadros(d.bodyEl).length) incompleto.push("corpo"); // e-mail interativo (AMP) ou quadro de outro site
      anchors = lerLinks(d.bodyEl, incompleto);
      anexos = anexosDe(d.bodyEl);
      incompleto.push(...poucoTexto(d.bodyEl, isGmail ? textos[0].replace(FIM_CORTADO, "") : textos[0], anexos.length > 0));
    } else textos.push(d.bodyText || "");
    if (!d.sender && !d.selecao) incompleto.push("cabecalho");
    // Anúncio: o site do anunciante é conferido como link, com o nome dele. Não vira remetente: não existe endereço de e-mail
    if (d.anuncio) anchors = [...d.sites.map(enderecoSite).filter(Boolean).map(href => ({ text: d.anunciante, href, around: "", oculto: false })), ...anchors];
    // Remetente sem confirmar: experimenta cada endereço achado perto do nome e vale a pior nota
    const quem = d.anuncio ? [""] : d.sender ? [d.sender] : ["", ...(d.duvidas || [])];
    const lista = textos.flatMap(t => quem.map(sender => {
      const bodyText = isGmail ? t.replace(FIM_CORTADO, "").trim() : t;
      // Links reais (que podem estar escondidos atrás de botões) também entram na análise
      const hrefs = [...new Set(anchors.map(a => a.href))].filter(h => /^https?:/i.test(h) && !bodyText.includes(h)).slice(0, 30).map(h => h.slice(0, 2000));
      return {
        sender, subject: d.subject, senderVerified: !!d.verified, attachments: anexos,
        body: bodyText + (hrefs.length ? "\n\n[Links do e-mail: " + hrefs.join(" ") + "]" : ""),
        ...(d.anuncio ? { anuncio: true, anunciante: d.anunciante, site: d.site } : {}),
        anchors, incompleto: [...new Set(incompleto)], platformChoice: isGmail ? "gmail" : "outlook", source: "extensão (" + (isGmail ? "Gmail" : "Outlook") + ")"
      };
    }));
    // Anúncio que não deu para ler por dentro: ou o site já é alerta, ou fica "não deu para analisar". Nunca uma nota tranquila
    if (d.anuncio && !d.bodyEl && !lista.some(i => E.analyze(i).percent >= 50)) throw new Error("anúncio ilegível");
    return lista;
  }

  // Soma de 53 bits (cyrb53) do texto inteiro e dos endereços: dois e-mails diferentes nunca dividem a mesma nota
  const SAL = [Math.random() * 4294967296 | 0, Math.random() * 4294967296 | 0]; // sorteado por aba: não dá para preparar dois e-mails com a mesma soma
  const imul = Math.imul;
  function soma(t) {
    let a = 0xdeadbeef ^ SAL[0], b = 0x41c6ce57 ^ SAL[1];
    for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = imul(a ^ c, 2654435761); b = imul(b ^ c, 1597334677); }
    a = imul(a ^ (a >>> 16), 2246822507) ^ imul(b ^ (b >>> 13), 3266489909);
    b = imul(b ^ (b >>> 16), 2246822507) ^ imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  const chaveTela = l => l.map(chaveDe).join("\n") + "|" + l.map(m => !!m.verified).join();
  const chaveDe = m => [m.id, m.subject, m.sender, (m.duvidas || []).join(), m.incompleto.join(), (m.sites || []).join(), ...(m.bodyEl ? [soma((m.bodyEl.innerText || "") + "\n" + enderecos(m.bodyEl)), m.bodyEl.querySelectorAll("img").length] : ["sem corpo"])].join("|");
  const enderecos = b => [...b.querySelectorAll("a[href], area[href]")].map(a => a.getAttribute("href")).join("\n");

  /* ------------------------------- Interface ------------------------------ */
  const root = document.createElement("div");
  root.id = "isca-ext-root";
  const sh = root.attachShadow({ mode: "closed" });
  sh.innerHTML = `
  <style>
    :host { all: initial; }
    * { box-sizing: border-box; font-family: Inter, "Segoe UI", system-ui, sans-serif; }
    .hidden { display: none !important; }
    .fab { position: fixed; right: 18px; bottom: 18px; z-index: 2147483646; display: flex; align-items: center; gap: 8px; min-height: 44px; max-width: calc(100vw - 20px); padding: 9px 14px 9px 10px; border-radius: 999px; border: 1px solid #1d3354; background: #0a1322; color: #e6eefc; font-size: 13px; font-weight: 600; cursor: pointer; box-shadow: 0 10px 30px -10px rgba(0,0,0,.6); }
    .logo { width: 24px; height: 24px; display: block; flex: none; }
    .pct { padding: 2px 8px; border-radius: 999px; background: var(--c, #1d3354); color: #04121f; font-weight: 700; white-space: nowrap; }
    .panel { position: fixed; right: 18px; bottom: 72px; z-index: 2147483647; width: min(380px, calc(100vw - 36px)); max-height: min(720px, calc(100vh - 84px)); display: flex; flex-direction: column; overflow: hidden; border-radius: 16px; border: 1px solid #1d3354; background: #071021; color: #dbe6f8; box-shadow: 0 24px 60px -20px rgba(0,0,0,.7); font-size: 13.5px; line-height: 1.5; }
    .cab { flex: none; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; padding: 10px 10px 10px 14px; border-bottom: 1px solid #14263f; }
    .tabs { display: flex; flex-wrap: wrap; gap: 6px; }
    .tab { min-height: 40px; padding: 6px 14px; border-radius: 10px; border: 1px solid transparent; background: none; color: #a9b9d3; font-size: 13px; font-weight: 600; cursor: pointer; }
    .tab:hover { color: #fff; background: #0d1a2e; }
    .tab[aria-selected="true"] { background: #0f6bd0; color: #fff; }
    .x { margin-left: auto; width: 40px; height: 40px; border: 0; border-radius: 10px; background: none; color: #a9b9d3; font-size: 22px; line-height: 1; cursor: pointer; }
    .x:hover { color: #fff; background: #0d1a2e; }
    .miolo { flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 18px; scrollbar-width: thin; scrollbar-color: #2a4a78 transparent; }
    button:focus-visible, a:focus-visible, input:focus-visible, .miolo:focus-visible { outline: 2px solid #4fb0ff; outline-offset: 2px; }
    .miolo:focus-visible { outline-offset: -3px; }
    .panel:focus { outline: none; } /* o foco entra no painel ao abrir; quem usa Tab vê o contorno em cada botão */
    p { margin: 0; } p + p { margin-top: 8px; }
    a { color: #8cc4ff; }
    ul, ol { list-style: none; margin: 0; padding: 0; }
    h4 { margin: 0 0 8px; font-size: 13.5px; font-weight: 700; color: #fff; }
    .sec { margin-top: 20px; }
    .of { color: #9fb0cc; font-size: 12.5px; }
    .quebra { overflow-wrap: anywhere; }
    /* Resposta: nota, nível, o que fazer */
    .nota { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; }
    .big { font-size: 38px; line-height: 1.1; font-weight: 700; color: var(--c); font-variant-numeric: tabular-nums; }
    .lv { display: block; color: var(--c); font-size: 15px; font-weight: 700; }
    .frase { margin-top: 12px; color: #fff; font-size: 14.5px; }
    .quem { margin-top: 16px; padding: 12px; border-radius: 12px; background: #0d1a2e; }
    .quem b { color: #fff; }
    .selo { display: flex; gap: 8px; align-items: flex-start; margin-top: 10px; color: #cfe4ff; font-size: 12.5px; }
    .selo b { display: block; color: #7cc0ff; font-size: 13.5px; }
    .selo svg { flex: none; width: 20px; height: 20px; }
    .nt { margin-top: 12px; }
    .falta, .sim { margin-top: 14px; padding: 10px 12px; border-radius: 10px; font-size: 13px; }
    .falta { background: rgba(251,191,36,.12); color: #fde68a; }
    .falta li { margin-top: 4px; }
    .sim { background: rgba(22,136,255,.14); color: #a9d2ff; }
    .passos { counter-reset: p; }
    .passos li { position: relative; padding-left: 30px; min-height: 22px; }
    .passos li + li { margin-top: 10px; }
    .passos li::before { counter-increment: p; content: counter(p); position: absolute; left: 0; top: 0; width: 21px; height: 21px; border-radius: 50%; background: var(--c); color: #04121f; font-size: 12px; font-weight: 700; line-height: 21px; text-align: center; }
    /* Motivos */
    .mot li { position: relative; padding-left: 16px; }
    .mot li + li, .mot + .mais .mot { margin-top: 10px; }
    .mot li::before { content: ""; position: absolute; left: 0; top: 7px; width: 7px; height: 7px; border-radius: 50%; background: var(--p, #9fb0cc); }
    .mot .of { display: block; overflow-wrap: anywhere; }
    /* Recolhíveis */
    .dob { display: inline-flex; align-items: center; gap: 8px; min-height: 40px; padding: 6px 0; border: 0; border-radius: 8px; background: none; color: #8cc4ff; font-size: 13px; font-weight: 600; text-align: left; cursor: pointer; }
    .dob:hover { color: #fff; }
    .ir::after, .volta::after { display: none; }
    .volta::before { content: ""; width: 7px; height: 7px; margin: 0 0 0 3px; border: solid currentColor; border-width: 0 0 2px 2px; transform: rotate(45deg); }
    #lres:focus { outline: none; }
    #anmsg:not(:empty), #selmsg:not(:empty), #opcmsg:not(:empty) { margin-top: 10px; }
    /* O painel já abre quase do tamanho da resposta, para não dar um salto */
    .lendo { min-height: min(440px, 58vh); }
    .vaga { height: 14px; width: 70%; margin-top: 16px; border-radius: 7px; background: #0d1a2e; } .vaga.alta { height: 96px; width: 100%; border-radius: 12px; }
    .dob::after, .site::after { content: ""; flex: none; width: 7px; height: 7px; margin: -4px 3px 0; border: solid currentColor; border-width: 0 2px 2px 0; transform: rotate(45deg); }
    .dob[aria-expanded="true"]::after, .site[aria-expanded="true"]::after { transform: rotate(225deg); margin-top: 3px; }
    /* Links por site */
    .sites { margin-top: 10px; }
    .sites li { border-top: 1px solid #14263f; }
    .site { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 8px 4px; border: 0; border-radius: 6px; background: none; color: #e6eefc; font-size: 13.5px; text-align: left; cursor: pointer; }
    .site:hover { background: #0d1a2e; }
    .site b { flex: 1; min-width: 0; font-weight: 600; overflow-wrap: anywhere; }
    .site i { flex: none; max-width: 50%; text-align: right; }
    .ender { padding: 2px 4px 14px; font-size: 12.5px; }
    .ender li { border: 0; margin-top: 8px; }
    code { font-family: ui-monospace, Consolas, monospace; font-size: 12px; color: #cfdcf2; overflow-wrap: anywhere; }
    .dm { margin-top: 4px; font-family: ui-monospace, Consolas, monospace; font-size: 13px; overflow-wrap: anywhere; }
    mark.sw { background: #ff3d6e; color: #04121f; font-weight: 700; border-radius: 3px; padding: 0 2px; }
    mark.ex { background: rgba(251,191,36,.22); color: #fbbf24; border-radius: 3px; padding: 0 2px; }
    /* Botões */
    .row { display: flex; flex-wrap: wrap; gap: 8px; }
    button.b { flex: 1 1 130px; min-height: 42px; padding: 8px 12px; border-radius: 10px; border: 1px solid #27436b; background: #0d1a2e; color: #e6eefc; cursor: pointer; font-size: 13px; font-weight: 600; }
    button.b:hover { border-color: #4fb0ff; }
    button.b.pri { background: #0f6bd0; border-color: #0f6bd0; color: #fff; }
    button.b.pri:hover { background: #0d5fb9; }
    .ensina { margin-top: 26px; padding-top: 20px; border-top: 1px solid #14263f; }
    .ensina .row { margin-top: 12px; }
    #tmsg:not(:empty) { margin-top: 10px; }
    .opcoes { margin-top: 14px; }
    .opcoes .of + .row, .opcoes .row + .of { margin-top: 12px; }
    /* Aba Conferir link */
    .campo { position: relative; }
    .url { width: 100%; min-height: 44px; padding: 9px 46px 9px 12px; border-radius: 10px; border: 1px solid #27436b; background: #0a1322; color: #e6eefc; font-size: 13.5px; }
    .url::placeholder { color: #8496b5; }
    button.limpa { position: absolute; right: 2px; top: 2px; width: 40px; height: 40px; border: 0; border-radius: 8px; background: none; color: #a9b9d3; font-size: 20px; line-height: 1; padding: 0; cursor: pointer; }
    button.limpa:hover { color: #fff; }
    .lk { display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 10px; width: 100%; min-height: 48px; padding: 7px 12px; margin-top: 6px; border-radius: 10px; border: 1px solid #1d3354; background: #0d1a2e; color: #e6eefc; font-size: 13.5px; text-align: left; cursor: pointer; }
    .lk:hover { border-color: #4fb0ff; }
    .lk i, .site i { color: #9fb0cc; font-size: 12.5px; font-style: normal; font-weight: 600; }
    .lk .n-med, .site .n-med { color: #fbbf24; } .lk .n-high, .site .n-high { color: #ff9a66; } .lk .n-extreme, .site .n-extreme { color: #ff8fa9; }
    .lk span, .lk em { grid-column: 1 / -1; }
    .lk em { margin-top: 2px; color: #fde68a; font-size: 12.5px; font-style: normal; }
    .lk b, .lk span { display: block; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .lk span { color: #9fb0cc; font-size: 12.5px; font-weight: 400; }
    .it { display: flex; gap: 10px; margin-top: 12px; align-items: flex-start; }
    .it > div { min-width: 0; overflow-wrap: anywhere; }
    .ic { flex: none; width: 18px; height: 18px; margin-top: 1px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 800; color: #04121f; }
    .rota li { position: relative; padding: 0 0 12px 20px; border-left: 2px solid rgba(125,211,252,.25); margin-left: 5px; }
    .rota li:last-child { border-left-color: transparent; }
    .rota li::before { content: ""; position: absolute; left: -6px; top: 5px; width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
    .rota small { display: block; color: #9fb0cc; font-size: 12px; }
    .rota b { overflow-wrap: anywhere; }
    .rota .rk { margin-left: 6px; padding: 1px 7px; border-radius: 99px; font-size: 11.5px; font-weight: 700; color: #04121f; background: var(--c); }
    .dest { margin-top: 12px; padding: 10px 12px; border-radius: 10px; background: rgba(251,191,36,.12); color: #fde68a; font-size: 13px; }
    button.b.mini { margin: 8px 0 6px; }
    .opt { display: flex; gap: 10px; align-items: center; min-height: 40px; margin-top: 18px; color: #cfdcf2; font-size: 13px; cursor: pointer; }
    .opt input { flex: none; width: 18px; height: 18px; margin: 0; accent-color: #1688ff; }
    .foot { margin-top: 8px; }
    .dica { position: fixed; z-index: 2147483647; width: min(320px, calc(100vw - 16px)); padding: 9px 11px; border-radius: 10px; background: #0b1424; border: 1px solid var(--c); color: #e6eefc; font-size: 12.5px; line-height: 1.45; box-shadow: 0 8px 24px rgba(0,0,0,.35); pointer-events: none; }
    .dica b { color: var(--c); display: block; margin-bottom: 2px; }
    @media (max-width: 440px) { .fab { right: 10px; bottom: 10px; } .panel { right: 10px; bottom: 62px; width: calc(100vw - 20px); max-height: calc(100vh - 72px); } .miolo { padding: 16px; } .cab { padding-left: 10px; } .tab { padding: 6px 11px; } }
    /* Janela baixa ou zoom alto: o painel cobre o botão para sobrar espaço de leitura */
    @media (max-height: 420px) { .panel { bottom: 8px; max-height: calc(100vh - 16px); } .cab { padding-top: 4px; padding-bottom: 4px; } }
    @media (prefers-reduced-motion: no-preference) { .dob::after, .site::after { transition: transform .15s; } }
  </style>
  <button class="fab" id="fab" type="button" aria-expanded="false" aria-controls="panel" title="ISCA: analisar este e-mail (Alt+Shift+I)"><img class="logo" alt="" src="data:image/png;base64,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"><span id="fab-t">Analisar e-mail</span><span class="pct hidden" id="fab-p"></span></button>
  <div class="panel hidden" id="panel" role="dialog" tabindex="-1" aria-label="Resultado do ISCA"></div>`;
  document.documentElement.appendChild(root);
  const $ = id => sh.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const COLORS = { low: "#22d39a", med: "#fbbf24", high: "#fb7a3c", extreme: "#ff3d6e" };

  let last = null, lastKey = "", lastInput = null, lendo = null;
  const temChrome = typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
  let lista = null, avisoHover = false;
  /* ---------------- Treino pessoal (o mesmo arquivo do site) ---------------- */
  // Fica no chrome.storage.local deste navegador. Nunca sai do computador.
  let treino = { confiaveis: [], bloqueados: [], exemplos: [] };
  // Tetos (os mesmos do site): treino gigante deixa toda aba lenta
  const TETO = { arquivo: 1048576, exemplos: 500, letras: 1500, enderecos: 500 };
  const lista_ = x => Array.isArray(x) ? x : [];
  // Dado guardado com defeito não pode desligar o treino inteiro: o item ruim sai, o resto vale
  const chaves_ = x => lista_(x).map(y => typeof y === "string" ? { chave: y } : y).filter(y => y && typeof y.chave === "string" && y.chave).slice(0, TETO.enderecos);
  function aplicarTreino(t) {
    treino = {
      confiaveis: chaves_(t && t.confiaveis), bloqueados: chaves_(t && t.bloqueados),
      exemplos: lista_(t && t.exemplos).filter(x => Array.isArray(x) && typeof x[0] === "string" && (x[1] === 0 || x[1] === 1)).slice(-TETO.exemplos).map(x => x[0].length > TETO.letras ? [x[0].slice(0, TETO.letras), ...x.slice(1)] : x)
    };
    E.setPerfil(treino); E.retrain(treino.exemplos);
  }
  function aplicarLista(d) {
    if (!d || !Array.isArray(d.urls)) return;
    lista = Object.assign({}, d, { urls: d.urls.filter(u => typeof u === "string"), fonte: String(d.fonte || "OpenPhish").slice(0, 60) });
    E.carregarAmeacas(lista); setTimeout(() => { lastKey = ""; schedule(); }, 0);
  }
  const hoje = () => { const d = new Date(), z = n => String(n).padStart(2, "0"); return d.getFullYear() + "-" + z(d.getMonth() + 1) + "-" + z(d.getDate()); }; // dia daqui, não o de Londres
  // Tira a linha "[Links do e-mail: …]" que o motor põe no fim
  function semLinks(c) {
    const t = String(c || "").trimEnd(), i = t.lastIndexOf("\n[Links do e-mail: ");
    return i >= 0 && t.endsWith("]") && t.indexOf("\n", i + 1) < 0 ? t.slice(0, i).trimEnd() : t;
  }
  // Troca dados pessoais por marcas ANTES de cortar em 1.500 letras, com ou sem ponto, traço e espaço entre os números
  function anon(t) {
    t = String(t || "");
    // Texto gigante: olha uma folga e joga fora o número que ficou pela metade no corte
    if (t.length > TETO.letras * 3) t = t.slice(0, TETO.letras * 3).replace(/[\d\s().\/+-]{1,60}$|\S{1,320}$/, "");
    return t.replace(/[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}.-]{1,253}\.[\p{L}]{2,}/gu, "[email]")
      .replace(/(?<!\d)\d{2}[. ]?\d{3}[. ]?\d{3}[/ ]?\d{4}[- ]?\d{2}(?!\d)/g, "[cnpj]")
      .replace(/(?<!\d)(?:\d[ .-]?){12,18}\d(?!\d)/g, "[numero]")
      .replace(/(?<!\d)\d{3}[. ]?\d{3}[. ]?\d{3}[- ]?\d{2}(?!\d)/g, "[cpf]")
      .replace(/(?<!\d)(?:\+?55\s?)?\(?\d{2}\)?\s?(?:9\s?)?\d{4}[\s.-]?\d{4}(?!\d)/g, "[telefone]")
      .replace(/(?<!\d)\d{1,2}\.\d{3}\.\d{3}-?[\dxX](?![\d,])/g, "[numero]")
      .replace(/(?<!\d)\d{4,}-[\dxX](?!\d)/g, "[numero]")
      .replace(/\d{5,}/g, "[numero]").slice(0, TETO.letras);
  }
  // Grava uma vez, na aba em que a pessoa clicou; as outras só leem (ver onChanged). O número diz qual aba gravou.
  const estaAba = Math.random().toString(36).slice(2);
  function salvarTreino() {
    aplicarTreino(treino);
    if (temChrome) chrome.storage.local.set({ treino: Object.assign({ aba: estaAba }, treino) }, () => { if (chrome.runtime && chrome.runtime.lastError) avisoTreino = "Não consegui guardar o treino neste navegador."; });
  }
  let avisoTreino = "", treinoNovo = null;
  // Treino gravado por outra aba: aplica quando esta aba estiver à vista, para não pesar em todas ao mesmo tempo
  function aplicarPendente() {
    if (!treinoNovo) return false;
    ensino = null; // o treino mudou em outra aba: desfazer aqui apagaria o que foi feito lá
    const velho = sh.getElementById("desfaz"); if (velho) velho.classList.add("hidden");
    const t = treinoNovo; treinoNovo = null; aplicarTreino(t); lastKey = ""; cacheHover.clear(); schedule();
    return true;
  }
  // Último clique em "Era golpe / Era legítimo" neste e-mail: { label, html, antes } (antes = treino inteiro de antes do clique)
  let ensino = null;
  const textoTreino = r => anon((r.sender && r.sender.display ? r.sender.display + " " : "") + semLinks(r.content)); // sem os endereços: podem ser de terceiros honestos
  function ensinarNoPainel(label) {
    if (!last || last.erro) return;
    aplicarPendente();
    if (!last || last.erro) return;
    const r = last, nota = r.percent, t = textoTreino(r), o = label ? "golpe" : "legítimo";
    if (treino.exemplos.some(x => x[0] === t && x[1] === label)) {
      ensino = { label, antes: ensino && ensino.antes, html: `<b>Você já tinha marcado como ${o}.</b> Não precisa clicar de novo: nada mudou.` };
      showPanel(last); mostrarEm("tmsg"); return;
    }
    const antes = JSON.parse(JSON.stringify(treino)), feitos = ensinar(r, label, t), nr = analyze(!!r.selecao) || last;
    const l = feitos.map(c => `<b>${esc(c)}</b>`).join(", "), rem = !faltas(r).includes("cabecalho") && r.sender && r.sender.email ? E.chavePerfil(r.sender.email) : "";
    const f = [`<b>Aprendido: era ${o}.</b>`];
    if (feitos.length) f.push((label ? "Entrou na sua lista de bloqueados: " : "Entrou na sua lista de confiança: ") + l + ".");
    else f.push("Guardei o texto como exemplo. Nenhum endereço entrou nas listas.");
    if (label && rem && !feitos.includes(rem) && !E.podeBloquear(rem)) f.push(`${esc(rem)} é um site conhecido, por isso não bloqueio o endereço inteiro.`);
    if (!label && r.sender && r.sender.lookalike) f.push("O remetente imita uma marca, por isso não entrou na lista de confiança.");
    if (nr && !nr.erro) {
      f.push(nr.percent === nota ? `A nota continua em ${nota}%.` : `A nota foi de ${nota}% para ${nr.percent}%.`);
      if (!label && nr.percent >= 25) f.push("Marcar como legítimo não apaga sinais fortes, como imitar uma marca ou pedir senha.");
      else if (label && nr.percent < 50) f.push("Um exemplo só pesa pouco: a nota sobe mais quando chegam outros parecidos.");
    }
    ensino = { label, antes, html: f.join(" ") };
    showPanel(nr); mostrarEm("tmsg");
  }
  function desfazerEnsino() {
    if (!ensino || !ensino.antes) return;
    treino = ensino.antes; ensino = null; salvarTreino();
    const nr = analyze(!!(last && last.selecao)) || last;
    ensino = { html: "<b>Desfeito.</b> O exemplo e os endereços saíram do treino." + (nr && !nr.erro ? ` A nota voltou para ${nr.percent}%.` : "") };
    showPanel(nr); const b = sh.getElementById("t1"); if (b) b.focus({ preventScroll: true }); mostrarEm("tmsg");
  }
  function ensinar(r, label, t = textoTreino(r)) {
    treino.exemplos = treino.exemplos.filter(x => x[0] !== t);
    treino.exemplos.push([t, label, label ? "Marcado por você como golpe" : "Marcado por você como legítimo", null, { quando: hoje(), remetente: !faltas(r).includes("cabecalho") && r.sender && r.sender.email ? E.chavePerfil(r.sender.email) : "", assunto: anon(r.subject || "").slice(0, 120), antes: r.percent }]);
    const tira = (l, c) => l.filter(x => x.chave !== c);
    const feitos = [];
    const marcar = (alvo, motivo) => { const c = E.chavePerfil(alvo); if (!c) return;
      if (label && !E.podeBloquear(c)) return;
      treino.confiaveis = tira(treino.confiaveis, c); treino.bloqueados = tira(treino.bloqueados, c);
      if (label) treino.bloqueados.unshift({ chave: c, motivo, quando: hoje(), origem: "Era golpe (extensão)" });
      else treino.confiaveis.unshift({ chave: c, nome: (r.sender && r.sender.display) || "", quando: hoje(), origem: "Era legítimo (extensão)" });
      feitos.push(c); };
    const rem = !faltas(r).includes("cabecalho") && r.sender && r.sender.email; // remetente sem confirmar não entra em lista nenhuma
    if (rem && !(label === 0 && r.sender.lookalike)) marcar(rem, "Remetente de um e-mail que você marcou como golpe");
    // Só o link com sinal forte: o golpista costuma citar sites honestos de terceiros, que não podem ser bloqueados
    if (label) (r.urls || []).forEach(u => { if (u.host && !u.official && !u.rank && (u.flags || []).some(f => f.sev === "critical" || f.sev === "high")) marcar(u.host, "Site de um link suspeito num e-mail que você marcou como golpe"); });
    salvarTreino();
    return [...new Set(feitos)];
  }
  function exportarTreino() {
    const data = { app: "ISCA", tipo: "treino-pessoal", versao: 2, exportado: hoje(), confiaveis: treino.confiaveis, bloqueados: treino.bloqueados, exemplos: treino.exemplos };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
    a.download = `isca-treino-${data.exportado}.json`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  // Confere o arquivo inteiro antes de mexer no treino: ou entra tudo, ou nada
  async function importarTreino(file) {
    if (file.size > TETO.arquivo) throw new Error("o arquivo passa de 1 MB");
    const cru = await file.text();
    if (cru.length > TETO.arquivo) throw new Error("o arquivo passa de 1 MB");
    let d; try { d = JSON.parse(cru); } catch { throw new Error("o arquivo está danificado"); }
    if (!d || d.app !== "ISCA" || !(d.exemplos || d.confiaveis || d.bloqueados)) throw new Error("não é um treino do ISCA");
    for (const c of ["exemplos", "confiaveis", "bloqueados"]) if (d[c] != null && !Array.isArray(d[c])) throw new Error("o arquivo está danificado");
    const ex = d.exemplos || [], conf = d.confiaveis || [], bloq = d.bloqueados || [];
    if (ex.length > TETO.exemplos) throw new Error("tem mais de " + TETO.exemplos + " exemplos");
    if (conf.length > TETO.enderecos || bloq.length > TETO.enderecos) throw new Error("tem mais de " + TETO.enderecos + " endereços");
    if (!ex.every(x => Array.isArray(x) && typeof x[0] === "string" && (x[1] === 0 || x[1] === 1))) throw new Error("há exemplos danificados");
    if (ex.some(x => x[0].length > TETO.letras)) throw new Error("há exemplos com mais de " + TETO.letras + " letras");
    const chaves = l => l.map(x => { const v = x && typeof x === "object" ? x.chave : x; if (typeof v !== "string" || v.length > 320) throw new Error("há endereços danificados"); return [E.chavePerfil(v), x]; });
    const curto = (v, n) => typeof v === "string" ? v.slice(0, n) : "";
    const junta = (a, b) => { const m = new Map(a.map(x => [x.chave, x])); b.forEach(([c, x]) => { if (c && !m.has(c)) m.set(c, { chave: c, nome: curto(x.nome, 120), motivo: curto(x.motivo, 200), quando: curto(x.quando, 10), origem: curto(x.origem, 60) }); }); return [...m.values()].slice(0, TETO.enderecos); };
    const nConf = chaves(conf), nBloq = chaves(bloq).filter(([c]) => E.podeBloquear(c));
    const ja = new Set(treino.exemplos.map(x => x[0])), novos = [];
    ex.forEach(x => { const t = anon(x[0]), m = x[4] && typeof x[4] === "object" ? x[4] : {}; if (ja.has(t)) return; ja.add(t); novos.push([t, x[1], curto(x[2], 200), null, { quando: curto(m.quando, 10), remetente: curto(m.remetente, 320), assunto: anon(curto(m.assunto, 120)), antes: Number.isFinite(m.antes) ? m.antes : null }]); });
    treino = { confiaveis: junta(treino.confiaveis, nConf), bloqueados: junta(treino.bloqueados, nBloq), exemplos: treino.exemplos.concat(novos).slice(-TETO.exemplos) };
    salvarTreino();
  }
  if (temChrome) {
    chrome.storage.local.get(["ameacas", "avisoHover", "treino"], d => {
      d = d || {};
      try { if (d.treino) aplicarTreino(d.treino); } catch { avisoTreino = "Não consegui ler o treino guardado neste navegador."; }
      try { aplicarLista(d.ameacas); } catch { lista = null; }
      avisoHover = !!d.avisoHover;
    });
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== "local") return;
      if (ch.ameacas && ch.ameacas.newValue) try { aplicarLista(ch.ameacas.newValue); } catch { /* fica a anterior */ }
      if (ch.avisoHover) avisoHover = !!ch.avisoHover.newValue;
      if (ch.treino && !(ch.treino.newValue && ch.treino.newValue.aba === estaAba)) { treinoNovo = ch.treino.newValue || {}; if (!document.hidden) setTimeout(aplicarPendente, 0); }
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) aplicarPendente(); });
  }
  // Um erro nunca pode deixar a nota anterior na tela nem parecer "seguro"
  const ERRO = { erro: true }, SEM_TEXTO = { erro: true, semTexto: true }, CINZA = "#9fb0cc";
  const FALTOU = {
    corpo: "O e-mail é longo demais ou veio cortado: não li tudo. Abra a mensagem inteira.",
    links: "Há links demais: não li todos.",
    tipo: "Há um link que abre um programa do computador, não um site. Não clique.",
    vazio: "Não achei nada escrito neste e-mail para analisar.",
    imagem: "Quase tudo está dentro de uma imagem, e aqui eu não leio imagens. Mande o print no site do ISCA.",
    conversa: "Há muitas mensagens abertas nesta conversa: não li todas.",
    cabecalho: "Não consegui confirmar o endereço de quem enviou. Confira você.",
    anexo: "Quase tudo deve estar no anexo, e eu não li os anexos.",
    erro: "Uma parte deu erro e ficou sem ler."
  };
  const faltas = r => (r && r.falta) || [];
  // Com partes sem ler, "baixo" não fica verde: não é um sinal de que está tudo bem
  const corDe = r => faltas(r).length && r.level.id === "low" ? CINZA : COLORS[r.level.id];
  function pintar(r) {
    const n = $("fab-p");
    if (!r || r.erro) {
      n.textContent = ""; n.classList.add("hidden"); $("fab").style.setProperty("--c", CINZA);
      $("fab-t").textContent = !r ? "Analisar e-mail" : r.semTexto ? "O texto não carregou" : "Não deu para analisar";
      return;
    }
    $("fab").style.setProperty("--c", corDe(r));
    n.textContent = r.percent + "%" + (faltas(r).length ? " ?" : ""); n.classList.remove("hidden");
    $("fab-t").textContent = (r.selecao ? "ISCA · texto selecionado · " : "ISCA · ") + r.level.label;
  }
  function analisarUma(d) {
    let pior = null;
    for (const input of entradas(d)) {
      // O motor conhece menos avisos que a tela: "vazio" e "tipo" também contam como leitura incompleta para ele
      const meus = input.incompleto;
      input.incompleto = [...new Set(meus.map(x => x === "vazio" ? "corpo" : x === "tipo" ? "links" : x))];
      const r = E.analyze(input);
      if (!r || !r.level || !COLORS[r.level.id] || !Number.isFinite(r.percent)) throw new Error("resultado inválido");
      const meta = r.meta || {};
      r.falta = [...new Set([...meus, ...(Array.isArray(meta.incompleto) ? meta.incompleto.filter(x => !input.incompleto.includes(x)) : []), ...(meta.cortado ? ["corpo"] : [])])].filter(x => FALTOU[x]);
      r.selecao = !!d.selecao; r.de = d.nome || ""; r.temAnexo = input.attachments.length > 0; r.verificado = !!input.senderVerified;
      // Anúncio da caixa de entrada: não tem remetente, tem anunciante
      r.anuncio = !!(d.anuncio || input.anuncio); r.anunciante = String(d.anunciante || input.anunciante || ""); r.site = String(d.site || input.site || "");
      if (!pior || r.percent > pior.r.percent) pior = { r, input };
    }
    return pior;
  }
  function analyze(useSelection) {
    lendo = null;
    try {
      let lote = useSelection ? [] : mensagensAbertas();
      if (!lote.length) lote = [readSelection()].filter(Boolean);
      if (!lote.length) { if (!useSelection) { last = null; lastInput = null; pintar(null); } return null; }
      // Conversa: cada mensagem aberta com o seu próprio remetente; vale a pior nota
      let pior = null, falhas = 0; const falta = new Set();
      sobraLinks = MAX_LINKS; sobraSites = Infinity;
      const ini = performance.now();
      for (const d of lote.slice().reverse()) {
        // Mensagens enormes: depois de 2 s as mais antigas ficam sem ler, com aviso, para não travar a página
        if (pior && performance.now() - ini > 2000) { falta.add("conversa"); break; }
        try { const x = analisarUma(d); x.r.falta.forEach(f => falta.add(f)); if (!pior || x.r.percent > pior.r.percent) pior = x; }
        catch { falhas++; }
      }
      // Uma mensagem falhou: só mostra número se o resto já é alerta
      if (!pior || (falhas && pior.r.percent < 50)) throw new Error("sem leitura");
      if (falhas) falta.add("erro");
      pior.r.falta = [...falta]; pior.r.lidas = lote.length;
      last = pior.r; lastInput = pior.input;
      // Nada do corpo chegou e o cabeçalho não acusa ninguém: um número baixo pareceria "pode confiar"
      if (last.percent < 25 && !last.selecao && !last.anuncio && !last.temAnexo && (last.falta.includes("vazio") || lote.every(d => !d.bodyEl))) { last = SEM_TEXTO; lastInput = null; }
    } catch { last = ERRO; lastInput = null; }
    pintar(last);
    return last;
  }

  // O corpo ainda está chegando: abrir o painel mostra "Lendo", não um erro (rodar desiste em 4 s)
  function aindaLendo() { try { return !!lendo && carregando(); } catch { return false; } }
  // Abrir o painel no mesmo e-mail não lê tudo de novo ("Analisar de novo" lê)
  function atual() {
    try { if (last && !last.erro && !last.selecao && !lendo && lastKey) { const m = mensagensAbertas(); if (m.length && chaveTela(m) === lastKey) return last; } } catch { /* lê de novo */ }
    return analyze(false);
  }

  /* ---------------------------- Aba "Link" ---------------------------- */
  let tab = "email", linkTxt = "", linkRes = null, daLista = null, rolagemLista = 0; // daLista: número do link da lista que está aberto
  // O que a pessoa abriu neste e-mail continua aberto quando o painel é redesenhado
  const abertos = new Set();
  const cortar = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t; };
  // A mesma régua para o mesmo link em todas as telas: cor e palavra saem da nota dele
  const nivelDe = n => n >= 75 ? ["extreme", "extremo"] : n >= 50 ? ["high", "alto"] : n >= 25 ? ["med", "médio"] : ["low", "baixo"];
  const reguaLink = n => `<i class="n-${nivelDe(n)[0]}">${n >= 25 ? "risco " + nivelDe(n)[1] + " " : ""}${n}%</i>`;
  // Imitar uma marca é o motivo principal: vem antes de tamanho do link e palavras de isca
  const IMITA = /imita|finge|mostra (?:um|outro) site|nome do site.*marca|Marca citada|na frente de outro domínio/i;
  const ICON = { ok: ["✓", "#22d39a"], warn: ["!", "#fbbf24"], bad: ["✕", "#ff3d6e"], unk: ["?", "#9fb0cc"] };
  // Topo fixo; só o miolo rola
  const moldura = html => `<div class="cab"><div class="tabs" role="tablist" aria-label="ISCA">
      <button class="tab" type="button" role="tab" data-tab="email" aria-controls="miolo" aria-selected="${tab === "email"}">E-mail aberto</button>
      <button class="tab" type="button" role="tab" data-tab="link" aria-controls="miolo" aria-selected="${tab === "link"}">Conferir link</button></div>
      <button class="x" id="x" type="button" aria-label="Fechar">×</button></div>
      <div class="miolo" id="miolo" role="tabpanel" aria-label="${tab === "link" ? "Conferir link" : "E-mail aberto"}">${html}</div>`;
  // Recolhível: o botão avisa ao leitor de tela se está aberto. "depois" põe o botão embaixo do conteúdo (listas com "Ver mais")
  let nDob = 0;
  function dobra(id, fechado, aberto, html, depois) {
    const alvo = "d" + (++nDob), sim = abertos.has(id);
    const b = `<button class="dob" type="button" id="${id}" data-dob="${alvo}" data-f="${esc(fechado)}" data-a="${esc(aberto)}" aria-expanded="${sim}" aria-controls="${alvo}">${esc(sim ? aberto : fechado)}</button>`;
    const c = `<div class="mais${sim ? "" : " hidden"}" id="${alvo}">${html}</div>`;
    return depois ? c + b : b + c;
  }
  const plural = (n, um, varios) => n + " " + (n === 1 ? um : varios);
  // Links do e-mail aberto, para conferir com um clique em vez de copiar e colar: até 8, os de maior risco na frente.
  // "todos" traz a lista inteira, com a leitura de cada link (res) e quantas vezes ele aparece (n).
  // A lista traz "total" (quantos links diferentes há) e cada item traz "score" (null = não deu tempo de medir) e "aviso".
  // Dois links da mesma página só viram um quando a nota também é igual: o que muda depois do "?" pode levar ao golpe.
  const listas = new WeakMap(); // uma lista por análise
  function linksDoEmail() {
    if (!lastInput || !lastInput.anchors) return Object.assign([], { total: 0, todos: [] });
    if (listas.has(lastInput)) return listas.get(lastInput);
    const vistos = new Map(), l = [], ini = performance.now(), ctx = ctxLink();
    for (const a of lastInput.anchors) {
      const href = destino(a.href);
      let u; try { u = new URL(href); } catch { continue; }
      const web = /^https?:$/.test(u.protocol);
      let score = web ? null : 90, fim = "", res = null;
      if (performance.now() - ini < 1000) try { const r = notaLink(a.href, ctx); if (r && !r.error) { res = r; score = r.score; fim = r.destinoFinal || ""; } } catch { /* fica sem nota */ }
      const chave = web ? [u.host + u.pathname.replace(/\/+$/, ""), score === null ? u.search : score, fim].join("\n") : href;
      const text = cortar(a.text, 60), igual = vistos.get(chave);
      if (igual) { igual.n++; if (!igual.text) igual.text = text; continue; } // foto e botão com o mesmo link: fica o nome do botão
      l.push({ href: a.href, destino: href, res, n: 1, host: web ? u.hostname : "não é um site", text, score,
        aviso: !web ? "Não é um site: roda um comando ou abre um arquivo. Não clique." : semSaberDestino(a.href) ? "Passa por um anúncio do Google: o endereço não diz para onde leva." : "" });
      vistos.set(chave, l[l.length - 1]);
    }
    // Sem nota fica depois dos alertas e antes dos tranquilos
    const peso = x => x.score === null || x.aviso && x.score < 24.5 ? 24.5 : x.score;
    const out = Object.assign(l.sort((x, y) => peso(y) - peso(x)).slice(0, 8), { total: l.length, todos: l });
    listas.set(lastInput, out);
    return out;
  }
  const idades = {}; // resultados da consulta de idade (só desta aba; o background guarda 24 h)
  const ctxLink = () => Object.assign({ idades }, lastInput ? { sender: lastInput.sender, verified: lastInput.senderVerified, anchors: lastInput.anchors } : {});
  function consultarIdade(dominio) {
    if (!temChrome || !chrome.runtime || !chrome.runtime.sendMessage) { idades[dominio] = { erro: "Consulta indisponível aqui." }; conferir(linkTxt, daLista); return; }
    idades[dominio] = { carregando: true }; showPanel(last);
    // Extensão atualizada com o e-mail aberto: o pedido dá erro na hora, e sem isto a tela ficava em "Consultando…" para sempre
    try {
      chrome.runtime.sendMessage({ tipo: "idade", dominio }, res => {
        idades[dominio] = res || { erro: "Sem resposta da extensão." };
        conferir(linkTxt, daLista);
      });
    } catch { idades[dominio] = { erro: "A extensão foi atualizada. Recarregue esta página e tente de novo." }; conferir(linkTxt, daLista); }
  }
  // Apaga o link e o resultado (botão ×, "Voltar aos links" e troca de e-mail)
  function limparLink() { linkTxt = ""; linkRes = null; daLista = null; }
  // i: número do link na lista do e-mail; sem ele, é texto colado, que pode ter um link, vários ou nenhum
  function conferir(txt, i = null) {
    const novo = txt !== linkTxt || !linkRes || i !== daLista;
    if (novo && i !== null && daLista === null && $("miolo")) rolagemLista = $("miolo").scrollTop;
    linkTxt = txt; daLista = i;
    linkRes = null; // se der erro no meio, não sobra a nota do link anterior
    try {
      linkRes = !linkTxt ? { error: "Cole um link primeiro." } : !K.links ? { error: "Detector de links indisponível." }
        : i !== null ? notaLink(linkTxt, ctxLink()) : K.links.conferirColado(linkTxt, ctxLink(), notaLink);
    } catch { linkRes = { error: "Não consegui analisar este link. Trate como suspeito e não abra." }; }
    showPanel(last);
    if (!novo) return;
    // O foco vai para a resposta: o leitor de tela lê, e ela fica à vista
    const m = $("miolo"), res = sh.getElementById(i !== null ? "voltar" : "lres"); if (res) res.focus({ preventScroll: true });
    if (m && res) m.scrollTop = i !== null ? 0 : res.offsetTop - m.offsetTop - 12;
  }
  function voltarAosLinks() {
    const i = daLista; limparLink(); showPanel(last);
    const m = $("miolo"), b = i !== null && sh.getElementById("lk" + i); if (m) m.scrollTop = rolagemLista;
    if (b) b.focus({ preventScroll: true }); else { const c = sh.getElementById("lk0") || sh.getElementById("lu"); if (c) c.focus({ preventScroll: true }); }
    verFoco();
  }
  // O que está com o foco nunca fica fora da parte que aparece
  function verFoco() {
    const m = $("miolo"), f = sh.activeElement; if (!m || !f || f === m || !m.contains(f)) return;
    const a = m.getBoundingClientRect(), b = f.getBoundingClientRect();
    if (b.top < a.top + 6) m.scrollTop -= a.top + 12 - b.top; else if (b.bottom > a.bottom - 6) m.scrollTop += Math.min(b.bottom - a.bottom + 12, b.top - a.top - 12);
  }
  function mostrarEm(id) { const m = $("miolo"), e = sh.getElementById(id); if (m && e) { m.scrollTop = e.offsetTop - m.offsetTop - m.clientHeight / 2; verFoco(); } }
  // Para onde o link leva (do clique ao destino), lido só no endereço
  function rotaHtml(r) {
    if (!r.rota || !r.rota.length) return r.destinoFinal ? `<div class="dest">Destino final: <code>${esc(r.destinoFinal)}</code></div>` : "";
    const cor = x => x == null ? "#7dd3fc" : x >= 50 ? "#f87171" : x >= 25 ? "#fbbf24" : "#4ade80";
    const nome = { inicio: "Você clica em", passa: "Passa por", escondido: "Destino escondido", fim: "Chega em" };
    // Link direto (clica e chega no mesmo site): o domínio já está escrito em cima, não repete
    const direto = r.rota.length === 2 && r.rota[0].host === r.rota[1].host;
    if (direto && !(r.preview && temChrome)) return "";
    return `<div class="sec">` + (direto ? "" : `<h4>Para onde este link leva</h4><ol class="rota">${r.rota.map((p, i) => `<li style="--c:${cor(i ? p.risco : null)}"><small>${nome[p.tipo]}</small><b>${esc(p.host)}</b>${p.dono && p.dono !== p.host ? `<span class="of"> · quem controla: ${esc(p.dono)}</span>` : ""}${p.risco != null && i ? `<span class="rk">${p.risco}%</span>` : ""}<div class="of">${esc(p.desc)}</div></li>`).join("")}</ol>`)
      + (r.preview && temChrome ? `<div class="row"><button class="b mini" type="button" id="previa">Ver a página sem abrir</button></div><p class="of">Abre uma aba do ISCA com uma foto do site. Lá você confirma antes: só o endereço do site sai, para o serviço que tira a foto.</p>` : "") + `</div>`;
  }
  const marcasHtml = m => !m ? "" : `<div class="dm">${m.parts.map(x => x.k === "ok" || x.k === "plain" ? esc(x.t) : x.k === "miss" ? `<mark class="sw">‸</mark>` : `<mark class="${x.k === "swap" || x.k === "real" ? "sw" : "ex"}" title="${esc(x.hint || "")}">${esc(x.t)}</mark>`).join("")} <span class="of">≠ ${esc(m.official)}</span></div>`;
  const alertasDe = r => r.items.filter(i => i.state === "bad" || i.state === "warn").sort((a, b) => IMITA.test(b.title) - IMITA.test(a.title) || (b.state === "bad") - (a.state === "bad") || (b.pts || 0) - (a.pts || 0));
  // "ranking Tranco" não diz nada para quem não é da área
  const simples = t => String(t).replace(/^Domínio do remetente é muito acessado e estabelecido \(([^,()]+), top [\d.,]+ do ranking Tranco\)/, "$1 está entre os sites mais acessados do mundo").replace(/ \(Tranco #[\d.,]+\)/, "");
  function linkHtml() {
    const lks = linksDoEmail();
    // Sem nota medida, ou sem saber para onde vai, nunca aparece número baixo: pareceria seguro
    const notaDe = l => l.score >= 25 ? reguaLink(l.score) : l.aviso ? "" : l.score === null ? `<i>sem nota</i>` : reguaLink(l.score);
    const botao = (l, i) => `<button class="lk" type="button" id="lk${i}" data-lk="${i}" title="${esc(l.href.slice(0, 500))}"><b>${esc(l.text || "Imagem ou botão sem texto")}</b>${notaDe(l)}<span>${esc(l.host)}</span>${l.aviso ? `<em>${esc(l.aviso)}</em>` : ""}</button>`;
    const fora = lks.total - lks.length;
    const r = linkRes, volta = `<button class="dob volta" type="button" id="voltar">${lks.length ? "Voltar aos links" : "Conferir outro link"}</button>`;
    const form = titulo => `<h4><label for="lu">${titulo}</label></h4><div class="campo"><input class="url" id="lu" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://exemplo.com/login" value="${esc(linkTxt)}"><button class="limpa${linkTxt ? "" : " hidden"}" id="lx" type="button" title="Apagar o link" aria-label="Apagar o link">×</button></div>
      <div class="row" style="margin-top:8px"><button class="b pri" type="submit">Analisar link</button></div>`;
    const aberto = daLista !== null && lks[daLista];
    let out = r && aberto ? volta + `<h4 class="quebra" style="margin-top:6px">${esc(aberto.text || "Imagem ou botão sem texto")}</h4>`
      : r ? (lks.length ? volta : "") + `<form id="lf">${form(r.error ? "Cole um link para conferir" : "Link conferido")}</form>`
      : (lks.length ? `<h4>Links d${esteItem()}</h4>${lks.slice(0, 4).map(botao).join("")}${lks.length > 4 ? dobra("mlk", "Ver mais " + (lks.length - 4), "Ver menos", lks.slice(4).map((l, i) => botao(l, i + 4)).join(""), true) : ""}${fora > 0 ? `<p class="of nt">Mais ${plural(fora, "link ficou", "links ficaram")} de fora desta lista, que começa pelos de maior risco.</p>${last && !last.erro && (last.urls || []).length ? `<button class="dob ir" type="button" id="porsite">Ver os links por site</button>` : ""}` : ""}` : "")
      + `<form id="lf"${lks.length ? ` class="sec"` : ""}>${form(lks.length ? "Ou cole outro link" : "Cole um link para conferir")}
      <p class="of" style="margin-top:8px">Pode colar a mensagem inteira: eu acho os links nela. O ISCA só lê o endereço, não abre o site nem envia o link.</p></form>`;
    if (r && r.error) out += `<div class="falta" id="lres" role="status" tabindex="-1">${esc(r.error)}</div>`;
    else if (r) {
      const c = COLORS[r.level.id];
      const item = i => {
        const [ch, col] = ICON[i.state] || ICON.unk;
        let desc = i.desc, extra = "";
        // Idade do domínio: só é consultada se você clicar (vai apenas o nome do domínio)
        if (i.title === "Idade do domínio" && i.state === "unk" && r.idadeConsultavel) {
          const st = idades[r.icann] || {};
          desc = st.carregando ? `Consultando ${r.icann}…` : (st.erro ? st.erro + " " : "") + "Site recém-criado é típico de golpe. Descobrir a data exige perguntar ao registro do domínio.";
          extra = st.carregando ? "" : `<div class="row"><button class="b mini" type="button" id="idade" data-dom="${esc(r.icann)}">Consultar idade de ${esc(r.icann)}</button></div><div class="of">Envia só “${esc(r.icann)}” para ${/\.br$/.test(r.icann) ? "rdap.registro.br" : "rdap.org"}. Nada do e-mail sai do computador.</div>`;
        } else if (i.title === "Idade do domínio" && i.state === "unk" && /hospedagem/.test(i.desc || "")) desc = "Este endereço fica dentro de um serviço de hospedagem: a idade do serviço não diz nada sobre a página.";
        return `<div class="it"><span class="ic" style="background:${col}" aria-hidden="true">${ch}</span><div><b>${esc(i.title)}</b>${desc ? `<div class="of">${esc(simples(desc))}</div>` : ""}${extra}</div></div>`;
      };
      const grupo = (t, l) => l.length ? `<div class="sec"><h4>${t}</h4>${l.map(item).join("")}</div>` : "";
      const bons = r.items.filter(i => i.state === "ok");
      const its = grupo("Alertas", alertasDe(r))
        + grupo("Não deu para confirmar", r.items.filter(i => i.state === "unk"))
        + (bons.length ? `<div class="sec">${dobra("mok", "Verificações aprovadas (" + bons.length + ")", "Verificações aprovadas (" + bons.length + ")", bons.map(item).join(""))}</div>` : "");
      const frase = r.score >= 75 ? "Tem cara de golpe. Não abra e não digite nada nele." : r.score >= 50 ? "Arriscado. É melhor entrar pelo app ou digitar o site oficial." : r.score >= 25 ? "Há sinais que pedem cuidado. Confira o domínio antes de abrir." : "Sem sinais de golpe no endereço. Mesmo assim, desconfie se pedirem senha, Pix ou dados.";
      const cam = r.u.defanged && String(r.u.defanged), so = String(linkTxt).trim() === r.raw || aberto;
      out += `<div class="${aberto ? "" : "sec"}" id="lres" tabindex="-1" style="--c:${c}">${r.colado && r.colado.total > 1 ? `<p style="margin-bottom:10px">${esc(K.links.fraseColado(r.colado))}</p>` : ""}<div class="nota"><span class="big">${r.score}%</span><div><span class="lv">Risco ${esc(r.level.label.toLowerCase())}</span><span class="of">risco do link</span></div></div>
        <p class="frase">${esc(frase)}</p>
        ${r.u.marks ? marcasHtml(r.u.marks) : `<p class="of quebra" style="margin-top:8px">Domínio: <b>${esc(r.u.display || r.u.host)}</b></p>`}${cam && !so ? `<p class="of quebra" style="margin-top:6px">Link que conferi: <code>${esc(cam.slice(0, 200))}${cam.length > 200 ? "…" : ""}</code></p>` : ""}</div>
        ${rotaHtml(r)}
        ${its}`;
    }
    const quando = lista && lista.em ? new Date(lista.em).toLocaleDateString("pt-BR") : "";
    return out + `<label class="opt"><input type="checkbox" id="hov"${avisoHover ? " checked" : ""}${temChrome ? "" : " disabled"}> Mostrar a nota de cada link quando eu passar o mouse</label>
      <p class="of foot">Nada do e-mail é enviado.${quando ? ` Lista pública de golpes (${esc(lista.fonte)}): ${lista.urls.length} endereços, baixada em ${quando}.` : temChrome ? " A lista pública de golpes ainda não foi baixada." : ""}</p>`;
  }
  function bindLink() {
    const v = sh.getElementById("voltar"); if (v) v.onclick = voltarAosLinks;
    const bi = sh.getElementById("idade"); if (bi) bi.onclick = () => consultarIdade(bi.dataset.dom);
    const bp = sh.getElementById("previa"); if (bp && linkRes && linkRes.preview) bp.onclick = () => { try { chrome.runtime.sendMessage({ tipo: "previa", url: linkRes.preview }); } catch { /* extensão recarregada: recarregue a página */ } };
    const hv = sh.getElementById("hov"); if (hv) hv.onchange = () => { avisoHover = hv.checked; if (temChrome) chrome.storage.local.set({ avisoHover }); };
    const f = sh.getElementById("lf"), u = sh.getElementById("lu");
    if (!f) return;
    // O Gmail/Outlook têm atalhos de teclado: as teclas digitadas aqui não podem vazar para a página
    ["keydown", "keypress", "keyup"].forEach(ev => u.addEventListener(ev, e => { e.stopPropagation(); if (ev === "keydown" && e.key === "Escape") { e.preventDefault(); fecharPainel(true); } }));
    const lx = sh.getElementById("lx");
    u.addEventListener("input", () => { linkTxt = u.value; lx.classList.toggle("hidden", !linkTxt); });
    lx.onclick = () => { limparLink(); abertos.delete("mok"); showPanel(last); const nu = sh.getElementById("lu"); if (nu) nu.focus(); };
    f.addEventListener("submit", e => {
      e.preventDefault(); conferir(u.value.trim());
    });
    const lks = linksDoEmail();
    sh.querySelectorAll("[data-lk]").forEach(b => b.onclick = () => conferir(lks[+b.dataset.lk].href, +b.dataset.lk));
  }

  /* ------------------------- Aba "E-mail aberto" ------------------------- */
  const DESENHO_SELO = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1d8bff" d="M12 1.5l2.7 2 3.3-.2 1 3.2 2.8 1.8-1.1 3.2 1.1 3.2-2.8 1.8-1 3.2-3.3-.2-2.7 2-2.7-2-3.3.2-1-3.2-2.8-1.8 1.1-3.2-1.1-3.2 2.8-1.8 1-3.2 3.3.2z"></path><path fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d="M7.8 11.8l2.9 2.9 5.5-5.8"></path></svg>`;
  const esteItem = () => anuncioNaTela ? "este anúncio" : "este e-mail";
  // O nome é escrito por quem envia: não pode imitar o selo daqui
  const nomeLimpo = n => { const t = String(n || "").replace(/[\u2705\u2611\u2713\u2714\u{1F535}\u{1F6E1}\uFE0F]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60); return /verificad|verified|confirmad|selo/i.test(t) ? "" : t; };
  function remetenteHtml(r) {
    const s = r.sender || {}, duvida = faltas(r).includes("cabecalho");
    if (r.anuncio) return `<div class="quem quebra"><b>Anúncio do ${isGmail ? "Gmail" : "Outlook"}${r.anunciante ? " · " + esc(cortar(r.anunciante, 80)) : ""}</b>${r.site ? `<div class="of">Site: ${esc(cortar(r.site, 120))}</div>` : ""}
      <p class="of" style="margin-top:6px">É propaganda paga para aparecer na sua caixa de entrada, não um e-mail enviado a você.</p></div>`;
    if (r.selecao) return `<p class="of nt">Só li o texto que você selecionou.</p>`;
    const nome = nomeLimpo(s.display);
    const end = s.email ? `<b>${esc(cortar(s.email, 160))}</b>` : `<b>Remetente não identificado</b>`;
    const selo = temSelo(r);
    return `<div class="quem quebra">${end}${nome && nome !== s.email ? `<div class="of">Nome que aparece: ${esc(nome)}</div>` : ""}${duvida && s.email ? `<div class="of">Endereço não confirmado</div>` : ""}${marcasHtml(s.marks)}${s.marks && s.marks.notes.length ? `<div class="of">${esc(s.marks.notes.slice(0, 2).join(" · "))}</div>` : ""}
      ${selo ? `<div class="selo">${DESENHO_SELO}<div><b>Remetente verificado</b>Selo azul do ${isGmail ? "Gmail" : "Outlook"}. Confirma quem enviou, não o que está escrito.</div></div>` : ""}</div>`;
  }
  const temSelo = r => !!(r.verificado && r.sender && r.sender.domain && !r.sender.lookalike && !faltas(r).includes("cabecalho"));
  const semResposta = r => /^(?:no|n[aã]o)[-_.]?(?:reply|respond\w*)|^do[-_.]?not[-_.]?reply|^(?:mailer|notifica|notification|bounce)/i.test((r.sender && r.sender.email) || "");
  // Frase curta. O motor escreve tudo numa linha só; aqui o que já aparece em outra parte do painel sai
  const ACAO = / (Não (?:pague nem transfira|ligue para o número|abra o anexo|clique, não pague)[^.]*\.)$/;
  function fraseDe(r) {
    const h = String(r.headline || "");
    if (faltas(r).length && r.level.id === "low") return "Não achei sinais no que consegui ler, mas faltou uma parte. Não tome como seguro.";
    if (/^Sem sinais fortes de golpe/.test(h)) {
      const ini = (r.signals || []).length ? "Sem sinais fortes de golpe." : "Sem sinais de golpe.";
      return ini + (r.anuncio ? " Se for comprar, confira o endereço do site antes." : temSelo(r) ? ` O ${isGmail ? "Gmail" : "Outlook"} confirmou que veio de ${r.sender.domain}.`
        : r.selecao ? "" : (r.urls || []).length || semResposta(r) ? " Na dúvida, abra o app ou o site oficial." : " Na dúvida, confirme com quem mandou.");
    }
    if (r.level.id === "med") return h.replace(/^Suspeito \(.*\)\. (?=Confirme)/, "Tem sinais que pedem cuidado. ");
    return r.level.id === "low" ? h : h.replace(ACAO, "").replace(/^Provável golpe: Phishing enganoso \/ em massa\./, "Provável golpe: parece com mensagens enviadas em massa para enganar.").replace(/^(Provável golpe: [^.(]+?) \([^)]*\)\./, "$1.");
  }
  function passosHtml(r) {
    if (r.level.id !== "high" && r.level.id !== "extreme") return "";
    const m = ACAO.exec(String(r.headline || "")), imp = (r.impersonated || [])[0], l = [(m && m[1]) || "Não clique, não pague e não informe dados."];
    if (imp && imp.name && imp.site) l.push(`Quer conferir? Abra o app oficial (${imp.name}) ou digite ${imp.site} no navegador.`);
    if (r.anuncio) l.push("Denuncie o anúncio no menu dele, dentro do e-mail.");
    else if (!r.selecao) l.push(isGmail ? "Denuncie: nos três pontinhos ao lado de Responder, escolha “Denunciar phishing”." : "Denuncie: use o botão “Denunciar” do Outlook e escolha “Phishing”.");
    l.push("Já clicou e digitou algo? Troque a senha no site oficial e avise o seu banco.");
    return `<div class="sec"><h4>O que fazer agora</h4><ol class="passos">${l.map(t => `<li>${esc(t)}</li>`).join("")}</ol></div>`;
  }
  // Só afirma que não achou pedido se o texto inteiro foi lido e nem toca no assunto
  function pedeHtml(r) {
    if (r.level.id !== "low" || faltas(r).length || r.anuncio) return "";
    if (r.feat && r.feat.avisoAuto === "codigo") return `<p class="nt">Traz um código. Ele é só seu: não passe para ninguém, nem por telefone.</p>`;
    if (r.temAnexo || (r.signals || []).length || /senha|c[oó]digo|\bpix\b|boleto|\bpag(?:a|ue|ar|amento)|fatura|cart[aã]o|\bcpf\b|\bdados\b|password|\bcode\b|\bpay|\bcard\b|contraseña|tarjeta/i.test((r.subject || "") + "\n" + semLinks(r.content))) return "";
    return `<p class="nt">Não fala em senha, código nem pagamento.</p>`;
  }
  // "Motivo (explicação)" ou "Motivo: explicação": a primeira parte vem em destaque e o resto embaixo, menor
  const PESO_COR = { critical: "#ff3d6e", high: "#fb7a3c", med: "#fbbf24" };
  const ehLink = t => /:\/\/|\[\.\]|^\S+\.[a-z]{2,}(?:[/?#]\S*)?$/i.test(t);
  const ordemSinais = l => l.slice().sort((a, b) => ((PESO_COR[b.sev] ? 1 : 0) && IMITA.test(b.label)) - ((PESO_COR[a.sev] ? 1 : 0) && IMITA.test(a.label)));
  function motivo(s) {
    const lab = String(s.label), m = /^(.{12,}?)(?: — |: | \()(.{12,}?)\)?$/.exec(lab);
    const trecho = s.matches && s.matches[0] ? String(s.matches[0]).trim() : "";
    const sub = [m ? m[2].charAt(0).toUpperCase() + m[2].slice(1) : "", /[\p{L}\p{N}]/u.test(trecho) && !ehLink(trecho) && !lab.includes(trecho) ? /^fonte:/i.test(trecho) ? trecho.slice(0, 90) : "“" + trecho.slice(0, 60) + (trecho.length > 60 ? "…" : "") + "”" : ""].filter(Boolean).join(" · ");
    return `<li style="--p:${PESO_COR[s.sev] || "#9fb0cc"}">${esc(m ? m[1] : lab)}${sub ? `<span class="of">${esc(sub)}</span>` : ""}</li>`;
  }
  function motivosHtml(r) {
    const falta = faltas(r), baixo = r.level.id === "low";
    const sigs = ordemSinais(r.signals || []).map(motivo);
    // O selo já aparece junto do remetente
    const bons = falta.length ? [] : (r.trust || []).filter(t => !(r.verificado && /^Remetente verificado/.test(t))).map(t => `<li style="--p:#22d39a">${esc(simples(t))}</li>`);
    const fato = r.facts && r.facts[0] && r.facts[0].facts[0], dito = fato && !String(r.headline).includes(fato) ? `<p class="of nt"><b>Informação oficial:</b> ${esc(fato)}</p>` : "";
    const ul = l => l.length ? `<ul class="mot">${l.join("")}</ul>` : "";
    if (r.anuncio && baixo && !falta.length) return `<div class="sec"><h4>Por que esta nota</h4>${ul(sigs.slice(0, 3).concat(bons).concat(sigs.length ? [] : [`<li style="--p:#22d39a">Não achei no texto nem nos links nenhum sinal de golpe que eu conheça</li>`]))}${dito}</div>`;
    if (baixo) {
      const tudo = ul(sigs.concat(bons)) + dito;
      return tudo ? dobra("mmot", "Por que esta nota", "Por que esta nota", tudo) : "";
    }
    const resto = sigs.slice(3), n = resto.length + bons.length;
    if (!sigs.length && !n && !dito) return "";
    return `<div class="sec"><h4>Por que esta nota</h4>${ul(sigs.slice(0, 3))}${n ? sigs.length ? dobra("mmot", plural(n, "outro motivo", "outros motivos"), "Ver menos", ul(resto.concat(bons)), true) : ul(bons) : ""}${dito}</div>`;
  }
  // Links de verdade do e-mail (os que dá para clicar), juntados por site. Endereço só escrito no texto não é link e não entra.
  function sitesDe(r) {
    const s = r.sender || {}, dono = s.reg && !(s.provider && s.provider.free) && !faltas(r).includes("cabecalho") && !r.anuncio ? s.reg : "";
    const m = new Map();
    for (const l of r === last ? linksDoEmail().todos : []) {
      const u = l.res && l.res.u, web = l.host !== "não é um site";
      const reg = (u && u.reg) || (web && E.registeredDomain ? E.registeredDomain(l.host) : ""), nome = !web ? l.host : u && (u.freeHosting || u.deTerceiros) || !reg ? (u && u.display) || l.host : u && u.display && u.display !== u.host ? u.display : reg;
      let g = m.get(nome); if (!g) m.set(nome, g = { nome, n: 0, links: [], score: null, dono: !!dono && reg === dono, aviso: "" });
      g.n += l.n; g.links.push(l); if (l.score !== null) g.score = Math.max(g.score || 0, l.score); else g.sem = true;
      if (l.aviso) g.aviso = l.aviso;
    }
    const peso = g => g.score >= 25 ? g.score : g.aviso || g.sem ? 24 : 0;
    return [...m.values()].sort((a, b) => peso(b) - peso(a) || b.dono - a.dono || b.n - a.n);
  }
  function sitesHtml(r) {
    const l = sitesDe(r); if (!l.length) return "";
    const total = l.reduce((s, g) => s + g.n, 0), maior = l.slice().sort((a, b) => b.n - a.n)[0], fora = l.length - 1;
    const resumo = (faltas(r).includes("links") ? "Li só uma parte dos links. " : "") + (!fora ? maior.nome === "não é um site" ? (total === 1 ? "O único link não leva a um site." : "Nenhum link leva a um site.") : (total === 1 ? "O único link vai para " : `Os ${total} links vão para `) + maior.nome + "."
      : l.length === 2 && l.every(g => g.nome !== "não é um site") ? `${plural(maior.n, "link vai", "links vão")} para ${maior.nome} e ${total - maior.n} para ${l.find(g => g !== maior).nome}.`
      : `${plural(maior.n, "link vai", "links vão")} para ${maior.nome} e ${total - maior.n} para ${l.length === 2 ? "outro destino" : "outros " + fora + " destinos"}.`);
    const linha = (g, i) => {
      const pior = g.links.slice().sort((a, b) => (b.score || 0) - (a.score || 0))[0], u = pior.res && pior.res.u;
      const porque = pior.score >= 25 && pior.res ? alertasDe(pior.res).slice(0, 3) : [], alvo = "s" + i, id = "bs" + i, sim = abertos.has(id);
      const nota = g.score >= 25 ? reguaLink(g.score) : g.aviso ? "<i>destino desconhecido</i>" : g.dono ? "<i>site do remetente</i>" : `<i>${plural(g.n, "link", "links")}</i>`;
      return `<li><button class="site" type="button" id="${id}" data-dob="${alvo}" aria-expanded="${sim}" aria-controls="${alvo}"><b>${esc(cortar(g.nome, 120))}</b>${nota}</button>
        <div class="ender${sim ? "" : " hidden"}" id="${alvo}">${g.aviso ? `<p class="of">${esc(g.aviso)}</p>` : ""}${porque.map(t => `<p class="of">${esc(t.title)}.</p>`).join("")}${u && u.marks && pior.score >= 25 ? marcasHtml(u.marks) : ""}<ul>${g.links.slice(0, 5).map(x => `<li><code>${esc(cortar(x.destino.replace(/^http/i, "hxxp").replace(/^(javascript|data|blob|vbscript|file):/i, "$1[:]").replace(/\./g, "[.]"), 600))}</code></li>`).join("")}</ul>${g.links.length > 5 ? `<p class="of" style="margin-top:8px">E mais ${g.links.length - 5} neste site.</p>` : ""}</div></li>`;
    };
    const linhas = l.slice(0, 20).map(linha), emLista = x => `<ul class="sites">${x.join("")}</ul>`;
    const quieto = r.level.id === "low" && !(l[0].score >= 50);
    return `<div class="sec" id="sites"><h4>Para onde os links levam</h4><p class="quebra">${esc(resumo)}</p>${quieto ? dobra("msit", l.length === 1 ? "Ver endereços" : "Ver sites", l.length === 1 ? "Esconder endereços" : "Esconder sites", emLista(linhas))
      : emLista(linhas.slice(0, 3)) + (linhas.length > 3 ? dobra("msit", "Ver mais " + (linhas.length - 3), "Ver menos", emLista(linhas.slice(3)), true) : "")}</div>`;
  }
  let avisoNovo = "", avisoSel = "", avisoOpc = "";
  const selHtml = () => `<p id="selmsg" class="of" role="status">${esc(avisoSel)}</p>`;
  function emailHtml(r) {
    const falta = faltas(r), nLinks = linksDoEmail().length;
    const motivoFalta = f => r.anuncio && f === "cabecalho" ? "Anúncio não mostra o e-mail de quem envia. Confira o site antes de clicar." : FALTOU[f];
    return `<div class="nota"><span class="big">${r.percent}%${falta.length ? " ?" : ""}</span><div><span class="lv">Risco ${esc(r.level.label.toLowerCase())}</span><span class="of">chance de golpe</span></div></div>
      <p class="frase quebra">${esc(fraseDe(r))}</p>
      ${falta.length ? `<div class="falta"><b>${r.anuncio ? "A leitura deste anúncio ficou incompleta" : "O que não foi lido"}</b><ul>${falta.map(f => `<li>${esc(motivoFalta(f))}</li>`).join("")}</ul></div>` : ""}
      ${remetenteHtml(r)}
      ${r.lidas > 1 ? `<p class="of nt quebra">Li ${r.lidas} mensagens abertas desta conversa. A nota é da pior: mensagem de <b>${esc(cortar(r.de || "remetente não identificado", 80))}</b>.</p>` : ""}
      ${r.temAnexo && !falta.includes("anexo") ? `<p class="of nt">Tem anexo, e eu não abro anexos. Só abra se você esperava recebê-lo.</p>` : ""}
      ${r.simulation ? `<div class="sim" title="Encontrado o cabeçalho ${esc(r.simulation.cabecalho)}">Tem a marca de uma ferramenta de teste de conscientização. Se a sua empresa faz esses testes, provavelmente é um. Mesmo assim, trate como golpe: não clique e denuncie pelo botão de phishing. A chance não muda.</div>` : ""}
      ${pedeHtml(r)}
      ${passosHtml(r)}
      ${motivosHtml(r)}
      ${sitesHtml(r)}
      <div class="row sec">${nLinks ? `<button class="b pri" type="button" id="irlink">Conferir os links</button>` : ""}<button class="b" type="button" id="again">${r.selecao ? "Analisar o e-mail inteiro" : "Analisar de novo"}</button></div>
      <p id="anmsg" class="of" role="status">${esc(avisoNovo)}</p>
      <div class="ensina"><h4>Ensinar o ISCA</h4><p class="of">A nota está errada? Conte o que ${esteItem()} era.</p>
        <div class="row"><button class="b" type="button" id="t1">Era golpe</button><button class="b" type="button" id="t0">Era legítimo</button></div>
        <div id="tmsg" class="of quebra" role="status">${ensino ? ensino.html : esc(avisoTreino)}</div>${ensino && ensino.antes ? `<button class="dob ir" type="button" id="desfaz">Desfazer</button>` : ""}</div>
      <div class="opcoes">${dobra("mopc", "Mais opções", "Mais opções", `<div class="row"><button class="b" type="button" id="sel">Analisar só o texto selecionado</button></div>${selHtml()}
        <p class="of">Seu treino: ${treino.confiaveis.length} de confiança, ${plural(treino.bloqueados.length, "bloqueado", "bloqueados")} e ${plural(treino.exemplos.length, "exemplo", "exemplos")}. O arquivo é o mesmo do site do ISCA.</p>
        <div class="row"><button class="b" type="button" id="texp">Exportar treino</button><button class="b" type="button" id="timp">Importar treino</button></div><p id="opcmsg" class="of" role="status">${esc(avisoOpc)}</p>
        <p class="of">Tudo é analisado neste computador. O e-mail não é enviado a ninguém e só fica guardado aqui se você usar “Era golpe” ou “Era legítimo”. Para o laudo completo, abra o site do ISCA.</p>`)}</div>`;
  }

  let abaNaTela = "", notaNaTela = null;
  function showPanel(r) {
    // O painel é redesenhado inteiro: quem usa o teclado continua no mesmo botão em vez de voltar para o começo da página
    const f = sh.activeElement, id = f && f.id, aba = f && f.dataset && f.dataset.tab, dentro = f && f !== $("fab");
    const m = $("miolo"), rolado = m && abaNaTela === tab && notaNaTela === r ? m.scrollTop : 0;
    try { desenhar(r); }
    catch { const p = $("panel"); p.style.setProperty("--c", CINZA); p.innerHTML = `<div class="miolo"><p>Não consegui mostrar o resultado. Trate este e-mail como suspeito.</p></div>`; p.classList.remove("hidden"); }
    abaNaTela = tab; notaNaTela = r;
    $("fab").setAttribute("aria-expanded", "true");
    if (dentro) ((id && sh.getElementById(id)) || [...sh.querySelectorAll("[data-tab]")].find(b => b.dataset.tab === (aba || tab)) || $("panel")).focus({ preventScroll: true });
    if (rolado && $("miolo")) $("miolo").scrollTop = rolado;
    verFoco();
  }
  function fecharPainel(focoNoBotao) {
    $("panel").classList.add("hidden"); $("fab").setAttribute("aria-expanded", "false");
    if (focoNoBotao) $("fab").focus();
  }
  function desenhar(r) {
    const p = $("panel");
    if (tab === "link") {
      p.style.setProperty("--c", "#1688ff");
      p.innerHTML = moldura(linkHtml());
    } else if (lendo) {
      p.style.setProperty("--c", CINZA);
      p.innerHTML = moldura(`<div class="lendo"><p role="status">Lendo a mensagem…</p><div class="vaga" aria-hidden="true"></div><div class="vaga alta" aria-hidden="true"></div><div class="vaga" aria-hidden="true"></div></div>`);
    } else if (r && r.erro) {
      p.style.setProperty("--c", CINZA);
      p.innerHTML = moldura(`<div class="nota"><span class="big" aria-hidden="true">?</span><span class="lv">${r.semTexto ? "O texto não carregou" : "Não deu para conferir " + esteItem()}</span></div>
        <p class="frase">${r.semTexto ? "Não achei texto para ler, então não dou nota. Se o e-mail ainda está abrindo, espere e tente de novo. Se não mudar, só clique depois de confirmar com quem enviou." : `Trate como suspeito: ${anuncioNaTela ? "não clique. Se quiser o produto, digite o site da loja no navegador." : "não clique em nada até confirmar com quem enviou por outro caminho."}`}</p>
        ${anuncioNaTela ? remetenteHtml(Object.assign({ anuncio: true }, anuncioNaTela)) : ""}
        <div class="row sec"><button class="b pri" type="button" id="again">Tentar de novo</button><button class="b" type="button" id="sel">Analisar texto selecionado</button></div>${selHtml()}`);
    } else if (!r) {
      p.innerHTML = moldura(`<h4>Nenhum e-mail aberto</h4><p>Abra um e-mail e a nota aparece aqui sozinha.</p><p class="of">Recebeu um link por WhatsApp ou SMS? Confira antes de abrir.</p>
        <div class="row sec"><button class="b pri" type="button" id="irlink">Conferir um link</button></div>`);
    } else {
      p.style.setProperty("--c", corDe(r));
      p.innerHTML = moldura(emailHtml(r));
    }
    p.classList.remove("hidden");
    const x = sh.getElementById("x"); if (x) x.onclick = () => fecharPainel(true);
    const a = sh.getElementById("again"); if (a) a.onclick = () => {
      const antes = last && !last.erro && !last.selecao ? last.percent : null, n = analyze(false), d = new Date(), hora = String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
      avisoSel = ""; avisoNovo = !n || n.erro ? "" : `Analisei de novo às ${hora}. ` + (antes === null ? "" : antes === n.percent ? "A nota não mudou." : `A nota foi de ${antes}% para ${n.percent}%.`);
      showPanel(n);
    };
    const s = sh.getElementById("sel"); if (s) s.onclick = () => {
      const tem = readSelection(); avisoNovo = "";
      if (!tem) { const curto = String(window.getSelection() || "").trim(); avisoSel = curto ? "O trecho é curto demais. Selecione pelo menos uma frase." : "Selecione um trecho primeiro, com o mouse, no texto do e-mail."; showPanel(last); mostrarEm("selmsg"); return; }
      avisoSel = ""; ensino = null; showPanel(analyze(true)); if ($("miolo")) $("miolo").scrollTop = 0;
    };
    [0, 1].forEach(l => { const b = sh.getElementById("t" + l); if (b) b.onclick = () => ensinarNoPainel(l); });
    const df = sh.getElementById("desfaz"); if (df) df.onclick = desfazerEnsino;
    const te = sh.getElementById("texp"); if (te) te.onclick = e => { e.preventDefault(); exportarTreino(); };
    const ti = sh.getElementById("timp"); if (ti) ti.onclick = e => { e.preventDefault();
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try {
        const n = () => treino.exemplos.length + treino.confiaveis.length + treino.bloqueados.length, antes = n();
        await importarTreino(f); ensino = null; const mais = n() - antes, nr = analyze(false) || last;
        avisoOpc = mais > 0 ? `Treino importado: ${plural(mais, "item novo", "itens novos")}.` : "Treino importado. Tudo o que havia no arquivo já estava aqui.";
        abertos.add("mopc"); showPanel(nr); mostrarEm("opcmsg");
      } catch (err) { alert("ISCA: não consegui importar (" + err.message + ")."); } };
      inp.click(); };
    // Abre e fecha sem redesenhar: a rolagem e o foco ficam onde estão
    p.querySelectorAll("[data-dob]").forEach(b => b.onclick = () => {
      const alvo = sh.getElementById(b.dataset.dob), abrir = alvo.classList.contains("hidden");
      if (b.id) abertos[abrir ? "add" : "delete"](b.id);
      alvo.classList.toggle("hidden", !abrir); b.setAttribute("aria-expanded", String(abrir));
      if (b.dataset.f) b.textContent = abrir ? b.dataset.a : b.dataset.f;
    });
    const trocar = nova => { tab = nova; showPanel(tab === "email" && !aindaLendo() ? (atual() || last) : last); };
    const abas = [...p.querySelectorAll("[data-tab]")];
    abas.forEach(b => {
      b.onclick = () => trocar(b.dataset.tab);
      b.onkeydown = e => { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); const o = abas.find(y => y !== b); o.focus(); trocar(o.dataset.tab); const nova = [...sh.querySelectorAll("[data-tab]")].find(y => y.dataset.tab === tab); if (nova) nova.focus({ preventScroll: true }); } };
    });
    const ps = sh.getElementById("porsite"); if (ps) ps.onclick = () => {
      trocar("email");
      const b = sh.getElementById("msit"), m = $("miolo"), alvo = sh.getElementById("sites");
      if (b && b.getAttribute("aria-expanded") === "false") b.click();
      if (m && alvo) m.scrollTop = alvo.offsetTop - m.offsetTop - 12;
    };
    const il = sh.getElementById("irlink"); if (il) il.onclick = () => trocar("link");
    bindLink();
  }

  const dica = document.createElement("div");
  dica.className = "dica hidden"; dica.setAttribute("role", "tooltip");
  sh.appendChild(dica);
  const cacheHover = new Map();
  document.addEventListener("mouseover", e => {
    if (!avisoHover) return;
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || !(a.closest(SEL_CORPO) || corposLidos.some(c => c.contains(a)))) return;
    if (semDestino(a.getAttribute("href"))) { dica.classList.add("hidden"); return; }
    const href = destino(a.getAttribute("href"));
    dica.classList.add("hidden"); // se este link falhar, a % do anterior não fica na tela
    if (!cacheHover.has(href)) {
      let res = null; try { if (!lastInput) analyze(false); res = K.links ? notaLink(a.getAttribute("href"), ctxLink()) : null; } catch { res = null; }
      cacheHover.set(href, res);
    }
    const r = cacheHover.get(href);
    if (!r || r.error) return;
    // Mostra a % de TODO link do e-mail, em cima dele; os arriscados explicam o porquê
    const rc = a.getBoundingClientRect(), alerta = r.score >= 25 && r.items.filter(i => i.state === "bad" || i.state === "warn").sort((x, y) => (y.pts || 0) - (x.pts || 0))[0];
    const titulo = E.tituloLink(r.score, r.u && r.u.reescrito);
    dica.style.setProperty("--c", COLORS[r.level.id]);
    dica.innerHTML = `<b>ISCA ${r.score}% · ${titulo}</b><div>Leva a <code>${esc((r.score < 50 && r.destinoFinal) || r.u.display || r.u.host || r.u.url.slice(0, 40))}</code>${alerta ? " — " + esc(alerta.title) : ""}</div>`;
    dica.classList.remove("hidden");
    const h = dica.offsetHeight || 60;
    dica.style.left = Math.max(8, Math.min(innerWidth - 340, rc.left)) + "px";
    dica.style.top = (rc.top - h - 8 < 4 ? rc.bottom + 8 : rc.top - h - 8) + "px";
  }, true);
  document.addEventListener("mouseout", e => { if (e.target.closest && e.target.closest("a[href]")) dica.classList.add("hidden"); }, true);

  $("fab").addEventListener("click", () => {
    const p = $("panel");
    if (!p.classList.contains("hidden")) { fecharPainel(false); return; }
    showPanel(aindaLendo() ? null : atual() || analyze(true)); $("panel").focus(); // o foco entra no painel: Esc fecha logo de cara
  });
  // Esc fecha o painel (só quando a pessoa está nele: na página, o Esc continua sendo do Gmail ou do Outlook)
  $("panel").addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fecharPainel(true); } });
  // No Mac, Alt+Shift+I escreve outro sinal: vale também a posição da tecla
  document.addEventListener("keydown", e => { if (e.altKey && e.shiftKey && (e.key === "I" || e.key === "i" || e.code === "KeyI")) { e.preventDefault(); $("fab").click(); } });

  // Análise automática quando um e-mail é aberto (só mostra a % no botão)
  let t = null, tMax = null, ultimoEmail = "", ultimaCara = "", espera = null, mudou = false;
  const painelAberto = () => !$("panel").classList.contains("hidden");
  // Conferência rápida, sem ler o texto: mudou a mensagem na tela? Então o número antigo sai NA HORA.
  const nums = new WeakMap(); let nNums = 0;
  const numDe = el => { if (!nums.has(el)) nums.set(el, ++nNums); return nums.get(el); };
  const caraDe = b => numDe(b) + ":" + (b.textContent || "").length + ":" + soma(enderecos(b));
  const NADA = "|"; // nenhum e-mail aberto
  function cara() {
    const a = isGmail ? lastVisible("h2.hP") : null, corpos = corposAbertos();
    // O selo azul pode chegar depois, até só como mudança de um atributo
    const cab = isGmail ? corpos.map(b => { const { msg, from } = cabecalhoGmail(b); return { e: temEndereco(from), selo: gmailVerificado(msg, b, from) }; }) : [];
    const solto = isGmail && !cab.some(c => c.e) ? lerInteira() || lerAnuncio() : null;
    return corpos.map(caraDe).join() + (cab.some(c => c.selo) ? "+selo" + cab.map(c => +c.selo).join("") : "") + "|" + (a ? a.textContent || " " : "")
      + (solto ? [solto.id, solto.nome, (solto.sites || [solto.sender]).join(), solto.bodyEl ? caraDe(solto.bodyEl) : solto.incompleto.join()].join("|") : "");
  }
  function conferirCara() {
    let nova; try { nova = cara(); } catch { nova = "?" + Math.random(); }
    if (nova === ultimaCara) return;
    ultimaCara = nova; tentativas = 0; desistiu = false;
    schedule();
    if (lendo || (!last && nova === NADA)) return;
    mostrarLendo();
  }
  function mostrarLendo() {
    lendo = { last, lastInput }; last = null; lastInput = null;
    $("fab-p").textContent = ""; $("fab-p").classList.add("hidden"); $("fab").style.setProperty("--c", CINZA);
    $("fab-t").textContent = "Lendo...";
    dica.classList.add("hidden"); cacheHover.clear();
    if (tab === "email" && painelAberto()) showPanel(null);
  }
  // O e-mail (ou anúncio) está aberto, mas o corpo ainda não chegou
  const ESPERAS = 8, MS_ESPERA = 500;
  let tentativas = 0;
  function carregando() {
    if (!isGmail || corposAbertos().length) return false;
    const a = lerAnuncio();
    return a ? a.abrindo : !!lastVisible("h2.hP") && !lastVisible(".kv, .kQ"); // todas as mensagens recolhidas: nada para ler
  }
  function rodar() {
    clearTimeout(t); clearTimeout(tMax); t = tMax = null;
    let msgs, corpo, key;
    try {
      // Fica em "Lendo..." por até 4 s; depois mostra a nota do que deu para ler, com aviso
      if (!desistiu && !mensagensAbertas().length && carregando()) {
        if (++tentativas <= ESPERAS) { if (!lendo) mostrarLendo(); t = setTimeout(rodar, MS_ESPERA); return; }
        desistiu = true;
      }
    } catch { /* o erro é tratado logo abaixo */ }
    try {
      ultimaCara = cara(); msgs = mensagensAbertas(); corpo = msgs.map(chaveDe).join("\n");
      // O selo azul pode aparecer depois do cabeçalho: entra na chave para reanalisar quando surgir
      key = chaveTela(msgs);
    } catch { msgs = [null]; corpo = key = "erro"; }
    if (key === lastKey) {
      if (lendo) { last = lendo.last; lastInput = lendo.lastInput; lendo = null; pintar(last); if (tab === "email" && painelAberto()) showPanel(last); }
      return;
    }
    lastKey = key;
    // Abriu outro e-mail: o link conferido no e-mail anterior sai da aba Conferir link
    const outro = corpo !== ultimoEmail;
    if (outro) { ultimoEmail = corpo; limparLink(); abertos.clear(); ensino = null; avisoNovo = avisoSel = avisoOpc = ""; rolagemLista = 0; cacheHover.clear(); dica.classList.add("hidden"); }
    if (!msgs.length) { lendo = null; last = null; lastInput = null; pintar(null); fecharPainel(false); return; }
    const r = analyze(false);
    if (key === "erro") lastKey = ""; // tenta de novo na próxima mudança da tela
    if (painelAberto() && (tab === "email" ? r : outro)) showPanel(last);
  }
  const schedule = () => {
    // 700 ms de calma, mas no máximo 2 s: a tela que não para de mudar não segura a nota velha
    clearTimeout(t); t = setTimeout(rodar, 700);
    if (!tMax) tMax = setTimeout(rodar, 2000);
  };
  // Mudança só de atributo (o Gmail faz muitas): basta a conferência rápida, no máximo a cada 400 ms
  let leve = null;
  const forte = m => m.type === "childList" || ((m.type === "characterData" || m.attributeName === "href") && corposLidos.some(c => c.contains(m.target)));
  const aoMudar = lista => {
    if (lista && !lista.some(forte)) { if (!leve) leve = setTimeout(() => { leve = null; conferirCara(); }, 400); return; }
    if (espera) mudou = true;
    else { conferirCara(); espera = setTimeout(() => { espera = null; if (mudou) { mudou = false; conferirCara(); } }, 150); }
    schedule();
  };
  new MutationObserver(aoMudar).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["href", "data-tooltip", "aria-label", "alt", "src", "style", "class", "hidden", "email"] });
  // Quadro que termina de carregar não mexe na página de fora
  document.addEventListener("load", e => { if (e.target && nomeTag(e.target) === "iframe") schedule(); }, true);
  // Abrir uma parte recolhida ("…") pode só mudar o estilo, sem criar nada: confere depois de cada clique ou tecla na página
  const conferirDepois = e => { if (e.type === "click" || e.key === "Enter" || e.key === " ") setTimeout(schedule, 250); };
  document.addEventListener("click", conferirDepois, true); document.addEventListener("keyup", conferirDepois, true);
  conferirCara(); schedule(); // página que já abre com um e-mail na tela: "Lendo..." e depois a nota
})();
