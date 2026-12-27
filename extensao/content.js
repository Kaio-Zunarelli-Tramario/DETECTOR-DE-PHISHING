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
  function realHref(href) {
    let u; try { u = new URL(href, location.href); } catch { return String(href || "").trim(); }
    try {
      const un = E.unwrapUrl(u.href);
      // Embrulhado demais (mais de 3 camadas) ou destino opaco: fica o original, para o motor avisar que não dá para conferir
      if (un && un.via && !un.profundo && !un.opaco && /^https?:/i.test(un.url)) return un.url;
    } catch { /* fica o original */ }
    return u.href;
  }
  // É este que a extensão usa: Google falso nunca é trocado pelo "destino" que ele declara
  function destino(href) {
    let u; try { u = new URL(href, location.href); } catch { return realHref(href); }
    return googleFalso(u.href) || realHref(href);
  }
  // Outros endereços do mesmo link que também precisam ser olhados: o original, quando foi trocado pelo destino, e o destino que
  // um redirecionador do Google traz sem "https://" (google.com/url?q=golpe.example/login)
  function outrosDestinos(href) {
    const l = [];
    try {
      const u = new URL(href, location.href), final = destino(href);
      if (final !== u.href && !/\.(?:outlook|proofpoint|cudasvc|sophos|cisco)\.com$|^urldefense\.com$/.test(u.hostname)) l.push(u.href);
      if (GOOGLE.has(nomeGoogle(u.hostname)) && u.pathname === "/url") for (const k of ["q", "url"]) for (const v of u.searchParams.getAll(k)) {
        const d = v.trim().replace(/^[\\/]+/, "");
        if (/^[a-z0-9\u00a1-\uffff-]+(?:\.[a-z0-9\u00a1-\uffff-]+)+(?:[:/?#]|$)/i.test(d)) l.push(new URL("https://" + d).href);
        else if (/^https?:/i.test(d) && new URL(d).href !== final) l.push(new URL(d).href); // segundo destino no mesmo link
      }
    } catch { /* endereço inválido: só o principal */ }
    return [...new Set(l)].slice(0, 3);
  }
  // Nota de um link: a pior entre o destino e os outros endereços dele
  function notaLink(href, ctx) {
    const rs = [destino(href), ...outrosDestinos(href)].map(h => K.links.analyzeLink(h, ctx));
    const bons = rs.filter(r => r && !r.error);
    return bons.length ? bons.reduce((a, b) => b.score > a.score ? b : a) : rs[0];
  }

  const visible = el => !!el && el.offsetParent !== null && el.getClientRects().length > 0;
  const lastVisible = sel => [...document.querySelectorAll(sel)].filter(visible).pop() || null;
  const SEL_CORPO = isGmail ? "div.a3s" : '[id^="UniqueMessageBody"], div[aria-label="Corpo da mensagem"], div[aria-label="Message body"]';
  const ANEXO = '.hq, .aQH, .aZo, .aQA, .aQw, [download_url], [role="listbox"], [role="option"], [aria-label*="anexo" i], [aria-label*="attachment" i]';
  const MAX_MENSAGENS = 5, MAX_LINKS = 300, MAX_SITES = 120, MAX_MEDIDOS = 2000;

  // Mensagens abertas na tela, na ordem em que aparecem. Um "corpo" dentro de outro é texto do remetente: não conta.
  const corposAbertos = () => [...document.querySelectorAll(SEL_CORPO)].filter(b => visible(b) && !(b.parentElement && b.parentElement.closest(SEL_CORPO)));
  function mensagensAbertas() {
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
  function readGmail(body) {
    const subject = lastVisible("h2.hP");
    if (!subject) return null;
    const msg = body.closest(".adn, .gs") || document;
    const from = [...msg.querySelectorAll("span.gD[email]")].filter(e => !body.contains(e) && !e.closest(ANEXO) && (msg !== document || visible(e))).pop() || null;
    const comId = body.closest("[data-message-id]") || body.closest("[data-legacy-message-id]");
    return {
      id: comId ? comId.getAttribute("data-message-id") || comId.getAttribute("data-legacy-message-id") : "",
      sender: from ? `${from.getAttribute("name") || from.textContent.trim()} <${from.getAttribute("email")}>` : "",
      nome: from ? (from.getAttribute("name") || from.textContent || "").trim() : "",
      subject: subject.textContent.trim(), bodyEl: body, verified: gmailVerificado(msg, body, from),
      incompleto: gmailCortou(msg, body) ? ["corpo"] : []
    };
  }

  // Selo azul do Gmail ("O remetente deste e-mail confirmou que é o proprietário do domínio…"): a frase inteira, desde o começo
  const SELO = /^\s*(?:o remetente deste e-?mail confirmou que (?:e|é) o propriet[aá]rio d|(?:o )?remetente verificado\s*\.?\s*$|verified sender\s*\.?\s*$|(?:the )?sender of this e-?mail has verified that they own)/i;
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
      const cru = a.getAttribute("href"), href = destino(cru);
      if (!/^(?:https?|javascript|data|blob|vbscript|file):/i.test(href)) { if (/^[a-z][a-z0-9+.-]*:/i.test(href) && !INOFENSIVO.test(href)) incompleto.push("tipo"); continue; }
      junta(a, (a.innerText || "").trim().slice(0, 200), href);
      outrosDestinos(cru).forEach(h => junta(a, "", h));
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
      anchors = lerLinks(d.bodyEl, incompleto);
      anexos = anexosDe(d.bodyEl);
      incompleto.push(...poucoTexto(d.bodyEl, isGmail ? textos[0].replace(FIM_CORTADO, "") : textos[0], anexos.length > 0));
      if (!d.sender) incompleto.push("cabecalho");
    } else textos.push(d.bodyText);
    // Remetente sem confirmar: experimenta cada endereço achado perto do nome e vale a pior nota
    const quem = d.sender ? [d.sender] : ["", ...(d.duvidas || [])];
    return textos.flatMap(t => quem.map(sender => {
      const bodyText = isGmail ? t.replace(FIM_CORTADO, "").trim() : t;
      // Links reais (que podem estar escondidos atrás de botões) também entram na análise
      const hrefs = [...new Set(anchors.map(a => a.href))].filter(h => /^https?:/i.test(h) && !bodyText.includes(h)).slice(0, 30).map(h => h.slice(0, 2000));
      return {
        sender, subject: d.subject, senderVerified: !!d.verified, attachments: anexos,
        body: bodyText + (hrefs.length ? "\n\n[Links do e-mail: " + hrefs.join(" ") + "]" : ""),
        anchors, incompleto: [...new Set(incompleto)], platformChoice: isGmail ? "gmail" : "outlook", source: "extensão (" + (isGmail ? "Gmail" : "Outlook") + ")"
      };
    }));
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
  const chaveDe = m => [m.id, m.subject, m.sender, (m.duvidas || []).join(), m.incompleto.join(), soma((m.bodyEl.innerText || "") + "\n" + [...m.bodyEl.querySelectorAll("a[href], area[href]")].map(a => a.getAttribute("href")).join("\n")), m.bodyEl.querySelectorAll("img").length].join("|");

  /* ------------------------------- Interface ------------------------------ */
  const root = document.createElement("div");
  root.id = "isca-ext-root";
  const sh = root.attachShadow({ mode: "closed" });
  sh.innerHTML = `
  <style>
    :host { all: initial; }
    * { box-sizing: border-box; font-family: Inter, "Segoe UI", system-ui, sans-serif; }
    .fab { position: fixed; right: 18px; bottom: 18px; z-index: 2147483646; display: flex; align-items: center; gap: 8px; padding: 9px 14px 9px 10px; border-radius: 999px; border: 1px solid #1d3354; background: #0a1322; color: #e6eefc; font-size: 13px; font-weight: 600; cursor: pointer; box-shadow: 0 10px 30px -10px rgba(0,0,0,.6); }
    .fab:focus-visible { outline: 2px solid #4fb0ff; outline-offset: 2px; }
    .logo { width: 24px; height: 24px; display: block; flex: none; }
    .pct { font-family: ui-monospace, Consolas, monospace; padding: 2px 8px; border-radius: 999px; background: var(--c, #1d3354); color: #04121f; }
    .panel { position: fixed; right: 18px; bottom: 70px; z-index: 2147483647; width: min(380px, calc(100vw - 36px)); max-height: 72vh; overflow: auto; border-radius: 16px; border: 1px solid #1d3354; background: #071021; color: #dbe6f8; box-shadow: 0 24px 60px -20px rgba(0,0,0,.7); padding: 16px; font-size: 13px; line-height: 1.45; }
    .hidden { display: none !important; }
    .sim { margin: 0 0 12px; padding: 8px 12px; border: 1px solid #1688ff; border-radius: 8px; background: rgba(22,136,255,.12); color: #8cc4ff; font-size: 12.5px; }
    .top { display: flex; align-items: center; gap: 12px; }
    .big { font-size: 34px; font-weight: 700; color: var(--c); font-family: ui-monospace, Consolas, monospace; }
    .lv { display: inline-block; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--c); color: var(--c); font-weight: 700; letter-spacing: .08em; font-size: 11px; }
    .hl { margin: 12px 0; padding: 9px 12px; border-left: 3px solid var(--c); border-radius: 8px; background: rgba(255,255,255,.04); color: #fff; }
    h4 { margin: 14px 0 6px; font-size: 11px; letter-spacing: .12em; color: #7487a8; text-transform: uppercase; }
    ul { margin: 0; padding-left: 18px; } li { margin: 3px 0; }
    code { font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; background: rgba(255,255,255,.06); padding: 1px 5px; border-radius: 5px; word-break: break-all; }
    .ok { color: #22d39a; }
    a { color: #8cc4ff; }
    .dm { margin-top: 4px; font-family: ui-monospace, Consolas, monospace; font-size: 13px; word-break: break-all; }
    mark.sw { background: #ff3d6e; color: #fff; font-weight: 700; border-radius: 3px; padding: 0 2px; }
    mark.ex { background: rgba(251,191,36,.22); color: #fbbf24; border-radius: 3px; padding: 0 2px; }
    .of { color: #7487a8; font-size: 11.5px; }
    .row { display: flex; gap: 8px; margin-top: 14px; }
    button.b { flex: 1; padding: 8px; border-radius: 10px; border: 1px solid #1d3354; background: #0d1a2e; color: #dbe6f8; cursor: pointer; font-size: 12.5px; }
    button.b:hover { border-color: #1688ff; }
    .falta { margin: 10px 0; padding: 8px 12px; border: 1px solid rgba(251,191,36,.45); border-radius: 8px; background: rgba(251,191,36,.1); color: #fde68a; font-size: 12.5px; }
    .foot { margin-top: 10px; font-size: 11px; color: #7487a8; }
    .x { margin-left: auto; background: none; border: 0; color: #7487a8; font-size: 18px; cursor: pointer; }
    .tabs { display: flex; align-items: center; gap: 4px; margin: -4px 0 12px; }
    .tab { padding: 6px 11px; border-radius: 999px; border: 1px solid #1d3354; background: #0d1a2e; color: #9fb0cc; font-size: 12px; font-weight: 600; cursor: pointer; }
    .tab[aria-selected="true"] { background: #0f6bd0; border-color: #1688ff; color: #fff; }
    .tab:focus-visible, .url:focus-visible, .x:focus-visible, .lk:focus-visible, .limpa:focus-visible, .panel:focus-visible, a:focus-visible, input:focus-visible, button.b:focus-visible { outline: 2px solid #4fb0ff; outline-offset: 2px; }
    .campo { position: relative; }
    .campo .url { padding-right: 34px; }
    button.limpa { position: absolute; right: 5px; top: 50%; transform: translateY(-50%); width: 24px; height: 24px; border: 0; border-radius: 50%; background: #1d3354; color: #cfe0ff; font-size: 16px; line-height: 24px; padding: 0; cursor: pointer; }
    button.limpa:hover { background: #2a4a78; }
    .url { width: 100%; padding: 9px 11px; border-radius: 10px; border: 1px solid #1d3354; background: #0a1322; color: #e6eefc; font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; }
    .url::placeholder { color: #8496b5; }
    button.b.pri { background: #0f6bd0; border-color: #1688ff; color: #fff; font-weight: 600; }
    .it { display: flex; gap: 9px; margin: 7px 0; align-items: flex-start; }
    .rota { list-style: none; margin: 6px 0 4px; padding: 0; }
    .rota li { position: relative; margin: 0; padding: 0 0 10px 18px; border-left: 2px solid rgba(125,211,252,.25); }
    .rota li:last-child { border-left-color: transparent; }
    .rota li::before { content: ""; position: absolute; left: -6px; top: 3px; width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
    .rota small { display: block; color: #7487a8; font-size: 10.5px; letter-spacing: .06em; text-transform: uppercase; }
    .rota b { word-break: break-all; }
    .rota .rk { margin-left: 6px; padding: 0 6px; border-radius: 99px; font-size: 11px; font-weight: 800; color: #04121f; background: var(--c); }
    .dest { margin-top: 8px; padding: 7px 10px; border-radius: 9px; background: rgba(251,191,36,.1); border: 1px solid rgba(251,191,36,.35); color: #fde68a; font-size: 12px; }
    button.b.mini { margin-top: 6px; padding: 5px 10px; font-size: 11.5px; }
    .opt { display: flex; gap: 7px; align-items: center; margin-top: 14px; color: #9fb0cc; font-size: 11.5px; cursor: pointer; }
    .dica { position: fixed; z-index: 2147483647; width: min(320px, calc(100vw - 16px)); padding: 9px 11px; border-radius: 10px; background: #0b1424; border: 1px solid var(--c); color: #e6eefc; font: 12px/1.45 system-ui, sans-serif; box-shadow: 0 8px 24px rgba(0,0,0,.35); pointer-events: none; }
    .dica b { color: var(--c); display: block; margin-bottom: 2px; }
    .lks { display: flex; flex-direction: column; gap: 5px; max-height: 190px; overflow: auto; }
    .lk { display: flex; justify-content: space-between; gap: 10px; text-align: left; padding: 7px 10px; border-radius: 9px; border: 1px solid #1d3354; background: #0d1a2e; color: #e6eefc; font-size: 12px; cursor: pointer; }
    .lk:hover { border-color: #1688ff; }
    .lk b { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .lk span { color: #7487a8; font-family: ui-monospace, Consolas, monospace; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 55%; }
    .ic { flex: none; width: 18px; height: 18px; margin-top: 1px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 800; color: #04121f; }
  </style>
  <button class="fab" id="fab" type="button" aria-expanded="false" aria-controls="panel" title="ISCA — analisar este e-mail (Alt+Shift+I)"><img class="logo" alt="" src="data:image/png;base64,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"><span id="fab-t">Analisar e-mail</span><span class="pct hidden" id="fab-p"></span></button>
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
  const hoje = () => new Date().toISOString().slice(0, 10);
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
    const t = treinoNovo; treinoNovo = null; aplicarTreino(t); lastKey = ""; cacheHover.clear(); schedule();
    return true;
  }
  function ensinar(r, label) {
    aplicarPendente();
    const t = anon((r.sender && r.sender.display ? r.sender.display + " " : "") + semLinks(r.content)); // sem os endereços: podem ser de terceiros honestos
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
  const ERRO = { erro: true }, CINZA = "#9fb0cc";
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
      $("fab-t").textContent = r ? "Não deu para analisar" : "Analisar e-mail";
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
      r.selecao = !!d.selecao; r.de = d.nome || ""; r.temAnexo = input.attachments.length > 0;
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
    } catch { last = ERRO; lastInput = null; }
    pintar(last);
    return last;
  }

  // Abrir o painel no mesmo e-mail não lê tudo de novo ("Analisar de novo" lê)
  function atual() {
    try { if (last && !last.erro && !last.selecao && !lendo && lastKey) { const m = mensagensAbertas(); if (m.length && chaveTela(m) === lastKey) return last; } } catch { /* lê de novo */ }
    return analyze(false);
  }

  /* ---------------------------- Aba "Link" ---------------------------- */
  let tab = "email", linkTxt = "", linkRes = null;
  const ICON = { ok: ["✓", "#22d39a"], warn: ["!", "#fbbf24"], bad: ["✕", "#ff3d6e"], unk: ["?", "#7487a8"] };
  const tabsHtml = () => `<div class="tabs" role="tablist">
      <button class="tab" role="tab" data-tab="email" aria-selected="${tab === "email"}">E-mail aberto</button>
      <button class="tab" role="tab" data-tab="link" aria-selected="${tab === "link"}">Conferir link</button>
      <button class="x" id="x" aria-label="Fechar">×</button></div>`;
  // Links do e-mail aberto (um por destino), para conferir com um clique em vez de copiar e colar
  function linksDoEmail() {
    if (!lastInput || !lastInput.anchors) return [];
    const vistos = new Set(), out = [];
    for (const a of lastInput.anchors) {
      let h = ""; try { h = new URL(a.href).hostname; } catch { continue; }
      const chave = a.href.split("?")[0];
      if (vistos.has(chave)) continue; vistos.add(chave);
      out.push({ href: a.href, host: h, text: (a.text || "").replace(/\s+/g, " ").trim().slice(0, 40) });
      if (out.length >= 8) break;
    }
    return out;
  }
  const idades = {}; // resultados da consulta de idade (só desta aba; o background guarda 24 h)
  const ctxLink = () => Object.assign({ idades }, lastInput ? { sender: lastInput.sender, verified: lastInput.senderVerified, anchors: lastInput.anchors } : {});
  function consultarIdade(dominio) {
    if (!temChrome || !chrome.runtime || !chrome.runtime.sendMessage) { idades[dominio] = { erro: "Consulta indisponível aqui." }; conferir(linkTxt); return; }
    idades[dominio] = { carregando: true }; showPanel(last);
    // Extensão atualizada com o e-mail aberto: o pedido dá erro na hora, e sem isto a tela ficava em "Consultando…" para sempre
    try {
      chrome.runtime.sendMessage({ tipo: "idade", dominio }, res => {
        idades[dominio] = res || { erro: "Sem resposta da extensão." };
        conferir(linkTxt);
      });
    } catch { idades[dominio] = { erro: "A extensão foi atualizada. Recarregue esta página e tente de novo." }; conferir(linkTxt); }
  }
  // Apaga o link colado e o resultado (botão × e troca de e-mail)
  function limparLink() { linkTxt = ""; linkRes = null; }
  function conferir(txt) {
    linkTxt = txt;
    linkRes = null; // se der erro no meio, não sobra a nota do link anterior
    try { linkRes = linkTxt ? (K.links ? notaLink(linkTxt, ctxLink()) : { error: "Detector de links indisponível." }) : { error: "Cole um link primeiro." }; }
    catch { linkRes = { error: "Não consegui analisar este link. Trate como suspeito e não abra." }; }
    showPanel(last);
  }
  // Para onde o link leva (do clique ao destino), lido só no endereço
  function rotaHtml(r) {
    if (!r.rota || !r.rota.length) return r.destinoFinal ? `<div class="dest">Destino final: <code>${esc(r.destinoFinal)}</code></div>` : "";
    const cor = x => x == null ? "#7dd3fc" : x >= 50 ? "#f87171" : x >= 25 ? "#fbbf24" : "#4ade80";
    const nome = { inicio: "Você clica em", passa: "Passa por", escondido: "Destino escondido", fim: "Chega em" };
    return `<h4>Para onde este link leva</h4><ol class="rota">${r.rota.map((p, i) => `<li style="--c:${cor(i ? p.risco : null)}"><small>${nome[p.tipo]}</small><b>${esc(p.host)}</b>${p.dono && p.dono !== p.host ? `<span class="of"> · quem controla: ${esc(p.dono)}</span>` : ""}${p.risco != null && i ? `<span class="rk">${p.risco}%</span>` : ""}<div class="of">${esc(p.desc)}</div></li>`).join("")}</ol>`
      + (r.preview && temChrome ? `<div class="row" style="margin-top:6px"><button class="b mini" type="button" id="previa">Ver a página sem abrir (prévia online)</button></div><div class="of" style="margin-top:4px">Abre uma aba do ISCA. Lá você confirma antes de qualquer envio; só o endereço do site sai, para o serviço que tira a foto.</div>` : "");
  }
  function linkHtml() {
    const lks = linksDoEmail();
    let out = (lks.length ? `<h4 style="margin-top:0">Links deste e-mail</h4><div class="lks">${lks.map((l, i) => `<button class="lk" type="button" data-lk="${i}" title="${esc(l.href)}"><b>${esc(l.text || l.host)}</b><span>${esc(l.host)}</span></button>`).join("")}</div>
      <p class="of" style="margin:8px 0">Clique num link acima ou cole outro aqui (botão direito → <b>Copiar endereço do link</b>).</p>`
      : `<p class="of" style="margin:0 0 8px">Copie o link (botão direito → <b>Copiar endereço do link</b>) e cole aqui.</p>`) + `<p class="of" style="margin:0 0 8px">O ISCA só lê o endereço: não abre o site e não envia o link.</p>
      <form id="lf"><div class="campo"><input class="url" id="lu" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="Cole o link aqui, ex.: https://exemplo.com/login" value="${esc(linkTxt)}"><button class="limpa${linkTxt ? "" : " hidden"}" id="lx" type="button" title="Apagar o link" aria-label="Apagar o link">×</button></div>
      <div class="row" style="margin-top:8px"><button class="b pri" type="submit">Analisar link</button></div></form>`;
    const r = linkRes;
    if (r && r.error) out += `<p class="hl" style="--c:#fbbf24">${esc(r.error)}</p>`;
    else if (r) {
      const c = COLORS[r.level.id];
      const item = i => {
        const [ch, col] = ICON[i.state] || ICON.unk;
        let desc = i.desc, extra = "";
        // Idade do domínio: só é consultada se você clicar (vai apenas o nome do domínio)
        if (i.title === "Idade do domínio" && i.state === "unk" && r.idadeConsultavel) {
          const st = idades[r.icann] || {};
          desc = st.carregando ? `Consultando ${r.icann}…` : (st.erro ? st.erro + " " : "") + "Site recém-criado é típico de golpe. Descobrir a data exige perguntar ao registro do domínio.";
          extra = st.carregando ? "" : `<button class="b mini" type="button" id="idade" data-dom="${esc(r.icann)}">Consultar idade de ${esc(r.icann)}</button><div class="of" style="margin-top:4px">Envia só “${esc(r.icann)}” para ${/\.br$/.test(r.icann) ? "rdap.registro.br" : "rdap.org"}. Nada do e-mail sai do computador.</div>`;
        } else if (i.title === "Idade do domínio" && i.state === "unk" && /hospedagem/.test(i.desc || "")) desc = "Este endereço fica dentro de um serviço de hospedagem: a idade do serviço não diz nada sobre a página.";
        return `<div class="it"><span class="ic" style="background:${col}">${ch}</span><div><b>${esc(i.title)}</b>${desc ? `<div class="of">${esc(desc)}</div>` : ""}${extra}</div></div>`;
      };
      const grupo = (t, l) => l.length ? `<h4>${t} (${l.length})</h4>${l.map(item).join("")}` : "";
      const its = grupo("Alertas", r.items.filter(i => i.state === "bad" || i.state === "warn"))
        + grupo("Notas", r.items.filter(i => i.state === "unk"))
        + grupo("Verificações aprovadas", r.items.filter(i => i.state === "ok"));
      const m = r.u.marks;
      const mk = !m ? "" : `<div class="dm">${m.parts.map(x => x.k === "ok" || x.k === "plain" ? esc(x.t) : x.k === "miss" ? `<mark class="sw">‸</mark>` : `<mark class="${x.k === "swap" || x.k === "real" ? "sw" : "ex"}" title="${esc(x.hint || "")}">${esc(x.t)}</mark>`).join("")} <span class="of">≠ ${esc(m.official)}</span></div>`;
      const frase = r.score >= 75 ? "Tem cara de golpe. Não abra e não digite nada nele." : r.score >= 50 ? "Arriscado. Só abra se tiver certeza de quem mandou — melhor entrar pelo app ou digitar o site oficial." : r.score >= 25 ? "Atenção: há sinais de cuidado. Confira o domínio antes de abrir." : "Sem sinais de golpe no endereço. Mesmo assim, desconfie se pedirem senha, Pix ou dados.";
      out += `<div class="top" style="margin-top:14px;--c:${c}"><span class="big">${r.score}%</span><div><span class="lv">${esc(r.level.label)}</span><div style="color:#7487a8;font-size:12px;margin-top:4px">risco do link</div></div></div>
        <div class="hl" style="--c:${c}">${esc(frase)}</div>
        <div class="of">Domínio: <code>${esc(r.u.display || r.u.host)}</code></div>${mk}
        ${rotaHtml(r)}
        ${its}`;
    }
    const quando = lista && lista.em ? new Date(lista.em).toLocaleDateString("pt-BR") : "";
    return out + `<label class="opt"><input type="checkbox" id="hov"${avisoHover ? " checked" : ""}${temChrome ? "" : " disabled"}> Mostrar a % de cada link quando eu passar o mouse</label>
      <div class="foot">Analisado neste computador. Nada do e-mail é enviado.${quando ? ` Lista pública de golpes (${esc(lista.fonte)}): ${lista.urls.length} endereços, baixada em ${quando}.` : temChrome ? " A lista pública de golpes ainda não foi baixada." : ""}</div>`;
  }
  function bindLink() {
    const f = sh.getElementById("lf"), u = sh.getElementById("lu");
    if (!f) return;
    // O Gmail/Outlook têm atalhos de teclado: as teclas digitadas aqui não podem vazar para a página
    ["keydown", "keypress", "keyup"].forEach(ev => u.addEventListener(ev, e => { e.stopPropagation(); if (ev === "keydown" && e.key === "Escape") { e.preventDefault(); fecharPainel(true); } }));
    const lx = sh.getElementById("lx");
    u.addEventListener("input", () => { linkTxt = u.value; lx.classList.toggle("hidden", !linkTxt); });
    lx.onclick = () => { limparLink(); showPanel(last); const nu = sh.getElementById("lu"); if (nu) nu.focus(); };
    f.addEventListener("submit", e => {
      e.preventDefault(); conferir(u.value.trim());
      const nu = sh.getElementById("lu"); if (nu) nu.focus();
    });
    const lks = linksDoEmail();
    sh.querySelectorAll("[data-lk]").forEach(b => b.onclick = () => conferir(lks[+b.dataset.lk].href));
    const bi = sh.getElementById("idade"); if (bi) bi.onclick = () => consultarIdade(bi.dataset.dom);
    const bp = sh.getElementById("previa"); if (bp && linkRes && linkRes.preview) bp.onclick = () => { try { chrome.runtime.sendMessage({ tipo: "previa", url: linkRes.preview }); } catch { /* extensão recarregada: recarregue a página */ } };
    const hv = sh.getElementById("hov"); if (hv) hv.onchange = () => { avisoHover = hv.checked; if (temChrome) chrome.storage.local.set({ avisoHover }); };
    if (!linkRes) setTimeout(() => u.focus(), 0);
  }

  function showPanel(r) {
    // O painel é redesenhado inteiro: quem usa o teclado continua no mesmo botão em vez de voltar para o começo da página
    const f = sh.activeElement, id = f && f.id, aba = f && f.dataset && f.dataset.tab, dentro = f && f !== $("fab");
    try { desenhar(r); }
    catch { const p = $("panel"); p.style.setProperty("--c", CINZA); p.innerHTML = `<p class="hl">Não consegui mostrar o resultado. Trate este e-mail como suspeito.</p>`; p.classList.remove("hidden"); }
    $("fab").setAttribute("aria-expanded", "true");
    if (dentro) ((id && sh.getElementById(id)) || [...sh.querySelectorAll("[data-tab]")].find(b => b.dataset.tab === (aba || tab)) || $("panel")).focus();
  }
  function fecharPainel(focoNoBotao) {
    $("panel").classList.add("hidden"); $("fab").setAttribute("aria-expanded", "false");
    if (focoNoBotao) $("fab").focus();
  }
  function desenhar(r) {
    const p = $("panel");
    if (tab === "link") {
      p.style.setProperty("--c", "#1688ff");
      p.innerHTML = tabsHtml() + linkHtml();
    } else if (lendo) {
      p.style.setProperty("--c", CINZA);
      p.innerHTML = tabsHtml() + `<p>Lendo este e-mail…</p>`;
    } else if (r && r.erro) {
      p.style.setProperty("--c", COLORS.med);
      p.innerHTML = tabsHtml() + `<div class="hl">Não deu para analisar este e-mail.</div><p>Trate como suspeito: não clique em nada até confirmar com quem enviou por outro caminho.</p>
        <div class="row"><button class="b" id="again">Tentar de novo</button><button class="b" id="sel">Analisar texto selecionado</button></div>`;
    } else if (!r) {
      p.innerHTML = tabsHtml() + `<p>Abra um e-mail (ou selecione o texto dele) e clique de novo.</p><p class="of">Recebeu um link solto (WhatsApp, SMS, e-mail)? Use a aba <b>Conferir link</b>.</p>`;
    } else {
      const c = corDe(r), falta = faltas(r);
      const sigs = r.signals.slice(0, 6).map(s => `<li>${esc(s.label)}${s.matches[0] ? ` — <code>${esc(String(s.matches[0]).slice(0, 60))}</code>` : ""}</li>`).join("");
      const mk = m => !m ? "" : `<div class="dm">${m.parts.map(x => x.k === "ok" || x.k === "plain" ? esc(x.t) : x.k === "miss" ? `<mark class="sw">‸</mark>` : `<mark class="${x.k === "swap" || x.k === "real" ? "sw" : "ex"}" title="${esc(x.hint || "")}">${esc(x.t)}</mark>`).join("")} <span class="of">≠ ${esc(m.official)}</span></div>${m.notes.length ? `<div class="of">${esc(m.notes.slice(0, 2).join(" · "))}</div>` : ""}`;
      const bad = r.urls.filter(u => u.flags.length && !u.official).slice(0, 4).map(u => `<li><code>${esc(u.defanged.slice(0, 80))}</code>${mk(u.marks)}<br>${esc(u.flags.slice().sort((a, b) => b.pts - a.pts)[0].label)}</li>`).join("");
      const sMk = r.sender && r.sender.marks ? `<h4>Remetente</h4>${mk(r.sender.marks)}` : "";
      const fact = r.facts && r.facts[0] ? `<h4>Oficialmente</h4><p>${esc(r.facts[0].facts[0])}</p>` : "";
      p.style.setProperty("--c", c);
      p.innerHTML = tabsHtml() + `
        <div class="top"><span class="big">${r.percent}%${falta.length ? " ?" : ""}</span><div><span class="lv">${esc(r.level.label)}</span><div style="color:#7487a8;font-size:12px;margin-top:4px">chance de phishing</div></div></div>
        <div class="hl">${falta.length && r.level.id === "low" ? "Não achei sinais no que consegui ler, mas faltou uma parte. Não tome como seguro." : esc(r.headline)}</div>
        ${falta.length ? `<div class="falta"><b>O que não foi lido</b><ul>${falta.map(f => `<li>${esc(FALTOU[f])}</li>`).join("")}</ul></div>` : ""}
        ${r.temAnexo && !falta.includes("anexo") ? `<p class="of">Tem anexo: eu não abro anexos. Só abra se você esperava recebê-lo.</p>` : ""}
        ${r.lidas > 1 ? `<p class="of">Li ${r.lidas} mensagens abertas desta conversa. A nota é da pior: mensagem de <b>${esc((r.de || "remetente não identificado").slice(0, 80))}</b>.</p>` : ""}
        ${r.simulation ? `<div class="sim" title="Encontrado o cabeçalho ${esc(r.simulation.cabecalho)}">Tem a marca de uma ferramenta de teste de conscientização. Se a sua empresa faz esses testes, provavelmente é um — mesmo assim, trate como golpe: não clique e denuncie pelo botão de phishing. A chance não muda.</div>` : ""}
        ${sigs ? `<h4>O que pesou</h4><ul>${sigs}</ul>` : falta.length ? "" : `<p class="ok">Nenhum sinal suspeito nas regras.</p>`}
        ${!falta.length && r.trust && r.trust.length ? `<h4>A favor</h4><ul>${r.trust.map(t => `<li class="ok">${esc(t)}</li>`).join("")}</ul>` : ""}
        ${sMk}
        ${bad ? `<h4>Links perigosos (destino real)</h4><ul>${bad}</ul>` : ""}
        ${fact}
        <div class="row"><button class="b" id="again">Analisar de novo</button><button class="b" id="sel">Analisar texto selecionado</button></div>
        <h4>O ISCA errou? Ensine</h4>
        <div class="row"><button class="b" id="t1">Era golpe</button><button class="b" id="t0">Era legítimo</button></div>
        <div id="tmsg" class="of">${esc(avisoTreino)}</div>
        <div class="of">Seu treino: ${treino.confiaveis.length} de confiança · ${treino.bloqueados.length} bloqueados · ${treino.exemplos.length} exemplos.
          <a href="#" id="texp">Exportar</a> · <a href="#" id="timp">Importar</a> (o mesmo arquivo do site)</div>
        <div class="foot">Analisado neste computador. O e-mail não foi enviado a ninguém e só é guardado aqui se você usar “Era golpe / Era legítimo”. Laudo completo e chat: abra o site do ISCA.</div>`;
    }
    p.classList.remove("hidden");
    const x = sh.getElementById("x"); if (x) x.onclick = () => fecharPainel(true);
    const a = sh.getElementById("again"); if (a) a.onclick = () => showPanel(analyze(false));
    const s = sh.getElementById("sel"); if (s) s.onclick = () => showPanel(analyze(true));
    [0, 1].forEach(l => { const b = sh.getElementById("t" + l); if (b) b.onclick = () => {
      if (!last || last.erro) return; const antes = last.percent, feitos = ensinar(last, l), nr = analyze(false) || last;
      showPanel(nr); if (!nr || nr.erro) return;
      const m = sh.getElementById("tmsg"); if (m) m.innerHTML = `<b>Aprendido: ${l ? "era golpe" : "era legítimo"}.</b> ${antes}% → ${nr.percent}%. ${feitos.length ? (l ? "Bloqueado: " : "De confiança: ") + feitos.map(esc).join(", ") + "." : ""}`;
    }; });
    const te = sh.getElementById("texp"); if (te) te.onclick = e => { e.preventDefault(); exportarTreino(); };
    const ti = sh.getElementById("timp"); if (ti) ti.onclick = e => { e.preventDefault();
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { await importarTreino(f); showPanel(analyze(false) || last); } catch (err) { alert("ISCA: não consegui importar (" + err.message + ")."); } };
      inp.click(); };
    p.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; showPanel(tab === "email" ? (atual() || last) : last); });
    bindLink();
  }

  const dica = document.createElement("div");
  dica.className = "dica hidden"; dica.setAttribute("role", "tooltip");
  sh.appendChild(dica);
  const cacheHover = new Map();
  document.addEventListener("mouseover", e => {
    if (!avisoHover) return;
    const a = e.target.closest && e.target.closest("a[href]");
    const corpo = a && a.closest(isGmail ? "div.a3s" : '[id^="UniqueMessageBody"], div[aria-label="Corpo da mensagem"], div[aria-label="Message body"]');
    if (!corpo) return;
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
    showPanel(atual() || analyze(true)); $("panel").focus(); // o foco entra no painel: Esc fecha logo de cara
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
  function cara() {
    const a = isGmail ? lastVisible("h2.hP") : null;
    return corposAbertos().map(b => numDe(b) + ":" + (b.textContent || "").length + ":" + b.querySelectorAll("a[href]").length).join() + "|" + (a ? a.textContent : "");
  }
  function conferirCara() {
    let nova; try { nova = cara(); } catch { nova = "?" + Math.random(); }
    if (nova === ultimaCara) return;
    ultimaCara = nova;
    if (!last || lendo) return;
    lendo = { last, lastInput }; last = null; lastInput = null;
    $("fab-p").textContent = ""; $("fab-p").classList.add("hidden"); $("fab").style.setProperty("--c", CINZA);
    $("fab-t").textContent = "Lendo...";
    dica.classList.add("hidden"); cacheHover.clear();
    if (tab === "email" && painelAberto()) showPanel(null);
  }
  function rodar() {
    clearTimeout(t); clearTimeout(tMax); t = tMax = null;
    let msgs, corpo, key;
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
    if (outro) { ultimoEmail = corpo; limparLink(); cacheHover.clear(); dica.classList.add("hidden"); }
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
  const aoMudar = () => {
    if (espera) mudou = true;
    else { conferirCara(); espera = setTimeout(() => { espera = null; if (mudou) { mudou = false; conferirCara(); } }, 150); }
    schedule();
  };
  new MutationObserver(aoMudar).observe(document.body, { childList: true, subtree: true });
  // Abrir uma parte recolhida ("…") pode só mudar o estilo, sem criar nada: confere depois de cada clique ou tecla na página
  const conferirDepois = e => { if (e.type === "click" || e.key === "Enter" || e.key === " ") setTimeout(schedule, 250); };
  document.addEventListener("click", conferirDepois, true); document.addEventListener("keyup", conferirDepois, true);
  schedule();
})();
