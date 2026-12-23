/* =====================================================================
   ISCA — Leitura de entradas: print (OCR), texto colado, arquivo .eml, QR
   ===================================================================== */
(function () {
  const K = window.ISCA;
  const E = K.engine;
  const EMAIL_RE = /[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,253}\.[a-zA-Z]{2,}/;

  // Linhas que são só interface do webmail (botões, pastas, datas)
  const UI_NOISE = /^(responder( a todos)?|encaminhar|reply( all)?|forward|arquivar|archive|excluir|delete|apagar|spam|mover|move|mais|more|marcar como (nao )?lida|caixa de entrada|inbox|para mim|to me|eu|me|traduzir mensagem|translate message|mostrar detalhes|exibir mais|imprimir|print|voltar|anterior|proxima|\d+ de \d+|[\d:]+\s?(am|pm)?|hoje|ontem|today|yesterday|ha \d+ (minutos?|horas?|dias?)|\(\d+ (minutos?|horas?|dias?) atras\)|foco|outros|focused|other|lixo eletronico|junk|filtrar|filter|selecionar|novo email|nova mensagem|compose|escrever|pesquisar.*|search.*|[<>|·•\-–—_=~*#]+)$/;
  const BUTTONS_ONLY = /^((responder( a todos)?|encaminhar|reply( all)?|forward|arquivar|excluir|spam|mover|mais|more|imprimir)[\s|·•\-–—]*)+$/;
  const DATE_LINE = /^((seg|ter|qua|qui|sex|s[aá]b|dom|mon|tue|wed|thu|fri|sat|sun)[a-z.\-]*,?\s)?\d{1,2}(\/|\sde\s|\s)[\w\/]{2,12}(\/|\sde\s|\s)?\d{0,4}.{0,20}\d{1,2}[:h]\d{2}/i;
  const RECIPIENT = /^(para|to|cc|cco|bcc|destinat[aá]rio|enviado para)\s*[:\-]/i;
  const META = /^(enviado|sent|data|date|enviada em|recebido)\s*[:\-]/i;

  function cleanOcr(str) {
    return str
      .replace(/\s{0,5}@\s{0,5}/g, "@")
      // erros típicos do OCR: "@" lido como Q/©/®, ponto lido como vírgula ou espaço
      .replace(/<([A-Za-z0-9._%+-]{2,})[Q©®]([a-z0-9-]+(?:\.[a-z0-9-]+)+)>/g, "<$1@$2>")
      .replace(/\b([a-z0-9._%+-]{2,})[©®]([a-z0-9-]+(?:\.[a-z0-9-]+)+)\b/g, "$1@$2")
      .replace(/(\w)\s*\.\s*(com|br|net|org|gov|io|info|xyz|me|co|online|site|top|click|shop|app|vip|store|live)\b/gi, "$1.$2")
      .replace(/([a-z0-9-]{3,}),(com|br|net|org|online|site|top|click|shop|app)\b/gi, "$1.$2")
      .replace(/(https?)\s*:\s*\/\s*\//gi, "$1://")
      .replace(/((?:https?:\/\/|www\.)[a-z0-9.-]+)\s(com|br|net|org|online|site|top|click|shop|app|info|xyz|vip|store|live)(?=[\/\s]|$)/gi, "$1.$2")
      .replace(/[“”]/g, "\"").replace(/[‘’]/g, "'")
      .replace(/ /g, " ");
  }

  // Interpreta texto de print ou de e-mail colado
  function parseVisibleEmail(rawText) {
    const text = cleanOcr(rawText);
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let sender = "", subject = "", senderIdx = -1;
    const body = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!sender && /^(de|from|remetente)\s*[:\-]/i.test(line)) {
        const rest = line.replace(/^(de|from|remetente)\s*[:\-]+\s*/i, "").trim();
        if (EMAIL_RE.test(rest)) sender = rest;
        else if (lines[i + 1] && EMAIL_RE.test(lines[i + 1]) && !RECIPIENT.test(lines[i + 1])) { sender = rest + " <" + lines[i + 1].match(EMAIL_RE)[0] + ">"; i++; }
        else sender = rest;
        senderIdx = i;
        continue;
      }
      if (!subject && /^(assunto|subject|t[ií]tulo)\s*[:\-]/i.test(line)) {
        subject = line.replace(/^(assunto|subject|t[ií]tulo)\s*[:\-]+\s*/i, "").trim();
        continue;
      }
      if (RECIPIENT.test(line) || META.test(line)) continue;
      body.push(line);
    }

    // Layout típico de webmail: "Nome <email>" ou "Nome email@x" numa linha
    if (!sender) {
      for (let i = 0; i < body.length; i++) {
        const l = body[i];
        if (RECIPIENT.test(l)) continue;
        const m = l.match(EMAIL_RE);
        if (m && l.length < 140) {
          sender = l.replace(/\s*(para mim|to me).*$/i, "").replace(/\s*\d{1,2}[:h]\d{2}.*$/, "").trim();
          if (!/[<>]/.test(sender) && sender !== m[0]) sender = sender.replace(m[0], "").replace(/[()]/g, "").trim() + " <" + m[0] + ">";
          senderIdx = i;
          // Assunto costuma vir antes do remetente (Gmail/Outlook)
          if (!subject) {
            for (let j = i - 1; j >= 0; j--) {
              const c = body[j];
              const fc = E.fold(c);
              if (c.length >= 6 && c.length <= 140 && !UI_NOISE.test(fc) && !EMAIL_RE.test(c) && !/^https?:/i.test(c)) { subject = c.replace(/\s+(caixa de entrada|inbox)\s*[x×]?$/i, ""); body.splice(j, 1); i--; senderIdx = i; break; }
            }
          }
          body.splice(i, 1);
          break;
        }
      }
    }

    const start = senderIdx >= 0 ? Math.max(0, senderIdx) : 0;
    let bodyLines = body.slice(start).filter(l => {
      const fl = E.fold(l);
      return !UI_NOISE.test(fl) && !BUTTONS_ONLY.test(fl) && !DATE_LINE.test(l) && !(fl.length < 3);
    });
    if (bodyLines.length === 0) bodyLines = body;

    if (!subject) {
      for (let i = 0; i < Math.min(3, bodyLines.length); i++) {
        const c = bodyLines[i];
        if (c.length >= 6 && c.length <= 110 && !/^https?:\/\//i.test(c) && !EMAIL_RE.test(c) && !/^(ol[aá]|oi|prezad|caro|bom dia|boa tarde|boa noite|dear|hi|hello)\b/i.test(c)) { subject = c; bodyLines.splice(i, 1); break; }
      }
    }
    return { sender, subject, body: bodyLines.join("\n") || text.trim() };
  }

  /* ---------------------------- E-mail bruto / .eml ---------------------------- */
  function bytesFromBinaryString(s) { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
  function decodeBytes(bytes, charset) {
    try { return new TextDecoder((charset || "utf-8").toLowerCase().replace(/^us-ascii$/, "utf-8")).decode(bytes); }
    catch { return new TextDecoder("utf-8").decode(bytes); }
  }
  function decodeQP(s, charset) {
    const bin = s.replace(/=\r?\n/g, "").replace(/=([0-9A-F]{2})/gi, (_, h) => String.fromCharCode(parseInt(h, 16)));
    return decodeBytes(bytesFromBinaryString(bin), charset);
  }
  function decodeB64(s, charset) {
    try { 
      // Como os programas de e-mail: para na linha em branco, ignora caractere estranho e lê bloco por bloco
      const blocos = s.replace(/^\s+/, "").replace(/\n[ \t]*\r?\n[\s\S]*$/, "").replace(/[^A-Za-z0-9+/=]/g, "").match(/[A-Za-z0-9+/]+=*/g) || [];
      return decodeBytes(bytesFromBinaryString(blocos.map(x => { x = x.replace(/=+$/, ""); return atob(x.length % 4 === 1 ? x.slice(0, -1) : x); }).join("")), charset);
    } catch { return s; }
  }
  function decodeWords(s) {
    return (s || "").replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (_, cs, enc, txt) =>
      enc.toUpperCase() === "B" ? decodeB64(txt, cs) : decodeQP(txt.replace(/_/g, " "), cs)).replace(/\?=\s+=\?/g, "");
  }

  // Lê o HTML como a pessoa vê, sem executar nada nem carregar imagem (DOMParser só monta a árvore)
  function htmlToText(html, anchors, info) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    info = info || {};
    const base = ((doc.querySelector("base[href]") || { getAttribute: () => "" }).getAttribute("href") || "").trim();
    // <base>, //site.com e "pagina" soltos: monta o endereço que o clique abriria
    const resolver = h => {
      h = String(h || "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
      if (/^(?:https?:|www\.)/i.test(h)) return h;
      if (/^(?:javascript|vbscript|data|blob|file):/i.test(h)) return h; // não é site: só vira sinal (E.linksPerigosos), nunca link
      if (/^\/\/[^/]/.test(h)) return "https:" + h;
      if (/^https?:\/\//i.test(base) && h && !/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(h)) { try { return new URL(h, base).href; } catch { return ""; } }
      return "";
    };
    // Página com campo de senha dentro do e-mail, ou formulário que manda os dados para fora
    const senha = doc.querySelector('input[type="password" i]');
    doc.querySelectorAll("form[action], [formaction]").forEach(fm => { const u = resolver(fm.getAttribute("action") || fm.getAttribute("formaction")); if (u) anchors.push({ text: "[formulário]", href: u }); });
    if (senha) { const fm = senha.closest("form"); info.formSenha = (fm && resolver(fm.getAttribute("action"))) || true; }
    doc.querySelectorAll('meta[http-equiv="refresh" i]').forEach(m => { const u = resolver(((m.getAttribute("content") || "").match(/url\s*=\s*['"]?([^'"]+)/i) || [])[1]); if (u) anchors.push({ text: "[redirecionamento automático]", href: u }); });
    doc.querySelectorAll("script,style,head,template,noscript").forEach(n => n.remove());
    // O que o e-mail esconde (texto invisível) não é o que a pessoa lê
    const ESCONDE = /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0(?:px|pt|em|%)?\s*(?:;|!|$)|opacity\s*:\s*0(?:\.0+)?\s*(?:;|!|$)|max-height\s*:\s*0(?:px)?\s*(?:;|!|$))/i;
    doc.querySelectorAll("[style], [hidden]").forEach(n => {
      if (!n.isConnected || !(n.hasAttribute("hidden") || ESCONDE.test(n.getAttribute("style") || ""))) return;
      if (/font-size/i.test(n.getAttribute("style") || "") && [...n.querySelectorAll("[style]")].some(x => /font-size\s*:\s*[1-9]/i.test(x.getAttribute("style")))) return; // truque comum de layout: 0 no pai, tamanho normal no filho
      n.remove();
    });
    doc.querySelectorAll("a[href], area[href]").forEach(a => {
      const href = resolver(a.getAttribute("href"));
      const txt = (a.textContent || a.getAttribute("alt") || "").trim();
      if (href) {
        anchors.push({ text: txt, href });
        if (a.tagName === "A" && /^(?:https?:|www\.)/i.test(href)) a.textContent = txt && !txt.includes(href) ? `${txt} ( ${href} )` : href;
      }
    });
    doc.querySelectorAll("img").forEach(img => { const alt = img.getAttribute("alt"); img.replaceWith(doc.createTextNode(alt ? `[imagem: ${alt}]` : "")); });
    doc.querySelectorAll("br").forEach(b => b.replaceWith("\n"));
    doc.querySelectorAll("p,div,tr,li,h1,h2,h3,h4,table").forEach(b => b.append("\n"));
    return (doc.body ? doc.body.textContent : "").replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").trim();
  }

  // As duas versões do e-mail (texto puro e HTML) dizem coisas diferentes? Compara as palavras
  function partesDiferentes(a, b) {
    const pal = t => new Set((E.fold(t).replace(/https?:\/\/\S+/g, " ").match(/[a-z]{4,}/g) || []));
    const x = pal(a), y = pal(b); if (x.size < 20 || y.size < 20) return false;
    let n = 0; x.forEach(w => { if (y.has(w)) n++; });
    return n / Math.min(x.size, y.size) < 0.2;
  }
  // Anexo .html/.svg: procura no código (nunca abre) o que monta um login, um arquivo ou um redirecionamento
  function examinarAnexo(nome, codigo, info) {
    const t = String(codigo || "").slice(0, 1500000), svg = /\.svgz?$/i.test(nome);
    const motivo = /<input[^>]+type\s*=\s*["']?password/i.test(t) ? "tem um campo de senha"
      : /msSaveOrOpenBlob|new\s+Blob\s*\(/i.test(t) && /atob\s*\(|Uint8Array|createObjectURL/i.test(t) ? "monta um arquivo escondido"
      : /<script/i.test(t) && /(?:document\.write|eval|unescape|fromCharCode|atob)\s*\(/i.test(t) ? "tem código embaralhado"
      : /(?:window\.|document\.|top\.|self\.)?location(?:\.href)?\s*=|location\.(?:replace|assign)\s*\(|http-equiv\s*=\s*["']?refresh/i.test(t) ? "leva para outra página sozinho"
      : svg && /<script|<foreignObject|\son\w+\s*=|javascript:/i.test(t) ? "é uma imagem com código dentro" : "";
    if (motivo) info.alertasAnexo.push({ nome, motivo });
  }
  // Convite de agenda (.ics): o texto do convite também é mensagem
  function lerConvite(ics) {
    const t = String(ics || "").replace(/\r?\n[ \t]/g, "");
    const pega = k => (t.match(new RegExp("^" + k + "(?:;[^:\\n]*)?:(.*)$", "im")) || [])[1] || "";
    const limpo = v => v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();
    const l = ["SUMMARY", "DESCRIPTION", "LOCATION", "URL"].map(k => limpo(pega(k))).filter(Boolean);
    return l.length ? "[Convite de agenda]\n" + l.join("\n") : "";
  }

  function extractBody(headers, rawBody, anchors, info, prof) {
    prof = prof || 0;
    const ct = (headers["content-type"] || ["text/plain"])[0];
    const cte = (((headers["content-transfer-encoding"] || [""])[0] || "").trim().toLowerCase().match(/^[a-z0-9-]+/) || [""])[0];
    const charset = (ct.match(/charset="?([^";\s]+)"?/i) || [])[1];
    const boundary = (ct.match(/boundary="([^"]+)"/i) || ct.match(/boundary=([^";\s]+)/i) || [])[1];
    if (/multipart\//i.test(ct) && boundary && prof < 12) {
      const parts = rawBody.split("--" + boundary).slice(1, 201).filter(p => !/^--\s*$/.test(p.trim()) && p.trim() !== "--");
      const alternativa = /multipart\/alternative/i.test(ct);
      let plain = "", html = "", extra = "";
      parts.forEach(p => {
        const sep = p.search(/\r?\n\r?\n/);
        if (sep < 0) return;
        const ph = E.parseHeaders(p.slice(0, sep).trim());
        const pb = p.slice(sep).replace(/^\r?\n\r?\n/, "");
        const pct = (ph["content-type"] || ["text/plain"])[0];
        const disp = (ph["content-disposition"] || [""])[0];
        const fname = nomeAnexo(disp, "filename") || nomeAnexo(pct, "name");
        if (/text\/calendar/i.test(pct) || /\.ics$/i.test(fname)) { const c = lerConvite(decodePart(ph, pb)); if (c && !extra.includes(c)) extra += "\n\n" + c; if (fname) info.attachments.push(fname); return; }
        // Texto com nome, mas mostrado no corpo ("inline"), é corpo: não se esconde como anexo
        const noCorpo = /^text\/(?:plain|html)/i.test(pct.trim()) && !/attachment/i.test(disp);
        if (!noCorpo && (fname || /attachment/i.test(disp))) {
          const nome = fname || "(anexo sem nome)"; info.attachments.push(nome);
          if (/\.(?:x?html?|shtml|svgz?|mht(?:ml)?)$/i.test(nome) || /text\/html|image\/svg/i.test(pct)) examinarAnexo(nome, decodePart(ph, pb), info);
          // e-mail anexado (.eml): o texto dele também conta
          if (/message\/rfc822/i.test(pct)) extra += "\n\n" + anexado(pb, anchors, info, prof);
          if (!/multipart/i.test(pct)) return;
        }
        if (/message\/rfc822/i.test(pct)) { extra += "\n\n" + anexado(pb, anchors, info, prof); return; }
        if (/multipart\//i.test(pct)) { const sub = extractBody(ph, pb, anchors, info, prof + 1); if (sub) { if (!plain && !html) plain = sub; else extra += "\n\n" + sub; } return; }
        const dec = decodePart(ph, pb);
        if (/text\/plain/i.test(pct)) { if (!plain) plain = dec; else if (!alternativa) extra += "\n\n" + dec; }
        else if (/text\/html/i.test(pct)) { const t = htmlToText(dec, anchors, info); if (!html) html = t; else extra += "\n\n" + t; }
      });
      // A pessoa vê o HTML: é ele que vale. O texto puro só entra se não houver HTML (ou se o HTML estiver vazio)
      let corpo = plain;
      if (html.replace(/\s/g, "").length > 1) {
        if (alternativa && plain && partesDiferentes(plain, html)) { info.partesDiferentes = true; corpo = html; }
        else corpo = alternativa || !plain ? html : plain + "\n\n" + html;
      }
      return corpo + extra;
    }
    let dec = cte === "base64" ? decodeB64(rawBody, charset) : cte === "quoted-printable" ? decodeQP(rawBody, charset) : rawBody;
    if (/text\/calendar/i.test(ct)) return lerConvite(dec) || dec;
    return /text\/html/i.test(ct) ? htmlToText(dec, anchors, info) : dec;
  }
  function anexado(raw, anchors, info, prof) {
    const i = raw.search(/\r?\n\r?\n/); if (i < 0) return "";
    return extractBody(E.parseHeaders(raw.slice(0, i).trim()), raw.slice(i).replace(/^\r?\n\r?\n/, ""), anchors, info, prof + 1);
  }
  // Nome do anexo: aceita filename="x", filename*=UTF-8''x%20y e nome em =?UTF-8?…?=
  function nomeAnexo(campo, chave) {
    const est = campo.match(new RegExp("\\b" + chave + "\\*(?:0\\*)?\\s*=\\s*([^']*)'[^']*'([^;\\s]+)", "i"));
    if (est) { try { return decodeURIComponent(est[2]); } catch { return est[2]; } }
    const m = campo.match(new RegExp("\\b" + chave + "\\*?0?\\s*=\\s*(?:\"([^\"]+)\"|([^;\\s]+))", "i"));
    return m ? decodeWords(m[1] || m[2]).trim() : "";
  }
  function decodePart(ph, pb) {
    const pct = (ph["content-type"] || ["text/plain"])[0];
    const cs = (pct.match(/charset="?([^";\s]+)"?/i) || [])[1];
    const enc = (((ph["content-transfer-encoding"] || [""])[0] || "").trim().toLowerCase().match(/^[a-z0-9-]+/) || [""])[0];
    return enc === "base64" ? decodeB64(pb, cs) : enc === "quoted-printable" ? decodeQP(pb, cs) : pb;
  }

  function looksLikeRawEmail(text) {
    return /^(received|return-path|delivered-to|authentication-results|message-id|dkim-signature|mime-version|x-[\w-]+|arc-[\w-]+):/im.test(text.slice(0, 4000))
      && /^(from|de):/im.test(text) ;
  }

  function parseRawEmail(raw) {
    raw = raw.replace(/\r\n/g, "\n");
    const sep = raw.search(/\n\n/);
    const headerText = sep >= 0 ? raw.slice(0, sep) : raw;
    const bodyRaw = sep >= 0 ? raw.slice(sep + 2) : "";
    const h = E.parseHeaders(headerText);
    const anchors = [];
    const info = { attachments: [], alertasAnexo: [] };
    const body = extractBody(h, bodyRaw, anchors, info);
    let text = body.trim();
    if (info.attachments.length) text += "\n\n[Anexos: " + info.attachments.join(", ") + "]";
    // Links que não aparecem no texto (atrás de imagem, mapa ou formulário)
    const fora = [...new Set(anchors.map(a => a.href))].filter(h => /^(?:https?:|www\.)/i.test(h) && !text.includes(h)).slice(0, 30);
    if (fora.length) text += "\n\n[Links do e-mail: " + fora.join(" ") + "]";
    return {
      sender: decodeWords((h["from"] || [""])[0]),
      subject: decodeWords((h["subject"] || [""])[0]),
      body: text,
      headers: headerText,
      anchors,
      attachments: info.attachments,
      eml: { partesDiferentes: !!info.partesDiferentes, formSenha: info.formSenha || false, alertasAnexo: info.alertasAnexo }
    };
  }

  // Texto colado: e-mail bruto, e-mail encaminhado com "De:/Assunto:", ou só o corpo
  function parsePasted(text) {
    if (looksLikeRawEmail(text)) return Object.assign({ kind: "raw" }, parseRawEmail(text));
    if (/^\s*(de|from)\s*:/im.test(text) && /^\s*(assunto|subject)\s*:/im.test(text)) return Object.assign({ kind: "forward" }, parseVisibleEmail(text));
    return null;
  }

  /* ---------------------------- QR Code ---------------------------- */
  async function decodeQrFromFile(file) {
    if (typeof jsQR !== "function") return [];
    try {
      const bmp = await createImageBitmap(file);
      const found = new Set();
      const tryScale = (scale) => {
        const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(bmp, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        const r = jsQR(data.data, w, h, { inversionAttempts: "attemptBoth" });
        if (r && r.data) found.add(r.data.trim());
      };
      const maxSide = Math.max(bmp.width, bmp.height);
      tryScale(Math.min(1, 1600 / maxSide));
      if (!found.size && maxSide > 800) tryScale(800 / maxSide);
      // Código do Pix volta como texto (quem recebe aparece no resultado); endereço de site volta como link
      return [...found].filter(d => /^000201/.test(d) || /^(https?:\/\/|www\.)/i.test(d) || /\.[a-z]{2,}\//i.test(d));
    } catch { return []; }
  }

  /* O texto lido de uma imagem parece uma mensagem (e-mail, SMS, chat, anúncio, ligação)?
     Uma imagem qualquer (um print do próprio ISCA, um meme, uma tela de app) não vira análise:
     só dá porcentagem o que parece mensagem. Devolve { ok, motivo, pistas }. */
  function pareceMensagem(raw, conf) {
    const t = String(raw || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const linhas = t.split(/\n+/).map(l => l.trim()).filter(Boolean);
    const palavras = (t.match(/[a-z0-9]{2,}/g) || []).length;
    // Telas do próprio ISCA (análise, biblioteca, academia, laudo). Marcas fortes só existem na interface do ISCA;
    // as fracas ("passo a passo", "como se proteger") aparecem também em avisos reais, então só contam junto de uma forte.
    const FORTES = [/detector local de phishing/, /nada e salvo/, /biblioteca de golpes/, /escanear e-?mail/, /academia isca/, /exemplo ficticio/,
      /inventados para estudo/, /guardia da privacidade/, /doutor siba/, /testar com exemplos/, /cole ou arraste um e-?mail/, /cabecalhos tecnicos/,
      /conferir um certificado/, /gatilhos usados/, /\bisca\b/, /\blumi\b/, /\btico\b/];
    const FRACAS = [/passo a passo/, /como se proteger/, /o que aconteceu aqui/, /proximo golpe/, /certificado de conclusao/, /onde voce recebeu/, /\bconcha\b/, /\bsinais\b/];
    const nf = FORTES.filter(r => r.test(t)).length, nfr = FRACAS.filter(r => r.test(t)).length;
    if (nf >= 2 || (nf >= 1 && nfr >= 1)) return { ok: false, motivo: "isca", pistas: 0 };
    const PISTAS = [
      /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/,                                                     // e-mail
      /\bhttps?:\/\/|\bwww\.|\b[a-z0-9-]+\.(com|net|org|br|io|me|ly|info|top|xyz|site|online|app|example)(\.br)?\b/, // link ou domínio
      /^\s*(de|from|para|to|assunto|subject|remetente|enviado|data|cc)\s*:/m,                        // cabeçalho
      /\b(ola|oi|prezad[oa]s?|car[oa]s?|bom dia|boa tarde|boa noite|querid[oa]|hello|hi|dear|mae|pai|filh[oa]|pessoal|galera)\b/,  // saudação
      /\b(atenciosamente|att|obrigad[oa]|equipe|abracos?|beijos?|regards|cordialmente)\b/,           // despedida
      /r\$|us\$|\bpix\b|\bboleto\b|\bpagamento\b|\bfatura\b|\btransfer|\bdeposito\b|\bbitcoin\b|\breembolso\b/, // dinheiro
      /\b0800\b|\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b|\b\d{5,6}\b/,                                // telefone ou código curto
      /\b(clique|acesse|confirme|atualize|pague|regularize|baixe|responda|ligue|envie|digite|informe|cadastre|resgate|desbloqueie|verifique|veja|abra|autorize|compartilhe|conferir|confira|segue|anexo|em anexo)\b/, // pedido de ação
      /\b(sua conta|seu cartao|sua senha|codigo|bloquead|suspens|vence|vencimento|prazo|hoje|urgente|imediat|encomenda|entrega|premio|ganhou)\b/, // assunto típico
      /\b(sms|whatsapp|mensagem|chamada|ligacao|digitando|online|visto por ultimo|anuncio|patrocinado)\b/  // tela de mensagem
    ];
    const pistas = PISTAS.filter(r => r.test(t)).length;
    const prosa = linhas.filter(l => (l.match(/[a-z]{2,}/g) || []).length >= 4).length;
    const fala = /\b(voce|voces|vc|seu|sua|seus|suas|te|teu|tua|lhe|you|your)\b/.test(t); // fala com quem lê
    // Leitura ruim (foto, desenho, textura) gera letras soltas que imitam pistas: com confiança baixa, pede mais
    const fraco = typeof conf === "number" && conf < 55;
    const ok = palavras >= 4 && (fraco
      ? pistas >= 3 && prosa >= 2
      : (pistas >= 3 || (pistas >= 2 && prosa >= 1) || (pistas >= 1 && prosa >= 1 && fala)));
    return { ok, motivo: ok ? "" : "nao-mensagem", pistas };
  }

  K.parsers = { lerConvite, pareceMensagem, parseVisibleEmail, parseRawEmail, parsePasted, looksLikeRawEmail, decodeQrFromFile, cleanOcr };
})();
