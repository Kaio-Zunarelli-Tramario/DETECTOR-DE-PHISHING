/* =====================================================================
   ISCA — Leitura de entradas: print (OCR), texto colado, arquivo .eml, QR
   ===================================================================== */
(function () {
  const K = window.ISCA;
  const E = K.engine;
  const EMAIL_RE = /[a-zA-Z0-9._%+-]{1,64}@[a-zA-Z0-9.-]{1,253}\.[a-zA-Z]{2,}/;

  /* Tetos: mensagem de verdade não chega perto deles; texto feito para travar, sim.
     O que passa do teto fica de fora e entra em "incompleto", para a tela avisar. Nunca em silêncio. */
  const MB = 1024 * 1024;
  const TETO = { texto: 500000, linha: 2000, cabecalho: 256 * 1024, campo: 8000, anexoHtml: MB, codificado: 20 * MB, virouTexto: 2 * MB, links: 2000, partes: 400, imagem: 20 * MB, pixels: 40e6, ladoQr: 1200, tags: 11000 };
  const marca = (info, motivo) => { const l = info.incompleto = info.incompleto || []; if (!l.includes(motivo)) l.push(motivo); };
  // Corta o miolo e guarda as duas pontas: o pedido do golpe costuma estar numa delas
  function cortar(t, max, info, motivo, emenda = "\n\n") {
    if (t.length <= max) return t;
    marca(info, motivo); const fim = Math.floor(max / 5);
    return t.slice(0, max - fim) + emenda + t.slice(-fim);
  }

  // Linhas que são só interface do webmail (botões, pastas, datas)
  const UI_NOISE = /^(responder( a todos)?|encaminhar|reply( all)?|forward|arquivar|archive|excluir|delete|apagar|spam|mover|move|mais|more|marcar como (nao )?lida|caixa de entrada|inbox|para mim|to me|eu|me|traduzir mensagem|translate message|mostrar detalhes|exibir mais|imprimir|print|voltar|anterior|proxima|\d+ de \d+|[\d:]+\s?(am|pm)?|hoje|ontem|today|yesterday|ha \d+ (minutos?|horas?|dias?)|\(\d+ (minutos?|horas?|dias?) atras\)|foco|outros|focused|other|lixo eletronico|junk|filtrar|filter|selecionar|novo email|nova mensagem|compose|escrever|pesquisar.*|search.*|[<>|·•\-–—_=~*#]+)$/;
  const BUTTONS_ONLY = /^((responder( a todos)?|encaminhar|reply( all)?|forward|arquivar|excluir|spam|mover|mais|more|imprimir)[\s|·•\-–—]*)+$/;
  // Barra de botões do webmail lida numa linha só ("< Arquivar Spam Excluir"), com o que sobra dos ícones
  const BARRA = /^(?:(?:responder(?: a todos)?|encaminhar|reply|forward|arquivar|archive|excluir|delete|apagar|spam|mover|mais|more|imprimir|voltar|denunciar|marcar como (?:nao )?lida|adiar|caixa de entrada|inbox)|[^a-z0-9\s]{1,3}|[a-z0-9])(?:\s+(?:(?:responder(?: a todos)?|encaminhar|reply|forward|arquivar|archive|excluir|delete|apagar|spam|mover|mais|more|imprimir|voltar|denunciar|marcar como (?:nao )?lida|adiar|caixa de entrada|inbox)|[^a-z0-9\s]{1,3}|[a-z0-9](?![a-z0-9])))*$/;
  // "para mim" com a setinha do Gmail, que o OCR lê como v, y ou ~
  const PARA_MIM = /^(?:para|to) (?:mim|me|eu)\b.{0,3}$/;
  const HORA_FIM = /[\s,·|-]{0,6}(?:(?:seg|ter|qua|qui|sex|sab|dom)[a-z.]{0,8},?\s{0,3})?(?:\d{1,2} de [a-zç.]{3,9}\.?(?: de \d{4})?,?\s{0,3})?\d{1,2}[:h]\d{2}\s{0,3}(?:\([^)]{0,30}\)?)?.{0,6}$/i;
  const COLA_ASSUNTO = /\s{1,6}(?:caixa de entrada|inbox)\s{0,4}[x×✕*]?\s{0,4}$/i;
  const DATE_LINE = /^((seg|ter|qua|qui|sex|s[aá]b|dom|mon|tue|wed|thu|fri|sat|sun)[a-z.\-]*,?\s)?\d{1,2}(\/|\sde\s|\s)[\w\/]{2,12}(\/|\sde\s|\s)?\d{0,4}.{0,20}\d{1,2}[:h]\d{2}/i;
  const RECIPIENT = /^(para|to|cc|cco|bcc|destinat[aá]rio|enviado para)\s*[:\-]/i;
  const META = /^(enviado|sent|data|date|enviada em|recebido)\s*[:\-]/i;

  // ---- Endereço quebrado pela leitura da tela ("www . loja . com / x", "https: //", "loja-\nfalsa.com") ----
  // Só conserta quando há prova de que é um endereço: https/www antes, "/" ou ".br" depois, "@", hífen ou número no nome.
  // Sem isso, "Fui ao mercado. Com isso…" viraria o site mercado.com, que ninguém escreveu.
  const FINAL_LINK = "com|br|net|org|gov|io|info|xyz|me|co|online|site|top|click|shop|app|vip|store|live|link|ly|sbs|cfd|icu|cc|gl|life|club|digital|cloud|website|space|fun|bond|lat|dev|ai|edu|jus|coop";
  const EH_FINAL = new RegExp("^(?:" + FINAL_LINK + ")$", "i"), FINAL_SEM_SENTIDO = /^(?:xyz|ly|sbs|cfd|icu|gl|gov|org)$/i; // nenhum destes é palavra em português
  const NOME_COMUM_HIFEN = /(?:^e-mail|-(?:feira|se|lo|la|los|las|me|te|nos|lhe|lhes))$/i;
  const SOLTO = new RegExp("(^|[^\\wÀ-ÿ.-])([a-z0-9][a-z0-9-]{0,62}(?:\\.[a-z0-9-]{1,63}){0,6})([ \\t]{0,3}[.,][ \\t]{0,3})(" + FINAL_LINK + ")(?![\\wÀ-ÿ-])([ \\t]{0,3}[.,][ \\t]{0,3}br(?![\\wÀ-ÿ-]))?([ \\t]{0,2}/[ \\t]?(?=[a-z0-9]))?", "gi");
  function ligarSolto(m, antes, nome, sep, final, br, barra) {
    const inteiro = sep === "." && (!br || br === ".br"), mesmaCaixa = final === final.toLowerCase() || nome === nome.toUpperCase();
    const prova = antes === "@" || br || barra || (/[a-z]/i.test(nome) && /[-\d]/.test(nome) && !NOME_COMUM_HIFEN.test(nome)) || (!sep.includes(",") && FINAL_SEM_SENTIDO.test(final));
    if (inteiro ? !barra : !(prova && mesmaCaixa && /[a-z]/i.test(nome))) return m;
    return antes + nome + "." + final + (br ? ".br" : "") + (barra ? "/" : "");
  }
  // Depois de https:// ou www. é endereço com certeza: junta os pedaços até o final conhecido (.com, .br…), mesmo na linha de baixo
  function ligarComInicio(t) {
    const comeco = /https?:\/\/|\bwww\./gi, parte = /[a-z0-9-]{1,63}/iy, sepRe = /[ \t]{0,3}[.,][ \t]{0,3}\n?|[ \t]/y;
    let out = "", pos = 0, m;
    while ((m = comeco.exec(t))) {
      let i = m.index + m[0].length, host = "", emendou = false, ultimo = "";
      for (let n = 0; n < 10; n++) {
        parte.lastIndex = i; const l = parte.exec(t); if (!l) break;
        let lab = l[0]; i += lab.length;
        if (lab.endsWith("-") && /^\n[a-z0-9]/.test(t.slice(i, i + 2))) { parte.lastIndex = i + 1; const r = parte.exec(t)[0]; lab += r; i += 1 + r.length; emendou = true; }
        host += lab; ultimo = lab;
        sepRe.lastIndex = i; const sp = sepRe.exec(t); if (!sp) break;
        parte.lastIndex = i + sp[0].length; const prox = parte.exec(t); if (!prox) break;
        if (sp[0] !== ".") {
          const cheio = EH_FINAL.test(ultimo) && host.includes(".");
          if (cheio ? !/^br$/i.test(prox[0]) || ultimo.toLowerCase() === "br" : false) break;
          if (/^[A-Z]/.test(prox[0]) && host !== host.toUpperCase()) break;
          if (/^[ \t]$/.test(sp[0]) && !EH_FINAL.test(prox[0])) break;
          emendou = true;
        }
        host += "."; i += sp[0].length;
      }
      if (!emendou || !EH_FINAL.test(ultimo)) { host = ""; i = m.index + m[0].length; if (!emendou) { const h = /^[a-z0-9.-]{1,253}/i.exec(t.slice(i, i + 253)); if (h) { host = h[0]; i += host.length; } } }
      out += t.slice(pos, m.index) + m[0] + host; pos = i;
      const b = host && /^[ \t]{1,2}\/[ \t]?(?=[a-z0-9])/i.exec(t.slice(pos, pos + 6)); if (b) { out += "/"; pos += b[0].length; }
      comeco.lastIndex = pos;
    }
    return (out + t.slice(pos))
      // o caminho também quebra de linha: "https://loja.com/\npedido?id=1"
      .replace(/((?:https?:\/\/|www\.)[^\s<>"']{3,300}[\/?=&-])\n(?=[a-z0-9]\S{0,200}[\/?=&\d])/gi, "$1");
  }
  function consertarLinks(t) {
    return ligarComInicio(t
      .replace(/\bh[tl]{1,2}p(s?)\s{0,2}[:;]?\s{0,2}\/\s{0,2}\/[ \t]{0,2}(?=[a-z0-9])/gi, "http$1://")
      .replace(/\b(https?)\s{0,2}:\s{0,2}\/?(?=[a-z0-9-]{2,63}\.[a-z0-9-]{2})/gi, "$1://")
      .replace(/\bwww(?:\s{0,2}[.,]\s{0,2}|[ \t])(?=[a-z0-9-]{2,63}\s{0,3}[.,])/gi, "www."))
      .replace(SOLTO, ligarSolto)
      // "abc,com" sem espaço: só quando não vem uma palavra comum em seguida ("queijo,com presunto")
      .replace(/(^|[^\wÀ-ÿ.,-])([a-z0-9-]{3,63}),(com|br|net|org|online|site|top|click|shop|app)(?![\wÀ-ÿ-])(?=\s*$|\s*\n|[/.)!?]|\s+(?:https?:|www\.|\S{1,64}@))/gi, "$1$2.$3");
  }

  function cleanOcr(str) {
    return consertarLinks(str
      .replace(/\r\n/g, "\n")
      .replace(/\s{0,5}@\s{0,5}/g, "@")
      // erros típicos do OCR: "@" lido como Q/©/®, ponto lido como vírgula ou espaço
      .replace(/<([A-Za-z0-9._%+-]{2,64})[Q©®]([a-z0-9-]+(?:\.[a-z0-9-]+)+)>/g, "<$1@$2>")
      .replace(/\b([a-z0-9._%+-]{2,64})[©®]([a-z0-9-]+(?:\.[a-z0-9-]+)+)\b/g, "$1@$2")
      .replace(/\b([a-z0-9]{1,30}(?:[._-][a-z0-9]{1,30}){1,4})\s?[©®]\s?(?=[a-z0-9-]{1,63}(?:\s{0,2}\.\s{0,2}[a-z0-9-]{1,63})+)/g, "$1@")
      // dentro de < > não há espaço: "<pedidos@loja com br>" perdeu os pontos na leitura
      .replace(/<([a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,120}) ([a-z]{2,10})(?: (br))?>/gi, (m, a, b, c) => "<" + a.replace(/\.$/, "") + "." + b + (c ? "." + c : "") + ">")
      .replace(/[“”]/g, "\"").replace(/[‘’]/g, "'")
      .replace(/ /g, " "));
  }

  // A tela quebra a frase no fim da linha, e "nova conta / bancária" deixa de ser lido como uma coisa só. Emenda o que é a mesma frase
  function emendar(linhas) {
    const out = [];
    for (const l of linhas) {
      const a = out[out.length - 1];
      const segue = a && a.length + l.length < 1500 && !/[.!?;:]$/.test(a) && !/^\S*(?:https?:|www\.)\S*$/i.test(a) && !/^https?:|^www\./i.test(l)
        && (/^[a-zà-ÿ]/.test(l) && !UI_NOISE.test(E.fold(a)) || a.length >= 40 && (/^[\d(R]/.test(l) && !/^\d+\s*[.)-]\s/.test(l) || /(?:,|\s(?:de|da|do|das|dos|em|no|na|nos|nas|o|a|os|as|e|ou|para|por|com|sem|seu|sua|que|ao|à|pelo|pela|R\$))$/i.test(a)));
      if (segue && !DATE_LINE.test(l) && !DATE_LINE.test(a)) out[out.length - 1] = a + " " + l; else out.push(l);
    }
    return out;
  }

  // Interpreta texto de print ou de e-mail colado
  function parseVisibleEmail(rawText) {
    const info = { incompleto: [] };
    const text = cleanOcr(cortar(String(rawText || ""), TETO.texto, info, "corpo"));
    const temEmail = l => l.slice(0, TETO.linha).match(EMAIL_RE);
    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    let sender = "", subject = "", senderIdx = -1;
    const body = [];

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!sender && /^(de|from|remetente)\s*[:\-]/i.test(line)) {
        const rest = line.replace(/^(de|from|remetente)\s*[:\-]+\s*/i, "").trim();
        if (temEmail(rest)) sender = rest;
        else if (lines[i + 1] && temEmail(lines[i + 1]) && !RECIPIENT.test(lines[i + 1])) { sender = rest + " <" + temEmail(lines[i + 1])[0] + ">"; i++; }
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
        const m = l.length < 140 && l.match(EMAIL_RE);
        if (m) {
          sender = l.replace(/(?<!\s)\s*(para mim|to me).*$/i, "").replace(/(?<!\s)\s*\d{1,2}[:h]\d{2}.*$/, "").trim();
          if (!/[<>]/.test(sender) && sender !== m[0]) sender = sender.replace(m[0], "").replace(/[()]/g, "").trim() + " <" + m[0] + ">";
          senderIdx = i;
          // Assunto costuma vir antes do remetente (Gmail/Outlook)
          if (!subject) {
            for (let j = i - 1; j >= 0; j--) {
              const c = body[j];
              const fc = E.fold(c);
              if (c.length >= 6 && c.length <= 140 && !UI_NOISE.test(fc) && !EMAIL_RE.test(c) && !/^https?:/i.test(c)) { subject = c.replace(COLA_ASSUNTO, ""); body.splice(j, 1); i--; senderIdx = i; break; }
            }
          }
          body.splice(i, 1);
          break;
        }
      }
    }

    // Webmail com o endereço cortado: "Jusbrasil <...> 09:12", ou só o nome em cima de "para mim". Fica o NOME; endereço não se inventa
    if (!sender) {
      const alto = Math.min(body.length, 12);
      for (let i = 0; i < alto; i++) {
        const l = body[i], cortado = /^[^<>@]{2,60}<\s*(?:\.{2,}|…|[^@<>]{0,40}(?:\.{3}|…))\s*>?/.exec(l), acimaDeMim = body[i + 1] && PARA_MIM.test(E.fold(body[i + 1])) && l.length <= 80;
        if (!cortado && !acimaDeMim) continue;
        const nome = l.replace(/<.*$/, "").replace(HORA_FIM, "").trim();
        if (nome.length < 2 || !/[a-zà-ÿ]{2}/i.test(nome) || BARRA.test(E.fold(nome))) continue;
        sender = nome; body.splice(i, 1); senderIdx = i;
        if (!subject) for (let j = i - 1; j >= 0; j--) {
          const c = body[j].replace(COLA_ASSUNTO, ""), fc = E.fold(c);
          if (c.length >= 4 && c.length <= 140 && !UI_NOISE.test(fc) && !BARRA.test(fc) && !/^https?:/i.test(c)) { subject = c; body.splice(j, 1); senderIdx = i - 1; break; }
        }
        break;
      }
    }

    const start = senderIdx >= 0 ? Math.max(0, senderIdx) : 0;
    let bodyLines = body.slice(start).filter(l => {
      const fl = E.fold(l);
      return !UI_NOISE.test(fl) && !BUTTONS_ONLY.test(fl) && !BARRA.test(fl) && !PARA_MIM.test(fl) && !DATE_LINE.test(l) && !(fl.length < 3);
    });
    if (bodyLines.length === 0) bodyLines = body;
    bodyLines = emendar(bodyLines);

    if (!subject) {
      for (let i = 0; i < Math.min(3, bodyLines.length); i++) {
        const c = bodyLines[i];
        if (c.length >= 6 && c.length <= 110 && !/^https?:\/\//i.test(c) && !EMAIL_RE.test(c) && !/^[a-zà-ÿ]/.test(bodyLines[i + 1] || "") && !/^(ol[aá]|oi|prezad|caro|bom dia|boa tarde|boa noite|dear|hi|hello)\b/i.test(c)) { subject = c.replace(COLA_ASSUNTO, ""); bodyLines.splice(i, 1); break; }
      }
    }
    return { sender, subject, body: bodyLines.join("\n") || text.trim(), incompleto: info.incompleto };
  }

  /* ---------------------------- E-mail bruto / .eml ---------------------------- */
  function bytesFromBinaryString(s) { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
  function decodeBytes(bytes, charset) {
    try { return new TextDecoder((charset || "utf-8").toLowerCase().replace(/^us-ascii$/, "utf-8")).decode(bytes); }
    catch { return new TextDecoder("utf-8").decode(bytes); }
  }
  function decodeQP(s, charset) {
    const t = s.replace(/=\r?\n/g, ""), b = new Uint8Array(t.length); let n = 0; // letra por letra: 20 MB cheios de "=41" sem uma função por código
    const hex = c => c >= 48 && c <= 57 ? c - 48 : c >= 65 && c <= 70 ? c - 55 : c >= 97 && c <= 102 ? c - 87 : -1;
    for (let i = 0; i < t.length; i++) {
      const c = t.charCodeAt(i);
      if (c === 61 && i + 2 < t.length) { const a = hex(t.charCodeAt(i + 1)), d = hex(t.charCodeAt(i + 2)); if (a >= 0 && d >= 0) { b[n++] = a * 16 + d; i += 2; continue; } }
      b[n++] = c & 255;
    }
    return decodeBytes(b.subarray(0, n), charset);
  }
  function decodeB64(s, charset) {
    try { 
      // Ignora caractere estranho e lê bloco por bloco. Depois de uma linha em branco só continua se ainda for código:
      // o rodapé que a lista de e-mails cola no fim é texto, com espaços
      const partes = s.replace(/^\s+/, "").split(/\n[ \t]*\r?\n/), junto = [partes[0]];
      for (let i = 1; i < partes.length; i++) { const p = partes[i].trim(); if (!p) continue; if (!/^[A-Za-z0-9+/=_\r\n-]+$/.test(p) || p.replace(/\s/g, "").length < 8) break; junto.push(p); }
      const blocos = junto.join("\n").replace(/[^A-Za-z0-9+/=]/g, "").match(/[A-Za-z0-9+/]+=*/g) || [];
      return decodeBytes(bytesFromBinaryString(blocos.map(x => { x = x.replace(/(?<!=)=+$/, ""); return atob(x.length % 4 === 1 ? x.slice(0, -1) : x); }).join("")), charset);
    } catch { return s; }
  }
  function decodeWords(s) {
    return (s || "").replace(/=\?([^?]+)\?([BbQq])\?([^?]*)\?=/g, (_, cs, enc, txt) =>
      enc.toUpperCase() === "B" ? decodeB64(txt, cs) : decodeQP(txt.replace(/_/g, " "), cs)).replace(/\?=\s+=\?/g, "");
  }

  /* DOM do e-mail: um <form> com um campo chamado "getAttribute" ou "remove" toma o lugar da função de mesmo nome.
     Por isso nada é chamado direto no elemento: sempre a função original do navegador, aplicada nele. */
  function nativo(nomes, k) {
    for (const n of nomes) { const P = typeof window[n] === "function" && window[n].prototype, d = P && Object.getOwnPropertyDescriptor(P, k); if (d) return d; }
    return null;
  }
  const DO_ELEMENTO = ["Element", "Node"], DO_DOCUMENTO = ["Document", "Node"];
  const chamar = (el, k, ...a) => { const d = nativo(DO_ELEMENTO, k); return d && typeof d.value === "function" ? d.value.apply(el, a) : el[k](...a); };
  const ler = (el, k) => { const d = nativo(DO_ELEMENTO, k); return d && d.get ? d.get.call(el) : el[k]; };
  const chamarDoc = (doc, k, ...a) => { const d = nativo(DO_DOCUMENTO, k); return d && typeof d.value === "function" ? d.value.apply(doc, a) : doc[k](...a); };
  const lerDoc = (doc, k) => { const d = nativo(DO_DOCUMENTO, k); return d && d.get ? d.get.call(doc) : doc[k]; };
  const atr = (el, k) => chamar(el, "getAttribute", k);
  const textoDe = el => ler(el, "textContent") || "";

  // Cor escrita no estilo → [r, g, b]; "" quando não dá para saber
  const CORES = { white: [255, 255, 255], black: [0, 0, 0] };
  function lerCor(v) {
    v = String(v || "").trim().toLowerCase().replace(/(?<!\s)\s*!important$/, "");
    if (CORES[v]) return CORES[v];
    let m = v.match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/);
    if (m) { const h = m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]; return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
    m = v.match(/^rgb\(\s*(\d{1,3})(?:\s+|\s*,\s*)(\d{1,3})(?:\s+|\s*,\s*)(\d{1,3})\s*\)$/);
    return m ? [+m[1], +m[2], +m[3]] : "";
  }
  const valorCss = (css, prop) => (css.match(new RegExp("(?:^|;)\\s*" + prop + "\\s*:\\s*([^;]{1,200})", "i")) || [])[1] || "";
  const estiloDe = el => String(atr(el, "style") || "").slice(0, 4000);
  // Fundo em que o texto aparece. Só responde quando está escrito no próprio e-mail; na dúvida, null (não se esconde nada)
  function fundoDe(el, folha) {
    for (let n = el, i = 0; n; n = ler(n, "parentNode"), i++) {
      if (i > 60) return null;
      if (i && ler(n, "nodeType") !== 1) break; // chegou ao documento
      const css = estiloDe(n), bg = valorCss(css, "background(?:-color)?") || atr(n, "bgcolor") || "";
      if (atr(n, "background") || /background-image|url\(|gradient/i.test(css) || (folha && atr(n, "class"))) return null;
      if (bg && !/^\s*(?:transparent|none|inherit)/i.test(bg)) return lerCor(bg) || null;
    }
    return folha ? null : CORES.white;
  }

  // O texto pede uma ação? E pede algo que não se entrega (senha, código, dinheiro)?
  const PEDE = /\b(?:clique|acesse|informe|confirme|envie|mande|pague|transfira|deposite|digite|responda|ligue|baixe|instale|abra|atualize|regularize|cadastre|preencha|resgate|libere|desbloqueie|verifique|valide|click|enter|send|pay|confirm|verify)\b/;
  const PEDE_GRAVE = /\b(?:informe|confirme|envie|mande|pague|transfira|deposite|digite|responda|passe|atualize|valide|enter|send|pay|confirm|verify)\b[^.\n]{0,80}\b(?:senhas?|codigos?|token|pix|cartao|cpf|boleto|taxa|dinheiro|password|passcode|gift cards?)\b/;

  // Lê o HTML como a pessoa vê, sem executar nada nem carregar imagem (DOMParser só monta a árvore)
  function htmlToText(html, anchors, info) {
    info = info || {};
    html = cortar(String(html || ""), TETO.virouTexto, info, "corpo");
    // Etiquetas demais travam o navegador (o tempo cresce com o quadrado). O começo e o fim são lidos como sempre; o miolo passa pelo
    // leitor simples, que é linear: o texto e os links dele continuam na análise
    let miolo = null;
    { let n = 0; for (let i = html.indexOf("<"); i >= 0; i = html.indexOf("<", i + 1)) n++;
      if (n > TETO.tags) {
        let a = -1, b = html.length; for (let k = 0; k < TETO.tags * 0.7; k++) a = html.indexOf("<", a + 1); for (let k = 0; k < TETO.tags * 0.3; k++) b = html.lastIndexOf("<", b - 1);
        miolo = E.lerHtml("<p>" + html.slice(a, b) + "</p><br>"); html = html.slice(0, a) + "\n" + html.slice(b); marca(info, "corpo");
      } }
    const doc = new DOMParser().parseFromString(html, "text/html");
    const todos = (sel, max = Infinity, motivo = "corpo") => {
      const l = [...chamarDoc(doc, "querySelectorAll", sel)]; if (l.length <= max) return l;
      marca(info, motivo); const fim = Math.floor(max / 4); return l.slice(0, max - fim).concat(l.slice(-fim)); // começo e fim da lista
    };
    // Um elemento que dá erro é pulado, e a tela avisa: não derruba a leitura do resto
    const cada = (lista, f) => lista.forEach(el => { try { f(el); } catch { marca(info, "corpo"); } });
    const base = String((todos("base[href]").map(b => atr(b, "href"))[0]) || "").trim();
    // <base>, //site.com e "pagina" soltos: monta o endereço que o clique abriria
    const resolver = h => {
      h = String(h || "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
      if (/^(?:https?:|www\.)/i.test(h)) return h;
      if (/^(?:javascript|vbscript|data|blob|file|search-ms|search|ms-[a-z]+):/i.test(h)) return h; // não é site: só vira sinal (E.linksPerigosos), nunca link
      if (/^\/\/[^/]/.test(h)) return "https:" + h;
      if (/^https?:\/\//i.test(base) && h && !/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(h)) { try { return new URL(h, base).href; } catch { return ""; } }
      return "";
    };
    // Página com campo de senha dentro do e-mail, ou formulário que manda os dados para fora
    cada(todos("form[action], [formaction]", TETO.links, "links"), fm => { const u = resolver(atr(fm, "action") || atr(fm, "formaction")); if (u) anchors.push({ text: "[formulário]", href: u }); });
    const senha = todos('input[type="password" i]')[0];
    if (senha) { info.formSenha = true; cada([senha], s => { const fm = chamar(s, "closest", "form"); info.formSenha = (fm && resolver(atr(fm, "action"))) || true; }); }
    cada(todos('meta[http-equiv="refresh" i]', TETO.links, "links"), m => { const u = resolver(((atr(m, "content") || "").match(/url\s*=\s*['"]?([^'"]+)/i) || [])[1]); if (u) anchors.push({ text: "[redirecionamento automático]", href: u }); });
    const folha = todos("style").some(s => /background/i.test(textoDe(s))); // o fundo pode vir da folha de estilo
    cada(todos("script,style,head,template"), n => chamar(n, "remove"));
    // Texto que a pessoa vê, mas escrito dentro do estilo (::before { content: "…" })
    const doEstilo = (html.match(/content\s*:\s*(?:"[^"<>]{20,2000}"|'[^'<>]{20,2000}')/gi) || []).slice(0, 50).map(x => x.replace(/^[^"']*["']|["']$/g, "")).filter(x => PEDE.test(E.fold(x)));
    // O que o e-mail esconde (texto invisível) não é o que a pessoa lê
    // Como no navegador: valor que não existe é ignorado e, entre os que valem, vence o último (ou o que tem !important)
    const VALE = { display: /^(?:none|block|inline|inline-block|flex|inline-flex|grid|inline-grid|flow-root|contents|list-item|table|inline-table|table-(?:row|cell|caption|column|row-group|header-group|footer-group|column-group)|initial|inherit|unset|revert)$/, visibility: /^(?:hidden|visible|collapse|initial|inherit|unset|revert)$/,
      "font-size": /^(?:0|\+?(?:\d+(?:\.\d+)?|\.\d+)(?:px|pt|pc|em|rem|ex|ch|cm|mm|in|vw|vh|%)|(?:xx?-)?(?:small|large)|medium|smaller|larger|initial|inherit|unset|revert|calc\(.*\))$/, opacity: /^(?:\d+(?:\.\d+)?|\.\d+)%?$/, "max-height": /^(?:0|\+?(?:\d+(?:\.\d+)?|\.\d+)[a-z%]+|none|auto|initial|inherit|unset)$/, overflow: /^(?:hidden|clip|visible|auto|scroll)(?: \w+)?$/ };
    const regras = css => {
      const o = {}, forte = {};
      css.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, "").split(";").forEach(x => {
        const k = x.indexOf(":"); if (k < 0) return; const p = x.slice(0, k).trim().toLowerCase(); let v = x.slice(k + 1).trim().toLowerCase(); if (!VALE[p]) return;
        const imp = /!\s*important$/.test(v); v = v.replace(/(?<!\s)\s*!\s*important$/, ""); if (!VALE[p].test(v) || (forte[p] && !imp)) return; o[p] = v; forte[p] = imp;
      });
      return o;
    };
    const zero = v => v !== undefined && parseFloat(v) === 0;
    const escondeCss = o => o.display === "none" || /^(?:hidden|collapse)$/.test(o.visibility || "") || zero(o["font-size"]) || zero(o.opacity) || (zero(o["max-height"]) && /^(?:hidden|clip)/.test(o.overflow || ""));
    const FORA_DA_TELA = /(?:^|;)\s*(?:text-indent|(?:margin-)?(?:left|top))\s*:\s*-\d{3,}/i;
    const comEstilo = todos("[style]").map(n => { let css = ""; try { css = estiloDe(n); } catch { marca(info, "corpo"); } return { n, css, r: regras(css), fonte: parseFloat((css.match(/font-size\s*:\s*(\d{0,4}(?:\.\d+)?)(?:px|pt)/i) || [])[1]) }; });
    // Truque comum de layout: letra 0 no pai e tamanho normal no filho. Marca quem tem filho legível
    const filhoLegivel = new Set(), filhoComLetra = new Set(), filhoNormal = new Set(), filhoVisivel = new Set();
    comEstilo.forEach(x => {
      const sobe = (marcados, sim) => { if (sim) for (let p = ler(x.n, "parentNode"); p && !marcados.has(p); p = ler(p, "parentNode")) marcados.add(p); };
      try { sobe(filhoLegivel, x.fonte > 2); sobe(filhoNormal, x.fonte >= 6); sobe(filhoComLetra, /^[1-9]/.test(x.r["font-size"] || "")); sobe(filhoVisivel, x.r.visibility === "visible"); } catch { marca(info, "corpo"); }
    });
    const escondido = [];
    const tirar = (n, semPedido) => {
      const t = textoDe(n).replace(/\s+/g, " ").trim();
      // Só o jeito de esconder que pode enganar o próprio leitor passa por aqui: se o trecho pede algo, continua na análise
      // (o resto sai mesmo pedindo "clique": é a prévia comum de loja; mas pedido de senha, código ou dinheiro nunca some)
      if ((semPedido ? PEDE : PEDE_GRAVE).test(E.fold(t.slice(0, 200000)))) return;
      if (t) escondido.push(t); chamar(n, "remove");
    };
    cada(comEstilo, ({ n, r }) => {
      if (!escondeCss(r) || !ler(n, "isConnected")) return;
      if (r.display !== "none" && !zero(r.opacity) && (filhoComLetra.has(n) && !/^(?:hidden|collapse)$/.test(r.visibility || "") || filhoVisivel.has(n))) return;
      tirar(n);
    });
    // style="display:block" vence o atributo hidden
    cada(todos("[hidden]"), n => { const v = regras(estiloDe(n)).display; if (ler(n, "isConnected") && (!v || v === "none")) tirar(n); });
    cada(comEstilo, ({ n, css, fonte }) => {
      if (!ler(n, "isConnected") || !textoDe(n).trim()) return;
      const some = (fonte <= 2 && !filhoLegivel.has(n)) || (FORA_DA_TELA.test(css) && (/position\s*:\s*(?:absolute|fixed)/i.test(css) || /text-indent|margin-/i.test(css)))
        || (/(?:^|;)\s*height\s*:\s*0(?:px)?\s*(?:;|!|$)/i.test(css) && /overflow\s*:\s*hidden/i.test(css));
      if (some) tirar(n, true);
    });
    // Letra da mesma cor do fundo. Quem tem filho com cor própria fica: o filho pode ser visível
    let conferidos = 0;
    cada(comEstilo.map(x => x.n).concat(todos("font[color]")), n => {
      const cor = lerCor(valorCss(estiloDe(n), "color") || atr(n, "color")); if (!cor || !ler(n, "isConnected") || !textoDe(n).trim()) return;
      const fundo = fundoDe(n, folha); if (!fundo || cor.some((c, i) => Math.abs(c - fundo[i]) > 8)) return;
      if (++conferidos > 200 || chamar(n, "querySelectorAll", "[style],[color],[bgcolor]").length) return;
      tirar(n, true);
    });
    /* Quase invisível (letra de 3px, cinza-clarinho no branco, caixa de 3px, recorte, texto empurrado para fora): é dúvida, não certeza.
       No fim o texto é lido com e sem esses trechos, e vale o que der a pior nota: assim esta regra nunca esconde um golpe. */
    const duvidosos = [], some = (css, r) => {
      // Como no navegador, vale o último valor escrito
      const v = p => (r[p] || valorCss(css.split(";").reverse().join(";"), p)).toLowerCase(), num = x => /^\s*\+?(?:\d+(?:\.\d+)?|\.\d+)(?:px|pt)?\s*(?:!|$)/.test(x) ? parseFloat(x) : NaN, fecha = /^\s*(?:hidden|clip)/.test(v("overflow"));
      const op = v("opacity"), opac = parseFloat(op) / (/%/.test(op) ? 100 : 1);
      return opac < 0.2 || (fecha && [v("height"), v("max-height"), v("width"), v("max-width")].some(x => num(x) <= 4)) || /scale[xy]?\(\s*(?:0(?:\.0\d*)?|\.0\d*)\s*[,)]/.test(v("transform"))
        || /inset\(\s*(?:[5-9]\d|\d{3,})(?:\.\d+)?%|circle\(\s*0/.test(v("clip-path")) || /rect\(\s*0(?:px)?[\s,]+0(?:px)?[\s,]+0(?:px)?[\s,]+0(?:px)?\s*\)/.test(v("clip")) || /opacity\(\s*(?:0?\.[01]\d*|0|1?\d(?:\.\d+)?%)\s*\)/.test(v("filter")) || FORA_DA_TELA.test(css);
    };
    cada(comEstilo, ({ n, css, r }) => {
      const fonte = /^\+?[\d.]+(?:px|pt)$/.test(r["font-size"] || "") ? parseFloat(r["font-size"]) : NaN;
      if (duvidosos.length > 2000 || !ler(n, "isConnected")) return;
      if (some(css, r) || fonte < 6 && !filhoNormal.has(n)) { duvidosos.push(n); return; }
      const cor = lerCor(valorCss(css, "color")); if (!cor) return;
      const fundo = fundoDe(n, folha), claro = Math.min(...cor) >= 235;
      if (fundo ? cor.every((c, i) => Math.abs(c - fundo[i]) <= 40) : claro && !/background-color|background\s*:\s*#/i.test(css)) duvidosos.push(n);
    });
    const imagens = todos("img");
    // Imagem que a pessoa vê (fora o ponto de 1 pixel que só conta aberturas e os ícones)
    const medida = (n, k) => { const v = valorCss(estiloDe(n), k); return /^\s*\d+(?:\.\d+)?px/i.test(v) ? parseFloat(v) : parseInt(atr(n, k), 10); }; // o estilo vence o atributo
    const viu = (n, fundo) => { const l = medida(n, "width"), a = medida(n, "height"); if (l <= 32 || a <= 32) return; info.temImagem = true; if (!fundo && (l > 260 || a > 90) && !(l <= 260 || a <= 90)) info.imagemGrande = true; }; // até esse tamanho, ou sem tamanho escrito, pode ser só o logotipo
    cada(imagens, img => viu(img)); cada(todos('svg, input[type="image" i]'), n => viu(n)); cada(todos("[background]"), n => viu(n, true));
    cada(comEstilo, ({ n, css }) => { if (/background(?:-image)?\s*:[^;]{0,300}url\(/i.test(css) && ler(n, "isConnected")) viu(n, true); });
    if (folha && todos("style").length === 0 && /<style[^>]{0,500}>[^<]{0,200000}url\(/i.test(html)) info.temImagem = true;
    cada(todos("a[href], area[href]", TETO.links, "links"), a => {
      const href = resolver(atr(a, "href")); if (!href) return;
      const visto = textoDe(a).trim(), alt = [atr(a, "alt")].concat([...chamar(a, "querySelectorAll", "img")].map(i => atr(i, "alt"))).map(altDeLink).filter(Boolean).join(" ");
      // Letras largas (ｗｗｗ．) e o endereço desenhado numa imagem também são o que a pessoa vê
      anchors.push({ text: (visto + " " + alt).trim().normalize("NFKC"), href });
      if (/^(?:https?:|www\.)/i.test(href)) info.temLink = true;
      if (ler(a, "tagName") === "A" && /^(?:https?:|www\.)/i.test(href)) { const f = nativo(DO_ELEMENTO, "textContent"), t = visto && !visto.includes(href) ? `${visto} ( ${href} )` : href; if (f && f.set) f.set.call(a, t); else a.textContent = t; }
    });
    cada(imagens, img => { const alt = atr(img, "alt"); chamar(img, "replaceWith", chamarDoc(doc, "createTextNode", alt ? `[imagem: ${alt}]` : "")); });
    cada(todos("br"), b => chamar(b, "replaceWith", "\n"));
    cada(todos("p,div,tr,li,h1,h2,h3,h4,table"), b => chamar(b, "append", "\n"));
    if (miolo) miolo.anchors.forEach(a => { if (anchors.length < TETO.links) anchors.push(a); else marca(info, "links"); });
    const corpo = lerDoc(doc, "body"), montar = () => ((corpo ? textoDe(corpo) : "") + (miolo ? "\n" + miolo.texto : "") + (doEstilo.length ? "\n" + doEstilo.join("\n") : "")).replace(/[ \t]+/g, " ").replace(/\n\s*\n\s*\n+/g, "\n\n").trim();
    let texto = montar();
    if (duvidosos.some(n => textoDe(n).trim())) {
      const fora = []; cada(duvidosos, n => { if (!ler(n, "isConnected")) return; fora.push(textoDe(n)); chamar(n, "remove"); });
      const sem = montar(), nota = body => E.analyze({ useML: true, body }).percent;
      if (sem && sem !== texto && nota(sem) > nota(texto)) { texto = sem; escondido.push(fora.join(" ").replace(/\s+/g, " ").trim()); }
    }
    // Muito texto escondido que não aparece na parte visível: é para os filtros, não para a pessoa
    const oculto = escondido.join(" ").slice(0, 50000), n = palavras(oculto);
    if (n > 50) { info.textoEscondido = (info.textoEscondido || 0) + n; if (parteEmComum(oculto, texto) < 0.5) info.partesDiferentes = true; }
    return texto;
  }
  const palavras = t => (t.match(/[\p{L}\p{N}]{2,}/gu) || []).length;
  // Descrição da imagem dentro de um link, sem nome de arquivo ("banner.png" não é um endereço mostrado)
  const altDeLink = t => String(t || "").slice(0, 500).split(/\s+/).filter(p => { const q = p.normalize("NFKC"); return !/\w\.\w/.test(q) || /^(?:https?:|www\.)|\.(?:com|net|org|gov|edu|br|app|io|info)(?:[\/?#:]|$)/i.test(q); }).join(" ");
  // Que parte das palavras de "a" também está em "b" (0 a 1)
  const vocabulario = t => new Set(E.fold(t).replace(/https?:\/\/\S+/g, " ").match(/[a-z]{4,}/g) || []);
  function parteEmComum(a, b) { const x = vocabulario(a), y = vocabulario(b); if (!x.size) return 1; let n = 0; x.forEach(w => { if (y.has(w)) n++; }); return n / x.size; }
  // Uma versão diz outra coisa e pede algo: entra na análise junto com a que aparece. Texto puro antigo ou curto, sem pedido, não entra
  function outraVersaoPede(outra, vista) {
    if (parteEmComum(outra, vista) < 0.4) { const f = E.fold(outra.slice(0, 50000)); if (PEDE_GRAVE.test(f) || (palavras(outra) >= 30 && PEDE.test(f))) return true; }
    // Só o que a versão que aparece não diz. Conta bloqueada com um 0800, link falso, parente pedindo dinheiro: se isso sozinho já é golpe, entra
    const tem = vocabulario(vista), links = new Set(E.extractUrls(vista.slice(0, 100000)).map(u => E.inspectUrl(u).host));
    const so = outra.slice(0, 20000).split(/(?<=[.!?])\s+|\n+/).filter(fr => {
      if (E.extractUrls(fr).some(u => !links.has(E.inspectUrl(u).host))) return true;
      const v = [...vocabulario(fr)]; return v.length ? v.filter(w => tem.has(w)).length / v.length < 0.6 : /\d/.test(fr) && !vista.includes(fr.trim());
    }).join("\n");
    return palavras(so) >= 4 && E.analyze({ useML: true, body: so }).percent >= 50 ? "golpe" : false;
  }

  // As duas versões do e-mail (texto puro e HTML) dizem coisas diferentes? Compara as palavras
  function partesDiferentes(a, b) {
    const x = vocabulario(a), y = vocabulario(b); if (x.size < 20 || y.size < 20) return false;
    let n = 0; x.forEach(w => { if (y.has(w)) n++; });
    return n / Math.min(x.size, y.size) < 0.2;
  }
  // Anexo .html/.svg: procura no código (nunca abre) o que monta um login, um arquivo ou um redirecionamento
  function examinarAnexo(nome, codigo, info) {
    const t = cortar(String(codigo || ""), TETO.anexoHtml, info, "anexo"), svg = /\.svgz?$/i.test(nome);
    // Campo de senha: acha o "type=password" e olha só a etiqueta em que ele está
    const campoSenha = () => { const re = /type\s*=\s*["']?password/gi; let m; while ((m = re.exec(t))) { const antes = t.slice(Math.max(0, m.index - 2000), m.index).toLowerCase(); if (antes.lastIndexOf("<input") > antes.lastIndexOf(">")) return true; } return false; };
    const motivo = campoSenha() ? "tem um campo de senha"
      : /msSaveOrOpenBlob|new\s+Blob\s*\(/i.test(t) && /atob\s*\(|Uint8Array|createObjectURL/i.test(t) ? "monta um arquivo escondido"
      : /<script/i.test(t) && /(?:document\.write|eval|unescape|fromCharCode|atob)\s*\(/i.test(t) ? "tem código embaralhado"
      : /(?:window\.|document\.|top\.|self\.)?location(?:\.href)?\s*=|location\.(?:replace|assign)\s*\(|http-equiv\s*=\s*["']?refresh/i.test(t) ? "leva para outra página sozinho"
      : svg && /<script|<foreignObject|\son\w+\s*=|javascript:/i.test(t) ? "é uma imagem com código dentro" : "";
    if (motivo) info.alertasAnexo.push({ nome, motivo });
  }
  // Convite de agenda (.ics): o texto do convite também é mensagem
  function lerConvite(ics, anchors, info) {
    const t = cortar(String(ics || ""), TETO.texto, info || {}, "corpo").replace(/\r?\n[ \t]/g, "");
    const pega = k => (t.match(new RegExp("^" + k + "(?:;[^:\\n]*)?:(.*)$", "im")) || [])[1] || "";
    const limpo = v => v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();
    const l = ["SUMMARY", "DESCRIPTION", "LOCATION", "URL"].map(k => limpo(pega(k))).filter(Boolean);
    // Descrição em HTML, que alguns programas mostram no lugar da outra: só entra se disser algo diferente
    const alt = limpo(pega("X-ALT-DESC"));
    if (alt) { const h = E.lerHtml(alt); if (h.texto.trim() && parteEmComum(h.texto, l.join(" ")) < 0.8) l.push(h.texto.trim()); if (anchors) h.anchors.forEach(a => anchors.push(a)); }
    return l.length ? "[Convite de agenda]\n" + l.join("\n") : "";
  }

  // Um leitor só para os parâmetros do MIME: aceita espaço em volta do "=", comentário (entre parênteses), aspas e valor dividido (nome*0, nome*1)
  function semComentario(v) {
    let out = "", n = 0, aspas = false;
    for (let i = 0; i < v.length; i++) { const c = v[i]; if (c === "\\") { if (!n) out += c + (v[i + 1] || ""); i++; continue; } if (c === '"' && !n) aspas = !aspas; if (!aspas && c === "(") { n++; continue; } if (!aspas && c === ")" && n) { n--; continue; } if (!n) out += c; }
    return out;
  }
  function parametro(campo, nome) {
    const re = /;\s*([\w-]+)(?:\*(\d{1,2}))?(\*)?\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^;\s"]*))/g, v = semComentario(String(campo || "").slice(0, TETO.campo)), partes = []; let m, inteiro;
    while ((m = re.exec(v))) { if (m[1].toLowerCase() !== nome) continue; let x = m[4] !== undefined ? m[4].replace(/\\(.)/g, "$1") : m[5]; if (m[3]) { x = x.replace(/^[\w-]*'[^']*'/, ""); try { x = decodeURIComponent(x); } catch { /* fica como veio */ } } if (m[2] !== undefined) partes[+m[2]] = x; else if (inteiro === undefined) inteiro = x; }
    return inteiro !== undefined ? inteiro : partes.join("");
  }
  const contentType = h => String((h["content-type"] || ["text/plain"])[0] || "").slice(0, TETO.campo).trim();
  const codificacao = h => ((String((h["content-transfer-encoding"] || [""]).map(x => semComentario(String(x || "").slice(0, 200)).trim()).find(x => /^(?:base64|quoted-printable|7bit|8bit|binary)\b/i.test(x)) || semComentario(String((h["content-transfer-encoding"] || [""])[0] || "").slice(0, 200)).trim()).toLowerCase().match(/^[a-z0-9-]+/) || [""])[0]);
  const EH_HTML = /^(?:text\/(?:[\w.-]*html)|application\/xhtml\+xml)/i;
  const EH_CORPO = /^(?:text\/|application\/xhtml\+xml)/i;

  // Imagem que veio dentro do e-mail, com tamanho de página e não de logotipo: as medidas estão no começo do arquivo
  function imagemDesenhada(ph, pb) {
    if (codificacao(ph) !== "base64") return false;
    try { const s = atob(pb.slice(0, 90000).replace(/[^A-Za-z0-9+/]/g, "").replace(/^((?:.{4})*).{0,3}$/, "$1")), m = medidasDaImagem(bytesFromBinaryString(s)); return m ? m[0] > 260 && m[1] > 250 : pb.length > 120000; } catch { return false; }
  }
  const CIFRADO = /^(?:multipart\/encrypted|application\/(?:x-)?pkcs7-mime(?!.*signed-data)|application\/pgp-encrypted)/i;
  function extractBody(headers, rawBody, anchors, info, prof) {
    prof = prof || 0;
    const ct = contentType(headers);
    const boundary = parametro(ct, "boundary") || (ct.match(/boundary="([^"]+)"/i) || ct.match(/boundary=([^";\s]+)/i) || [])[1];
    if (/multipart\//i.test(ct) && !boundary) marca(info, "corpo");
    if (CIFRADO.test(ct)) { marca(info, "cifrado"); return ""; }
    if (/multipart\//i.test(ct) && boundary && prof < 12) {
      const pedacos = rawBody.split("--" + boundary); if (pedacos.length > 202) marca(info, "corpo");
      const parts = pedacos.slice(1, 201).filter(p => !/^--\s*$/.test(p.trim()) && p.trim() !== "--");
      const alternativa = /multipart\/alternative/i.test(ct);
      let plain = "", html = "", extra = "";
      parts.forEach(p => {
        const sep = p.search(/\r?\n\r?\n/);
        if (sep < 0) return;
        if ((info.partes = (info.partes || 0) + 1) > TETO.partes) { marca(info, "corpo"); return; }
        const ph = E.parseHeaders(cortar(p.slice(0, sep).trim(), TETO.cabecalho, info, "anexo", "\n"));
        const pb = p.slice(sep).replace(/^\r?\n\r?\n/, "");
        const pct = contentType(ph);
        const disp = String((ph["content-disposition"] || [""])[0] || "");
        const fname = nomeAnexo(disp, "filename") || nomeAnexo(String((ph["content-type"] || [""])[0] || ""), "name");
        if (/text\/calendar/i.test(pct) || /\.ics$/i.test(fname)) { const c = lerConvite(decodePart(ph, pb, info), anchors, info); if (c && !extra.includes(c)) extra += "\n\n" + c; if (fname) info.attachments.push(fname); return; }
        // Texto com nome, mas mostrado no corpo ("inline"), é corpo: não se esconde como anexo
        const noCorpo = EH_CORPO.test(pct) && !/attachment/i.test(disp) && (!fname || /^text\/(?:plain|html)|xhtml/i.test(pct));
        if (!noCorpo && (fname || /attachment/i.test(disp))) {
          const nome = fname || "(anexo sem nome)"; info.attachments.push(nome);
          if (/\.(?:x?html?|shtml|svgz?|mht(?:ml)?)$/i.test(nome) || /text\/html|image\/svg|xhtml/i.test(pct)) examinarAnexo(nome, decodePart(ph, pb, info, "anexo"), info);
          // e-mail anexado (.eml): o texto dele também conta
          if (/message\/rfc822/i.test(pct) || /\.eml$/i.test(nome)) { extra += "\n\n" + anexado(decodePart(ph, pb, info), anchors, info, prof); return; }
          // bilhete em .txt que pede senha, código ou dinheiro: a mensagem de verdade está nele
          if (/^text\/plain/i.test(pct) || /\.txt$/i.test(nome)) { const t = decodePart(ph, pb, info, "anexo"); if (PEDE_GRAVE.test(E.fold(t.slice(0, 50000)))) extra += "\n\n" + t.slice(0, 50000); }
          if (/^image\//i.test(pct)) info.imagemAnexa = true;
          if (!/multipart/i.test(pct)) return;
        }
        if (/message\/rfc822/i.test(pct)) { extra += "\n\n" + anexado(decodePart(ph, pb, info), anchors, info, prof); return; }
        if (/^image\//i.test(pct)) { info.imagemAnexa = true; if (imagemDesenhada(ph, pb)) info.imagemGrande = true; } // imagem mostrada no corpo
        if (/multipart\//i.test(pct)) { const sub = extractBody(ph, pb, anchors, info, prof + 1); if (sub) { if (!plain && !html) plain = sub; else extra += "\n\n" + sub; } return; }
        if (!noCorpo) return;
        const dec = decodePart(ph, pb, info);
        if (EH_HTML.test(pct)) {
          const t = htmlToText(dec, anchors, info);
          if (!html) html = t; else if (!alternativa || outraVersaoPede(t, html)) extra += "\n\n" + t; // versão para outro programa (AMP, relógio): só se disser outra coisa
        } else if (/^text\/plain/i.test(pct)) { if (!plain) plain = dec; else if (!alternativa) extra += "\n\n" + dec; }
        else { const t = E.lerHtml(dec).texto; if (!plain && !html) plain = t; else if (!alternativa || outraVersaoPede(t, plain + "\n" + html)) extra += "\n\n" + t; }
      });
      // A pessoa vê o HTML: é ele que vale. O texto puro só entra se não houver HTML (ou se o HTML estiver vazio)
      let corpo = plain;
      if (html.replace(/\s/g, "").length > 1) {
        corpo = alternativa || !plain ? html : plain + "\n\n" + html;
        if (alternativa && plain) {
          if (partesDiferentes(plain, html)) info.partesDiferentes = true;
          // Quem lê em texto puro (ou só vê a notificação) recebe esta outra versão
          const pede = outraVersaoPede(plain, html); if (pede) corpo += "\n\n" + plain; if (pede === "golpe") info.partesDiferentes = true;
        }
      }
      return corpo + extra;
    }
    const dec = decodePart(headers, rawBody, info);
    if (/text\/calendar/i.test(ct)) return lerConvite(dec, anchors, info) || dec;
    return EH_HTML.test(ct) ? htmlToText(dec, anchors, info) : dec;
  }
  function anexado(raw, anchors, info, prof) {
    const i = raw.search(/\r?\n\r?\n/); if (i < 0) return "";
    return extractBody(E.parseHeaders(cortar(raw.slice(0, i).trim(), TETO.cabecalho, info, "anexo", "\n")), raw.slice(i).replace(/^\r?\n\r?\n/, ""), anchors, info, prof + 1);
  }
  // Nome do anexo: aceita filename="x", filename*=UTF-8''x%20y e nome em =?UTF-8?…?=
  function nomeAnexo(campo, chave) {
    const ini = campo.search(new RegExp("\\b" + chave, "i")); if (ini < 0) return "";
    campo = campo.slice(ini, ini + 2000); // nome de arquivo não chega a isso
    const est = campo.match(new RegExp("\\b" + chave + "\\*(?:0\\*)?\\s*=\\s*([^']*)'[^']*'([^;\\s]+)", "i"));
    if (est) { try { return decodeURIComponent(est[2]); } catch { return est[2]; } }
    const m = campo.match(new RegExp("\\b" + chave + "\\*?0?\\s*=\\s*(?:\"([^\"]+)\"|([^;\\s]+))", "i"));
    return m ? decodeWords(m[1] || m[2]).trim() : "";
  }
  function decodePart(ph, pb, info, motivo) {
    const cs = parametro(contentType(ph), "charset").trim().slice(0, 60) || undefined, b64 = (ph["content-transfer-encoding"] || []).length > 1 && /base64/i.test(ph["content-transfer-encoding"].join()) && /^[A-Za-z0-9+/=\s]{16,}$/.test(pb.slice(0, 5000)), enc = b64 ? "base64" : codificacao(ph); // codificação repetida: vale a que combina com o conteúdo
    if (enc && !/^(?:base64|quoted-printable|7bit|8bit|binary)$/.test(enc)) marca(info, motivo || "corpo"); // codificação que ninguém conhece: o texto pode ter saído ilegível
    motivo = motivo || "corpo";
    // Tetos somados do arquivo inteiro: quanto se decodifica e quanto disso vira texto
    const resta = Math.max(0, TETO.codificado - (info.codificado || 0)), gasto = info.virouTexto = info.virouTexto || {}, maxTexto = Math.max(0, TETO.virouTexto - (gasto[motivo] || 0)); // anexo gigante não gasta o espaço da mensagem
    const max = Math.min(resta, enc === "base64" ? maxTexto * 1.5 : enc === "quoted-printable" ? maxTexto * 3 : maxTexto);
    if (pb.length > max) { marca(info, motivo); pb = pb.slice(0, max); }
    info.codificado = (info.codificado || 0) + pb.length;
    let t = enc === "base64" ? decodeB64(pb, cs) : enc === "quoted-printable" ? decodeQP(pb, cs) : pb;
    if (t.length > maxTexto) { marca(info, motivo); t = t.slice(0, maxTexto); }
    gasto[motivo] = (gasto[motivo] || 0) + t.length;
    return t;
  }

  function looksLikeRawEmail(text) {
    return /^(received|return-path|delivered-to|authentication-results|message-id|dkim-signature|mime-version|content-type|content-transfer-encoding|x-[\w-]+|arc-[\w-]+):/im.test(text.slice(0, 4000))
      && /^(from|de):/im.test(text) ;
  }

  // Arquivo .eml é sempre e-mail, mesmo com poucos cabeçalhos ou quando o conteúdo é outro (.zip renomeado): assim o aviso de "não li" aparece
  const ehArquivoDeEmail = (nome, tipo, text) => (/\.eml$/i.test(nome || "") || tipo === "message/rfc822") && (/^\uFEFF?\s*(?:>?From [^\n]*\n)?[A-Za-z][\w-]*:/.test(text.slice(0, 2000)) || /^(?:PK\u0003\u0004|%PDF-)|[\u0000\ufffd]/.test(text.slice(0, 2000)));

  function parseRawEmail(raw) {
    raw = raw.replace(/\r\n/g, "\n");
    const sep = raw.search(/\n\n/);
    const info = { attachments: [], alertasAnexo: [], incompleto: [] };
    const headerText = cortar(sep >= 0 ? raw.slice(0, sep) : raw, TETO.cabecalho, info, "cabecalho", "\n");
    const bodyRaw = sep >= 0 ? raw.slice(sep + 2) : "";
    const h = E.parseHeaders(headerText), campo = k => decodeWords(String((h[k] || [""])[0] || "").slice(0, TETO.campo));
    if (info.incompleto.length && !h["from"]) marca(info, "corpo"); // o corte levou até o remetente
    const anchors = [];
    const body = extractBody(h, bodyRaw, anchors, info);
    let text = cortar(body.trim(), TETO.texto, info, "corpo");
    // Imagem no lugar do texto: a mensagem está desenhada e ninguém leu. É aviso, não acusação. Bilhete curto com o logotipo da empresa não conta,
    // e o rodapé ("para sair da lista…", "todos os direitos reservados") não vale como mensagem
    const RODAPE = /descadastr|cancelar (?:a )?(?:inscri|assinatura)|sair d(?:a|esta) lista|nao (?:deseja|quer) (?:mais )?receber|unsubscribe|view (?:it )?in (?:your )?browser|(?:visualizar|ver) (?:no|pelo) navegador|nao (?:consegue|esta) (?:ver|vendo|visualiza)|direitos reservados|all rights reserved|politica de privacidade|privacy policy|e-?mail (?:automatico|foi enviado)|nao responda/;
    const semLinks = text.slice(0, 20000).replace(/https?:\/\/\S+|\[imagem: [^\]\n]{0,600}\]|\( {0,20}\)/g, " "), lidas = palavras(semLinks), uteis = palavras(semLinks.split(/(?<=[.!?\n])/).filter(x => !RODAPE.test(E.fold(x))).join(" "));
    const temFigura = info.temImagem || info.imagemAnexa;
    // Sem medida escrita não dá para saber se é logotipo: conta quando o próprio texto aponta para ela ("veja abaixo o aviso")
    const APONTA = /\b(?:abaixo|a seguir|n[ao]s? (?:imagem|foto|figura|print|cartaz|banner)|(?:veja|confira|leia|segue|clique|toque|abra) (?:n?[ao]s? )?(?:aviso|comunicado|imagem|foto|figura|mensagem|informacoes|detalhes|documento|carta|nota)|below|see the image)\b/;
    if (temFigura && (uteis < 5 || (info.imagemGrande || info.temLink) && uteis < 15 || uteis < 25 && APONTA.test(E.fold(semLinks)))) marca(info, "imagem");
    if (/-----BEGIN PGP MESSAGE-----/.test(text)) marca(info, "cifrado");
    const estranhas = (raw.slice(0, 20000).match(/[\u0000-\u0008\u000e-\u001a\u001c-\u001f\ufffd]/g) || []).length;
    if (/^(?:PK\u0003\u0004|%PDF-|\u00d0\u00cf\u0011\u00e0)/.test(raw) || estranhas > 20 && estranhas > Math.min(raw.length, 20000) * 0.02) marca(info, "ilegivel");
    else if (lidas < 1 && !info.incompleto.length) marca(info, info.attachments.length ? "anexo" : "vazio");
    if (info.attachments.length) text += "\n\n[Anexos: " + info.attachments.join(", ") + "]";
    // Links que não aparecem no texto (atrás de imagem, mapa ou formulário)
    const noTexto = new Set(text.match(/(?:https?:|www\.)\S+/gi) || []), fora = [];
    let buscas = 0;
    for (const h of new Set(anchors.map(a => a.href))) {
      if (fora.length >= 30) break;
      if (/^(?:https?:|www\.)/i.test(h) && !noTexto.has(h) && !(++buscas <= 200 && text.includes(h))) fora.push(h);
    }
    if (fora.length) text += "\n\n[Links do e-mail: " + fora.join(" ") + "]";
    return {
      sender: campo("from"),
      subject: campo("subject"),
      body: text,
      headers: headerText,
      anchors,
      attachments: info.attachments,
      eml: { partesDiferentes: !!info.partesDiferentes, formSenha: info.formSenha || false, alertasAnexo: info.alertasAnexo, textoEscondido: info.textoEscondido || 0 },
      incompleto: info.incompleto
    };
  }

  // Texto colado: e-mail bruto, e-mail encaminhado com "De:/Assunto:", ou só o corpo
  function parsePasted(text) {
    if (looksLikeRawEmail(text)) return Object.assign({ kind: "raw" }, parseRawEmail(text));
    if (/^[^\S\r\n\u2028\u2029]*(de|from)[^\S\r\n\u2028\u2029]*:/im.test(text) && /^[^\S\r\n\u2028\u2029]*(assunto|subject)[^\S\r\n\u2028\u2029]*:/im.test(text)) return Object.assign({ kind: "forward" }, parseVisibleEmail(text));
    return null;
  }

  /* ---------------------------- QR Code ---------------------------- */
  // Largura e altura escritas no começo do arquivo, sem abrir a imagem (abrir uma de 20.000 × 20.000 pede 1,6 GB)
  function medidasDaImagem(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = b.length, letras = (i, k) => String.fromCharCode(...b.subarray(i, i + k));
    if (n > 24 && v.getUint32(0) === 0x89504e47) return [v.getUint32(16), v.getUint32(20)];                    // PNG
    if (n > 10 && letras(0, 3) === "GIF") return [v.getUint16(6, true), v.getUint16(8, true)];
    if (n > 26 && letras(0, 2) === "BM") return [Math.abs(v.getInt32(18, true)), Math.abs(v.getInt32(22, true))];
    if (n > 30 && letras(0, 4) === "RIFF" && letras(8, 4) === "WEBP") {
      const tipo = letras(12, 4), u24 = i => b[i] | b[i + 1] << 8 | b[i + 2] << 16;
      if (tipo === "VP8X") return [u24(24) + 1, u24(27) + 1];
      if (tipo === "VP8L") { const x = v.getUint32(21, true); return [(x & 0x3fff) + 1, (x >>> 14 & 0x3fff) + 1]; }
      return [v.getUint16(26, true) & 0x3fff, v.getUint16(28, true) & 0x3fff];
    }
    if (n > 4 && b[0] === 0xff && b[1] === 0xd8) for (let i = 2; i + 9 < n;) {                                 // JPEG
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1]; if (m === 0xff || m === 1 || (m >= 0xd0 && m <= 0xd8)) { i += m === 0xff ? 1 : 2; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [v.getUint16(i + 7), v.getUint16(i + 5)];
      i += 2 + Math.max(2, v.getUint16(i + 2));
    }
    return null;
  }
  // Pode abrir esta imagem? Devolve o aviso para a pessoa, ou "" se estiver tudo bem
  async function imagemGrande(file) {
    if (file.size > TETO.imagem) return "Imagem grande demais (mais de 20 MB). Tire um print só da mensagem.";
    let m = null; try {
      const b = new Uint8Array(await (file.slice ? file.slice(0, MB) : file).arrayBuffer()); m = medidasDaImagem(b);
      if (!m && file.size > MB && b[0] === 0xff && b[1] === 0xd8) m = medidasDaImagem(new Uint8Array(await file.arrayBuffer())); // JPEG com muito enfeite antes das medidas: procura no arquivo inteiro (até 20 MB)
    } catch { /* formato sem medidas no começo: confere depois de abrir */ }
    return m && m[0] * m[1] > TETO.pixels ? "Imagem com pontos demais para ler aqui. Tire um print só da mensagem." : "";
  }
  async function decodeQrFromFile(file) {
    const recusa = aviso => { if (K.toast) K.toast(aviso); return Object.assign([], { aviso, incompleto: ["imagem"] }); };
    if (typeof jsQR !== "function") return [];
    try {
      const grande = await imagemGrande(file); if (grande) return recusa(grande);
      const bmp = await createImageBitmap(file);
      const found = new Set(), lados = [];
      if (bmp.width * bmp.height > TETO.pixels) { if (bmp.close) bmp.close(); return recusa("Imagem com pontos demais para ler aqui. Tire um print só da mensagem."); }
      const tryScale = (scale) => {
        const t0 = Date.now();
        const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(bmp, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        const r = jsQR(data.data, w, h, { inversionAttempts: "attemptBoth" });
        if (r && r.data) found.add(r.data.trim());
        return Date.now() - t0;
      };
      // No máximo duas tentativas: é o jsQR que pesa, e ele roda com a tela parada. A primeira é a barata; a segunda (QR pequeno num print grande)
      // só acontece se a primeira foi rápida. Imagem cheia de ruído demora já na primeira, e aí a tela avisa que não leu
      const maxSide = Math.max(bmp.width, bmp.height); let gasto = 0, pulou = false;
      lados.push(Math.min(maxSide, 700)); if (maxSide > 700) lados.push(Math.min(maxSide, TETO.ladoQr));
      for (const l of lados) { if (gasto > 500) { pulou = true; break; } gasto = tryScale(l / maxSide); if (found.size) break; }
      if (bmp.close) bmp.close();
      // Código do Pix volta como texto (quem recebe aparece no resultado); endereço de site volta como link
      const lidos = [...found].filter(d => /^000201/.test(d) || /^(https?:\/\/|www\.)/i.test(d) || /\.[a-z]{2,}\//i.test(d));
      return pulou && !lidos.length ? Object.assign(lidos, { incompleto: ["imagem"] }) : lidos;
    } catch { return []; }
  }

  /* O que o leitor de imagem entregou, linha por linha. Desenho e foto dentro do e-mail viram letras soltas com nota
     bem baixa: essas linhas saem. "certo" é só o que foi lido com segurança; "parcial" avisa que sobrou coisa sem ler. "duvida" é a mesma conta sem os
     rabiscos de foto: serve quando o ISCA também procura na imagem as linhas puladas (js/rolagem.js). "caixas": onde está o que foi lido bem. */
  function textoDoOcr(data) {
    const d = data || {}, linhas = (d.lines || []).map(l => ({ t: String(l.text || "").trim(), c: +l.confidence || 0, b: l.bbox })).filter(l => l.t);
    if (!linhas.length) { const t = String(d.text || "").trim(), c = Math.round(+d.confidence || 0); return { texto: t, conf: c, certo: t, confCerto: c, parcial: false, linhas: [], caixas: [], duvida: false, nota: t.length * c / 100 }; }
    const junta = l => l.map(x => x.t).join("\n"), letras = l => l.reduce((s, x) => s + x.t.replace(/\s+/g, "").length, 0), media = l => l.length ? Math.round(l.reduce((s, x) => s + x.c * letras([x]), 0) / letras(l)) : 0;
    // Palavra de verdade: três letras ou mais, com vogal, sem maiúscula no meio. Foto e capa de disco viram letras soltas
    const palavras = t => t.split(/[^\p{L}'-]+/u).filter(p => /^\p{L}?\p{Ll}{2,}$|^\p{Lu}{4,}$/u.test(p) && /[aeiouyà-ü]/i.test(p)).join("");
    linhas.forEach(l => { l.lida = palavras(l.t).length >= Math.max(3, l.t.replace(/\s+/g, "").length * 0.5); });
    const fica = linhas.filter(l => l.c >= 70 || l.c >= 35 && (l.lida || /r\$|\d{3}/i.test(l.t)) || /@|https?:|www\.|\d{4}/i.test(l.t)), certo = linhas.filter(l => l.c >= 70), duvida = linhas.filter(l => l.c < 70 && l.lida); // endereço e número ficam mesmo mal lidos
    return { texto: junta(fica), linhas: fica, conf: media(fica), certo: junta(certo), confCerto: media(certo), parcial: letras(certo) < letras(linhas) * 0.7, caixas: linhas.filter(l => l.c >= 55 && l.lida || l.c >= 70 && /\p{L}{3}|\d{2}/u.test(l.t)).map(l => l.b).filter(Boolean),
      duvida: letras(duvida) > (letras(certo) + letras(duvida)) * 0.3 || letras(certo) < 40 && letras(certo) < letras(linhas) * 0.7, nota: certo.reduce((s, x) => s + x.t.length * x.c / 100, 0) };
  }

  /* O texto lido de uma imagem parece uma mensagem (e-mail, SMS, chat, anúncio, ligação)?
     Uma imagem qualquer (um print do próprio ISCA, um meme, uma tela de app) não vira análise:
     só dá porcentagem o que parece mensagem. Devolve { ok, motivo, pistas }. */
  function pareceMensagem(raw, conf) {
    const t = String(raw || "").slice(0, TETO.texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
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
      /[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,253}\.[a-z]{2,}/,                                                     // e-mail
      /\bhttps?:\/\/|\bwww\.|\b[a-z0-9-]{1,63}\.(com|net|org|br|io|me|ly|info|top|xyz|site|online|app|example)(\.br)?\b/, // link ou domínio
      /^[^\S\r\n\u2028\u2029]*(de|from|para|to|assunto|subject|remetente|enviado|data|cc)[^\S\r\n\u2028\u2029]*:/m,                        // cabeçalho
      /\b(ola|oi|prezad[oa]s?|car[oa]s?|bom dia|boa tarde|boa noite|querid[oa]|hello|hi|dear|mae|pai|filh[oa]|pessoal|galera)\b/,  // saudação
      /\b(atenciosamente|att|obrigad[oa]|equipe|abracos?|beijos?|regards|cordialmente)\b/,           // despedida
      /r\$|us\$|\bpix\b|\bboleto\b|\bpagamento\b|\bfatura\b|\btransfer|\bdeposito\b|\bbitcoin\b|\breembolso\b/, // dinheiro
      /\b0800\b|\(?\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b|\b\d{5,6}\b/,                                // telefone ou código curto
      /\b(clique|acesse|confirme|atualize|pague|regularize|baixe|responda|ligue|envie|digite|informe|cadastre|resgate|desbloqueie|verifique|veja|abra|autorize|compartilhe|conferir|confira|segue|anexo|em anexo)\b/, // pedido de ação
      /\b(sua conta|seu cartao|sua senha|codigo|bloquead|suspens|vence|vencimento|prazo|hoje|urgente|imediat|encomenda|entrega|premio|ganhou)\b/, // assunto típico
      /\b(sms|whatsapp|mensagem|chamada|ligacao|digitando|online|visto por ultimo|anuncio|patrocinado)\b/  // tela de mensagem
    ];
    // Leitura ruim (foto, desenho, textura) gera letras soltas que imitam pistas: com confiança baixa, pede mais
    const fraco = typeof conf === "number" && conf < 55;
    // Avisos de serviço, em português e em inglês. Só valem com leitura boa
    if (!fraco) PISTAS.push(/\b(aviso|atualizacao|notificacao|pedido|assinatura|agendamento|consulta|convite|reuniao|politica de privacidade|termos de uso|cancele a inscricao)\b/,
      /\b(account|password|sign-?in|verification code|invoice|order|delivery|payment|subscription|expires?|privacy notice|terms of service|unsubscribe|receiving this)\b/,
      /\b(click|review|confirm|verify|view|read the|download|manage|reply|tap|get started|learn more)\b/);
    const pistas = PISTAS.filter(r => r.test(t)).length;
    const prosa = linhas.filter(l => (l.match(/[a-z]{2,}/g) || []).length >= 4).length;
    const fala = /\b(voce|voces|vc|seu|sua|seus|suas|te|teu|tua|lhe|you|your)\b/.test(t); // fala com quem lê
    // Texto corrido e bem lido numa imagem já basta: recusar um aviso só porque ele não tem palavra conhecida deixava a pessoa sem resposta
    const corrido = typeof conf === "number" && conf >= 70 && palavras >= 12 && (prosa >= 2 || prosa >= 1 && (pistas >= 1 || linhas.some(l => (l.match(/[a-z]{2,}/g) || []).length >= 9)));
    const ok = corrido || palavras >= 4 && (fraco
      ? pistas >= 3 && prosa >= 2
      : (pistas >= 3 || (pistas >= 2 && prosa >= 1) || (pistas >= 1 && prosa >= 1 && fala)));
    return { ok, motivo: ok ? "" : "nao-mensagem", pistas };
  }

  /* Mensagem copiada do e-mail e colada: a cópia traz, escondido, o endereço de cada botão e link */
  function linksDaCopia(html) {
    if (!html || !/<(?:a|area|form)[\s>]/i.test(html)) return [];
    const l = [], vistos = new Set(); htmlToText(html, l, {});
    return l.filter(a => /^(?:https?:\/\/|www\.)/i.test(a.href) && !vistos.has(a.href) && vistos.add(a.href)).slice(0, TETO.links);
  }
  K.parsers = { linksDaCopia, lerConvite, pareceMensagem, textoDoOcr, parseVisibleEmail, parseRawEmail, parsePasted, looksLikeRawEmail, ehArquivoDeEmail, decodeQrFromFile, imagemGrande, medidasDaImagem, cleanOcr, TETO };
})();
