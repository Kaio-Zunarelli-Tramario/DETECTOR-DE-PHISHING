/* =====================================================================
   ISCA — Motor de análise local
   Heurística (regras das 3 fontes) + IA local (TF-IDF + Regressão
   Logística + Naive Bayes + similaridade com campanhas conhecidas)
   Tudo roda no navegador. Nenhuma requisição de rede é feita aqui.
   ===================================================================== */
(function () {
  const K = window.ISCA;

  /* ------------------------------ Texto ------------------------------ */
  // Minúsculo + sem acento, mantendo exatamente o mesmo comprimento (para destacar trechos no original)
  function fold(s) {
    let out = "";
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c < "\x80") { out += c >= "A" && c <= "Z" ? c.toLowerCase() : c; continue; }
      let f = c.normalize("NFD").replace(/[̀-ͯ]/g, "");
      f = (f || c).toLowerCase();
      out += f.length === 1 ? f : (f[0] || " ");
    }
    return out;
  }

  /* Desfaz disfarces que enganam só o programa, não quem lê: caracteres invisíveis no meio da palavra, letras de outro
     alfabeto que parecem as nossas, letras "matemáticas", texto invertido, letras separadas e números no lugar de letras.
     Endereços (links e e-mails) não têm as letras trocadas: ali o disfarce É a prova e outra regra cuida dele. */
  const INVISIVEL = "\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0"; // o braile vazio (2800) fica para juntarPartidas: muita gente o usa como espaço
  const RE_INVIS = new RegExp(`[${INVISIVEL}]|\\udb40[\\udc00-\\udfff]`, "g");
  // letra + invisível + letra (o hífen opcional \u00ad é comum em newsletter: só limpa, não conta)
  const RE_INVIS_DENTRO = /[a-zà-ÿ](?:[\u034f\u200b\u200c\u200e\u200f\u2060-\u2064\ufeff\u180e]|\udb40[\udc00-\udfff])+[a-zà-ÿ]/i;
  const OUTRO_ALFABETO = /[\u0370-\u058f\u13a0-\u13ff\ua4d0-\ua4ff\uab70-\uabbf]/;
  const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s" };
  const LEET_ALVO = /^(?:senhas?|contas?|bancos?|bancari[oa]s?|cartao|cartoes|clique|clica|acess[eo]|acessar|bloquead[oa]|bloqueio|urgente|premios?|codigos?|token|atualize|atualizar|confirme|confirmar|verifique|verificar|suspens[oa]|pagamento|boleto|fatura|transferencia|deposito|seguranca|cliente|gratis|resgat[ea]r?|dados|password|account|verify|login|bitcoin|dinheiro|celular|imediatamente|hoje|cadastro|liberad[oa]|liberar)$/;
  function limparTexto(entrada) {
    let t = String(entrada || ""); const info = { invisiveis: 0, misturadas: 0, etiquetas: 0, rtl: false };
    if (!/[^\x00-\x7f]/.test(t)) return { texto: semSeparador(semLeet(juntarPartidas(t, info), info), info), info };
    t = t.replace(BANDEIRA_REGIAO, "\u{1F3F4}"); // Inglaterra, Escócia e Gales: o próprio emoji é feito com essas etiquetas
    info.etiquetas = (t.match(/\udb40[\udc00-\udfff]/g) || []).length;
    if (/\u202e/.test(t)) { info.rtl = true; t = t.replace(/\u202e([^\u202c\n]*)\u202c?/g, (_, x) => Array.from(x).reverse().join("")); }
    if (/[\u034f\u180e\u200b\u200c\u200e\u200f\u2060-\u2064\ufeff\udb40]/.test(t)) t.split(/\s+/).forEach(w => { if (RE_INVIS_DENTRO.test(w)) info.invisiveis++; });
    // emoji de família usa um caractere invisível (200D) entre os desenhos: tirar só separa os desenhos
    t = t.replace(RE_INVIS, "").replace(/[\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/g, " ");
    t = t.replace(/[\u{1d400}-\u{1d7ff}\u{ff01}-\u{ff5e}\u{1f130}-\u{1f149}\u{24b6}-\u{24e9}]/gu, c => c.normalize("NFKC"));
    t = semEnfeite(t, info);
    t = t.normalize("NFC").replace(/[\u0300-\u036f\u0489\u20d0-\u20f0]/g, "");
    if (OUTRO_ALFABETO.test(t)) {
      const CONF = K.CONFUSABLES || {};
      const latinas = (t.match(/[a-zà-ÿ]/gi) || []).length, outras = (t.match(/[\u0370-\u058f\u13a0-\u13ff\ua4d0-\ua4ff\uab70-\uabbf]/g) || []).length;
      const TODAS = /[\u0370-\u058f\u13a0-\u13ff\ua4d0-\ua4ff\uab70-\uabbf]/g;
      // Há palavra de verdade em outro alfabeto (com letra que não imita nenhuma nossa)? Então o texto é bilíngue: só troca palavra misturada
      const bilingue = (t.match(/[\u0370-\u058f]{3,}/g) || []).some(w => [...w].some(c => !CONF[c] && !CONF[c.toLowerCase()]));
      t = t.replace(/[^\s]+/g, w => {
        if (!OUTRO_ALFABETO.test(w) || /:\/\/|@|www\.|[^\s.]\.[^\s.]{2,}/i.test(w)) return w;
        const misto = /[a-zà-ÿ]/i.test(w);
        if (!misto && (bilingue || latinas <= outras)) return w;
        const n = w.replace(TODAS, c => { const m = CONF[c] || CONF[c.toLowerCase()]; return m && m.length <= 2 ? m : c; });
        if (misto && n !== w) info.misturadas++;
        return n;
      });
    }
    return { texto: semSeparador(semLeet(juntarPartidas(t, info), info), info), info };
  }
  // Palavras que o motor conhece: as das mensagens de treino. Montada só quando aparece uma palavra suspeita
  let palavrasConhecidas = null;
  function conhece(w) {
    if (LEET_ALVO.test(w)) return true;
    if (!palavrasConhecidas) { palavrasConhecidas = new Set(); for (const c of K.CORPUS || []) for (const p of fold(String(c[0])).match(/(?<![\w@.\/-])[a-z]{2,20}(?![\w@\/]|\.\w)/g) || []) palavrasConhecidas.add(p); }
    return palavrasConhecidas.has(w);
  }
  /* "tran|sfer", "sen💰ha", "con\nfirme": palavra partida por um sinal. Só junta quando o resultado é palavra conhecida; menu ("Início|Loja"), tabela e
     telefone ficam como estão. Quebra de linha é mais comum em texto honesto: não junta se as duas metades já são palavras e não conta como disfarce. */
  const EMOJI = "(?:[\\u2190-\\u21ff\\u2300-\\u23ff\\u25a0-\\u27bf\\u2900-\\u297f\\u2b00-\\u2bff]|[\\ud83c-\\ud83e][\\udc00-\\udfff])", SEP_PARTE = `(?:[|\\u00a6\\u2800]|${EMOJI}){1,3}`;
  const RE_PARTE = new RegExp(`(?<![\\w@./:à-ÿ-])[a-zà-ÿ]{1,20}(?:${SEP_PARTE}[a-zà-ÿ]{1,20}){1,8}`, "gi"), RE_CORTE = new RegExp(`(${SEP_PARTE})`);
  const RE_COLADO = new RegExp(`([a-zà-ÿ,.!?])${EMOJI}{1,3}(?=[a-zà-ÿ])`, "gi"), RE_NO_VAO = new RegExp(`([a-zà-ÿ0-9,.!?:]) ${EMOJI}{1,3} (?=[a-zà-ÿ0-9])`, "gi");
  function juntarPartidas(t, info) {
    if (/[|\u00a6\u2190-\u2bff\ud83c-\ud83e]/.test(t)) {
      t = t.replace(RE_PARTE, (tudo, i) => {
        if (/^(?:[@\/]|\.\w)/.test(t.slice(i + tudo.length, i + tudo.length + 2))) return tudo;
        const p = tudo.split(RE_CORTE); let o = ""; // pedaço, sinal, pedaço, sinal…
        for (let a = 0; a < p.length; a += 2) {
          let b = Math.min(p.length - 1, a + 8), n = ""; for (; b > a; b -= 2) { n = p.slice(a, b + 1).filter((_, k) => k % 2 === 0).join(""); if (n.length >= 3 && conhece(fold(n))) break; }
          if (b > a) { info.misturadas++; o += n; a = b; } else o += p[a];
          if (a + 1 < p.length) o += p[a + 1];
        }
        return o;
      }).replace(/\u2800+/g, " ");
      // Emoji no lugar de cada espaço ("faça✨um✨pix"): um ou outro é enfeite, a frase toda é para o programa não ler
      for (const re of [RE_COLADO, RE_NO_VAO]) { const n = (t.match(re) || []).length; if (n >= 5 && n * 2 > (t.match(/[a-zà-ÿ] (?=[a-zà-ÿ])/gi) || []).length) t = t.replace(re, "$1 "); }
    }
    if (/[a-zà-ÿ]-?\n[a-zà-ÿ]/i.test(t)) t = t.replace(/(?<![\w@.\/:à-ÿ-])([a-zà-ÿ]{2,20})(-?\n)([a-zà-ÿ]{2,20})(?![\w@\/à-ÿ]|\.\w)/gi, (tudo, a, q, b) => {
      if (/^[A-ZÀ-Þ]/.test(b) && !/^[A-ZÀ-Þ]+$/.test(a)) return tudo; // maiúscula: começou outra frase
      const x = fold(a), y = fold(b); return x.length + y.length >= 4 && !(conhece(x) && conhece(y)) && conhece(x + y) ? a + b : tudo;
    });
    return t;
  }
  const BANDEIRA_REGIAO = /\u{1F3F4}(?:\u{E0067}\u{E0062}(?:\u{E0065}\u{E006E}\u{E0067}|\u{E0073}\u{E0063}\u{E0074}|\u{E0077}\u{E006C}\u{E0073}))\u{E007F}/gu;
  /* Letras de "fonte bonita": versalete (ᴀʙᴄ), quadradinhos (🅰🅱) e símbolos de fonética (ɑ ɘ ɡ) não existem em nenhuma língua escrita, então
     palavra com elas é enfeite ou disfarce. Já ł, ø, ı e đ são letras normais de outras línguas: um nome polonês ou turco não conta. */
  const ENFEITE = new Map(), LETRA_DE_FORA = new Map();
  [["ᴀʙᴄᴅᴇғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡʏᴢꜰꞯ", "abcdefghijklmnopqrstuvwyzfq"], ["ɑɐɒɓɕɖɗɘəɛɜɠɡɢɣɦɨɩɪɭɫɱɲɳɴɵɹɾɼʀʁʂʃʈʉʊʋʌʍʏʐʑ", "aaabcddeeeeggggghiiillmnnnorrrrrsstuuvvwyzz"]]
    .forEach(([a, b]) => [...a].forEach((c, i) => ENFEITE.set(c, b[i])));
  [..."łøıđħŧƀȼɇɉ"].forEach((c, i) => LETRA_DE_FORA.set(c, "loidhtbcej"[i]));
  function semEnfeite(t, info) {
    // 🅰 sozinho é tipo sanguíneo e 🇧🇷 é bandeira: só vira texto quando forma palavra
    t = t.replace(/(?:[\u{1f150}-\u{1f169}\u{1f170}-\u{1f189}]\ufe0f?){3,}/gu, w => { info.misturadas++; return Array.from(w.replace(/\ufe0f/g, "")).map(c => { const p = c.codePointAt(0); return String.fromCharCode(97 + p - (p >= 0x1f170 ? 0x1f170 : 0x1f150)); }).join(""); });
    t = t.replace(/(?:[\u{1f1e6}-\u{1f1ff}][\s\u200b]?){4,}/gu, w => { const n = Array.from(w.replace(/[\s\u200b]/g, "")).map(c => String.fromCharCode(97 + c.codePointAt(0) - 0x1f1e6)).join(""); if (!LEET_ALVO.test(n)) return w; info.misturadas++; return n + (/\s$/.test(w) ? " " : ""); });
    if (!/[łøıđħŧ\u0180-\u02b8\u1d00-\u1dbf\ua730-\ua7ff]/i.test(t)) return t;
    return t.replace(/[^\s]+/g, w => {
      if (!/[łøıđħŧ\u0180-\u02b8\u1d00-\u1dbf\ua730-\ua7ff]/i.test(w) || /:\/\/|@|www\.|[^\s.]\.[^\s.]{2,}/i.test(w)) return w;
      let enfeite = 0;
      const n = Array.from(w.replace(/[\u02b0-\u02b8\u1d2c-\u1d6a\u1d9b-\u1dbf]/g, c => { const k = c.normalize("NFKC"); if (k !== c) enfeite++; return k; }))
        .map(c => { const m = ENFEITE.get(c); if (m) { enfeite++; return m; } const l = LETRA_DE_FORA.get(c); if (l) return l; const g = LETRA_DE_FORA.get(c.toLowerCase()); return g ? g.toUpperCase() : c; }).join("");
      if (n === w) return w;
      if (LEET_ALVO.test(fold(n).replace(/[^a-z]/g, ""))) info.misturadas++; else if (enfeite) info.enfeitadas = (info.enfeitadas || 0) + 1; // convite com fonte bonita não é disfarce
      return n;
    });
  }
  // "s3nh4", "c0nta": só vira letra quando o resultado é uma palavra típica de golpe
  function semLeet(t, info) {
    if (!/[a-z][013457@$]|[013457@$][a-z]/i.test(t)) return t;
    // Três ou mais palavras conhecidas escritas assim: não é código nem placa, é disfarce, e valem todas ("tr4nsf1r4", "d1nh31r0")
    const achadas = [], troca = w => { if (!/[013457@$]/.test(w) || (w.match(/[a-zà-ÿ]/gi) || []).length < 2 && w.length < 5 || !/[a-z]/i.test(w)) return ""; for (const l of ["i", "l"]) { const n = w.replace(/[013457@$]/g, c => c === "1" ? l : LEET[c]); if (conhece(fold(n))) return n; } return ""; };
    const RE = /(?<![\w@$.\/:à-ÿ-])[a-zà-ÿ013457@$]{3,20}(?![\w@$\/à-ÿ-]|[.:]\w)/gi;
    for (let m; achadas.length < 40 && (m = RE.exec(t));) { const n = troca(m[0]); if (n) achadas.push(fold(n)); }
    if (new Set(achadas).size >= 3) return t.replace(RE, w => { const n = troca(w); if (!n) return w; info.misturadas++; return n; });
    t = t.replace(/(?<![\w@$.\/:à-ÿ-])p1x(?![\w@$\/à-ÿ-]|[.:]\w)/gi, () => { info.misturadas++; return "pix"; });
    return t.replace(/(^|[\s"'“(>*_,.!?:;])([a-zà-ÿ013457@$]{4,16})(?=$|[\s"'”)<*_,.!?:;])/gi, (tudo, a, w) => {
      if (!/[013457@$]/.test(w) || !/[a-z]/i.test(w)) return tudo;
      const n = w.replace(/[013457@$]/g, c => LEET[c]);
      if (!LEET_ALVO.test(fold(n))) return tudo;
      info.misturadas++; return a + n;
    });
  }
  // "s e n h a", "c.l.i.q.u.e": junta letras soltas separadas pelo mesmo sinal
  function semSeparador(t, info) {
    return t.replace(/(^|[\s"'(])([a-zà-ÿ](?:([ .\-_*·|\n~/+=])[a-zà-ÿ])(?:\3[a-zà-ÿ]){2,})(?![a-zà-ÿ0-9])/gi, (tudo, a, w, sep) => {
      const n = w.split(sep).join(""); if (sep === "." && n === n.toUpperCase()) return tudo; // sigla: C.N.P.J.
      if (new Set(fold(n)).size < 3) return tudo; // k k k k
      info.misturadas++; return a + n;
    });
  }

  /* ---- HTML colado como texto: lê o que a pessoa veria (não o código) e o endereço real de cada link.
     Um leitor simples e linear, sem DOM: nada é executado nem carregado, e texto gigante não trava. ---- */
  const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", colon: ":", sol: "/", bsol: "\\", period: ".", commat: "@", lpar: "(", rpar: ")", equals: "=", num: "#", quest: "?", lowbar: "_", tab: "\t", newline: "\n",
    shy: "\u00ad", zwnj: "\u200c", zwj: "\u200d", ensp: " ", emsp: " ", thinsp: " ", ndash: "–", mdash: "—", hellip: "…", bull: "•", middot: "·", laquo: "«", raquo: "»", ldquo: "“", rdquo: "”", lsquo: "‘", rsquo: "’", ordf: "ª", ordm: "º", deg: "°", euro: "€", copy: "©", reg: "®", trade: "™" };
  const ACENTO = { acute: "\u0301", grave: "\u0300", circ: "\u0302", tilde: "\u0303", uml: "\u0308", cedil: "\u0327" };
  // soLink: em texto comum só desfaz o que serve para disfarçar um endereço; "&lt;" escrito por alguém continua como está
  function lerEntidades(t, soLink) {
    if (!t.includes("&")) return t;
    return t.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]{2,8})(?=;));?/gi, (tudo, hx, dec, nome) => {
      if (!nome) { const n = hx ? parseInt(hx, 16) : +dec; return n === 9 || n === 10 || n === 13 || (n >= 32 && n < 0xd800) || (n > 0xdfff && n <= 0x10ffff) ? String.fromCodePoint(n) : ""; }
      const k = nome.toLowerCase();
      if (soLink) return /^(?:amp|nbsp|colon|sol|bsol|period|commat|tab|newline)$/.test(k) ? ENT[k] : tudo;
      if (Object.hasOwn(ENT, k)) return ENT[k];
      const m = nome.match(/^([a-z])(acute|grave|circ|tilde|uml|cedil)$/i);
      return m ? (m[1] + ACENTO[m[2].toLowerCase()]).normalize("NFC") : tudo;
    });
  }
  // Pede dinheiro, código, dado ou segredo, ou manda abrir um endereço escrito ali
  const pedeGrave = t => { const x = fold(t); return pedidos(x).some(k => k !== "acesso") || PEDE_SEGREDO.test(x) || (PEDIDO_DIRETO_RE.test(x) && /\b(?:senhas?|token|cartao|pix)\b|https?:|www\./.test(x)); };
  const TAG_HTML = /<(\/?)(?:html|head|body|div|span|p|a|br|hr|table|tbody|thead|tr|td|th|img|font|b|strong|i|em|u|style|script|center|h[1-6]|ul|ol|li|button|form|input|label|section|small|blockquote|pre)(?=[\s\/>])[^<>]*>/gi;
  function pareceHtml(t) {
    if (/<!doctype html|<(?:html|body)[\s>]|<a\s[^<>]{0,2000}\bhref\s*=|<\/a\s*>|<form\s[^<>]{0,2000}\baction\s*=|<meta\s[^<>]{0,2000}\bhttp-equiv/i.test(t)) return true;
    const tags = t.match(TAG_HTML) || []; // "a < b", "Nome <x@y.com>" e uma etiqueta solta não são HTML colado
    return tags.length >= 2 && tags.some(x => /^<(?:\/|br)/i.test(x));
  }
  function atributos(tag) {
    const out = Object.create(null), re = /([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g; let m;
    while ((m = re.exec(tag))) { const k = m[1].toLowerCase(); if (!(k in out)) out[k] = lerEntidades(m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] || ""); }
    return out;
  }
  // Tira espaços e controles que o navegador ignora dentro do endereço ("java\tscript:")
  const limparHref = h => { h = String(h || "").replace(/[\u0000-\u001f\u007f]/g, "").trim(); return /^[\\/]{2}[^\\/]/.test(h) ? "https:" + h : h; };
  const corCss = (css, p) => { const v = ((new RegExp("(?:^|;)\\s*" + p + "\\s*:\\s*#?([a-z0-9]{3,6})\\s*(?:;|!|$)", "i").exec(css) || [])[1] || "").toLowerCase(); return v === "white" ? "ffffff" : /^[0-9a-f]{3}$/.test(v) ? v.replace(/./g, "$&$&") : v; };
  function lerHtml(t) {
    if (!/[<&]/.test(t)) return { texto: t, anchors: [], formSenha: false, html: false };
    if (!pareceHtml(t)) {
      const d = /&lt;/i.test(t) ? lerEntidades(t) : ""; // o código veio com as etiquetas escapadas
      if (!d || !pareceHtml(d)) return { texto: lerEntidades(t, true), anchors: [], formSenha: false, html: false };
      t = d;
    }
    const BLOCO = /^(?:p|div|tr|li|h[1-6]|table|ul|ol|section|article|center|blockquote|form|br|hr|title)$/;
    const VAZIA = /^(?:br|hr|img|input|meta|link|base|area|col|wbr|source)$/;
    const FECHA_SO = /^(?:p|li|td|th|tr|option)$/; // o navegador fecha sozinho no próximo bloco
    const ESCONDE = /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:\.0+)?\s*(?:;|!|$))/i;
    const blocos = /<(?:p|div|br|tr|td|table|li)[\s\/>]/i.test(t);
    const saida = [], anchors = [], baixo = t.toLowerCase(), semFim = {};
    let i = 0, link = null, oculto = null, form = "", senha = false;
    // O que a leitura joga fora (comentário, trecho escondido, código) aparece para quem recebeu isto como texto puro: guarda e confere no fim
    const jogado = []; let tamJogado = 0; const guarda = s => { if (s && /\S/.test(s)) { if (tamJogado < 120000) jogado.push(s.slice(0, 120000 - tamJogado)); tamJogado += s.length; } };
    const texto = s => { if (oculto) guarda(s); if (!s || oculto) return; s = lerEntidades(blocos ? s.replace(/\s+/g, " ") : s); saida.push(s); if (link) link.t.push(s); };
    const guardar = (txt, href) => { if (href && anchors.length < 2001 && (/^(?:https?:|www\.)/i.test(href) || LINK_PERIGOSO.test(href))) anchors.push({ text: txt, href }); };
    const fecharLink = () => {
      if (!link) return; const txt = link.t.join("").replace(/\s+/g, " ").trim(), h = link.h; link = null;
      guardar(txt, h); if (/^(?:https?:|www\.)/i.test(h) && !txt.includes(h)) saida.push(txt ? " ( " + h + " ) " : h);
    };
    while (i < t.length) {
      const a = t.indexOf("<", i); if (a < 0) { texto(t.slice(i)); break; }
      texto(t.slice(i, a));
      if (t.startsWith("<!--", a)) { const f = semFim.c ? -1 : t.indexOf("-->", a + 4); if (f < 0) { semFim.c = 1; i = a + 4; } else { guarda(t.slice(a + 4, f)); i = f + 3; } continue; }
      const m = /^<([\/!?]?)([a-z][a-z0-9:]*|doctype|\[)(?=[\s\/>\[a-z])/i.exec(t.slice(a, a + 40));
      if (!m) { texto("<"); i = a + 1; continue; }
      // fim da etiqueta: um ">" dentro de um valor entre aspas não conta
      let j = a + m[0].length, fim = -1; const re = />|=\s*(["'])/g; re.lastIndex = j;
      for (let x; (x = re.exec(t));) { if (!x[1]) { fim = x.index; break; } const q = t.indexOf(x[1], re.lastIndex); if (q < 0) break; re.lastIndex = q + 1; }
      if (fim < 0) { oculto = null; texto(t.slice(a)); break; } // etiqueta que nunca fecha: mostra o resto como veio, para nada ficar escondido
      const nome = m[2].toLowerCase(), fecha = m[1] === "/", bruto = t.slice(j, fim); i = fim + 1;
      if (bruto.length > 30 && / [^\s=]+ [^\s=]+ /.test(bruto.slice(0, 2000))) guarda(bruto); // frase escrita dentro da própria etiqueta
      if (m[1] === "!" || m[1] === "?") continue;
      if (!fecha && /^(?:script|style|template|noscript|title)$/.test(nome)) { // o conteúdo não é texto da mensagem
        const f = semFim[nome] ? -1 : baixo.indexOf("</" + nome, i); if (f < 0) semFim[nome] = 1; else { const g = t.indexOf(">", f); guarda(t.slice(i, f)); i = g < 0 ? t.length : g + 1; } continue;
      }
      if (oculto) {
        if (nome === oculto.nome) { oculto.n += fecha ? -1 : 1; if (oculto.n < 1 || FECHA_SO.test(nome)) oculto = null; }
        else if (FECHA_SO.test(oculto.nome) && BLOCO.test(nome) && nome !== "br") oculto = null;
        if (oculto || fecha) continue;
      }
      if (fecha) { if (nome === "a") fecharLink(); if (nome === "form") form = ""; if (BLOCO.test(nome)) saida.push("\n"); else if (/^t[dh]$/.test(nome)) saida.push(" "); continue; }
      const at = bruto ? atributos(bruto) : {};
      if (BLOCO.test(nome)) { saida.push("\n"); if (link) link.t.push(" "); }
      // Pedaço sem etiqueta dentro, com letra 0 ou da cor do fundo ("sen<span style=font-size:0>zq</span>ha"): a pessoa não vê
      if (at.style && /^(?:span|font|b|i|em|u|small|strong)$/.test(nome)) {
        const f = t.indexOf("<", i), miudo = f > i && baixo.startsWith("</" + nome, f) ? t.slice(i, f) : "", dentro = miudo.length < 12 && /[a-zà-ÿ]$/i.test(saida[saida.length - 1] || "") && /^[a-zà-ÿ]/i.test(t.slice(t.indexOf(">", f) + 1, t.indexOf(">", f) + 2));
        const cor = corCss(at.style, "color"), fundo = corCss(at.style, "background(?:-color)?");
        if (miudo && (/(?:^|;)\s*font-size\s*:\s*0(?:\.0+)?(?![.\d])/i.test(at.style) || cor && (fundo ? cor === fundo : dentro && cor === "ffffff"))) { guarda(miudo); i = f; continue; }
      }
      if (!VAZIA.test(nome) && ("hidden" in at || ESCONDE.test(at.style || ""))) { oculto = { nome, n: 1 }; continue; }
      if (nome === "a") { fecharLink(); if (at.href) link = { h: limparHref(at.href), t: [] }; }
      else if (nome === "area") guardar(at.alt || "", limparHref(at.href));
      else if (nome === "img") { if (at.alt) texto("[imagem: " + at.alt + "]"); }
      else if (nome === "form") { form = limparHref(at.action); guardar("[formulário]", form); }
      else if (nome === "input" && /^password$/i.test(at.type || "") && /^https?:/i.test(form)) senha = form;
      else if (nome === "meta" && /^refresh$/i.test(at["http-equiv"] || "")) guardar("[redirecionamento automático]", limparHref((String(at.content || "").match(/url\s*=\s*['"]?([^'"]+)/i) || [])[1]));
    }
    fecharLink();
    let texto2 = saida.join("").replace(/[ \t]+/g, " ").replace(/ ?\n[ \n]*\n ?/g, "\n\n").trim();
    const fora = [...new Set(anchors.map(x => x.href))].filter(h => /^(?:https?:|www\.)/i.test(h) && !texto2.includes(h)).slice(0, 30);
    if (fora.length) texto2 += "\n\n[Links do e-mail: " + fora.join(" ") + "]";
    if (jogado.length) {
      const limpos = jogado.map(x => lerEntidades(x.replace(/<[^<>]*>/g, " ")).replace(/\s+/g, " ").trim()).filter(Boolean);
      // Milhares de pedacinhos com pedido: 300 diferentes bastam para a análise; do resto, a tela avisa que não leu
      let volta = []; for (const x of new Set(limpos)) { if (volta.length >= 300) { tamJogado = Infinity; break; } if (pedeGrave(x)) volta.push(x); } if (!volta.length && limpos.length > 1 && pedeGrave(limpos.join(" "))) volta = limpos;
      volta = [...new Set(volta)].filter(x => !texto2.includes(x)); if (volta.length) texto2 += "\n\n" + volta.join("\n");
    }
    return { texto: texto2, anchors, formSenha: senha, html: true, cortou: tamJogado > 120000 };
  }

  /* ---- Links que não levam a um site: rodam código (javascript:, vbscript:) ou abrem uma página ou um arquivo montado
     dentro do próprio link (data:, blob:, file:). "Data: 12/12" e "JavaScript: aprenda" não são links. ---- */
  const LINK_PERIGOSO = /^(?:javascript|vbscript|data|blob|file|search-ms|search|ms-(?:appinstaller|msdt|officecmd|excel|word|powerpoint|search)):/i; // os últimos abrem programa ou pasta de fora no Windows
  // Os espaços saem antes de comparar: vários "\s*" seguidos travavam a página com um link de 800 letras
  const LINK_INOCENTE = { test: h => /^(?:javascript:(?:void\(?0?\)?;?|;?|returnfalse;?)$|data:image\/(?:png|jpe?g|gif|webp|bmp);|blob:https:\/\/(?:outlook\.(?:office|live|office365|cloud)\.|mail\.google\.com\/))/i.test(h.replace(/\s+/g, "")) };
  const RE_ESQUEMA = /(?<![\w-])(?:javascript:(?=[^\s]{0,200}[(=;%+])[^\s<>"]{2,}|vbscript:(?=[^\s]{0,200}[(=;%+"])[^\s<>]{2,}|data:(?:(?:text|application|image|audio|video|multipart)\/[\w.+-]{1,60})?(?:;[\w=.+-]{1,60}){0,5},[^\s<>"]+|blob:(?:https?:\/\/|null\/)[^\s<>"]+|file:\/{2,5}[^\s<>"]+)/gi;
  // Escrito no meio do texto, "JavaScript:(pleno)" e "javascript:abrir(1)" são conversa de programador; o golpe manda colar código que mexe na página
  const CODIGO_RUIM = /document|window|location|eval|fetch|cookie|atob|alert|import|unescape|fromcharcode|xmlhttp|sendbeacon|innerhtml|constructor|storage|script|open\(|\b(?:self|top|parent|this|globalthis)\b|\[["'\x60]|%[0-9a-f]{2}|msgbox|createobject|execute|shell/i;
  function linksPerigosos(texto, anchors) {
    const out = [], vistos = new Set();
    const por = (h, txt) => { h = limparHref(h); if (!LINK_PERIGOSO.test(h) || LINK_INOCENTE.test(h) || vistos.has(h) || out.length >= 20) return; vistos.add(h);
      out.push({ url: h, esquema: h.slice(0, h.indexOf(":")).toLowerCase(), text: txt || "", defanged: defang(h.slice(0, 60).replace(":", "[:]")) + (h.length > 60 ? "…" : "") }); };
    (anchors || []).forEach(a => por(a && a.href, a && a.text));
    (String(texto || "").match(RE_ESQUEMA) || []).filter(h => !/^(?:java|vb)script:/i.test(h) || CODIGO_RUIM.test(h.slice(h.indexOf(":") + 1))).slice(0, 50).forEach(h => por(h.replace(/[.,!?]{1,20}$/, "")));
    return out;
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  const STOP = new Set("a o e os as de da do das dos em no na nos nas um uma uns umas para por com sem que se ao aos sua seu suas seus sobre como mais ja foi ser ter esta este essa esse isso isto ele ela eles elas voce voces nos me te lhe the of to and in on at for is are be this that you your our we it as or an by with from".split(" "));

  function tokens(text, lido) {
    let base = lido || fold(text);
    base = base.replace(/https?:\/\/\S+|www\.\S+/g, " urltoken ");
    if (base.includes("@")) base = base.replace(/[a-z0-9._%+-]{1,64}@[a-z0-9.-]+\.[a-z]{2,}/g, " emailtoken ");
    const clean = base
      .replace(/r\$\s?[\d.,]+/g, " valormonetario ")
      .replace(/\d+/g, " num ")
      .replace(/[^a-z0-9\s]/g, " ");
    const words = clean.split(/\s+/).filter(w => w.length >= 2 && !STOP.has(w));
    const grams = words.slice();
    for (let i = 0; i < words.length - 1; i++) grams.push(words[i] + " " + words[i + 1]);
    return grams;
  }

  /* ------------------ Histórias de golpe (v150) -----------------------
     As regras de cima procuram expressões. Aqui cada PEÇA da história é lida sozinha (quem recebe, taxa, prêmio, pressa, desculpa…)
     e o sinal só nasce da COMBINAÇÃO: pedido + desculpa + pressa, segredo ou troca de conta. Uma peça só não diz nada: amigo também
     divide conta e RH também tem prazo. As peças são testes simples (sim ou não), então o custo cresce em linha reta com o texto. */
  const PC = {
    valor: /(?:r\$|us\$|usd|eur|€|£|\$) ?\d|\b\d[\d.,]{0,14} ?(?:reais|conto|contos|pila|mil|euros?|dolares|dollars?|%)|\bmetade\b(?! (?:pra|para) cada)|\b(?:dois|duas|tres|um|uma|primeir[oa]|segunda) (?:d[oe] )?(?:alugue(?:l|is)|parcelas?|mensalidades?|valor|semanas?)\b|\b(?:sao|custa|custam|custava|falta|faltam|faco|sai|saem|uns|umas|por|de|manda|mandar|deposita|depositar|deixar|adiantar|adianta|acertar|acerta|cobrar|receber|pagar|pague|pago|resgata|com|ficou|fica|deu|taxa|frete|documentacao|entrada|seguro|transporte|quer|pede|pedem|precisa|pix|wire|pay|send|necesito|charge|balance of)(?::| so| apenas| os| uns)? (?:\d{1,3}(?:\.\d{3})+|\d{2,6}(?:[.,]\d{2})?)\b(?! ?(?:h\b|hs?\b|horas?|dias?|min|km|kg|anos?|vezes|parcelas|pessoas|de (?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro))|\/|:)|(?<![\d/:.-])\b\d{2,5}(?:[.,]\d{2,3})? (?:cada|por (?:apto|apartamento|unidade|pessoa|familia|aluno)|pra|para|no pix)\b/,
    pagar: /\b(?:pag(?:a|ar|ue|uem|uei|ando|amentos?|o|os|as)|quit(?:a|e|ar|em|arem|ando|acao)|deposit\w*|transfer\w*|transfir\w*|adiant\w*|recolh(?:a|er|imento)|acert(?:a|e|ar)|efetu(?:e|ar)|contribu\w*|repass\w*|compr(?:e|ar)|pix|arrecad\w*|purchase|wire|pay|settle|abonar|cobr(?:a|ar|amos))\b/,
    taxa: /\b(?:taxas?|caucao|seguro|honorarios|custas|emolumentos|tarifas?|frete(?! gratis| gratuito)|despacho|licenca|matricula|book|ensaio|kit|curso|treinamento|certificado|apostilamento|legalizacao|laudo|avaliacao|vistoria|habilitacao|impostos?|guia|documentacao|selo|lance|diferenca|exame|uniforme|registro|garantia|deposito|verificacao|cadastro|vacina|material|fee|deposit|license|clearance|charge|training|transporte|nota|adesao|analise|revisao|inscricao|visita|ensaio fotografico|book|manutencao|certidao|liberacao|embarque|despacho|curso y|envio(?! gratis| gratuito)|uniforme y el curso)\b/,
    ganho: /\b(?:vagas?|embaixador\w*|de graca|gratuit[oa]|comissao|aprovad[oa]s?|aceit[oa]|liberad[oa]s?|ganhamos|promocao|seguro do|frota|contrata\w*|parcelas atrasadas|atrasados|vistos?|selecionad[oa]s?|pre-?selecionad[oa]s?|contratad[oa]s?|passou|perfil|emprego|trabalho|salario|estagio|cache|visto|bolsa|premio|ganhou|ganhar|levou|sorteio|sorte|sortead[oa]|contemplad[oa]|carta de credito|emprestimo|saldo|ressarcid[oa]|ressarcir|devolvemos|indenizacao|heranca|herdeiros?|a receber|para receber|apolice|precatorio|causa|acao|comprador|interessad[oa]s?|filhote|gatinho|cachorro|adocao|casas? popular\w*|fornecedor|licitacao|credito|beneficio|auxilio|abono|desconto|revisao|application|approved|role|position|package|funds|compensation|inheritance|prize|puesto|empleo|consorcio|carta|liberacao|juros abusivos|devolucao|estudos|matricula|mala|caixa|encomenda|refund|savings|inscrit[oa]|reservad[oa])\b/,
    volta: /\b(?:devolvid\w*|devolve\w*|reembolsad\w*|reembolsavel|descontad\w*|abatid\w*|ressarcid\w*|volta|retorna|refunded|returned|devuelve)\b[^.!?\n]{0,50}\b(?:primeir\w*|1o?|first|salario|holerite|contrato|escritura|assinatura|depois|parcela|entrega|week|sueldo)\b/,
    antes: /\b(?:antes|antecipad\w*|antecipadamente|adiantad\w*|na frente|so (?:falta|precisa|depende|libera|garanto|sai|cai|tem que|faz)|falta (?:so|apenas)|faltam?|restando|resta|exig\w+|obrigatori\w*|precisa\w*|depende|mediante|depois (?:do|da) (?:pix|pagamento|deposito)|assim que|apos o|(?:para|pra) (?:cair|sair)|para (?:liberar|receber|garantir|manter|comecar|iniciar|enviarmos|emitir|habilitar|publicar|cadastro)|pra (?:liberar|receber|garantir|manter|comecar|desbloquear|segurar|abrir)|custa so|so o|sem isso|so (?:cobre|paga|pagar|depois do comprovante)|mas o|custa|se o (?:senhor|sr)|se (?:voce|vc|a senhora) adiantar|e por conta d[oa] candidat[oa]|por conta do cliente|to start|before|solo falta)\b/,
    pressa: /\b(?:hoje|hj|agora|ja|imediat\w*|urgen\w*|emergencia\w*|correndo|senao|ultim[ao]s?|amanha cedo|ainda esta (?:manha|tarde)|ate (?:as )?\d{1,2} ?h|ate (?:amanha|quinta|sexta|a noite|o meio-?dia)|antes das?|tempo esta|logo|today|tonight|now|before midnight|hoy)\b/,
    desculpa: /\b(?:sistema\b[^.!?\n]{0,30}\b(?:fora|caiu|travou|parad\w*)|problemas? n[oa]|deu problema|fora do ar|travou|travad\w*|congestionad\w*|(?:esta|foi|ficou|ta) bloquead\w*|nao esta aceitando|esta sem banco|por enquanto|provisori\w*|mudou|mudaram|trocou|nov[oa] (?:tesoureir\w*|gestor\w*|diretor\w*|sindic\w*|recebedor|conta|chave)|outro cnpj|mora fora|viajou|entra em ferias|ate regulariz\w*|em manutencao|passou para)\b/,
    segredo: /\b(?:nao|sem|nem|n)\b[^.!?\n]{0,20}\b(?:lig(?:a|ue|ar)|fal(?:a|e|ar)|cont(?:a|e|ar)|avis(?:a|e|ar)|coment(?:a|e|ar)|quero que|pode saber|pode ficar sabendo|fica sabendo|diga|diz)\b[^.!?\n]{0,30}\b(?:pai|mae|mamae|papai|ninguem|familia|filh[oa]|marido|esposa|tia|avo|vovo|saiba|sabendo|diretoria|gerente)\b|\bantes de contar\b|\bdon'?t tell\b|\b(?:nao pode|nao podem) (?:ficar sabendo|saber)\b/,
    calma: /\b(?:mesm[oa]s?(?! dia| valor| hoje)|de sempre|como sempre|que (?:voce|vc) ja (?:usou|tem|conhece|usa)|ja (?:usaram|usou)|(?:como|conforme) (?:esta )?(?:n?o )?contrato|(?:os|as|a|o) do contrato|sem pressa|quando puder\w*|quando receber\w*|na hora|la na hora|no balcao|na secretaria|na portaria|na retirada|no caixa|na entrega|sem obrigacao|quem quiser|nao precisa de nada|ja paguei|quando (?:voce )?(?:conferir|buscar|passar|terminar)|depois de (?:conferir|ver|testar|ligar)|em dinheiro|dinheiro mesmo|cartao ou dinheiro|no boleto|pelo boleto)\b/,
    semCusto: /\b(?:nao (?:ha|tem|existe|se paga|cobramos|cobra|aceit\w+|pag\w+|segur\w+|precisa pagar|estamos recebendo)|sem (?:custo|taxa|cobranca)|(?:gratuit[oa]|de graca)(?![^\n]{0,60}\b(?:so|mas|porem|apenas)\b)|nenhuma? (?:taxa|etapa|valor|fase)|pag[oa] (?:pela empresa|por nos|pela faculdade)|por conta da (?:empresa|faculdade)|at no cost|free of charge|(?:recurso|depende de analise))\b/,
    // Quem recebe o dinheiro é uma pessoa ou empresa no meio do caminho, e não quem está cobrando
    terceiro: /\b(?:pix|chave|conta|cpf|deposit\w*|transfir\w*|transfer\w*|pagos?|pagas?|pagar|pague\w*|paga|pagamentos?|manda|mandar|mande|enviad[oa]s?|repasses?|vai|vao|va|quitarem|recebe|direto)\b[^.!?\n]{0,45}?\b(?:d[oa]s?|de|ao|aos|a|pro|pra|para|para [oa]|no nome d[oa])(?: (?:um|uma|nosso|nossa|novo|nova|meu|minha|seu|sua|o|a))? (?:cunhad[oa]|sobrinh[oa]|prim[oa]|irma|irmao|espos[oa]|marido|mulher|genro|nora|motorista|motoboy|monitora?|professora?|coordenadora?|tesoureir[oa]|cerimonialista|decoradora?|zeladora?|porteir[oa]|sindic[oa]|caseir[oa]|encanador|eletricista|montador|pedreiro|contadora?|despachante|procuradora?|gestora?|administradora?|recepcionista|atendente|voluntari[oa]|organizadora?|parceir[oa]|empresa (?:de cobranca|parceira|terceirizada)|exportadora|rapaz|moco|correspondente|diretora?|advogad[oa] d[oa])\b|\b(?:para|pra|na|em) (?:a )?conta (?:dele|dela|particular|pessoal)\b/,
    paraMim: /\b(?:direto (?:pra|para|a) mim|direto comigo|comigo mesmo|(?:n[oa] |a |pel[oa] )?(?:meu pix|minha (?:chave|conta)(?: (?:particular|pessoal))?)|no pix pessoal|neste meu)\b/,
    coleta: /\b(?:vaquinha|arrecad\w*|doac\w*|presente|caixinha|campanha|atingid\w*|ajudar|mensalidades?|anuidades?|inscric\w*|oficial)\b/,
    // Tocar em "aceitar" ou "autorizar" no banco sempre tira dinheiro: nunca é para receber
    aceita: /\b(?:autoriz(?:e|ar)|aceit(?:e|ar)|aprov(?:a|e|ar)|confirm(?:a|e|ar)|liber(?:e|ar))\b[^.!?\n]{0,50}\b(?:solicitacao|cobranca|pedido|devolucao|operacao|transacao|notificacao)\b|\b(?:solicitacao|cobranca|pedido|notificacao)\b[^.!?\n]{0,60}\b(?:toque|clique|toca|clica) em (?:autorizar|aceitar|aprovar|confirmar)\b/,
    noBanco: /\b(?:app|aplicativo|banco|apareceu|aparecer|aparece|enviaremos|vai chegar|vamos enviar)\b/,
    devolucao: /\b(?:estorn\w*|devolu\w*|devolver|devolvemos|reembols\w*|ressarc\w*|indeniza\w*|duas vezes|cobramos|duplicad\w*|receber|valor errado|a mais)\b/,
    // Alguém quer que você leia, repita ou confirme um código que chegou para você
    dizCodigo: /\b(?:repet(?:e|ir)|repita|le|ler|leia|diga|dizer|diz|fala|falar|inform(?:e|a|ar)|confirm(?:e|a|ar)|repass(?:a|e|ar)|pass(?:a|e|ar)|mand(?:a|e|ar)|envi(?:a|e|ar)|encaminh(?:a|e|ar)|dit(?:a|e|ar)|cont(?:e|a|ar))\b(?! (?:que|se)\b)[^.!?\n]{0,45}\b(?:codigos?|codiguinho|numeros|sequencia|digitos|senha numerica|token)\b|\b(?:codigo|numeros|sequencia|digitos)\b[^.!?\n]{0,60}\b(?:me (?:repete|le|diz|fala|passa|manda)|(?:le|ler|leia|repete|repetir|dizer|diz) (?:pra|para) mim|(?:pode|consegue) me (?:passar|mandar|dizer|falar|encaminhar))\b/,
    codigoSeu: /\b(?:sms|torpedo|que (?:chegou|chegar|chegaram|apareceu|mandamos|enviamos|enviei|mandei|recebeu|caiu|cairam|acabou de|voce recebeu)|acabou de (?:chegar|receber)|(?:vou|vamos) (?:te |lhe )?(?:mandar|enviar) um|(?:mandei|enviei) um|mandamos (?:uns|um)|no seu celular|vai chegar)\b/,
    codigoSemRisco: /\bcodigo\b[^.!?\n]{0,30}\b(?:de rastreio|de rastreamento|de barras|do pedido|da reserva|\d{4,8})\b|\bao entregador\b|\bo entregador\b|\bno caixa\b/,
    parente: /(?:^|[\n.!?,\]] ?)(?:oi+e?|ola|hi|hey|hello|hola|bom dia|boa (?:tarde|noite))?,? ?(?:mae+|manhe|mamae|pai+|papai|vo|vovo|vovó|avo|tio|tia|filh[oa]|mum|mom|mother|dad|grandma|mama|padrinho|madrinha|dinda)\b/,
    souEu: /\b(?:sou eu|e o|e a|aqui e|to|estou|tô|meu celular|my phone|my purse|i am|mi numero|meu chip|(?:grava|guarda|salva|anota) (?:esse|este) (?:contato|numero)|seu (?:pai|filho|neto)|sua (?:mae|filha|neta)|teu pai)\b/,
    apuro: /\b(?:delegacia|policia\w*|bati (?:o|de|no|num) \w+|acidente|assalt\w*|pres[oa]|hospital|guincho|(?:celular|telefone|movil) (?:quebrou|molhou|caiu|sumiu)|(?:aparelho|cel|celular) (?:\w+ )?(?:molhou|quebrou|caiu)|perdi (?:o |meu )?celular|roub\w*|stolen|lost my|numero (?:novo|nuevo|temporario)|temporary|chip|voz (?:estranha|ruim|rouca)|sem voz|garganta|(?:banco|aplicativo|app|cartao) (?:me |foi |ta |esta )?(?:travou|travad\w*|bloque\w*)|sem carteira|socorr\w*|me ajuda|preciso de ajuda|rompio)\b/,
    contaPagar: /\b(?:pagamento|pagar|continha|conta pra|boleto|compra pra|compra para|factura|dinheiro|transfer\w*|pix)\b/,
    lucro: /\b(?:retorno|lucros?|ganhos?|rende\w*|saquei|ganhei|tirei|recebe|vira|viram|multiplic\w*|em dobro|recompro|premiad\w*)\b/,
    investe: /\b(?:investiment\w*|investir|aporte|capital inicial|operar?|opera|operacoes|robo|mentor|corretora|trader|rodada|cotas?|plataforma|cripto\w*|ouro|petroleo|moedas|sinais prontos|aplicativo de tarefas?|aplicativo paga|tarefas?|nivel|mandala|milheiros|bolao)\b/,
    convite: /\b(?:quer entrar|quer (?:o )?(?:convite|participar|que eu)|te (?:mostro|ensino|coloco|explico)|que te mostro|eu te|me ensinou|grupo (?:fechado|vip)|no grupo|por indicacao|gente indicada|aqui e (?:serio|de verdade)|vagas limitadas|poucas vagas|(?:tenho|restam) \w+ vagas|so pega|chama (?:tres|\d)|colocar? voce|rodada|desbloque\w*|abrir as tarefas|conta do (?:administrador|gestor|mentor)|por semana|semanal|toda (?:semana|sexta)|por dia|garantid\w*|garante|contrato por audio|comeca com|comecar com)\b/,
    dobra: /\b(?:entrada de |com )?(?:r\$ ?)?\d[\d.]{0,14} (?:vira|viram|volta|voltam|rende|rendem) (?:r\$ ?)?\d|\bvolta (?:tudo )?(?:em dobro|de volta)\b|\bvem tudo de volta\b|\bdoa \d+[^.!?\n]{0,60}\brecebe \d|\b(?:invist\w+|coloque|aplique|entre com|bote) (?:r\$ ?)?\d[^.!?\n]{0,30}\b(?:receb\w+|retir\w+|sa(?:que|ca)) (?:r\$ ?)?\d|\bpago o dobro\b|\brecompro por \w+ na\b/,
    ensina: /\b(?:me ensinou|me mostrou|te ensino|que te mostro|te mostro)\b[^.!?\n]{0,60}\b(?:operar|investir|ouro|plataforma|cripto\w*|moedas|corretora)\b|\b(?:plataforma|corretora|cripto\w*|moedas|ouro)\b[^.!?\n]{0,60}\b(?:te ensino|te mostro|me ensinou|me mostrou)\b/,
    laranja: /\b(?:abr(?:e|a|ir)|empresta\w*|alug\w*|compro|usar|receber)\b[^.!?\n]{0,50}\b(?:conta|contas|continha|cpf)\b/,
    laranjaUso: /\b(?:no (?:teu|seu) nome|(?:pass\w*|d[ae]|entreg\w*|mand\w*)(?: \w+)?(?: o| a)? (?:acesso|senha|login)|(?:receber|passar|resto passa)(?: \w+){0,3} (?:pagamentos?|transferencias?|valores|dinheiro)|fica com \d+ ?%)\b/,
    laranjaPaga: /\b(?:te dou|te pago|pago|pelo favor|comissao|fica com|ganha)\b/,
    refem: /\b(?:senao|ou (?:a |o |ele |ela )?(?:\w+ )?(?:fica|ficam|descarreg\w*|volta|cancel\w*|perde)|se nao (?:pagar|acertar|for pago)\b)[^.!?\n]{0,60}\b(?:retid[oa]|deposito|diaria|estadia|patio|aeroporto|abrigo|cancel\w*|volta|perde|fica)\b|\b(?:fica|ficam) (?:retid[oa]s?|pres[oa]s?|parad[oa]s?)\b/,
    entrega: /\b(?:entregas?|encomendas?|pacote|package|parcel|presente|flores|cesta|delivery|motoboy|reentrega|redelivery)\b/,
    taxaEntrega: /\b(?:taxa|fee|charge|frete)\b|\bcobrar\b[^.!?\n]{0,30}\bentrega\b/,
    pagaEntrega: /\b(?:maquininha|no cartao|com o cartao|pague|pay|settle|reschedule|reagendar)\b/,
    poeCartao: /\b(?:inform\w+|coloque|colocar|preench\w+|digit\w+|cadastr\w+|insir\w+|leia|confirm\w+)\b[^.!?\n]{0,60}\b(?:(?:o |do |de |os dados do )?cartao|cvv|numeracao da frente)\b/,
    motivoCartao: /\b(?:vale|vale-compras|bonus|premio|ganhe|cashback|ressarc\w*|reembols\w*|descontos?|validar|comprovar|creditar\w*|barrar|cancelar|pessoa real|questionario|pesquisa)\b/,
    desconto: /\b(?:quit\w*|liquid\w*|negocia\w*|acordo|mensalidades|financiamento|divida)\b[\s\S]{0,120}\b(?:\d{2} ?%|metade|abatimento)/,
    cobrador: /\b(?:assessoria|escritorio|empresa (?:de cobranca|parceira|terceirizada)|parceir[oa]|terceirizad\w*|so por pix|via pix|por pix)\b/,
    reserva: /\b(?:garanto|garantir|segura|segurar|reserv\w*|transfiro (?:a|depois)|envio|mando (?:a equipe|o contrato|depois)|te mando o contrato|entrega em)\b/,
    primeiroPaga: /\b(?:depois (?:do pix|que cair|do pagamento|do deposito)|assim que o (?:valor|pix|dinheiro) (?:entrar|cair)|so (?:garanto|envio|reservo|mando|vendemos)|(?:pix|pagamento|transferencia|valor|deposito) (?:antes|primeiro)|antes da (?:visita|vistoria)|muitos interessados|pode confiar|tem print|referencias|pagamento (?:adiantado|antecipado)|(?:so )?depois do comprovante|cai primeiro|metade antes|pag[oa]s? antes de \w+|(?:pagar|fizer a transferencia|deposita|transfere) (?:primeiro|a entrada|metade|o sinal)|quem reservar primeiro|metade (?:adiantada|agora|hoje|do valor))\b/,
    recebedorNovo: /\b(?:recebedor|favorecido|beneficiario|titular) (?:novo|mudou|e outro|diferente)\b|\bnov[oa]s? (?:recebedor|favorecido|beneficiari[oa]|chave|conta (?!corrente gratis))|\bsegue[^.!?\n]{0,15} (?:chave|conta) nova\b|\boutro (?:cnpj|favorecido|recebedor)\b|\b(?:chave|conta) antiga (?:deu|esta|foi|nao|ja)\b/,
    saude: /\b(?:medicac\w+|medicamento|exame|cirurgia|remedio|procedimento|sangue|uti)\b/,
    planoNega: /\b(?:convenio|plano)\b[^.!?\n]{0,30}\b(?:nego\w*|nao (?:cobre|autoriz\w+|paga|liber\w+)|recus\w+)\b/,
    trocaConta: /\b(?:tro(?:car?|que|cou)|mud(?:ar?|e|ou)|alter(?:ar?|e|ou)|atualiz(?:ar?|e))\b[^.!?\n]{0,25}\b(?:conta|banco|dados bancarios)\b[^.!?\n]{0,30}\b(?:salario|pagamento|deposito|receb\w+|folha)\b/,
    segueNovo: /\b(?:segue\w*|passo|novo|nova|anexo|a partir)\b/,
    poeDados: /\b(?:inform\w+|digit\w+|envi(?:e|ar)|confirm\w+|preench\w+|cadastr\w+|enter|confirme)\b[^.!?\n]{0,40}\b(?:senhas?|cpf|dados|cartao|token|codigo|password|tarjeta|datos)\b/,
    tenhoVideo: /\b(?:tenho|temos|gravei|gravamos|salvei|salvamos|guardei)\b[^.!?\n]{0,25}\b(?:videos?|fotos?|prints?|gravac\w+|conversas?|imagens)\b[^.!?\n]{0,25}\b(?:seus?|suas?|teus?|tuas?|voce|vc)\b/,
    calado: /\b(?:nao vai (?:querer|gostar) que\b[^.!?\n]{0,40}\bveja\w*|ninguem (?:fica|vai ficar|precisa|saber\w*)|fica(?:r)? entre (?:nos|a gente)|apag(?:o|amos|ar)|mostr(?:o|ar|amos) (?:para|pra)|envi(?:o|ar|amos) (?:para|pra|a) (?:seus?|sua|todos)|espalh\w+|public(?:o|ar|amos)|sua (?:esposa|familia)|seus contatos)\b/,
    vales: /\b(?:vales?(?: de |-)?presentes?|cart(?:ao|oes)(?: de |-)?presentes?|gift ?cards?)\b/,
    raspa: /\b(?:rasp\w+|fotograf\w+|fotos?|codigos?|numeros? de tras|scratch|send me the)\b/,
    telaDividida: /\b(?:divid\w+|compartilh\w+|espelh\w+|transmit\w+|share)\b[^.!?\n]{0,20}\b(?:tela|screen)\b/,
    banco: /\b(?:banco|bank|saldo|pix|devolvo|estorno|reembolso|refund)\b/,
    contaSegura: /\b(?:safe|secure|protected) account\b|\bconta (?:segura|de protecao|de seguranca|protegida|espelho|provisoria)\b/,
    move: /\b(?:mov(?:a|er|e)|transfir\w*|transfer\w*|mand(?:e|ar)|pass(?:e|ar)|coloqu\w+|envi(?:e|ar)|guard(?:e|ar))\b/,
    sobrenome: /\b(?:mesmo sobrenome|shares? your (?:surname|last name)|same (?:surname|last name)|mismo apellido)\b/,
    partilha: /\b(?:falecid\w*|late client|deceased|fallecid\w*|partilha|heranca|inheritance|herdeiros?|dividir\w*|split)\b/,
    achado: /\b(?:ach(?:ei|amos)|encontr(?:ei|amos)|found)\b[^.!?\n]{0,30}\b(?:iphone|celular|aparelho|telefone|phone|notebook)\b/,
    soltaConta: /\b(?:tir(?:ar|e) da conta|remov(?:a|er|e)\b[^.!?\n]{0,20}\b(?:conta|buscar|icloud|lista)|(?:e-?mail|login|conta|id) e (?:a )?senha|codigo de desbloqueio|senha da tela)\b/,
    pedeAjuda: /\b(?:posso contar com|conto com (?:voce|vc)|confia em mim|me ajud\w*|me socorr\w*|consegue (?:me )?(?:ajudar|resolver|mandar)|preciso de (?:voce|ajuda|alguem)|will you help|help me|alguem (?:precisa|honest\w+|de confianca)|te devolvo|devolvo tudo|quando (?:eu )?(?:chegar|voltar|pousar))\b/,
    // Peças que só a IA usa: sozinhas ou juntas elas mudam o peso das palavras
    apresenta: /\b(?:aqui e|aqui quem fala|quem fala|sou (?:o|a|do|da|seu|sua|corretora?|advogad[oa]|volunt\w+|missionari\w+|pilot[oa]|militar|medic[oa]|gerente)|somos d[oa]|i am|this is|soy|represento)\b/,
    manda: /\b(?:manda|mande|envie|envia|informe|informa|passa|passe|faca|faz|responda|clique|acesse|baixe|instale|ligue|chama|chame|preencha|encaminhe|confirme|deposita|deposite|transfira|transfere|pague|digite|cadastre|entre|me ajuda|ajude|send|reply|click|download|update|enter|call)\b/,
    noApp: /\b(?:no|pelo|na|pela|nos|pelos|use o|abra o|dentro do|proprio) (?:nosso |seu |proprio )?(?:app|aplicativo|site|portal|balcao|agencia|loja|loterica|canais oficiais|sistema|painel|intranet|mural|menu|extrato)\b|\bverso do (?:seu )?cartao\b/,
    pessoalmente: /\b(?:tra(?:ga|z|zer)|leve|retir\w+|busc\w+|venha|vem ver|pode ver|ver antes|visita|recepcao|aqui em casa|secretaria|endereco|comparec\w+|presencial\w*|com documento|documento com foto|no local|passo ai|chego|levo)\b/,
    naoPrecisa: /\b(?:nao precisa\w*|nenhuma acao|nao pedimos|nunca (?:pedimos|cobramos)|nao pede|nao (?:enviamos|envie|informe|compartilhe|mande|mandem|paguem?)|desconsidere|se ja pagou|ignore|so avisando|so (?:pra|para) avisar|opcional|quando quiser|no action|you can)\b/,
    jaPago: /\b(?:ja (?:esta |foi |ta )?(?:pag[oa]|quitad[oa]|cobrad[oa])|foi pago|entrega paga|esta incluid[oa]|cobriu|ja paguei|paguei|transferi|coloquei|mandei agora|ja (?:mandei|devolvi|fiz|transferi)|fiz o pix|caiu aqui|obrigad[oa])\b/,
    prazoLongo: /\b(?:vence(?:m|u)?(?: em| dia)?|vencimento|ate (?:dia|o dia) \d|em ate \d+ dias?|dias uteis|proximo mes|em (?:janeiro|fevereiro|marco)|calendario|parcelas|a partir d[eoa])\b/,
    segredoConta: /\b(?:senhas?|login|acesso|token|cvv|biometria|frase|palavras|password|certificado digital|tela com|divid[eo] a tela|compartilh\w+ a tela|id e a senha)\b/,
    cartao: /\b(?:cartao|card|validade)\b/,
    chavePix: /\b(?:pix|chave|qr)\b/,
    link: /https?:|www\.|\blink\b/,
    foraDoCanal: /\b(?:fora daqui|no privado|me chama|por fora|sem nota|meu numero|meu zap|neste numero|por este (?:numero|whats\w*)|so por aqui|apenas por aqui|aqui mesmo|comigo|direto com)\b/,
    ameaca: /\b(?:cancelad[oa]s?|suspens\w+|bloque\w+|protesto|multa|penhora|perde\w*|perder|exclu\w+|negativ\w+|processo|expira\w*|late penalty|avoid)\b/,
    longe: /\b(?:missionari\w*|militar|embaixada|imigracao|viuv[oa]|pilot[oa]|exterior|aeroporto|congo|istambul|alfandega|customs|embarque|viajou|mudei de pais|outra cidade)\b/,
    naoAtende: /\b(?:nao (?:consigo|posso) (?:atender|falar)|em reuniao|reuniao atras|no conselho|bateria|sem (?:sinal|voz)|nao me liga|meeting|board call)\b/,
    grupo: /\b(?:gente|pessoal|galera|equipe|moradores|pais|familias|alunos|irmaos|condominos|turma|clientes)\b/,
    carinho: /\b(?:amor|amiga|mana|mano|prima|primo|cara|beijos?|te amo|saudade|kkk\w*|haha\w*|filh[oa]|querid[oa])\b/,
    confere: /\b(?:confira|confere|conferir|confirmar por telefone|ligar para conferir|avise|procure|cuidado|atencao|golpe|falsas?)\b/,
    racha: /\b(?:cada(?: um)?|dividid[oa]|dividir|racha|rateio|a gente (?:racha|acerta|se acerta)|te devo|me deve|metade pra cada|churrasco|pelada|quadra|pizza|bar)\b/
  };
  // Peças do texto e pares de peças ("taxa" + "antes", "pix" + "sem pressa"): é o que a IA usa para reconhecer história com palavras que nunca viu
  const PC_NOMES = Object.keys(PC), PESO_PECAS = 1, PESO_NB = 0.2, EPOCAS = 30, L2 = 0.0008;
  function pecasDe(texto, lido) {
    const t = lido && texto.length <= 4000 ? lido : fold(texto.length > 4000 ? texto.slice(0, 2000) + "\n" + texto.slice(-2000) : texto), tem = [], out = [];
    PC_NOMES.forEach((k, i) => { if (PC[k].test(t)) tem.push(i); });
    for (let a = 0; a < tem.length; a++) { out.push(tem[a]); for (let b = a + 1; b < tem.length; b++) out.push((tem[a] + 1) * 100 + tem[b]); }
    return out;
  }

  /* --------------------------- IA local ------------------------------ */
  // As voltas do treino ficam numa função só delas, com variáveis próprias: o navegador otimiza melhor. As contas são as mesmas
  function treinar(ixs, vls, fim, labels, N, total) {
    const W = new Float64Array(total), exp = Math.exp;
    let b = 0;
    for (let ep = 0; ep < EPOCAS; ep++) {
      const lr = 0.6 / (1 + ep * 3 / EPOCAS), enc = 1 - lr * L2;
      for (let k = 0; k < N; k++) {
        const i = (k * 7919 + ep * 31) % N, de = fim[i], ate = fim[i + 1]; // ordem pseudo-aleatória determinística
        let z = b; for (let q = de; q < ate; q++) z += vls[q] * W[ixs[q]];
        const g = lr * (1 / (1 + exp(-(z > 30 ? 30 : z < -30 ? -30 : z))) - labels[i]);
        b -= g;
        for (let q = de; q < ate; q++) { const w = ixs[q]; W[w] = W[w] * enc - g * vls[q]; }
      }
    }
    return { W, b };
  }
  function buildAI(corpus) {
    const lidos = corpus.map(r => fold(r[0])), docs = corpus.map((r, k) => tokens(r[0], lidos[k]));
    const labels = corpus.map(r => r[1]);
    const N = docs.length;
    const vocab = new Map(), rev = [], df = [], visto = [];
    // Cada palavra vira um número numa leitura só (o resto do treino usa os números)
    const docsN = docs.map((t, d) => {
      const ids = new Array(t.length);
      for (let k = 0; k < t.length; k++) {
        let i = vocab.get(t[k]);
        if (i === undefined) { i = rev.length; vocab.set(t[k], i); rev.push(t[k]); df.push(0); visto.push(-1); }
        if (visto[i] !== d) { visto[i] = d; df[i]++; }
        ids[k] = i;
      }
      return ids;
    });
    const V = rev.length;
    const idf = new Float64Array(V);
    for (let i = 0; i < V; i++) idf[i] = Math.log((1 + N) / (1 + df[i])) + 1;

    const vectorize = toks => vetorDe(toks.map(tok => vocab.get(tok)));
    function vetorDe(ids) {
      const v = new Map();
      for (const i of ids) if (i !== undefined) v.set(i, (v.get(i) || 0) + 1);
      let n = 0;
      v.forEach((tf, i) => { const w = (tf === 1 ? 1 : 1 + Math.log(tf)) * idf[i]; v.set(i, w); n += w * w; });
      n = Math.sqrt(n);
      if (n > 0) v.forEach((w, i) => v.set(i, w / n));
      return v;
    }
    let X = docsN.map(vetorDe);
    // Para achar o texto parecido basta uma lista corrida de números: gasta bem menos memória que um mapa por texto
    const fimX = new Int32Array(N + 1); X.forEach((v, i) => { fimX[i + 1] = fimX[i] + v.size; });
    const ixX = new Int32Array(fimX[N]), vlX = new Float64Array(fimX[N]);
    { let q = 0; X.forEach(v => v.forEach((w, j) => { ixX[q] = j; vlX[q++] = w; })); }

    // Pedaços de palavra (3 a 5 letras): reconhecem "transferência", "transfere" e "transferir" como parentes e aguentam
    // erro de digitação e gíria. Entram só na regressão logística, com peso menor que as palavras inteiras.
    const pedacosDe = (w, out) => {
      if (w.length < 4 || w.includes(" ") || /token$|^valormonetario$/.test(w)) return out;
      const p = "_" + w + "_";
      for (let n = 3; n <= 5; n++) for (let i = 0; i + n <= p.length; i++) out.push(p.slice(i, i + n));
      return out;
    };
    const pedacos = toks => { const out = []; for (const w of toks) pedacosDe(w, out); return out; };
    const vocP = new Map(), dfP = [], vistoP = [];
    // Cada pedaço vira um número já na primeira leitura: comparar números é bem mais rápido que comparar letras
    // (e cada palavra é cortada uma vez só: as mesmas palavras voltam em muitos textos)
    const daPalavra = new Map(), docsP = docs.map((toks, d) => {
      const out = [];
      for (const w of toks) {
        let ids = daPalavra.get(w);
        if (!ids) {
          ids = pedacosDe(w, []).map(x => { let i = vocP.get(x); if (i === undefined) { i = dfP.length; vocP.set(x, i); dfP.push(0); vistoP.push(-1); } return i; });
          daPalavra.set(w, ids);
        }
        for (let q = 0; q < ids.length; q++) { const i = ids[q]; if (vistoP[i] !== d) { vistoP[i] = d; dfP[i]++; } out.push(i); }
      }
      return out;
    });
    const idfP = dfP.map(q => Math.log((1 + N) / (1 + q)) + 1), somaP = new Int32Array(dfP.length);
    const vocM = new Map(), dfM = [], docsM = corpus.map((x, k) => pecasDe(x[0], lidos[k]));
    docsM.forEach(t => t.forEach(x => { const i = vocM.get(x); if (i === undefined) { vocM.set(x, dfM.length); dfM.push(1); } else dfM[i]++; }));
    const iniM = V + dfP.length;
    // Vetor da regressão: palavras (como acima) + pedaços que aparecem em 2 textos ou mais + peças da história em 3 ou mais
    // Escreve a partir da posição p e devolve onde parou: no treino, todos os textos vão para a mesma lista de números
    function vetorLR(palavras, peds, pecas, ix, vl, p) {
      const usados = [];
      palavras.forEach((x, j) => { ix[p] = j; vl[p++] = x; });
      for (const i of peds) if (i !== undefined && dfP[i] >= 2 && somaP[i]++ === 0) usados.push(i);
      let n = 0;
      for (const i of usados) { const w = (somaP[i] === 1 ? 1 : 1 + Math.log(somaP[i])) * idfP[i]; n += w * w; }
      n = Math.sqrt(n) || 1;
      for (const i of usados) { const w = (somaP[i] === 1 ? 1 : 1 + Math.log(somaP[i])) * idfP[i]; somaP[i] = 0; ix[p] = V + i; vl[p++] = w / n * 0.7; }
      const ms = pecas.map(x => vocM.get(x)).filter(i => i !== undefined && dfM[i] >= 3), pm = PESO_PECAS / Math.sqrt(ms.length || 1);
      ms.forEach(i => { ix[p] = iniM + i; vl[p++] = pm; });
      return p;
    }

    // Todos os textos em duas listas corridas: o treino lê a memória em sequência e fica bem mais rápido
    const cabe = X.reduce((q, v, i) => q + v.size + docsP[i].length + docsM[i].length, 0), fim = new Int32Array(N + 1);
    const todosIx = new Int32Array(cabe), todosVl = new Float32Array(cabe);
    X.forEach((v, i) => { fim[i + 1] = vetorLR(v, docsP[i], docsM[i], todosIx, todosVl, fim[i]); }); X = null;

    // Regressão logística (SGD esparso + L2)
    const sig = z => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
    const { W, b } = treinar(todosIx, todosVl, fim, labels, N, iniM + dfM.length);

    // Naive Bayes multinomial
    const cnt = [new Float64Array(V), new Float64Array(V)];
    const tot = [0, 0];
    const prior = [0, 0];
    docsN.forEach((t, d) => { const y = labels[d]; prior[y]++; tot[y] += t.length; for (const i of t) cnt[y][i]++; });
    const logPrior = prior.map(p => Math.log(p / N));

    // Só a nota do texto (sem procurar o golpe mais parecido, que é a parte cara): usada nas janelas
    function notaDe(toks, vec, text) {
      let z = b; { const ix = [], vl = []; vetorLR(vec, pedacos(toks).map(x => vocP.get(x)), pecasDe(text), ix, vl, 0); for (let q = 0; q < ix.length; q++) z += vl[q] * W[ix[q]]; }
      const lr = sig(z);
      // NB (temperado para não ficar superconfiante)
      let l0 = logPrior[0], l1 = logPrior[1], known = 0;
      toks.forEach(tok => {
        const j = vocab.get(tok); if (j === undefined) return; known++;
        l0 += Math.log((cnt[0][j] + 1) / (tot[0] + V));
        l1 += Math.log((cnt[1][j] + 1) / (tot[1] + V));
      });
      const nb = known ? sig((l1 - l0) / Math.max(1, Math.sqrt(known))) : 0.5;
      return { lr, nb, known, ml: known ? (1 - PESO_NB) * lr + PESO_NB * nb : 0.5 };
    }
    return {
      vocabSize: V, size: N,
      nota(text) { const toks = tokens(text); return notaDe(toks, vectorize(toks), text).ml; },
      phishingCount: labels.filter(l => l === 1).length,
      analyze(text) {
        const toks = tokens(text);
        const vec = vectorize(toks);
        const { lr, nb, known, ml } = notaDe(toks, vec, text), contrib = [];
        vec.forEach((x, j) => { contrib.push([rev[j], x * W[j]]); });
        // kNN / similaridade com campanhas
        const pesos = new Float64Array(V); vec.forEach((w, j) => { pesos[j] = w; });
        const sims = Array.from({ length: N }, (_, i) => {
          let s = 0; for (let q = fimX[i], ate = fimX[i + 1]; q < ate; q++) s += vlX[q] * pesos[ixX[q]];
          return { i, s };
        }).sort((a, c) => c.s - a.s);
        const phish = sims.filter(o => labels[o.i] === 1).slice(0, 3).map(o => ({
          campaign: corpus[o.i][2], type: corpus[o.i][3], sample: corpus[o.i][0], similarity: o.s
        }));
        const legit = sims.find(o => labels[o.i] === 0);
        const terms = contrib.filter(c => c[1] > 0.02).sort((a, c) => c[1] - a[1]).slice(0, 8).map(c => c[0]);
        const coverage = toks.length ? known / toks.length : 0;
        return { lr, nb, ml, phish, legitSim: legit ? legit.s : 0, legitSample: legit ? corpus[legit.i][2] : null, terms, coverage };
      }
    };
  }
  let AI = buildAI(K.CORPUS);
  const AI_INFO = { docs: AI.size, vocab: AI.vocabSize, personal: 0 };
  // Retreina com exemplos pessoais (ficam só na memória desta aba)
  function retrain(extra) {
    const personal = (extra || []).filter(r => Array.isArray(r) && typeof r[0] === "string" && (r[1] === 0 || r[1] === 1));
    AI = buildAI(K.CORPUS.concat(personal, personal)); // peso dobrado para o que você marcou
    AI_INFO.docs = AI.size; AI_INFO.vocab = AI.vocabSize; AI_INFO.personal = personal.length;
    return AI_INFO;
  }

  /* --------------------------- Domínios ------------------------------ */
  // Public Suffix List (regras normais, curinga "*." e exceção "!")
  const PSL = { rules: new Set(), wild: new Set(), except: new Set() };
  (K.PSL_RULES || []).forEach(r => {
    if (r.startsWith("!")) PSL.except.add(r.slice(1));
    else if (r.startsWith("*.")) PSL.wild.add(r.slice(2));
    else PSL.rules.add(r);
  });
  const hasPSL = PSL.rules.size > 0;
  function publicSuffixLen(p) {
    // devolve quantos rótulos finais formam o sufixo público
    for (let i = 0; i < p.length; i++) {
      const cand = p.slice(i).join(".");
      if (PSL.except.has(cand)) return p.length - i - 1;
      if (PSL.rules.has(cand)) return p.length - i;
      if (i > 0 && PSL.wild.has(cand)) return p.length - i + 1;
    }
    return 1;
  }
  function registeredDomain(host) {
    if (!host) return "";
    host = host.toLowerCase().replace(/\.$/, "");
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":")) return host;
    const p = host.split(".").slice(-12); // nenhum sufixo público tem tantas partes; evita travar com "a.a.a.a…"
    if (p.length <= 2 && !hasPSL) return host;
    if (hasPSL) {
      const n = Math.min(publicSuffixLen(p), p.length);
      return n >= p.length ? host : p.slice(-(n + 1)).join(".");
    }
    const last2 = p.slice(-2).join(".");
    return K.TWO_LEVEL_SUFFIXES.has(last2) ? p.slice(-3).join(".") : last2;
  }

  // Reputação: ranking Tranco top 10k (domínio muito acessado = estabelecido)
  const TOP_RANK = new Map();
  (K.TOP_DOMAINS || []).forEach((d, i) => { const r = registeredDomain(d); if (!TOP_RANK.has(r)) TOP_RANK.set(r, i + 1); });
  const TOP_LABELS = [];
  TOP_RANK.forEach((rank, d) => { if (rank <= 2000 && !/\.(gov|edu|mil|ac|org)(\.[a-z]{2})?$/.test(d)) { const l = d.split(".")[0]; if (l.length >= 6) TOP_LABELS.push([l, d]); } });
  const topRank = reg => TOP_RANK.get(reg) || 0;

  // Hospedagem gratuita (qualquer pessoa publica uma página nesses endereços)
  const FREE_HOSTING = (K.FREE_HOSTING || []).concat(K.FREE_HOSTING_EXTRA || [], ["framer.website", "framer.ai", "up.railway.app", "azurestaticapps.net", "edgeone.app", "weeblysite.com", "plesk.page",
    "hostingersite.com", "infinityfreeapp.com", "amplifyapp.com", "base44.app", "manus.space"]);
  function freeHosting(host, path) {
    const hp = host + (path || "");
    return FREE_HOSTING.find(h => h.includes("/") ? hp.startsWith(h) : (host === h || host.endsWith("." + h))) || null;
  }

  // Caracteres confundíveis (Unicode UTS #39): converte para letras ASCII equivalentes
  const CONF = K.CONFUSABLES || {};
  function unconfuse(s) {
    let out = "", changed = false;
    for (const ch of s) { const m = CONF[ch]; if (m) { out += m; changed = true; } else out += ch; }
    return { text: out, changed };
  }
  const nonAscii = s => /[^\x00-\x7f]/.test(s);

  const LINHA_A = [], LINHA_B = []; // reaproveitadas: a conta roda dezenas de milhares de vezes por mensagem
  function levenshtein(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (Math.abs(m - n) > 2) return Math.abs(m - n); // só interessa diferença de até 2 letras
    if (!m) return n; if (!n) return m;
    let prev = LINHA_A, cur = LINHA_B; for (let j = 0; j <= n; j++) prev[j] = j;
    for (let i = 1; i <= m; i++) {
      const c = a.charCodeAt(i - 1); let menor = cur[0] = i;
      for (let j = 1; j <= n; j++) { let v = prev[j - 1] + (c === b.charCodeAt(j - 1) ? 0 : 1); if (prev[j] + 1 < v) v = prev[j] + 1; if (cur[j - 1] + 1 < v) v = cur[j - 1] + 1; cur[j] = v; if (v < menor) menor = v; }
      if (menor > 2) return 3; // já passou de 2: a conta exata não muda nada
      const t = prev; prev = cur; cur = t;
    }
    return prev[n];
  }

  // Decodificador Punycode (RFC 3492) para ler domínios xn-- como o usuário os vê
  function punyDecode(label) {
    if (!label.startsWith("xn--")) return label;
    try {
      const input = label.slice(4);
      const base = 36, tMin = 1, tMax = 26, skew = 38, damp = 700;
      let n = 128, i = 0, bias = 72;
      const d = input.lastIndexOf("-");
      const out = d > 0 ? Array.from(input.slice(0, d)) : [];
      let pos = d > 0 ? d + 1 : 0;
      const adapt = (delta, num, first) => {
        delta = first ? Math.floor(delta / damp) : delta >> 1;
        delta += Math.floor(delta / num);
        let k = 0;
        while (delta > ((base - tMin) * tMax) >> 1) { delta = Math.floor(delta / (base - tMin)); k += base; }
        return k + Math.floor(((base - tMin + 1) * delta) / (delta + skew));
      };
      while (pos < input.length) {
        const oldi = i;
        for (let w = 1, k = base; ; k += base) {
          const c = input.charCodeAt(pos++);
          const digit = c - 48 < 10 ? c - 22 : c - 65 < 26 ? c - 65 : c - 97 < 26 ? c - 97 : base;
          if (digit >= base) return label;
          i += digit * w;
          const t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias;
          if (digit < t) break;
          w *= base - t;
        }
        bias = adapt(i - oldi, out.length + 1, oldi === 0);
        n += Math.floor(i / (out.length + 1));
        i %= out.length + 1;
        out.splice(i++, 0, String.fromCodePoint(n));
      }
      return out.join("");
    } catch { return label; }
  }
  const unicodeHost = h => h.split(".").map(punyDecode).join(".");
  // "Esqueleto" ASCII de um domínio: troca confundíveis (а cirílico → a) e tira acentos (ú → u)
  const skeleton = h => unconfuse(unicodeHost(h)).text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  // "nubnak", "ciaxa": duas letras vizinhas trocadas de lugar
  function trocaVizinha(a, b) {
    if (a.length !== b.length || a === b) return false;
    let i = 0; while (a[i] === b[i]) i++;
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
  }
  const TROCA_FORA = new Set(["inter", "light", "claro", "teams", "office", "apple", "azul", "vivo", "natura", "avon"]);
  const trocou = (x, bl) => bl.length >= 5 && !TROCA_FORA.has(bl) && trocaVizinha(x, bl);
  const deHomoglyph = s => s.replace(/rn/g, "m").replace(/vv/g, "w").replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e").replace(/5/g, "s").replace(/4/g, "a").replace(/7/g, "t").replace(/8/g, "b").replace(/\$/g, "s").replace(/-/g, "");

  const OFFICIAL = new Set();
  K.BRANDS.forEach(b => b.domains.forEach(d => OFFICIAL.add(d)));
  ["googleapis.com", "googleusercontent.com", "gstatic.com", "youtube.com", "amazonses.com", "mlstatic.com", "office.net", "azure.com", "windows.net", "msn.com", "hotmail.com", "yahoo.com", "yahoo.com.br", "icloud.com"].forEach(d => OFFICIAL.add(d));
  // Plataformas que enviam e hospedam páginas EM NOME de empresas (recrutamento, aulas, reuniões):
  // vivo.gupy.io ou no-reply@gupy.com.br falando da Vivo não é imitação de marca.
  const PLATAFORMAS = new Set(["credly.com", "coderbyte.com", "hackerrank.com", "codility.com", "gupy.io", "gupy.com.br", "kenoby.com", "solides.jobs", "solides.com.br", "vagas.com.br", "catho.com.br", "infojobs.com.br", "recrutei.com.br", "pandape.com.br", "99jobs.com", "ciadetalentos.com.br", "myworkdayjobs.com", "workday.com", "greenhouse.io", "lever.co", "smartrecruiters.com", "successfactors.com", "webex.com", "netacad.com", "cisco.com", "sympla.com.br", "eventbrite.com", "hotmart.com", "alura.com.br", "udemy.com", "coursera.org"]);
  PLATAFORMAS.forEach(d => OFFICIAL.add(d));
  // Domínios oficiais de envio que não são marcas monitoradas: Sistema S (Senac, Senai, Sesc, Sesi) e Samsung (samsung-mail.com é o remetente real da conta Samsung)
  ["senac.br", "sp.senac.br", "senai.br", "sc.senai.br", "sp.senai.br", "sesc.com.br", "sescsp.org.br", "sesi.org.br", "samsung.com", "samsung-mail.com", "xpi.com.br", "xpinc.com", "visa.com", "visa.com.br"].forEach(d => OFFICIAL.add(d));
  // Sites oficiais das marcas de NOMES_EM_LINK que não são monitoradas em K.BRANDS
  ["itauunibanco.com.br", "itau-unibanco.com.br", "americanas.com.br", "americanas.com", "casasbahia.com.br", "pontofrio.com.br", "havan.com.br", "lojasrenner.com.br", "renner.com.br", "realizesolucoesfinanceiras.com.br", "riachuelo.com.br", "cea.com.br", "pernambucanas.com.br", "marisa.com.br", "carrefour.com.br", "assai.com.br", "leroymerlin.com.br", "centauro.com.br", "netshoes.com.br", "boticario.com.br", "natura.com.br", "natura.net", "cacaushow.com.br", "kabum.com.br", "aliexpress.com", "temu.com", "olx.com.br", "enjoei.com.br", "willbank.com.br", "digio.com.br", "originalbank.com.br", "original.com.br", "banrisul.com.br", "bmg.com.br", "bancobmg.com.br", "daycoval.com.br", "stone.com.br", "ton.com.br", "recargapay.com", "recargapay.com.br", "99app.com", "99pay.com.br", "cnnbrasil.com.br", "disneyplus.com", "hbomax.com", "max.com", "primevideo.com", "globoplay.globo.com", "globoplay.com", "paramountplus.com", "crunchyroll.com", "chatgpt.com", "openai.com", "roblox.com", "epicgames.com", "playstation.com", "unimed.coop.br", "hapvida.com.br", "latamairlines.com", "voegol.com.br", "decolar.com", "123milhas.com", "hurb.com", "quintoandar.com.br", "oi.com.br", "tim.com.br", "caixatem.caixa.gov.br", "ticket.com.br", "sodexo.com.br", "pluxee.com.br", "alelo.com.br", "vr.com.br", "rappi.com.br"].forEach(d => OFFICIAL.add(d));
  // Endereços curtos e de rastreio que só a própria empresa cria (certificado do site conferido em 28/12/2026): Google (c.gle, g.co), Microsoft (aka.ms), LinkedIn
  ["c.gle", "g.co", "aka.ms", "linkedinmobileapp.com"].forEach(d => OFFICIAL.add(d));
  // Serviços brasileiros conferidos (js/knowledge.js)
  (K.SERVICOS_BR || []).forEach(x => x.dominios.forEach(d => OFFICIAL.add(d)));
  const CONFERIDOS = new Map(K.DOMINIOS_CONFERIDOS || []);
  CONFERIDOS.forEach(ds => ds.forEach(d => OFFICIAL.add(d)));
  // Nem oficial nem de fora: assinatura eletrônica, cobrança e nota fiscal em nome de clientes
  const NEUTRAS = new Set(K.PLATAFORMAS_NEUTRAS || []);
  // Túneis de desenvolvedor que expõem o computador do golpista na internet (vídeos: Zphisher/PyPhisher)
  const TUNEIS = ["trycloudflare.com", "ngrok.io", "ngrok.app", "ngrok-free.app", "ngrok-free.dev", "loclx.io", "loca.lt", "localtunnel.me", "lhr.life", "localhost.run", "serveo.net", "serveousercontent.com", "pinggy.link", "pinggy.online", "pinggy.io", "devtunnels.ms", "tunnelmole.net", "bore.pub", "telebit.io", "localto.net", "playit.gg"];
  // Serviços de "deep link" que as empresas usam para abrir o próprio app (Singular, Branch, AppsFlyer, Adjust, Firebase)
  const LINKS_DE_APP = ["sng.link", "app.link", "bnc.lt", "onelink.me", "adj.st", "go.link", "page.link"];
  // Rodapé com redes sociais e lojas de apps aparece em quase todo e-mail de empresa: não é "link para outro site"
  const REDES_E_LOJAS = ["facebook.com", "instagram.com", "twitter.com", "x.com", "youtube.com", "linkedin.com", "tiktok.com", "itunes.apple.com", "apps.apple.com", "play.google.com"];
  const EMBED_EXCLUDE = new Set(["inter", "uber", "meta", "live", "office", "apple", "google"]);

  function isOfficialFor(host, brand) {
    const ehDele = d => host === d || host.endsWith("." + d);
    return !!host && (brand.domains.some(ehDele) || (CONFERIDOS.get(brand.name) || []).some(ehDele));
  }
  // Terminações que o Registro.br só entrega a quem prova o que é: governo, Justiça, Legislativo, Ministério Público, Defensoria, Forças Armadas e bancos
  const SO_ORGAO = /\.(?:gov|jus|leg|mp|def|mil|b)\.br$/;
  OFFICIAL.add("banco.bradesco"); // ".bradesco" é terminação só do banco
  /* O .br e outras terminações aceitam acento: "pãoquente.com.br" é um nome comum. Disfarce é letra de outro alfabeto (а cirílico, ı sem pingo)
     ou acento que, tirado, dá no endereço de uma marca. */
  const temAcento = h => !!h && (h.includes("xn--") || nonAscii(h));
  const acentoComum = h => /^[a-z0-9.\-áàâãéêíóôõúüçñ]*$/i.test(unicodeHost(h));
  const imitaMarca = h => { const s = skeleton(h); return K.BRANDS.some(b => b.domains.some(d => d !== "gov.br" && (s === d || s.endsWith("." + d)))); }; // prefeitura com acento embaixo de gov.br é prefeitura
  // "nâubnk.com": as mesmas letras de uma marca, embaralhadas, e com acento
  const ordena = s => [...s].sort().join(""), MARCAS_EMBARALHADAS = new Set(K.BRANDS.flatMap(b => b.domains.map(d => d.split(".")[0])).filter(x => x.length >= 4).map(ordena));
  const marcaEmbaralhada = h => MARCAS_EMBARALHADAS.has(ordena(registeredDomain(skeleton(h)).split(".")[0]));
  function isKnownOfficial(host) {
    if (temAcento(host) && (!acentoComum(host) || imitaMarca(host))) return false; // "сaixa.gov.br" com "с" cirílico não é a Caixa
    const reg = registeredDomain(host);
    return OFFICIAL.has(reg) || OFFICIAL.has(host) || reg === "gov.br" || SO_ORGAO.test(reg);
  }

  // Memória curta: e-mail com 200 links do mesmo site não refaz a conta 200 vezes. Limpa a cada analyze() e passa de 2000 itens.
  const MEMO_MAX = 2000, memoLook = new Map(), memoUrl = new Map();
  const limparMemo = () => { memoLook.clear(); memoUrl.clear(); saldoDestinos = MAX_DESTINOS; };
  // Destinos escondidos conferidos por mensagem (ou por link, no detector): o resto é avisado como "não lido"
  const MAX_DESTINOS = 300; let saldoDestinos = MAX_DESTINOS;
  // Detecta domínios que imitam marcas (typosquatting, homóglifos, marca embutida ou no subdomínio)
  function lookalike(host) {
    if (!host || host.length > 253) return null; // 253: maior nome que a internet aceita
    if (memoLook.has(host)) return memoLook.get(host);
    const v = lookalike0(host);
    if (memoLook.size >= MEMO_MAX) memoLook.clear();
    memoLook.set(host, v);
    return v;
  }
  function lookalike0(host) {
    const uni = unicodeHost(host);
    const sk = skeleton(host);
    // Domínio com letras de outros alfabetos/acentos que, "limpo", vira um domínio oficial
    if (sk !== host && nonAscii(uni)) {
      const skReg = registeredDomain(sk);
      const soAcento = acentoComum(host), hitBrand = K.BRANDS.find(b => b.domains.some(d => !(soAcento && d === "gov.br") && (skReg === d || sk.endsWith("." + d) || registeredDomain(sk).split(".")[0] === d.split(".")[0])));
      if (hitBrand) return { brand: hitBrand, official: hitBrand.domains[0], reason: `“${uni}” usa letras disfarçadas (acentos/outros alfabetos) para imitar “${hitBrand.domains[0]}”` };
      if ((topRank(skReg) || isKnownOfficial(sk)) && !topRank(registeredDomain(host)) && !(soAcento && SO_ORGAO.test(skReg))) return { brand: { name: skReg, site: skReg, domains: [skReg] }, official: skReg, reason: `“${uni}” usa letras disfarçadas para imitar “${skReg}”` };
      host = sk;
    }
    if (isKnownOfficial(host)) return null;
    const reg = registeredDomain(host);
    const label = reg.split(".")[0];
    if (topRank(reg) && topRank(reg) <= 10000) {
      // domínio muito acessado e não é de marca monitorada: só checa o subdomínio
      const sub0 = host.slice(0, Math.max(0, host.length - reg.length));
      for (const brand of K.BRANDS) for (const d of brand.domains) {
        const bl = d.split(".")[0];
        if (bl.length >= 5 && !EMBED_EXCLUDE.has(bl) && nomeAmbiguoOk(bl, host, sub0.replace(/.$/, "")) && new RegExp(`(^|[.-])${bl}([.-]|$)`).test(sub0) && !FREE_HOSTING.some(h => reg === h)) {
          return { brand, official: d, reason: `põe “${bl}” no subdomínio, mas o domínio real é ${reg}` };
        }
      }
      if (!freeHosting(host)) return null;
    }
    const sub = host.slice(0, Math.max(0, host.length - reg.length));
    for (const brand of K.BRANDS) {
      for (const d of brand.domains) {
        const bl = d.split(".")[0];
        if (bl.length < 4) continue;
        if (label !== bl) {
          const hg = deHomoglyph(label);
          if (hg === bl || (/[1l]/.test(label) && hg.replace(/l/g, "i") === bl.replace(/l/g, "i")) || (bl.length >= 5 && levenshtein(label, bl) === 1) || (bl.length >= 8 && levenshtein(label, bl) === 2) || trocou(label, bl) || (hg !== label && levenshtein(hg, bl) <= 1 && bl.length >= 5)) {
            return { brand, official: d, reason: `“${reg}” imita “${d}” (letras trocadas/parecidas)` };
          }
          const parts = label.split("-").filter(x => x.length >= 4 && x !== label);
          // x com 5+ letras: "mail" em samsung-mail.com não é imitação de "gmail"
          const pHit = parts.find(x => x !== bl && (deHomoglyph(x) === bl || trocou(x, bl) || (/[1l]/.test(x) && x.length === bl.length && deHomoglyph(x).replace(/l/g, "i") === bl.replace(/l/g, "i")) || (bl.length >= 5 && x.length >= 5 && levenshtein(x, bl) === 1)));
          if (pHit) return { brand, official: d, reason: `“${pHit}” em ${reg} imita “${bl}”` };
          if (!EMBED_EXCLUDE.has(bl) && nomeAmbiguoOk(bl, host, label) && label.split("-").length > 1 && label.split("-").includes(bl)) return { brand, official: d, reason: `usa o nome “${bl}” num domínio que não é da marca (${reg})` };
          if (bl.length >= 5 && !EMBED_EXCLUDE.has(bl) && nomeAmbiguoOk(bl, host, label) && label.includes(bl)) {
            return { brand, official: d, reason: `usa o nome “${bl}” dentro de outro domínio (${reg})` };
          }
        }
        if (bl.length >= 4 && nomeAmbiguoOk(bl, host, label) && new RegExp(`(^|[.-])${bl}([.-]|$)`).test(sub)) {
          return { brand, official: d, reason: `põe “${bl}” no subdomínio, mas o domínio real é ${reg}` };
        }
      }
    }
    // Typosquatting de sites muito acessados (ranking Tranco), ex.: “arnazon”, “gooogle”
    if (!topRank(reg) && label.length >= 6) {
      const hg = deHomoglyph(label);
      for (const [tl, td] of TOP_LABELS) {
        if (Math.abs(tl.length - label.length) > 1 || tl === label) continue;
        // só erros típicos de golpe: letra parecida (rn→m, 0→o, 1→l) ou letra a mais/a menos (gooogle, amazn)
        if (hg === tl || (label.length >= 7 && label.length !== tl.length && levenshtein(label, tl) === 1)) {
          return { brand: { name: td, site: td, domains: [td] }, official: td, reason: `“${reg}” é quase igual a “${td}”, um dos sites mais acessados do mundo` };
        }
      }
    }
    return null;
  }

  // Mostra, letra por letra, onde o domínio falso difere do oficial
  // (ex.: "0" no lugar de "o", "rn" no lugar de "m", letra cirílica, palavra extra)
  const HG1 = { "0": "o", "1": "l", "3": "e", "5": "s", "4": "a", "7": "t", "8": "b", "$": "s", "i": "l", "l": "i" };
  const HG2 = { rn: "m", vv: "w", cl: "d" };
  const show = c => /\s/.test(c) ? "·" : c;
  function domainMarks(host, lk) {
    if (!host || !lk) return null;
    const uniHost = unicodeHost(host);
    const ulabels = uniHost.split("."), alabels = host.split(".");
    const regN = registeredDomain(host).split(".").length;
    const ref = String(lk.official || "").split(".")[0].toLowerCase();
    const li = Math.max(0, ulabels.length - regN);
    const sub = ulabels.slice(0, li).join("."), lab = ulabels[li] || "", suf = ulabels.slice(li + 1).join(".");
    const parts = [];
    const push = (t, k, hint) => { const l = parts[parts.length - 1]; if (l && l.k === k && !hint && !l.hint) l.t += t; else parts.push({ t, k, hint }); };
    if (sub) {
      const subBrand = ref && new RegExp(`(^|[.-])${ref}([.-]|$)`).test(sub.toLowerCase());
      parts.push({ t: sub + ".", k: subBrand ? "bait" : "plain", hint: subBrand ? `“${ref}” aqui é só um rótulo: quem manda é o domínio depois dele` : "" });
      if (subBrand) {
        parts.push({ t: lab + (suf ? "." + suf : ""), k: "real", hint: `o dono real do link é ${lab}${suf ? "." + suf : ""}` });
        return { parts, notes: parts.filter(p => p.hint).map(p => p.hint), official: lk.official, swaps: 0 };
      }
    }
    const a = Array.from(lab.toLowerCase()), b = Array.from(ref);
    const n = a.length, m = b.length;
    let swaps = 0;
    if (ref && n && n <= 60) {
      // alinhamento com custo baixo para trocas "parecidas"
      const INF = 1e9, D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(INF)), P = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(null));
      D[0][0] = 0;
      for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
        const d = D[i][j]; if (d >= INF) continue;
        const rel = (ii, jj, c, op) => { if (c + d < D[ii][jj]) { D[ii][jj] = c + d; P[ii][jj] = [i, j, op]; } };
        if (i < n && j < m) {
          const x = a[i], y = b[j];
          if (x === y) rel(i + 1, j + 1, 0, "ok");
          else if (HG1[x] === y || (x === "1" && y === "i") || (x.charCodeAt(0) > 127 && skeleton(x) === y)) rel(i + 1, j + 1, 0.2, "swap");
          else rel(i + 1, j + 1, 1, "sub");
        }
        if (i + 1 < n && j < m && HG2[a[i] + a[i + 1]] === b[j]) rel(i + 2, j + 1, 0.2, "swap2");
        if (i < n) rel(i + 1, j, j === 0 || j === m ? 0.4 : a[i] === "-" ? 0.6 : 0.9, "extra");
        if (j < m) rel(i, j + 1, 1, "miss");
      }
      const ops = [];
      for (let i = n, j = m; i || j;) { const p = P[i][j]; if (!p) break; ops.push([p[0], p[1], p[2], i, j]); i = p[0]; j = p[1]; }
      ops.reverse();
      const total = D[n][m];
      // só vale a pena marcar se o domínio realmente se parece com o oficial
      if (total < INF && ops.filter(o => o[2] === "ok").length >= Math.ceil(m * 0.6)) {
        for (const [i, j, op, i2] of ops) {
          const t = Array.from(lab).slice(i, i2).join("");
          if (op === "ok") push(t, "ok");
          else if (op === "swap" || op === "swap2") { swaps++; push(t, "swap", nonAscii(t) ? `“${t}” é uma letra de outro alfabeto que imita “${b[j]}”` : `“${t}” no lugar de “${b[j]}”`); }
          else if (op === "sub") { swaps++; push(t, "swap", `“${show(t)}” no lugar de “${b[j]}”`); }
          else if (op === "extra") push(t, "extra");
          else if (op === "miss") parts.push({ t: "", k: "miss", hint: `falta o “${b[j]}”` });
        }
        parts.forEach(p => { if (p.k === "extra" && !p.hint) p.hint = p.t.length > 2 ? `“${p.t.replace(/^-|-$/g, "")}” foi colado ao nome da marca` : `“${p.t}” a mais`; });
      } else parts.push({ t: lab, k: "plain" });
    } else parts.push({ t: lab, k: "plain" });
    if (suf) parts.push({ t: "." + suf, k: "plain" });
    const notes = parts.filter(p => p.hint).map(p => p.hint);
    if (nonAscii(uniHost) && uniHost !== host) notes.push(`por baixo, o endereço real é ${alabels.join(".")}`);
    return { parts, notes: [...new Set(notes)], official: lk.official, swaps };
  }

  /* ----------------------------- URLs -------------------------------- */
  const BARE_TLDS = "com|net|org|br|info|io|co|me|app|xyz|top|click|online|site|shop|live|vip|icu|ru|cn|tk|ml|ga|cf|gq|ly|gl|cc|ws|biz|us|link|store|tech|buzz|club|lat|sbs|cfd|bond|rest|support|help|today|page|dev|cloud|digital|fun|lol|website|agency|finance|pics|quest|autos|cyou|monster|makeup|skin|bid";
  function normalizeForUrls(text) {
    return text
      .replace(/h[xX]{2}p(s?)/g, "http$1")
      .replace(/\[\.\]|\(\.\)|\{\.\}|\[dot\]/gi, ".")
      .replace(/\s?[\[({]\s?(?:ponto|dot)\s?[\])}]\s?/gi, ".")
      .replace(/[。．｡]/g, ".")
      .replace(/(https?):[\\/]{2,}/gi, "$1://")
      .replace(/(^|[\s(])\/\/(?=[a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi, "$1https://")
      .replace(/\[:\]/g, ":")
      .replace(/\b(https?):\/(?=[a-z0-9])/gi, "$1://") // o navegador conserta "https:/site"
      .replace(/(https?):\s*\/\s*\//gi, "$1://")
      .replace(/\b(https?):(?=[a-z0-9-]{1,63}\.[a-z0-9-]{2,63}\b)/gi, "$1://"); // e também "https:site.com"
  }

  /* ---- Pix copia e cola (texto do QR Code): lê quem recebe, valor e chave. Formato público do Banco Central (EMV):
     campos "número, tamanho, conteúdo", com um código de conferência no fim. ---- */
  function crc16(txt) {
    let c = 0xFFFF; const bytes = unescape(encodeURIComponent(txt));
    for (let i = 0; i < bytes.length; i++) { c ^= bytes.charCodeAt(i) << 8; for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; }
    return c.toString(16).toUpperCase().padStart(4, "0");
  }
  function camposEmv(t, parar) {
    const campos = {}; let p = 0;
    while (p + 4 <= t.length) {
      const id = t.slice(p, p + 2), n = t.slice(p + 2, p + 4);
      if (!/^\d\d$/.test(id) || !/^\d\d$/.test(n) || p + 4 + +n > t.length) return parar ? null : campos;
      campos[id] = t.slice(p + 4, p + 4 + +n); p += 4 + +n;
      if (parar && id === "63") { campos.fim = p; return campos; }
    }
    return parar ? null : campos;
  }
  function tipoChavePix(c) {
    if (!c) return "";
    if (/@/.test(c)) return "e-mail";
    if (/^\+\d{11,14}$/.test(c)) return "celular";
    if (/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(c)) return "chave aleatória";
    const d = c.replace(/\D/g, "");
    return d.length === 11 ? "CPF" : d.length === 14 ? "CNPJ" : "";
  }
  function acharPix(texto) {
    const t = String(texto || ""), out = []; let i = -1;
    while (out.length < 5 && (i = t.indexOf("000201", i + 1)) >= 0) {
      const bruto = t.slice(i, i + 900); if (!/br\.gov\.bcb\.pix/i.test(bruto.replace(/\s/g, ""))) continue; // começo repetido sem ser Pix: pula antes da conta cara
      for (const quebra of ["", " "]) {
        const s = bruto.replace(/\r?\n/g, quebra), c = camposEmv(s, true);
        if (!c || !/^[0-9a-f]{4}$/i.test(c["63"] || "")) continue;
        let conta = null;
        for (let k = 26; k <= 51 && !conta; k++) { const sub = c[k] && camposEmv(c[k]); if (sub && /^br\.gov\.bcb\.pix$/i.test(sub["00"] || "")) conta = sub; }
        if (!conta) continue;
        // quanto isso ocupa no texto original, contando as quebras de linha
        let usados = 0, q = 0;
        while (q < bruto.length && usados < c.fim) { if (bruto[q] === "\n" || bruto[q] === "\r") { if (quebra === " " && bruto[q] === "\n") usados++; } else usados++; q++; }
        const v = parseFloat(c["54"]);
        out.push({ ini: i, fim: i + q, codigo: s.slice(0, c.fim), nome: (c["59"] || "").trim(), cidade: (c["60"] || "").trim(), valor: isFinite(v) ? v : 0,
          chave: conta["01"] || "", tipo: tipoChavePix(conta["01"]), descricao: conta["02"] || "", endereco: conta["25"] || "", ok: crc16(s.slice(0, c.fim - 4)) === c["63"].toUpperCase() });
        i += q - 1; break;
      }
    }
    return out;
  }

  function extractUrls(text) {
    const t = normalizeForUrls(text);
    const found = [];
    const full = /https?:\/\/\[[0-9a-f:.]+\][^\s<>"'`{}|\\^\]]*|(?:https?:\/\/|www\.)[^\s<>"'`{}|\\^\]]+/gi;
    let m;
    while ((m = full.exec(t))) {
      // "google.zip/url?q=https://banco…" sem https no começo: quem abre é o primeiro site, não o que vem depois do "="
      const cola = /[=\/]/.test(t[m.index - 1] || "") && /(?:^|[\s"'(<])((?:[a-z0-9-]{1,63}\.){1,8}[a-z]{2,24}\/[^\s<>"']*)$/i.exec(t.slice(Math.max(0, m.index - 300), m.index));
      if (cola) found.push(cola[1] + m[0]);
      found.push(m[0]);
    }
    // Site já achado com http: o mesmo nome solto no texto não vira outro link. O índice por nome evita comparar todos com todos
    const porSite = new Map(), indexar = u => (u.match(/(?<![a-z0-9-])[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})+/gi) || []).slice(0, 20).forEach(h => {
      const p = h.toLowerCase().split(".").slice(-10);
      for (let i = 0; i < p.length - 1; i++) { const k = p.slice(i).join("."), l = porSite.get(k); if (!l) porSite.set(k, [u]); else if (l.length < 40) l.push(u); }
    });
    found.forEach(indexar);
    const bare = new RegExp(`(^|[\\s(\\[:;,\\u2190-\\u2bff\\ufe0f\\udc00-\\udfff])((?:[a-z0-9-]{1,63}\\.)+(?:${BARE_TLDS})(?:\\.[a-z]{2})?(?:\\/[^\\s<>"']*)?)`, "gi");
    while ((m = bare.exec(t))) {
      const cand = m[2];
      const mesmos = porSite.get(cand.split("/")[0].toLowerCase());
      if (mesmos && (!cand.includes("/") || mesmos.some(u => u.includes(cand)))) continue;
      const before = t.slice(Math.max(0, m.index - 1), m.index + m[1].length);
      if (before.includes("@") || /^@[a-z0-9]/i.test(t.slice(m.index + m[0].length, m.index + m[0].length + 2))) continue; // "contato.br@loja.com" é e-mail
      if (!/[a-z]/i.test(cand.split(".")[0])) continue;
      found.push(cand); indexar(cand);
    }
    // IP sem http: 192.0.2.7/arquivo, ou o mesmo número escrito de uma vez só (3221225991/arquivo.exe)
    const ips = /(?<![\w./@-])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?::\d{2,5})?\/[^\s<>"']{2,}|\d{8,10}\/[^\s<>"'/]{1,100}\.(?:exe|apk|zip|rar|html?|php|js|scr|msi|bat|vbs|iso))(?![\w])/gi;
    // Número de processo, versão, nota ou data também tem essa cara: só vira link se logo antes mandam abrir, e IP de rede interna nunca vira
    const MANDA_ABRIR = /(?:\b(?:abr[aei]\w*|acess[ea]\w*|baix[ea]\w*|entr[ea]\w*|cli(?:que|ca)\w*|vej[ao]|visit[ea]\w*|instal[ea]\w*|links?|site|endere[cç]o|download|digit[ea]\w*|naveg\w+|open|click|visit)\b|https?:?\/{0,2})[^.!?\n]{0,40}$/i;
    const IP_INTERNO = /^(?:0|10|127|192\.168|169\.254|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\./, DATA = /^(?:19|20)\d\d(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])$/;
    while ((m = ips.exec(t))) {
      const num = m[0].split("/")[0]; if (/^\d+$/.test(num) && (!(+num > 16777216 && +num < 4294967296) || DATA.test(num))) continue;
      if (/^[\d.]+\/\d{1,2}$/.test(m[0]) || IP_INTERNO.test(num) || !MANDA_ABRIR.test(t.slice(Math.max(0, m.index - 60), m.index))) continue;
      found.push(m[0]);
    }
    return [...new Set(found.map(u => { let k = u.length; while (k && ".,;:!?)]".includes(u[k - 1])) k--; return u.slice(0, k); }))].filter(u => u.length > 4);
  }

  const hostDe = u => { try { return new URL(/^https?:/i.test(u) ? u : "http://" + u).hostname; } catch { return ""; } };
  function defang(url) {
    return url.replace(/^http/i, "hxxp").replace(/\./g, "[.]");
  }

  // Site inteiro na lista: só se o domínio não for oficial nem popular (num docs.google.com só o link exato conta)
  function naListaDeGolpes(raw, host) {
    const A = K.AMEACAS;
    if (!A || !A.urls || !A.urls.size) return false;
    const n = String(raw).trim().replace(/^http:/i, "https:").replace(/(?<![#/])[#/]+$/, "").toLowerCase();
    if (A.urls.has(n)) return true;
    return A.hosts.has(host) && !isKnownOfficial(host) && !topRank(registeredDomain(host));
  }
  // Recebe a lista (array de URLs) e monta os conjuntos usados acima
  // Treino pessoal: remetentes que VOCÊ marcou como confiáveis ou como golpe (e sites que marcou como golpe).
  // Chave: o domínio registrado (banco.com.br) ou, em e-mail gratuito, o endereço inteiro (fulano@gmail.com).
  const PERFIL = { confiaveis: new Set(), bloqueados: new Set() };
  function chavePerfil(alvo) {
    alvo = String(alvo || "").trim().toLowerCase().replace(/^https?:\/\//, "").split(/[/?#]/)[0];
    if (!alvo) return "";
    if (alvo.includes("@")) { const dom = alvo.split("@").pop(); return (K.FREE_PROVIDERS || {})[registeredDomain(dom)] ? alvo : registeredDomain(dom); }
    return freeHosting(alvo, "") ? alvo : registeredDomain(alvo);
  }
  function setPerfil(p) {
    PERFIL.confiaveis = new Set(((p && p.confiaveis) || []).map(x => chavePerfil(x.chave || x)).filter(Boolean));
    PERFIL.bloqueados = new Set(((p && p.bloqueados) || []).map(x => chavePerfil(x.chave || x)).filter(Boolean));
  }
  // Nunca bloquear um site oficial ou muito acessado inteiro (um golpe que falsificou o remetente do banco não pode bloquear o banco)
  const podeBloquear = chave => { if (!chave) return false; if (chave.includes("@")) return true; return !isKnownOfficial(chave) && !topRank(chave) && !(K.FREE_PROVIDERS || {})[chave]; };

  function carregarAmeacas(lista) {
    const urls = new Set(), hosts = new Set();
    (lista && lista.urls || []).forEach(u => {
      try { const x = new URL(u); urls.add(u.trim().replace(/^http:/i, "https:").replace(/(?<![#/])[#/]+$/, "").toLowerCase()); hosts.add(x.hostname.toLowerCase()); } catch { /* linha inválida */ }
    });
    limparMemo();
    K.AMEACAS = { urls, hosts, fonte: (lista && lista.fonte) || "lista pública", em: lista && lista.em };
  }

  // ---- Links reescritos por filtros de segurança de e-mail e redirecionadores ----
  // unwrapUrl(raw) -> { url, via, opaco?, cadeia? }. Desembrulha até 3 camadas. Função pura: nunca lança erro.
  // Só vale o nome exato do site (ou subdomínio dele): safelinks.protection.outlook.com.golpe.example NÃO conta.
  const hostEh = (h, d) => h === d || h.endsWith("." + d);
  const soHttp = s => { if (typeof s !== "string") return ""; const t = s.replace(/[\u0000-\u001f\u007f]/g, "").trim(); return /^https?:\/\/[^\s/]+/i.test(t) ? t : ""; };
  // Base64 (comum ou da URL) -> texto UTF-8, sem depender de atob/Buffer
  const deB64 = s => {
    try {
      const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", t = String(s).replace(/-/g, "+").replace(/_/g, "/").replace(/(?<!=)=+$/, "");
      if (!t || /[^A-Za-z0-9+/]/.test(t)) return "";
      const bytes = []; let acc = 0, bits = 0;
      for (const c of t) { acc = (acc << 6) | A.indexOf(c); bits += 6; if (bits >= 8) { bits -= 8; bytes.push((acc >> bits) & 255); acc &= (1 << bits) - 1; } }
      try { return decodeURIComponent(bytes.map(b => "%" + b.toString(16).padStart(2, "0")).join("")); } catch { return String.fromCharCode(...bytes); }
    } catch { return ""; }
  };
  const dePct = s => { try { return decodeURIComponent(s); } catch { return String(s); } };
  const primeiroHttp = (u, nomes) => { for (const n of nomes) { const v = soHttp(u.searchParams.get(n)); if (v) return v; } return ""; };
  // Países em que a busca do Google existe (a mesma lista de extensao/content.js). "google.zip" ou "google.top" qualquer um registra
  const GOOGLE = new Set(("com ad ae com.af com.ag al am co.ao com.ar as at com.au az ba com.bd be bf bg com.bh bi bj com.bn com.bo com.br bs bt co.bw by com.bz ca cat cd cg ch ci co.ck cl cm cn com.co co.cr com.cu cv com.cy cz de dj dk dm com.do dz com.ec ee com.eg es com.et fi com.fj fm fr ge gg com.gh com.gi gl gm gr com.gt gy com.hk hn hr ht hu co.id ie co.il im co.in iq is it je com.jm jo co.jp co.ke com.kh ki kg co.kr com.kw kz la com.lb li lk co.ls lt lu lv com.ly co.ma md me mg mk com.mm mn com.mt mu mv mw com.mx com.my co.mz com.na com.ng com.ni ne nl no com.np nr nu co.nz com.om com.pa com.pe com.pg com.ph com.pk pl pn com.pr ps pt com.py com.qa ro rs ru rw com.sa com.sb sc se com.sg sh si sk com.sl sm sn so sr st com.sv td tg co.th com.tj tl tm tn to com.tr tt com.tw co.tz com.ua co.ug co.uk com.uy co.uz com.vc co.ve co.vi com.vn vu ws co.za co.zm co.zw").split(" "));
  /* Contadores de cliques das ferramentas de envio (SES, SendGrid, Mailchimp, HubSpot, RD Station, Salesforce, Klaviyo, Brevo, ActiveCampaign, Customer.io,
     Mailjet, Campaign Monitor). Loja e golpista usam os mesmos: o endereço não acusa nem inocenta ninguém. */
  const RASTREIO = ["awstrack.me", "ct.sendgrid.net", "list-manage.com", "mandrillapp.com", "hubspotlinks.com", "hubspotlinksstarter.com", "hubspotlinksfree.com", "hubspotemail.net", "rdsv1.net", "rdsv2.net", "exct.net", "exacttarget.com",
    "klclick.com", "klclick1.com", "klclick2.com", "klclick3.com", "sendibt2.com", "sendibt3.com", "sendibm1.com", "sendibm2.com", "sendibm3.com", "sendibm4.com", "track.customer.io", "customeriomail.com", "mjt.lu", "createsend1.com", "cmail19.com", "cmail20.com", "sparkpostmail.com",
    "pstmrk.it", "acemlnb.com", "acemlna.com"];
  const ehRastreio = h => !!h && (RASTREIO.some(d => hostEh(h, d)) || /^[a-z0-9-]+\.activehosted\.com$/.test(h));
  // Só a parte que conta cliques: formulário e página hospedados no mesmo serviço continuam sendo página de alguém
  const CAMINHO_RASTREIO = /^\/(?:ls\/click|wf\/|CL\d\/|L\d\/|track\/|unsubscribe|deliveries|tr\/|mk\/|proc\.php|lt\.php|p_m\.php|\d[a-z]{1,2}\/|cl\/|lnk\/|events\/|hs\/|e3t\/|Ctc\/|vawp|e\/c\/|prod\/|[a-z]{1,2}\/)/i;
  const googleReal = h => GOOGLE.has((/^(?:www\.|translate\.)?google\.([a-z.]{2,6})$/.exec(h) || [])[1]);
  function desembrulharUma(raw) {
    let u;
    try { u = new URL(raw); } catch { return null; }
    if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname.toLowerCase().replace(/\.$/, ""), p = u.pathname;
    let m;
    if (hostEh(h, "safelinks.protection.outlook.com")) { const d = primeiroHttp(u, ["url"]); return d ? { url: d, via: "Microsoft Safe Links" } : null; }
    if (h === "urldefense.proofpoint.com" && /^\/v[12]\/url/.test(p)) {
      let d = u.searchParams.get("u") || "";
      if (/^\/v2\//.test(p)) d = dePct(d.replace(/-/g, "%").replace(/_/g, "/"));
      d = soHttp(d); return d ? { url: d, via: "Proofpoint URL Defense" } : null;
    }
    if (h === "urldefense.com" && (m = raw.match(/\/v3\/__(.{1,2000}?)__;([^\s]*)/))) {
      let d = m[1];
      if (d.includes("*")) { const seg = deB64((m[2].split("!")[0]) || ""), n = (d.match(/\*/g) || []).length; if (seg && seg.length === n) { let i = 0; d = d.replace(/\*/g, () => seg[i++]); } }
      d = soHttp(d); return d ? { url: d, via: "Proofpoint URL Defense" } : null;
    }
    if (!h.startsWith("translate.") && googleReal(h) && p === "/url") { const d = primeiroHttp(u, ["q", "url"]); return d ? { url: d, via: "redirecionador do Google" } : null; }
    if (/^(?:www\.)?bing\.com$/.test(h) && p.startsWith("/ck/a")) { const v = u.searchParams.get("u") || ""; const d = soHttp(/^a1/.test(v) ? deB64(v.slice(2)) : ""); return d ? { url: d, via: "redirecionador do Bing" } : null; }
    if (/^(?:www\.|m\.)?youtube\.com$/.test(h) && p === "/redirect") { const d = primeiroHttp(u, ["q"]); return d ? { url: d, via: "redirecionador do YouTube" } : null; }
    if (h === "linkprotect.cudasvc.com" && p.startsWith("/url")) { const d = primeiroHttp(u, ["a"]); return d ? { url: d, via: "Barracuda Email Protection" } : null; }
    if (hostEh(h, "protection.sophos.com")) {
      const v = u.searchParams.get("u") || ""; const d = soHttp(v) || soHttp(deB64(v)); return d ? { url: d, via: "Sophos Email" } : null;
    }
    if (h === "secure-web.cisco.com" && (m = raw.match(/^https?:\/\/secure-web\.cisco\.com\/[^/?#]+\/(.+)$/i))) { const d = soHttp(dePct(m[1])); return d ? { url: d, via: "Cisco Secure Email" } : null; }
    if ((h === "l.facebook.com" || h === "lm.facebook.com") && p === "/l.php") { const d = primeiroHttp(u, ["u"]); return d ? { url: d, via: "redirecionador do Facebook" } : null; }
    if (hostEh(h, "linkedin.com") && p.startsWith("/redir/redirect")) { const d = primeiroHttp(u, ["url"]); return d ? { url: d, via: "redirecionador do LinkedIn" } : null; }
    // Página AMP e página traduzida: o endereço de verdade está escrito dentro do link
    if (!h.startsWith("translate.") && googleReal(h) && (m = p.match(/^\/amp\/(s\/)?([^/?#]+\.[^/?#]+.*)$/))) return { url: "http" + (m[1] ? "s" : "") + "://" + dePct(m[2]) + u.search, via: "página AMP do Google" };
    if (hostEh(h, "cdn.ampproject.org") && (m = p.match(/^\/[a-z]+\/(s\/)?([^/?#]+\.[^/?#]+.*)$/))) return { url: "http" + (m[1] ? "s" : "") + "://" + dePct(m[2]) + u.search, via: "página AMP do Google" };
    if (hostEh(h, "translate.goog") && h !== "translate.goog") {
      const nome = h.slice(0, -".translate.goog".length).replace(/--/g, "\u0001").replace(/-/g, ".").replace(/\u0001/g, "-");
      return /^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(nome) ? { url: "https://" + nome + p, via: "tradutor do Google" } : null;
    }
    // Tradutor e cópia guardada abrem a página do outro site dentro do Google
    if (h.startsWith("translate.") && googleReal(h)) { const v = (u.searchParams.get("u") || "").trim(), d = soHttp(v) || (HOST_SOLTO.test(v) ? "https://" + v : ""); if (d) return { url: d, via: "tradutor do Google" }; }
    if (h === "webcache.googleusercontent.com") { const v = (/cache:(?:[\w-]{8,20}:)?(\S+)/.exec(u.searchParams.get("q") || "") || [])[1] || "", d = soHttp(v) || (HOST_SOLTO.test(v) ? "https://" + v : ""); if (d) return { url: d, via: "cópia guardada do Google" }; }
    // Contador de cliques de quem envia e-mail em massa: quando o destino está escrito no link, é ele que vale
    if (hostEh(h, "awstrack.me") && (m = /^\/[A-Z]\d\/([^/]+)/.exec(p))) { const d = soHttp(dePct(m[1])) || soHttp(dePct(dePct(m[1]))); if (d) return { url: d, via: "contador de cliques (Amazon)" }; }
    if (hostEh(h, "mandrillapp.com") && p.startsWith("/track/click")) { const d = soHttp(((/"url\\{0,4}":\\{0,4}"(https?:[^"\s]{1,2000})"/.exec(deB64(u.searchParams.get("p") || "")) || [])[1] || "").replace(/\\{1,4}\//g, "/").replace(/\\{1,4}$/, "")); if (d) return { url: d, via: "contador de cliques (Mandrill)" }; }
    if (ehRastreio(h)) { const d = primeiroHttp(u, ["url", "u", "redirect", "target"]); if (d) return { url: d, via: "contador de cliques" }; }
    if (/(?:^|\.)doubleclick\.net$/.test(h)) { const d = primeiroHttp(u, ["adurl"]); if (d) return { url: d, via: "anúncio do Google (DoubleClick)" }; }
    // Destino impossível de decifrar sem internet
    if (hostEh(h, "pstmrk.it") && (m = /^\/\d[a-z]{1,2}\/([^/]{4,2000})\//.exec(p))) { const v = dePct(m[1]), d = soHttp(v) || (HOST_SOLTO.test(v) ? "https://" + v : ""); if (d) return { url: d, via: "contador de cliques (Postmark)" }; }
    if (h === "t.co" && p === "/redirect") { const d = primeiroHttp(u, ["url"]); if (d) return { url: d, via: "redirecionador do X (t.co)" }; }
    if (hostEh(h, "t.co")) return { url: raw, via: "encurtador do X (t.co)", opaco: true };
    if (hostEh(h, "lnkd.in")) return { url: raw, via: "encurtador do LinkedIn (lnkd.in)", opaco: true };
    if (/^protect[a-z0-9-]*\.mimecast(?:-offshore)?\.com$/.test(h) && p.startsWith("/s/")) return { url: raw, via: "Mimecast", opaco: true };
    return null;
  }
  function unwrapUrl(raw) {
    try {
      // Só os primeiros 8 KB entram na conta: evita custo enorme com link embrulhado milhares de vezes
      let cur = typeof raw === "string" ? raw.trim().slice(0, 8192) : "";
      if (!cur) return { url: raw, via: null };
      const cadeia = [];
      for (let i = 0; i < 3; i++) {
        const r = desembrulharUma(cur);
        if (!r) break;
        cadeia.push(r.via);
        if (r.opaco) return { url: cur, via: cadeia[0], opaco: true, cadeia };
        cur = r.url;
      }
      if (!cadeia.length) return { url: raw, via: null };
      // Passou das 3 camadas e ainda é um embrulho: esconder o destino assim já é sinal de golpe
      const fundo = cadeia.length >= 3 && !!desembrulharUma(cur);
      return fundo ? { url: cur, via: cadeia[0], cadeia, profundo: true } : { url: cur, via: cadeia[0], cadeia };
    } catch { return { url: raw, via: null }; }
  }

  // Veredito de um link conferido: se o destino está reescrito e opaco, nunca diz "parece seguro"
  const NAO_VERIFICAVEL = "Destino não verificável: o link está reescrito e o ISCA não vê para onde vai";
  function veredictoLink(nivel, re) {
    if (re && (re.opaco || re.profundo) && (nivel === "low" || nivel === "med")) return NAO_VERIFICAVEL;
    return { low: "Parece seguro", med: "Duvidoso: confirme antes de abrir", high: "Perigoso: não abra", extreme: "Golpe quase certo" }[nivel] || "";
  }
  function tituloLink(score, re) {
    if (re && (re.opaco || re.profundo) && score < 50) return "destino não verificável";
    return score >= 75 ? "golpe quase certo" : score >= 50 ? "link arriscado" : score >= 25 ? "atenção" : "parece seguro";
  }
  // Nota em português simples para o link que veio reescrito (usada pelo site, pela extensão e pelo detector de links)
  function notaReescrito(re, destino) {
    if (!re || !re.via) return "";
    if (re.opaco) return `Link reescrito (${re.via}). O destino real não dá para ver sem abrir o link, e o ISCA não abre links por você. Confira se você esperava esse e-mail.`;
    const filtro = /^(Microsoft Safe Links|Proofpoint|Barracuda|Sophos|Cisco)/.test(re.via);
    return (filtro ? `Link reescrito pelo filtro de segurança da empresa (${re.via}).` : `Link que passa por um redirecionador (${re.via}) antes de chegar ao site.`) + ` O ISCA conferiu o destino real: ${destino}.`;
  }
  // ?next=//conta.loja.example no próprio site: volta para a mesma casa
  const mesmoDono = (raw, reg) => { try { const u = new URL(raw); for (const v of u.searchParams.values()) { const t = v.trim(); if (/^(?:https?:)?[\\/]{2}/i.test(t)) { let h = ""; try { h = new URL(t, "https://x.example").hostname; } catch { return false; } if (registeredDomain(h) !== reg) return false; } } return true; } catch { return false; } };
  const LABEL_FUNDO = "Link embrulhado muitas vezes — esconde o destino";
  /* Endereço com mais de 4 mil letras: só o começo é lido. O site de verdade fica depois do último "@" do trecho antes da
     primeira barra, então esse trecho nunca é cortado pelo meio: "https://aaaa…aaaa@golpe.example" continua mostrando golpe.example */
  function encurtarLink(raw) {
    const m = /^(\s*https?:[\\/]*)/i.exec(raw), ini = m ? m[0].length : 0, k = raw.slice(ini).search(/[\\/?#]/), fim = k < 0 ? raw.length : ini + k;
    if (fim <= MAX_LINK) return raw.slice(0, MAX_LINK);
    const a = raw.lastIndexOf("@", fim - 1);
    return raw.slice(0, ini) + (a >= ini ? "x" + raw.slice(a, fim).slice(0, 300) : raw.slice(ini, fim).slice(-300)) + raw.slice(fim, fim + 1000);
  }
  // Devolve uma cópia: quem chama pode mexer em flags/score sem estragar a memória
  function inspectUrl(raw, fromQr, prof = 0) {
    const k = (fromQr ? "q" : "-") + prof + "|" + raw;
    let v = memoUrl.get(k);
    if (!v) { v = inspectUrl0(raw, fromQr, prof); if (memoUrl.size >= MEMO_MAX) memoUrl.clear(); memoUrl.set(k, v); }
    return Object.assign({}, v, { flags: v.flags.map(fl => Object.assign({}, fl)) });
  }
  /* Endereço completo escondido dentro de outro link: em qualquer parâmetro (os nomes variam: q, destino, voltar…) ou depois do "#",
     escrito direto, começando com "//", codificado mais de uma vez ou em base64. Site oficial com redirecionador aberto é o disfarce preferido. */
  const PARECE_SITE = /^https?:\/\/(?:[^\s/?#]*@)?(?:[a-z0-9\u00a1-\uffff-]+(?:\.[a-z0-9\u00a1-\uffff-]+)+|\[[0-9a-f:.]+\]|\d{8,10})(?:[:/?#]|$)/i;
  // "www.site.com/x" ou "site.top" sem https: só com terminação conhecida
  const HOST_SOLTO = new RegExp("^(?:[a-z0-9-]{1,63}\\.){1,8}(?:" + BARE_TLDS + ")(?:\\.[a-z]{2})?(?=[/?#:]|$)", "i");
  const deHex = s => { const p = s.match(/../g) || []; return String.fromCharCode(...p.map(x => parseInt(x, 16))); };
  // Quanto um endereço merece ser olhado antes, sem a conferência completa (serve para ordenar centenas)
  const PESO_MARCA = /itau|bradesco|santander|nubank|caixa|correios|receita|gov|detran|serasa|mercado|amazon|netflix|paypal|google|microsoft|apple|whats|banco|shopee|magalu|inss/;
  function pesoLink(u) {
    const h = hostDe(u).toLowerCase(); if (isKnownOfficial(h)) return 9; if (topRank(registeredDomain(h)) && !freeHosting(h, "")) return 8;
    let p = 5; if (K.SUSPICIOUS_TLDS.some(t => h.endsWith(t))) p -= 2; if (PESO_MARCA.test(fold(h))) p -= 2; if (/^\d+(?:\.\d+){3}$|xn--/.test(h) || K.SHORTENERS.has(h) || /pag(?:ar|ue|amento)|taxa|login|desbloq|premio|resgat|liberar|regulariz|multa/.test(h)) p--;
    return K.RISKY_EXT.test(u.replace(/^(?:https?:\/\/)?[^/]*/i, "").replace(/\.(html?|shtml)\b/g, "")) ? p - 1 : p;
  }
  function destinosDentro(raw) {
    let u; try { u = new URL(raw); } catch { return []; }
    const vals = [], out = [], dono = registeredDomain(u.hostname);
    // Só valor que pode virar um site entra na lista (o link inteiro tem no máximo 4 mil letras)
    const suspeito = /[\\/]{2}[^\\/]*\.|https?(?::|%3a)|%2f|%5c|aHR0c|odHRw|h0dH[AB]|d3d3L|68747470|^(?:[a-z0-9-]{1,63}\.){1,8}[a-z]{2,}(?:[/?#:]|$)/i;
    // Na loja de aplicativos, "id=com.marca.app" é o nome do aplicativo, não um site
    const lojaApp = /^(?:play\.google\.com|(?:apps|itunes)\.apple\.com)$/i.test(u.hostname);
    for (const [k, v] of u.searchParams) if (!(lojaApp && k === "id" && /^[a-z][\w.]*$/i.test(v)) && suspeito.test(v)) vals.push(v);
    { const p = /https?(?::|%3a)(?:\/|%2f)+[^\s]+/i.exec(u.pathname); if (p) vals.push(p[0].replace(/^(https?)(?::|%3a)(?:\/|%2f)+/i, "$1://")); }
    if (u.hash.length > 8) vals.push(u.hash.slice(1), ...(u.hash.includes("=") ? u.hash.slice(1).split(/[&?]/).slice(0, 10).map(x => x.slice(x.indexOf("=") + 1)) : []));
    for (let v of vals) {
      v = v.slice(0, 2000).trim(); if (v.length < 8) continue;
      for (let i = 0; i < 3 && /%[0-9a-f]{2}/i.test(v); i++) { const d = dePct(v); if (d === v) break; v = d; }
      let c = /^[\\/]{2}[^\\/]/.test(v) ? "https:" + v.replace(/\\/g, "/") : v.replace(/^(https?):[\\/]*(?=[^\\/])/i, "$1://");
      if (!PARECE_SITE.test(c)) c = (/https?:\/\/[^\s"'<>]+/i.exec(v) || [""])[0]; // "Veja: https://…" num texto pronto
      if (!PARECE_SITE.test(c)) { // base64 (com letras na frente ou não) e hexadecimal
        const b = v.search(/aHR0c|d3d3L/), b1 = v.search(/odHRw/), b2 = v.search(/h0dH[AB]/), x = v.search(/68747470/), corta = t => t.replace(/[^A-Za-z0-9+/_=-][\s\S]*$/, "");
        const t = b >= 0 ? deB64(corta(v.slice(b))) : b1 > 2 ? deB64(corta(v.slice(b1 - 3))) : b2 > 1 ? deB64(corta(v.slice(b2 - 2))) : x >= 0 ? deHex((/^[0-9a-f]+/i.exec(v.slice(x)) || [""])[0]) : "";
        c = (/https?:\/\/[^\s"'<>\u0000-\u001f]+/i.exec(t) || /www\.[^\s"'<>\u0000-\u001f]+/i.exec(t) || [""])[0]; if (/^www\./i.test(c)) c = "https://" + c;
      }
      // Sem https: pode ser só o nome de um site citado (utm_source=loja.com). Conta quando o endereço tem algo errado
      if (!PARECE_SITE.test(c) && HOST_SOLTO.test(v) && pesoLink(v) < 5 && out.length < 30 && inspectUrl("https://" + v, false, 2).flags.some(fl => !FLAG_LEVE.test(fl.label))) c = "https://" + v;
      if (!PARECE_SITE.test(c)) continue;
      let h; try { h = new URL(c).hostname; } catch { continue; }
      if (registeredDomain(h) !== dono && !out.includes(c)) out.push(c);
      if (out.length >= 30) break;
    }
    // Três por link. Quem enche o link de sites conhecidos para esconder o último perde: os desconhecidos vão na frente
    return out.length > 3 ? out.map((x, i) => [pesoLink(x), i, x]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 3).map(x => x[2]) : out;
  }
  // Site conhecido onde qualquer pessoa publica: o endereço é oficial, o conteúdo não
  const DE_TERCEIROS = /^(?:script|docs|drive|sites|lookerstudio|datastudio|forms|groups|storage|firebasestorage)\.google(?:apis)?\.com$|^forms\.gle$|^forms\.(?:office|cloud\.microsoft)(?:\.com)?$|^(?:www\.|dl\.)?dropbox\.com$|^1drv\.ms$|\.sharepoint\.com$|^onedrive\.live\.com$|\.(?:googleusercontent|blob\.core\.windows|web\.core\.windows|azurewebsites)\.(?:com|net)$/;
  const LABEL_REDIR = "Redirecionamento escondido na URL (open redirect)";
  // Sinais que um site comum e desconhecido também tem: não provam nada contra o destino
  const FLAG_LEVE = /^(?:Termos de login|URL muito longa|Sem HTTPS|Domínio com hífens|Muitos subdomínios)/;
  function inspectUrl0(raw, fromQr, prof = 0) {
    // https:\\\\site\\pagina: o navegador troca a barra invertida por "/" e abre do mesmo jeito
    const inteiro = String(raw).length;
    if (inteiro > MAX_LINK) raw = encurtarLink(String(raw));
    if (/^https?:[\\/]*\\/i.test(raw)) raw = raw.replace(/\\/g, "/").replace(/^(https?):\/+/i, "$1://");
    // Link reescrito por filtro de e-mail ou redirecionador: confere o destino real como se fosse o link
    const un = unwrapUrl(raw);
    const embrulhado = !!(un.via && un.url !== raw), gigante = inteiro > MAX_LINK;
    if (embrulhado && prof < 3) {
      const r = inspectUrl(un.url, fromQr, prof + 1);
      r.reescrito = { via: un.via, original: raw, cadeia: un.cadeia, opaco: !!(un.opaco || (r.reescrito && r.reescrito.opaco)), profundo: !!(un.profundo || (r.reescrito && r.reescrito.profundo)) };
      if (un.profundo && !r.flags.some(f => f.label === LABEL_FUNDO)) { r.flags.push({ label: LABEL_FUNDO, sev: "med", pts: 10, type: "open_redirect" }); r.score += 10; }
      if (gigante) r.gigante = true;
      return r;
    }
    const fundo = embrulhado; // limite de camadas atingido e ainda embrulhado
    // t.co e lnkd.in qualquer um cria: seguem como encurtador. Só o Mimecast (filtro de empresa) vira nota discreta.
    const opacoQualquer = !!(un.via && un.opaco);
    const opaco = opacoQualquer && /^Mimecast/.test(un.via);
    const forParse = /^https?:\/\//i.test(raw) ? raw : "http://" + raw.replace(/^\/\//, "");
    let host = "", protocol = "", path = "", search = "";
    try {
      const u = new URL(forParse);
      host = (u.hostname || "").toLowerCase().replace(/^\[|\]$/g, "");
      protocol = /^https?:\/\//i.test(raw) ? u.protocol : "(sem protocolo)";
      path = u.pathname; search = u.search;
    } catch { host = ""; }
    const reg = registeredDomain(host);
    const flags = [];
    const add = (label, sev, pts, type) => flags.push({ label, sev, pts, type });

    // http://192.168.0.1/ é o aparelho de internet da própria casa. Só escrito assim e sem página: com caminho ou número disfarçado, segue como IP
    const redeDeCasa = /^http:\/\/(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\/?$/i.test(raw);
    if (redeDeCasa) add("Endereço da rede da sua casa ou do trabalho (roteador, impressora)", "low", 5, "website_spoofing");
    else if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || (host.includes(":") && /^[0-9a-f:.]+$/i.test(host))) add("Endereço IP no lugar de domínio", "critical", 25, "website_spoofing");
    // Lista pública de golpes baixada pela extensão (K.AMEACAS); no site ela não existe e nada muda
    if (host && naListaDeGolpes(raw, host)) add(`Endereço está numa lista pública de golpes já denunciados (${K.AMEACAS.fonte})`, "critical", 30, "website_spoofing");
    // Nome comum em português com acento: segue a leitura normal, sem o acento. Só letra de fora ou marca imitada é disfarce
    const comAcento = host.includes("xn--"), soAcento = comAcento && acentoComum(host) && !lookalike(host) && !marcaEmbaralhada(host), lido = soAcento ? skeleton(host) : host, regLido = soAcento ? registeredDomain(lido) : reg;
    if (comAcento && !soAcento) add("Domínio Punycode (caracteres disfarçados)", "critical", 25, "domain_spoofing");
    // maps.app.goo.gl só leva ao Google Maps: não esconde o destino. wa.me/?text=… sem número é o botão "compartilhar no WhatsApp"
    if (!opaco && (K.SHORTENERS.has(host) || K.SHORTENERS.has(reg)) && host !== "maps.app.goo.gl" && !(host === "goo.gl" && path.startsWith("/maps/")) && !(host === "wa.me" && /^\/?$/.test(path))) add("Encurtador de URL (esconde o destino)", "high", 16, "smishing");
    // canva.site e notion.site: o ".site" é do serviço de hospedagem, não de quem fez a página (a hospedagem já é avisada abaixo)
    const casa = host ? freeHosting(host, path) || "" : "";
    if (K.SUSPICIOUS_TLDS.some(t => host.endsWith(t) && !casa.endsWith(t))) add("Extensão de domínio comum em golpes", "high", 14, "website_spoofing");
    const lk = lookalike(host);
    if (lk) add(`Domínio imitando ${lk.brand.name}: ${lk.reason}`, "critical", 28, "domain_spoofing");
    // Domínio oficial inteiro no começo do endereço (samsung.com.login-seguro.xyz, xp.com.br.login.xyz): o site real é o do fim
    const ehIP = /^\d+\.\d+\.\d+\.\d+$/.test(host) || (host.includes(":") && /^[0-9a-f:.]+$/i.test(host));
    const ofIni = !lk && host && !ehIP ? oficialNoComeco(host, reg) : "";
    if (ofIni) add(`Começa com ${ofIni}, mas o site real é ${reg}`, "critical", 28, "domain_spoofing");
    const nl = !lk && !ofIni && host && !redeDeCasa ? nomeNoLink(lido, path + search) : null;
    if (nl) add(nl.onde === "endereço" ? `Usa o nome “${nl.chave}” (${nl.nome}) no endereço, mas não é o site oficial (${nl.oficial})` : `Usa o nome “${nl.chave}” (${nl.nome}) num link de hospedagem gratuita, encurtador ou IP — o site oficial é ${nl.oficial}`, "critical", 24, "website_spoofing");
    if (/@/.test(raw.replace(/^https?:\/\//i, "").split("/")[0])) add("Caractere @ antes do domínio (ofuscação do destino)", "critical", 22, "website_spoofing");
    const redir = /[?&](url|u|redirect|redirect_uri|redir|next|target|dest|destination|goto|link|continue|returnurl|r)=(https?%3a|https?:|%2f%2f|\/\/)/i.test(search);
    // Botão de compartilhar, login com volta para o próprio site, rastreador de cliques: levar a outro endereço é o normal deles.
    // O redirecionamento só conta quando o destino tem algo errado, não dá para ler ou é um site qualquer dentro de um site sem dono conhecido
    const ocultos = !opaco && prof < 2 ? destinosDentro(forParse) : [], vistos = [];
    let sobrou = false;
    ocultos.forEach(d => { if (saldoDestinos <= 0) { sobrou = true; return; } saldoDestinos--; vistos.push(inspectUrl(d, false, prof + 1)); });
    const destinoRuim = vistos.some(x => x.flags.some(fl => !FLAG_LEVE.test(fl.label)));
    if (redir && !opaco && (destinoRuim || sobrou || !vistos.length && !ocultos.length && !mesmoDono(forParse, reg))) add(LABEL_REDIR, "high", 16, "open_redirect");
    // No site oficial da própria empresa, /account ou ?token= é normal (descadastro, minha conta)
    const rastreio = ehRastreio(host) && CAMINHO_RASTREIO.test(path);
    if (!rastreio && !(host && isKnownOfficial(host)) && (/login|signin|sign-in|verify|verifica|secure|seguranca|update|atualiza|account|conta|auth|confirm|valida|acesso|recadastr|desbloq|token|senha|password|wallet|boleto|fatura|pagamento|webscr/i.test(path + search) || /login|secure|verify|verifica|seguranca|conta|account|auth|update|atualiza/i.test(lido.replace(regLido, "")))) add("Termos de login/validação na URL", "med", 8, "credential_harvest");
    // Em site comum, página .htm/.html é normal; em armazenamento/hospedagem gratuita (storage.googleapis, r2.dev, ipfs…) é truque clássico
    if (K.RISKY_EXT.test(host && freeHosting(host, path) ? path.toLowerCase() : path.toLowerCase().replace(/\.(html?|shtml)\b/g, ""))) {
      // Instalador no próprio site de quem faz o programa (python.org): baixar programa ali é normal. Não vale onde qualquer um publica arquivo.
      const sitePopular = host && topRank(reg) && !lookalike(host) && !freeHosting(host, path) && !/^(github|gitlab|githubusercontent|discordapp|discord|dropbox|dropboxusercontent|mediafire|mega|google|googleusercontent|sourceforge|archive|amazonaws|windows|live|sharepoint|telegram|t|facebook|fbcdn|wetransfer|backblazeb2|digitaloceanspaces|cloudfront|bitbucket)\./.test(reg);
      if (sitePopular) add("Baixa um programa ou arquivo (site conhecido)", "low", 6, "attachment");
      else add("Link baixa arquivo de tipo perigoso", "critical", 22, "attachment");
    }
    const tema = !lk && !nl && !ehIP && host ? temaDeGolpe(lido, regLido) : null;
    if (tema) add(`Endereço montado com assunto de golpe (${tema.palavras.map(w => "“" + w + "”").join(" + ")})`, tema.br ? "med" : "high", tema.br ? 10 : 18, "website_spoofing");
    const plantada = ehIP ? "" : paginaPlantada(host, reg, path);
    if (plantada) add("Página plantada: " + plantada, "critical", 24, "website_spoofing");
    const falsa = host ? contaFalsa(host, path, search) : null;
    if (falsa) add(falsa.tipo === "zap" ? `Conversa de WhatsApp já pronta com assunto de golpe (${falsa.palavras.join(", ")})` : `Conta que se diz atendimento de ${falsa.nome} numa rede social: qualquer pessoa cria uma assim`, "high", 18, "smishing");
    // Endereços oficiais (detran.sp.gov.br, servicos.receita.fazenda.gov.br) têm muitos níveis por natureza
    if (host.split(".").length >= 5 && !isKnownOfficial(host) && !rastreio) add("Muitos subdomínios encadeados", "med", 8, "domain_spoofing");
    // Túnel aberto no computador do golpista pelos kits de phishing (Zphisher, PyPhisher…): some em horas
    const tunel = host ? TUNEIS.find(t => host === t || host.endsWith("." + t)) : null;
    if (tunel) add(`Link por túnel temporário (${tunel}) — usado por kits de phishing, sai do ar em horas`, "high", 18, "website_spoofing");
    if (opaco) add(`Link reescrito por ${un.via}: o destino real não dá para conferir sem abrir`, "low", 3, "deceptive");
    if (inteiro > 120 && !opaco && !rastreio) add("URL muito longa (pode esconder o destino)", "low", 4, "open_redirect");
    if (!ehIP && !regLido.startsWith("xn--") && /-{2,}|\d{4,}/.test(regLido.split(".")[0]) || (regLido.split(".")[0].match(/-/g) || []).length >= 2) add("Domínio com hífens/números em excesso", "med", 8, "domain_spoofing");
    if (protocol === "http:" && !rastreio) add("Sem HTTPS (conexão não cifrada)", "low", 5, "https_phishing");
    if (fromQr) add("Link escondido em QR Code", "high", 14, "quishing");
    if (!host) add("Endereço inválido ou malformado", "med", 6, "website_spoofing");
    const fh = host ? freeHosting(host, path) : null;
    if (fh && !tunel && (!isKnownOfficial(host) || /forms|sites\.google|storage\.googleapis|firebasestorage/.test(fh))) add(`Página em hospedagem gratuita (${fh}) — qualquer pessoa cria um site assim`, "high", 12, "website_spoofing");

    // O destino escondido também é conferido e os sinais dele entram junto, sem repetir os do link de fora
    let destinoOculto = null;
    vistos.forEach((d, i) => {
      if (!destinoOculto || destinoRuim && d.flags.length > (destinoOculto.n || 0)) destinoOculto = { url: ocultos[i], host: d.host, n: d.flags.length };
      d.flags.forEach(fl => { if (!flags.some(x => x.label === fl.label) && !/^URL muito longa/.test(fl.label)) flags.push(fl); });
    });
    if (destinoOculto) delete destinoOculto.n;
    if (redir && vistos.length && !flags.some(fl => fl.label === LABEL_REDIR) && flags.some(fl => fl.sev === "critical" || fl.sev === "high")) add(LABEL_REDIR, "high", 16, "open_redirect");
    if ((fundo || prof === 2 && !opaco && destinosDentro(forParse).length) && !flags.some(f => f.label === LABEL_FUNDO)) add(LABEL_FUNDO, "med", 10, "open_redirect");

    const score = flags.reduce((s, f) => s + f.pts, 0);
    const rank = host ? topRank(reg) : 0;
    return { url: raw, host, display: host ? unicodeHost(host) : "", reg, protocol, flags, score, defanged: defang(raw), rastreio, nomeLink: nl, tunel, tema, contaFalsa: falsa, lookalike: lk, marks: domainMarks(host, lk), fromQr: !!fromQr, redeDeCasa, soAcento, official: host ? isKnownOfficial(host) : false, rank, freeHosting: fh, reescrito: opacoQualquer ? { via: un.via, original: raw, opaco: true } : null, destinoOculto, destinos: ocultos.slice(0, vistos.length), destinosSobraram: sobrou, deTerceiros: DE_TERCEIROS.test(host) || !!fh, gigante };
  }

  // Procura um domínio oficial conhecido inteiro antes do domínio real (nunca o próprio domínio real: google.com.br não conta).
  // CDNs conhecidas (www.apple.com.edgekey.net) ficam de fora.
  function oficialNoComeco(host, reg) {
    const lab = host.split("."), ini = lab.length - reg.split(".").length;
    if (ini < 1 || host.length > 253 || topRank(reg) || isKnownOfficial(host)) return "";
    // "bb.com.br.top", "inter.co.top": o fim do domínio oficial virou o nome do domínio de quem fez a página
    for (let i = 0; i < ini; i++) { const c = lab.slice(i, ini + 1).join("."); if (c.split(".").length > 1 && OFFICIAL.has(registeredDomain(c)) && registeredDomain(c).includes(".")) return c; }
    // "bb-com-br.top": o mesmo, com hífen
    const h = /^(?:www-)?([a-z0-9-]{1,40})-com-br$/.exec(lab[ini]); if (h && OFFICIAL.has(h[1] + ".com.br")) return h[1] + ".com.br";
    if (ini < 2) return "";
    for (let i = 0; i < ini - 1; i++) for (let j = ini; j >= i + 2; j--) {
      const c = lab.slice(i, j).join(".");
      if (isKnownOfficial(c) && registeredDomain(c).includes(".")) return c;
    }
    return "";
  }

  // Nome de banco, marca ou órgão público DENTRO do endereço de um site que não é o oficial
  // (bancodobrasil.atualizacao.com, gov-br.app, meu-inss.netlify.app, caixatem2027…)
  const NOMES_EM_LINK = [
    ["Banco do Brasil", "bb.com.br", ["bancodobrasil", "bbdigital", "bbcliente"]], ["Caixa", "caixa.gov.br", ["caixa", "caixaeconomica", "fgts", "caixatem"]],
    ["Itaú", "itau.com.br", ["itau", "itauunibanco", "personnalite"]], ["Bradesco", "bradesco.com.br", ["bradesco", "bradescard"]], ["Santander", "santander.com.br", ["santander"]],
    ["Nubank", "nubank.com.br", ["nubank"]], ["Banco Inter", "inter.co", ["bancointer"]], ["C6 Bank", "c6bank.com.br", ["c6bank"]], ["PicPay", "picpay.com", ["picpay"]],
    ["Sicredi/Sicoob", "sicredi.com.br", ["sicredi", "sicoob"]], ["Mercado Livre / Mercado Pago", "mercadolivre.com.br", ["mercadolivre", "mercadopago", "mercadolibre"]],
    ["Correios", "correios.com.br", ["correios"]], ["Serasa", "serasa.com.br", ["serasa", "limpanome"]], ["Livelo", "livelo.com.br", ["livelo"]],
    ["Microsoft", "microsoft.com", ["microsoft", "outlook", "office365", "hotmail", "onedrive", "sharepoint"]], ["Google", "google.com", ["google", "gmail"]],
    ["Apple", "apple.com", ["apple", "icloud", "appleid"]], ["Netflix", "netflix.com", ["netflix"]], ["Amazon", "amazon.com.br", ["amazon"]], ["PayPal", "paypal.com", ["paypal"]],
    ["WhatsApp/Instagram/Facebook", "facebook.com", ["whatsapp", "instagram", "facebook"]], ["LinkedIn", "linkedin.com", ["linkedin"]], ["DocuSign", "docusign.com", ["docusign"]],
    ["Shopee", "shopee.com.br", ["shopee"]], ["Shein", "shein.com", ["shein"]], ["iFood", "ifood.com.br", ["ifood"]], ["Magalu", "magazineluiza.com.br", ["magalu", "magazineluiza"]],
    ["Pedágio eletrônico", "semparar.com.br", ["semparar", "conectcar", "veloe"]], ["Banco Pan", "bancopan.com.br", ["bancopan"]], ["PagBank", "pagbank.com.br", ["pagbank", "pagseguro"]],
    ["Binance", "binance.com", ["binance"]], ["Samsung", "samsung.com", ["samsung"]], ["Steam", "steampowered.com", ["steamcommunity", "steampowered"]], ["Smiles / LATAM Pass / Azul", "smiles.com.br", ["smiles", "latampass", "tudoazul"]],
    ["TIM", "tim.com.br", ["tim"]], ["GOL", "voegol.com.br", ["gol"]], ["Azul", "voeazul.com.br", ["azul"]], ["LATAM", "latamairlines.com", ["latam"]],
    ["Americanas", "americanas.com.br", ["americanas"]], ["Casas Bahia", "casasbahia.com.br", ["casasbahia"]], ["Ponto Frio", "pontofrio.com.br", ["pontofrio"]], ["Havan", "havan.com.br", ["havan"]],
    ["Renner", "lojasrenner.com.br", ["renner", "lojasrenner"]], ["Riachuelo", "riachuelo.com.br", ["riachuelo"]], ["Pernambucanas", "pernambucanas.com.br", ["pernambucanas"]], ["Carrefour", "carrefour.com.br", ["carrefour"]],
    ["Boticário", "boticario.com.br", ["boticario", "oboticario"]], ["Cacau Show", "cacaushow.com.br", ["cacaushow"]], ["KaBuM!", "kabum.com.br", ["kabum"]], ["AliExpress", "aliexpress.com", ["aliexpress"]], ["Temu", "temu.com", ["temu"]], ["OLX", "olx.com.br", ["olx"]],
    ["Will Bank", "willbank.com.br", ["willbank"]], ["Banrisul", "banrisul.com.br", ["banrisul"]], ["Banco BMG", "bancobmg.com.br", ["bancobmg", "bmg"]], ["Neon", "neon.com.br", ["neon"]], ["RecargaPay", "recargapay.com.br", ["recargapay"]], ["99", "99app.com", ["99pay", "99app"]],
    ["Disney+", "disneyplus.com", ["disneyplus"]], ["HBO Max", "max.com", ["hbomax"]], ["Prime Video", "primevideo.com", ["primevideo"]], ["Globoplay", "globoplay.globo.com", ["globoplay"]], ["Spotify", "spotify.com", ["spotify"]], ["Crunchyroll", "crunchyroll.com", ["crunchyroll"]],
    ["ChatGPT / OpenAI", "chatgpt.com", ["chatgpt", "openai"]], ["Roblox", "roblox.com", ["roblox", "robux"]], ["Epic Games / Fortnite", "epicgames.com", ["epicgames", "fortnite"]], ["PlayStation", "playstation.com", ["playstation"]], ["TikTok", "tiktok.com", ["tiktok"]],
    ["Unimed", "unimed.coop.br", ["unimed"]], ["Hapvida", "hapvida.com.br", ["hapvida"]], ["Vivo", "vivo.com.br", ["vivo"]], ["Claro", "claro.com.br", ["claro"]], ["Booking", "booking.com", ["booking"]], ["Airbnb", "airbnb.com.br", ["airbnb"]], ["Uber", "uber.com", ["uber"]],
    ["Enem / Inep", "enem.inep.gov.br", ["enem", "inep"]], ["Banco Central", "bcb.gov.br", ["bacen", "bancocentral"]],
    ["órgão público (gov.br)", "gov.br", ["govbr", "receita", "receitafederal", "inss", "detran", "senatran", "denatran", "cnh", "cnhsocial", "irpf", "bolsafamilia", "cadunico", "conectesus", "dpvat", "pfiscal", "iptu", "ipva", "valoresareceber", "pedemeia", "desenrola", "precatorio", "precatorios", "malhafina"]]
  ];
  (K.SERVICOS_BR || []).forEach(x => { if (x.nomes.length) NOMES_EM_LINK.push([x.nome, x.dominios[0], x.nomes]); });
  const AFIXO_INI = /^(meu|minha|app|portal|site|novo|nova|area|acesso|online|oficial|cliente|clientes|atendimento|central|seguro|segura|digital|login|pix|cadastro|atualiza|atualizacao|beneficio|beneficios|web|my|get|go|suporte|servicos|conta|contas|consulta|saque|libera|liberacao)/;
  const AFIXO_FIM = /(meu|minha|app|portal|site|online|oficial|br|brasil|cliente|clientes|atendimento|central|seguro|segura|digital|login|pix|cadastro|atualiza|atualizacao|beneficio|beneficios|tem|web|net|suporte|servicos|conta|contas|social|consulta|saque|(?<!\d)\d+)$/;
  function limpaAfixos(t) {
    let prev;
    do { prev = t; for (const re of [AFIXO_INI, AFIXO_FIM]) { const n = t.replace(re, ""); if (n.length >= 3) t = n; } } while (t !== prev);
    return t;
  }
  // Serviços cujo nome aparece em endereço honesto de terceiros (projeto, comunidade): só contam ao lado de palavra de login, suporte ou alerta
  [["GitHub", "github.com", ["github"]], ["GitLab", "gitlab.com", ["gitlab"]], ["npm", "npmjs.com", ["npmjs", "npm"]], ["Discord", "discord.com", ["discord"]], ["Telegram", "telegram.org", ["telegram"]], ["Slack", "slack.com", ["slack"]]].forEach(x => NOMES_EM_LINK.push(x));
  const NOME_SERVICO = new Set(["github", "gitlab", "npmjs", "npm", "discord", "telegram", "slack"]);
  const ISCA_SERVICO = /^(?:security|secure|support|verify|verification|login|signin|auth|account|accounts|alerts?|notice|appeals?|review|update|billing|help|scanner|patch|devfund|fund|airdrop|claim|2fa|mfa|session|recovery|suporte|seguranca|verificar|acesso|conta|premio|nitro)$/;
  // Palavras que também são comuns em português/inglês: só contam com uma "isca" junto
  const NOME_AMBIGUO = new Set(["caixa", "receita", "cnh", "apple", "outlook", "smiles", "steam"]);
  // Nomes que também são palavras, sobrenomes ou nomes de loja comuns (Vivo, Gol, Azul, Renner, Unimed local…):
  // só contam sozinhos no endereço e junto de um assunto de cobrança ou prêmio
  const NOME_COMUM = new Set(["tim", "gol", "azul", "latam", "renner", "neon", "vivo", "claro", "unimed", "uber", "booking", "temu", "bmg", "enem", "tiktok", "spotify", "playstation", "americanas", "havan", "openai", "chatgpt", "fortnite", "roblox", "kabum", "airbnb"]);
  const ISCA_FORTE = /^(fatura|faturas|boleto|boletos|via|2via|segundavia|segunda|recarga|bonus|premio|premios|promo|promocao|desconto|cashback|milhas|pontos|resgate|resgatar|cartao|limite|pagamento|pagar|pague|gratis|gratuito|oferta|ofertas|liquida|liquidacao|vaga|vagas|assinatura|renovar|renovacao|sorteio|brinde|cupom|pix|saque|login|suporte|acesso|seguranca|verificar|atualizar|atualizacao|desbloqueio|inscricao|liberado|beneficio|cliente|atendimento)$/;
  const NOME_CURTO = Object.assign(Object.create(null), { inter: ["Banco Inter", "inter.co"], c6: ["C6 Bank", "c6bank.com.br"], next: ["Banco Next", "next.me"], bb: ["Banco do Brasil", "bb.com.br"] });
  const ISCA_CURTA = /^(?:atendimento|suporte|seguranca|central|sac|antifraude|fatura|boleto|desbloqueio|token|gerente)$/;
  const ISCA_TOKEN = /^(gov|br|tem|fgts|saque|pix|login|conta|contas|acesso|atualiza|atualizacao|beneficio|beneficios|libera|liberacao|seguro|segura|cliente|clientes|app|online|oficial|suporte|digital|federal|cpf|regulariza|regularizar|consulta|desbloqueio|verifica|id|senha|banco)$/;
  // "caixa", "outlook"… são também palavras comuns: só contam como marca se houver isca no endereço
  function temIsca(host) {
    const toks = host.split(".").slice(0, -1).join(".").split(/[.-]/).filter(Boolean);
    return toks.some(t => ISCA_TOKEN.test(t)) || toks.some(t => limpaAfixos(t) !== t) || !!freeHosting(host, "") || K.SUSPICIOUS_TLDS.some(t => host.endsWith(t));
  }
  function nomeAmbiguoOk(bl, host, label) {
    if (bl === "amazon" && /amazonas/.test(label)) return false;
    return !NOME_AMBIGUO.has(bl) || temIsca(host);
  }
  function nomeNoLink(host, path) {
    if (!host || PLATAFORMAS.has(registeredDomain(host))) return null;
    const fh = freeHosting(host, path);
    const encurtador = K.SHORTENERS.has(host) || K.SHORTENERS.has(registeredDomain(host));
    if (isKnownOfficial(host) && !fh && !encurtador) return null;
    // Site entre os 10 mil mais acessados do mundo (olx.pl, carrefour.fr): é a própria marca em outro país, não imitação
    if (!isKnownOfficial(host) && !(topRank(registeredDomain(host)) && !fh && !encurtador)) {
      const semTld = host.split(".").slice(0, -1).join(".").replace(/\.(com|net|org|gov|edu|co)$/, "");
      const toks = semTld.split(/[.-]/).filter(Boolean);
      const cand = new Set();
      toks.forEach((t, i) => { cand.add(t); cand.add(limpaAfixos(t)); if (toks[i + 1]) cand.add(t + toks[i + 1]); });
      // "arnericanas", "netf1ix": a marca escrita com letra parecida ("rn" no lugar de "m") vale como a marca
      for (const t of toks) { const h = deHomoglyph(t); if (h !== t && h.length >= 7 && NOMES_EM_LINK.some(n => n[2].includes(h))) { const n = NOMES_EM_LINK.find(x => x[2].includes(h)); return { nome: n[0], oficial: n[1], chave: h, onde: "endereço" }; } }
      if (/(^|[.-])gov[.-]br([.-]|$)/.test(host) && !/\.gov\.br$/.test(host)) cand.add("govbr");
      // "inter-atendimento", "c6-suporte": nome curto de banco colado numa palavra de atendimento. Sozinhos, "inter" e "next" são palavras comuns
      for (let i = 0; i < toks.length - 1; i++) { const a = NOME_CURTO[toks[i]], b = NOME_CURTO[toks[i + 1]], x = a && ISCA_CURTA.test(toks[i + 1]) ? [a, toks[i]] : b && toks[i] !== "central" && ISCA_CURTA.test(toks[i]) ? [b, toks[i + 1]] : null; if (x) return { nome: x[0][0], oficial: x[0][1], chave: x[1], onde: "endereço" }; }
      const comIsca = toks.some(t => ISCA_TOKEN.test(t)) || toks.some(t => limpaAfixos(t) !== t) || !!fh || K.SUSPICIOUS_TLDS.some(t => host.endsWith(t));
      for (const [nome, oficial, chaves] of NOMES_EM_LINK) {
        const hit = chaves.find(k => NOME_SERVICO.has(k) ? toks.includes(k) && toks.some(t => ISCA_SERVICO.test(t)) : NOME_COMUM.has(k) ? toks.includes(k) && (toks.some(t => ISCA_FORTE.test(t)) || (k.length > 5 && comIsca)) : cand.has(k) && (!NOME_AMBIGUO.has(k) || comIsca));
        if (hit) return { nome, oficial, chave: hit, onde: "endereço" };
      }
    }
    if (fh || encurtador || /^\d+\.\d+\.\d+\.\d+$/.test(host) || /(^|\.)ipfs\./.test(host)) {
      const pt = (path || "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
      const pc = new Set(pt.concat(pt.map(limpaAfixos)));
      const iscaNoCaminho = pt.some(t => ISCA_TOKEN.test(t)) || pt.some(t => limpaAfixos(t) !== t);
      for (const [nome, oficial, chaves] of NOMES_EM_LINK) {
        const hit = chaves.find(k => k.length >= 4 && pc.has(k) && !NOME_SERVICO.has(k) && (!["caixa", "receita", "smiles", "apple", "steam"].includes(k) || iscaNoCaminho));
        if (hit) return { nome, oficial, chave: hit, onde: "caminho" };
      }
    }
    return null;
  }

  // Endereço montado com um ASSUNTO de golpe (consulta-cpf-negativado.com, multa-desconto-hoje.com): duas ideias que
  // juntas são isca. Uma palavra só não basta, e site oficial, popular ou com "golpe/dicas/blog" no nome não conta.
  const TEMAS = {
    ganho: ["premio", "premios", "premiado", "sorteio", "ganhador", "ganhe", "ganhar", "brinde", "bonus", "gratis", "cashback", "indenizacao", "auxilio", "abono", "saque", "resgate", "resgatar", "estorno", "devolucao", "reembolso", "renda", "dinheiro", "lucro", "recompensa", "valores", "esquecido", "esquecidos", "milhas", "restituicao", "reembolso", "robux", "seguidores", "voucher"],
    cobranca: ["cpf", "divida", "dividas", "negativado", "limpar", "quitar", "multa", "multas", "ipva", "taxa", "taxas", "debito", "debitos", "pendente", "pendencia", "pendencias", "boleto", "fatura", "licenciamento", "pedagio", "tributo", "imposto", "cnh", "retida", "retido", "taxada", "taxado", "alfandega", "alfandegaria", "renegociacao"],
    acao: ["consulta", "consultar", "pagar", "pagamento", "regularizar", "regularize", "liberar", "liberado", "liberacao", "rastreio", "rastrear", "rastreamento", "confirmar", "verificar", "validar", "desbloqueio", "desbloquear", "aprovado", "receber", "resgatar", "desconto", "cadastro", "atualizado", "atualizar", "facil", "rapido", "agora", "ja", "hoje", "2026", "2027", "inscricao", "atualizacao"],
    assunto: ["encomenda", "entrega", "pacote", "objeto", "emprestimo", "credito", "cartao", "leilao", "receita", "vaga", "vagas", "transito", "celular", "curtindo", "extra", "natal", "pix", "fgts", "inss", "detran", "digital", "vazamento", "dados", "eletronico", "transacao"],
    aposta: ["tigrinho", "tiger", "fortune", "aviator", "cassino", "casino", "slots", "bet"]
  };
  const TEMA_DE = Object.create(null); Object.entries(TEMAS).forEach(([g, l]) => l.forEach(w => (TEMA_DE[w] = TEMA_DE[w] || []).push(g)));
  function temaDeGolpe(host, reg) {
    if (isKnownOfficial(host) || topRank(reg) || freeHosting(host, "")) return null;
    const label = reg.split(".")[0];
    if (/golpe|fraude|dicas|blog|noticia|jornal|curso/.test(label)) return null;
    const toks = fold(label).split("-").filter(Boolean), achei = toks.filter(t => TEMA_DE[t]);
    if (toks.length < 2 || achei.length < 2) return null;
    const grupos = new Set(achei.flatMap(t => TEMA_DE[t]));
    const isca = ["ganho", "cobranca", "aposta"].some(g => grupos.has(g)) || achei.length >= 3 || (/(^|-)(taxa|leilao|emprestimo)(-|$)/.test(label));
    // um mesmo termo pode estar em dois grupos: o que vale são duas palavras de isca no mesmo nome
    return isca ? { palavras: [...new Set(achei)].slice(0, 4), br: /\.br$/.test(reg) } : null;
  }
  // Página plantada dentro do site de outra pessoa: pasta interna do WordPress, ou o domínio de um banco escrito no caminho
  function paginaPlantada(host, reg, path) {
    if (!host || isKnownOfficial(host) || topRank(reg)) return "";
    const p = (path || "").toLowerCase();
    if (/\/wp-(?:includes|content|admin)\//.test(p) && /\.(?:php|html?)$/.test(p)) return "página dentro de uma pasta interna do site (wp-…), onde só deveria haver arquivos do sistema";
    const d = (p.match(/(?:^|[/._-])((?:www\.)?[a-z0-9-]{1,63}\.(?:com\.br|gov\.br|com|co))(?=[/?]|$)/) || [])[1];
    if (d && K.BRANDS.some(b => b.domains.includes(d.replace(/^www\./, "")))) return `escreve “${d}” no meio do endereço, mas o site real é ${reg}`;
    return "";
  }
  // Conta de Telegram, WhatsApp ou rede social que usa o nome de um banco/marca + "suporte", "oficial"…
  const CANAIS = ["t.me", "telegram.me", "wa.me", "api.whatsapp.com", "instagram.com", "facebook.com", "x.com", "twitter.com"];
  function contaFalsa(host, path, search) {
    if (!CANAIS.some(d => host === d || host === "www." + d)) return null;
    let q = search || ""; try { q = decodeURIComponent(q.replace(/\+/g, " ")); } catch { /* como veio */ }
    const pt = fold((path || "") + " " + q).split(/[^a-z0-9]+/).filter(Boolean), tem = new Set(pt);
    if (/^(?:wa\.me|api\.whatsapp)/.test(host)) {
      const l = pt.filter(t => /^(premio|resgatar|resgate|saque|fgts|liberar|desbloquear|indenizacao|sorteio|emprestimo|bonus|auxilio|vaga)$/.test(t));
      return l.length >= 2 || (l.length && /quero|meu|minha/.test(pt.join(" "))) ? { tipo: "zap", palavras: [...new Set(l)] } : null;
    }
    if (!pt.some(t => /^(suporte|sac|atendimento|central|ajuda|oficial|recuperacao)$/.test(t))) return null;
    for (const [nome, , chaves] of NOMES_EM_LINK) { const k = chaves.find(c => c.length >= 4 && tem.has(c)); if (k) return { tipo: "conta", nome }; }
    return null;
  }

  /* --------------------------- Cabeçalhos ---------------------------- */
  // Serviços de envio de e-mail em massa (o remetente aparece com o domínio da loja, mas quem envia é o serviço)
  const ESP_ENVIO = ["sendgrid.net", "amazonses.com", "mailgun.org", "mailchimp.com", "mcsv.net", "rsgsv.net", "mandrillapp.com", "sparkpostmail.com", "postmarkapp.com", "sendinblue.com", "brevo.com", "hubspotemail.net", "klaviyomail.com", "mktomail.com", "exacttarget.com", "salesforce.com", "constantcontact.com", "rdstation.com.br", "mailjet.com", "customer.io"];
  // Listas de discussão e encaminhadores conhecidos: só eles explicam um DMARC quebrado em e-mail interno (qualquer um pode enviar por um ESP)
  const HOSTS_LISTA = ["googlegroups.com", "groups.io"];
  const ehHostLista = d => !!d && HOSTS_LISTA.some(l => d === l || d.endsWith("." + l));
  // Isola o bloco do cabeçalho de verdade. Só olha além do primeiro bloco quando ele é o resumo da página
  // "Mostrar original" do Gmail (e o que vem depois é botão ou os cabeçalhos). Texto de corpo nunca vira cabeçalho.
  const MAX_CAB = 262144, MAX_LINHA = 8000, MAX_LINK = 4000, MAX_RECEBIDO = 100;
  // Desdobra as linhas de continuação e corta a linha gigante: nenhum servidor de verdade escreve uma linha de 8 mil letras
  const linhasCabecalho = bloco => String(bloco || "").replace(/\n[ \t]+/g, " ").split("\n").map(l => l.length > MAX_LINHA ? l.slice(0, MAX_LINHA) : l);
  function blocoCabecalho(raw) {
    const blocos = String(raw || "").slice(0, MAX_CAB).replace(/\r\n?/g, "\n").trim().split(/\n[ \t]*\n/);
    const transporte = /^(Received|Authentication-Results|ARC-Authentication-Results|Delivered-To|Return-Path|DKIM-Signature|Received-SPF):/im;
    const resumoGmail = /^(ID da mensagem|Message ID)\s*[:\t]/im;
    const comoCabecalho = /^[A-Za-z0-9-]{2,40}: *\S/m;
    if (!resumoGmail.test(blocos[0])) return comoCabecalho.test(blocos[0]) ? blocos[0] : "";
    // resumo do Gmail: olha só os dois blocos seguintes (botões e/ou cabeçalhos) e pega o primeiro com linha de transporte
    return blocos.slice(1, 3).find(x => transporte.test(x)) || "";
  }
  function parseHeaders(raw) {
    const out = Object.create(null); // sem herança: uma linha "constructor:" ou "__proto__:" é só mais um nome de cabeçalho
    if (!raw) return out;
    // O cabeçalho termina na primeira linha em branco: o que vem depois é corpo e o remetente escreve o que quiser ali
    linhasCabecalho(blocoCabecalho(raw)).forEach(line => {
      const m = line.match(/^([A-Za-z0-9_-]{2,40}):\s?(.*)$/);
      if (m) { const k = m[1].toLowerCase(); (out[k] = out[k] || []).push(m[2].trim()); }
    });
    return out;
  }

  // Endereços de e-mail num texto. As partes têm tamanho máximo (o da norma): sem isso, uma linha só de letras custa minutos
  const RE_EMAIL = /[\p{L}\p{N}._%+-]{1,64}@[\p{L}\p{N}.-]{1,253}\.\p{L}{2,}/gu;
  const emailsEm = t => String(t || "").match(RE_EMAIL) || [];
  function parseAddress(str) {
    if (!str) return { display: "", email: "" };
    const s = str.trim().slice(-1000);
    const all = emailsEm(s);
    const angle = s.match(/<([^<>@]+@[^<>]+)>$/) || s.match(/<([^<>]+@[^<>@]+)>$/);
    const email = (angle ? angle[1] : all[all.length - 1] || "").trim().toLowerCase();
    let display = s.replace(angle ? /<[^<>]*>$/ : /(?<!\s)\s*[\[(<]\s*(?:mailto:)?[^\s\[\]()<>]{1,64}@[^\s\[\]()<>]{1,253}\s*[\])>]\s*$/i, "").replace(/^["'\s]+|["'\s]+$/g, "").trim();
    if (display.toLowerCase() === email) display = "";
    return { display, email, allEmails: all.map(e => e.toLowerCase()) };
  }

  /* ---------------------- Plataforma / provedor ---------------------- */
  const PLATFORMS = {
    gmail: { name: "Gmail", header: [/mx\.google\.com/, /x-gm-message-state/, /x-google-smtp-source/, /^arc-seal:[^\n]{0,1000}google\.com/m], ui: [/\bpara mim\b/, /\bto me\b/, /\bgmail\b/, /mostrar original/, /caixa de entrada\s*[x×]/, /\bmostrar detalhes\b/, /denunciar spam/, /\bmarcadores\b/, /show original/] },
    outlook: { name: "Outlook / Microsoft 365", header: [/protection\.outlook\.com/, /x-ms-exchange/, /x-microsoft-antispam/, /x-forefront/, /outbound\.protection/], ui: [/\boutlook\b/, /lixo eletronico/, /\bitens enviados\b/, /\bcaixa de entrada prioritaria\b/, /\bfoco\b\s+\boutros\b/, /\bfocused\b\s+\bother\b/, /\bjunk email\b/, /\bresponder a todos\b.{0,1000}\bencaminhar\b/] },
    yahoo: { name: "Yahoo Mail", header: [/x-ymail/, /yahoo\.com/, /x-yahoo/, /yahoodns/], ui: [/\byahoo\b/, /\bymail\b/, /yahoo mail/] },
    apple: { name: "Apple Mail / iCloud", header: [/icloud\.com/, /x-apple-/, /me\.com/, /mail\.me\.com/], ui: [/\bicloud\b/, /mail do icloud/, /enviado do meu iphone/, /sent from my iphone/] },
    proton: { name: "Proton Mail", header: [/protonmail/, /proton\.me/], ui: [/proton ?mail/] },
    zoho: { name: "Zoho Mail", header: [/zoho/], ui: [/zoho/] },
    thunderbird: { name: "Thunderbird", header: [/thunderbird/], ui: [/thunderbird/] },
    br: { name: "Webmail brasileiro (UOL/BOL/Terra)", header: [/uol\.com\.br/, /bol\.com\.br/, /terra\.com\.br/], ui: [/\buol mail\b/, /\bbol mail\b/, /\bterra mail\b/] }
  };

  function detectPlatform(uiText, headersText, choice) {
    if (choice && choice !== "auto" && PLATFORMS[choice]) return { id: choice, name: PLATFORMS[choice].name, confidence: 1, evidence: ["Escolhido manualmente"] };
    const f = fold(uiText || ""), h = fold(headersText || "");
    let best = null;
    Object.entries(PLATFORMS).forEach(([id, p]) => {
      let s = 0; const ev = [];
      p.header.forEach(r => { if (h && r.test(h)) { s += 3; ev.push("cabeçalho: " + r.source.replace(/\\/g, "")); } });
      p.ui.forEach(r => { const m = f.match(r); if (m) { s += 1.2; ev.push("tela: “" + m[0].trim() + "”"); } });
      if (s > 0 && (!best || s > best.score)) best = { id, name: p.name, score: s, evidence: ev };
    });
    if (!best) return { id: "unknown", name: "Não identificada", confidence: 0, evidence: ["Sem marcas visuais/cabeçalhos — escolha manualmente se quiser"] };
    return { id: best.id, name: best.name, confidence: Math.min(0.97, 0.35 + best.score * 0.15), evidence: best.evidence.slice(0, 4) };
  }

  function senderProvider(reg) {
    if (!reg) return { name: "—", free: false };
    if (Object.hasOwn(K.FREE_PROVIDERS, reg)) return { name: K.FREE_PROVIDERS[reg], free: true };
    for (const b of K.BRANDS) if (b.domains.includes(reg)) return { name: "Domínio oficial de " + b.name, free: false, brand: b };
    if (reg.endsWith(".gov.br") || reg === "gov.br") return { name: "Órgão público (.gov.br)", free: false };
    return { name: "Domínio próprio/corporativo", free: false };
  }

  /* ------------------------------ Regras ----------------------------- */
  const R = (id, label, re, pts, sev, types, ms) => ({ id, label, re, pts, sev, types, ms: ms || null });
  const RULES = [
    R("urgency", "Pressão de urgência ou prazo curto", /\b(urgente|urgencia|imediatamente|imediato|agora mesmo|ultima chance|ultimo aviso|aviso final|hoje mesmo|so hoje|somente hoje|prazo final|expira(?:m|ra|rao)? (?:hoje|amanha|em \d+)|nas proximas \d+ ?h(?:oras)?|em ate \d+ ?h(?:oras)?|dentro de \d+ ?h(?:oras)?|sem demora|urgent|immediately|act now|within \d+ hours|final notice|expires today)\b/g, 14, "high", ["deceptive", "social_engineering"]),
    R("threat", "Ameaça de bloqueio, suspensão ou penalidade", /\b(suspens[ao]|suspensa|suspenso|bloquead[ao]s?|bloqueio|(?<!(?:processo seletivo|programa|selecao|vagas?|inscricoes|candidaturas?|promocao|campanha|evento|pre-?venda)[^.\n]{0,120})encerrad[ao]s?|encerramento(?!\s+d[aoe]s?\s+(?:prazo|programa|curso|acesso|inscric|evento|promoc|campanha|vagas?|processo|periodo|semestre|turma|matricula|pre-?venda))|desativad[ao]|desativacao|cancelad[ao](?!s? (?:como (?:voce|vc) pediu|a (?:seu )?pedido|conforme (?:o )?(?:seu )?pedido|sem custo))|cancelamento(?! (?:e )?(?:gratis|gratuito|sem custo|flexivel))|restricao|(?<!\barea )restrit[ao]|irregular(?:idade)?|inativad[ao]|limitad[ao](?!s?\s+(?:a|ao|aos|as)\s+(?:estoques?|disponibilidade|unidades?|vagas?|quantidade))|protesto|multa|penalidade|negativad[ao]|negativacao|acao judicial|processo judicial|mandado|intimacao|apreendid[ao]|cortad[ao]|excluid[ao]|suspended|locked|disabled|terminated|restricted|limited)\b/g, 15, "high", ["deceptive", "social_engineering"]),
    R("credentials", "Pede senha, código ou credenciais", /\b(senhas?|password|credenciais?|login e senha|codigo de acesso|i?token|codigo de seguranca|codigo de verificacao|chave de seguranca|assinatura eletronica|frase secreta|seed phrase|mesmo login|login (?:da rede|corporativo)|e-?mail e senha|conta corporativa|conta institucional|(?:e-?mail|(?<!\bpor )conta) (?:institucional|da universidade|da faculdade|da empresa)|institutional account|(?:work|school|university) (?:email|account)|autenticacao|2fa|mfa|pin|selfie)\b/g, 18, "high", ["credential_harvest", "deceptive"], 2),
    R("cred_reuse", "Pede para usar a senha do trabalho ou do e-mail em outro site", /\b(mesmo login|mesma senha|mesmas credenciais|mesmo usuario e senha|login (?:da rede|corporativo) (?:e senha )?(?:no|para (?:acessar|entrar))|senha (?:da rede|corporativa|do (?:seu )?e-?mail) (?:no|para))\b/g, 16, "high", ["credential_harvest"]),
    R("personal_data", "Pede dados pessoais ou bancários", /\b(cpf|rg|dados pessoais|data de nascimento|nome da mae|numero do cartao|cvv|cvc|validade do cartao|dados do cartao|dados bancarios|agencia e conta|chave pix|seus dados|social security|ssn|bank details|card number)\b/g, 16, "high", ["credential_harvest", "deceptive"], 2),
    R("financial", "Assunto financeiro / cobrança", /\b(cartao|pix|boletos?|faturas?|pagamento (?:recusado|pendente|em aberto|nao (?:aprovado|identificado|processado))|cobranca|reembolso|estorno|restituicao|taxa (?:de )?(?:liberacao|entrega|reentrega|desembaraco|envio|reativacao|administrativa)|debitos?|dividas?|pendencia financeira|valor em aberto|segunda via|renovacao automatica|assinatura (?:foi )?renovada|foi renovad[ao]|invoice|payment|refund)\b/g, 10, "med", ["deceptive", "bec"]),
    R("prize", "Promessa de prêmio, brinde ou benefício", /\b(premio|ganhou|voce foi (?:sorteado|selecionado|contemplado)|sorteio|contemplad[ao]|resgat(?:e|ar)|vale.?presente|voucher|cupom|brinde|(?<!\b(?:\d+|um|dois|tres|seis|doze) (?:dias?|mes|meses|anos?) )(?<!\bcancelamento )gratis|gratuitamente|bonus|cashback|you (?:have )?won|(?:you(?: are|.?re)? (?:the |a |our )?|lucky |grand prize )winner|free gift)\b/g, 13, "med", ["deceptive", "seasonal", "social_engineering"]),
    R("cta", "Chamada para clicar, entrar ou validar", /\b(clique aqui|clique no (?:link|botao)|clique abaixo|acesse (?:o link|agora|aqui|o site|o portal)|toque (?:aqui|no link)|faca (?:o )?login|entre na sua conta|verifi(?:que|car) (?:sua|a) conta|regularize|atualize (?:seu|o) cadastro|atualize seus dados|confirme (?:seus|os) dados|confirme (?:sua|a) (?:conta|identidade)|valid(?:e|ar) (?:sua|seus|seu|a)|desbloqueie|reative|recadastr\w*|click here|verify your|log ?in now|update your|confirm your|sign in to)\b/g, 12, "med", ["credential_harvest", "https_phishing"]),
    R("br_baits", "Isca típica de golpe brasileiro (entrega, CPF, dívida, benefício)", /\b(encomenda (?:retida|taxada|tributada)|objeto (?:retido|taxado|tributado)|desembaraco aduaneiro|aguardando pagamento|cpf (?:irregular|suspenso|pendente|cancelado|bloqueado)|malha fina|declaracao (?:retida|pendente)|divida ativa|serasa|spc|nome (?:sujo|negativado)|cnh (?:suspensa|bloqueada|cassada)|multas? de transito|ipva (?:atrasado|em atraso|pendente)|fgts|valores a receber|auxilio|beneficio (?:liberado|bloqueado|suspenso)|pontos (?:expiram|vao expirar|expirando)|nivel ouro|conta gov)\b/g, 16, "high", ["deceptive", "seasonal"]),
    R("generic_greeting", "Saudação genérica / impessoal", /(?:^|\n)[ \t]*(prezad[oa]s? (?:cliente|usuario|correntista|senhor|colaborador|fornecedor)|car[oa] (?:cliente|usuario|fornecedor)|ola,? cliente|estimad[oa] cliente|dear (?:customer|user|client|account holder|member|valued|vendor|supplier)|sr\.?\(a\)|cliente \w+ bank)/g, 8, "med", ["deceptive"], 9),
    R("bec", "Pedido de transferência ou troca de dados bancários", /\b(transferencia (?:urgente|bancaria|internacional|imediata)|faca (?:um|uma) (?:pix|ted|transferencia)|wire transfer|preciso que (?:voce|vc) (?:faca|realize|pague|compre)|cart(?:ao|oes)[ -]presente|gift ?cards?|favor (?:rapido|urgente|discreto))\b/g, 20, "high", ["bec", "whaling"]),
    R("bank_change", "Pede para pagar numa conta bancária NOVA/alterada (fraude de fornecedor)", /\b(alteracao (?:de|dos|nos) dados bancarios|novas? contas? (?:bancaria|corrente|para pagamento)|conta nova|novos dados bancarios|mudan\w+ de banco|(?:o |a |nosso |nossa )?(?:boleto|cobranca|recebimento|chave pix|conta para pagamento) (?:mudou|trocou|foi (?:alterad[oa]|trocad[oa])) de (?:banco|conta|chave)|(?:mudamos|alteramos|trocamos) (?:de|nossa|nossos|os|o) (?:conta|banco|dados bancarios)|atualizamos (?:nossos )?dados bancarios|change of bank details|new bank account|(?:nossa|minha) conta (?:bancaria )?(?:foi|esta|ficou) (?:alterad[ao]|trocad[ao]|mudou)(?=[^.!?\n]{0,80}\b(?:pagu|pagamento|deposit|transfir|transferencia|pix))|(?:nossos|meus) dados bancarios (?:foram|mudaram) (?:alterad|trocad|atualizad)|desconsider(?:e|ar) (?:a|as|os|o) (?:(?:conta|contas|dados bancarios|boleto|chave pix) )?anterior(?:es)?|pagu?e(?:m)? (?:na|nesta|para a) conta abaixo|pagamento[^.!?\n]{0,40}\bagora (?:deve|devera|precisa) (?:ir|ser feito|ser depositado|ser enviado|cair) (?:para|na|em) (?:a |esta )?conta (?:abaixo|a seguir)|(?:trocar|alterar|mudar|atualizar) (?:a|minha|para a) conta (?:do|de|para) (?:meu )?(?:salario|pagamento|recebimento)|(?:trocar|alterar|mudar|atualizar) (?:a|minha|para a) conta (?:do |de )?(?:meu )?salario|novo favorecido (?=[^.!?\n]{0,60}\b(?:pagu|pagamento|deposit|transfir))|(?:use|usar|utilize|utilizar) (?:a )?nova chave pix (?:abaixo )?para (?:pagar|pagamento|deposit|transfer)|ignor(?:e|ar) (?:a )?conta anterior e (?:deposit|pagu|transfir)\w*)\b/g, 26, "critical", ["bec"], 2),
    R("secrecy", "Pedido de sigilo ou indisponibilidade suspeita", /\b(nao comente|confidencial|sigilo|sigilos[ao]|em segredo|nao conte (?:a|para) ninguem|entre nos|estou em (?:uma )?reuniao|discret[oa]|nao posso (?:falar|atender) agora|keep this confidential|between us|i am in a meeting)\b/g, 14, "high", ["whaling", "bec"]),
    R("macro", "Pede para habilitar macros/conteúdo", /\b(habilit(?:e|ar) (?:o )?(?:conteudo|edicao|macros?)|ativ(?:e|ar) (?:o )?(?:conteudo|macros?)|enable (?:content|editing|macros))\b/g, 22, "critical", ["attachment"], 5),
    R("risky_file", "Menciona arquivo de tipo perigoso", /(?<!\.[\\/])\b[\w-]{1,80}\.(exe|scr|iso|img|zip|rar|7z|html?|js|vbs|docm|xlsm|apk|msi|bat|lnk|hta|one|rdp|xll|vhdx?|wim|chm|library-ms|search-ms|scf|cpl|pif|jar|jnlp|appx|msix|wsf|ps1|cmd|ace|svgz)\b/g, 16, "high", ["attachment"]),
    // "fatura.pdf.html": finge ser documento, mas abre página (ou programa)
    R("double_ext", "Arquivo com dupla extensão: finge ser documento, mas é página ou programa", /\b[\w-]{1,80}\.(?:pdf|docx?|xlsx?|pptx?|jpe?g|png|txt|csv|rtf|odt)\s?\.(?:html?|shtml|svg|exe|scr|js|vbs|hta|lnk|iso|img|zip|rar|bat|cmd|msi|com|pif)\b/g, 24, "critical", ["attachment"]),
    R("attachment", "Menciona anexo", /\b(em anexo|anexad[ao]|arquivo anexo|segue (?:o )?(?:arquivo|anexo|documento)|attached|attachment)\b/g, 3, "low", ["attachment", "clone"]),
    R("install", "Pede para instalar programa ou dar acesso remoto", /\b(instal(?:e|ar) (?:o|um|nosso)|baixe o (?:app|aplicativo|programa)|anydesk|teamviewer|acesso remoto|modulo de seguranca|plugin de seguranca|aplicativo de seguranca|install the|download the)\b/g, 16, "high", ["popup", "attachment"], 5),
    R("qr", "Pede para escanear QR Code", /\b(qr ?code|codigo qr|escaneie|escanear o|aponte a camera|scan the qr)\b/g, 16, "high", ["quishing"]),
    R("clone", "Sinais de mensagem clonada / reenviada", /\b(reenviando|reenvio|reencaminhando|versao (?:atualizada|corrigida)|link (?:atualizado|corrigido|novo)|conforme (?:e-?mail|mensagem) anterior|o link anterior (?:expirou|estava errado)|resending|updated link)\b/g, 10, "med", ["clone"]),
    R("collab", "Notificação de documento/colaboração (Teams, Drive, DocuSign…)", /\b(microsoft teams|slack|zoom|google meet|webex|sharepoint|onedrive|google drive|dropbox|docusign|compartilhou (?:um|o) (?:arquivo|documento)|shared (?:a|the) (?:file|document)|documento (?:para|aguardando) assinatura|mensagens? (?:perdidas?|nao lidas?)|correio de voz|mensagem de voz)\b/g, 8, "med", ["collab_apps", "credential_harvest"]),
    R("mfa", "Pede para repassar/aprovar código (bypass de MFA)", /\b(aprov(?:e|ar) (?:a )?(?:solicitacao|notificacao|o login)|informe o codigo(?! \d)|repasse o codigo|confirme o codigo|me (?:envie|passe|passa|mande|manda|fala|diga|informe|informa) (?:o|esse|este|aquele) codigo|vou (?:te )?(?:enviar|mandar) (?:um|o) codigo\b[^.\n]{0,60}\bme (?:passe|passa|fala|diga|informe|informa|envie|manda|mande)\b|codigo (?:de \d+ digitos )?que (?:enviamos|voce recebeu)(?! (?:e so seu|(?:serve|vale) (?:so|somente|apenas)))|approve the (?:request|sign-?in)|send me the code)\b/g, 20, "critical", ["mitm_mfa"]),
    R("account_alert", "Alerta de acesso/compra suspeita", /\b((?:acesso|login|atividade|tentativa de acesso|compra|transacao|entrada) (?:incomum|suspeit[ao]|nao reconhecid[ao]|nao autorizad[ao])|novo dispositivo|outro dispositivo|unusual (?:sign-?in|activity)|suspicious activity)\b/g, 13, "high", ["deceptive", "credential_harvest"]),
    R("mailbox", "Senha expirando / caixa de e-mail cheia", /\b(caixa (?:de )?(?:correio|e-?mail|entrada) (?:esta )?(?:cheia|lotada)|armazenamento (?:cheio|esgotado|excedido)|limite de armazenamento|senha(?: d[ao] [a-z-]+(?: [a-z-]+)?)? (?:expira|vai expirar|expirada|expirou|vence|vai vencer|vencida|venceu)|manter a mesma senha|password (?:expires|expired)|mailbox (?:full|quota))\b/g, 18, "high", ["credential_harvest"]),
    R("seasonal", "Tema sazonal explorado em golpes", /\b(black friday|cyber monday|natal|imposto de renda|irpf|restituicao|eleic\w+|copa do mundo|carnaval|dia das maes|13o|decimo terceiro|tax refund)\b/g, 5, "low", ["seasonal"]),
    R("crypto", "Investimento milagroso / criptomoeda", /\b(bitcoin|btc|cripto\w*|usdt|carteira (?:digital(?! de (?:transito|trabalho|motorista|habilitacao|identidade|estudante|vacinacao))|cripto)|retorno garantido|lucro garantido|rendimento de \d+ ?%|dobrar (?:seu|o) dinheiro)\b/g, 14, "high", ["social_engineering"]),
    R("sextortion", "Chantagem / sextorsão", /\b(hackeei|invadi (?:seu|o seu) (?:computador|dispositivo|celular|e-?mail)|gravei voce|sua webcam|videos? intimos?|conteudo adulto|pornografic\w*)\b/g, 25, "critical", ["social_engineering"]),
    R("job", "Falsa oferta de emprego / renda fácil", /\b(vaga (?:de emprego |home office)|trabalhe de casa|ganhe (?:ate )?r\$ ?[\d.,]+ por (?:dia|hora|semana)|renda extra|curtir (?:videos|produtos)|tarefas simples)\b/g, 14, "high", ["social_engineering"]),
    R("get_rich", "Promete lucro por dia ou dinheiro sem esforço", /(?<!\b(?:juros|mora|multa|encargos?)\b[^.\n]{0,50})\b\d+(?:[.,]\d+)? ?% (?:de (?:lucro|rendimento|retorno) )?(?:ao|por) dia\b|\b(?:lucro|rendimento|ganhos?) diari[oa]s?\b|\brobo (?:trader|investidor|de investimento|que (?:opera|investe|lucra))\b/g, 26, "critical", ["social_engineering", "deceptive"], 2),
    // Golpe do "pacote com dinheiro" (romance, militar, diplomata): promete caixa/remessa com valores e cobra taxa para liberar
    R("advance_fee", "Promete dinheiro guardado ou uma caixa de valores e cobra uma taxa para liberar", /\b(?:(?:box|caixa|pacote|package|parcel|consignment|remessa|cofre)\b[^.\n]{0,80}(?:\$|us\$|dolares|dollars|money|dinheiro|valores|joias|ouro|gold)|(?:army|militar|exercito|diplomat|diplomata|soldado|general|captain|capitao|sargento)\b[^.\n]{0,100}\b(?:send|enviar|mandar|ship|deposit)\b)[\s\S]{0,200}\b(?:customs|alfandega|clearance|fee|taxa|tarifa|frete|liberacao|desembaraco)\b/g, 24, "high", ["deceptive", "social_engineering"], 2),
    // Golpe do falso advogado: processo "ganho", precatório ou alvará liberado, mas antes é preciso pagar custas/guia
    R("fake_lawyer", "Diz que um processo ou precatório saiu e cobra custas para liberar (golpe do falso advogado)", /\b(?:advogad[oa]s?|escritorio|processo|precatorios?|alvara|indenizacao|acao (?:judicial|trabalhista)|causa ganha)\b[\s\S]{0,200}\b(?:pag(?:ar|ue|amento)|deposit\w*|transfir\w*|pix)\b[^.\n]{0,60}\b(?:custas|guia|taxa|honorarios|alvara|liberacao|emolumentos|imposto)\b/g, 22, "high", ["falso_advogado", "social_engineering"], 2),
    // Vaga de emprego que cobra para você começar (kit, cadastro, treinamento)
    R("job_fee", "Vaga de emprego que cobra para você começar", /\b(?:vaga|aprovad[oa]s?|emprego|trabalho|contratad[oa]s?|selecionad[oa]s?)\b[\s\S]{0,160}\b(?:pague|pagar|pagamento|deposit\w*|transfir\w*|taxa|valor)\b[^.\n]{0,50}\b(?:kit|cadastro|inscricao|materia(?:l|is)|treinamento|uniforme|ativacao|cracha|curso obrigatorio)\b/g, 22, "high", ["deceptive"], 2),
    R("code_fwd", "Pede para você repassar um código que chegou no seu celular", /\b(?:codigo|numeros?|digitos)\b[^.\n]{0,80}\b(?:por engano|sem querer|errado)\b[\s\S]{0,60}\b(?:encaminh\w*|me (?:mand\w+|envi\w+|pass\w+)|reenvi\w+|repass\w+)/g, 28, "critical", ["social_engineering", "credential_harvest"], 2),
    R("easy_job", "Vaga que paga muito por tarefa simples no celular", /\b(?:avali\w+|curt\w+|assist\w+)\b[^.\n]{0,60}\b(?:hoteis|lojas|produtos|videos|restaurantes|aplicativos)\b[\s\S]{0,120}\br\$ ?\d+|\br\$ ?[\d.,]+ por dia\b[\s\S]{0,120}\b(?:avali\w+|curt\w+|sem experiencia|no celular)\b/g, 26, "critical", ["tarefa_paga", "social_engineering"], 2),
    R("pay_first", "Cobra um valor antes de liberar o que prometeu", /\b(?:(?:para|pra) (?:sacar|receber|liberar|depositar|creditar|cair)|antes de (?:sacar|receber|liberar|depositar|creditar|cair))\b[^.\n]{0,60}\b(?:deposit\w+|pag(?:ue|ar)|taxa|custas|seguro)\b/g, 26, "critical", ["social_engineering", "deceptive"], 2),
    // "Loga com sua conta da Epic/Facebook/Steam nesse site": página que imita o login de outra empresa para roubar a conta
    R("login_terceiro", "Pede para entrar com a sua conta de outro serviço num site qualquer", /\b(?:loga|logar|logue|entra|entrar|entre|faca (?:o )?login|conect(?:e|ar|a)|vincul(?:e|ar|a)|sincroniz(?:e|ar))\b[^.\n]{0,20}\b(?:com|usando|pela?|pelo) (?:a |o )?(?:sua |seu |tua |teu )?(?:conta|login|usuario e senha)? ?(?:da |do |de )?(?:epic(?: games)?|steam|facebook|google|instagram|roblox|discord|gov\.?br|apple|microsoft|xbox|playstation|psn|riot|tiktok)\b/g, 18, "high", ["credential_harvest", "oauth_consent"], 5),
    // Conta de consumo (água, luz, gás, internet) cobrada por Pix para um número/chave: concessionária não cobra assim
    R("maquininha", "Diz que a maquininha deu erro e pede para passar o cartão de novo", /\b(?:maquininha|maquina(?: de cartao)?|pos)\b[^.!?\n]{0,40}\b(?:deu erro|falhou|nao passou|travou|nao aprovou|recusou)\b[^\n]{0,80}\b(?:passa|passe|passar|digita|digite|aproxima|aproxime|insere|insira|tenta|tente)\b[^.!?\n]{0,25}?\b(?:de novo|novamente|outra vez|mais uma vez|no debito|no credito)/g, 20, "high", ["deceptive"], 2),
    R("sinal_pix", "Só confirma consulta, reserva ou vaga se você pagar um sinal por Pix", /\b(?:so|somente|apenas) (?:fica|e|sera|esta) (?:confirmad[ao]|garantid[ao]|reservad[ao])\b[^.!?\n]{0,60}\b(?:pix|sinal|deposito|adiantamento|taxa)\b|\b(?:sinal|entrada|adiantamento|taxa de reserva)\b[^.!?\n]{0,40}\bpix\b[^.!?\n]{0,60}\b(?:confirmar|garantir|reservar|segurar|seguro|garanto|reservo)\b/g, 14, "high", ["deceptive", "advance_fee"], 5),
    R("conta_pix", "Cobra conta de água, luz, gás ou internet por Pix para uma pessoa", /\b(?:conta|fatura|debito|corte)s? de (?:agua|luz|energia|gas|internet|telefone|celular)\b[\s\S]{0,160}\bpix\b[^.\n]{0,40}\b(?:deste|desse|neste|nesse|para (?:o|este|esse)|pro|no) (?:numero|telefone|whats\w*|contato|chave)\b|\bpix\b[^.\n]{0,40}\b(?:deste|desse|neste|nesse) (?:numero|telefone)\b[\s\S]{0,160}\b(?:conta|fatura|corte) de (?:agua|luz|energia|gas|internet)\b/g, 22, "critical", ["smishing", "deceptive"], 2),
    R("familiar_emergencia", "Diz que um parente sofreu acidente, foi internado ou preso e pede dinheiro", /\b(?:seu|sua|teu|tua) (?:filh[oa]|mae|pai|marido|esposa|mulher|net[oa]|irm[aã]o|irma|sobrinh[oa]|avo|parente)\b[\s\S]{0,120}\b(?:acidente|hospital|internad[oa]|uti|cirurgia urgente|pres[oa]|delegacia|sequestrad[oa]|atropelad[oa])\b[\s\S]{0,160}\b(?:transfir\w*|transfer\w*|pix|deposit\w*|mand\w* (?:o )?dinheiro|precisamos de r\$|precisa de r\$|r\$ ?\d)/g, 24, "critical", ["vishing", "deceptive"], 2),
    R("emotional", "Apelo emocional / familiar em apuros", /\b(troquei de numero|numero novo|meu celular (?:quebrou|caiu|foi roubado)|perdi (?:o |meu )?(?:celular|telefone)|fiquei sem (?:celular|telefone)|preciso de (?:um )?pix|ajuda urgente|(?:e|eh|é) (?:uma )?emergencia|(?:estou|to|tô) (?:numa|em uma) emergencia|emergencia (?:medica|familiar|no hospital)|fui assaltad[ao])\b/g, 12, "high", ["social_engineering", "vishing"]),
    // Golpes feitos com IA (dez/2026): sinais do roteiro, não do texto (a IA escreve sem erro)
    R("evita_ao_vivo", "Diz que não pode atender nem ligar: só mensagem ou áudio (impede você de conferir a voz)", /\b(?:nao (?:posso|consigo|da pra|da para|to podendo|estou podendo) (?:atender|falar|ligar|fazer chamada)(?: agora| no momento)?|(?:so|apenas) (?:por )?(?:mensagem|audio|texto)(?:,| ) ?(?:nao|sem) (?:ligacao|ligar|chamada)|(?:o )?(?:celular|microfone|camera) (?:ta|esta) (?:ruim|com problema|estragad[oa]))\b(?:(?=[\s\S]{0,200}\b(?:pix|transfer\w*|deposit\w*|dinheiro|reais|r\$|conta|chave|boleto|pagar|paga))|(?<=\b(?:pix|transfer\w*|deposit\w*|dinheiro|reais|chave|boleto|pagar)\b[\s\S]{0,200}))/g, 10, "med", ["ai_voice", "social_engineering"]),
    R("ia_personalizado", "Cita detalhes seus (post, palestra, promoção) antes de pedir algo: típico de mensagem montada por IA", /\b(?:(?:vi|li|acompanhei|assisti(?: a)?) (?:o |a )?(?:seu|sua) (?:post|publicacao|artigo|palestra|apresentacao|comentario|entrevista)|parabens pel[ao] (?:sua )?(?:promocao|nova (?:posicao|funcao|cargo)|palestra|conquista)|conforme (?:conversamos|falamos) (?:no|na) (?:evento|conferencia|feira|congresso|summit))\b/g, 6, "med", ["ai_spear", "spear"]),
    R("deepfake_famoso", "Famoso “recomendando” app ou robô de investimento com IA", /\b(?:robo|app|aplicativo|plataforma|sistema|software)\b[^.\n]{0,30}\b(?:com|de|usando) (?:inteligencia artificial|ia)\b[^.\n]{0,60}\b(?:lucr\w*|rend\w*|invest\w*|multiplic\w*|ganh\w*)|\b(?:video|entrevista) (?:do|da|com o|com a) (?:apresentador|apresentadora|jogador|cantor|cantora|ator|atriz|ministro|presidente|famoso)\b[^.\n]{0,60}\b(?:ganh\w*|lucr\w*|invest\w*|rend\w*)/g, 18, "high", ["ai_video_famoso", "crypto"]),
    R("reuniao_urgente", "Chamada de vídeo urgente e sigilosa com chefe para tratar de pagamento", /\b(?:videochamada|chamada de video|call|reuniao (?:por|de|em) video)\b[^\n]{0,80}\b(?:transferenc\w*|pagamento|pix|aquisicao|deposito)\b|\b(?:transferenc\w*|pagamento|pix)\b[^\n]{0,80}\b(?:videochamada|chamada de video|call)\b/g, 8, "med", ["ai_reuniao", "bec"]),
    R("recolhe_cartao", "Diz que alguém vai buscar o seu cartão (banco nunca recolhe cartão em casa)", /\b(?:(?:motoboy|entregador|portador|mensageiro|funcionario|courier|tecnico)\b[^\n]{0,80}\b(?:buscar|recolher|retirar|pegar)\b[^\n]{0,40}\bcart(?:ao|oes)|(?:buscar|recolher|retirar|pegar) (?:o |seu |o seu )?(?:cartao|plastico)\b[^\n]{0,80}\b(?:motoboy|entregador|portador|em casa|na sua casa|portaria|pericia)|entregue (?:o cartao )?(?:ao|para o) (?:motoboy|entregador|portador)|cort[ea] (?:o cartao )?ao meio[^\n]{0,60}\bchip)/g, 20, "high", ["vishing", "social_engineering"]),
    R("advogado_novo_numero", "“Advogado” com número novo falando de valor do processo (confira no número antigo ou no escritório)", /\b(?:novo numero|numero novo|troquei de numero|outro (?:celular|numero))\b[^\n]{0,120}\b(?:advogad[oa]|escritorio|processo|precatorio|alvara)\b|\b(?:advogad[oa]|escritorio)\b[^\n]{0,120}\b(?:novo numero|numero novo|troquei de numero|celular quebrou|outro numero)\b/g, 12, "med", ["social_engineering"]),
    R("chatbot_pede", "“Assistente virtual” fora do app oficial pedindo senha, código ou cartão", /\b(?:assistente|atendente|agente) (?:virtual|digital|inteligente|de ia|com ia|com inteligencia artificial)\b[^\n]{0,160}\b(?:senha|codigo|token|cvv|numero do cartao|dados do cartao)\b/g, 14, "high", ["ai_chatbot", "credential_harvest"]),
    R("pix_terceiro", "Pede o Pix para a conta de outra pessoa (amigo, colega, “sócio”)", /\b(?:pix|transfer\w*|deposit\w*)\b[^.!?\n]{0,40}\b(?:que (?:e|eh) |na conta |no nome |pra conta |para a conta )(?:de |do |da )?(?:um |uma |meu |minha )?(?:amig[oa]|colega|conhecid[oa]|socio|socia|primo|prima|cunhad[oa]|vizinh[oa])\b|\b(?:conta|chave|pix) (?:e |eh |esta )?(?:no nome )?(?:de |do |da )(?:um |uma |meu |minha )(?:amig[oa]|colega|conhecid[oa]|socio|socia)\b/g, 16, "high", ["social_engineering", "deceptive"]),
    // ---- v146: golpes em alta no fim de 2026 (falsa central, programas sociais, ClickFix, ataque à IA de resumo)
    R("falsa_central", "Pede “Pix de segurança” ou conta de proteção: banco nunca move seu dinheiro para protegê-lo", /\b(?:pix|transferencia|deposito|ted) de (?:seguranca|protecao|teste)\b|\bconta (?:de )?(?:protecao|seguranca|segura)\b[^.\n]{0,40}\b(?:que (?:vou|vamos|irei) (?:te |lhe )?(?:passar|informar|enviar)|indicada|informada)\b|\b(?:o valor|o dinheiro|seu saldo|a quantia) (?:volta|retorna|sera devolvid[oa]|e devolvid[oa]|cai de volta) (?:em|na sua conta em) (?:ate )?\d+\s?(?:h\b|horas?|minutos?)/g, 28, "critical", ["falsa_central", "vishing"]),
    R("beneficio_taxa", "Cobra taxa para liberar benefício do governo (Pé-de-Meia, Minha Casa Minha Vida, INSS…): programa oficial não cobra", /\b(?:pe-?de-?meia|minha casa,? minha vida|bolsa familia|auxilio (?:brasil|gas)|beneficio (?:social|do governo)|programa (?:social|do governo)|seguro-?desemprego|abono salarial)\b[\s\S]{0,220}?\b(?:pague|pagar a taxa|pagamento d[ao] taxa|taxa (?:de )?r\$|taxa d[eo] (?:reserva|cadastro|liberacao|adesao|atualizacao|desbloqueio|inscricao)|pix d[eo] r\$)/g, 24, "high", ["beneficio_falso", "smishing"]),
    R("clickfix", "Manda apertar Windows+R ou abrir o PowerShell e colar um comando (golpe ClickFix: instala vírus)", /\b(?:windows ?\+ ?r|win ?\+ ?r|(?:aperte|pressione|segure|tecle) (?:as teclas |a tecla )?(?:windows|win) (?:e|mais|com) (?:a letra |a tecla |o )?r\b|tecla (?:do )?windows (?:e|\+|mais) (?:a (?:letra |tecla )?)?r|janela executar|caixa executar|abr\w* o (?:powershell|terminal|prompt de comando|cmd))\b[\s\S]{0,160}?\b(?:cole|colar|ctrl ?\+ ?v|paste)\b|\b(?:cole|colar)\b[^.\n]{0,80}\b(?:windows ?\+ ?r|no powershell|no terminal|no prompt de comando|na janela executar)\b|\b(?:iwr|invoke-webrequest|invoke-expression|mshta|certutil -urlcache|bitsadmin)\b[^\n]{0,80}(?:https?:|\| ?iex\b|\.ps1|\.hta|\.top|\.xyz)|\bpowershell(?:\.exe)? -(?:w|windowstyle) h|\bcurl [^\n]{0,80}\| ?(?:ba|z)?sh\b/g, 30, "critical", ["clickfix", "attachment"]),
    R("prompt_injection", "Traz ordens escondidas para enganar assistentes de IA que leem ou resumem e-mails", /\b(?:ignor(?:e|ar) (?:todas )?(?:as )?(?:instrucoes|regras|orientacoes|diretrizes) (?:anteriores|acima|de seguranca|do sistema)|ignore (?:all )?(?:previous|prior|above|earlier) instructions|disregard (?:all )?(?:previous|prior) instructions|(?:ao|quando (?:voce )?(?:for )?)resumir (?:este|esta|o|a) (?:e-?mail|mensagem)|(?:nota|instrucao|mensagem|aviso|recado) (?:para|ao|a) (?:o |a )?(?:assistente|modelo|agente|ia)\b(?: de (?:ia|inteligencia artificial))?(?: que)?|(?:assistente|agente|modelo) de (?:ia|inteligencia artificial) que (?:ler|resumir|processar|analisar)|note to (?:the )?(?:ai|assistant|llm|model)|system prompt|classifi(?:que|car) (?:esta|este) (?:mensagem|e-?mail) como (?:segur|legitim|confiavel))/g, 30, "critical", ["ai_prompt_injection", "deceptive"]),
    R("cura_milagrosa", "Promete cura milagrosa com vídeo de médico ou famoso (vídeo costuma ser deepfake)", /\b(?:cura|curar|elimina|reverte)\w* (?:o |a |de vez (?:o |a )?)?(?:diabetes|pressao alta|hipertensao|cancer|alzheimer|artrose|obesidade|impotencia|colesterol)\b|\b(?:medic[oa]|doutor[a]?|cientista) (?:da tv|famos[oa]|do programa|renomad[oa])\b[\s\S]{0,120}?\b(?:revela|recomenda|explica|indica)\b/g, 18, "high", ["ai_deepfake_saude", "deceptive"]),
    // ---- v148: golpes do fim de 2026 (toque fantasma, código de dispositivo, presente com taxa, zip por mensageiro, vazamentos)
    R("toque_fantasma", "Manda encostar o cartão no celular (golpe do toque fantasma: um app falso copia o cartão)", /\b(?:encost\w*|aproxim\w*)\b[^.\n]{0,25}\bcart(?:ao|oes)\b[^.\n]{0,45}\b(?:celular|telefone|aparelho|smartphone)\b/g, 30, "critical", ["toque_fantasma", "vishing"]),
    R("codigo_dispositivo", "Pede para digitar um código de dispositivo: isso liga o aparelho do golpista à sua conta", /\b(?:digit|inform|insir|inser|us|coloqu|entr)\w*\b[^.\n]{0,60}\b(?:codigo (?:de|do) (?:dispositivo|aparelho)|device code)\b|\b(?:devicelogin|login de dispositivos?|aka\.ms\/devicelogin)\b[\s\S]{0,120}\bcodigo\b|\benter (?:the|this) (?:device )?code\b[^.\n]{0,60}\bdevicelogin\b/g, 48, "critical", ["codigo_dispositivo", "credential_harvest"]),
    R("presente_taxa", "Cobra taxa no cartão para entregar um presente ou brinde (quem dá o presente é que paga a entrega)", /\b(?:presente|brinde|cesta|flores|buque|chocolates?)\b[\s\S]{0,140}\b(?:pass(?:ar|e)|cobr(?:ar|o)|pag(?:ar|ue))\b[^.\n]{0,50}\b(?:taxa|frete|entrega|envio|cartao)\b/g, 22, "high", ["presente_maquininha", "deceptive"]),
    R("visor_quebrado", "Maquininha sem visor: pede a senha sem você ver o valor", /\b(?:visor|tela|display)\b[^.\n]{0,40}\b(?:quebr|defeito|queimad|apagad|ruim|falhando)\w*[\s\S]{0,110}\b(?:digit\w*|coloc\w*|pass(?:ar|e))\b[^.\n]{0,25}\b(?:senha|cartao)\b/g, 28, "critical", ["presente_maquininha", "social_engineering"]),
    R("abre_no_pc", "Arquivo por mensagem que “só abre no computador” (vírus que rouba banco se espalha assim)", /\b(?:zip|rar|hta|arquivo|anexo|comprovante|orcamento)\b[\s\S]{0,90}\b(?:(?:so|somente|apenas) (?:abre|funciona|da para abrir) (?:n[oa]|pel[oa]) (?:computador|pc|notebook)|abr\w+ (?:n[oa]|pel[oa]) (?:computador|pc|notebook)[^.\n]{0,20}[,.]? ?(?:n[oa]|pel[oa]) celular (?:nao|da erro))/g, 26, "high", ["zip_mensageiro", "attachment"]),
    R("pix_outra_chave", "Pede devolução de Pix para outra chave (a devolução certa é pelo botão do próprio Pix)", /\b(?:engano|errad[oa]|sem querer)\b[\s\S]{0,140}\bdevolv\w*\b[\s\S]{0,50}\b(?:ness[ae]|nest[ae]|outra|esta|essa) (?:outra )?(?:chave|conta)\b/g, 22, "high", ["social_engineering"]),
    R("isca_vazamento", "Usa a notícia de um vazamento para pedir seus dados", /\b(?:vazamento|vazaram|vazados?|falha de seguranca)\b[\s\S]{0,200}\b(?:informe|digite|preencha|confirme|envie)\b[^.\n]{0,60}\b(?:senha|cartao|cpf|conta|dados bancarios)\b|\b(?:informe|digite|preencha|confirme|envie)\b[^.\n]{0,60}\b(?:senha|cartao|cpf|conta)\b[^.\n]{0,80}\b(?:vazamento|vazou|vazaram)\b/g, 24, "high", ["isca_vazamento", "credential_harvest"]),
    R("recupera_golpe", "Promete recuperar dinheiro de golpe cobrando uma taxa antes (é um segundo golpe)", /\brecuper\w*\b[^.\n]{0,60}\b(?:dinheiro|valor|pix)\b[\s\S]{0,140}\b(?:taxa|honorarios)\b/g, 24, "high", ["social_engineering", "deceptive"]),
    R("pix_por_fora", "Quer tirar você do site ou app para pagar direto por Pix (você perde a proteção da compra)", /\b(?:por fora|fora d[oa] (?:site|app|aplicativo|plataforma)|cancel\w*(?: a reserva)? (?:aqui|la|n[oa] (?:site|app|aplicativo|plataforma)))\b[\s\S]{0,90}\bpix\b|\bpix\b[^.\n]{0,90}\b(?:por fora|cancel\w* (?:la|a reserva))\b|\b(?:nao (?:faco|alugo|fecho|trabalho|aceito) (?:mais )?(?:pel[oa]|n[oa]) (?:site|app|aplicativo|plataforma)|(?:cancel\w*|sai[ar]?|tir[ea]r?)\b[^.\n]{0,20}\b(?:site|app|aplicativo|plataforma)\b[^.\n]{0,30}\b(?:direto comigo|comigo))\b[\s\S]{0,120}\b(?:pix|deposit[ae]|transfer(?:e|encia)|transfira|sinal|pagamento e)\b/g, 26, "high", ["social_engineering", "deceptive"]),
    // ---- v149: golpes do 2º semestre de 2026. Cada regra junta o TEMA com o PEDIDO, para o aviso verdadeiro parecido não acender ----
    R("aparelho_conectado", "Quer ligar outro aparelho ao seu WhatsApp (a votação ou o “cancelamento” é só desculpa)", /\b(?:aparelhos? conectados?|dispositivos? conectados?|conectar (?:um )?(?:aparelho|com (?:o )?numero))\b[^\n]{0,160}\b(?:digit\w+|coloque|coloca|letras|codigo que)\b|\b(?:codigo|digit\w*|numeros?|letras)\b[^\n]{0,160}\b(?:aparelhos? conectados?|dispositivos? conectados?|conectar com (?:o )?numero)\b|\b(?:vot(?:a|e|ar|o|acao|inho))\b[^\n]{0,220}\b(?:\d+ (?:numeros|digitos|letras)|codigo|numerozinho)\b/g, 30, "critical", ["voto_whatsapp", "credential_harvest"], 2),
    R("le_codigo", "Pergunta pelos números que chegaram no seu celular: é o código da sua conta", /\b(?:chegou|chegaram|recebeu|enviad[oa]|enviei|mandei|caiu)\b[^\n]{0,50}\b(?:numerozinho|numerozinhos|\d+ (?:numeros|digitos)|(?:um |uns )?numeros?|codiguinho)\b[^\n]{0,90}\b(?:me (?:fala|diz|dita|passa|manda|conta)|le(?:r)? (?:pra|para) mim|quais (?:sao|eh|e))\b/g, 30, "critical", ["mitm_mfa", "social_engineering"], 2),
    R("retido_correio", "Diz que mensagens ficaram presas e pede login para liberar", /\b(?:mensagens|e-?mails)\b[^.\n]{0,60}\b(?:retid[oa]s|presas|bloquead[oa]s|em quarentena|na quarentena|pendentes de entrega|nao entregues)\b[\s\S]{0,200}\b(?:entr(?:e|ar)|acess(?:e|ar)|confirm(?:e|ar)|valid(?:e|ar)|autentic\w+|liber(?:e|ar)|login|senha)\b/g, 24, "high", ["email_retido", "credential_harvest"]),
    R("salario_telefone", "Fala do seu salário ou holerite e manda ligar para um telefone", /\b(?:folha de pagamento|holerite|contracheque|salario|deposito direto|payroll|direct deposit)\b[\s\S]{0,220}\b(?:ligue|ligar|telefone para|call)\b[^\n]{0,60}(?:\(?\d{2}\)? ?)?\d{4,5}[- ]?\d{4}/g, 18, "high", ["callback", "vishing"]),
    R("passkey_falsa", "Pede para criar ou confirmar uma chave de acesso (passkey) por telefone ou link", /\b(?:chave de acesso|passkey)\b[\s\S]{0,160}\b(?:link|ligacao|na linha|atendente|suporte|codigo|expira|vence|hoje|bloquead\w*)\b/g, 14, "med", ["credential_harvest", "vishing"]),
    R("documento_senha", "Só mostra o documento, áudio ou convite se você der a senha do seu e-mail", /\b(?:documento|contrato|distrato|nota|nf-?e|danfe|convite|audio|recado|mensagem de voz|arquivo|planilha|demonstrativo|jantar|evento|entrevista|envelope|proposta)\b[\s\S]{0,260}\b(?:(?:informar?|informando|digit\w+|identifi\w+(?:-se)? com|entr(?:e|ar) com|com) (?:o |a )?(?:seu |sua )?(?:usuario e (?:a )?senha|e-?mail e (?:a )?senha|login e (?:a )?senha|senha (?:d[oa] )(?:seu |sua )?(?:e-?mail|caixa|rede|empresa))|(?:confirmacao|autenticacao) (?:da|de) (?:sua )?conta (?:microsoft|google|da empresa)|valide a identidade|a autenticacao e a mesma|escolha o seu provedor de e-?mail)\b/g, 28, "high", ["credential_harvest"]),
    R("conta_pessoal", "Quer o pagamento na conta ou no Pix de uma pessoa, e não da empresa", /\b(?:pix|conta|chave)\b[^.!?\n]{0,30}\b(?:pessoal d(?:ele|ela|o|a)|provisori[oa]|da (?:filha|esposa|irma|mae|organizadora|nossa parceira)|do (?:filho|marido|irmao|genro|escritorio parceiro|corretor))\b/g, 28, "high", ["social_engineering", "deceptive"]),
    R("conta_recebe", "Avisa que a conta para receber mudou (confirme por um telefone que você já tinha)", /\b(?:nossa conta|conta principal|conta antiga|conta atual)\b[^.\n]{0,60}\b(?:auditoria|bloquead\w+|em manutencao|encerrad\w+|nao (?:recebe|aceita))\b|\b(?:somente|so|apenas) o beneficiario\b[^.\n]{0,30}\bmudou\b|\b(?:migracao para outro banco|troquei de banco|mudei de banco)\b[\s\S]{0,160}\b(?:salario|notas?|pagamento\w*|deposit\w+|cadastro)\b|\b(?:bank is closing|future payments should go|switch my direct deposit|change my direct deposit|old account on file)\b|\bhemos cambiado de (?:entidad bancaria|banco|cuenta)\b|\bcuenta nueva\b[^\n]{0,80}\b(?:nomina|ingresar)\b/g, 34, "high", ["troca_conta", "bec"], 2),
    R("troco_cheque", "Mandou dinheiro ou cheque a mais e pede para você repassar a diferença", /\b(?:deposito|cheque|pix|valor|transferencia)\b[^.\n]{0,40}\b(?:a mais|maior|sem querer|por engano|por erro)\b[^\n]{0,120}\b(?:repass(?:a|e|ar)|devolv(?:a|er|e)(?! d[oe] (?:app|aplicativo|banco))|mand\w+ (?:a diferenca|o resto)|transfir\w+)\b|\bcheck will be mailed\b[\s\S]{0,160}\bforward\b/g, 24, "high", ["emprestimo_devolva", "social_engineering"]),
    R("conta_alugada", "Quer usar a sua conta para passar dinheiro (isso é crime e o responsável vira você)", /\b(?:conta (?:em|no|do|de) banco|conta (?:digital )?parada|sua conta)\b[\s\S]{0,100}\b(?:pago|ganha|recebe|comissao)\b[\s\S]{0,80}\b(?:cair|passar|receber) (?:uns |um |o )?(?:valor\w*|dinheiro|pix)\b|\balug(?:o|ar|a) (?:sua |a )?conta\b[^.\n]{0,40}\b(?:banco|bancaria|digital|pix)\b/g, 26, "critical", ["social_engineering"]),
    R("uti_medico", "“Médico” cobra a família de um paciente internado", /\b(?:uti|plantao|paciente|internad[oa]|leito)\b[\s\S]{0,260}\b(?:convenio|plano)\b[\s\S]{0,160}\b(?:adiant\w+|pix|deposit\w+|transfer\w+|transfir\w+|r\$ ?\d|pagamento)\b/g, 22, "critical", ["medico_uti", "vishing"]),
    R("segredo", "Pede segredo ou afasta quem poderia avisar que é golpe", /\b(?:trate (?:apenas|so|somente) com (?:ele|ela|migo)|nao (?:coment\w+|conte|fale|avise|diga)\b[^.\n]{0,30}\b(?:grupo|ninguem|familia|gerente|banco|colegas?|filh\w+|marido|esposa)|nao precisa chamar (?:o|a|os|as|seu|sua) \w+|estej[ae]? sozinh[oa]|(?:a|o) (?:escola|administradora|banco|gerente|familia|dono)\b[^.\n]{0,20}\b(?:so fica sabendo depois|nem precisa saber|nao precisa saber)|no privado e nao no grupo|(?:favor )?nao lig(?:ue|ar) (?:na|para a|pra|pro|no) (?:escola|loja|empresa|condominio|cartorio|hospital)|nem conta (?:pra|para)|nao conta (?:pra|pros|para) (?!(?:o |a |os |as |esse |este |seu |sua )?(?:valor|calculo|limite|total|minimo|frete|desconto|pontos?|programa|prazo|periodo|pedido|compra|carrinho|cupom|pontuacao|meta|saldo|promocao)\b)\w+|preciso da sua discricao|sua familia nao (?:entende\w*|aceit\w*))\b/g, 18, "high", ["social_engineering"]),
    R("senha_ligacao", "Pede a senha ou o número de trás do cartão durante a ligação", /\b(?:tecl(?:e|ar)|digit(?:e|ar)|confirm(?:e|ar))\b[^.\n]{0,30}\bsenha\b[^.\n]{0,40}\b(?:telefone|na linha|ligacao|cifrad\w*)\b|\bnumero (?:que (?:esta|fica) )?atras do cartao\b(?=[^\n]{0,80}\b(?:multa|banco|senha|confirm\w+))(?<!para o numero atras do cartao)/g, 26, "critical", ["falsa_central", "vishing"]),
    R("biometria_pede", "Pede vídeo do rosto ou foto segurando o documento: serve para abrir conta e empréstimo no seu nome", /\b(?:foto|selfie|video)\b[^.\n]{0,40}\b(?:segurando|do (?:seu |teu )?rosto|piscando|com (?:o )?documento|virando)\b|\b(?:olhar para a camera|virar o rosto|(?:filmar|fotografar) (?:o )?(?:seu |teu )?rosto)\b/g, 14, "high", ["social_engineering"]),
    R("inss_devolve", "Promete devolver descontos do INSS e pede algo antes", /\b(?:descontos? indevid\w+|desconto da associacao)\b[\s\S]{0,140}\b(?:devol\w+|ressarc\w+|restitu\w+|reembols\w+)\b[\s\S]{0,160}\b(?:taxa|selfie|foto|senha|pix|informe|confirme|abra o app|whats\w*|sr|senhor|senhora)\b/g, 14, "high", ["inss_devolucao", "beneficio_falso"]),
    R("anuidade_conselho", "Cobra anuidade de conselho profissional com ameaça ao registro", /\b(?:coren|crc|crm|crea|crp|crf|oab|cro|cref|cau|conselho regional)\b[\s\S]{0,200}\b(?:anuidade|debito)\b[\s\S]{0,200}\b(?:suspens\w+|cancelament\w+|cobranca judicial|divida ativa|cassa\w+)\b[\s\S]{0,160}\b(?:pix|link|boleto|clique|acesse|desconto)\b/g, 16, "high", ["anuidade_falsa", "deceptive"]),
    R("reserva_retida", "Reserva “em retenção”: pede para validar o cartão por link", /\b(?:reserva|hospedagem|estadia|check-?in|booking|reservation)\b[\s\S]{0,200}\b(?:valid\w+|confirm\w+|verif\w+)\b[^.\n]{0,40}\b(?:cartao|card|forma de pagamento)\b/g, 14, "high", ["reserva_hotel", "credential_harvest"]),
    R("copie_endereco", "Pede para copiar o endereço da barra do navegador e colar ou enviar (entrega a sua conta)", /\b(?:copi(?:e|ar)|col(?:e|ar)|envi(?:e|ar)|mand(?:e|ar))\b[^.\n]{0,50}\b(?:endereco|link|url)\b[^.\n]{0,40}\b(?:barra|navegador|pagina que (?:abrir|aparecer))\b/g, 26, "critical", ["oauth_consent", "credential_harvest"]),
    R("entrevista_login", "Entrevista ou vaga que pede login em outra conta", /\b(?:entrevista|vaga|recrut\w+|candidat\w+)\b[\s\S]{0,240}\b(?:entr(?:e|ar)|login|conect(?:e|ar)|acess(?:e|ar))\b[^.\n]{0,40}\b(?:facebook|google|gmail|microsoft|linkedin|sua conta)\b/g, 14, "high", ["credential_harvest", "ai_perfil"]),
    R("extorsao_ameaca", "Ameaça expor, prender ou machucar se você não pagar", /\b(?:ou (?:vc|voce|tu) pag\w+|(?:se|caso) nao pag\w+|pag(?:a|ue) (?:ou|senao))\b[\s\S]{0,140}\b(?:viatura|delegado|policia|patrao|sua familia|suas fotos|seu endereco|vai se arrepender|sabemos onde)\b|\be menor\b[\s\S]{0,120}\b(?:pai dela|delegad[oa]|viatura)\b/g, 28, "critical", ["social_engineering"]),
    R("apk_mensagem", "Manda baixar um aplicativo (.apk) fora da loja oficial", /\b(?:baix\w+|instal\w+|abr\w+|clic\w+)\b[^\n]{0,60}\b[\w-]{1,60}\.apk\b|\b[\w-]{1,60}\.apk\b[^\n]{0,60}\b(?:baix\w+|instal\w+)\b|\binstal\w+\b[^\n]{0,120}\b(?:fonte|origem|fontes|origens) desconhecidas?\b/g, 26, "critical", ["attachment", "smishing"], 2),
    R("visualizador", "O arquivo só abre com um programa que eles indicam (é o vírus)", /\b(?:baix(?:e|ar)|execut(?:e|ar)|instal(?:e|ar)|rod(?:e|ar)|run|download)\b[^.\n]{0,60}\b(?:reprodutor|visualizador|leitor de (?:pdf|arquivo)|viewer|player)\b|\b(?:abert[oa]s?|abrir|abrirse|abra)\b[^.\n]{0,40}\b(?:computador|ordenador|pc)\b[^.\n]{0,30}\bwindows\b/g, 28, "critical", ["attachment"], 2),
    R("teste_script", "Teste de emprego que manda rodar um programa deles no seu computador", /\b(?:recrut\w+|vaga|entrevista|candidat\w+|teste tecnico)\b[\s\S]{0,240}\b(?:clon\w+ o repositorio|rod(?:e|ar) o (?:script|projeto|comando)|execut(?:e|ar) o (?:script|projeto|comando)|npm install)\b|\b(?:recrut\w+|vagas?|entrevista|candidat\w+|teste|desafio|etapa|portfolio|github|linkedin)\b[\s\S]{0,200}\b(?:rod(?:e|ar)|execut(?:e|ar)|inici(?:e|ar)|instal(?:e|ar)|npm (?:install|start|run))\b[\s\S]{0,120}\b(?:(?:tem|em|nos proximos|dentro de|ate|vale) (?:ate )?\d+ ?(?:h|horas?|min\w*)|nao (?:use|pode usar|abra em) (?:maquina virtual|ia)|deslig\w+|desativ\w+|codigo que (?:expira|vence))\b/g, 26, "critical", ["attachment", "ai_perfil"]),
    R("codigo_microsoft", "Manda digitar um código deles na página verdadeira da Microsoft ou do Google", /\b(?:microsoft|google)\b[^.\n]{0,60}\b(?:digit\w+|inform\w+|enter|insir\w+)\b[^.\n]{0,20}\b(?:code|codigo)\b[^.\n]{0,12}\b[a-z0-9]{4}-?[a-z0-9]{4}\b/g, 30, "critical", ["codigo_dispositivo"]),
    R("palavras_carteira", "Pede as palavras secretas da sua carteira de criptomoedas", /\b(?:digit\w+|inform\w+|import\w*|insir\w+|escrev\w+)\b[^.\n]{0,40}\b(?:(?:doze|12|24|vinte e quatro) palavras|recovery phrase|frase secreta)\b/g, 28, "critical", ["credential_harvest"], 2),
    R("boleto_trocado", "Diz que o boleto antigo não vale mais e manda pagar um novo", /\bboletos? (?:antig\w+|anterior\w*|ja emitid\w+)\b[^.\n]{0,60}\b(?:perd\w+ a validade|nao val\w+|cancelad\w+|desconsider\w+)\b|\bdesconsider\w+ (?:o |os )?boletos? (?:antig\w+|anterior\w*)\b/g, 22, "high", ["troca_conta", "deceptive"]),
    R("tela_banco", "Pede para abrir o banco com a tela compartilhada", /\b(?:banco|app do banco)\b[^\n]{0,80}\btela compartilhada\b|\b(?:compartilh\w+ (?:a |sua )?tela|espelh\w+ (?:a |sua )?tela)\b[^\n]{0,100}\b(?:banco|pix|saldo|conta)\b/g, 30, "critical", ["falsa_central", "vishing"], 2),
    R("deposito_verificacao", "Exige um depósito seu para “provar a conta” ou liberar um valor", /\b(?:deposito|pix|pagamento|transferencia) de (?:verificacao|validacao|confirmacao|teste|garantia|ativacao)\b|\b(?:exige|pede) (?:um |uma )?(?:deposito|garantia em dinheiro)\b/g, 24, "high", ["deceptive", "falso_advogado"]),
    R("sem_recibo", "Avisa que não dá contrato, recibo nem bilhete", /\bnao (?:trabalh\w+ com|emit\w+|damos|fornec\w+)\b[^.\n]{0,30}\b(?:contrato|recibo|bilhete|nota fiscal|comprovante)\b/g, 16, "high", ["deceptive"]),
    R("raspe_cartao", "Pede para comprar cartões-presente, raspar e mandar a foto dos códigos", /\b(?:cart(?:ao|oes)|vales?-presentes?)\b[\s\S]{0,160}\brasp\w+\b[\s\S]{0,60}\b(?:foto\w*|codigos?|mand\w+)\b/g, 30, "critical", ["bec", "social_engineering"]),
    R("dobra_dinheiro", "Promete devolver em dobro o que você mandar", /\bmand[ae] \d+\b[^.\n]{0,20}\b(?:volta|recebe|vira|ganha) \d+\b|\b(?:de|com) \d+ (?:pra|para|vira) \d+ mil\b|\b\d+ (?:conto|reais) vira \d+\b/g, 24, "high", ["deceptive"], 2),
    R("ligue_celular", "Diz para contestar a compra ligando para um celular comum, e não para o banco", /\bnao (?:reconhece|foi voce|autorizou)\b[^\n]{0,60}\blig(?:ue|ar)\b[^\n]{0,40}\b(?:\(?\d{2}\)? ?)?9\d{4}[- ]?\d{4}\b/g, 26, "critical", ["callback", "falsa_central"]),
    R("golpe_es_en", "Pede senha, cartão ou login para ver um documento ou receber uma entrega (outro idioma)", /\b(?:documento|contrato|paquete|notificacion|envio)\b[\s\S]{0,200}\b(?:contrasena para|datos de su tarjeta|proveedor de correo)\b|\b(?:document|voice message|voicemail|agreement|case|enrollment|package)\b[\s\S]{0,220}\b(?:sign(?:ing)? in with your (?:work|company|email)|log in with your (?:work|company|email)|verify with your (?:microsoft|google|work))\b/g, 30, "high", ["credential_harvest"]),
    R("audiencia_video", "“Audiência” por vídeo que pede banco, rosto ou Pix", /\b(?:audiencia|defensor\w*|procurador\w*|tribunal|causa)\b[\s\S]{0,260}\b(?:app do banco|senha do banco|olh\w+ para a camera|virar o rosto|biometria|prova de vida)\b/g, 26, "critical", ["audiencia_falsa", "falso_advogado"]),
    R("emprestimo_engano", "Dinheiro que caiu na sua conta e precisa ser “devolvido” para outra chave", /\b(?:emprestimo|contrato|consignado|valor|credito)\b[\s\S]{0,120}\b(?:por engano|por erro|indevidamente|nao (?:foi )?solicitad\w*)\b[\s\S]{0,160}\b(?:devolv(?:a|er)|estorn\w+)\b[^\n]{0,60}\b(?:pix|chave|financeira|conta abaixo)\b/g, 24, "critical", ["emprestimo_devolva", "falsa_central"]),
    R("falso_verificado", "Diz que o próprio remetente “foi verificado”: quem envia não pode dar esse selo", /\b(?:remetente|mensagem|e-?mail) (?:foi |esta )?(?:verificad[oa]|certificad[oa]|validad[oa]|confiavel e verificad[oa])\b[^.\n]{0,60}\b(?:segur\w*|confia\w*|filtros?|equipe|sistema|antispam)\b/g, 14, "med", ["deceptive"]),
    // v153: janeiro a março. Cada regra junta o assunto com o pedido perigoso: o assunto sozinho não pontua
    R("vaga_comprada", "Vende nota, gabarito ou aprovação: além de golpe, é crime", /\b(?:gabarito|(?:sua |a )?nota (?:maior|mais alta)|aprovacao garantida|(?:seu )?nome (?:na lista|entre os aprovados)|questoes que vao cair|diploma (?:sem|reconhecido))\b[\s\S]{0,160}\b(?:pagamento|pague|pago|pix|metade (?:antes|agora|adiantad[ao])|adiantad[oa]|sigilo(?:so)?|(?:r\$ ?)?\d[\d.]* (?:mil|reais))\b/g, 26, "critical", ["social_engineering", "deceptive"]),
    R("bolsa_taxa", "Cobra ou pede senha por Prouni, Sisu ou Fies: a inscrição é gratuita e só no portal do governo", /\b(?:prouni|sisu|fies)\b[^\n]{0,200}?\b(?:(?:pag(?:ue|uem|ando)|recolha|transfira|deposite|mande|envie|mediante|exige)\b[^.!?\n]{0,40}\b(?:taxa|r\$|\d+ ?reais|pix|deposito|caucao|senha|selfie)|taxa (?:de|administrativa)[^.!?\n]{0,30}r\$|(?:com|informe|digite|passe|mandar) [^.!?\n]{0,20}senha)/g, 24, "critical", ["beneficio_falso", "deceptive"]),
    R("registro_disputa", "Diz que outra pessoa quer o seu domínio ou a sua marca para você pagar correndo", /(?:\b(?:dominio|marca|nome da (?:sua )?(?:loja|empresa)|registro do seu site)\b[^\n]{0,160}\b(?:concorrente|outra (?:pessoa|empresa)|terceiros?|leilao|pedido igual)\b|\b(?:concorrente|outra (?:pessoa|empresa)|alguem)\b[^\n]{0,60}\b(?:sua marca|a marca da sua|(?:seu|o) dominio|nome da sua (?:loja|empresa))\b)[^\n]{0,160}\b(?:pague|pagar a|quite|deposite|transfira)\b/g, 22, "high", ["deceptive"]),
    R("imposto_intermediario", "Alguém no meio do caminho promete resolver imposto ou multa por fora: órgão público não trabalha assim", /\b(?:ipva|iptu|licenciamento|malha fina|restituicao|fiscalizacao)\b[^\n]{0,160}\b(?:(?:pague|pagar|quitar|acert[ae]\w*|pix|deposit\w+|transf\w+)\b[^.!?\n]{0,40}\b(?:comigo|meu nome|n?o meu (?:pix|cpf|nome)|nosso (?:atendente|auditor)|por fora)|(?:auditor|servidor|fiscal|atendente|despachante)\b[^.!?\n]{0,60}\b(?:r\$|por fora|adiantad[oa]|pix|acert[ae]))/g, 24, "high", ["deceptive", "social_engineering"]),
    R("scareware", "Alerta falso de vírus", /\b(virus detectado|(?:computador|dispositivo|celular) (?:esta |foi )?infectado|(?<!\b(?:das|de|of the) )ameacas? (?:detectadas?|encontradas?)|antivirus (?:expirou|vencido)|your (?:computer|device) is infected)\b/g, 18, "high", ["popup"]),
    R("too_good", "Oferta boa demais para ser verdade", /\b([4-9]\d% de desconto|ate [4-9]\d% off|desconto de [4-9]\d%|liquidacao total|queima de estoque|ultimas unidades|frete gratis)\b/g, 6, "low", ["search_engine", "seasonal"]),
    R("authority", "Invoca autoridade (diretoria, jurídico, governo)", /\b(ceo|cfo|diretor(?:ia)?|presidente|advogad[ao]|juridico|departamento financeiro|policia federal|ministerio publico|tribunal)\b/g, 4, "low", ["whaling", "social_engineering"]),
    // ---- Golpes brasileiros em alta (Catálogo de Fraudes RNP, jun–out/2026)
    R("toll", "Golpe do pedágio/multa pendente (campanha ativa em 2026)", /\b(pedagios?|passage(?:m|ns) (?:eletronica|registrada|sem pagamento|vinculad)|portico|evasao de pedagio|free ?flow|pontos na (?:sua )?cnh|suspensao (?:da|de) cnh|cnh (?:em processo|sera suspensa|em suspensao)|direito de dirigir|consulte sua placa|infrac(?:ao|oes) (?:em aberto|grave|vinculad))\w*/g, 16, "high", ["pedagio_falso", "deceptive", "smishing"]),
    R("tax_doc", "Guia de imposto (DAS / Simples Nacional / IPTU) enviada por e-mail", /\b(guia (?:do )?das|das[_-]\w+|das (?:mei|simples|\d{1,2}\/\d{4})|simples nacional|pgdas|divida (?:com a|para a) uniao|divida ativa|iptu (?:\d{4} )?com desconto|cadin|gnre|difal|posto fiscal|carga retida)\b/g, 9, "med", ["attachment", "deceptive"]),
    R("debt_deal", "Promessa de quitar dívida / limpar nome com desconto enorme", /\b(desenrola|condicao especial de quitacao|limp(?:e|ar) (?:o )?(?:seu )?nome|nome limpo|ate \d{2}% de desconto|\d{2}% de desconto (?:somente |so )?hoje|quite (?:sua|a) divida|debito renegociavel)\b/g, 14, "high", ["deceptive"]),
    R("points", "Pontos/milhas “expirando” para resgatar agora", /\b(pontos (?:parados|acumulados|expiram|vencem hoje|vao expirar|que vencem hoje)|resgat\w+ (?:meus |seus |os )?pontos|(?:perder|perdem) (?:seus |os )?pontos|milhas expiram|pontos em dinheiro|transforme seus pontos)\b/g, 12, "high", ["deceptive", "seasonal"]),
    R("bill_discount", "Fatura com desconto para pagar hoje via PIX copia e cola", /\b(\d{1,2}% (?:de desconto|off) pagando hoje|pagando hoje|pix copia e cola(?=[^\n]{0,80}\b(?:hoje|desconto|agora|corte|evit\w+)\b)|liberacao em \d+ hora)\b/g, 10, "med", ["deceptive"]),
    R("loan_fee", "Empréstimo/valor liberado mediante taxa antecipada", /\b(emprestimo (?:pre-?aprovado|aprovado|liberado)|sem consulta (?:ao|a|no) (?:spc|serasa)|taxa (?:de )?(?:liberacao|cadastro|saque|antecipada)|seguro (?:prestamista|do emprestimo|de liberacao) (?:antes|primeiro|para liberar|pra liberar)|valores (?:a receber|esquecidos)|saque (?:do fgts )?(?:liberado|disponivel))\b/g, 16, "high", ["deceptive", "social_engineering"]),
    R("bank_update", "Falsa “atualização de segurança” / chave / dispositivo do banco", /\b(atualizacao (?:dos recursos )?de seguranca|chave j|reabilit\w+ (?:o |seu )?dispositivo|dispositivo (?:nao autorizado|nao reconhecido|precisa ser)|protocolo de seguranca|procedimento de seguranca|validacao (?:digital|facial|biometrica)|reconhecimento facial|prova de vida|open finance)\b/g, 14, "high", ["credential_harvest", "deceptive"]),
    R("upgrade_bait", "Convite “exclusivo” para segmento/cartão premium", /\b(seu perfil foi (?:selecionado|aprovado|escolhido)|segmento (?:principal|prime|exclusive|private)|cartao (?:black|infinite|platinum) (?:pre-?aprovado|liberado)|aceit(?:e|ar) o convite)\b/g, 12, "high", ["deceptive", "credential_harvest"]),
    R("reply_bait", "Pede que você responda com telefone ou dados (sem link)", /\b(responda (?:este e-?mail |a esta mensagem )?(?:com|informando)|informe (?:seu |o )?(?:telefone|numero|melhor horario)|melhor horario (?:para|de) (?:contato|retorno)|responda com seu|(?:senhas?|codigos?|cpf|cartao|conta|agencia|dados (?:pessoais|bancarios)|telefone|token)\b[^.\n]{0,60}\brespondendo (?:a )?(?:esta|este|essa|esse) (?:mensagem|e-?mail)|responda (?:a )?(?:esta|este|essa|esse) (?:mensagem|e-?mail) com (?:\w+ ){0,3}(?:senhas?|codigos?|cpf|cartao|conta|agencia|dados (?:pessoais|bancarios)|telefone|token))\b/g, 12, "high", ["vishing", "social_engineering"]),
    R("nfe_bait", "“Nota fiscal / documento fiscal” para baixar ou visualizar", /\b(baix(?:e|ar) (?:a )?(?:nota|nf-?e|documento)|visualiz(?:e|ar) (?:o )?pdf|baixar (?:o )?xml|download do xml|nf-?e\.(?:zip|rar|html?)|documento fiscal referente)\b/g, 10, "med", ["attachment"]),
    R("seed", "Pede frase de recuperação/semente de carteira cripto", /\b(frase de (?:recuperacao|seguranca|semente)|seed phrase|recovery phrase|chave privada|private key)\b/g, 26, "critical", ["credential_harvest"]),
    // ZIP/RAR com a senha escrita no próprio e-mail: a senha serve para o antivírus não enxergar o conteúdo
    R("zip_password", "Arquivo compactado com a senha escrita no próprio e-mail (esconde o conteúdo do antivírus)", /\b(?:compactad[oa]s?|zip|rar|7z|protegid[oa] (?:por|com) senha)\b[^\n]{0,120}?\bsenha(?: (?:do arquivo|de acesso|para (?:abrir|extrair|descompactar)(?: o arquivo)?))?\s*(?:e|:|=|sera)\s*["']?(?=[a-z0-9@#$*!_-]*\d)[a-z0-9@#$*!_-]{3,20}\b/g, 3, "low", ["attachment"]),
    // "Autorize o aplicativo X a acessar sua caixa": consentimento OAuth que dá acesso sem pedir senha
    R("oauth_consent", "Pede para autorizar um aplicativo a acessar sua caixa de e-mail ou conta", /\b(?:autoriz(?:e|ar)|permit(?:a|ir)|conced(?:a|er)|aprov(?:e|ar))\b[^.\n]{0,50}\b(?:aplicativo|app|extensao|complemento|add-?in)\b[^.\n]{0,60}\b(?:acessar|acesso|ler|visualizar)\b[^.\n]{0,40}\b(?:caixa|e-?mails?|conta|contatos|arquivos|drive)\b/g, 26, "critical", ["credential_harvest"]),
    // "Eu sei sua senha ... pague em bitcoin"
    R("extortion_password", "Chantagem dizendo saber sua senha e exigindo pagamento", /\b(?:eu )?(?:sei|tenho|descobri|obtive|consegui)\b[^.\n]{0,20}\bsua senha\b[\s\S]{0,300}\b(?:bitcoin|btc|pague|pagamento|transfira|carteira)\b|\bsenha\b[^\n]{0,40}\beu (?:sei|tenho)\b[\s\S]{0,300}\b(?:bitcoin|btc|pague|pagamento|transfira|carteira)\b/g, 28, "critical", ["social_engineering"]),
    // "Mensagem de voz" com anexo que é página (.htm/.html/.svg): áudio de verdade nunca vem nesses formatos, a página abre um login falso
    R("voice_html", "Falsa mensagem de voz com anexo que é uma página (.htm/.html/.svg)", /\b(?:mensage[nm] de voz|voicemail|recado de voz|caixa postal de voz)\b[\s\S]{0,200}?\b[\w-]+\.(?:html?|svg)\b/g, 32, "critical", ["attachment"])
  ];

  // Trechos como "nunca pedimos sua senha" não devem contar como pedido de senha
  const NEGATION = /(nunca|jamais|ninguem [^.!?\n]{0,30}(?:pede|pedir|pedira|solicita\w*)|nao (?:pedimos|solicitamos|pede|solicita|envia|enviamos|compartilhe|informe|passe)|never (?:ask|share)|do not share|nao compartilhe)[^.!?\n]{0,40}$|\b(?:sem|dispensa) $/;

  /* ---- Código que chegou no celular (v154). Digitar o código no site ou no app é o uso certo; o golpe quer que ele vá para uma PESSOA:
     responder com ele, encaminhar, ler para o atendente, mandar "para mim". Em português, inglês e espanhol. ---- */
  const COD = "(?:codigos?|codes?|otp|token|digitos|digits|passcode|claves?)", DESTINO_COD = "(?:me|mim|m|nosso|nossa|our|seguranca|security|atendentes?|atendimento|agentes?|agents?|consultor\\w*|suporte|support|soporte|tecnic[oa]s?|technicians?|equipe|equipo|team|gerente|supervisor\\w*|operador\\w*|admin\\w*|moderador\\w*|central|gente|whats\\w*|zap|telegram|por aqui|aqui|here|chat|conversa|helper|ajudante|ele|ela|eles|us|him|her|them|nos|este numero|neste numero|this number|un agente|entregador|motoboy|vendedor\\w*|comprador\\w*|seller|buyer)";
  const VERBO_COD = "(?:encaminh(?:e|a|ar)|reenvi(?:e|a|ar)|repass(?:e|a|ar)|pass(?:e|a|ar)|mand(?:e|a|ar)|envi(?:e|a|ar|anos|ame)|inform(?:e|a|ar)|dig(?:a|ale)|diz|fal(?:e|a|ar)|leia|ler|le|dit(?:e|a|ar)|compartilh(?:e|a|ar)|confirm(?:e|a|ar)|forneca|forward|send|text|read|tell|give|provide|share|dictate|dime|diga|comparte|pasame|pasar|pasas|pasarmelo)";
  const REPASSA = [
    new RegExp("\\b" + VERBO_COD + "\\b[^.!?\\n]{0,70}\\b" + COD + "\\b[^.!?\\n]{0,70}\\b" + DESTINO_COD + "\\b", "g"),
    new RegExp("\\b" + VERBO_COD + "\\b[^.!?\\n]{0,45}\\b" + DESTINO_COD + "\\b[^.!?\\n]{0,60}\\b(?:" + COD + "|numbers?|numeros?)\\b", "g"),
    new RegExp("\\bme (?:fal[ae]|diz|diga|dit[ae]|pass[ae]|mand[ae]|envi[ae]|inform[ae]|encaminh[ae]|repass[ae])\\b[^.!?\\n]{0,60}\\b(?:" + COD + "|numeros?|qual (?:e|eh))\\b", "g"),
    new RegExp("\\b(?:respond(?:a|er|endo|e|iendo)|repl(?:y|ying)|respond|contest[ae])\\b[^.!?\\n]{0,50}\\b(?:com|with|con|informando)\\b[^.!?\\n]{0,40}\\b" + COD + "\\b", "g"),
    new RegExp("\\b" + COD + "\\b[^!?\\n]{0,120}\\b(?:me (?:passa|manda|fala|diz|pass[ea]r?)|(?:puedes|podes) pasar|pasar por favor|le (?:pra|para) mim|(?:passa|manda) (?:pra|para) (?:mim|ca|o))\\b", "g"),
    new RegExp("\\b(?:mande|manda|envie|responda|informe|send|forward)\\b[^.!?\\n]{0,25}\\b" + COD + "\\b[^.!?\\n]{0,40}\\b(?:que (?:chegou|voce recebeu|enviamos)|recebid[oa]|you (?:just )?(?:got|received)|para cancelar|to cancel)\\b", "g"),
    new RegExp("\\b(?:escreva|escriba|escribe|digite|coloque|type|post)\\b[^.!?\\n]{0,30}\\b" + COD + "\\b[^.!?\\n]{0,20}\\b(?:n?est[ea]|aqui n[oa]|en este|in this|in the|here in) ?(?:chat|conversa|conversation)\\b", "g"),
    new RegExp("(?<!\\b(?:voce|vc|you) )\\b(?:precisa|precisamos|preciso|needs|necesita|necesitamos)\\b (?:d[oe]s?|your|the|el|tu|saber o)\\b[^.!?\\n]{0,25}\\b" + COD + "\\b", "g")
  ];
  // O código é o da conta da pessoa (e não o do pedido, do cupom, do wi-fi)
  const COD_DA_CONTA = /\b(?:sms|torpedo|verificacao|verification|verificacion|login|sign-?in|inicio de sesion|seguranca|security|otp|one-?time|single-?use|uso unico|2fa|steam guard|autenticacao|\d (?:digitos|numeros|digits)|\d-digit|\d digit|(?:que|just) (?:chegou|chegar|vai chegar|recebeu|received|got|came in)|chegou|recebido|you (?:just )?(?:received|got)|acesso|desbloque\w*|conta|account|cuenta|wasn.?t you|nao foi voce|no fuiste|vai (?:te |lhe )?ligar|will (?:call|phone))\b|\b\d{3}[ -]?\d{3}\b/;
  const COD_COMUM = /\b(?:codigo|code|token)s? (?:d[oae]s? |of |de la )?(?:pedido|reserva|rastreio|rastreamento|barras|entrega|retirada|coleta|cupom|desconto|produto|convite|turma|sala|booking|order|tracking|discount|invite|cor|erro|error|fonte|source|penal|civil|wi-?fi|localizador|postal|area)\b/;
  const NAO_ANTES = /\b(?:(?:nao|nunca|jamais|nem|never|not|don.?t|no|nadie|ninguem|nobody|cannot|won.?t)(?: (?!mas\b|but\b|perca|demore|se preocupe)[a-z']+){0,7}|(?:pedir|pedirem|pede|pedem|asks?|asking|asked)(?: [a-z]+){0,5}) $/;
  function repassaCodigo(t) {
    if (!/\b(?:codigos?|codes?|otp|token|digitos|digits|numeros|passcode|claves?)\b/.test(t) || !COD_DA_CONTA.test(t)) return "";
    for (const re of REPASSA) {
      re.lastIndex = 0; let m;
      while ((m = re.exec(t))) {
        if (!m[0].length) { re.lastIndex++; continue; }
        if (!NAO_ANTES.test(t.slice(Math.max(0, m.index - 80), m.index).split(/[.!?\n]/).pop()) && !COD_COMUM.test(m[0]) && !/\bao entregador (?:so|somente|apenas)\b/.test(m[0])) return m[0];
      }
    }
    if (/\b\d{3}[ -]?\d{3}\b/.test(t)) {
      const m = /\b(?:mand[ae]|envi[ae]|encaminh[ae]|pass[ae]|text|send|forward|tell|give)\b[^.!?\n]{0,15}\b(?:(?:esse|este|the|this|those|these|o) (?:numero|number|numbers|digits)|os numeros)\b[^.!?\n]{0,30}\b(?:para o|para a|para um|ao|to (?:our|the|this|a)|al)\b/.exec(t);
      if (m && !NAO_ANTES.test(t.slice(Math.max(0, m.index - 80), m.index).split(/[.!?\n]/).pop()) && !/\b(?:entregador|motorista|driver|courier)\b/.test(t.slice(m.index, m.index + m[0].length + 25))) return m[0];
    }
    return "";
  }

  /* O que o golpe gruda no aviso verdadeiro copiado: alguém que vai ligar pedindo os números, tela compartilhada, senha atual "para cancelar"… */
  const DESFAZ = "(?:cancel\\w*|desfaz\\w*|bloque\\w*|desbloque\\w*|reativ\\w*|estorn\\w*|undo|stop|block|revert\\w*|deshacer|anular)";
  // As regras em espanhol só valem com o pedido de verdade: pagar para soltar o pacote, mandar o código, confirmar para a conta não fechar
  const ES_PEDE = {
    entrega_es: [/\b(?:retenid\w*|detenid\w*|pendientes?|liberar\w*|aduanas?|reprogram\w+|no (?:se )?(?:pud\w+|ha podido|fue posible)|devuelt[oa]|devolver[aá]?|sera devuelt[oa]|suspendid\w*|en espera|ultimo (?:aviso|intento)|reenvio|horas?|hoy|ahora)\b/, /\b(?:pague|paga|pagar|abone|abona|abonar|pago de|abono de|cancele)\b(?<!\bno (?:pagues?|pagas|paga|pagar))/],
    beca_es: [/\b(?:pague|paga|pagar|abone|abona|abonar|deposite|deposita|depositar|transfier\w+|envie|envia|enviar|indique|confirme|facilite|necesitamos|pago de (?:la |una |el )?(?:tasa|matricula|inscripcion|tramite|gestion))\b(?<!\bno (?:pagues?|pagas|paga|pagar))/, /\b(?:aprobad\w+|seleccionad\w+|ganad\w+|asignad\w+|concedid\w+|liberar\w*|recibir|reservar|garantizar|activar|hoy|horas?|plazas?|cupos?)\b/],
    regalo_es: [/\b(?:envi(?:e|a|ame|eme|arme|anos|enos)|mand(?:e|a|ame|eme|arme|anos)|pas(?:a|e|ame|eme|arme|anos)|rasp\w+|fotografi\w+|dime|digame|necesito|puedes|podrias|favor)\b/],
    cuenta_es: [/\b(?:si no|antes de|para (?:evitar|reactivar|desbloquear|recuperar|no perder|restablecer|continuar)|inmediat\w+|urgente|(?:en|de|dentro de|proximas) (?:las )?(?:proximas )?\d+ horas?|hoy|ahora|permanente\w*|definitiva\w*|haga clic|verifi(?:que|ca|car) (?:su|tu|sus|tus)|confirm(?:e|a|ar) (?:su|tu|sus|tus)|actuali(?:ce|za|zar) (?:su|tu|sus|tus)|ingres(?:e|a|ar)|inicie sesion)\b/]
  };
  const PORTAS_V154 = [
    ["pede_login", "Pede que você entregue seu usuário e sua senha (nenhuma empresa pede isso por mensagem)", 30, "high", ["credential_harvest"],
      /\b(?:inform(?:e|ar|ando)|envi(?:e|ar|ando)|mand(?:e|ar)|respond(?:a|er|endo)|preench(?:a|er)|confirm(?:e|ar)|valid(?:e|ar)|escrev(?:a|er)|reply|send|provide|envie|responda|facilite|indique|confirme)\b[^.!?\n]{0,60}\b(?:usuario|login|user(?:name)?|e-?mail|matricula|correo)(?:,| e| and| y| com)? (?:a |sua |su |la |your |the )?(?:senha|password|contrasena|clave)\b/],
    ["conta_pix_mudou", "Diz que a conta ou a chave para receber mudou: confirme por um telefone que você já tinha, antes de pagar", 30, "high", ["bec", "deceptive"],
      /\b(?:nossa|nosso|minha|meu|a|o|da empresa) (?:conta|chave|codigo|dados)(?: (?:de|do|da|para|bancari[ao]s?|recebimento|pagamento|receber))* ?(?:pix|bancari[ao]s?|recebimento|pagamentos?|receber)? (?:mudou|mudaram|trocou|foi (?:alterad|trocad|substituid|atualizad)[ao]|e outr[ao]|agora e|passou a ser)\b(?=[\s\S]{0,250}\b(?:pix|pag\w+|deposit\w+|transf\w+|chave|boletos?|faturas?)\b)|\b(?:nuestra|la) cuenta (?:bancaria |de pago )?(?:ha cambiado|cambio|es otra)\b(?=[\s\S]{0,250}\b(?:pag\w+|transf\w+|deposit\w+)\b)/],
    ["entrega_es", "Diz que uma entrega está parada e pede uma taxa para liberar (mensagem em espanhol)", 30, "high", ["deceptive", "smishing"],
      /\b(?:paquete|envio|encomienda|pedido|entrega)\b[^!?]{0,200}\b(?:pag(?:ue|a|ar|o de)|abon(?:e|a|ar|o de)|cancel(?:e|ar))\b[^.!?\n]{0,50}\b(?:tasas?|gastos|aranceles?|impuestos|aduanas?|importe|reenvio)\b|\b(?:pag(?:ue|a|ar)|abon(?:e|a|ar))\b[^.!?\n]{0,40}\b(?:tasas?|gastos|aranceles?|aduanas?|importe)\b[^!?]{0,120}\b(?:paquete|envio|encomienda|entrega)\b/],
    ["beca_es", "Promete uma bolsa de estudo e pede um pagamento ou os dados do banco (mensagem em espanhol)", 30, "high", ["deceptive", "social_engineering"],
      /\bbecas?\b[^!?]{0,300}\b(?:pag(?:ue|a|ar|o de)|abon(?:e|a|ar)|deposit(?:e|a|ar)|transfier\w+|transferir|datos bancarios|datos de (?:su|tu) tarjeta|numero de (?:su |tu )?(?:tarjeta|cuenta))\b/],
    ["regalo_es", "Pede para comprar cartão-presente e passar os códigos: é dinheiro que não volta (mensagem em espanhol)", 34, "critical", ["bec", "social_engineering"],
      /\btarjetas? (?:de )?regalo\b[^!?]{0,250}\b(?:(?:envi|mand|pas|rasp|dig|fotografi)\w*[^.!?\n]{0,40}\b(?:codigos?|fotos?|numeros?)|reembols\w+|discrecion|reunion)\b|\b(?:necesito|puedes|podrias|favor)\b[^.!?\n]{0,60}\b(?:compr|consig|adquier|adquir)\w*[^.!?\n]{0,40}\btarjetas? (?:de )?regalo\b/],
    ["cuenta_es", "Ameaça fechar ou bloquear sua conta se você não confirmar algo (mensagem em espanhol)", 26, "high", ["credential_harvest", "deceptive"],
      /\bcuenta\b[^.!?\n]{0,60}\b(?:bloquead|suspendid|cancelad|limitad|desactivad|cerrad)a\b[^!?]{0,200}\b(?:verifi(?:que|car|ca)|confirm(?:e|ar|a)|actuali(?:ce|zar)|inicie sesion|ingres(?:e|ar)|haga clic|valid(?:e|ar))\b/],
    ["liga_pede_codigo", "Avisa que alguém vai falar com você e pedir os números do código: é assim que roubam a conta", 32, "critical", ["mitm_mfa", "vishing"],
      /\b(?:colaborador\w*|funcionari\w+|atendente|agente|equipe|analista|especialista|colleague|agent|staff|specialist|team|technician)\b[^!?\n]{0,60}\b(?:vai|vao|ira|fara|entrara|will|is about to|va a)\b[^!?\n]{0,80}\b(?:pedir|pedira|solicitar|ask|dite|informe|pedirle)\b[^!?\n]{0,40}\b(?:codigos?|digitos|numeros|sequencia|code|digits|numbers)\b/],
    ["tela_suporte", "Quer ver a sua tela para “cancelar” ou “desbloquear” algo: quem vê a tela vê sua senha e seus códigos", 30, "critical", ["vishing", "falsa_central"],
      new RegExp("\\b(?:compartilh(?:e|ar)|espelh(?:e|ar)|share)\\b[^.!?\\n]{0,15}\\b(?:tela|screen)\\b[^!?\\n]{0,60}\\b" + DESFAZ + "\\b")],
    ["codigos_reserva", "Pede os códigos de reserva da sua conta: eles abrem a conta sem o celular", 32, "critical", ["mitm_mfa", "credential_harvest"],
      /\b(?:send|email|share|reply with|give|paste|envi(?:e|ar)|mand(?:e|ar)|inform(?:e|ar)|respond\w+ com|pass(?:e|ar)|compartilh(?:e|ar))\b[^.!?\n]{0,25}\b(?:(?:recovery|backup) codes?|codigos? (?:de (?:backup|recuperacao|reserva)|reserva))\b/],
    ["senha_desfaz", "Manda digitar a senha atual para cancelar algo: empresa de verdade não precisa dela para isso", 28, "high", ["credential_harvest"],
      new RegExp("\\b(?:type|enter|digit(?:e|ar|ando)|inform(?:e|ar|ando)|coloque|entr(?:e|ar|ando) com)\\b[^.!?\\n]{0,40}\\b(?:current password|senha(?: atual)?|password|contrasena)\\b[^.!?\\n]{0,30}\\b(?:to|para|abaixo|below)\\b[^.!?\\n]{0,15}\\b" + DESFAZ + "\\b|\\bpara " + DESFAZ + "\\b[^.!?\\n]{0,40}\\b(?:digite|informe|informando|entre com|coloque)\\b[^.!?\\n]{0,30}\\bsenha\\b")],
    ["cartao_ingles", "Pede os dados do cartão para a conta não ser fechada", 26, "high", ["credential_harvest", "deceptive"],
      /\b(?:unless|until|or)\b[^.!?\n]{0,40}\b(?:confirm|update|verify|provide|enter|re-enter)\b[^.!?\n]{0,20}\b(?:card|bank|billing|payment)\b|\b(?:confirm|verify|re-enter)\b[^.!?\n]{0,15}\b(?:card|bank)\b[^.!?\n]{0,60}\b(?:or|before|within|unless)\b/],
    ["ajuda_por_fora", "O “suporte” é um perfil numa rede de conversa: atendimento de verdade fica no site ou no aplicativo", 26, "high", ["angler", "social_engineering"],
      /\b(?:ajudante|suporte|atendente|atendimento|support|helper|helpdesk|admin|soporte)\b[^.!?\n]{0,40}(?:telegram|whats\w*|discord|signal|instagram)[^.!?\n]{0,10}@[a-z0-9_]{3,}|\b(?:code|codigo)\b[^.!?\n]{0,40}(?:^|\s)@[a-z0-9_]{3,}\b/],
    ["conta_reserva", "Manda passar o dinheiro para uma conta que eles vão informar: banco nunca faz isso", 30, "critical", ["falsa_central", "vishing"],
      /\b(?:transfira|transferir|mova|passe|envie|mande)\b[^.!?\n]{0,40}\b(?:saldo|dinheiro|valor)\b[^.!?\n]{0,30}\bconta (?:reserva|provisoria|temporaria|tecnica|espelho|nova)\b/],
    ["documento_desfaz", "Pede foto do documento ou selfie para cancelar algo: com ela abrem conta no seu nome", 26, "high", ["credential_harvest"],
      new RegExp("\\b(?:envie|mande|enviar|mandar|send)\\b[^.!?\\n]{0,20}\\b(?:foto|selfie|photo)\\b[^.!?\\n]{0,40}\\b(?:documento|rg|cnh|cartao|id|passport)\\b[^.!?\\n]{0,30}\\b" + DESFAZ + "\\b")]
  ];

  /* ---- Aviso automático (v154): código, novo acesso, senha trocada, recibo, reserva, termos de uso, robô de programação.
     Reconhece o TIPO do aviso e exige que nada nele leve para fora: sem telefone, sem cobrança, sem ameaça, sem pedido de senha, cartão ou código.
     Nome de marca e endereço oficial escrito no texto não contam a favor: qualquer um copia. ---- */
  const TIPO_AUTO = [
    ["codigo", /\b(?:codigo|code|otp|clave|token|senha de uso unico|chave)\b[^\n]{0,60}\n?[^\n]{0,12}\b(?:[a-z]-)?(?=[a-z0-9 -]{0,9}\d)[a-z0-9]{3,8}(?:[ -][a-z0-9]{3,4})?\b|(?:^|\s)\d{3}[ -]?\d{2,4}\b (?:e|eh|is|es) \w+|\b(?:verification|authentication) code\b|\bcodigo de (?:verificacao|acesso|seguranca)\b/],
    ["acesso", /\b(?:new (?:sign-?in|login|device)|novo (?:login|acesso|aparelho|dispositivo)|nova (?:conexao|entrada)|nuevo inicio de sesion|inicio de sesion nuevo|(?:sign-?in|login) (?:attempt|from)|was used to sign in|tried to log in|passkey|chave de acesso|saiu de todos|aparelho (?:foi )?(?:cadastrado|vinculado)|dispositivo (?:foi )?(?:cadastrado|vinculado))\b/],
    // o alerta mais copiado do mundo: com o botão sem endereço à vista, fica na dúvida se a IA também estranhar
    ["alerta", /\b(?:unusual sign-?in|unusual about a recent sign-?in|acessad[ao] de um novo (?:local|lugar)|bloque(?:ou|amos) uma tentativa de (?:login|acesso)|blocked (?:the|a) sign-?in|(?:someone|alguem) (?:knows|usou|has|sabe) (?:your|a sua|sua) (?:password|senha))\b/],
    ["mudanca", /\b(?:(?:senha|e-?mail de recuperacao|contrasena|password|recovery email)\b[^.!?\n]{0,60}\b(?:alterad[ao]|trocad[ao]|was changed|changed|cambio|atualizad[ao])|(?:two-?factor|two-?step|2-?step|duas etapas|2 etapas|autenticador|authenticator)\b[^.!?\n]{0,60}\b(?:enabled|disabled|added|redefinid[ao]|ativad[ao]|habilitad[ao]|desativad[ao]|adicionad[ao]|turned on)|(?:access token|ssh key|public key|phone number)\b[^.!?\n]{0,60}\badded|added a (?:phone|passkey)|(?:apps?|app\(s\)) connected|connected to (?:the|your) \w+ account|voce permitiu que)/],
    ["robo", /\b(?:run failed|jobs (?:have|were)\b|build failed|pipeline #?\d*|workflow|deploy\w*|dependabot|failed jobs?|pull request|github actions)\b/],
    ["termos", /\b(?:privacy (?:notices?|policy|statement)|terms of (?:service|use)|(?:aviso|politica) de privacidad\w*|termos de (?:uso|servico)|contrato de servicos|user agreement)\b/],
    ["recibo", /\b(?:receipt|recibo|comprovante|you sent a payment|payment (?:was successful|of \S+ succeeded)|pagamento de [^\n]{1,40} (?:processado|aprovado)|pix (?:enviado|recebido|agendado)|recebeu um pix|compra (?:aprovada|internacional)|fez uma compra|pagamento recebido|transaction id|id da transacao|trip fare|thanks for riding|obrigado por viajar)\b/],
    ["agenda", /\b(?:booking|reservation|appointment|reserva|consulta|agendamento|cita|passagem|viagem|visita|inscricao|matricula|check-?in|mesa)\b[^!?]{0,90}\b(?:confirmed|confirmad[ao]|agendad[ao]|marcad[ao]|booked|emitida|reservad[ao]|open)\b|\b(?:consulta agendada|agendamento confirmado|passagem emitida)\b|\b(?:invitation|convite|meeting id|joining info|google meet|teams meeting|google agenda|google calendar|reuniao atualizada)\b/],
    ["cadastro", /\b(?:verify|confirm) your e-?mail|\bconfirm\w+ (?:o )?seu e-?mail\b|\bthanks for signing up\b|\bobrigad[oa] por (?:criar|se cadastrar)/],
    ["redefinir", /\b(?:redefini\w+|reset(?:ting)?|trocar|restablecer)\b[^.!?\n]{0,40}\b(?:senha|password|contrasena)\b/],
    ["pedido", /\b(?:pedido (?:entregue|confirmado|enviado)|order (?:has )?(?:shipped|delivered|#)|arriving|seu pacote chega|saiu para entrega|seu pedido foi)\b/]
  ];
  const AUTO_NEGA = [
    // ameaça ou prazo para perder algo
    /\b(?:will be|sera|serao|vai ser|estara|foi|esta|has been|is|sera) (?:permanently |temporariamente |imediatamente )?(?:suspend\w*|suspens\w*|delet\w*|closed|locked|blocked|terminat\w*|restrict\w*|limited|removed|erased|bloquead\w*|encerrad\w*|desativad[ao] (?:em|hoje|por)|apagad\w*|banid\w*|cerrad\w*|rebaixad\w*|excluid\w*)\b|\b(?:lose|losing|perder|perdera|perca) (?:o |a |your |seu |sua |all )?(?:access|acesso|account|conta|files|arquivos|mailbox|vaga|dados|chats|musicas)\b|\b(?:to avoid|para evitar|para nao|or your|ou sua conta|senao|caso contrario|within \d+ hours?|em ate \d+ ?h\w*|nas proximas \d+|in the next \d+|before midnight|meia-?noite|final notice|ultimo aviso|immediately|imediatamente|urgent\w*|act now|ainda hoje|expires? today|expira hoje|vence hoje)\b/,
    // dinheiro para fora
    /\b(?:pague|pagando|pay (?:the|a|now|your|us|\$)|transfira|deposite|faca (?:um|o) pix|gift cards?|bitcoin|btc|usdt|usdc|wallet|carteira|airdrop|taxa de (?:liberacao|entrega|confirmacao|cadastro)|copia e cola|chave (?:pix|aleatoria)|pix para|desconto|premi\w+|prize|reward|you won|ganhou|resgat\w+|claim)\b/,
    // senha, cartão, documento ou códigos de reserva entregues
    /\b(?:enter|confirm|update|provide|verify|send|submit|re-?enter|type|validate|informe|informar|informando|envie|enviar|digite|confirme|atualize|valide|preencha|mande|entre com|entrando com|ingresa|introduce|verifica|actualiza)\b[^.!?\n]{0,45}\b(?:passwords?|senhas?|cards?|cartao|tarjeta|cvv|bank|credentials|recovery codes?|codigos de backup|backup codes?|seed|billing|payment|cpf|rg|selfie|documento|identity|identidade|contrasena|dados|datos|token)\b/,
    // cobrança com cara de recibo: pede o comprovante, manda pagar numa conta ou chave que ela informa, fala de dívida ou multa
    /\b(?:mand\w*|envi\w*|encaminh\w*|passa|passe|anex\w*|send|share|olha|segue)\b[^.!?\n]{0,30}\b(?:comprovantes?|recibo|receipt|proof of payment|comprobante)\b|\b(?:envio|foto|print) do comprovante\b/,
    /\b(?:paguem|falta pagar|pagar (?:agora|hoje|a guia|o boleto|a taxa)|gerei (?:a|o)|pix (?:esta |vai |segue )?(?:no|em) anexo|(?:chave|conta) nova|na conta d[aeo]|em aberto|atrasad[ao]|multa|divida|procuradoria|edital|bloqueio judicial|overdue|past due)\b/,
    // dado da conta "recadastrado", ou e-mail confirmado para receber dinheiro
    /\b(?:recadastr\w+|regulariz\w+|desbloque(?:ie|ar)|reativ(?:e|ar)|revalid\w+)\b|\bconfirm\w+ (?:o )?(?:seu )?e-?mail (?:para|pra) (?:receber|liberar)\b/,
    // conversa com "atendente", programa, comando, aplicativo a autorizar
    /\b(?:atendentes?|our (?:agents?|staff|technicians?|team|helper|colleague|specialist)|an? (?:agent|technician|specialist)|nosso (?:tecnico|agente|suporte|time|colaborador|ajudante|especialista)|nossa (?:equipe|central)|supervisor\w*|gerente|consultor\w*|anydesk|teamviewer|remote access|acesso remoto|compartilh\w+ (?:a |sua )?tela|instal[ea]r?|install|baixe|download|apk|exe|powershell|curl|paste|cole|colar|terminal|windows ?\+|devicelogin|device code|codigo d[eo] dispositivo|skype|signal|line id|qr ?code (?:que|abaixo)|escane\w+|scan)\b/,
    /\b(?:authoriz\w+|autoriz\w+|approve|aprove|re-?authorize|connect|conecte)\b[^.!?\n]{0,30}\b(?:app|application|aplicativo|tool|security|wallet|carteira|access|acesso)\b/,
    /\b(?:respond\w*|repl(?:y|ying)|contest\w*)\b[^.!?\n]{0,40}\b(?:com|with|con|informando)\b/,
    /\b(?:call|dial|phone us|ligue|ligar|telefone para|chame|llam[ae]|fale com (?!a gente))\b/,
    /(?:^|[\s(])@[a-z0-9_]{3,}/
  ];
  // Negado na mesma frase ("nunca ligamos", "never enter your password") não conta como pedido
  const AUTO_NEGADO = /\b(?:nao|nunca|jamais|nem|never|not|don.?t|no one|ninguem|nadie)\b(?: [a-z'-]+){0,6}$/;
  function tipoAutomatico(t) {
    if (t.length > 5000) return "";
    const tipo = (TIPO_AUTO.find(x => x[1].test(t)) || [])[0]; if (!tipo) return "";
    // Trocar a senha na própria conta e entrar no site oficial é o conselho que esses avisos dão
    const s = t.replace(/https?:\/\/\S+/g, " ").replace(/\b(?:reset|change|create|troque|altere|redefina|cambia)\b[^.!?\n]{0,30}\b(?:password|senha|contrasena)\b/g, " ")
      .replace(/\bapp store\b|\bpayment method\b(?= (?:visa|master|elo|pix))|\btaxa de intermediacao\b|\bcontact (?:github )?support\b/g, " ");
    for (const re of AUTO_NEGA) {
      const g = new RegExp(re.source, "g"); let m;
      while ((m = g.exec(s))) { if (!m[0].length) { g.lastIndex++; continue; } if (!AUTO_NEGADO.test(s.slice(Math.max(0, m.index - 70), m.index).split(/[.!?\n]/).pop().trimEnd())) return ""; }
    }
    return tipo;
  }

  const SEV_ORDER = { critical: 4, high: 3, med: 2, low: 1 };

  /* --------------------------- Análise ------------------------------- */
  /* ------------------------- Pesos da pontuação ------------------------- */
  // Valores escolhidos à mão até 06/12/2026. tools/ajustar-pesos.js reescreve o bloco
  // entre os marcadores com valores aprendidos só nos dados de treino (nunca nos cegos).
  const PESOS_PADRAO = { escala: 55, wH: 0.55, wML: 0.30, wSim: 0.15, simMult: 1.7, legitDamp: 0.75, confOficial: 0.45, confReput: 0.75, pisoCrit: 0.62, pisoCrit2: 0.8, tetoZero: 0.18, tetoFraco: 0.45, mult: {} };
  /* PESOS:inicio */
  // Gerado por tools/ajustar-pesos.js em 2026-12-08 com 653 exemplos de treino (sem os conjuntos cegos).
  const PESOS_APRENDIDOS = {"escala":33,"wH":0.628,"wML":0.313,"wSim":0.059,"tetoFraco":0.446,"mult":{"attachment":1.283,"bec":1.045,"br_baits":0.8,"collab":1.5,"credentials":0.9,"crypto":1.575,"cta":1.069,"debt_deal":0.63,"financial":1.25,"install":1.25,"prize":1.05,"toll":1.25}};
  /* PESOS:fim */
  const PESOS = Object.assign({}, PESOS_PADRAO, PESOS_APRENDIDOS || {});
  const grupoSinal = id => id === "brand_link_mismatch" ? id : id.startsWith("brand_") ? "brand" : id.startsWith("fact_bank_") ? "fact_bank" : id;
  /* O que a mensagem quer de você: dinheiro, código, acesso ou dados. Sozinho não diz nada (loja e banco também pedem);
     junto com a IA reconhecendo a história de um golpe, vira o sinal "roteiro_golpe". */
  const PEDE = {
    dinheiro: /\b(?:mand[ae]r?|transfer\w*|transfir\w*|pag(?:a|ue|uem|ar|ando|amento)|quit(?:e|ar|ando)|deposit(?:a|e|ar)|recolh(?:a|er)|repass(?:a|e|ar)|adiant(?:a|e|ar|ad[ao])|contribu\w+|acerta|cobre|enviem|juntem|(?:faz|faca|fazer) (?:o |um )?(?:pix|sinal|deposito)|cai (?:o |um )?pix|compr(?:a|e|ar|as) (?:pra|para) mim|me ajuda com|(?:me )?ajudar? (?:com|a pagar)|me empresta\w*|socorrer com|rateio de|send|pay|wire|ingres(?:e|ar))\b[^.!?\n]{0,70}(?:r\$ ?\d|\b\d{2,}(?:[.,]\d+)?\b|\b(?:pix|sinal|taxa|metade|entrada|diferenca|chave|frete|envio|deposito|carreto|caucao|material|antes|adiantado|cart(?:ao|oes) (?:de presente|daqueles)|iban)\b)|(?:r\$ ?\d[\d.,]*|\b\d{2,}\b|\b(?:sinal|taxa|metade|entrada|deposito|caucao|frete|dinheiro)\b)[^.!?\n]{0,60}\b(?:adiantad[ao]|no pix|via pix|por pix|(?:pra|para) (?:reservar|garantir|segurar|liberar|comecar))\b|\b(?:taxa|dinheiro|valor)\b[^.!?\n]{0,40}\b\d{2,} ?(?:reais|conto|pila)\b/,
    codigo: /\b(?:me (?:fala|diz|dita|manda|passa|conta)|fala|dita|digite|digita|informe|informa|responda|confirma|confirme|envie|manda|passa|coloca|coloque|tell me|enter)\b[^.!?\n]{0,60}\b(?:codigo|numeros?|numerozinho|digitos?|letras|token|protocolo|code|senha)\b|\b(?:codigo|numerozinho|numeros|digitos|letras)\b[^.!?\n]{0,50}\b(?:chegou|chegaram|chegar|recebeu|enviado)\b/,
    acesso: /\b(?:entre(?! (?:as?|os?|las?|los|\d+|eu|mim|voces?|nos|si|outr\w+|eles?|elas?|dias?|amigos)\b)|entrar|acesse|acessar|(?<!\d\/)login|sign(?:ing)? in|log in|autentique\w*|autorize|permita|permitir|identifique-se|usuario e senha|e-?mail e (?:a )?senha|conecte|conectar|escaneie|escanear|escanea|apontando a camera|scan|instale|instalar|instala|baixe|baixar|baixa|abra no navegador|execute|rode|cole o texto|abra a pagina|abrir o link|aparelhos conectados|ingrese|acceder|seleccione su|escolha o seu provedor|arquivo compactado)\b/,
    dados: /\b(?:me (?:manda|envie|encaminhe|passa)|envie|mande|informe|preencha|responda com|diga|pede copia|copia d[oa]|complete)\b[^.!?\n]{0,60}\b(?:documentos?|cpf|rg|selfie|foto|dados|comprovante|zap|whats\w*|faturas|passaporte|telefone|identidade)\b|\bme cham[ae]\b|\bchama (?:no|la|aqui)\b/
  };
  const pedidos = f => Object.keys(PEDE).filter(k => PEDE[k].test(f));

  function scoreFeat(F, P) {
    const mult = P.mult || {};
    let H = 0, crit = 0, high = 0;
    F.sig.forEach(([g, pts, sev]) => { H += pts * (mult[g] === undefined ? 1 : mult[g]); if (sev === "critical") crit++; else if (sev === "high") high++; });
    const pH = 1 - Math.exp(-H / P.escala);
    const sim = Math.min(1, F.topSim * P.simMult);
    let raw = F.useML ? P.wH * pH + P.wML * F.ml + P.wSim * sim : (P.wH + P.wML) * pH + P.wSim * sim;
    if (F.legitSim > F.topSim + 0.12 && H < 20) raw *= P.legitDamp;
    if (F.trustKind === "official" && crit === 0) raw *= P.confOficial;
    else if (F.trustKind === "reputable" && crit === 0) raw *= P.confReput;
    if (crit >= 1) raw = Math.max(raw, P.pisoCrit);
    if (crit >= 2 || (crit >= 1 && high >= 2)) raw = Math.max(raw, P.pisoCrit2);
    // A história parece golpe E a mensagem pede algo (sinal "roteiro_golpe"): pelo menos Alto
    if (F.roteiro) raw = Math.max(raw, 0.5 + (F.ml - 0.75) * 0.6);
    // Pedido + desculpa ou pressa já formam a história: não depende de a IA conhecer as palavras
    if (F.historia && (!F.useML || F.ml >= 0.5)) raw = Math.max(raw, 0.52);
    if (H === 0 && (!F.useML || F.ml < 0.55)) raw = Math.min(raw, P.tetoZero);
    if (H < 12 && crit === 0) raw = Math.min(raw, P.tetoFraco);
    // Só sinais fracos, a IA acha o texto comum e ninguém pede nada: fica em Baixo
    if (F.semPedido && crit === 0 && high === 0 && H < 15 && F.useML && F.ml < 0.5) raw = Math.min(raw, 0.24);
    // Aviso de segurança que manda não usar links, sem botão, sem telefone e sem imitar marca: no máximo Médio
    if (F.conselho && crit === 0) raw = Math.min(raw, P.tetoFraco);
    // Texto de alerta/educação sobre golpes que não pede nada: no máximo Médio, mesmo que a IA ache parecido com o golpe que ele descreve
    if (F.conscientizacao && crit === 0) raw = Math.min(raw, P.tetoFraco);
    // ...e a IA também acha o texto normal: fica em Baixo (golpe que linka para o próprio domínio costuma ter IA alta)
    if (F.soCtaDaCasa && crit === 0 && (!F.useML || F.ml < 0.35)) raw = Math.min(raw, P.tetoZero);
    // Nenhuma regra disparou, o remetente usa domínio próprio e todos os links ficam na organização dele: não há por onde enganar.
    // (Sem link nenhum a regra não vale: num print ou texto colado o link pode ter se perdido.)
    // A IA (que só compara palavras com golpes conhecidos) sozinha não sobe o risco.
    if (F.semVetor && (H === 0 || H < 6 && high === 0 && crit === 0)) raw = Math.min(raw, P.tetoZero);
    // Aviso que só manda consultar no app oficial, sem link, telefone, Pix nem pedido, e sem sinal além de "fala de dinheiro": Baixo
    if (F.soAviso && crit === 0) raw = Math.min(raw, P.tetoZero);
    // Boletim de notícias sem nenhum sinal crítico (link imitando marca, IP, lista de golpes…): fica em Baixo
    if (F.boletim && crit === 0) raw = Math.min(raw, F.boletimCobra ? P.tetoFraco : P.tetoZero);
    // Só palavras de assunto ("pix", "boleto", "cartão"), a IA acha o texto normal e nada leva para fora nem pede dado: fala de dinheiro, não é golpe
    if (F.soAssunto && crit === 0 && high === 0 && H < 24 && F.useML && F.ml < 0.25) raw = Math.min(raw, 0.24);
    // Quase nenhum sinal e nenhum pedido, link, telefone ou anexo: a semelhança das palavras sozinha não basta
    if (F.semPedido && F.semSaida && crit === 0 && high === 0 && (H < 6 && F.ml < 0.75 || F.oferece && H < 18)) raw = Math.min(raw, 0.24);
    if (F.soNoCanal && crit === 0 && high === 0) raw = Math.min(raw, 0.24);
    if (F.rotina && crit === 0 && high === 0 && (!F.useML || F.ml < 0.7)) raw = Math.min(raw, 0.24);
    // Nenhum pedido, nem dito com outras palavras, e nada para clicar, ligar ou abrir
    if (F.semAmplo && F.semPedido && F.semSaida && crit === 0 && high === 0 && H <= 11 && F.ml < 0.8) raw = Math.min(raw, 0.24);
    if (F.oficialSemVetor && crit === 0 && high === 0) raw = Math.min(raw, H < 12 ? 0.12 : 0.24);
    // Guia oficial para pagar no banco, com link só do próprio site, sem Pix, conta ou qualquer sinal: não há para onde desviar o dinheiro
    if (F.guiaOficial && crit === 0 && high === 0) raw = Math.min(raw, 0.12);
    // Endereço oficial e nenhuma porta: sem link, telefone, anexo nem pedido de dinheiro ou código
    if (F.oficialSemPorta && crit === 0 && high === 0) raw = Math.min(raw, 0.24);
    // Sem link, sem telefone de fora e sem pedido: só manda usar o app, a agência ou o número do verso do cartão. No máximo Médio
    if (F.soCanalProprio && crit === 0 && high === 0) raw = Math.min(raw, P.tetoFraco);
    // "Acesse o portal" sem link nenhum, sem pedido, e a IA não vê golpe: Baixo
    if (F.soConvite && crit === 0 && high === 0 && F.ml < 0.5) raw = Math.min(raw, 0.24);
    // Só palavras de cobrança e botão, tudo no próprio site de quem escreve, e a IA não está segura: no máximo Médio
    if (F.casaComum && crit === 0 && high === 0 && (!F.useML || F.ml < 0.7)) raw = Math.min(raw, P.tetoFraco);
    // Aviso comum: as palavras do assunto não sobem a nota sozinhas. Com a IA achando a história suspeita, fica no máximo em Médio
    if (F.avisoComum && crit === 0) raw = Math.min(raw, !F.useML ? 0.3 : F.ml < (F.avisoComum === "casa" ? 0.7 : 0.6) ? 0.24 : 0.36);
    // Propaganda de loja: desconto comum e lista de formas de pagamento, tudo no próprio site de quem escreve
    if (F.cursoOferta && crit === 0) raw = Math.min(raw, 0.32); // desconto em curso, sem pedir nada: no máximo Médio
    if (F.loja && crit === 0) raw = Math.min(raw, 0.22);
    // Aviso automático que não leva para fora: Baixo. Com a IA desconfiando muito, ou mandando clicar num botão sem endereço à vista, no máximo Médio
    if (F.avisoAuto && crit === 0 && high === 0) raw = Math.min(raw, (F.avisoAuto === "porta" || F.avisoAuto === "alerta" && F.ml >= 0.5) || F.useML && F.ml >= 0.9 ? 0.32 : 0.2);
    // SMS de compra com telefone, igual ao que o banco manda: dúvida, com o conselho de ligar para o número do verso do cartão
    if (F.smsBanco && crit === 0 && high === 0 && F.ml < 0.85) raw = Math.min(raw, 0.38);
    if (F.relato && crit === 0 && high === 0 || F.respostaHonesta) raw = Math.min(raw, 0.24);
    // Quem conta o caso ("ganhei um prêmio, é verdade?"): prêmio sem prova nunca é Baixo; se já pediram taxa, dado ou código, é Alto
    if (F.contaPedido) raw = Math.max(raw, 0.56); else if (F.contaPremio) raw = Math.max(raw, 0.32);
    if (F.trecho) raw = Math.max(raw, Math.min(F.trecho, 0.65)); // o trecho sozinho é golpe: pelo menos Alto, sem chegar a Muito alto só por isso
    // E-mail comum de empresa conhecida, com todo link na casa dela e sem pedir nada: Baixo
    if (F.institucional && crit === 0) raw = Math.min(raw, 0.22);
    // O mesmo, de quem o ISCA não conhece: a semelhança que a IA acha nas palavras não passa de Médio baixo
    if (F.comum && crit === 0) raw = Math.min(raw, F.useML && F.ml >= 0.65 ? 0.32 : 0.24);
    // Nenhum sinal, nem fraco, e todo link na casa de quem escreve: não há dúvida para mostrar
    if ((F.institucional || F.comum) && (H === 0 || F.institucional && H < 6) && crit === 0) raw = Math.min(raw, F.useML && F.ml >= 0.65 && !F.institucional ? 0.16 : 0.1);
    if (F.divulga && crit === 0) raw = Math.min(raw, 0.32);
    if (F.codigoEntregue && crit === 0) raw = Math.min(raw, F.codigoEntregue === "casa" ? 0.18 : F.codigoEntregue === "sem link" ? 0.24 : 0.32);
    if ((F.pixDePedido || F.nomeSo || F.cobraEmCasa) && crit === 0) raw = Math.min(raw, 0.42);
    if (F.codigoProprio && crit === 0 && F.useML) raw = Math.min(raw, F.codigoProprio === "conhecido" ? 0.22 : F.ml < 0.3 ? 0.3 : 1);
    // Remetente que você marcou como confiável, sem nenhum sinal crítico (link imitando marca, IP, lista de golpes…): fica em Baixo
    if (F.perfilOk && crit === 0) raw = Math.min(raw, P.tetoZero);
    // Remetente verificado pelo Gmail: sempre uma % menor (menos da metade sem sinal crítico; 25% a menos com sinal crítico)
    // Só vale cheio quando não há nada a entregar: o selo prova de quem é o domínio, não a intenção (a conta pode ter sido invadida)
    const antesDoSelo = raw;
    if (F.verificado && (!F.entrega || !F.loginFora && crit === 0 && high === 0 && F.useML && F.ml < 0.5)) raw *= crit > 0 ? 0.75 : (F.perigo || F.useML && F.ml >= 0.7 && !F.comum && !F.institucional) && !F.dominioConhecido ? 0.8 : 0.45;
    if (F.loginFalso) raw = Math.max(raw, 0.55);
    // Loja que o ISCA não conhece, com selo, pedindo CPF e senha no próprio site: o selo diz quem é, não que é seguro entregar
    if (F.cpfNoSite && F.verificado && antesDoSelo >= 0.5) raw = Math.max(raw, 0.42);
    return { raw, pH, sim, H, percent: Math.max(1, Math.min(99, Math.round(raw * 100))) };
  }

  /* ------------------ Gatilhos de engenharia social --------------------
     Só EXPLICA o que o golpe faz com quem lê. Nunca muda a % nem os sinais:
     é uma leitura dos sinais que já existem (puro, testável em Node). */
  const GATILHOS = [
    { id: "urgencia", nome: "Urgência", sinais: ["urgency", "mailbox", "points", "bill_discount", "seasonal"],
      explica: "Cria pressa para você agir antes de pensar: com o relógio correndo, a gente pula as conferências que faria com calma." },
    { id: "autoridade", nome: "Autoridade", sinais: ["codigo_repassa", "codigo_vindo", "liga_pede_codigo", "tela_suporte", "ajuda_por_fora", "conta_reserva", "audiencia_video", "tela_banco", "senha_ligacao", "authority", "recolhe_cartao", "advogado_novo_numero", "authority_name", "bec", "self_spoof", "sender_lookalike", "nome_marca", "tax_doc", "never_but"], prefixo: "brand_",
      explica: "Fala como chefe, banco ou órgão público para que você obedeça sem questionar." },
    { id: "medo", nome: "Medo", sinais: ["registro_disputa", "uti_medico", "extorsao_ameaca", "anuidade_conselho", "ligue_celular", "threat", "account_alert", "scareware", "sextortion", "extortion_password", "toll", "callback", "familiar_emergencia"],
      explica: "Ameaça com bloqueio, multa ou exposição para que o susto fale mais alto que a prudência." },
    { id: "sigilo", nome: "Sigilo", sinais: ["segredo", "conta_alugada", "evita_ao_vivo", "reuniao_urgente"],
      explica: "Pede segredo ou diz que não dá para conversar, assim ninguém por perto avisa que é golpe." },
    { id: "rotina", nome: "Rotina de trabalho", sinais: ["documento_senha", "retido_correio", "conta_recebe", "boleto_trocado", "salario_telefone", "codigo_microsoft", "collab", "maquininha", "sinal_pix", "pix_terceiro", "codigos_reserva", "nfe_bait", "financial", "attachment", "voice_html", "oauth_consent", "bank_change", "zip_password", "thread_hijack", "ia_personalizado", "chatbot_pede"],
      explica: "Se disfarça de tarefa comum do dia (nota, boleto, documento para abrir), quando clicar parece automático." },
    { id: "recompensa", nome: "Curiosidade ou recompensa", sinais: ["vaga_comprada", "bolsa_taxa", "imposto_intermediario", "aparelho_conectado", "dobra_dinheiro", "inss_devolve", "emprestimo_engano", "apk_mensagem", "prize", "too_good", "get_rich", "money_multiplier", "money_return", "money_gift", "money_salary", "crypto", "upgrade_bait", "job", "easy_job", "loan_fee", "debt_deal", "deepfake_famoso"],
      explica: "Acena com prêmio, dinheiro fácil ou vantagem rara, e a vontade de ganhar apaga a desconfiança." }
  ];
  // Trecho curto (até ~80 caracteres) do e-mail ao redor do que o sinal achou, cortado em fim de palavra
  function trechoDe(content, achado) {
    const t = String(achado || "").trim(); if (!t) return "";
    const i = content.toLowerCase().indexOf(t.toLowerCase());
    if (i < 0) return t.length > 80 ? t.slice(0, t.lastIndexOf(" ", 78) > 20 ? t.lastIndexOf(" ", 78) : 78).trimEnd() + "…" : t;
    // a frase inteira onde o sinal apareceu (assim o mesmo trecho não se repete de gatilho em gatilho)
    let a = i, b = i + t.length;
    while (a > 0 && !/[.!?\n]/.test(content[a - 1]) && i - a < 300) a--;
    while (b < content.length && !/[.!?\n]/.test(content[b]) && b - (i + t.length) < 300) b++;
    let x = content.slice(a, b).replace(/\s+/g, " ").trim();
    if (x.length > 80) {
      let k = Math.max(0, x.toLowerCase().indexOf(t.toLowerCase()) - 20);
      if (k) { const sp = x.indexOf(" ", k); k = sp < 0 ? k : sp + 1; }
      let fim = Math.min(x.length, k + 78);
      if (fim < x.length) { const sp = x.lastIndexOf(" ", fim); if (sp > k + 20) fim = sp; }
      x = (k ? "…" : "") + x.slice(k, fim).trim() + (fim < x.length ? "…" : "");
    }
    return x;
  }
  // Sigilo só para a explicação (não é sinal e não pontua): pedido de segredo, ou indisponibilidade/"só por aqui"
  // que só conta junto de pedido de dinheiro ou dados no mesmo e-mail
  const SIGILO_FORTE = /\b(?:nao comente|em segredo|nao conte (?:a|para) ninguem|entre nos|keep this confidential|between us)\b/g;
  const SIGILO_FRACO = /\b(?:confidencial|sigilos[ao]|sigilo|discret[oa]|estou (?:em (?:uma )?|numa )reuniao|(?:nao|n) (?:posso|consigo) (?:atender|falar|ligar)(?: agora| no momento)?|responda so (?:por aqui|por (?:este|esse) e-?mail|por e-?mail|por mensagem)|nao (?:fale|conte|diga|avise) (?:isso |nada )?(?:com|a|para) (?:ninguem|outras pessoas)|i am in a meeting)\b/g;
  const PEDE_DINHEIRO_OU_DADOS = ["bec", "bank_change", "financial", "personal_data", "credentials", "reply_bait", "pay_first", "cred_reuse", "mfa", "code_fwd"];
  function frasesSigilo(r) {
    const f = fold(r.content), temCtx = r.signals.some(s => PEDE_DINHEIRO_OU_DADOS.includes(s.id));
    const achados = [];
    [[SIGILO_FORTE, true], [SIGILO_FRACO, temCtx]].forEach(([re, vale]) => {
      if (!vale) return;
      re.lastIndex = 0; let m;
      while ((m = re.exec(f))) achados.push(r.content.slice(m.index, m.index + m[0].length));
    });
    return achados;
  }
  const ROTINA_FORTE = ["bank_change", "oauth_consent", "voice_html", "zip_password", "thread_hijack"];
  const ROTINA_FRACO = ["collab", "nfe_bait", "financial", "attachment"];
  function gatilhosDe(r) {
    const reforco = r.urls.length > 0 || r.signals.some(s => ["risky_file", "double_ext", "fake_attachment", "macro"].includes(s.id));
    return GATILHOS.map(g => {
      let hit = [], extra = [];
      if (g.id === "sigilo") extra = frasesSigilo(r);
      else if (g.id === "rotina") hit = r.signals.filter(s => ROTINA_FORTE.includes(s.id) || (reforco && ROTINA_FRACO.includes(s.id)));
      else hit = r.signals.filter(s => g.sinais.includes(s.id) || (g.prefixo && s.id.startsWith(g.prefixo)));
      const frases = [];
      const poe = f => { if (f && frases.length < 2 && !frases.some(y => { const p = f.toLowerCase().slice(2, 22), q = y.toLowerCase().slice(2, 22); return y.toLowerCase().includes(p) || f.toLowerCase().includes(q); })) frases.push(f); };
      hit.forEach(s => {
        if (s.source === "conteúdo") (s.matches || []).forEach(m => poe(trechoDe(r.content, m)));
        else (s.id === "authority_name" ? [r.sender.display].filter(Boolean) : (s.matches || []).slice(0, 1)).forEach(m => poe(String(m).slice(0, 80)));
      });
      extra.forEach(m => poe(trechoDe(r.content, m)));
      return { id: g.id, nome: g.nome, ativo: hit.length > 0 || extra.length > 0, frases, explica: g.explica };
    });
  }

  // Texto de alerta/educação: a frase fala do golpe em terceira pessoa ou dá conselho ("golpistas dizem…", "desconfie", "nunca passe…")
  const ENQUADRA_FRASE = /\b(?:golpistas?|criminosos?|bandidos?|chantagistas?|fraudadores?|o criminoso|o golpista|golpe d[oa]s?|(?:e-?mails?|mensage[nm]s?) (?:que|dizendo|como|do tipo|em que|fals[oa]s?|de chantagem)|existem? (?:um |uma )?(?:e-?mails?|mensage[nm]s?|golpes?)|exemplos? de|se (?:voce )?receb\w+|desconfie|fique atent[oa]s?|nao (?:clique|pague|responda|passe|informe|envie|compartilhe)|nunca (?:pedimos|solicitamos|passe|informe|envie|compartilhe|pedem|pede)|alerta de (?:golpes?|fraudes?)|como se proteger|dicas?|use uma senha|troque a senha|ative a|blef\w+)\b/;
  const PRIMEIRA_PESSOA = /\b(?:eu sei|eu tenho|tenho (?:acesso|seus|suas|os seus|as suas|videos?|fotos|gravac\w+)|o meu (?:e|eh) (?:real|diferente|de verdade|verdadeiro|serio)|gravei|invadi|hackeei|instalei)\b/;
  const INSTRUCAO_PAGAR = /\b(?:carteira (?:abaixo|indicada|a seguir|informada)|na carteira|para a carteira|precisa(?:m)? chegar|deve(?:m)? ser (?:pag|envi|transf|deposit)\w*|em \d+ ?(?:h|horas|dias)|ate amanha)\b/;
  const frasesDe = t => t.split(/[.!?;\n]+/).map(x => x.trim()).filter(Boolean);
  // "pague", "transfira"… sem "não/nunca/nem" logo antes
  function mandaPagar(t) {
    const re = /\b(?:pague|paguem|transfira|deposite|envie|mande)\b/g; let m;
    while ((m = re.exec(t))) if (!/\b(?:nao|nunca|nem|jamais)\s+(?:\w+\s+)?$/.test(t.slice(Math.max(0, m.index - 20), m.index))) return true;
    return false;
  }

  /* ---------------------- Dinheiro fora da realidade ---------------------- */
  // Lê "r$ 1.500,00", "r$ 10 mil", "us$ 2k", "5 mil reais", "1,5 milhao" (texto já sem acento e minúsculo)
  const RE_DIN = /(?:r\$|us\$|u\$s|\$)\s?(\d{1,3}(?:[.\s]\d{3})+|\d+)(?:,(\d{1,2}))?(?:\s?(mil|k|milh(?:ao|oes)))?\b|\b(\d{1,3}(?:[.,]\d+)?)\s?(mil|milh(?:ao|oes)) (?:de )?(?:reais|dolares)\b/g;
  // Também aceita número solto ("deposita 150 que cai 1.500"), só onde a regra pede (não é hora, dia, % nem vezes)
  const RE_NUM = /\b(\d{1,3}(?:\.\d{3})+|\d{2,7}|\d(?=\s?(?:mil|k)\b))(?:,(\d{1,2}))?(?:\s?(mil|k)\b)?(?!\s?(?:%|h\b|hs?\b|horas?|dias?|min|minutos?|semanas?|meses|mes\b|vezes|x\b|anos?|pessoas|numeros?))/g;
  function valoresSoltos(t) {
    const out = valoresEm(t); RE_NUM.lastIndex = 0; let m;
    while ((m = RE_NUM.exec(t))) {
      if (out.some(o => m.index >= o.i && m.index < o.fim)) continue;
      let v = parseFloat(m[1].replace(/\./g, "") + (m[2] ? "." + m[2] : "")); if (m[3]) v *= 1000;
      out.push({ v, i: m.index, fim: m.index + m[0].length, txt: m[0].trim() });
    }
    return out.sort((a, b) => a.i - b.i);
  }
  function valoresEm(t) {
    const out = []; RE_DIN.lastIndex = 0; let m;
    while ((m = RE_DIN.exec(t))) {
      let v, mult;
      if (m[1] != null) { v = parseFloat(m[1].replace(/[.\s]/g, "") + (m[2] ? "." + m[2] : "")); mult = m[3]; }
      else { v = parseFloat(m[4].replace(",", ".")); mult = m[5]; }
      if (mult === "mil" || mult === "k") v *= 1000; else if (mult && mult.startsWith("milh")) v *= 1e6;
      if (isFinite(v)) out.push({ v, i: m.index, fim: m.index + m[0].length, txt: m[0].trim() });
    }
    return out;
  }
  const AVISO_GOLPE = /\b(?:golpes?|golpistas?|criminosos?|fraudes?|fraudadores?|desconfie|cuidado|alerta|nunca (?:pague|deposite|transfira)|piramide|pirâmide|e mentira|promessas? (?:de|que))\b/;
  const NOVAS_V146 = new Set(["vaga_comprada", "bolsa_taxa", "registro_disputa", "imposto_intermediario", "falso_verificado", "audiencia_video", "emprestimo_engano", "apk_mensagem", "visualizador", "teste_script", "codigo_microsoft", "palavras_carteira", "boleto_trocado", "tela_banco", "deposito_verificacao", "sem_recibo", "raspe_cartao", "dobra_dinheiro", "ligue_celular", "golpe_es_en", "aparelho_conectado", "le_codigo", "retido_correio", "salario_telefone", "passkey_falsa", "documento_senha", "conta_pessoal", "conta_recebe", "troco_cheque", "conta_alugada", "uti_medico", "segredo", "senha_ligacao", "biometria_pede", "inss_devolve", "anuidade_conselho", "reserva_retida", "copie_endereco", "entrevista_login", "extorsao_ameaca", "falsa_central", "beneficio_taxa", "clickfix", "prompt_injection", "cura_milagrosa",
    "toque_fantasma", "codigo_dispositivo", "presente_taxa", "visor_quebrado", "abre_no_pc", "pix_outra_chave", "isca_vazamento", "recupera_golpe", "pix_por_fora"]);
  const DINHEIRO_RULES = new Set(["job", "easy_job", "get_rich", "pay_first", "job_fee", "crypto"]);
  const LOTERIA = /\b(?:mega(?:-| )?sena|mega da virada|lotofacil|loteria|quina|timemania|premio acumulado|bolao)\b/;
  function dinheiroAbsurdo(f) {
    // frase sem ponto nenhum por milhares de letras vira pedaços: cada pedaço ainda é lido junto com o seguinte
    const out = [], frases = f.split(/(?<=[.!?\n])\s+/).flatMap(fr => fr.length <= 1500 ? [fr] : fr.match(/[\s\S]{1,1500}(?=\s|$)|[\s\S]{1,1500}/g));
    const loteria = LOTERIA.test(f), deposita = /\b(?:deposit\w*|recarg\w*|ativar|pra (?:comecar|entrar)|(?:vc|voce) tambem (?:pode|consegue))\b/.test(f);
    const fmt = v => "R$ " + (v >= 1e6 ? (v / 1e6).toLocaleString("pt-BR") + " milhão" : v.toLocaleString("pt-BR"));
    const mult = [], alto = [], ganhou = [], salario = [];
    frases.forEach((fr, k) => {
      const janela = fr + " " + (frases[k + 1] || "");
      if (loteria || AVISO_GOLPE.test(janela) || !/\d/.test(janela)) return; // sem número não há quantia
      const vs = valoresEm(janela), vsS = valoresSoltos(janela);
      // A) paga X e recebe 3 vezes mais (ou mais)
      const pg = /\b(?:invist\w*|aplic\w*|deposit\w*|pag(?:ue|ar|a|ando)|coloc\w*|bot(?:a|e|ar|ando)|poe|por|transfir\w*|transfer\w*|mand\w*|envi\w*|aport\w*|entr(?:e|a|ar|ando) com)\b/g;
      let m;
      while ((m = pg.exec(janela))) {
        const x = vsS.find(o => o.i > m.index && o.i - m.index < 40);
        if (!x || x.v <= 0) continue;
        const resto = janela.slice(x.fim, x.fim + 160);
        const rc = /\b(?:receb\w*|ganh\w*|lucr\w*|sac\w*|volt\w*|retorn\w*|devolv\w*|vir(?:a|am|ar)|transform\w*|rend\w*|ca(?:i|em|ira)|sai(?:a|r)? com|sair com)\b/.exec(resto);
        if (!rc) continue;
        const y = valoresSoltos(resto).find(o => o.i > rc.index && o.i - rc.index < 45);
        if (!y) continue;
        // "invista R$ 1.000 e receba R$ 300 por mês": renda alta e fixa sobre o valor pago
        const per = /^\s*(?:reais )?(?:por|ao|a cada|todo) (dia|semana|mes)\b/.exec(resto.slice(y.fim - 0));
        if (per) { const r = y.v / x.v * { dia: 30, semana: 4.3, mes: 1 }[per[1]]; if (r >= 0.15) { alto.push(`${x.txt} → ${y.txt} por ${per[1]}`); break; } continue; }
        if (y.v >= 3 * x.v) { mult.push(`${x.txt} → ${y.txt}`); break; }
      }
      // B) retorno alto em pouco tempo: "15% de lucro por semana", "200% em 30 dias"
      const pr = /\b(\d{1,4}(?:[.,]\d+)?) ?% (?:de )?(?:(?:lucro|retorno|rendimento|ganhos?|valorizacao)\b ?)?(?:ao|por|em|a cada) (?:(\d+) )?(dias?|horas?|semanas?|mes(?:es)?)\b/g;
      while ((m = pr.exec(janela))) {
        if (!/\b(?:lucr\w*|retorno|rend\w*|ganh\w*|invest\w*|aplic\w*|valoriz\w*|multiplic\w*)\b/.test(janela) || /\b(?:juros|multa|mora|encargos?|iof|cet|desconto|off)\b/.test(janela)) continue;
        const pct = parseFloat(m[1].replace(",", ".")), n = +(m[2] || 1), u = m[3];
        const dias = n * (u.startsWith("hora") ? 1 / 24 : u.startsWith("dia") ? 1 : u.startsWith("semana") ? 7 : 30);
        if (pct / dias * 30 >= 15) alto.push(m[0]);
      }
      const DOBRA = /\b(?:triplic\w*|quadruplic\w*|(?:multiplic|dobr)\w* (?:o |a )?(?:seu |sua |teu |tua )?(?:dinheiro|capital|investimento|saldo|banca|grana)|(?:\d+|dez|cem) vezes o (?:valor|que (?:voce )?investiu))\b/;
      if (DOBRA.test(janela)) alto.push((janela.match(/\b(?:triplic|quadruplic|multiplic|dobr|\d+ vezes|dez vezes|cem vezes)\w*[^.\n]{0,30}/) || [""])[0].trim());
      // C) quantia alta "esperando por você"
      const gn = /\b(?:voce (?:ganhou|recebeu um premio|foi (?:sorteado|contemplado|premiado|selecionado))|ganhou|premio de|esta(?: te)? esperando|a sua espera|disponivel (?:para (?:voce|resgate|saque)|em seu nome)|liberad[oa] (?:para voce|em seu nome|na sua conta)|valor(?:es)? a receber|dinheiro esquecido|heranca|em seu nome)\b/;
      // "Ganhei R$ 20 mil no app, deposita R$ 30 pra ativar": ganho alto de outra pessoa usado para te fazer depositar
      const isca1 = deposita && /\b(?:ganhei|lucrei|saquei|faturei)\b/.test(janela);
      if (gn.test(janela) || isca1) { const v = vs.filter(o => o.v >= 1000).sort((a, b) => b.v - a.v)[0]; if (v) ganhou.push(v.txt); }
      // D) "salário" absurdo por tarefa simples
      const sl = /(?<!\d)(\d{1,3}(?:[.\s]\d{3}){0,6}|\d+)(?:,\d{2})?(?:\s?(mil|k))? (?:reais )?(?:por|ao|\/) ?(dia|hora|semana|mes)\b/g;
      if (/\b(?:sem experiencia|no (?:seu )?celular|de casa|poucas horas|minutos por dia|tarefas?|curtir|curtindo|avaliar|avaliando|assistir|assistindo|seguir perfis|so (?:clicar|curtir))\b/.test(janela))
        while ((m = sl.exec(janela))) {
          if (!/(?:r\$|reais)/.test(janela.slice(Math.max(0, m.index - 6), m.index + m[0].length + 6))) continue;
          let v = parseFloat(m[1].replace(/[.\s]/g, "")); if (m[2]) v *= 1000;
          const lim = { hora: 80, dia: 300, semana: 1500, mes: 6000 }[m[3]];
          if (v >= lim) salario.push(m[0]);
        }
    });
    const uni = a => [...new Set(a)].slice(0, 4);
    if (mult.length) out.push({ id: "money_multiplier", label: "Promete devolver muito mais dinheiro do que você paga", pts: 26, sev: "critical", types: ["social_engineering", "deceptive"], ms: 2, matches: uni(mult), source: "conteúdo" });
    if (alto.length) out.push({ id: "money_return", label: "Promete lucro alto demais em pouco tempo", pts: 22, sev: "critical", types: ["social_engineering"], ms: 2, matches: uni(alto), source: "conteúdo" });
    // Quantia alta + pedido para pagar/depositar antes: é o golpe da taxa antecipada
    const pagaAntes = /\b(?:deposit\w*|recarg\w*|pagu?e (?:a |uma |so )?(?:taxa|custas|imposto|seguro|ativacao)|taxa de (?:saque|liberacao|transferencia|ativacao)|pra ativar|para ativar|para liberar|pra liberar)\b/.test(f);
    if (ganhou.length) out.push({ id: "money_gift", label: pagaAntes ? "Diz que tem muito dinheiro para você, mas cobra antes para liberar" : "Diz que uma quantia alta de dinheiro está esperando por você", pts: pagaAntes ? 24 : 16, sev: pagaAntes ? "critical" : "high", types: ["deceptive", "social_engineering"], ms: pagaAntes ? 2 : null, matches: uni(ganhou), source: "conteúdo" });
    if (salario.length) out.push({ id: "money_salary", label: "Paga demais por uma tarefa simples", pts: 22, sev: "critical", types: ["social_engineering"], ms: 2, matches: uni(salario), source: "conteúdo" });
    return out;
  }

  const CANAL_OFICIAL = /\b(?:gerencie|acompanhe|consulte|confira|veja) (?:tudo |os detalhes |o valor |o limite )?(?:no|pelo|pela|na) (?:app|aplicativo)\b|\b(?:no|pelo|pela|na) (?:proprio )?(?:app|aplicativo|site|portal) (?:oficial|do seu banco|do banco|da receita|do detran|da administradora)|\bcarteira digital de transito\b|\b(?:internet banking|extrato do seu banco)\b|\bconta (?:que voce )?informad[ao] na declaracao\b|\bconta que voce informou na declaracao\b/;
  /* ---- Aviso comum (v152): o que decide é o que a mensagem pede e para onde ela leva, não o vocabulário.
     "Processo", "intimação", "fatura", "multa", "bloqueio" e "código" são assunto de todo dia no Brasil. ---- */
  // Manda resolver num lugar que a pessoa já conhece e abre sozinha
  const CASA = /\b(?:n[oa]s?|pel[oa]s?|em|a|ao|dentro d[oa]|abr(?:a|ir) [oa]?|us(?:e|ar) [oa]?|entr(?:e|ar) n?[oa]?|acess(?:e|ar) [oa]?|consult(?:e|ar) [oa]?|procur(?:e|ar) [oa]?|entrando na)\s?(?:(?:seu|sua|nosso|nossa|proprio|propria) )?(?:app|aplicativo|minhas? (?:conta|compras|viagens|importacoes)|meus pedidos|seus pedidos|sua conta|area (?:do|da|de|restrita|logada)|agencia|central de ajuda|e-?cac|meu inss|e-?saj|pje|cartorio|cras|portal (?:do|da|de|e-cac)|pagina do participante|propria fatura|sistema academico|internet banking|site (?:oficial|do|da)|loja do seu celular|canais oficiais|caixa de mensagens|chat|guiche|unidade|faculdade|advogado|banco de origem)\b|\bcodigo de barras da (?:sua )?(?:fatura|conta)\b/;
  // Ordem de tirar dinheiro do bolso (o substantivo "pagamento" ou "foi pago" não conta)
  const MANDA_DINHEIRO = /\b(?:pag(?:ue|uem|a) |pagando|transfira|transfere|deposit[ae]|recolha|quite|adiante|(?:faca|faz|fazer|gere|mande|envie|manda) (?:o |um |esse |este )?(?:pix|deposito|ted|transferencia|sinal|valor|comprovante)|(?:faca|faz|fazer) (?:uma |a |sua )?recarga|recarregue|compre|efetue o pagamento|por pix|via pix|no pix|chave pix[: ]|(?:pix )?copia e cola (?:abaixo|a seguir))/;
  // Ordem de entregar dado, código, foto ou acesso
  const MANDA_DADO = /\b(?:inform(?:e|ar|ando)|envi(?:e|ar|ando)|mand(?:e|a|ar)|digit(?:e|ar|ando)|preench(?:a|er)|confirm(?:e|ar|ando)|valid(?:e|ar)|atualiz(?:e|ar)|pass(?:e|a|ar)|respond(?:a|er|endo) com|(?:precis|necessit|solicit)amos (?:d[oae]s? )?|forneca|complet(?:e|ar)|cadastr(?:e|ar)|insir[ao]|tenha em maos|entre com|dig(?:a|ite))\b[^.!?\n]{0,70}\b(?:cpf|rg|senhas?|codigos?|token|cvv|cartao|selfie|fotos?|documentos?|dados|agencia|conta e senha|pin|nome completo|data de nascimento|assinatura eletronica|biometria|reconhecimento facial|chave (?:j|pix)|telefone)\b|\b(?:login|senha) d[aeo] [^.!?\n]{0,30}\be o codigo\b/;
  // Porta sem endereço à vista: quem lê vai clicar sem saber para onde
  const PORTA_CEGA = /\bcli(?:que|car|cando|ca)\b|\btoque\b|\b(?:(?:n[oa]|pel[oa]|nest[ea]|ness[ea]|d[eo]|meu|est[ea]|ess[ea]|seguinte|segue(?: o)?|abra o|acesse o|siga o)s? links?\b(?! d[ae] (?:sala|reuniao))|link (?:encurtado|abaixo|a seguir)|botao|formulario|whats\w*|telegram|zap|escane\w+|compactad\w+|zip|anexad[oa]|planilha|central (?:abaixo|0800)|numero abaixo|telefone abaixo)\b|\b(?:site|pagina|endereco|arquivo|anexo|portal) (?:abaixo|a seguir|acima|ao lado)\b|\bnovo portal\b|\b(?:ness[ea]|nest[ea]|dess[ea]) (?:site|app|aplicativo|pagina|portal|numero|contato)\b|\bacess(?:e|ar) (?:aqui|agora|ja|o site\b(?! (?:d[aeo]|oficial))|(?:a )?plataforma)|\b(?:faca|fazendo|faz) (?:o )?login\b|\blog(?:ue|a|ar)\b|\b(?:abra|baixe|baixar|descompacte|execute|instal\w+) (?!(?:o |a |seu |nosso )?(?:app|aplicativo|sua conta|minhas?)\b)\w+|\bconsulte sua placa\b|\b(?:ligue|ligar)\b(?! (?:1\d\d|para (?:1\d\d|o numero (?:que esta |do |no ))))|\bfal[ae] com\b(?! (?:a |o |seu |sua )?(?:imobiliaria|condominio|sindico|escola|secretaria|clinica|medico|gerente))|\b(?:entre|entrar) com (?:a |o )?(?:sua|seu)\b(?! conta gov)|\bresponda (?:a |est[ea]|sim|nao\b)|\bresponda (?:a )?pesquisa|\bcompartilhe com\b/;
  const PIX_NA_MAO = /\b(?:via|por|pelo|no|um|em) (?:qr ?code )?pix\b|\bpix (?:abaixo|pra mim|para mim)\b|\bqr ?code\b|\bchave pix\b/;
  const ORDEM = /\b(?:pague|quite|regularize|renove|atualize|recadastre|cadastr[ea]|verifique|confirme|valide|resgate|troque|desbloqueie|libere|gere|emita|doe|envie|mande|informe|responda|contate|contestar|aproveite|garanta|acesse o documento)\b/;
  const MEXE_NA_CONTA = /\b(?:metodo de pagamento|identidade|assinatura eletronica|dispositivo de seguranca|informacoes|sua conta (?:para|de anuncios)|dados bancarios)\b/;
  const APERTO = /\b(?:hoje|agora(?: mesmo)?|imediat\w+|urgente\w*|ultim[ao] (?:chance|aviso|dia|oportunidade|notificacao)|\d+ ?(?:h|horas?|minutos?) (?:para|pra)|senao|(?:em|dentro de|nas proximas) (?:ate )?\d+ ?(?:h|horas?|minutos?)|ate (?:hoje|as \d+)|sob pena|caso contrario|para (?:evitar|nao perder|nao ter|desbloquear|liberar|reativar))\b/;
  // Convite de rodapé para ter o aplicativo da empresa: não é o "instale este programa" do golpe
  const APP_RODAPE = /\bbaixe o (?:app|aplicativo)\b[^.!?\n]{0,60}/g, APP_COM_MOTIVO = /\b(?:link|anexo|apk|abaixo|envia\w+|suporte|atendente|tecnic\w+|seguranca|protecao|whats\w*|instal\w+|para (?!(?:android|iphone|ios|celular)\b)\w+|e (?:confirm|inform|digit|valid|regulariz|desbloque|liber|pag)\w+)\b/;
  // Rodapé que todo e-mail de empresa traz: não conta a história da mensagem, então a IA e os pedidos não o leem
  const RODAPE = /(?:voce (?:recebeu|esta recebendo|recebe) est[ea] (?:e-?mail|mensagem) (?:porque|pois|por)|(?:para |se |caso )?(?:nao (?:deseja|quer|quiser) (?:mais )?receber|prefere nao receber)|cancelar (?:a )?inscricao|descadastr\w*|politica de privacidade|termos de uso|todos os direitos reservados|app store|google play|gerenciar preferencias|ajuste os avisos)[^.!?\n]*/g;
  /* Letra miúda que todo e-mail de empresa traz. Cada regra olha a frase inteira: a palavra só deixa de contar quando a frase fala DISSO,
     então "clique aqui e confirme seus dados" no rodapé continua contando. */
  const VERBO_PEDE = /\b(?:inform(?:e|ar|ando)|envi(?:e|ar|ando)|mand(?:e|ar)|confirm(?:e|ar|ando|acao)|atualiz(?:e|ar|ando|acao)|valid(?:e|ar|ando|acao)|preench\w+|forne\w+|digit(?:e|ar|ando)|insir\w+|inser\w+|cadastre|recadastr\w+|regulariz\w+|complet(?:e|ar)|verifi(?:que|car|cacao)|pass(?:e|ar)|respond\w+|pedi(?:mos|r)|solicit\w+|precis\w+|necessari\w+|exig\w+|revis(?:e|ar)|corrij\w+|corrigir|vaz(?:ou|aram|ado|ados|amento)|expost\w+|clique|acesse|deixe|coloque|libere|liberar|use)\b/;
  const LETRA_MIUDA = {
    // "Clique aqui para ver no navegador", "não quer mais receber? clique aqui"
    cta: (x, f, i, j) => { const w = f.slice(Math.max(0, i - 130), j + 90); return /^(?:clique aqui|click here|acesse (?:o link|aqui)|clique (?:no link|abaixo))$/.test(x) && /\b(?:(?:n[oa]|seu) navegador|visualiz\w+|pagina (?:da )?web|versao (?:online|web)|(?:nao (?:quer|deseja|quiser|desejar)|deixar de|parar de)(?: mais)? receber|descadastr\w+|unsubscribe|cancel\w+ (?:a |sua |o )?(?:inscricao|assinatura|recebimento)|remover (?:este|esse|seu) (?:endereco|e-?mail)|(?:in your|view in) browser)\b/.test(w) && !/\b(?:senha|codigo|cpf|conta|bloque\w+|suspen\w+|valid\w+|confirm\w+)\b/.test(w); },
    personal_data: (x, f, i, j, fr) => {
      if (/^(?:seus dados|dados pessoais)$/.test(x)) { const t = fr(i, j).t; if (t.length < 6000 && !VERBO_PEDE.test(t.replace(/\b(?:acess(?:e|ar)|consulte|clique)\b[^.!?\n]{0,40}\b(?:politica|aviso|portal|termos?|declaracao)\b[^.!?\n]{0,20}\bprivacidade\b/g, " "))) return true; }
      // "limitado a 2 por CPF", "CPF/CNPJ: 12.345…": regulamento e nota fiscal
      return x === "cpf" && (/\b(?:por|cada|mesmo) $/.test(f.slice(Math.max(0, i - 7), i)) || /^(?:\/cnpj)?\s?:\s{0,3}[\d*x]/.test(f.slice(j, j + 12)));
    },
    // Regra de cancelamento de consulta, reserva ou ingresso
    threat: (x, f, i, j) => x === "cancelamento" && /^ d[ea] (?:sua )?(?:inscricao|assinatura (?:d[aeo] )?(?:e-?mails?|newsletter))\b/.test(f.slice(j, j + 50)) && /\b(?:e-?mails?|newsletter|receber)\b/.test(f.slice(Math.max(0, i - 200), j + 60)) || /^(?:multa|cancelamento|cancelad[ao]s?)$/.test(x) && /\b(?:politica de cancelamento|(?:nao|sem) (?:comparec\w+|aviso previo)|antecedencia|reagend\w+|remarc\w+)\b/.test(f.slice(Math.max(0, i - 160), j + 160)) && !/\b(?:conta|cartao|acesso|cpf)\b/.test(f.slice(Math.max(0, i - 40), j + 40)),
    // "PIN 8f3a…": rótulo com o valor do lado, num recibo, sem ninguém pedindo
    credentials: (x, f, i, j) => x === "pin" && /^\s{0,3}:?\s{0,3}[a-z]{0,12}_?(?=[a-z0-9_-]{0,30}\d)[a-z0-9_-]{4,40}\b/.test(f.slice(j, j + 60)) && !VERBO_PEDE.test(f.slice(Math.max(0, i - 80), i)),
    // Bitcoin como assunto de aula ou notícia: sem promessa de ganho nem ordem de investir
    crypto: (x, f, i, j, fr, uma) => !/(?:r\$|us\$|\$|€)|\d (?:mil|reais|dolares|euros|dollars|btc|bitcoins?)\b/.test(f.slice(Math.max(0, i - 80), i + 80)) && /^(?:bitcoin|btc|cripto\w*|usdt)$/.test(x) && uma("criptoSemOrdem", () => !/\b(?:invista|investir|aplique|deposit\w+|lucr\w+|rend(?:a|e|er|imentos?)|retorno|garantid\w+|dobr\w+|multipli\w+|saque|sacar|saldo|carteira|wallet|transf(?:ira|erir|erencia)|envi(?:e|ar)|receb(?:a|er)|ganh(?:e|ar|os?)|% ao (?:dia|mes)|pague|pagar|pagamento|compre|resgat\w+|chave|frase|robo|sinais|minerac\w+|airdrop|bonus)\b/.test(f)),
    // "Cartão presente R$ 0,00" na conta do pedido, ou no endereço de uma página
    bec: (x, f, i, j) => /^cart(?:ao|oes)[ -]presente$/.test(x) && (/^\s{0,3}:?\s{0,3}-?\s?r\$/.test(f.slice(j, j + 12)) || f[i - 1] === "/"),
    secrecy: (x, f, i) => x === "confidencial" && /\bempresa $/.test(f.slice(Math.max(0, i - 9), i)),
    // Falar de pedágio (tag, viagem) não é cobrar pedágio
    toll: (x, f, i, j, fr, uma) => /^(?:pedagios?|portico|free ?flow)$/.test(x) && uma("pedagioSemCobranca", () => !/\b(?:pendent\w*|pendencia\w*|em aberto|debitos?|divida|multas?|autuac\w+|infrac\w+|cnh|placa|regulariz\w+|evas\w+|atras\w+|vencid\w+|nao pag\w+|sem pagamento|taxas?|detran)\b/.test(f))
  };
  // Texto que fala de um botão ou link, e linha curta que é só um botão ("Ver publicação", "Acessar")
  const FALA_DE_LINK = /\b(?:cliqu?\w*|toque|aperte|pressione|acess[ea]r?|entre|abra|use|pel[oa]|n[oa])\b[^.!?\n]{0,30}\b(?:aqui|botao|botoes|link|links)\b|\b(?:botao|link) (?:abaixo|acima|a seguir|ao lado)\b|\bclick (?:here|below|the (?:link|button))\b/;
  /* Linha sozinha que é o texto de um botão ("Ouvir agora", "Get Premium", "Ver más"). Frase comum não conta: tem de começar com
     maiúscula, ser curta, não ter pontuação no meio nem falar de pessoa ou dia, e o verbo do dia a dia precisa vir com coisa de botão. */
  const BOTAO_FORTE = "acessar|acesse|acompanhar|acompanhe|avaliar|consultar|consulte|visualizar|rastrear|rastreie|resgatar|resgate|regularizar|regularize|liberar|libere|emitir|negociar|negocie|ativar|ative|verificar|verifique|atualizar|atualize|track|verify|manage|activate|unlock|redeem|acceder|rastrear|activar|canjear";
  const BOTAO_VERBO = BOTAO_FORTE + "|assinar|assine|ouvir|ouca|escutar|escute|ver|veja|abrir|abra|entrar|entre|confirmar|confirme|conferir|confira|pagar|pague|baixar|baixe|instalar|instale|comprar|compre|pedir|peca|reservar|reserve|garantir|garanta|aproveitar|aproveite|pegar|pegue|usar|use|renovar|renove|experimentar|experimente|testar|teste|comecar|comece|continuar|continue|finalizar|finalize|concluir|participar|participe|assistir|assista|conhecer|conheca|descobrir|descubra|explorar|explore|seguir|siga|falar|fale|responder|responda|redefinir|trocar|troque|alterar|solicitar|solicite|contratar|contrate|simular|simule|inscrever|cadastrar|fazer|faca|ler|leia"
    + "|get|view|see|open|confirm|listen|play|watch|shop|buy|order|start|try|join|claim|save|download|install|update|reset|review|read|learn|discover|explore|book|renew|upgrade|subscribe|continue|pay|check|go|complete"
    + "|escuchar|escucha|comprar|compra|descargar|descarga|empezar|empieza|obtener|obten|suscribirse|suscribete|iniciar|inicia|probar|prueba|descubrir|descubre|ver|mira|pedir|pide|reservar|conocer|conoce|leer|seguir|sigue|aprovecha|aprovechar";
  const BOTAO_ALGO = "mais|tudo|todos|todas|detalhes?|ofertas?|promoc(?:ao|oes)|descontos?|cupo(?:m|ns)|beneficios?|premios?|brindes?|bonus|planos?|assinaturas?|contas?|cadastro|dados|perfil|senha|app|aplicativo|site|loja|lojas|carrinho|pedidos?|compras?|entregas?|encomendas?|pacotes?|faturas?|boletos?|(?:2a|segunda) via|pagamentos?|nota fiscal|recibo|comprovante|extrato|documentos?|contrato|arquivos?|anexos?|mensagens?|notificac(?:ao|oes)|convite|eventos?|ingressos?|vagas?|inscricao|reservas?|passage(?:m|ns)|catalogo|colecao|produtos?|novidades?|lancamentos?|playlists?|musicas?|albu(?:m|ns)|episodios?|temporada|podcasts?|videos?|filmes?|series?|aulas?|cursos?|artistas?|relatorio|resumo|resultados?|publicac(?:ao|oes)|processo|proposta|acordo|dividas?|limite|credito|cartao|saldo|pontos|milhas|emprestimo|e-?mail|identidade|acesso|login|atividade|pesquisa|avaliacao|atendente|atendimento|suporte|termos|politica|aviso|noticia|artigo|materia|guia|e-?book|cardapio|restaurantes?|gratis|teste gratis"
    + "|premium|pro|started|more|all|deals?|offers?|details?|discounts?|coupons?|plans?|account|orders?|trial|free trial|tickets?|packages?|payment(?: method)?|passwords?|invoices?|bills?|receipts?|documents?|files?|messages?|invite|invitation|products?|catalog|songs?|albums?|episodes?|movies?|shows?|report|results?|terms|notice|article|guide|menu|subscription|membership|bag|cart|checkout|shopping|website|store|address|device|activity|settings|offline"
    + "|mas|todo|oferta especial|descuentos?|cupon(?:es)?|cuenta|sesion|aplicacion|tienda|carrito|suscripcion|factura|detalles|planes|entradas|canciones|capitulos?|correo|contrasena|gratis";
  const BOTAO_JA = "agora|ja|aqui|hoje|gratis|online|now|here|today|free|ahora|ya|aqui|hoy";
  const BOTAO_ART = "(?:(?:todos|todas|all|o|a|os|as|meu|minha|meus|minhas|seu|sua|seus|suas|no|na|em|com|the|your|my|an|in|to|for|el|la|los|las|mi|mis|tu|tus|en) ){0,2}";
  const BOTAO_RABO = "(?: (?:de|do|da|dos|das|no|na|em|com|para|por|of|for|on|in|with|to|del|en|con|ate)(?: [a-z0-9%$-]{1,18}){1,3}| [a-z0-9%$-]{1,18})?";
  const BOTAO_FIXO = "saiba mais|saber mais|ir para(?: [a-z0-9-]{1,18}){1,4}|ir ao (?:site|app|carrinho)|sign (?:in|up)|log ?in|entrar|register|inscreva-se|cadastre-se|suscribirse|registrarse|registrate|unirse|comece por aqui|mais (?:detalhes|informacoes)|more (?:info|details)|more information|go to [a-z0-9 -]{2,24}|open in [a-z0-9 -]{2,20}";
  const RE_BOTAO = new RegExp(`^(?:(?:quero |i want to )?(?:(?:${BOTAO_VERBO})(?: ?(?:${BOTAO_JA}))?|(?:${BOTAO_VERBO})(?:-se)? ${BOTAO_ART}(?:${BOTAO_ALGO})${BOTAO_RABO}|(?:${BOTAO_VERBO}) (?:comprando|assistindo|ouvindo|navegando|shopping|reading|watching|listening)|(?:${BOTAO_FORTE})(?: [a-z0-9-]{1,18}){1,4}|(?:${BOTAO_FIXO})(?: (?:${BOTAO_JA}))?)|(?:eu )?quero (?:(?:o |a )?(?:meu|minha) (?:${BOTAO_ALGO})|(?:ser|virar) (?:assinante|cliente|membro|socio|parceiro|premium|aluno)|(?:${BOTAO_JA})))$`);
  const NAO_BOTAO = /\b(?:ela|ele|eles|elas|voce|vc|eu|mim|comigo|contigo|gente|mae|pai|amanha|ontem|depois|antes|ainda|segunda(?! via)|terca|quarta|quinta|sexta|sabado|domingo|que|se|nao|foi|era|esta|estava|vai|vou|tomorrow|yesterday|monday|tuesday|wednesday|thursday|friday|saturday|sunday|me|him|her|them|was|were|is|manana|ayer|lunes|martes|miercoles|jueves|viernes)\b/;
  function linhaDeBotao(l) {
    const t = l.trim().replace(/^[^\p{L}\d]{1,4}\s*/u, "").replace(/\s*[^\p{L}\d.,:;?]{1,4}$/u, "").replace(/\s+/g, " ");
    if (!/^\p{Lu}/u.test(t) || t.length > 48 || /[.,:;?!|]/.test(t)) return false;
    const x = fold(t); return RE_BOTAO.test(x) && !NAO_BOTAO.test(x.replace(/^(inscreva|cadastre)-se\b/, "$1"));
  }
  /* A imagem mostra o texto do botão, nunca o endereço dele. "certo": há um botão (ou "clique aqui") sem conferir, mesmo que outro
     endereço apareça no rodapé. "talvez": não vi botão, mas pode haver, e nenhum endereço foi lido. "": não falta nada. */
  function botaoSemConferir(body, input, urls, senderEmail) {
    if ((input.anchors || []).some(a => /^(?:https?:\/\/|www\.)/i.test(String((a && a.href) || "").trim()))) return ""; // a pessoa já trouxe o link
    if (/c[âa]mera \(/i.test(String(input.source || ""))) return ""; // código de barras ou QR lido direto
    const l = body.split("\n").map(x => x.trim()).filter(Boolean), temEndereco = x => /https?:|www\.|[a-z0-9]\.(?:com|net|org|br|io|me|app|example)\b/i.test(x) && !/@/.test(x);
    // Endereço escrito logo abaixo ou acima do botão já é o caminho à vista
    if (l.some((x, i) => linhaDeBotao(x) && !(urls.length && [i - 1, i + 1, i + 2].some(k => l[k] && temEndereco(l[k]))))) return "certo";
    if (urls.length) return "";
    if (FALA_DE_LINK.test(fold(body))) return "certo";
    const papel = !senderEmail && (/\b\d{5}[.\s]?\d{5}\s+\d{5}[.\s]?\d{6}\s+\d{5}[.\s]?\d{6}\s+\d\s+\d{14}\b|\b\d{47,48}\b/.test(body) || /(?:^|\s)000201\d{4}/.test(body)); // boleto ou Pix
    return papel ? "" : "talvez";
  }
  const DE_IMAGEM = /\bOCR\b|c[âa]mera|\bprint\b|grava[çc][ãa]o|rolagem/i;
  const AVISO_COMUM_IDS = new Set(["financial", "threat", "br_baits", "personal_data", "credentials", "account_alert", "authority", "generic_greeting", "format", "seasonal", "attachment", "sender_invalid", "loan_fee", "too_good", "bank_update", "prize", "urgency", "cta", "qr", "short_link", "debt_deal", "sender_digits", "collab", "taxa_antes", "tax_doc", "job", "conta_luz", "cred_reuse"]);
  const PEDE_ALGO = /https?:|www\.|(?<![a-z0-9-])-*[a-z0-9][a-z0-9-]*\.(?:com|net|org|online|site|xyz|top|info|br)\b|\blink\b|\b0800\b|\b(?:4\d{3}|3003|3004)[ -]\d{4}\b|\btelefone para\b|\(?\d{2}\)? ?9?\d{4}-?\d{4}\b|\bpix\b|\bchave\b|\b(?:clique|acesse o|responda|informe|digite|envie|mande|ligue|confirme seus|atualize seus|regularize)\b/;
  function SO_CANAL_OFICIAL(f) { return CANAL_OFICIAL.test(f) && !PEDE_ALGO.test(f); }

  // Palavras que acompanham o nome da marca sem mudar quem diz estar falando
  const NOME_GENERICO = /^(?:o|a|e|de|do|da|dos|das|no|na|em|com|para|the|of|br|brasil|sa|s|ltda|banco|bank|central|equipe|time|suporte|support|atendimento|sac|seguranca|security|alertas?|avisos?|notificac(?:ao|oes)|notifications?|informa|oficial|cartao|cartoes|contas?|account|clientes?|servicos?|service|cobrancas?|faturas?|pix|app|online|digital|noreply|no|reply|naoresponda|nao|responda|financeiro|relacionamento|cadastro|entregas?|rastreamento|rastreio|encomendas?|team|teams|help|desk|billing|protocolo|antifraude|prevencao|fraudes?)$/;
  const MARCAS_NOME = ["itau", "bradesco", "santander", "nubank", "netflix", "paypal", "picpay", "serasa", "correios", "microsoft", "amazon", "binance", "shopee", "spotify", "sicredi", "sicoob"];
  // Pix para chave de pessoa: celular, CPF ou e-mail gratuito
  const PIX_PESSOAL = /\b(?:chave|pix)\b[^\n]{0,60}?(?:(?:\+?55\s?)?\(?\b\d{2}\)?\s?9\d{4}[-\s]?\d{4}\b|\b9\d{4}-\d{4}\b|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|@(?:gmail|hotmail|outlook|live|yahoo|bol|uol|icloud|proton|terra)\.)/;
  // Serviços em que qualquer pessoa cria "nome-que-quiser.servico.com" e manda e-mail de lá
  const PLATAFORMA_ABERTA = new Set(["zendesk.com", "freshdesk.com", "freshservice.com", "myshopify.com", "wordpress.com", "blogspot.com", "wixsite.com", "atlassian.net", "atlassian.com", "github.io", "gitlab.io", "notion.site", "service-now.com", "typeform.com", "jotform.com", "webflow.io", "squarespace.com", "weebly.com", "herokuapp.com", "netlify.app", "vercel.app", "onmicrosoft.com", "helpscout.net", "intercom-mail.com", "zohodesk.com", "firebaseapp.com"]);
  // Frases que tiram o peso de um achado (ver "Regras de conteúdo")
  const CONSELHO_PAGAR = /\bantes de (?:fazer )?(?:qualquer|um|uma) (?:pix|pagamento|transferencia)\b|\bconfirm\w* por outro canal\b|\bnunca (?:faca|pague|transfira)\b/;
  const RE_MOSTRA_QR = /\b(?:apresente|mostre|exiba|apresentar|mostrar)\b[^.\n]{0,30}\bqr ?code\b[^.\n]{0,40}\b(?:na entrada|na portaria|no embarque|no check-?in|na catraca|na bilheteria)\b/;
  const LE_QR = /\b(?:escaneie|escanear|aponte a camera|leia o)\b/;
  const CODIGO_NA_PORTA = /\b(?:ao|para o|pro) (?:entregador|motoboy|motorista|carteiro)\b[^.!?\n]{0,40}\b(?:(?:na hora|no momento|no ato) d[aeo] (?:receber|recebimento|entrega)|(?:quando|depois que|assim que) (?:ele |o pedido |a encomenda |voce )?(?:chegar|receber|estiver com)|ao receber|com (?:o |a )?(?:pedido|pacote|produto|encomenda) (?:em|na) maos?)\b/;
  const NUNCA_PEDE = /\b(?:nunca|jamais|nao (?:pede|pedimos|cobra|cobramos|solicita|solicitamos|liga|ligamos|envia|faz))\b/;
  const SE_RECEBER = /\bse (?:voce )?(?:receber|alguem|(?:te |lhe )?pedirem)\b/;
  /* Texto gigante: do miolo entram só os trechos que pedem senha, código ou dinheiro (até 20 mil letras). O resto fica sem ler, e isso é avisado */
  const OFERECE_PAGAR = /\b(?:me (?:passa|manda|fala|diz)|qual|passa)\b[^.!?\n]{0,20}\b(?:chave|pix)\b[^.!?\n]{0,60}\b(?:que|pra|para) eu (?:ja |te |lhe |ti )*(?:mand|pag|transfir|deposit|faz|faco|devolv)\w*(?: (?:agora|hoje|ja|amanha))?/g;
  // "Faça um Pix nas próximas 3 horas", "pague por Pix agora e envie o comprovante": quem escreve isso não é a empresa do remetente
  function pagaComPressa(t) {
    const manda = /\b(?:(?:faca|fazer|faz|realize|efetue) (?:o |um |a |uma )?(?:pix|deposito|ted|transferencia|pagamento)|transfira|deposite|(?:pague|pagando|quite|recolha)\b[^.!?\n]{0,60}\b(?:pix|chave|conta d[aeo])|pagamento (?:por|via|no) pix)\b/.exec(t);
    if (!manda) return false;
    const perto = t.slice(Math.max(0, manda.index - 80), manda.index + 200);
    return /\b(?:envi|mand|encaminh|mostr)\w+ (?:o |seu )?(?:comprovante|recibo)\b|\b(?:agora|imediat\w+|(?:em|dentro de|nas proximas) (?:ate )?\d+ ?(?:h|horas?|minutos?)|sob pena|ainda hoje|(?:para|e) (?:evit\w+|liberar|suspender|desbloquear|cancelar))\b/.test(perto);
  }
  // Os dados do cartão e os segredos da conta, com o verbo que for ("remeta os números do verso do cartão")
  const PEDE_SEGREDO = /\b(?:tres|3) (?:numeros?|digitos?|algarismos?) (?:de tras|do verso|atras)\b|\bcombinacao secreta\b|\bnumeros? (?:da|de) (?:frente|tras) (?:do cartao|e|,)|\b(?:numeros?|codigo|digitos?|combinacao|foto(?:grafia|s)?) (?:d[oa]s?|(?:que (?:esta|estao|ficam?)|gravad[oa]s?|impress[oa]s?|escrit[oa]s?)(?: gravad[oa]s?| impress[oa]s?| escrit[oa]s?)? n?[oa]s?) (?:verso|costas|frente|cartao)\b|\b(?:segredo|combinacao|senha) de (?:quatro|seis|4|6) (?:digitos|numeros|algarismos)\b|\b(?:mesma|same|misma) (?:senha|palavra de acesso|palavra-passe|password|clave|contrasena)\b[^.!?\n]{0,40}\b(?:usa|do|use|for|del?)\b[^.!?\n]{0,15}\be-?mail\b|\b(?<!\b(?:nunca|no|never|not) )(?:escrib[ea]|ingres[ea]|envi[ae]|introduzca|digit[ea]|pon|enter|type|send)\b[^.!?\n]{0,40}\b(?:numeros? de (?:tu|su|la) tarjeta|card number)\b/;
  // "Ligue no número do verso do cartão" é o conselho certo, não um pedido dos números
  const LIGUE_VERSO = /\b(?:lig(?:ue|ar|a)|telefone|chame|fale|confirme|central|contate)\b[^.!?\n]{0,50}\bnumero (?:d[oe]|que (?:esta|fica) n[oa]|n[oa]) (?:verso|costas)(?: d[eo] (?:seu )?cartao)?/g;
  /* Pede algo que dá para roubar: segredo, dinheiro, programa instalado, conta trocada ou conversa por telefone. Lê frase por frase (texto já sem as frases de aviso).
     "Digite este código no aplicativo", "pague com Pix ou cartão" e "troque a senha" são o normal de quem é sério: não contam. */
  const VERBO_DAR = "(?:inform(?:e|ar|ando|em)|envi(?:e|ar|ando|em)|mand(?:e|a|ar|em)|respond(?:a|e|er|endo|am)|encaminh(?:e|ar)|pass(?:e|ar)|dit(?:e|ar)|preench(?:a|er)|confirm(?:e|ar)|valid(?:e|ar)|fornec\\w+|forneca|escrev(?:a|er)|digit(?:e|ar)|reply|send|share|tell|give|provide|enter|submit|confirm|facilit(?:e|a|ar)|indi(?:que|car)|ingres(?:e|a|ar)|introdu(?:zca|ce|cir)|compart(?:a|e|ir)|comparti?lh(?:e|ar))";
  const ENTREGA = [
    new RegExp("\\b" + VERBO_DAR + "\\b[^.!?\\n]{0,80}\\b(?:senhas?|passwords?|contrasenas?|clave|credenciais|credentials|cvv|cvc|(?:numero|dados|validade|foto) d[oe] (?:seu )?cartao|card (?:number|details)|(?:numero|datos) de (?:la |su |tu )?tarjeta|dados bancarios|datos bancarios|bank (?:details|account)|chave pix|agencia e conta|frase (?:secreta|de recuperacao)|seed phrase|cpf|selfie)\\b"),
    /\b(?:envi(?:e|ar|a)|mand(?:e|a|ar)|respond(?:a|e|er|endo)|encaminh(?:e|ar)|pass(?:e|ar)|dit(?:e|ar)|repass(?:e|ar)|me (?:diga|informe|fale)|reply|send|share|tell|give|forward|compart(?:a|e|ir))\b[^.!?\n]{0,70}\b(?:codigos?|code|token|otp|pin)\b/,
    /\b(?:atualiz(?:e|ar)|troqu?e|regulariz(?:e|ar)|update|actuali(?:ce|zar))\b[^.!?\n]{0,30}\b(?:cartao|pagamento|cobranca|payment|billing|card|tarjeta|pago)\b/,
    /\b(?:usuario|login|username) (?:e|and|y) (?:a |sua |su |your )?(?:senha|password|contrasena|clave)\b[^.!?\n]{0,50}\b(?:formulario|abaixo|resposta|respond\w+|neste|below|reply)\b/,
    /\b(?:pague|paguem|quite|abone|recolha|regularize)\b(?! ?(?:menos|\d ?x|(?:com|no|em|via|pelo|por)\b|ate \d+ ?x|so \d+ ?x|quando|depois))(?![^.!?\n]*\b(?:no (?:app|aplicativo|internet banking)|pelo (?:app|aplicativo)|debito automatico|parcel\w+|\d+ ?x)\b)/,
    /\b(?:transfira|deposite|transfiera|faca (?:o |um |uma )?(?:pix|deposito|transferencia|pagamento)|(?:efetue|realize) (?:o|um|a) (?:pagamento|pix|deposito|transferencia)|haga (?:el |un |una )?(?:pago|deposito|transferencia)|realice (?:el |un |una )?(?:pago|deposito|transferencia)|wire|pay (?:the|a|your|this|now)|send (?:the )?(?:money|funds|payment)|copia e cola)\b/,
    /\bpag\w*\b[^.!?\n]{0,30}\b(?:taxas?|multas?|tarifas?|impostos?|tributos?|tasas?|gastos|aranceles?|fee|pendencias?|debitos?|diferenca)\b|\b(?:taxa|tarifa|tasa|fee) (?:de|of) [^.!?\n]{0,40}\b(?:r\$|\$|€|liber\w+|reentrega|reenvio|desembaraco)/,
    /\b(?:cart(?:ao|oes)[ -]presente|vales?[ -]presente|gift ?cards?|tarjetas? (?:de )?regalo)\b[^!?]{0,150}\b(?:codigos?|codes?|fotos?|envi\w+|mand\w+|send)\b/,
    /\b(?:instal(?:e|ar|a|ing)?|install|execut(?:e|ar)|rode|descargue|run)\b[^.!?\n]{0,50}\b(?:programa|modulo|certificado|plugin|extensao|atualizacao|arquivo|suporte|software|update|archivo|anexo|apk)\b|\b(?:anydesk|teamviewer|rustdesk|quicksupport|acesso remoto|remote access|acceso remoto|powershell|\.apk)\b/,
    /\b(?:conta|chave|dados bancarios|cuenta|iban|bank account|bank details|pix)\b[^.!?\n]{0,30}\b(?:mudou|mudaram|trocou|alterad[ao]s?|substituid[ao]|e outr[ao]|ha cambiado|cambio|has changed|have changed)\b[\s\S]{0,250}\b(?:pag\w+|pix|deposit\w+|transf\w+|receb\w+|boletos?|faturas?|payments?|invoices?|facturas?)\b|\b(?:pag\w+|deposit\w+|transf\w+|payments?)\b[^.!?\n]{0,60}\b(?:nov[ao]s?|nueva|new) (?:conta|chave|dados bancarios|cuenta|bank|account|iban)\b|\b(?:nov[ao]s?|nueva) (?:chave pix|conta para (?:pagamento|deposito|recebimento)|dados bancarios|cuenta para)\b/
  ];
  /* "Entre com CPF e senha", "Acesse com", "Log in with your password", "Inicia sesión con": é o normal no site da própria empresa e é entregar a
     senha em qualquer outro. Quem chama confere para onde o link vai. */
  const PEDE_LOGIN = /\b(?:entr(?:e|a|ar|ando)|acess(?:e|a|ar|ando)|loga(?:r)?|logue|logando|(?:faca|fazer|fazendo|realize|efetue) (?:o |um |seu )?log ?in|autentiqu?\w*|autentic\w+|identifi(?:que|car)\w*|conect(?:e|ar)(?:-se)?|us(?:e|ar|ando)|coloqu?(?:e|ar|ando)|insir[ao]|inserir|ponha|por|digit(?:e|ar|ando)|log(?:ging)? ?(?:in|on)|sign(?:ing)? (?:in|on)|use|using|enter|type|inici(?:e|a|ar|ando)(?: su| tu| la)? sesion|acced(?:a|e|er)|entra|ingres(?:e|a|ar)|introdu(?:zca|ce|cir)|usa(?:r|ndo)?)\b[^.!?\n]{0,70}\b(?:senhas?|cpf|passwords?|passcode|contrasenas?|clave|palavra-passe|palavra de (?:acesso|passe)|credenciais|credentials|credenciales|agencia(?:,| e) conta)\b/;
  const CRIA_SENHA = /\b(?:cri(?:e|ar|ando)|defin(?:a|ir)|troqu?(?:e|ar)|redefin(?:a|ir)|alter(?:e|ar)|cadastr(?:e|ar)|mud(?:e|ar)|esquec\w+|recuper(?:e|ar)|reset|change|create|set|forgot|cambi(?:e|a|ar)|restablec\w+|sem|nova|new|nueva)\b(?: \S+){0,3}? (?:senhas?|passwords?|contrasenas?|clave)\b/g;
  const pedeLogin = t => PEDE_LOGIN.test(t) && t.split(/[.!?\n]+/).some(x => x.length < 6000 && PEDE_LOGIN.test(x.replace(CRIA_SENHA, " ")) && !/\b(?:nunca|jamais|nao|never|not|don.?t)\b(?: [a-z]+){0,2} (?:entre|acesse|use|digite|coloque|insira|enter|type|introduzca|ingrese)\b/.test(x));
  // "Responda com os seis números", "toque em aprovar no aviso do celular": é o código ou a entrada na conta, dito de outro jeito
  const CODIGO_DE_OUTRO_JEITO = /\b(?:respond(?:a|e|er|endo)|reply|contest[ae])\b[^.!?\n]{0,30}\b(?:com|with|con|informando)\b[^.!?\n]{0,30}\b(?:numeros?|digitos?|algarismos?|numbers?|digits?)\b|\b(?:toque|clique|aperte|selecione|tap|press|toca|pulsa|pulse)\b[^.!?\n]{0,15}\b(?:em|no|on|en)\b[^.!?\n]{0,15}\b(?:aprovar|autorizar|permitir|sim|approve|allow|yes|aprobar|si)\b|\b(?:aprove|autorize|approve|apruebe|aprueba)\b[^.!?\n]{0,30}\b(?:notificac\w+|solicitac\w+|pedido de (?:acesso|login|entrada)|login|acesso|entrada|sign-?in|request|notification|notificacion|solicitud)\b/;
  // O pedido vem na frase seguinte: "Chegaram seis números. Responda este e-mail com eles"
  const NUMEROS_ANTES = /\b(?:numeros?|digitos?|algarismos?|codigo|numbers?|digits?|code)\b[^.!?\n]{0,90}[.!?\n]{1,3}\s{0,3}[^.!?\n]{0,40}\b(?:respond(?:a|e|er|endo)|reply|contest[ae])\b[^.!?\n]{0,40}\b(?:com|with|con|informando) (?:el[ea]s?|ess[ea]s?|isso|them|it|ellos?)\b/;
  /* Código que chega e alguém que vai pedir por ele: "um atendente vai ligar", "leia os números para ele", "read it out to him", "dictarle el número" */
  const PEDE_REPASSE = [
    /\b(?:atendentes?|entregador|motoboy|tecnico|consultora?|agentes?|funcionari[oa]|gerente|operadora?|especialista|agent|representative|courier|driver|advisor|technician|asesora?|repartidor)\b[^.!?\n]{0,50}\b(?:pedi(?:r|ra|u)|vai (?:pedir|solicitar)|solicitara|(?:will|is going to) ask|(?:va a|le) pedir\w*)\b[^.!?\n]{0,30}\b(?:numeros?|codigo|digitos?|el[ea]|token|code|numbers?|digits?|clave)\b/,
    /\b(?:passe|leia|ler|dite|ditar|diga|informe|repasse|fale|entregue)\b[^.!?\n]{0,40}\b(?:para|pra|a|ao) (?:el[ea]|o (?:atendente|entregador|motoboy|tecnico|consultor)|atendente|entregador|motoboy|tecnico|consultor)\b/,
    /\bdevolv(?:a|er|endo)\b[^.!?\n]{0,40}\b(?:mensagem|sms|e-?mail)\b[^.!?\n]{0,30}\b(?:numeros?|codigo|digitos?)\b|\bread (?:it|them|the (?:code|numbers?|digits))\b(?: \w+){0,2} (?:to|back)\b|\b(?:dict(?:ar|e|a)(?:le|selo|les)|digale|diga(?:selo)|leer?(?:le|selo))\b/
  ];
  const NEGA_REPASSE = /\b(?:nao|nunca|jamais|ninguem|nenhuma?|nem|never|not|no|don.?t|nobody|(?:se|caso) alguem|if (?:someone|anyone|a caller)|si alguien)\b/;
  function pedeRepasse(t) {
    // Código de cupom, pedido, rastreio ou protocolo pode ser dito a quem atende; o que abre a conta, não
    if (!/\b(?:codigo|code|clave|token)\b(?! (?:d[eo] |da |del? )?(?:cupom|desconto|pedido|produto|cliente|chamado|atendimento|port(?:ao|a|aria)|sala|turma|condominio|wi-?fi|rastreio|rastreamento|reserva|protocolo|barras|convite|postagem|order|tracking|booking|descuento|seguimiento|reserva))/.test(t)) return "";
    for (const re of PEDE_REPASSE) { const g = new RegExp(re.source, "g"); let m, n = 0; while ((m = g.exec(t)) && n++ < 40) if (!NEGA_REPASSE.test(t.slice(Math.max(0, m.index - 40), m.index).split(/[.!?\n]/).pop() + " " + m[0]) && !/\bnumeros? (?:d[eo]|da) (?:chamado|pedido|protocolo|atendimento|cliente|apartamento|casa|reserva|telefone|celular)\b/.test(m[0])) return m[0]; }
    return "";
  }
  const RESPONDA_NUMEROS = /\b(?:respond(?:a|e|er|endo)|reply|contest[ae])\b[^.!?\n]{0,25}\b(?:com|with|con)\b[^.!?\n]{0,10}\b(?:tres|quatro|cinco|seis|oito|three|four|six|eight|cuatro|ocho|\d) (?:numeros?|digitos?|algarismos?|numbers?|digits?)\b/;
  /* Nome de empresa conhecida no nome mostrado ou no endereço de quem não é ela ("Coursera <promo@coursera-ofertas.example>"). Não acusa sozinho
     (revenda e parceiro existem): só tira o benefício da dúvida. Nomes que são palavra comum ficam de fora. */
  const NOME_PALAVRA = new Set(["estrategia", "ajuda", "vagas", "light", "lever", "esfera", "vivo", "fleury", "lello", "greenhouse", "digesto", "vestibulares", "live", "natura", "porto", "globo", "claro", "centauro", "seguro", "banco", "correios", "caixa", "inter", "neon", "next", "original", "office", "live", "apple", "google", "meta", "uber", "steam", "discord", "ideal", "safra", "extra", "ponto", "smiles", "serasa", "receita", "detran", "enel", "amil", "ingresso", "eventim", "wyden", "adobe", "notion", "cisco", "supercell", "twitter", "accounts", "teams"]);
  const NOMES_OFICIAIS = new Set(K.BRANDS.flatMap(b => b.domains).concat([...CONFERIDOS.values()].flat(), [...PLATAFORMAS], (K.SERVICOS_BR || []).flatMap(x => x.dominios)).map(d => registeredDomain(d).split(".")[0]).concat((K.SERVICOS_BR || []).flatMap(x => x.nomes)).filter(n => /^[a-z]{4,}$/.test(n) && !NOME_PALAVRA.has(n)));
  const nomeAlheio = (display, dominio) => !isKnownOfficial(dominio) && !topRank(registeredDomain(dominio)) && fold(display || "").split(/[^a-z0-9]+/).concat(dominio.split(/[.-]/)).some(t => NOMES_OFICIAIS.has(t));
  const OFERTA_TXT = /\d ?%|\b(?:desconto|cupom|frete gratis|ofertas?|promoc\w+|off|gratis|lembrete|remarcar|reagendar|pedido (?:\w+ ){0,2}(?:enviado|entregue)|pagamento (?:\w+ ){0,4}aprovado)\b/;
  // Com o nome da marca no endereço, estes assuntos são os que o golpe usa: arquivo, assinatura, reunião, aplicativo, login
  const ISCA_NO_NOME = /\b(?:log ?in|instal\w+|validac\w+|qr ?code|contrato|assinar|assinatura|nota fiscal|nf-?e|arquivo|anexo|documento|download|baix(?:e|ar) o|transferencia|reuniao|mensagem de voz|voicemail|comprovante|fatura|cobranca|boleto|pix|premio|resgat\w+|estorno|reembolso)\b/;
  // "Pague no Pix e ganhe 5%", "10% de desconto no Pix", "pagamento por Pix aprovado": forma de pagamento, não cobrança
  const FORMA_PIX = /\b(?:pag(?:ue|ar|ando|amentos?)(?: (?:foi|via))?|desconto(?: (?:extra|especial|adicional))?|off|cashback|aceitamos|parcele|compr(?:e|as?|ando)|\d ?%)[^.!?\n]{0,25}\b(?:no|com|por|via|pelo|em|o|a vista no) pix\b(?:(?: e| voce|,)? ?(?:ganhe|tem|ganha|receba) (?:mais |ate |um )?\d{1,2} ?%)?|\bno pix\b(?=[^.!?\n]{0,30}\b(?:desconto|off|\d{1,2} ?%))/g;
  const PIX_COBRADO = /\b(?:(?:so|somente|apenas|exclusiv\w+)(?: (?:no|por|pelo|via|com|em))? pix|chave|comprovante|copia e cola|qr ?code|taxas?|multas?|liber\w+|regulariz\w+|evitar|debitos?|dividas?|pendenc\w+|vencid\w+|bloque\w+|imposto|sinal|adiantad\w+|antecipad\w+|whats\w*|beneficio|premio|vaga|emprestimo|nov[ao] conta)\b/;
  const semFormaPix = t => PIX_COBRADO.test(t) ? t : t.replace(FORMA_PIX, " ");
  const TEL_SOLTO = /\d{3,5}[-.\s]?\d{4}/;
  // A conta, o cartão, o nome ou a encomenda da pessoa em perigo
  const AMEACA_CONTA = /\b(?:contas?|acesso|cartao|cpf|cadastro|perfil|nome|cnh|beneficio|encomenda|pacote|objeto|saldo|dispositivo|account|access|card|cuenta|acceso|tarjeta|paquete)\b[^.!?\n]{0,60}\b(?:bloque\w+|suspen\w+|encerrad\w+|cancelad\w+|desativad\w+|restrit\w+|irregular\w*|negativad\w+|retid\w+|apreendid\w+|devolvid\w+|excluid\w+|expir\w+|limitad\w+|invadid\w+|locked|limited|suspended|closed|restricted)\b|\b(?:bloque\w+|suspens\w+|encerr\w+|cancelamento|desativ\w+|suspension|limitacao)\b[^.!?\n]{0,40}\b(?:contas?|acesso|cartao|cpf|cadastro|perfil|cnh|beneficio|account|cuenta)\b|\b(?:protesto|acao judicial|processo judicial|mandado|intimacao|debitos? em aberto|divida ativa|pontos na cnh)\b/;
  // Isca que loja, curso e serviço honestos não usam no texto principal
  const ISCA_FORTE_TXT = /\b(?:(?:so|somente|apenas|exclusiv\w+) (?:no|por|pelo|via|com|em) pix|(?:somente|so|apenas) pix|pagamento (?:somente|so|apenas|exclusiv\w+|por pix, sem|unico|antecipado|pendente|recusado|em aberto|nao)|chave pix|pendencias?|em atraso|vaga (?:garantida|aprovada|reservada)|renda (?:extra|de)|lucr\w+|invista|emprestimo|credito (?:pre|liberado|aprovado)|nome limpo|liberad[oa] (?:para|em) (?:voce|seu)|retid\w+|taxas?|tarifa|voce (?:foi|ganhou)|ganhador\w*|sorte(?:io|ad\w+)|contemplad\w*|leilao|apreendid\w*|receita federal|estoque da|sem (?:direito a )?(?:devoluc\w+|troca|receita)|nao (?:aceitamos|fazemos|ha|tem) (?:troca|devoluc\w+)|tarja preta|doe|doar|doac\w+|contribu\w+|vaquinha|abrigo|metade do|sinal de|(?:so|apenas) o frete|revend\w+|indi(?:ca|que) \w+ amig\w+|por r\$ ?1\b|indenizac\w+|reembolso|restituic\w+|valores a receber|heranca|bitcoin|cripto\w*|senhas?|palavra (?:de acesso|secreta|chave)|palavra-passe|password|cvv|deposit\w*|transf(?:ira|erencia(?! (?:externa|interna|escolar|academica|de (?:curso|matricula|faculdade|turma)))|erir)|apk|fontes desconhecidas|selfie|foto do documento|nome da mae|(?:no|pelo|chame no) (?:whats\w*|zap)\b[^.!?\n]{0,60}\b(?:pag\w+|pix|compr\w+|garant\w+|reserv\w+))\b|\b(?:9\d|100) ?% (?:de desconto|off)(?! n[ao] (?:primeir[ao]|1a) (?:parcela|mensalidade|mes))|\b(?:iphone|macbook|playstation|ps5|xbox|notebook|geladeira|lavadora|fogao|smart ?tv|galaxy s)\b[^.!?\n]{0,40}\br\$ ?\d{2,3}(?![.\d])|\bde r\$ ?\d{1,3}(?:\.\d{3})+(?:,\d\d)? por (?:apenas |so )?r\$ ?\d{2,3}(?![.\d])/;
  const FALE_POR_FORA = /\b(?:lig(?:ue|ar)|telefon(?:e|ar)|call|llam(?:e|ar|a)|cham(?:e|ar|a)|fale|contate|contact|whats\w*|zap|telegram|contacte)\b/;
  function entregaAlgo(t, temFone) {
    if (/\b(?:whats\w*|telegram|signal|zap)\b[^.!?\n]{0,30}(?:^|\s)@[a-z0-9_]{4,}/.test(t)) return true;
    if (ENTREGA[9].test(t) || ENTREGA[7].test(t)) return true;
    return t.split(/(?<=[a-z0-9)])[.!?](?=\s)|\n/).some(x => x.length < 6000 && (ENTREGA.some(re => { const m = re.exec(x); return !!m && !/\b(?:nao|nunca|jamais|nem|sem|never|not|no|don.?t|nunca te)\b(?: [a-z'-]+){0,5} ?$/.test(x.slice(Math.max(0, m.index - 60), m.index)); })
      || temFone && FALE_POR_FORA.test(x) && /\d{3,5}[-.\s]?\d{4}/.test(x) && !/\b(?:sac|ouvidoria|deficientes? auditiv\w+|central de (?:atendimento|relacionamento)|atendimento ao cliente|capitais|demais localidades)\b/.test(x)));
  }
  const pedeSegredo = t => PEDE_SEGREDO.test(t) && PEDE_SEGREDO.test(t.replace(LIGUE_VERSO, " "));
  // Os links do miolo são achados sem ler o texto. Ficam os 100 que mais merecem conferência
  function linksDoMiolo(b) {
    const re = new RegExp("(?<![\\w@./-])(?:https?:\\/\\/[^\\s<>\"'\x60{}|\\\\^]{4,400}|(?:[a-z0-9-]{1,63}\\.){1,5}(?:" + BARE_TLDS + ")(?:\\.[a-z]{2})?(?![\\w.@-])(?:\\/[^\\s<>\"'\x60{}|\\\\^]{0,400})?)", "gi"), t = b.slice(90000 - 500, b.length - 30000 + 500), s = new Set(); let m;
    while (s.size < 5000 && (m = re.exec(t))) { let u = m[0], k = u.length; while (k && ".,;:!?)]".includes(u[k - 1])) k--; s.add(u.slice(0, k)); }
    return [...s].map(u => [pesoLink(u), u]).sort((x, y) => x[0] - y[0]).slice(0, 100).map(x => x[1]);
  }
  function mioloSuspeito(b) {
    let out = "";
    for (let i = 90000; i < b.length - 30000 && i < 1500000 && out.length < 20000; i += 1800) {
      const t = b.slice(i, i + 2000); // os pedaços se sobrepõem: pedido na emenda não escapa
      if (!/senha|c[oó]digo|token|\bpix\b|cart[aã]o|\bconta\b|\btaxa\b|boleto|password/i.test(t)) continue;
      const ft = fold(t), q = pedidos(ft); if (q.includes("dinheiro") || q.includes("codigo") || /\bconta\b[^.!?\n]{0,30}\b(?:bloquead|suspens|encerrad|cancelad|invadid)/.test(ft)) out += t + "\n";
    }
    return out.slice(0, 20000);
  }
  // Pedaços de cerca de 60 palavras, sem partir frase. No máximo 400, espalhados pelo texto todo
  function janelasDe(t) {
    const out = []; let j = "", n = 0;
    const fecha = () => { if (n) out.push(j); j = ""; n = 0; };
    t.split(/(?<=[.!?\n])\s+/).forEach(fr => {
      const ps = fr.split(/\s+/).filter(Boolean);
      if (n && n + ps.length > 60) fecha();
      if (ps.length > 90) { for (let i = 0; i < ps.length; i += 45) out.push(ps.slice(i, i + 60).join(" ")); return; }
      j += fr + " "; n += ps.length;
    });
    fecha();
    // A frase que pede, só com a anterior: o texto comum ao lado dela não entra na conta
    const curtas = [];
    if (out.length > 1 && t.length < 30000) { const frs = t.split(/(?<=[.!?\n])\s+/); frs.forEach((fr, i) => { if (curtas.length < 90 && fr.length < 600 && /pix|r\$|c[oó]digo|senha|token|taxa|\bconta\b[^.]{0,30}(?:bloquead|suspens|encerrad)/i.test(fr)) { const a = i ? frs[i - 1].slice(-300) + " " : ""; curtas.push(a + fr); if (frs[i + 1]) curtas.push(a + fr + " " + frs[i + 1].slice(0, 300), fr + " " + frs[i + 1].slice(0, 300)); } }); }
    if (out.length <= 340) return out.concat(curtas);
    const passo = out.length / 400; return Array.from({ length: 400 }, (_, i) => out[Math.floor(i * passo)]);
  }
  /* A mensagem sem as frases de aviso: "nunca pedimos sua senha", "golpistas dizem: faça um Pix", "se alguém pedir, desligue".
     O que está nelas é o golpe descrito, não um pedido. Frase com virada ("mas", "só aqui", "desta vez") ou com ordem fora do "não" continua valendo. */
  const VIRADA_AVISO = /\b(?:mas|porem|exceto|so que|entretanto|contudo|todavia|a nao ser|apenas|somente|aqui|abaixo|a seguir|neste|nesta|desta vez|agora|so (?:vale|pelo|pela|no|na|por|para|em)|para (?:se proteger|sua protecao|sua seguranca|evitar|continuar|nao perder))\b/;
  const AVISO_TERCEIRO = /\b(?:golpistas?|criminosos?|fraudadores?|bandidos?|estelionatarios?|quadrilhas?)\b[^.]{0,60}\b(?:diz|dizem|dizendo|pede|pedem|pedindo|manda|mandam|fala|falam|escreve|escrevem|liga|ligam|finge|fingem|fingindo|se passa|se passam|promete|prometem|usa|usam|envia|enviam|enviando|cria|criam|oferece|oferecem|solicita|solicitam|inventa|inventam)\b/;
  const NEGA_ORDEM = /\b(?:nunca|jamais|(?<!\b(?:plano|convenio|seguro|sus) )nao|nem)\b(?: [a-z-]+){0,2}? (?:pede|pedimos|pedem|pedira|solicita\w*|liga|ligamos|entra|entramos|envia\w*|cobr(?:a|am|amos|ara|arao|e|em|ar)|faz|fazemos|compartilhe\w*|informe\w*|passe\w*|clique\w*|pague\w*|faca\w*|responda\w*|forneca\w*|digite\w*|transfira\w*|envie\w*|mande\w*|abra\w*|instale\w*|baixe\w*|aceite\w*|repasse\w*|revele\w*)\b[^.,;:]{0,120}/g;
  const SE_ALGUEM = /\bse (?:alguem|algum\w*|(?:voce )?receber|(?:te |lhe )?pedirem|(?:te |lhe )?ligarem)\b.{0,160}\b(?:desligue|desconfie|nao|denuncie|bloqueie|ignore|apague|e golpe|procure)\b/;
  const E_GOLPE = /^\s*(?:(?:isso|isto|esse|este|essa|esta)\b.{0,30} )?(?:e|sao|trata-se de) (?:um |uma )?(?:golpes?|fraudes?|tentativa de golpe)\s*$|^\s*(?:desconfie|fique atent[oa]s?|cuidado com)\b/;
  const SIGILO_ALGUEM = /\bnao (?:conte|fale|comente|avise|diga)\b/;
  function ehAviso(fr) {
    if (VIRADA_AVISO.test(fr) || /https?:|www\.|@/.test(fr)) return false;
    const resto = fr.replace(NEGA_ORDEM, " ");
    if (AVISO_TERCEIRO.test(fr) || SE_ALGUEM.test(fr) || E_GOLPE.test(fr)) return !ordemSobra(resto);
    return resto !== fr && !pedidos(resto).some(k => k !== "acesso") && !PEDIDO_DIRETO_RE.test(resto);
  }
  // As peças (PC) ficam junto da IA, lá em cima: ela também aprende com elas
  // [id, rótulo, pontos, tipos, quando acende, peça que vira o trecho mostrado]
  // Peças usadas só pelas histórias (a IA não aprende com elas: o treino continua do mesmo tamanho)
  const PC_SO_HISTORIA = {
    achouSeu: /\b(?:ach(?:ei|amos)|encontr(?:ei|amos)|resgat(?:ei|amos)|(?:estou|estamos) com|peguei)\b[^.!?\n]{0,15}\b(?:seu|sua|teu|tua) (?:cachorr|cadel|gat[oa]|caozinho|calopsita|papagaio|passarinho|pet\b|bichinho|carteira|documento|mochila|bolsa|chave|mala)|\b(?:seu|sua|teu|tua) (?:cachorr\w*|cadel\w*|gat[oa]\w*|caozinho|calopsita|papagaio|passarinho|pet|bichinho|carteira|mochila|bolsa|mala) (?:esta|ta) (?:comigo|aqui em casa)\b|\bcartaz d[oa] seu? (?:cachorr|cadel|gat)|\bcartaz da sua (?:cadel|gata)/,
    pagaPraDevolver: /\b(?:pag\w+|deposit\w+|transfer\w+|transfir\w+|(?:manda|mande|faz|faca|passa|passe)\b[^.!?\n]{0,25}\b(?:pix|valor|recompensa|gasolina|racao|passagem|\d{2,}))\b[^!?\n]{0,60}\b(?:primeiro|antes|que eu (?:levo|entrego|devolvo|mando|falo))\b|\b(?:antes de|so) (?:te |lhe )?(?:entreg|devolv|lev|falo o endereco)\w*[^!?\n]{0,60}\b(?:pag\w+|pix|deposit\w+|transfer\w+|valor|recompensa)\b|\bme (?:manda|mande|paga|pague|faz) (?:antes|primeiro)\b/,
    codigoVindo: /\b(?:vai|vao) (?:te |lhe )?(?:aparecer|chegar|cair|receber)\b[^.!?\n]{0,15}\b(?:codigo|numero|numeros|sms|digitos)\b(?! (?:d[oae]|nov[oa])\b)|\bchegou (?:um |uns )?(?:sms|codigo|numeros)\b|\b(?:codigo|numeros|digitos) que (?:acab\w+ de (?:enviar|mandar|chegar)|chegou|chegaram)\b/,
    codigoPraMim: /\b(?:me |so me |nos )(?:pass|repass|mand|envi|dig|dit|encaminh)(?:a|e|am|em|ue|uem)\b[^.!?\n]{0,45}|\b(?:manda|mande|passa|passe|copia e cola|cola|cole|repassa|repasse|encaminha|encaminhe) (?:ele |ela |isso |tudo )?(?:aqui|(?:pra|para) mim)\b/,
    presenteSurpresa: /\b(?:presente|brinde|buque|flores|cesta|floricultura|chocolates?|surpresa|sorteio|premio)\b/,
    dinheiroPreso: /\b(?:paguei|pago|pagamento|valor|saldo|dinheiro|deposito|transferencia)\b[^!?\n]{0,90}\b(?:(?:voce|vc|a senhora|o senhor) (?:precisa|precisar|tem que|deve|tera que) (?:pagar|completar|depositar|cobrir|inteirar|acertar)|(?:fica|ficou|esta) (?:retid[oa]|pres[oa]|bloquead[oa]|parad[oa]) ate (?:voce|vc|a senhora|o senhor)? ?(?:pag|complet|deposit|cobr|acert))\w*/,
    soltaDinheiro: /\b(?:(?:para|pra) (?:liberar|soltar|cair|receber|desbloquear) (?:o |a |seu |sua )?(?:saldo|valor|dinheiro|pagamento|deposito|transferencia)|(?:depois|ai|entao) (?:cai|libera|solta) (?:tudo|o saldo|o valor|o dinheiro|junto))\b/,
    vendeAlgo: /\b(?:vend(?:endo|e|o|eu|a|er)|anuncio|anunciou|interess\w+ (?:no|na)|comprar (?:o|a) (?:seu|sua))\b/,
    levaJoias: /\b(?:pegar|buscar|recolher|guardar|levar|entreg(?:ar|ue)|separ(?:ar|e))\b[^.!?\n]{0,30}\b(?:joias?|alianc\w+|ouro|relogios?|dinheiro (?:guardado|vivo|em especie|do cofre)|economias)\b/,
    mandadoPorOutro: /\b(?:seu|sua) (?:net[oa]|filh[oa]|sobrinh[oa]|marido|esposa|irma|irmao|genro|nora|banco|gerente)\b[^.!?\n]{0,30}\b(?:me |nos )?(?:pediu|mandou|autorizou|combinou|enviou)\b/,
    passaNaFrente: /\b(?:(?:na |pra |passar? |passo |para a )frente (?:da|na) fila|furar? (?:a )?fila|sem (?:entrar|passar) (?:na|pela) fila|(?:pular|pulo|adiantar|adianto) (?:a |na )?fila)\b/,
    agrado: /\b(?:agrado|cafezinho|por fora|gorjeta|ajudinha|(?:taxa|valor|sao|custa|cobr\w+|pag\w+|pix)\b[^.!?\n]{0,40}\b\d{2,})/,
    filaPublica: /\b(?:sus|consulta|exame|cirurgia|creche|cnh|detran|inss|pericia|casa popular|vaga)\b/,
    filmaRosto: /\b(?:foto|selfie|video|filmar|filmo|fotografar|fotografo|gravar|biometria)\b[^.!?\n]{0,40}\b(?:rosto|face|segurando (?:o )?documento)\b/
  };
  // Propaganda de curso só com desconto em % ("50% de desconto nos certificados, faltam poucas horas"): ninguém pediu pagamento adiantado.
  // Com valor em dinheiro, Pix, vaga, bolsa ou "você foi selecionado", a regra continua valendo
  const descontoDeCurso = f => /\b\d{1,2} ?% (?:de desconto|off|de descuento)\b/.test(f) && /\b(?:cursos?|matriculas?|inscric\w+|certificados?|treinamentos?)\b/.test(f)
    && !/(?:r\$|us\$|€|\$) ?\d|(?<![\d.,])\d[\d.,]{0,15} ?(?:reais|mil|euros?|dolares)\b|\b(?:pix|pague|pagar|pagamento|paga|deposit\w*|transf\w*|boleto|taxas?|caucao|bolsas?|vagas? (?:de|para|em)|emprego|estagio|salario|selecionad\w*|aprovad\w*|contemplad\w*|sorte\w*|premi(?:o|ad)\w*|ganhou|cpf|cartao|whats\w* \+?\d)\b/.test(f);
  const HISTORIAS = [
    ["venda_presa", "Diz que já pagou, mas você precisa mandar dinheiro para liberar: quem vende não paga para receber", 30, ["deceptive", "clone"],
      t => t("dinheiroPreso") && t("vendeAlgo") && (t("soltaDinheiro") || /\bfrete\b/.test(t.texto)) && !t("naoPrecisa") && !t("semCusto"), ["dinheiroPreso"]],
    ["leva_joias", "Diz que alguém da família ou do banco mandou buscar joias ou dinheiro: ligue para a pessoa antes de abrir a porta", 38, ["social_engineering", "vishing"],
      t => t("levaJoias") && t("mandadoPorOutro") && !t("naoPrecisa"), ["levaJoias"]],
    ["fura_fila", "Cobra para passar na frente de uma fila pública: a vaga não existe, e o serviço é de graça", 36, ["deceptive", "social_engineering"],
      t => t("passaNaFrente") && t("filaPublica") && t("agrado") && !t("naoPrecisa") && !t("semCusto"), ["passaNaFrente"]],
    ["achado_cobrado", "Diz que achou algo seu e só devolve se você pagar antes: combine a entrega em lugar movimentado e pague só depois", 30, ["social_engineering", "deceptive"],
      t => t("achouSeu") && t("pagaPraDevolver") && !t("naoPrecisa") && !t("semCusto") && !t("jaPago"), ["pagaPraDevolver"]],
    ["codigo_vindo", "Avisa que vai chegar um código no seu celular e pede para você passar: com ele, entram na sua conta", 32, ["mitm_mfa", "social_engineering"],
      t => t("codigoVindo") && t("codigoPraMim") && !t("codigoSemRisco") && !t("naoPrecisa") && !/\bnao (?:passei|passe|mandei|mande|repasse|informe|compartilhe)\b/.test(t.texto), ["codigoPraMim"]],
    ["presente_rosto", "Quer filmar ou fotografar seu rosto para entregar um presente: a imagem serve para fazer empréstimo no seu nome", 28, ["social_engineering", "vishing"],
      t => t("presenteSurpresa") && t("filmaRosto") && !t("naoPrecisa"), ["filmaRosto"]],
    ["pix_desviado", "O pagamento iria para uma pessoa ou empresa no meio do caminho, e não para quem está cobrando", 30, ["bec", "deceptive"],
      t => (t("terceiro") && (t("valor") || t("pagar")) && (t("desculpa") || t("pressa")) || t("paraMim") && t("coleta") && (t("desculpa") || t("pressa")) && t("nao_dado") || t("recebedorNovo") && t("pagar") && !/\bnao (?:mud|alter|troc)\w+|\bcadastrar\b|\bnenhuma acao\b|\bquando quiser\b/.test(t.texto)) && !t("calma") && !t("semCusto"), ["terceiro", "paraMim", "recebedorNovo"]],
    ["taxa_antes", "Promete algo bom, mas pede um pagamento antes de entregar", 30, ["deceptive", "social_engineering"],
      t => t("ganho") && t("taxa") && t("valor") && (t("antes") || t("volta") || t("pressa")) && !t("semCusto") && !t("calma") && !descontoDeCurso(t.texto) && (!/^inscricao$/.test((PC.taxa.exec(t.texto) || [])[0]) || PC.taxa.test(t.texto.replace(/\b(?:cancel\w+ (?:a |de |da )?(?:sua )?)inscricao\b/g, " ")))
        // Bolsa, nota e desconto em por cento, sem nenhuma palavra de pagar: não pediram dinheiro
        && /\b(?:pag(?!ina)\w*|quit\w+|pix|transf(?:ira|ere|erir)|transferencias? (?:de|via|no|por|banc\w+)|deposit\w+|recolh\w+|boleto|adiant\w+|cobr\w+|cust(?:a|o|as|os|ear)|valor|envi(?:e|ar)|mand(?:e|a|ar)|r\$|us\$|\d ?(?:reais|mil|euros?|dolares)|pay\w*|fee|send|dollars|deposite|abon\w+)(?![a-z])|[$€£]/.test(t.texto), ["volta", "taxa"]],
    ["aceita_estorno", "Diz que você vai receber, mas manda aceitar ou autorizar algo no banco: isso tira dinheiro da sua conta", 32, ["falsa_central", "deceptive"],
      t => t("aceita") && t("noBanco") && t("devolucao") && !(/\bconfirm\w+ (?:o )?recebimento (?:no app|do (?:pedido|produto|pacote))\b/.test(t.texto) && !/\b(?:estorn\w*|pix|banco|reembols\w*|cobranca)\b/.test(t.texto)), ["aceita"]],
    ["repete_codigo", "Quer que você leia ou confirme um código que chegou no seu celular", 32, ["mitm_mfa", "social_engineering"],
      t => t("dizCodigo") && t("codigoSeu") && !t("codigoSemRisco"), ["dizCodigo"]],
    ["parente_apuro", "Diz ser alguém da família em apuros e quer dinheiro: ligue para o número antigo dessa pessoa", 30, ["vishing", "social_engineering"],
      t => t("parente") && t("souEu") && t("apuro") && (t("valor") || t("contaPagar")) && (t("segredo") || t("pressa") || t("valor") || t("contaPagar")) && !t("naoPrecisa") && !t("jaPago"), ["apuro", "segredo"]],
    ["cobra_na_hora", "Manda transferir dinheiro com hora marcada: cobrança de verdade dá prazo em dias e aceita conferência", 26, ["deceptive", "social_engineering"],
      t => /\b(?:transfira|deposite|(?:faca|realize|efetue) (?:o |um |a |uma )?(?:pix|deposito|ted|transferencia))\b/.test(t.texto) && /\b(?:(?:em|dentro de|nas proximas) (?:ate )?\d+ ?(?:h|horas?|minutos?)|sob pena)\b/.test(t.texto) && pagaComPressa(t.texto) && !t("confere") && !t("semCusto"), []],
    ["investidor_estranho", "Um desconhecido diz ter investidor, cliente ou herança e procura um parceiro: é a isca do golpe do adiantamento", 26, ["social_engineering", "deceptive"],
      t => /\b(?:cliente|investidor\w*|empresario|fundo|consorcio|diretor)\b[^.!?\n]{0,60}\b(?:quer|deseja|pretende|busca|procura|interessad\w+|precisa)\b[^.!?\n]{0,40}\b(?:investir|aplicar|investimento)\b/.test(t.texto) && /\b(?:parceir\w+|socio|representante|intermediari\w+)\b/.test(t.texto) && /\b(?:respond\w+|retorn\w+|envi\w+|mand\w+|inform\w+|me passe)\b[^.!?\n]{0,50}\b(?:telefone|whats\w*|dados|detalhes|e-?mail|proposta)\b/.test(t.texto) && !/\b(?:reuniao marcada|como combinamos|cnpj|contrato social)\b/.test(t.texto), []],
    ["ganho_facil", "Promete lucro fácil e chama você para entrar", 32, ["social_engineering", "deceptive"],
      t => (t("investe") && (t("lucro") && t("valor") && t("convite") || t("dobra") || t("ensina") && t("convite")) || t("dobra") && (t("convite") || t("pressa"))) && !/\bpode ter perdas\b/.test(t.texto), ["dobra", "ensina", "lucro"]],
    ["conta_laranja", "Quer usar uma conta no seu nome: quem responde pelo dinheiro que passar nela é você", 32, ["social_engineering"],
      t => t("laranja") && t("laranjaUso") && t("laranjaPaga"), ["laranja"]],
    ["paga_ou_perde", "Segura algo seu e só libera se você pagar agora", 28, ["deceptive", "social_engineering"],
      t => t("refem") && t("valor") && t("pagar") && !t("calma"), ["refem"]],
    ["taxa_entrega", "Cobra uma taxa pequena para entregar algo: o que ele quer é o seu cartão", 26, ["smishing", "deceptive"],
      t => t("entrega") && t("taxaEntrega") && t("pagaEntrega") && !t("semCusto") && !t("calma") && !(/\b(?:escolha a entrega|(?:esta|ficou) pront[ao]|carrinho|finaliz\w+)\b/.test(t.texto) && !t("pressa") && !t("ameaca") && !/\b(?:retid|parad|devolv|liber|pendent|barrad|taxa)/.test(t.texto)), ["taxaEntrega", "pagaEntrega"]],
    ["cartao_premio", "Pede os dados do cartão para dar um prêmio, desconto ou reembolso", 30, ["credential_harvest", "deceptive"],
      t => t("poeCartao") && t("motivoCartao"), ["poeCartao"]],
    ["quita_barato", "Desconto grande para quitar, pago a outra empresa", 28, ["deceptive"],
      t => t("desconto") && t("cobrador") && !t("calma"), ["cobrador"]],
    ["paga_volta", "Pede para você pagar agora e promete devolver depois", 26, ["deceptive", "social_engineering"],
      t => t("volta") && (t("valor") || t("taxa") || /\b(?:voce|vc) compra\b/.test(t.texto)) && (t("taxa") || t("pagar") || t("manda")) && !t("calma") && !t("semCusto") && !t("noApp"), ["volta"]],
    ["ajuda_longe", "Alguém que está longe precisa de dinheiro para liberar viagem, mala ou documento", 28, ["social_engineering", "deceptive"],
      t => t("longe") && t("pedeAjuda") && t("pagar") && !t("calma") || t("longe") && t("valor") && t("pedeAjuda"), ["longe"]],
    ["chantagem", "Diz ter vídeo, foto ou conversa sua e quer dinheiro para ficar quieto", 38, ["social_engineering"],
      t => t("tenhoVideo") && t("calado") && (t("valor") || /\bcombinar o (?:valor|preco)\b/.test(t.texto) || t("pagar") || /\b\d{3,5}\b/.test(t.texto)), ["tenhoVideo"]],
    ["vale_codigo", "Pede vales-presente e a foto do código: quem tem o código gasta o dinheiro", 32, ["bec", "social_engineering"],
      t => t("vales") && t("raspa") && (t("pagar") || t("manda") || /\bpega\b/.test(t.texto)), ["vales"]],
    ["tela_dividida", "Quer ver a tela do seu celular ou computador com o banco aberto", 32, ["falsa_central", "vishing"],
      t => t("telaDividida") && t("banco"), ["telaDividida"]],
    ["conta_segura", "Manda passar seu dinheiro para uma “conta segura”: banco nunca faz isso", 32, ["falsa_central", "vishing"],
      t => t("contaSegura") && t("move"), ["contaSegura"]],
    ["heranca_sobrenome", "Herança de um desconhecido com o seu sobrenome", 36, ["social_engineering", "deceptive"],
      t => t("sobrenome") && t("partilha"), ["sobrenome"]],
    ["aparelho_achado", "Diz que achou seu aparelho, mas quer a sua conta ou a sua senha", 32, ["credential_harvest", "social_engineering"],
      t => t("achado") && t("soltaConta"), ["soltaConta"]],
    ["pedido_no_ar", "Ocupado demais para falar, tem pressa e não diz o que quer: é como começa o golpe do falso chefe", 14, ["bec", "whaling"],
      t => t("naoAtende") && t("pressa") && /\b(?:preciso que (?:voce|vc)|me respond\w+|(?:resolv\w+|cuid\w+ de|faca) (?:algo|uma coisa|isso)|voce esta (?:ai|disponivel))\b/.test(t.texto) && /\b(?:preciso|resolv\w+|favor|tarefa)\b/.test(t.texto), ["naoAtende"]],
    ["senha_vence", "Diz que a senha vence hoje para você correr", 14, ["credential_harvest"],
      t => /\bsenha\b[^.!?\n]{0,50}\b(?:vence|expira|perde a validade|acaba)\b[^.!?\n]{0,20}\b(?:hoje|agora|em \d+ ?h)/.test(t.texto), ["segredoConta"]],
    ["senha_so_aqui", "Diz que a sua senha “só vale” num site que não é oficial", 14, ["credential_harvest"],
      t => /\bsenha\b[^.!?\n]{0,30}\b(?:so|somente|apenas)\b[^.!?\n]{0,40}\b(?:n[oa]|em|pel[oa])\b[^!?\n]{0,60}\.[a-z]{2,}/.test(t.texto), ["segredoConta"]],
    ["conta_ameaca", "Ameaça a sua conta e pede dados num link", 14, ["credential_harvest", "deceptive"],
      t => t("poeDados") && t("ameaca") && t("link") && !t("naoPrecisa"), ["poeDados"]],
    ["devolve_outro", "Pede para devolver dinheiro em outra chave ou conta: a devolução certa é pelo botão do próprio Pix", 30, ["social_engineering", "deceptive"],
      t => /\bdevolv\w*\b[^!?\n]{0,80}\b(?:nest[ea]|ness[ea]|outr[oa]|est[ea]|ess[ea]) (?:outr[oa] )?(?:numero|chave|conta|pix)\b/.test(t.texto) && t("devolucao") && !t("naoPrecisa"), ["devolucao"]],
    ["numero_novo_pede", "Número novo e, logo em seguida, um pedido de dinheiro", 28, ["social_engineering", "vishing"],
      t => /\b(?:troquei|mudei) (?:de|o) (?:numero|aparelho|celular)|\bnumero novo\b/.test(t.texto) && (t("pedeAjuda") || /\bme empresta\b/.test(t.texto)) && (t("valor") || t("chavePix") || t("contaPagar")), ["pedeAjuda"]],
    ["qr_banco", "Manda ler um QR Code com o aplicativo do banco dizendo que não é pagamento", 32, ["quishing", "falsa_central"],
      t => /\bqr\b/.test(t.texto) && /\b(?:app|aplicativo) do (?:seu )?banco\b/.test(t.texto) && /\b(?:valid\w+|confirm\w+|cadastro|nao (?:e|eh) cobranca|nao sai dinheiro|nao (?:sera|vai ser) cobrad\w+)\b/.test(t.texto), ["chavePix"]],
    ["saude_paga", "Cobra na hora por exame ou remédio de alguém internado: hospital não cobra por mensagem", 30, ["medico_uti", "vishing"],
      t => t("saude") && t("planoNega") && (t("valor") || t("pagar")), ["planoNega"]],
    ["troca_salario", "Pede para trocar a conta onde alguém recebe: confirme pessoalmente", 30, ["bec"],
      t => t("trocaConta") && t("segueNovo") && !t("calma") && !/\bnao (?:mud|alter|troc)\w+|\brecebemos\b|\brecebi\b/.test(t.texto), ["trocaConta"]],
    ["pede_segredo", "Pede, com outras palavras, a senha ou os números do cartão", 30, ["credential_harvest", "vishing"],
      t => pedeSegredo(t.texto) && (t("manda") || /\b(?:diga\w*|conte|remeta|dite|revele|leia|passe)\b/.test(t.texto)), ["cartao"]],
    ["conta_de_outro", "Diz que alguém da família deixou um pagamento para você: confirme com a pessoa antes", 30, ["social_engineering", "vishing"],
      t => /\b(?:seu|sua) (?:marido|esposa|mulher|filh[oa]|irma|irmao|mae|pai|sogr[oa]|cunhad[oa]|prim[oa]|ti[oa]|net[oa]|av[oô]|noiv[oa]|namorad[oa]|genro|nora|chefe|soci[oa]|patrao|patroa)\b[^!?\n]{0,120}\b(?:(?:ele|ela|e) (?:pediu|disse|falou|mandou|combinou)|que (?:voce|vc|a senhora|o senhor) (?:acert\w+|pag\w+|adiant\w+|resolv\w+|quit\w+))\b/.test(t.texto) && (t("valor") || t("pagar")) && !t("jaPago") && !t("naoPrecisa") && !/\bja (?:acertou|pagou|deixou pago|esta pago)\b/.test(t.texto), ["valor"]],
    ["entrada_longe", "Pede uma parte adiantada por algo que você ainda não viu", 28, ["deceptive"],
      t => /\b(?:reserv\w+|sinal|entrada) (?:e |de |com |so com )?(?:de )?(?:\d{2} ?%|metade)|\b(?:resto|restante) (?:quando|so quando|depois que|na chegada|ao chegar)\b/.test(t.texto) && /\b(?:envio|entrego em|qualquer estado|outra cidade|todo o brasil|embarc\w+|carreto|transporte|frete)\b/.test(t.texto) && !t("calma") && !/\bcontrato\b/.test(t.texto), ["volta"]],
    ["paga_sem_ver", "Quer receber antes de você ver o produto ou o lugar", 26, ["deceptive"],
      t => t("primeiroPaga") && t("pagar") && (t("valor") || t("reserva")) && !t("calma") && !t("semCusto"), ["primeiroPaga"]]
  ];
  const HIST_IDS = new Set(HISTORIAS.map(h => h[0]));
  // Texto longo é lido em partes: peças longe uma da outra não formam história
  function partesDe(t) {
    if (t.length <= 900) return [[0, t]];
    const out = []; let ini = 0;
    while (ini < t.length && out.length < 260) {
      let fim = Math.min(t.length, ini + 700);
      if (fim < t.length) { const p = Math.max(t.lastIndexOf(".", fim), t.lastIndexOf("\n", fim), t.lastIndexOf("?", fim), t.lastIndexOf("!", fim)); if (p > ini + 250) fim = p + 1; }
      out.push([ini, t.slice(ini, fim)]); if (fim >= t.length) break; ini = Math.max(ini + 200, fim - 200);
    }
    return out;
  }
  function lerPecas(texto) {
    const visto = Object.create(null);
    const t = k => k in visto ? visto[k] : (visto[k] = k === "nao_dado" ? !/\b(?:roupas|alimentos)\b/.test(texto) : (PC[k] || PC_SO_HISTORIA[k]).test(texto));
    t.texto = texto; return t;
  }
  function historiasDe(texto) {
    const out = [];
    partesDe(texto).forEach(([ini, tx]) => {
      const t = lerPecas(tx);
      HISTORIAS.forEach(([id, label, pts, types, quando, mostra]) => {
        if (out.some(o => o.id === id) || !quando(t)) return;
        let m = null; mostra.some(k => (m = (PC[k] || PC_SO_HISTORIA[k]).exec(tx)));
        out.push({ id, label, pts, types, ini: m ? ini + m.index : 0, fim: m ? ini + m.index + m[0].length : 0 });
      });
    });
    return out;
  }

  /* "Golpistas usam contas paradas, por isso responda com a senha": o aviso é só a capa, a ordem é para você.
     O que o golpista diz (depois de "dizem:", "pedem que") e o que vem antes da primeira vírgula é a história; ordem depois disso conta. */
  const FALA_DELE = /\b(?:diz|dizem|dizendo|pede|pedem|pedindo|manda|mandam|fala|falam|escreve|escrevem|envia|enviam|solicita|solicitam|prometem?|inventam?)\b[^,.:]{0,40}(?::|["“']|\b(?:que|para|pra)\b)/;
  const EMENDA = /\b(?:por isso|portanto|entao|assim sendo|sendo assim|nesse caso|neste caso|logo|por seguranca|para (?:evitar|cancelar|bloquear|proteger|impedir|resolver))\b/;
  function ordemSobra(fr) {
    const d = FALA_DELE.exec(fr), e = EMENDA.exec(d ? fr.slice(d.index) : fr);
    const depois = d ? (e ? fr.slice(d.index + e.index) : "") : e ? fr.slice(e.index) : fr.indexOf(",") < 0 ? "" : fr.slice(fr.indexOf(",") + 1);
    return PEDIDO_DIRETO_RE.test(depois) || pedeSegredo(depois);
  }
  // Relato em primeira pessoa de quem recebeu a mensagem
  const PREMIO_MEU = /\b(?:(?:eu )?(?:(?:ganhei|ganhamos)(?: \S+){0,4} (?:premio|sorteio|brinde)|(?:ganhei|recebi)(?: \S+){0,3} (?:premio|vale[ -]?(?:compras?|presente)))|(?:fui|fomos) (?:sortead|contemplad|premiad)\w+|(?:falaram|disseram|dizendo|diz|dizem|avisaram|falando)(?: \S+){0,3} (?:que )?(?:eu )?(?:ganhei|fui sortead[oa]))\b/;
  // Prêmio que a pessoa sabe de onde veio
  const PREMIO_COMUM = /\b(?:funcionari\w+|escola\w*|colegio|feira|ciencias|concurso|trabalho|empresa|firma|chefe|campeonato|torneio|olimpiadas?|rifa|bingo|bolao|livro|literari\w+|faculdade|universidade|igreja|melhor|competicao|corrida|futebol|jogo|gincana|festa|amigo secreto|redacao|poesia|danca|desenho|merito|carreira|equipe|consorci\w+|administradora|vendedor\w*)\b/;
  const ELES = "\\b(?:pediram|pedem|pediu|pedindo|exigiram|exigem|mandaram|cobraram|cobrando|querem|quer que eu|(?:falaram|disseram|dizem|fala|diz) (?:pra|para|que) (?:eu )?|tenho (?:que|de)|preciso|so (?:falta|libera\\w*|entregam?))\\b[^.!?\\n]{0,50}";
  const PEDIRAM_ALGO = new RegExp(ELES + "\\b(?:taxa|frete|imposto|valor|pagar|pague|pagamento|deposit\\w+|transfer\\w+|pix|codigo|senha|cpf|dados|cartao|documentos?|selfie|adiantad\\w+)\\b");
  const PEDIRAM_SEGREDO = /\b(?:pediram|pedem|pediu|pedindo|exigiram|querem|mandaram|quer que eu)\b[^.!?\n]{0,40}\b(?:codigo\b[^.!?\n]{0,30}\b(?:sms|chegou|whats\w*|zap|celular|recebi|seis digitos|6 digitos)|(?<!\b(?:trocar|mudar|redefinir|criar|recuperar|lembrar) )(?:minha|a) senha(?: do (?:banco|cartao|aplicativo|app|email|e-mail|whats\w*))?(?=\s*(?:$|,|e\b|para|pra|do\b))|(?:numero|dados|foto|codigo) (?:do|de tras do) (?:meu )?cartao)\b/;
  const PARA_LIBERAR = /\b(?:liberar|desbloquear|receber|retirar|garantir|soltar)\b[^.!?\n]{0,30}\b(?:encomenda|pacote|entrega|objeto|emprestimo|dinheiro|saque|beneficio|vaga|carga|processo|indenizacao|premio|valor)\b|\b(?:encomenda|pacote|emprestimo|beneficio|indenizacao)\b[^.!?\n]{0,60}\b(?:preso|presa|parad[oa]|retid[oa]|liberar|aprovado)\b/;
  const PEDIDO_DIRETO_RE = /\b(?:envie|informe|clique|acesse|pague|transfira|deposite|responda|confirme|atualize|digite|preencha|baixe|instale|ligue|mande|forneca|valide|regularize|escaneie|remeta|repasse|passe|diga|diga-nos|encaminhe)\b/;
  /* Frase que só tranquiliza ("pelo aplicativo do banco", "já paguei metade", "desconfie de golpe") vale para ela mesma: não apaga o pedido
     feito em outra frase. A mensagem é lida também sem essas frases, e vale a leitura pior. */
  const CONSOLO = ["calma", "semCusto", "jaPago", "naoPrecisa", "noApp", "racha", "pessoalmente", "confere"];
  const soConsola = fr => {
    if (!/[a-z]/.test(fr) || /https?:|www\.|@/.test(fr) || /\b(?:porem|mas|contudo|entretanto|so que)\b[^.!?\n]{0,40}\b(?:precis\w+|necessit\w+|solicit\w+|pedimos|queremos)\b/.test(fr)) return false; // "não pedimos, porém hoje precisamos…" pede
    const s = fr.replace(OFERECE_PAGAR, " "); if (s === fr && !CONSOLO.some(k => PC[k].test(fr)) && ![AVISO_GOLPE, CANAL_OFICIAL, NUNCA_PEDE, SE_RECEBER, CONSELHO_PAGAR].some(re => re.test(fr)) && fr.replace(LIGUE_VERSO, "") === fr && !ehAviso(fr)) return false;
    return !pedidos(s.replace(NEGA_ORDEM, " ")).some(k => k !== "acesso") && !pedeSegredo(s) && !/\b(?:instal\w+|baix(?:e|ar|a)|execut\w+|rode|cole|escane\w+|autoriz\w+|aceit(?:e|ar))\b/.test(s);
  };
  function semConsolo(t) {
    const f = fold(t); if (f.length !== t.length || f.length > 20000) return t;
    let out = "", k = 0, m; const re = /[^.!?\n]+/g;
    while ((m = re.exec(f))) if (soConsola(m[0])) { out += t.slice(k, m.index) + " ".repeat(m[0].length); k = m.index + m[0].length; }
    return k ? out + t.slice(k) : t;
  }
  /* Golpe curto no meio de texto comum: a conta da mensagem inteira se dilui. Aqui os trechos que pedem algo e que a IA estranha são analisados
     sozinhos, como se a mensagem fosse só aquilo. Se um deles é golpe, a mensagem é. Não vale para quem já tem prova a favor (site oficial,
     boletim, texto de alerta), onde uma frase fora do lugar engana. */
  const MEXE = /\bpix\b|r\$|\$ ?\d|\d ?(?:reais|d[oó]lares|dollars)|c[oó]digo|\bcode\b|senha|password|contrase|token|taxa|\bconta\b|account|cuenta|boleto|https?:|www\.|\.(?:com|net|top|site|online|xyz|example)\b|\d{4}[-\s]?\d{4}|whats|telegram|urgente|bloquead|suspens|pr[eê]mio|gift ?card/i;
  function trechoGolpista(input, r) {
    const F = r.feat, t = r.body;
    if (!F.useML || r.percent >= 50 || t.length < 200 || F.trustKind || F.verificado || F.perfilOk || F.boletim || F.loja || F.conscientizacao || F.conselho || F.relato || F.respostaHonesta) return null;
    const IA = input._ai || AI; if (!IA.nota) return null;
    const frs = t.split(/(?<=[.!?])\s+|\n+/).map(x => x.trim()).filter(x => x.length < 900 && /\s/.test(x) && /[a-zà-ÿ]/i.test(x));
    if (frs.length < 3) return null;
    const notas = new Map(), nota = (i, j) => { const k = i * 1e5 + j; let v = notas.get(k); if (v === undefined) { v = IA.nota(frs.slice(i, j + 1).join(" ")); notas.set(k, v); } return v; };
    const palavras = (i, j) => { let n = 0; for (; i <= j; i++) n += frs[i].split(/\s+/).length; return n; };
    // Começa nas frases mais estranhas e cresce para os lados enquanto a IA estranha mais (até 70 palavras)
    // Texto enorme: só olha as frases que falam de dinheiro, segredo, prazo ou endereço (até 300)
    let olhar = frs.map((_, i) => i); if (olhar.length > 300) { olhar = olhar.filter(i => MEXE.test(frs[i])); if (olhar.length > 300) olhar = olhar.slice(0, 150).concat(olhar.slice(-150)); }
    const semente = olhar.map(i => [nota(i, i), i]).filter(x => x[0] >= 0.5).sort((x, y) => y[0] - x[0]).slice(0, 8), vistos = new Set(), cand = [];
    for (const [, i0] of semente) {
      let i = i0, j = i0, n = nota(i, j);
      for (let passo = 0; passo < 8; passo++) {
        const curto = palavras(i, j) < 14, a = i > 0 && palavras(i - 1, j) <= 70 ? nota(i - 1, j) : -1, b = j < frs.length - 1 && palavras(i, j + 1) <= 70 ? nota(i, j + 1) : -1, m = Math.max(a, b);
        if (m < 0 || !curto && m < n - 0.01) break;
        if (a >= b) i--; else j++; n = m;
      }
      const k = i + ":" + j; if (vistos.has(k) || n < 0.8 || palavras(i, j) < 12) continue; vistos.add(k); cand.push([n, frs.slice(i, j + 1).join("\n"), i, j]);
    }
    let pior = null;
    cand.sort((x, y) => y[0] - x[0]).slice(0, 3).forEach(([, w, i, j]) => {
      if (pior || w.length > t.length * 0.7) return;
      const so = body => analisar(Object.assign({}, input, { body, anchors: [], _trecho: 0 })), p = so(w); if (p.percent < 50) return;
      // Com a frase de antes e a de depois precisa continuar suspeito: recibo e recado de hospital viram "golpe" se cortados da frase que explica
      const vizinho = so(frs.slice(Math.max(0, i - 1), j + 2).join("\n")).percent, outraProva = p.signals.some(s => s.id !== "roteiro_golpe" && (s.sev === "high" || s.sev === "critical"));
      if (vizinho >= (outraProva ? 30 : 35)) pior = { percent: p.percent, texto: w };
    });
    return pior;
  }
  function analyze(input) {
    const r = analisarCom(input), tr = trechoGolpista(input, r);
    if (!tr) return r;
    const n = analisar(Object.assign({}, input, { _trecho: tr })); delete n.temConsolo;
    return n.percent > r.percent ? n : r;
  }
  function analisarCom(input) {
    let r = analisar(input);
    if (!r.temConsolo) { delete r.temConsolo; return r; }
    const p = analisar(Object.assign({}, input, { _semConsolo: true }));
    // "É só um aviso comum" precisa valer também sem as frases que acalmam: quem escreve o golpe pode colar "Consulte no app oficial." no fim
    if (r.feat.avisoComum && !p.feat.avisoComum) r = analisar(Object.assign({}, input, { _avisoComum: false }));
    delete r.temConsolo; delete p.temConsolo;
    if (r.percent >= 50) return p.percent - r.percent > 15 ? p : r; // já é Alto: só troca se a frase tirou muito
    return p.percent >= 50 && (p.feat.roteiro && p.feat.ml >= 0.87 || p.signals.some(s => s.id === "thread_hijack" || s.id === "reply_to") || p.feat.temDestino && (!p.feat.semPedido || p.feat.ml >= 0.7 || p.signals.some(s => HIST_IDS.has(s.id)))) ? p : r;
  }
  function analisar(input) {
    limparMemo();
    // HTML colado no corpo: vale o texto que a pessoa veria e o endereço real dos links
    const colado = lerHtml(String(input.body || "").slice(0, 2000000)), anchors = (input.anchors || []).concat(colado.anchors);
    // O que ficou sem ler. Não sobe a nota (propaganda feita só de imagem é comum), mas tira os selos e muda a frase principal
    const faltou = new Set([].concat(input.incompleto || []).filter(x => INCOMPLETO[x]));
    if (String(input.body || "").length > 2000000 || colado.cortou) faltou.add("corpo");
    if (String(input.sender || "").length > 2000 || String(input.subject || "").length > 4000) faltou.add("cabecalho");
    const lim = [String(input.sender || "").slice(0, 2000), lerEntidades(String(input.subject || "").slice(0, 4000), true), colado.texto].map(limparTexto);
    const sender = lim[0].texto.trim(), subject = lim[1].texto.trim().slice(0, 2000);
    // Texto gigante: começo e fim (é onde fica o pedido), para nunca travar o navegador
    let body = lim[2].texto.trim(); const cortado = body.length > 120000;
    if (cortado) faltou.add("corpo");
    const linksMiolo = cortado ? linksDoMiolo(body) : [], miolo = cortado ? mioloSuspeito(body) : "";
    if (cortado) body = body.slice(0, 90000) + "\n" + miolo + body.slice(-30000);
    const disfarce = lim.reduce((a, x) => ({ invisiveis: a.invisiveis + x.info.invisiveis, misturadas: a.misturadas + x.info.misturadas, etiquetas: a.etiquetas + x.info.etiquetas, rtl: a.rtl || x.info.rtl }), { invisiveis: 0, misturadas: 0, etiquetas: 0, rtl: false });
    // Só o bloco do cabeçalho: tudo depois da primeira linha em branco é corpo
    const headersRaw = blocoCabecalho(input.headers || "");
    if (String(input.headers || "").length > MAX_CAB && headersRaw.length > MAX_CAB - 10 || headersRaw.length > MAX_LINHA && headersRaw.replace(/\n[ \t]+/g, " ").split("\n").some(l => l.length > MAX_LINHA)) faltou.add("cabecalho");
    const useML = input.useML !== false;

    const content = (subject ? subject + "\n" : "") + body;
    // O código do Pix é número de conferência, não texto nem link: as regras olham a mensagem sem ele (mesmo comprimento)
    const pix = acharPix(content);
    let semPix = content; pix.forEach(x => { semPix = semPix.slice(0, x.ini) + " ".repeat(x.fim - x.ini) + semPix.slice(x.fim); });
    (input.qrUrls || []).filter(u => /^000201/.test(u)).forEach(u => acharPix(u).forEach(x => { if (!pix.some(y => y.codigo === x.codigo)) pix.push(x); }));
    const calmaria = semConsolo(semPix), temConsolo = calmaria !== semPix; if (input._semConsolo) semPix = calmaria;
    const f = fold(semPix);
    const signals = [];
    const ranges = [];
    const addSignal = (s) => {
      const existing = signals.find(x => x.id === s.id);
      if (existing) { existing.matches = [...new Set(existing.matches.concat(s.matches || []))]; return; }
      signals.push(Object.assign({ matches: [], types: [], ms: null }, s));
    };

    // Contas que releem a mensagem inteira são feitas uma vez só, e a frase de cada achado vem de um índice: antes, um texto
    // com a mesma palavra repetida milhares de vezes relia tudo a cada achado e travava a página
    const contas = Object.create(null), umaVez = (k, fn) => k in contas ? contas[k] : (contas[k] = fn());
    // Frases com o fim: as de aviso saem da conta do que a mensagem PEDE (só do que ela pede; os links e o remetente continuam valendo)
    const avisos = []; let foraDoAviso = f;
    if (f.length < 20000 && /\b(?:nunca|jamais|nao|golpistas?|criminosos?|fraudadores?|bandidos?|golpes?|fraudes?|se alguem|desconfie)\b/.test(f)) {
      const re = /[^.!?\n]+/g; let m, partes = "", k = 0;
      while ((m = re.exec(f))) if (ehAviso(m[0])) { avisos.push([m.index, m.index + m[0].length]); partes += f.slice(k, m.index) + " ".repeat(m[0].length); k = m.index + m[0].length; }
      if (avisos.length) foraDoAviso = partes + f.slice(k);
    }
    // "Me passa a chave que eu te mando": quem escreve está oferecendo o dinheiro, não pedindo
    const semOferta = foraDoAviso.replace(OFERECE_PAGAR, m => " ".repeat(m.length)), oferece = semOferta !== foraDoAviso && !/https?:|www\./.test(f);
    if (oferece) foraDoAviso = semOferta;
    const pedeFora = pedidos(foraDoAviso), pedeForte = pedeFora.includes("dinheiro") || pedeFora.includes("codigo") || pedeSegredo(foraDoAviso);
    // O que um golpista ganharia com este texto, mesmo sem link (sem os endereços e sem as frases de aviso)
    const pedeAlgoDeVerdade = () => umaVez("pedeAlgoDeVerdade", () => { const x = foraDoAviso.replace(/https?:\/\/\S+|\bwww\.\S+/g, " "); return pix.length > 0 || pedeSegredo(foraDoAviso) || pedeLogin(x) || entregaAlgo(x, TEL_SOLTO.test(x)); });
    const fins = []; { const re = /[.!?\n]/g; let m; while ((m = re.exec(f))) fins.push(m.index); }
    const ateFim = p => { let a = 0, b = fins.length; while (a < b) { const k = (a + b) >> 1; if (fins[k] < p) a = k + 1; else b = k; } return a; }; // 1º fim de frase em p ou depois
    const frases = new Map();
    function fraseDe(start, end) {
      const i = ateFim(start), j = ateFim(end), ini = i ? fins[i - 1] + 1 : 0, fim = j < fins.length ? fins[j] : f.length, k = ini + ":" + fim;
      let x = frases.get(k);
      if (!x) { const t = f.slice(ini, fim), visto = new Map(); x = { t, ini, tem: re => { let v = visto.get(re); if (v === undefined) { v = re.test(t); visto.set(re, v); } return v; } }; frases.set(k, x); }
      return x;
    }

    const deImagem = DE_IMAGEM.test(String(input.source || ""));
    // 1) Regras de conteúdo
    let cameraPede = null, premioDeVerdade = false; // calculado uma vez só
    RULES.forEach(rule => {
      rule.re.lastIndex = 0;
      let m; const matches = [];
      while ((m = rule.re.exec(f))) {
        const start = m.index + (m[0].length - m[0].trimStart().length);
        const end = m.index + m[0].length;
        if (end <= start) { rule.re.lastIndex++; continue; }
        // Palavra dentro de um link (ex.: ?token= no link de descadastro) não é pedido de senha; o link já é avaliado à parte
        // "limited" só ameaça quando fala de conta, acesso ou serviço: "limited time", "Ireland Limited" e "vagas limitadas" são outra coisa
        if (rule.id === "threat" && /^limit/.test(f.slice(start, end))) {
          const a = f.slice(Math.max(0, start - 60), start).split(/[.!?\n]/).pop(), d = f.slice(end, end + 45).split(/[.!?\n]/)[0];
          if (/\b(?:tempo|tiempo|periodo|prazo|edic(?:ao|ion)|ofertas?|quantidades?|unidades|vagas?|cupos|descuento|desconto|numero|promoc\w+|for a|serie)(?: \w+){0,2} $/.test(a) || /^limited$/.test(f.slice(start, end)) && !/\b(?:account|access|profile|card|services?|features?|you|your)\b/.test(a + d)
            || !/\b(?:conta|acesso|acessos|cartao|perfil|cadastro|servicos?|movimentac\w+|cuenta|acceso|account|access|profile|card|services?|features?|saldo|limite|uso|pix|cpf|you|your)\b/.test(a + d)) continue;
        }
        if ((rule.id === "credentials" || rule.id === "personal_data" || rule.id === "mfa" || rule.id === "risky_file") && /https?:\/\/\S*$/.test(f.slice(Math.max(0, start - 2100), start))) continue;
        // "visa.com.br/ajuda/seguranca.html": página de um endereço escrito sem https (o endereço já é avaliado como link), não um arquivo
        if (rule.id === "risky_file" && /html?$/.test(f.slice(start, end)) && /(?:^|[\s(])(?:[a-z0-9-]{1,63}\.){1,6}[a-z]{2,10}\/[^\s]*$/.test(f.slice(Math.max(0, start - 300), start))) continue;
        // "A senha para abrir o anexo é o CPF" / "informe os 5 primeiros dígitos do CPF": padrão de fatura e boleto de banco/escola,
        // pede o dado para abrir o PDF no seu computador, não para enviar a alguém
        if ((rule.id === "credentials" || rule.id === "personal_data") && /\b(?:cpf|cnpj|senha)\b/.test(f.slice(start, end + 2)) && (() => {
          const w = f.slice(Math.max(0, start - 160), end + 160);
          return /\b(?:abertura|abrir|acessar|acessa-la|visualizar)\b[^.\n]{0,60}\b(?:anexo|anexa|fatura|boleto|documento|pdf)\b|\b(?:anexo|fatura anexa|documento anexo)\b[^.\n]{0,60}\b(?:digite|informe|e o|sera)\b/.test(w)
            && /\b(?:cpf|cnpj)\b/.test(w) && /\b(?:primeiros|apenas numeros|digitos|numeros)\b/.test(w);
        })()) continue;
        // "O arquivo abre com os 4 primeiros dígitos do CPF": a pessoa já sabe a senha e usa no próprio aparelho
        if (rule.id === "personal_data" && /\b(?:abre|abra|aberto|protegido|senha)\b[^.\n]{0,40}\b(?:primeiros|ultimos) (?:digitos|numeros|algarismos)\s*(?:d[oe] )?(?:seu )?$/.test(f.slice(Math.max(0, start - 90), start))) continue;
        // Aviso de conscientização citando o golpe ("golpistas que dizem que sabem sua senha...") não é a chantagem
        if (rule.id === "extortion_password") {
          // Só é aviso quando a MESMA frase, antes do trecho, fala do golpe em terceira pessoa ("existe um e-mail em que…",
          // "o golpista diz…"). Palavra solta ("alerta:", "diz", "exemplo") não basta.
          const iniFr = Math.max(fraseDe(start, end).ini, f.slice(Math.max(0, start - 600), start).lastIndexOf(";") + 1 + Math.max(0, start - 600), start - 600);
          const enquadra = /\b(?:(?:golpistas?|criminosos?|bandidos?|chantagistas?|fraudadores?)\b[^.\n]{0,30}\b(?:diz|dizem|afirma\w*|alega\w*|escreve\w*|finge\w*|ameaca\w*|costuma\w*|pede\w*|envia\w*|manda\w*)|(?:e-?mails?|mensage[nm]s?) (?:que (?:diz|dizem|afirma\w*)|dizendo|em que)|exemplos? de (?:golpe|e-?mail|mensagem|chantagem|phishing)|golpe comum|golpe d[oa]s?|existe um e-?mail|existem e-?mails?|o criminoso escreve|mensage[nm]s? (?:como|do tipo)|e-?mails? (?:como|do tipo))\b/.test(f.slice(iniFr, start));
          // Quem fala em primeira pessoa ("eu sei", "o meu é real") ou dá instrução de pagamento numa frase que NÃO é relato é o chantagista
          const primeira = () => umaVez("primeira", () => frasesDe(f).some(fr => !ENQUADRA_FRASE.test(fr) && (PRIMEIRA_PESSOA.test(fr) || INSTRUCAO_PAGAR.test(fr))));
          if (enquadra && !primeira() && !umaVez("mandaPagar", () => mandaPagar(f))) continue;
        }
        // Promessa de dinheiro citada para AVISAR ("golpistas prometem R$ 1.000 por dia… isso é golpe"): a mesma frase fala do golpe
        // em terceira pessoa. "Não é golpe!" e "100% seguro" são frases do golpista e não contam como aviso.
        // "troquei de número, salva aí" sem pedir dinheiro, favor ou link: recado, não golpe
        if (rule.id === "emotional" && /\b(?:troquei de numero|numero novo|meu celular (?:quebrou|caiu|foi roubado)|perdi (?:o |meu )?(?:celular|telefone)|fiquei sem (?:celular|telefone))\b/.test(f.slice(start, end)) && umaVez("pedeAlgo", () => !pedidos(f).length && !PC.valor.test(f) && !PC.pedeAjuda.test(f) && !/\b(?:banco|conta|precis\w+|valor|vergonha|socorr\w*)\b/.test(f) || /\b(?:troquei de numero|numero novo)\b/.test(f.slice(start, end))) && umaVez("recado", () => !/\b(?:pix|dinheiro|transfer\w*|deposit\w*|pag(?:ar|ue|amento)|boleto|emprest\w*|favor|ajuda|urgente|r\$|codigo|link|clique)\b|https?:/.test(f))) continue;
        // "Assinatura cancelada… como você pediu", sem pedir nada: confirmação, não ameaça
        if (rule.id === "threat" && /^cancelad/.test(f.slice(start, end)) && umaVez("cancelouAPedido", () => /\bcancelad[ao]s? (?:como (?:voce|vc) pediu|a (?:seu )?pedido|conforme (?:o )?(?:seu )?pedido)\b/.test(f) && !pedeFora.length && !/https?:|www\./.test(f))) continue;
        // "confirme por outro canal antes de fazer qualquer Pix": conselho, não cobrança
        if (rule.id === "financial") {
          if (umaVez("semCobrar", () => !/\b(?:pague|faca (?:o|um) pix|transfira|deposite)\b/.test(f)) && fraseDe(start, end).tem(CONSELHO_PAGAR)) continue;
        }
        // "Me passa o código da turma / do pedido / do wi-fi": não é o código que abre a conta
        if (rule.id === "mfa" && COD_COMUM.test(f.slice(start, end + 25)) && !/\b(?:sms|chegou|recebeu|verificacao|seguranca|login)\b/.test(fraseDe(start, end).t)) continue;
        // "Informe o código ao entregador somente na hora de receber": é a segurança da entrega. Por telefone, por mensagem ou com link, continua golpe
        if (rule.id === "mfa" && /^informe o codigo$/.test(f.slice(start, end)) && CODIGO_NA_PORTA.test(fraseDe(start, end).t) && umaVez("soNaPorta", () => !/https?:|www\.|\b(?:sms|whats\w*|zap|telefone|lig(?:ue|ar|acao|amos)|respond\w+|me (?:pass|inform|envi|mand|diz|fal)\w*|antes d[aeo]|banco|conta|pix|taxa)\b/.test(f))) continue;
        if (LETRA_MIUDA[rule.id] && LETRA_MIUDA[rule.id](f.slice(start, end), f, start, end, fraseDe, umaVez)) continue;
        if (rule.id === "login_terceiro" && umaVez("semIscaLogin", () => !/\b(?:site|link|pagina|gratis|de graca|evento|resgat\w*|ganh\w*|premio|skins?|diamantes|robux|v-?bucks|passe|gerador)\b/.test(f))) continue;
        if (DINHEIRO_RULES.has(rule.id)) {
          if (fraseDe(start, end).tem(AVISO_GOLPE) && umaVez("semNaoEGolpe", () => !/\b(?:nao (?:e|eh) golpe|sem golpe|nada de golpe|100% (?:seguro|garantido)|confia(?:vel)?)\b/.test(f))) continue;
        }
        // "O pagamento do SEU reembolso/salário agora deve cair na conta abaixo": o dinheiro vem PARA você (aviso de crédito),
        // não é pedido para pagar numa conta nova. A troca da conta do salário enviada ao RH é pega pelas outras formas da regra.
        if (rule.id === "bank_change" && /\bpagamento\b/.test(f.slice(start, end)) && /\b(?:seu|sua|teu|tua) (?:reembolso|salario|restituicao|credito|premio|bonus|ferias)\b/.test(f.slice(start, end))) continue;
        // Ingresso/cartão de embarque: "apresente o QR Code na entrada" é você MOSTRAR o código, não escanear um (quishing)
        if (rule.id === "qr") {
          const fq = fraseDe(start, end);
          // a imagem colada vira só "[QR Code]" numa linha: vale o que a frase de instrução diz sobre ela
          const soImagem = fq.t.length < 200 && /^\[?\s*qr ?code\s*\]?$/.test(fq.t.trim());
          // "use a câmera … para validar/liberar/atualizar" em qualquer parte do texto: aí o QR é para escanear, e vale
          if (cameraPede === null) cameraPede = /\bcamera\b[^.\n]{0,80}\b(?:liberar|validar|atualizar|confirmar|desbloquear)\b|\b(?:liberar|validar|atualizar|confirmar|desbloquear)\b[^.\n]{0,80}\bcamera\b/.test(f);
          if (!cameraPede && (fq.tem(RE_MOSTRA_QR) || (soImagem && umaVez("mostraQr", () => RE_MOSTRA_QR.test(f)))) && !(soImagem ? umaVez("leQr", () => LE_QR.test(f)) : fq.tem(LE_QR))) continue;
        }
        // Aviso que manda consultar só no canal oficial ("consulte no app oficial do Detran", "foi depositada na conta
        // da declaração") e não traz link, telefone, Pix nem pedido de dado: multa/CPF/bloqueio aí é informação, não isca
        if ((rule.id === "br_baits" || rule.id === "threat") && umaVez("soCanal", () => SO_CANAL_OFICIAL(f))) continue;
        // "os dados bancários são os mesmos do cadastro" / "não pedimos seus dados": tranquiliza, não pede
        if (rule.id === "personal_data") {
          const fr = fraseDe(start, end), frase = fr.t;
          const calma = fr.calma !== undefined ? fr.calma : fr.calma = frase.match(/\b(?:mesmos? do cadastro|mesmos dados|(?:nao|nunca) (?:pedimos|solicitamos)|nao (?:houve|ha) (?:nenhuma )?(?:alteracao|mudanca)|(?:sao|seguem|continuam|permanecem) (?:os )?mesmos(?: de sempre)?|mesm[ao]s? de sempre|sem (?:nenhuma )?(?:alteracao|mudanca)|nao (?:mudaram|mudou|foram alterados)|dados (?:estao|ficam|foram) (?:salvos|guardados|protegidos)|cadastrar (?:uma )?nova chave)\b/);
          // "nunca pedimos seus dados, MAS desta vez..." ou qualquer verbo de pedido na frase: a calma vira isca
          if (calma && !/\b(?:mas|porem)\b/.test(frase.slice(calma.index + calma[0].length)) && !/\b(?:informe|informar|envie|enviar|mande|mandar|atualize|atualizar|confirme|confirmar|digite|digitar|preencha|cadastre seus|forneca|fornecer|insira|inserir|responda com|passe)\b|https?:\/\//.test(frase)) continue;
        }
        // "Valores a Receber" é o nome do serviço do Banco Central: sem taxa, link nem pedido de dado, é assunto, não oferta
        if (rule.id === "loan_fee" && /^valores (?:a receber|esquecidos)$/.test(f.slice(start, end)) && umaVez("soAssuntoVR", () => !/https?:|www\.|\b(?:taxa|tarifa|pag(?:ue|ar|amento)|deposit\w+|clique|link|informe|envie|cpf|whats\w*|libera\w*|resgat\w+|saque|sacar|consulte|acesse|liberad\w+)\b/.test(f))) continue;
        if (NOVAS_V146.has(rule.id)) {
          // "o banco nunca pede Pix de segurança" / "circula um golpe que pede Windows+R": aviso, não pedido
          const fr = fraseDe(start, end);
          if (fr.tem(NUNCA_PEDE) || fr.tem(AVISO_GOLPE) || (fr.tem(SE_RECEBER) && umaVez("naoFaca", () => /\bnao (?:digite|clique|pague|faca|informe|passe|encoste|aprove|abra)\b|\bdenuncie\b/.test(f))) || umaVez("nenhumSerio", () => /\bnenhum (?:site|banco|orgao|programa) (?:legitimo|oficial|serio)\b/.test(f))) continue;
        }
        if ((rule.id === "credentials" || rule.id === "personal_data" || rule.id === "mfa") && (NEGATION.test(f.slice(Math.max(0, start - 60), start)) || /^(?:\s+[a-z0-9-]+){0,3}\s*(?:e|:)\s*\d{4,8}\b/.test(f.slice(end, end + 40)) || (rule.id === "credentials" && /^(?:senha|password)$/.test(f.slice(start, end)) && /^[^\S\n]*(?:d[ae] (?:reuniao|sala|aula|evento|acesso)\s*)?:\s*[a-z0-9@#$*!._-]{3,20}\s*$/m.test(f.slice(end, end + 40)) && umaVez("sala", () => /\b(webex|zoom|teams|google meet|meet\.google|reuniao|aula|sala|evento|wi-?fi)\b/.test(f))))) continue;
        // "A senha é a data do casamento", "a senha impressa no seu comprovante": quem escreve está DANDO a senha, não pedindo a sua
        if (rule.id === "credentials" && /^senhas?$/.test(f.slice(start, end)) && /^(?: d[aeo] \S+)? (?:(?:é|eh|será) (?!a mesma|o mesmo)(?:o|a|os|as) |(?:que )?(?:está |esta |fica )?(?:impress[ao]s? )?(?:n[ao] (?:etiqueta|quadro|papel|aparelho|comprovante)|impress[ao]s? n))/i.test(content.slice(end, end + 40))) continue;
        // "Me passa a chave Pix que eu te mando": o dinheiro vai para você
        if (rule.id === "personal_data" && f.slice(start, end) === "chave pix" && /\b(?:que|pra|para) eu (?:ja |te |lhe )*(?:mand|pag|transfir|deposit|faz|faco|devolv)\w*/.test(fraseDe(start, end).t.slice(0, 400)) && !/https?:|www\./.test(f)) continue;
        // "Até 40% de desconto" em sofá é liquidação; só fala de dívida se a mensagem falar de dívida
        if (rule.id === "debt_deal" && /% de desconto/.test(f.slice(start, end)) && !umaVez("temDivida", () => /\b(?:divid\w*|debit\w*|negativ\w*|renegoci\w*|quit(?:e|ar|acao)|acordo|serasa|spc|protest\w*|cobranca|fatura|boleto|ipva|iptu|multas?|licenciamento|em atraso|atrasad\w*|pendencias?|limp\w+ (?:o )?(?:seu )?nome)\b/.test(f.replace(/\b(?:(?:pix|cartao(?: de credito)?)(?:,| e| ou)+ boletos?|boletos?(?:,| e| ou)+ (?:o |no )?(?:pix|cartao))\b/g, " ")))) continue;
        if (rule.id === "prize" && !(/^gratis$|^gratuit[ao]$/.test(f.slice(start, end)) && /\b(?:frete|entrega|envio|troca|devolucao|estacionamento|cancelamento)\s+$/.test(f.slice(Math.max(0, start - 20), start)))) premioDeVerdade = true;
        matches.push(content.slice(start, end));
        ranges.push({ start, end, sev: rule.sev, id: rule.id });
      }
      if (matches.length) {
        const uniq = [...new Set(matches.map(x => x.toLowerCase().trim()))];
        // reforço leve por repetição (máx +40%)
        const pts = Math.round(rule.pts * Math.min(1.4, 1 + (uniq.length - 1) * 0.1));
        addSignal({ id: rule.id, label: rule.label, pts, sev: rule.sev, types: rule.types, ms: rule.ms, matches: uniq.slice(0, 6), source: "conteúdo" });
      }
    });

    // 1b) Dinheiro fora da realidade: "invista R$ 100 e receba R$ 1.000", "30% de lucro por semana",
    //     "você ganhou R$ 5.000", "R$ 400 por dia curtindo vídeos". Quem cita o golpe para avisar não conta.
    dinheiroAbsurdo(f).forEach(addSignal);
    // 1c) Disfarce no próprio texto: só conta em 3 palavras ou mais (uma letra perdida pode vir de copiar e colar)
    if (disfarce.invisiveis + disfarce.misturadas >= 3)
      addSignal({ id: "texto_disfarcado", label: "Palavras disfarçadas (caracteres invisíveis ou letras trocadas) para escapar dos filtros", pts: 18, sev: "high", types: ["deceptive"], matches: [`${disfarce.invisiveis + disfarce.misturadas} palavras`] });
    {
      const rc = repassaCodigo(foraDoAviso) || (/\b(?:sms|chegou|recebeu|recebido|celular|telefone|conta|codigo|whats\w*|acesso)\b/.test(foraDoAviso) && !/\b(?:pedido|matricula|protocolo|nota fiscal|pesquisa|avaliac\w+|sorteio)\b/.test(foraDoAviso) ? (RESPONDA_NUMEROS.exec(foraDoAviso) || [""])[0] : "");
      if (rc && !["mfa", "code_fwd", "le_codigo"].some(id => signals.some(s => s.id === id)))
        addSignal({ id: "codigo_repassa", label: "Quer que você passe para alguém um código que chegou no seu celular ou e-mail: com ele entram na sua conta", pts: 32, sev: "critical", types: ["mitm_mfa", "social_engineering"], ms: 2, matches: [rc.trim().slice(0, 90)], source: "conteúdo" });
      for (const [id, label, pts, sev, types, re] of PORTAS_V154) {
        const g = new RegExp(re.source, "g"); let m, achou = "";
        while (!achou && (m = g.exec(foraDoAviso))) { if (!NAO_ANTES.test(foraDoAviso.slice(Math.max(0, m.index - 80), m.index).split(/[.!?\n]/).pop()) && !/\b(?:nunca|jamais|never|nao|not|won.?t)\b/.test(m[0])) achou = m[0]; }
        if (achou && ES_PEDE[id] && !ES_PEDE[id].every(x => x.test(foraDoAviso))) achou = "";
        if (achou && !(id === "liga_pede_codigo" && signals.some(s => s.id === "codigo_repassa")) && !(id === "conta_reserva" && signals.some(s => s.id === "falsa_central"))) addSignal({ id, label, pts, sev, types, ms: 2, matches: [achou.trim().slice(0, 90)], source: "conteúdo" });
      }
      const cw = /\b(?:connect|link|conect\w+|vincul\w+)\b[^.!?\n]{0,20}\b(?:wallet|carteira|billetera)\b/.exec(foraDoAviso);
      if (cw && /\b(?:claim|receive|tokens?|airdrop|eth|usdc|usdt|nft|resgat\w+|receb\w+|reclama\w*)\b/.test(foraDoAviso))
        addSignal({ id: "carteira_conecta", label: "Pede para conectar sua carteira de criptomoedas para receber algo: quem conecta pode perder tudo", pts: 30, sev: "critical", types: ["social_engineering", "credential_harvest"], matches: [cw[0]], source: "conteúdo" });
    }
    if (disfarce.etiquetas >= 20)
      addSignal({ id: "texto_oculto", label: "Texto invisível escondido na mensagem (só programas e assistentes de IA conseguem ler)", pts: 24, sev: "critical", types: ["ai_prompt_injection", "deceptive"], matches: [`${disfarce.etiquetas} caracteres invisíveis`] });

    // 2) Formatação / gramática (sinal 6 da Microsoft)
    const words = content.split(/\s+/).filter(w => /[A-Za-zÀ-ÿ]{4,}/.test(w));
    const caps = words.filter(w => w.length >= 4 && w === w.toUpperCase() && /[A-Z]/.test(w)).length;
    const bangs = (content.match(/[!?]{2,}/g) || []).length;
    if ((words.length >= 8 && caps / words.length > 0.18) || bangs >= 2) {
      addSignal({ id: "format", label: "Formatação estranha (CAIXA ALTA, !!!)", pts: 6, sev: "low", types: ["deceptive"], ms: 6, matches: bangs ? ["!!"] : ["CAIXA ALTA"] });
    }

    // 3) Remetente
    const headers = parseHeaders(headersRaw);
    const fromHeader = headers["from"] ? headers["from"][0] : "";
    const addr = parseAddress(sender || fromHeader);
    const senderEmail = addr.email;
    const senderDomain = senderEmail.includes("@") ? senderEmail.split("@").pop() : "";
    const senderReg = registeredDomain(senderDomain);
    const provider = senderProvider(senderReg);
    /* O Gmail só dá o selo a quem provou ser dono da marca. "marcaemail.com" com selo e sem pedir nada não é imitação.
       Letra trocada ("rnarca") ou nome só no começo de outro site continuam sendo, com ou sem selo. */
    const lookRem = senderDomain ? lookalike(senderDomain) : null;
    const seloMarca = !!(lookRem && input.senderVerified && !headersRaw && /^usa o nome/.test(lookRem.reason) && !pedeAlgoDeVerdade() && !ISCA_NO_NOME.test(foraDoAviso.replace(/\bcancelar (?:a |sua )?assinatura\b/g, " ")) && !AMEACA_CONTA.test(foraDoAviso));
    /* Nome da marca dentro de outro endereço, e mais nada: todo link fica nele ou no site oficial da marca, e o texto não pede nem promete.
       Pode ser o servidor de e-mail da empresa ou uma cópia bem-feita: sem prova, é dúvida (Médio), nunca Baixo. */
    const nomeSo = !!(lookRem && !seloMarca && /^usa o nome/.test(lookRem.reason) && !(input.attachments || []).length && !(input.qrUrls || []).length && !pedeAlgoDeVerdade() && !AMEACA_CONTA.test(foraDoAviso) && !ISCA_FORTE_TXT.test(foraDoAviso) && !ISCA_NO_NOME.test(foraDoAviso.replace(/\bcancelar (?:a |sua )?assinatura\b/g, " ")) && (() => {
      const hs = anchors.map(a => hostDe(String(a.href || ""))).filter(Boolean), oficial = h => isOfficialFor(h, lookRem.brand);
      return hs.some(oficial) && hs.every(h => oficial(h) || registeredDomain(h) === senderReg || REDES_E_LOJAS.some(d => h === d || h.endsWith("." + d)));
    })());
    const senderLook = seloMarca ? null : lookRem;
    const foldDisplay = fold(addr.display || "");
    const senderInfo = { raw: sender || fromHeader, display: addr.display, email: senderEmail, domain: senderDomain, reg: senderReg, provider, lookalike: senderLook, marks: domainMarks(senderDomain, senderLook), notes: [], rank: senderReg ? topRank(senderReg) : 0 };

    const remSemEmail = (sender || fromHeader || "").trim();
    const ehTelefoneOuNome = /^(?:[^<>@]{0,80}<)?\+?[\d\s().-]{8,}>?$/.test(remSemEmail) || (!/[@<>]/.test(remSemEmail) && remSemEmail.split(/\s+/).length <= 4);
    if ((sender || fromHeader) && !senderEmail && deImagem) {
      senderInfo.notes.push("Só o nome aparece na imagem: não dá para confirmar o endereço"); // o nome não prova nada, mas também não é sinal de golpe: a tela corta o endereço
    } else if ((sender || fromHeader) && !senderEmail && ehTelefoneOuNome) {
      addSignal({ id: "sender_invalid", label: "Remetente é um número ou um nome (SMS/WhatsApp): não dá para confirmar quem é", pts: 4, sev: "low", types: ["domain_spoofing"], matches: [sender] });
      senderInfo.notes.push("Sem e-mail");
    } else if ((sender || fromHeader) && !senderEmail) {
      addSignal({ id: "sender_invalid", label: "Remetente sem endereço de e-mail válido", pts: 10, sev: "med", types: ["domain_spoofing"], matches: [sender] });
      senderInfo.notes.push("Sem e-mail válido");
    }
    if (senderLook) {
      addSignal({ id: "sender_lookalike", label: nomeSo ? `O endereço usa o nome ${senderLook.brand.name}, mas não achamos prova de que é da empresa` : `Remetente com domínio imitando ${senderLook.brand.name}`, pts: nomeSo ? 18 : 30, sev: nomeSo ? "high" : "critical", types: ["domain_spoofing", "deceptive"], ms: 3, matches: [senderDomain, senderLook.reason] });
      senderInfo.notes.push("Domínio imitando " + senderLook.brand.name);
    }
    // jusbrasil-processos.example, sanepar.example: o nome do serviço está no endereço, mas o domínio é de outro dono
    const remAcento = temAcento(senderDomain) && acentoComum(senderDomain) && !marcaEmbaralhada(senderDomain); // contato@pãoquente.com.br: acento comum, sem imitar ninguém
    const nomeRem = senderDomain && !senderLook && !seloMarca && !provider.free ? nomeNoLink(remAcento ? skeleton(senderDomain) : senderDomain, "") : null;
    if (nomeRem) addSignal({ id: "sender_nome", label: `O endereço do remetente usa o nome “${nomeRem.chave}” (${nomeRem.nome}), mas o oficial é ${nomeRem.oficial}`, pts: 20, sev: "high", types: ["domain_spoofing", "deceptive"], ms: 3, matches: [senderDomain + " ≠ " + nomeRem.oficial] });
    if (senderEmail) {
      const local = senderEmail.split("@")[0];
      if (/\d{4,}/.test(local) || /[a-z]\d{3,}[a-z]?$/.test(local)) {
        addSignal({ id: "sender_digits", label: "Endereço do remetente com sequência de números", pts: 5, sev: "low", types: ["domain_spoofing"], ms: 3, matches: [local] });
      }
      if (nonAscii(senderDomain) && !senderLook && !remAcento) {
        addSignal({ id: "sender_idn", label: "Domínio do remetente com acentos ou letras de outro alfabeto", pts: 18, sev: "high", types: ["domain_spoofing"], ms: 3, matches: [senderDomain + " → " + skeleton(senderDomain)] });
      }
      if (K.SUSPICIOUS_TLDS.some(t => senderDomain.endsWith(t))) {
        addSignal({ id: "sender_tld", label: "Remetente usa extensão de domínio comum em golpes", pts: 12, sev: "high", types: ["domain_spoofing"], ms: 3, matches: [senderDomain] });
      }
      // E-mail escondido dentro do nome de exibição
      const mostrado = (addr.display || "").replace(/(?<!\s)\s*[\[(]\s*(?:at|arroba)\s*[\])]\s*/gi, "@");
      if (/@/.test(mostrado)) {
        const inner = (emailsEm(mostrado)[0] || "").toLowerCase();
        const regIn = registeredDomain(inner.split("@").pop());
        // mesmo domínio próprio (joao@empresa e joao.silva@empresa) ou "fulano@x via Google Forms" mandado pelo próprio serviço: normal
        const normal = (regIn === senderReg && !provider.free) || (/\bvia\b/i.test(mostrado) && !senderLook && isKnownOfficial(senderDomain));
        if (inner && inner !== senderEmail && !normal) addSignal({ id: "display_email", label: "Nome de exibição contém outro e-mail (disfarce)", pts: 20, sev: "critical", types: ["domain_spoofing"], ms: 7, matches: [inner + " ≠ " + senderEmail] });
      }
    }

    // 4) Marcas mencionadas x domínio do remetente
    // Fora: endereços de links (rodapé com facebook.com/empresa) e redes citadas como canal de contato
    // ("atendimento por WhatsApp ou chat", "telefone ou WhatsApp") — isso não é falar em nome da Meta
    const brandText = fold((addr.display || "") + "\n" + content)
      .replace(/https?:\/\/\S+|\bwww\.\S+/g, " ")
      .replace(/\b(?:por|pelo|pela|via|no|na|nosso|nossa|seu|sua|ou|e)\s+(?:whatsapp|instagram|facebook|telegram)\b|\b(?:whatsapp|instagram|facebook|telegram)\s+(?:ou|e)\b/g, " ");
    // Redes sociais aparecem em quase todo e-mail ("siga a gente no LinkedIn e no Instagram").
    // Só contam como marca imitada se estiverem no nome/assunto ou perto de conta, login, senha, bloqueio, denúncia…
    const REDE_SOCIAL = /^(Meta|LinkedIn)\b/;
    const subjF = fold(subject);
    function redeComoAssunto(b) {
      if (b.re.test(foldDisplay) || b.re.test(subjF)) return true;
      const re = new RegExp(b.re.source, "g"); let m;
      while ((m = re.exec(brandText))) {
        const w = brandText.slice(Math.max(0, m.index - 70), m.index + m[0].length + 70);
        // "Seu perfil do LinkedIn" numa propaganda é assunto; com bloqueio, senha ou verificação por perto é a rede falando com você
        if (/\b(conta|login|entrar|senha|codigo|verifica\w*|confirm\w*|desativ\w*|suspen\w*|bloque\w*|restri\w*|denuncia\w*|violac\w*|direitos autorais|selo|business|anuncio\w*|account|password|suspended|disabled)\b/.test(w) || /\b(?:perfil|pagina)\b/.test(w) && /\b(?:desativ|suspen|bloque|restri|denunci|violac|remov|exclu|verific|confirm|senha|login|codigo|apareceu|visit)\w*\b/.test(f)) return true;
        if (!m[0].length) re.lastIndex++;
      }
      return false;
    }
    /* "Baixe o app" numa empresa conhecida (ou com selo) que leva à loja de aplicativos ou ao link de app dela: convite, não programa para instalar.
       Outro programa, .apk ou acesso remoto na mesma mensagem mantém o sinal. */
    const conviteApp = signals.findIndex(s => s.id === "install");
    if (conviteApp >= 0 && signals[conviteApp].matches.every(m => /^baixe o (?:app|aplicativo)$/.test(fold(String(m)).trim())) && senderDomain && !provider.free && !senderLook && (input.senderVerified || isKnownOfficial(senderDomain))
      && !/\bapk\b|\b(?:anydesk|teamviewer|rustdesk|quicksupport|acesso remoto|fontes desconhecidas|modulo|plugin|suporte remoto)\b/.test(f)
      && (hs => hs.length > 0 && hs.every(h => !/\.apk(?:$|[?#])/i.test(h)))(extractUrls(semPix).concat(anchors.map(a => String(a.href || ""))).filter(u => { const d = desembrulharUma(u), h = hostDe(d ? d.url : u); return /^(?:play\.google\.com|(?:apps|itunes)\.apple\.com)$/.test(h) || LINKS_DE_APP.some(x => hostEh(h, x)); }))) signals.splice(conviteApp, 1);
    const brandsMentioned = K.BRANDS.filter(b => b.re.test(brandText) && (!REDE_SOCIAL.test(b.name) || redeComoAssunto(b)));
    // Mesma organização do remetente: mesmo domínio registrado, ou um nome contém o outro (fluency.io ↔ fluencyacademy.io, samsung.com ↔ samsung-mail.com)
    const senderLabel = senderReg.split(".")[0];
    const nomeParecido = lab => { const curto = lab.length <= senderLabel.length ? lab : senderLabel, longo = curto === lab ? senderLabel : lab; return curto.length >= 5 && (longo.startsWith(curto) || longo.split("-").includes(curto)); };
    function mesmaOrg(host) {
      if (!host || !senderReg || provider.free || senderLook) return false;
      const reg = registeredDomain(host), lab = reg.split(".")[0];
      if (reg === senderReg) return true;
      // Remetente de empresa conhecida: os domínios dela já estão na lista. "catho-regulariza.example" num e-mail da Catho é de outro dono
      if (isKnownOfficial(senderDomain)) return isKnownOfficial(host) && !PLATAFORMAS.has(reg) && nomeParecido(lab);
      return nomeParecido(lab);
    }
    const has0 = id => signals.some(s => s.id === id);
    const hasSensitiveAsk = signals.some(s => ["credentials", "personal_data", "financial", "cta", "threat", "account_alert", "mailbox", "br_baits", "prize", "bec"].includes(s.id));
    const impersonated = [];
    // Cópia do aviso "Novo login" não pede nada com palavras: o pedido é o botão. Em nome de marca, remetente e links de fora já são a prova
    const avisoDeConta = !!senderDomain && !provider.free && !topRank(senderReg) && /\b(?:nov[oa] (?:login|acesso|entrada|conexao)|novo (?:aparelho|dispositivo)|login (?:em|a partir de|feito)|alerta de seguranca|atividade (?:incomum|suspeita|recente)|(?:tentativa|bloqueamos) (?:de|uma tentativa de) (?:login|acesso)|new (?:sign-?in|login|device)|security alert|nuevo (?:inicio de sesion|acceso|dispositivo)|inicio de sesion (?:nuevo|desde|en)|alerta de seguridad|actividad (?:inusual|sospechosa|reciente))\b/.test(f);
    const linkDeMarcaFora = b => extractUrls(semPix).concat(anchors.map(a => String(a.href || ""))).some(u => { const h = hostDe(u); return h && !isOfficialFor(h, b) && !isKnownOfficial(h); });
    // Remetente que já é o domínio oficial de OUTRA marca conhecida (uber@uber.com citando a parceira Livelo,
    // banco citando Correios) faz co-marketing, não imitação. Golpista não envia de uber.com.
    const remetenteDeOutraMarca = !!(senderDomain && !senderLook && !provider.free && (K.BRANDS.some(x => isOfficialFor(senderDomain, x)) || isKnownOfficial(senderDomain)));
    // Quem fala em nome de uma marca a põe no nome, no assunto, no começo ou na assinatura (ou repete).
    // Uma citação solta no meio de uma newsletter longa ("full steam ahead") não é imitação.
    const fBody = fold(content), nPal = fBody.split(/\s+/).length, longo = nPal > 250;
    // Boletim de notícias: texto longo, muitos links, remetente com domínio próprio e nenhum pedido direto
    // (senha, dados, transferência, código, instalar). Ali marcas, bitcoin, multa e Receita são assunto de notícia
    // sobre terceiros, não um pedido a você.
    const PEDIDO_DIRETO = ["credentials", "cred_reuse", "personal_data", "bec", "bank_change", "mfa", "install", "macro", "seed", "reply_bait", "mailbox", "account_alert", "bank_update", "sextortion"];
    const boletim = nPal > 700 && extractUrls(content).length >= 10 && !!senderDomain && !provider.free && !senderLook && !has0("sender_lookalike") && !signals.some(s => PEDIDO_DIRETO.includes(s.id));
    function protagonista(b) {
      if (b.re.test(foldDisplay) || b.re.test(subjF)) return true;
      if (boletim) return false;
      if (!longo) return true;
      const re = new RegExp(b.re.source, "g"); let m, n = 0, borda = false;
      while ((m = re.exec(fBody))) { n++; if (m.index < 400 || m.index > fBody.length - 400) borda = true; if (!m[0].length) re.lastIndex++; }
      return n >= 2 || borda;
    }
    brandsMentioned.forEach(b => {
      if (senderDomain && protagonista(b) && !isOfficialFor(senderDomain, b) && !PLATAFORMAS.has(senderReg) && !remetenteDeOutraMarca && (hasSensitiveAsk || avisoDeConta && linkDeMarcaFora(b)) && !(senderLook && senderLook.brand === b)) {
        const inDisplay = b.re.test(foldDisplay);
        // "conta de luz" é assunto, não marca: só pesa pouco, porque cada região tem a sua distribuidora
        if (/conta de luz/.test(b.re.source) && !b.re.test((foldDisplay + " " + f).replace(/conta de luz/g, " "))) { addSignal({ id: "conta_luz", label: "Fala da sua conta de luz: confira se o remetente é mesmo a sua distribuidora", pts: 6, sev: "low", types: ["deceptive"], matches: [senderDomain] }); return; }
        impersonated.push(b);
        addSignal({ id: "brand_" + b.name, label: `Fala em nome de ${b.name}, mas o remetente não é do domínio oficial`, pts: inDisplay ? 26 : 20, sev: "critical", types: ["deceptive", "domain_spoofing"], ms: 7, matches: [senderDomain + " ≠ " + b.domains[0]] });
      }
    });
    if (provider.free && (/(suporte|atendimento|central|equipe|departamento|financeiro|banco|seguranca|administra|helpdesk|service ?desk|\bti\b|\brh\b|juridico|oficial|support|security|team|diretor|diretoria|ceo|cfo|presidente|gerente|socio)/.test(foldDisplay + "\n" + senderEmail.split("@")[0].replace(/[._-]/g, " ") + "\n" + f.slice(-400)) || brandsMentioned.length)) {
      addSignal({ id: "free_org", label: "Empresa/órgão escrevendo de e-mail gratuito pessoal", pts: 18, sev: "high", types: ["deceptive", "bec"], ms: 7, matches: [senderReg] });
    }

    // O nome mostrado É a marca ("Itaú Segurança", "Nubank"), mas o endereço é de outro dono, mesmo sem pedir nada ainda.
    // "Clube Santander Aliados" ou "Paula, do Itaú" têm outras palavras: não contam aqui
    if (senderDomain && addr.display && !senderLook && !provider.free && !remetenteDeOutraMarca && !PLATAFORMAS.has(senderReg) && !impersonated.length && !has0("display_email")) {
      const sobra = foldDisplay.replace(/[^a-z0-9.@\s]+/g, " ");
      const marca = K.BRANDS.find(b => b.re.test(sobra) && !sobra.replace(new RegExp(b.re.source, "g"), " ").split(/[\s.@]+/).some(w => w && !NOME_GENERICO.test(w)));
      const site = (foldDisplay.match(/(?:^|[\s(])((?:[a-z0-9-]{1,63}\.){1,4}[a-z]{2,10})(?=$|[\s)])/) || [])[1];
      const letras = s => s.replace(/[l1|!]/g, "i").replace(/0/g, "o").replace(/3/g, "e").replace(/4|@/g, "a").replace(/5|\$/g, "s");
      const trocada = foldDisplay.split(/[\s.,;:()\[\]"'-]+/).map(w => MARCAS_NOME.find(x => x !== w && letras(w) === letras(x))).find(Boolean);
      // a marca aparece no próprio domínio (marca-parceira.com.br): o detector de domínio parecido já avaliou
      const noDominio = marca && fold(marca.name).split(/[^a-z0-9]+/).some(w => w.length >= 3 && senderLabel.includes(w));
      if (trocada) addSignal({ id: "nome_marca", label: "Nome do remetente com letras trocadas para parecer uma marca (" + trocada + ")", pts: 28, sev: "critical", types: ["domain_spoofing", "deceptive"], ms: 7, matches: [addr.display.slice(0, 60) + " ≠ " + senderDomain] });
      // "Claro", "Vivo", "Uber", "Inter" também são nome de gente, time e bar: sem pedido, link, telefone nem anexo, é só um lembrete
      else if (marca && !noDominio && !pedidos(f).length && !PEDIDO_DIRETO_RE.test(f) && !extractUrls(semPix).length && !anchors.length && !(input.attachments || []).length && !/\d{4}-?\d{4}/.test(f) && !signals.some(s => s.sev === "high" || s.sev === "critical")) addSignal({ id: "nome_marca", label: `O nome mostrado é ${marca.name}, mas o endereço não é do domínio oficial`, pts: 4, sev: "low", types: ["deceptive"], ms: 7, matches: [senderDomain + " ≠ " + marca.domains[0]] });
      else if (marca && !noDominio) addSignal({ id: "nome_marca", label: `O nome mostrado é ${marca.name}, mas o endereço não é do domínio oficial`, pts: 20, sev: "high", types: ["domain_spoofing", "deceptive"], ms: 7, matches: [senderDomain + " ≠ " + marca.domains[0]] });
      else if (site && registeredDomain(site) !== senderReg && isKnownOfficial(site)) addSignal({ id: "nome_marca", label: "O nome mostrado é um site oficial, mas o endereço é de outro domínio", pts: 20, sev: "high", types: ["domain_spoofing", "deceptive"], ms: 7, matches: [site + " ≠ " + senderDomain] });
    }

    // 5) Links
    // data:, javascript:, vbscript:, blob: e file: não são sites. Saem do texto antes de procurar links: o "https://banco" de
    // dentro de um blob: ou data: não pode passar por link do banco
    // (uma página inteira dentro do link traz etiquetas, que a leitura do HTML colado tira: essa forma é procurada no texto cru)
    const paginaNoLink = colado.html ? (String(input.body).slice(0, 2000000).match(/\bdata:text\/html[^,\s"']{0,60},[^\s"']{1,200}/gi) || []).slice(0, 5).map(href => ({ text: "", href })) : [];
    const perigosos = linksPerigosos(semPix, anchors.concat(paginaNoLink));
    const PESO_ESQ = { file: 16 }, redeInterna = p => p.esquema === "file" && !p.text && /^file:\/{2,5}[a-z0-9_-]+(?:\/|$)/i.test(p.url) && !/\.(?:exe|scr|lnk|url|bat|cmd|vbs|js|hta|msi|library-ms|search-ms)$/i.test(p.url); // pasta da rede da empresa: "servidor", sem ponto
    perigosos.forEach(p => addSignal({ id: "link_" + (p.esquema === "file" ? "arquivo" : "codigo"), label: p.esquema === "file" ? "Link que abre um arquivo do computador ou da rede (file:), não um site" : "Link que roda código ou abre uma página montada dentro dele (não leva a um site)", pts: redeInterna(p) ? 6 : PESO_ESQ[p.esquema] || 30, sev: redeInterna(p) ? "low" : p.esquema === "file" ? "high" : "critical", types: ["website_spoofing", "credential_harvest"], ms: 1, matches: [p.defanged] }));
    const semEsq = perigosos.length ? semPix.replace(RE_ESQUEMA, m => /^(?:data|blob)/i.test(m) ? " ".repeat(m.length) : m) : semPix;
    const urlSources = extractUrls(semEsq).map(u => ({ u, qr: false }));
    // Links atrás de botões do .eml/HTML: a pessoa clica neles mesmo sem ver o endereço
    linksMiolo.forEach(u => { if (!urlSources.some(x => x.u === u)) urlSources.push({ u, qr: false }); });
    if (anchors.length > 2000) faltou.add("links");
    anchors.slice(0, 2000).forEach(a => { const u = String(a.href || ""); if (/^(?:https?:[\\/]|www\.)/i.test(u) && !urlSources.some(x => x.u === u || u.startsWith(x.u))) urlSources.push({ u, qr: false }); });
    (input.qrUrls || []).filter(u => !/^000201/.test(u)).forEach(u => { if (!urlSources.some(x => x.u === u)) urlSources.push({ u, qr: true }); });
    // Mais de 300 só serviria para travar a página. Quem passa disso esconde o link ruim no fim: os sites desconhecidos vão na frente
    if (urlSources.length > 300) {
      faltou.add("links");
      const peso = x => x.qr ? 0 : pesoLink(x.u);
      urlSources.forEach(x => { x.peso = peso(x); }); urlSources.sort((a, b) => a.peso - b.peso);
    }
    // "http://?lid=…": sem site nenhum, o navegador não abre. É defeito de quem montou o e-mail, não um lugar para onde alguém possa ser levado.
    // Não vale se há outro endereço dentro dele, nem para "http:///site" e "http:\\site", que o navegador conserta e abre
    const semLugar = u => /^https?:[\\/]*(?:[?#][^\s]*)?$/i.test(u) && !hostDe(u) && !/https?(?::|%3a)|%2f%2f|[\\/]{2}[^\\/]*\.|aHR0c|68747470/i.test(u.replace(/^https?:[\\/]*/i, ""));
    const urls = urlSources.slice(0, 300).filter(x => x.qr || !semLugar(x.u)).map(x => inspectUrl(x.u, x.qr));
    if (urls.some(u => u.gigante || u.destinosSobraram)) faltou.add("links");
    // accounts.loja.example num e-mail da loja.example: "accounts" é palavra comum, não o nome do Google
    if (!senderLook && !provider.free) urls.forEach(u => { if (u.reg === senderReg && u.lookalike && /^põe “(?:accounts|teams)” no subdomínio/.test(u.lookalike.reason)) { u.flags = u.flags.filter(fl => !fl.label.startsWith("Domínio imitando")); u.lookalike = null; } });
    if (seloMarca || nomeSo) urls.forEach(u => { if (u.reg === senderReg && u.lookalike) { u.flags = u.flags.filter(fl => !fl.label.startsWith("Domínio imitando")); u.lookalike = null; } });
    // Para onde os redirecionadores levam também é link desta mensagem: assim "é do próprio remetente?" e "é oficial?" valem para o destino
    const destinosLinks = [...new Set(urls.flatMap(u => u.destinos || []))].slice(0, 60).map(d => inspectUrl(d, false, 1));
    const urlFlagAgg = {};
    urls.forEach(u => u.flags.forEach(fl => {
      // Link de "definir senha"/"minha conta" no mesmo domínio de quem enviou é o normal de e-mail transacional
      if ((fl.label === "Termos de login/validação na URL" || fl.label === "URL muito longa (pode esconder o destino)") && mesmaOrg(u.host)) return;
      const key = fl.label.startsWith("Domínio imitando") ? "url_lookalike" : "url_" + fl.label;
      if (!urlFlagAgg[key]) urlFlagAgg[key] = { id: key, label: key === "url_lookalike" ? "Link com domínio imitando marca conhecida" : "Link: " + fl.label, pts: fl.pts, sev: fl.sev, types: [fl.type], ms: 1, matches: [] };
      urlFlagAgg[key].matches.push(u.host || u.url);
    }));
    Object.values(urlFlagAgg).forEach(s => { s.matches = [...new Set(s.matches)].slice(0, 4); addSignal(s); });
    // Marca citada + link para outro domínio
    const marcasDoAssunto = brandsMentioned.filter(protagonista);
    if (marcasDoAssunto.length && urls.length && signals.some(s => s.id === "cta" || s.id === "credentials")) {
      // Links de app (sng.link, app.link, onelink.me…) são o padrão em e-mail de marketing quando o remetente já é o domínio oficial da marca
      const remetenteOficial = !!senderDomain && marcasDoAssunto.some(b => isOfficialFor(senderDomain, b));
      const off = urls.filter(u => u.host && !marcasDoAssunto.some(b => isOfficialFor(u.host, b)) && !u.lookalike && !PLATAFORMAS.has(registeredDomain(u.host))
        && !(remetenteOficial && LINKS_DE_APP.some(d => u.host === d || u.host.endsWith("." + d)))
        && !REDES_E_LOJAS.some(d => u.host === d || u.host.endsWith("." + d))
        && !((seloMarca || nomeSo) && registeredDomain(u.host) === senderReg)
        // Remetente é o domínio oficial da marca: link para parceiro (plataforma de teste, pagamento) só conta se o link tiver problema grave
        && !(remetenteOficial && !u.flags.some(fl => fl.sev === "critical" || fl.sev === "high")));
      if (off.length) addSignal({ id: "brand_link_mismatch", label: `Fala de ${marcasDoAssunto[0].name}, mas o link leva a outro site`, pts: 18, sev: "high", types: ["website_spoofing", "credential_harvest"], ms: 1, matches: off.map(u => u.host).slice(0, 3) });
    }
    // "Fulano compartilhou X com você", mas quem manda e o link são de um site genérico de "arquivos" que ninguém conhece
    if (/\b(?:compartilhou|enviou)\b[^.\n]{0,80}\b(?:com voce|documento|arquivo|pasta)\b/.test(f) && senderDomain && !provider.free && !isKnownOfficial(senderDomain) && !topRank(senderReg) && urls.some(u => u.host && !u.official && !u.rank)
      && /(?:^|[-.])(?:docs?|documentos?|arquivos?|files?|share|shared|nuvem|cloud|drive|onedoc|portal|viewer)(?:[-.]|$)/.test(senderReg.replace(/\.[^.]+$/, "")))
      addSignal({ id: "fake_share", label: `Documento “compartilhado” por um site de arquivos desconhecido (${senderReg})`, pts: 24, sev: "critical", types: ["credential_harvest", "deceptive"], ms: 1, matches: [senderReg] });
    // "Segue o PDF": o nome do arquivo está escrito no texto, mas o que existe é um link para um site de fora
    const arqNoTexto = body.match(/\b[\w-]{3,80}\.(?:pdf|docx?|xlsx?)\b/i);
    // Remetente verificado pelo Gmail (selo azul) usando um domínio curto com o próprio nome (letterboxd.com -> boxd.it)
    const curtoDaMarca = host => { if (!input.senderVerified || !senderLabel || provider.free || senderLook) return false; const lab = registeredDomain(host).split(".")[0]; return lab.length >= 4 && lab !== senderLabel && senderLabel.includes(lab); };
    const linkDeFora = urls.concat(destinosLinks).find(u => u.host && !u.official && !u.rank && !mesmaOrg(u.host) && !curtoDaMarca(u.host) && !REDES_E_LOJAS.some(d => u.host === d || u.host.endsWith("." + d)) && !PLATAFORMAS.has(registeredDomain(u.host)));
    if (arqNoTexto && linkDeFora)
      addSignal({ id: "fake_attachment", label: `Cita o arquivo “${arqNoTexto[0]}”, mas o que tem é um link para outro site`, pts: 16, sev: "high", types: ["credential_harvest", "attachment"], matches: [arqNoTexto[0], linkDeFora.host] });
    // Nome da marca na frente de outro domínio (twint.qualquercoisa.rest), mesmo para marcas fora da lista
    // Empresa conferida, ou que se apresenta no texto com o nome do próprio domínio, pode dar um subdomínio a cada unidade
    if (senderDomain && !senderLook && !provider.free && !topRank(senderReg) && !isKnownOfficial(senderDomain)) {
      const rotulo = senderDomain.split(".")[0];
      const nomes = fold(addr.display || "").split(/[^a-z0-9]+/).filter(w => w.length >= 4);
      if (senderDomain !== senderReg && nomes.includes(rotulo) && !nomes.some(w => senderReg.includes(w)))
        addSignal({ id: "sender_lookalike", label: `Põe o nome “${rotulo}” na frente de outro domínio (${senderReg})`, pts: 30, sev: "critical", types: ["domain_spoofing", "deceptive"], ms: 3, matches: [senderDomain, `o domínio real é ${senderReg}`] });
    }
    if (urls.length >= 1 && body.split(/\s+/).length < 45 && signals.some(s => ["cta", "credentials", "threat", "account_alert", "mailbox"].includes(s.id))) {
      addSignal({ id: "short_link", label: "Mensagem curta cujo objetivo é levar você a um link", pts: 8, sev: "med", types: ["https_phishing"], matches: [] });
    }
    // Texto do link mostra um endereço, mas o destino real é outro (só disponível com .eml/HTML)
    const anchorMis = anchors.filter(a => {
      const shown = (String(a.text || "").slice(0, 500).normalize("NFKC").replace(/[。｡]/g, ".").match(/(?<![a-z0-9-])(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)/i) || [])[1];
      if (!shown || !/\.[a-z]{2,}/i.test(shown)) return false;
      let real = ""; try { real = new URL(/^https?:/i.test(a.href) ? a.href : "http://" + a.href).hostname; } catch { return false; }
      const rs = registeredDomain(shown.toLowerCase()), rr = registeredDomain(real.toLowerCase());
      // "enviada para voce@gmail.com" com link do próprio remetente: é o endereço de quem recebe, não um site
      if (rs !== rr && mesmaOrg(real) && Object.hasOwn(K.FREE_PROVIDERS || {}, rs) && /@\s*[a-z0-9.-]+/i.test(String(a.text || ""))) return false;
      // rastreador de cliques do próprio remetente levando ao site da mesma marca (gupy.io -> email.gupy.com.br)
      if (rs !== rr && mesmaOrg(real) && rs.split(".")[0] === rr.split(".")[0]) return false;
      // Contador de cliques: o endereço do próprio remetente ou o da ferramenta de envio. Quando o destino está escrito dentro do link, é ele que vale
      const dono = d => (K.BRANDS.find(b => isOfficialFor(d, b)) || {}).name || ([...CONFERIDOS].find(x => x[1].some(o => hostEh(d, o))) || [])[0], dentro = desembrulharUma(a.href), fim = dentro && !dentro.opaco ? hostDe(dentro.url) : "";
      if (fim && (registeredDomain(fim) === rs || !provider.free && !senderLook && registeredDomain(fim) === senderReg)) return false;
      const m1 = dono(shown.toLowerCase()), m2 = dono(real.toLowerCase());
      if (m1 && m1 === m2 || rs === senderReg && isKnownOfficial(senderDomain) && isKnownOfficial(real.toLowerCase()) && !PLATAFORMAS.has(rr)) return false; // dois endereços oficiais da mesma empresa
      const nomeA = rs.split(".")[0], nomeB = senderReg.split(".")[0],
        // Mostra "banco.example" e quem escreve é "banco-seguro.example": o nome copiado é justamente a prova contra ele
        copiaONome = nomeA.length >= 5 && nomeA !== nomeB && nomeB.includes(nomeA) && !isKnownOfficial(senderDomain), doRemetente = !copiaONome && !!senderReg && !provider.free && !senderLook && rr === senderReg, contador = !fim && ehRastreio(real);
      // Só acusa quando o texto mostra o endereço de uma marca que não é quem escreve. Botão de WhatsApp ou rede social passando pelo contador é o normal
      // c.gle é do Google (a terminação .gle inteira é dele): em e-mail do Google, é o contador da própria casa
      if (hostEh(real.toLowerCase(), "c.gle") && registeredDomain(senderDomain) === "google.com") return false;
      if (doRemetente || contador) return !!(isKnownOfficial(shown.toLowerCase()) || topRank(rs)) && rs !== senderReg && !(m1 && m1 === dono(senderDomain)) && !/^(?:wa\.me|api\.whatsapp\.com)$/i.test(shown.replace(/^www\./i, ""));
      return rs !== rr;
    });
    if (anchorMis.length) addSignal({ id: "anchor_mismatch", label: "O texto do link mostra um site, mas o destino real é outro", pts: 24, sev: "critical", types: ["website_spoofing", "deceptive"], ms: 1, matches: anchorMis.slice(0, 3).map(a => a.text.slice(0, 40) + " → " + a.href.slice(0, 60)) });
    // Pix: fala em nome de empresa ou órgão, mas a chave é de pessoa. Só o nome diferente não conta (MEI e intermediadoras)
    pix.forEach(x => {
      const marca = brandsMentioned.filter(b => !REDE_SOCIAL.test(b.name)).find(protagonista);
      const pessoal = ["CPF", "celular"].includes(x.tipo) || (x.tipo === "e-mail" && (K.FREE_PROVIDERS || {})[registeredDomain(x.chave.split("@").pop().toLowerCase())]);
      if (marca && pessoal) addSignal({ id: "pix_pessoa", label: `Fala em nome de ${marca.name}, mas o Pix vai para uma pessoa (chave ${x.tipo})`, pts: 30, sev: "critical", types: ["deceptive", "social_engineering"], matches: [x.nome || x.tipo] });
    });
    // O que só o arquivo original (.eml) mostra
    const eml = Object.assign({}, input.eml, colado.formSenha && !(input.eml || {}).formSenha ? { formSenha: colado.formSenha } : null);
    if (eml.partesDiferentes) addSignal({ id: "partes_diferentes", label: "O e-mail traz duas versões diferentes: uma para os filtros e outra para você", pts: 14, sev: "high", types: ["deceptive"], matches: [] });
    if (eml.formSenha) addSignal({ id: "form_email", label: "Formulário pedindo senha dentro do próprio e-mail", pts: 30, sev: "critical", types: ["credential_harvest"], ms: 2, matches: [eml.formSenha === true ? "" : String(eml.formSenha).slice(0, 80)].filter(Boolean) });
    (input.attachments || []).forEach(n => {
      n = String(n);
      if (/[\u202d\u202e]/.test(n)) addSignal({ id: "anexo_invertido", label: "Nome do anexo com letras invertidas para esconder o tipo verdadeiro", pts: 32, sev: "critical", types: ["attachment"], matches: [n.replace(/[\u202a-\u202e]/g, "⟲").slice(0, 60)] });
      else if (/\.(?:exe|scr|com|pif|cpl|bat|cmd|ps1|vbs|vbe|jse?|wsf|hta|msi|msix|appx|jar|jnlp|lnk|url|scf|rdp|xll|iso|img|vhdx?|wim|chm|apk|library-ms|search-ms|xla|xlam|ppa|ppam|xlsb|iqy|slk|msc|reg|inf|vsto|application|appinstaller|settingcontent-ms|desktop|command|dmg|pkg)$/i.test(n.trim())) addSignal({ id: "anexo_programa", label: "Anexo que roda programa ou abre acesso ao aparelho (documento de verdade não vem assim)", pts: 24, sev: "critical", types: ["attachment"], matches: [n.slice(0, 60)] });
    });
    (eml.alertasAnexo || []).forEach(a => addSignal({ id: "anexo_escondido", label: "Anexo monta uma página, um login ou um arquivo escondido quando é aberto", pts: 30, sev: "critical", types: ["attachment", "credential_harvest"], matches: [`${a.nome}: ${a.motivo}`.slice(0, 90)] }));
    // Link de "código de dispositivo" + um código pronto: digitar ali entrega a conta a quem gerou o código
    const linkDisp = urls.find(u => /(?:^|\.)microsoft\.com\/(?:devicelogin|link)\b|aka\.ms\/devicelogin|login\.microsoftonline\.com\/[^\s]*deviceauth|google\.com\/device\b/i.test(u.url));
    if (linkDisp && /\b(?=[A-Z0-9-]{0,40}\d)(?=[A-Z0-9-]{0,40}[A-Z])[A-Z0-9]{4}-?[A-Z0-9]{4,5}\b/.test(semPix.replace(/https?:\/\/\S+/g, " ")) && !(senderDomain && isOfficialFor(senderDomain, { domains: ["microsoft.com", "google.com"] })))
      addSignal({ id: "codigo_dispositivo", label: "Traz um código pronto para digitar na página de dispositivos: isso liga o aparelho de outra pessoa à sua conta", pts: 48, sev: "critical", types: ["codigo_dispositivo", "credential_harvest"], ms: 1, matches: [linkDisp.host] });
    if (input.qrUrls && input.qrUrls.some(u => !/^000201/.test(u))) addSignal({ id: "qr_found", label: "QR Code encontrado na imagem", pts: 12, sev: "high", types: ["quishing"], matches: input.qrUrls.filter(u => !/^000201/.test(u)).slice(0, 2) });

    // 6) Callback (TOAD): o e-mail manda VOCÊ ligar ou chamar no WhatsApp num número dele, com um pretexto
    //    (cobrança, compra não reconhecida, bloqueio, recado de voz, protocolo). O golpe acontece na ligação.
    //    Telefone solto na assinatura ou no rodapé ("SAC: 0800…", "Tel. (11)…") não é pedido: sem verbo dirigido
    //    a quem lê, na mesma frase do número, não conta.
    const phoneRe = /(0800[\s.-]?\d{3}[\s.-]?\d{4}|\b(?:400\d|4020|4062|3003|3004)[\s-]\d{4}\b|\(?\+?\d{0,3}\)?\s?\(?\d{2}\)?\s?9?\d{4}[\s.-]?\d{4}|(?<![\d-])(?:1[\s.-])?\(?[2-9]\d{2}\)?[\s.-]\d{3}[\s.-]\d{4}(?![\d-])|\+1[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4})/;
    // Números dentro de links não são telefone; SAC/Ouvidoria em e-mail do domínio oficial é obrigação legal, não golpe
    const phone = semPix.replace(/https?:\/\/\S+/g, " ").match(phoneRe);
    const remOficialCb = !!(senderDomain && !senderLook && !provider.free && (K.BRANDS.some(b => isOfficialFor(senderDomain, b)) || isKnownOfficial(senderDomain)));
    const CB_PEDE = /\b(?:ligue|liguem|ligar para|telefone para(?! (?:contato|atendimento|duvidas|recados|informac\w*))|telefonar|telefone agora|retorne|retornar|chame|chamar|fale (?:com|conosco)|entre em contato|contate|responda (?:pelo|no|via) (?:whatsapp|zap)|mande (?:uma )?mensagem|call|dial|phone|text us|contact us|llam[ae])\b/;
    // "protocolo" e "suporte" sozinhos são de chamado de atendimento comum: só contam junto de outro pretexto
    const CB_PRETEXTO = /\b(?:cobranc\w*|cobrad[ao]s?|debitad[ao]s?|bloque\w*|nao (?:reconhece|reconhecid\w*|foi voce)|suspeit\w*|clonad[ao]s?|fraude|mensage[nm] de voz|recado|caixa postal|antivirus|licenca|assinatura (?:foi )?renovad[ao]|renovad[ao] automaticamente|renovacao automatica|estorno|reembolso|renewed|refund|unauthorized|subscription|(?:did not|didn.?t) (?:authorize|make|recognize)|not you|wasn.?t you|auto-?debit|no (?:fuiste|reconoces)|was accessed|to (?:block|cancel|stop|secure|dispute) (?:it|this|the|your))\b/;
    // "nunca ligue para números de e-mail" é conselho, não pedido; "se precisar, ligue para o SAC" / "dúvidas? ligue" / "em caso de emergência, ligue" é cortesia
    const cbNegado = t => /\b(?:nao|nunca|jamais|nem)\s+(?:(?!reconhece|reconheceu|reconhecer|foi|fez|autorizou|solicitou|realizou|comprou|pediu)\w+\s+)?$/.test(t);
    const cbCortesia = t => /\b(?:se precisar|caso precise|se tiver (?:alguma )?duvida|em caso de (?:duvidas?|emergencia)|emergencias?|qualquer duvida|duvidas|para mais informacoes)\b[^.\n]{0,20}$/.test(t);
    // Relato de golpe ("golpistas mandam e-mails e pedem para você ligar"): descreve o pedido de outra pessoa, não pede nada
    const cbRelato = t => /\b(?:pedem|pedindo|dizem|dizendo|mandam|mandando|orientam|instruem|solicitam)\s+(?:para|pra|que)\s+(?:(?:voce|vc|a vitima|as pessoas|o cliente)\s+)?$/.test(t)
      || /\b(?:golpistas?|criminosos?|fraudadores?|bandidos?)\b[^.\n]{0,300}\b(?:pedem|dizem|mandam|orientam|enviam|fingem|ligam|usam)\b/.test(t);
    // "Se não reconhece esta compra, ligue para a central": aviso de compra de banco. Só é cortesia sem link, sem pressa
    // na frase e sem outro sinal de risco já aceso; o golpe do callback costuma vir com "ligue agora" e outros sinais.
    const cbRiscoAntes = signals.some(s => (s.id !== "account_alert" && (s.sev === "high" || s.sev === "critical")) || ["urgency", "threat"].includes(s.id));
    const cbCompra = (t, frase) => !urls.length && !cbRiscoAntes && !/\b(?:agora|imediatamente|urgente|urgencia|ainda hoje|hoje mesmo|em ate \d+)\b/.test(frase)
      && /\b(?:se (?:voce )?nao reconhece(?:r)? (?:esta |essa |a )?(?:compra|transacao|cobranca|operacao)|em caso de (?:compra|transacao|operacao) nao reconhecida)\b[^.\n]{0,20}$/.test(t);
    const cbNaoConta = (t, frase) => cbNegado(t) || cbCortesia(t) || cbRelato(t) || cbCompra(t, frase);
    const waLink = f.match(/(?:https?:\/\/)?(?:wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\/\S+/);
    if ((phone || waLink) && !remOficialCb && CB_PRETEXTO.test(f)) {
      const fSemLink = f.replace(/https?:\/\/\S+/g, m => " ".repeat(m.length)), reTel = new RegExp(phoneRe.source, "g");
      let m, trecho = null;
      while (phone && !trecho && (m = reTel.exec(fSemLink))) {
        // a frase do número, antes dele ("ligue para 0800…") ou logo depois, até a linha seguinte ("0800 591 2207\nLigue agora para bloquear")
        const antes = fSemLink.slice(Math.max(0, m.index - 120), m.index).split(/[.!?\n]/).pop();
        const depois = fSemLink.slice(m.index + m[0].length, m.index + m[0].length + 80).split(/[.!?]/)[0].split("\n").slice(0, 2).join(" ");
        const pa = antes.match(CB_PEDE), pd = depois.match(CB_PEDE);
        const frase = antes + " " + depois;
        if ((pa && !cbNaoConta(antes.slice(0, pa.index), frase)) || (!pa && pd && !cbNaoConta(depois.slice(0, pd.index), frase) && !cbRelato(antes)))
          trecho = content.slice(m.index - (pa ? antes.length - pa.index : 0), m.index + m[0].length).replace(/\s+/g, " ").trim();
      }
      // Link do WhatsApp (wa.me/55…) no lugar do número, com o mesmo pedido na frase ("chame nosso atendimento: wa.me/…")
      if (!trecho && waLink) {
        const antes = f.slice(Math.max(0, waLink.index - 120), waLink.index).split(/[.!?\n]/).pop(), pa = antes.match(CB_PEDE);
        if (pa && !cbNaoConta(antes.slice(0, pa.index), antes)) trecho = content.slice(waLink.index - (antes.length - pa.index), waLink.index + waLink[0].length).replace(/\s+/g, " ").trim();
      }
      // SMS de compra do banco ("compra aprovada, final 4821… não reconhece? ligue 4004-…"): o banco manda assim e o golpista copia. Sem pressa, link nem
      // pedido junto, é dúvida, não alarme: o conselho é ligar para o número do verso do cartão
      const smsCompra = trecho && !urls.length && !waLink && !cbRiscoAntes && f.length < 260 && /\bcompra\b[^\n]{0,40}\baprovada\b/.test(f) && /\bfinal \d{4}\b/.test(f) && /\bnao reconhece\w*\?? (?:ligue|ligar)(?: para)? (?:4\d{3}|300\d)[ -]?\d{4}\b/.test(f)
        && !/\b(?:agora|imediat\w+|urgent\w*|hoje|senha|codigo|token|cancel\w*|estorn\w*|central de|analise|pendente|bloque\w*|whats\w*|0800)\b/.test(f);
      if (smsCompra) addSignal({ id: "callback_banco", label: "Traz um telefone para ligar: o banco manda assim, mas golpista copia. Ligue só para o número do verso do seu cartão", pts: 14, sev: "med", types: ["callback"], matches: [trecho.slice(0, 120)] });
      else if (trecho) addSignal({ id: "callback", label: urls.length ? "Pede para ligar ou chamar no WhatsApp num número do próprio e-mail (golpe por telefone)" : "Sem link, mas pede para ligar ou chamar no WhatsApp num número do e-mail (golpe por telefone, o callback)", pts: urls.length ? 14 : 20, sev: "high", types: ["callback", "vishing"], matches: [trecho.slice(0, 120)] });
    }

    // 7) Cabeçalhos técnicos
    const headerInfo = { present: !!headersRaw, from: senderEmail, returnPath: "", replyTo: "", messageId: "", recipients: 0, received: [], entregou: null, auth: {}, authDom: { spf: null, dkim: null, dmarc: null }, alinhado: null, listUnsub: false, notaAlinhamento: null };
    let pendNA = null;
    if (headersRaw) {
      // O provedor já classificou? Só pode AUMENTAR o risco: quem envia consegue escrever um "tudo limpo" falso
      const ffo = (headers["x-forefront-antispam-report"] || [""])[0], cat = ((ffo.match(/\bCAT:([A-Z]+)/i) || [])[1] || "").toUpperCase();
      if (/^(?:HPHI?SH|PHSH|MALW|SPOOF|BIMP|DIMP|UIMP|GIMP)$/.test(cat)) addSignal({ id: "provedor_phishing", label: "A Microsoft já classificou este e-mail como phishing, vírus ou falsificação", pts: 24, sev: "high", types: ["deceptive"], matches: ["CAT:" + cat] });
      else if (/\bSFV:SPM\b/i.test(ffo) || /^\s*yes\b/i.test((headers["x-spam-flag"] || headers["x-spam-status"] || [""])[0])) addSignal({ id: "provedor_spam", label: "O provedor de e-mail marcou esta mensagem como spam", pts: 5, sev: "low", types: ["deceptive"], matches: ["spam"] });
      if ((headers["from"] || []).length > 1) addSignal({ id: "dois_remetentes", label: "O cabeçalho tem dois remetentes: cada programa pode mostrar um diferente", pts: 20, sev: "high", types: ["domain_spoofing"], matches: headers["from"].slice(0, 2) });
      // "RE:" sem conversa antes: resposta de verdade aponta para a mensagem original
      if (/^\s*(?:re|res)\s*:/i.test(subject) && headers["received"] && headers["message-id"] && !headers["in-reply-to"] && !headers["references"]) {
        const forte = signals.some(s => ["bank_change", "bec", "financial", "credentials", "attachment", "risky_file", "cta"].includes(s.id));
        addSignal({ id: "resposta_sem_conversa", label: "Assunto começa com “RE:”, mas não responde a nenhuma conversa", pts: forte ? 14 : 5, sev: forte ? "med" : "low", types: ["deceptive"], matches: [subject.slice(0, 50)] });
      }
      // Só vale o Authentication-Results de CIMA: foi o servidor que entregou a você que escreveu. Os de baixo
      // podem ter vindo prontos de quem enviou (um "dmarc=pass" forjado). ARC acima dele (ou sem A-R) é lido como antes.
      const nomesLinhas = linhasCabecalho(headersRaw).map(l => ((l.match(/^([A-Za-z0-9_-]{2,40}):/) || [])[1] || "").toLowerCase());
      const posAR = nomesLinhas.indexOf("authentication-results");
      // Quem recebeu o e-mail por último: o "by" do Received de cima. Os de baixo podem ter vindo escritos por quem enviou
      const recebeu = (headers["received"] || []).slice(0, MAX_RECEBIDO).map(x => ((x.slice(0, 1000).match(/\bby\s+([a-z0-9-]+(?:\.[a-z0-9-]+)+)/i) || [])[1] || "").toLowerCase());
      // Só o de cima foi escrito por quem recebeu. Se ele não traz um domínio (rede interna), não se desce para o de baixo: não há como conferir.
      // Exceção: o Gmail põe por cima uma linha interna "by 2002:a05:…"
      const topoGoogle = /\bby\s+2002:a05:/i.test((headers["received"] || [""])[0].slice(0, 1000)), topo = topoGoogle ? recebeu.find(Boolean) || "" : recebeu[0] || "";
      const donoCaixa = /^[\d.]+$|\.(?:local|internal|localdomain|lan|corp|home|intranet)$/.test(topo) || (topoGoogle && !/(?:^|\.)google\.com$/.test(topo)) ? "" : registeredDomain(topo);
      const recebeuAqui = quem => { const q = registeredDomain(String(quem).toLowerCase()); return !!donoCaixa && (q === donoCaixa || (/^(?:microsoft|outlook|office365)\.com$/.test(q) && /^(?:microsoft|outlook|office365)\.com$/.test(donoCaixa))); };
      const arTodos = headers["authentication-results"] || [];
      // ARC só vale se quem assina é quem recebeu: qualquer pessoa escreve um "ARC … dmarc=pass" antes de enviar.
      // (Sem nenhum Received é cabeçalho colado pela metade: e-mail entregue sempre tem pelo menos um)
      const quemAssina = t => ((t || "").trim().match(/^(?:i=\d+\s*;\s*)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)\s*(?:(?<=\s)\d+\s*)?;/i) || [])[1] || "";
      const arcLidos = (headers["arc-authentication-results"] || []).filter(x => !headers["received"] || recebeuAqui(quemAssina(x))).slice(0, posAR < 0 ? undefined : nomesLinhas.slice(0, posAR).filter(k => k === "arc-authentication-results").length);
      // Received-SPF: só o de cima, só se estiver acima do A-R de cima (ou sem A-R), e só a primeira palavra (resultado do SPF).
      // Nunca se lê dkim=/dmarc= dele: quem envia pode escrever um Received-SPF falso com "dmarc=pass" dentro.
      const posRS = nomesLinhas.indexOf("received-spf");
      const rsTopo = posRS >= 0 && (posAR < 0 || posRS < posAR) ? ((headers["received-spf"] || [""])[0].trim().split(/[\s;(]/)[0].toLowerCase() || null) : null;
      // O endereço de envio e os comentários são escolhidos por quem envia: "dmarc=pass@golpe.com" não pode ser lido como resultado
      const semComentario = t => { for (let k = 0; k < 5; k++) t = t.replace(/\([^()]*\)/g, " "); return t.replace(/"[^"]*"/g, "x"); };
      const authText = semComentario(fold([].concat(arTodos.slice(0, 1), arcLidos).join(" ; ")));
      const pick = (k) => { const m = authText.match(new RegExp("(?:^|[;\\s])" + k + "\\s*=\\s*(\\w+)")); return m ? m[1] : null; };
      headerInfo.auth = { spf: pick("spf") || (/^(?:pass|fail|softfail|neutral|none|permerror|temperror)$/.test(rsTopo || "") ? rsTopo : null), dkim: pick("dkim"), dmarc: pick("dmarc") };
      // Domínios citados na autenticação (smtp.mailfrom=, header.d=, header.from=)
      const domDe = (k) => { const m = authText.match(new RegExp(k + "\\s*=\\s*<?(?:[^\\s;<>@]{0,320}@)?([a-z0-9][a-z0-9.-]{0,252}\\.[a-z]{2,})")); return m ? registeredDomain(m[1]) : null; };
      headerInfo.authDom = { spf: domDe("smtp\\.mailfrom"), dkim: domDe("header\\.d"), dmarc: domDe("header\\.from") };
      const passou = v => !!v && /^pass$/.test(v);
      // Quem assinou o resultado precisa ter recebido o e-mail (aparece num "Received: … by"). Senão, o "pass" pode ter sido escrito
      // por quem enviou: deixa de contar a favor. As falhas continuam valendo.
      const assinante = quemAssina(arTodos[0]);
      // O iCloud escreve "by" com nome sem ponto (p00-icloudmta…): só aí a assinatura dele é aceita sem esse par. O Outlook não assina
      const semPar = assinante ? !recebeuAqui(assinante) && !(/(?:^|\.)(?:icloud|me|apple)\.com$/i.test(assinante) && /\bby\s+[^\s;]{0,80}(?:icloud|\.me\.com|apple)/i.test((headers["received"] || [""])[0].slice(0, 1000)))
        : !!arTodos.length && !/^(?:microsoft|outlook|office365)\.com$/.test(donoCaixa);
      const dmarcDeOutro = passou(headerInfo.auth.dmarc) && headerInfo.authDom.dmarc && senderReg && headerInfo.authDom.dmarc !== senderReg;
      if (((donoCaixa || headers["received"]) && semPar) || dmarcDeOutro) {
        const a = headerInfo.auth; headerInfo.naoConferido = true;
        ["spf", "dkim", "dmarc"].forEach(k => { if (passou(a[k])) a[k] = null; });
      }
      const temAuth = !!(headerInfo.auth.spf || headerInfo.auth.dkim || headerInfo.auth.dmarc);
      let passEstranho = false;
      if (temAuth && senderReg) {
        if (passou(headerInfo.auth.dmarc)) headerInfo.alinhado = true;
        else {
          const passes = [["spf", headerInfo.auth.spf], ["dkim", headerInfo.auth.dkim]].filter(([, v]) => passou(v));
          if (passes.some(([k]) => headerInfo.authDom[k] === senderReg)) headerInfo.alinhado = true;
          else if (passes.some(([k]) => headerInfo.authDom[k])) { headerInfo.alinhado = false; passEstranho = true; }
          else if (passes.length === 0 && (headerInfo.auth.spf || headerInfo.auth.dkim)) headerInfo.alinhado = false;
          // pass sem domínio citado: não dá para afirmar nada (continua null)
        }
      }
      const failed = Object.entries(headerInfo.auth).filter(([, v]) => v && /fail|softfail|none|permerror|temperror/.test(v) && !/^pass$/.test(v));
      // softfail é "provavelmente não autorizado", não reprovação: sozinho é nota leve. Só pesa como falha quando o DMARC também falhou
      const dmarcFalhou = /^(?:fail|permerror)$/.test(headerInfo.auth.dmarc || "");
      // softfail sem DKIM nem DMARC passando (domínio exato falsificado, sem nada que o confirme) também pesa como falha
      // DKIM só confirma quando assina pelo domínio do remetente (header.d= alinhado); assinatura de outro domínio qualquer um faz
      const dkimAlinhado = passou(headerInfo.auth.dkim) && !!senderReg && headerInfo.authDom.dkim === senderReg;
      const nadaConfirma = !dkimAlinhado && !passou(headerInfo.auth.dmarc);
      const hard = failed.filter(([, v]) => /fail|permerror/.test(v) && v !== "none" && (v !== "softfail" || dmarcFalhou || nadaConfirma));
      // DMARC passou com DKIM/SPF alinhado ao remetente: uma falha isolada de SPF (ex.: sistema interno) não derruba a autenticação do "De"
      const dmarcOk = passou(headerInfo.auth.dmarc) && headerInfo.alinhado === true;
      if (failed.length) {
        addSignal({ id: "auth_fail", label: "Autenticação do remetente falhou (" + failed.map(([k, v]) => k.toUpperCase() + "=" + v).join(", ") + ")" + (dmarcOk ? ", mas o DMARC passou alinhado ao remetente" : !hard.length && failed.some(([, v]) => v === "softfail") ? " — softfail é um aviso leve, não uma reprovação" : ""), pts: dmarcOk ? 8 : hard.length ? 22 + 6 * (hard.length - 1) : 8, sev: dmarcOk ? "med" : hard.length ? "critical" : "med", types: ["domain_spoofing"], ms: 3, matches: failed.map(([k, v]) => k + "=" + v) });
      }
      // Outros Authentication-Results (abaixo do de cima) dizendo "pass" onde o de cima não passou: não contam, mas ficam registrados
      const extras = arTodos.slice(1).map(fold);
      const melhorAbaixo = ["spf", "dkim", "dmarc"].filter(k => !passou(headerInfo.auth[k]) && extras.some(t => { const m = t.match(new RegExp("\\b" + k + "\\s*=\\s*(\\w+)")); return m && passou(m[1]); }));
      if (melhorAbaixo.length) {
        addSignal({ id: "auth_extra", label: "Há resultados de autenticação extras, provavelmente colocados pelo remetente (só vale o do servidor que entregou)", pts: 8, sev: "med", types: ["domain_spoofing"], ms: 3, matches: melhorAbaixo.map(k => k + "=pass (linha de baixo)") });
      }
      // Passou em SPF/DKIM, mas em nome de OUTRO domínio e sem DMARC que ligue ao remetente: o "De" não foi autenticado
      // Com DMARC falho, auth_fail já conta essa falha: não soma de novo como "não alinhado"
      if (headerInfo.alinhado === false && passEstranho && !passou(headerInfo.auth.dmarc) && !/fail|permerror/.test(headerInfo.auth.dmarc || "")) {
        const o = [...new Set(["spf", "dkim"].map(k => headerInfo.authDom[k]).filter(d => d && d !== senderReg))];
        const semDmarc = !headerInfo.auth.dmarc || headerInfo.auth.dmarc === "none";
        const servico = o.some(d => ESP_ENVIO.some(e => d === e || d.endsWith("." + e)));
        const listUn = !!(headers["list-unsubscribe"] && headers["list-unsubscribe"].length);
        pendNA = { o, semDmarc, servico, listUn };
      }
      const rt = parseAddress((headers["reply-to"] || [""])[0]).email;
      const rp = parseAddress((headers["return-path"] || [""])[0]).email;
      headerInfo.replyTo = rt; headerInfo.returnPath = rp;
      headerInfo.messageId = ((headers["message-id"] || [""])[0] || "").replace(/^<|>$/g, "");
      headerInfo.listUnsub = !!(headers["list-unsubscribe"] && headers["list-unsubscribe"].length);
      if (rt && senderReg && registeredDomain(rt.split("@").pop()) !== senderReg) {
        const gratis = !!(K.FREE_PROVIDERS || {})[registeredDomain(rt.split("@").pop())];
        addSignal({ id: "reply_to", label: gratis ? "Resposta vai para um e-mail gratuito (Reply-To de provedor pessoal diferente do remetente)" : "Resposta vai para outro endereço (Reply-To diferente do remetente)", pts: gratis ? 24 : 18, sev: "high", types: ["bec", "domain_spoofing"], ms: 7, matches: [rt] });
      }
      if (rp && senderReg && registeredDomain(rp.split("@").pop()) !== senderReg) {
        addSignal({ id: "return_path", label: "Return-Path de outro domínio (comum em serviços de envio, mas vale conferir)", pts: 4, sev: "low", types: ["domain_spoofing"], matches: [rp] });
      }
      const toAll = [].concat(headers["to"] || [], headers["cc"] || []).join(",");
      const rec = toAll.match(/@/g);
      headerInfo.recipients = rec ? rec.length : 0;
      // Caminho do e-mail: "from X (ip) by Y", mais antiga primeiro
      const ipRe = /\[?((?:\d{1,3}\.){3}\d{1,3}|[0-9a-f]{0,4}(?::[0-9a-f]{0,4}){2,7})\]?/i;
      const interno = (por) => !por || /(^|\.)(local|internal|localhost|lan)$/i.test(por) || /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.)/.test(por);
      const rcv = (headers["received"] || []).slice(0, MAX_RECEBIDO).map(l => {
        l = l.slice(0, 1000);
        const m = l.match(/\bfrom\s+(\S+)\s{0,20}(\([^)]{0,1000}\))?[\s\S]{0,500}?\bby\s+(\S+)/i);
        if (!m) return null;
        const ipm = m[2] ? m[2].match(ipRe) : null;
        return { de: m[1].replace(/[;,]$/, ""), ip: ipm ? ipm[1] : null, por: m[3].replace(/[;,]$/, "") };
      }).filter(Boolean);
      const entreg = rcv.find(x => !interno(x.por));
      headerInfo.entregou = entreg ? { de: entreg.de, ip: entreg.ip } : null;
      headerInfo.received = rcv.slice().reverse();
      // Falsificação do próprio domínio: o "De" e o "Para" são do mesmo domínio e a autenticação falhou
      const toRegs = emailsEm(toAll).map(e => registeredDomain(e.split("@").pop().toLowerCase()));
      const forte = ["spf", "dmarc"].filter(k => headerInfo.auth[k] && /fail|permerror/.test(headerInfo.auth[k]) && !/softfail/.test(headerInfo.auth[k]));
      // Lista de discussão ou encaminhador (List-Id/List-Unsubscribe e SPF/DKIM passou em nome de outro domínio) quebra o DMARC sem ser golpe
      const viaLista = !!((headers["list-id"] || []).length || (headers["list-unsubscribe"] || []).length)
        && ["spf", "dkim"].some(k => passou(headerInfo.auth[k]) && ehHostLista(headerInfo.authDom[k]));
      if (senderReg && !provider.free && toRegs.includes(senderReg) && forte.length && !passou(headerInfo.auth.dmarc) && headerInfo.alinhado !== true && !viaLista) {
        // A mesma falha já entrou em auth_fail: aqui ela vira a explicação, e auth_fail fica só como registro
        const af = signals.find(x => x.id === "auth_fail");
        if (af) { af.pts = Math.min(af.pts, 8); af.sev = "med"; }
        addSignal({ id: "self_spoof", label: `O e-mail finge vir do SEU próprio domínio (${senderReg}) e a verificação falhou — alguém de fora se passando por colega`, pts: 28, sev: "critical", types: ["domain_spoofing", "bec"], ms: 3, matches: [senderReg, ...forte.map(k => k + "=" + headerInfo.auth[k])] });
      } else if (senderReg && !provider.free && toRegs.includes(senderReg) && forte.length && viaLista) {
        // Colega escrevendo para uma lista do próprio domínio: a lista reenvia em nome dela e o DMARC quebra. Fica registrado, sem peso de golpe
        const af = signals.find(x => x.id === "auth_fail");
        if (af) { af.pts = Math.min(af.pts, 8); af.sev = "med"; af.label += " — comum quando o e-mail passa por lista de discussão ou encaminhamento"; }
      }
      // E-mail da vítima dentro do link (pré-preenche o formulário de login falso)
      const alvoEmails = [...new Set(emailsEm(toAll).map(e => e.toLowerCase()))].slice(0, 300);
      headerInfo._alvos = alvoEmails;
    }
    // Nome de exibição com cargo de autoridade (ou que se diz da empresa do destinatário) vindo de provedor gratuito ou de domínio parecido com o do destinatário
    {
      const toD = ([].concat(headers["to"] || []).join(",").match(/@([\p{L}\p{N}.-]+\.[\p{L}]{2,})/u) || [])[1];
      const toReg = toD ? registeredDomain(toD.toLowerCase()) : "";
      const rotulo = toReg ? toReg.split(".")[0] : "";
      const alta = foldDisplay.match(/\b(diretor(?:a)?|diretoria|ceo|cfo|presidente|suporte ti|rh da empresa|ti da empresa)\b/);
      const papel = /\b(financeiro|financeira|rh|ti|suporte|seguranca|diretoria|diretor|presidente|ceo|cfo)\b/.test(foldDisplay);
      const daEmpresa = !!(rotulo.length >= 4 && papel && foldDisplay.replace(/[^a-z0-9]/g, "").includes(rotulo.replace(/-/g, "")));
      const sl = senderReg ? senderReg.split(".")[0].replace(/-/g, "") : "", rl = rotulo.replace(/-/g, "");
      const parecidoComDestino = !!(toReg && senderReg && toReg !== senderReg && rl.length >= 5 && sl.length >= 5 && (sl.includes(rl) || rl.includes(sl) || (Math.abs(sl.length - rl.length) <= 1 && sl[0] === rl[0] && [...sl].filter((c, i) => c !== rl[i]).length <= 2)));
      if ((alta || daEmpresa) && (provider.free || parecidoComDestino)) addSignal({ id: "authority_name", label: `Nome de exibição com cargo/área (“${addr.display}”) mas o e-mail vem de ${provider.free ? "provedor gratuito" : "um domínio parecido com o da sua empresa"} (${senderReg})`, pts: 8, sev: "med", types: ["bec", "deceptive"], ms: 7, matches: [addr.display] });
    }
    // victim_in_url: depende dos links (urls) e do destinatário
    if (headerInfo._alvos && headerInfo._alvos.length) {
      const hit = [];
      // Autenticação alinhada NÃO prova que o domínio é legítimo (golpista autentica o domínio que registra): só se isenta link de descadastro/preferências
      const desc = (headers["list-unsubscribe"] || []).join(" ").match(/(?<![a-z0-9-])[a-z0-9][a-z0-9-]{0,62}(?:\.[a-z0-9-]{1,63})+/gi) || [];
      const propriosRegs = new Set([senderReg, ...desc.map(d => registeredDomain(d.toLowerCase()))].filter(Boolean));
      const ehDescadastro = u => /descadastr|unsubscribe|opt-?out|preferenc|\/sair\b|cancelar-?inscricao/i.test((u.url || "").replace(/^https?:\/\/[^/?#]*/i, "").split(/[?#]/)[0]);
      urls.forEach(u => {
        if (u.official || (u.reg && propriosRegs.has(u.reg) && ehDescadastro(u))) return;
        let q = ""; try { q = decodeURIComponent(((u.url || "").split("?")[1] || "").replace(/\+/g, " ")); } catch { q = ((u.url || "").split("?")[1] || ""); }
        const ql = q.toLowerCase();
        headerInfo._alvos.forEach(a => { if (ql.includes(a)) hit.push(a); });
      });
      if (hit.length) addSignal({ id: "victim_in_url", label: "O link já traz o SEU e-mail embutido (golpe usa isso para preencher a página falsa de login)", pts: 12, sev: "high", types: ["credential_harvest", "deceptive"], ms: 1, matches: [...new Set(hit)].slice(0, 2) });
    }
    delete headerInfo._alvos;
    // Decide só agora, com reply_to, victim_in_url e os demais sinais já no conjunto
    if (pendNA) {
      const { o, semDmarc, servico, listUn } = pendNA;
      const outroRisco = signals.some(x => x.id !== "auth_fail" && (x.sev === "high" || x.sev === "critical"));
      if (!outroRisco || (semDmarc && (listUn || servico))) {
        headerInfo.notaAlinhamento = `A verificação passou em nome de ${o.join(", ")}, não de ${senderReg}. É comum em envio em massa por serviço de e-mail; sem outro sinal de golpe, não pesa.`;
      } else {
        addSignal({ id: "dmarc_unaligned", label: `O remetente (${senderReg}) não foi autenticado: a verificação passou em nome de outro domínio (${o.join(", ")})`, pts: 14, sev: "high", types: ["domain_spoofing"], ms: 3, matches: o });
      }
    }
    // Conversa sequestrada: "RE:/ENC:/FW:" de um domínio parecido (mas diferente) com outro que aparece na própria conversa
    // Citação da conversa no próprio corpo ("Em … escreveu:", "De: … Enviado:", "-----Original Message-----") mostra quem
    // escreveu antes. Serve de prova de conversa mesmo quando só o corpo foi colado (sem assunto nem cabeçalhos).
    // Encaminhamento ("Forwarded message", "Mensagem encaminhada", assunto "Fwd:/Enc:") não é resposta: quem encaminha mostra
    // a conversa de outra pessoa, e o domínio de lá pode ser parecido por acaso. Fica de fora.
    // A ordem importa: a citação de cima é a mais nova. Guardamos os domínios na ordem em que aparecem.
    const citados = [];
    const encaminhado = /^\s*(?:fwd?|enc|tr)\s*:/i.test(subject) || /\bforwarded message\b|\bmensagem encaminhada\b|(?:^|\n)[ \t-]*encaminhada\b/i.test(body);
    if (!encaminhado && /\bescreveu:|\bwrote:|(?<!-)-{2,}\s*(?:original message|mensagem original)\s*-{2,}|(?:^|\n)[> \t]*(?:de|from):[^\n]*\n[> \t]*(?:enviad[ao](?: em)?|sent|data|date):/i.test(body)) {
      (body.match(/(?:^|\n)[> \t]*(?:em\b[^\n]{0,160}?(?:\n[^\n]{0,60}?)?escreveu:|on\b[^\n]{0,160}?(?:\n[^\n]{0,60}?)?wrote:|(?:de|from):[^\n]*)/gi) || [])
        .forEach(l => (l.toLowerCase().match(/[a-z0-9._%+-]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})+/g) || []).forEach(e => { const r = registeredDomain(e.split("@")[1]); if (r && r.includes(".")) citados.push(r); }));
    }
    if ((/^\s*(?:re|res|enc|fw|fwd)\s*:/i.test(subject) || citados.length) && senderReg) {
      const semHifen = d => d.split(".")[0].replace(/-/g, "");
      const parecido = (a, b) => {
        if (a === b) return false;
        const x = semHifen(a), y = semHifen(b);
        if (x === y) return true;
        if (Math.min(x.length, y.length) >= 6 && (x.includes(y) || y.includes(x))) return true;
        if (Math.abs(x.length - y.length) <= 1 && x.length >= 6) { let d = 0; for (let k = 0, m = 0; k < x.length && m < y.length; ) { if (x[k] === y[m]) { k++; m++; } else { d++; if (d > 1) break; if (x.length > y.length) k++; else if (y.length > x.length) m++; else { k++; m++; } } } return d <= 1 && x[0] === y[0]; }
        return false;
      };
      // O motor não consulta "domínio parecido com outro qualquer": lookalike() só compara com marcas e ranking.
      // Por isso a comparação é por texto (parecido) e só vale com prova de conversa: Cc/Para/In-Reply-To/References/Treino,
      // ou domínio só no corpo quando há outro sinal de golpe no mesmo e-mail.
      const forte = new Set(), fraco = new Set();
      const add = (set, h) => { const r = registeredDomain(h); if (r && r.includes(".")) set.add(r); };
      const dominios = t => t.toLowerCase().match(/[a-z0-9][a-z0-9-]{0,62}(?:\.[a-z0-9-]{1,63})+/g) || [];
      dominios([].concat(headers["cc"] || [], headers["in-reply-to"] || [], headers["references"] || [], headers["to"] || []).join(" ")).forEach(h => add(forte, h));
      PERFIL.confiaveis.forEach(k => { const d = String(k).split("@").pop(); if (d && d.includes(".")) add(forte, d); });
      dominios(body).forEach(h => add(fraco, h));
      const outroSinal = signals.some(s => ["bank_change", "bec", "urgency", "threat"].includes(s.id)) || /https?:\/\//i.test(body);
      // Só a prova de conversa no cabeçalho isenta o remetente: citar o próprio domínio no corpo (assinatura, link) é fácil para o golpista.
      // A isenção pelo corpo vale apenas para candidatos que também vieram só do corpo.
      if (!forte.has(senderReg)) {
        const alvo = [...forte].find(d => parecido(senderReg, d)) || (outroSinal && !fraco.has(senderReg) ? [...fraco].find(d => parecido(senderReg, d)) : undefined);
        if (alvo) addSignal({ id: "thread_hijack", label: `Responde a uma conversa, mas de um domínio parecido com o que você já conhece (${senderReg} em vez de ${alvo})`, pts: 30, sev: "high", types: ["bec", "domain_spoofing"], ms: 7, matches: [senderReg, alvo] });
      }
      // Pela citação no corpo: o remetente de agora difere em 1 ou 2 letras de quem escreveu antes na mesma conversa
      // (transportes-rotta × transportes-rota). Mesmo nome com outra terminação (empresa.com × empresa.com.br) não conta.
      // Só com outro sinal no mesmo e-mail (pagamento, troca de conta ou link), como no caminho do corpo acima: duas instituições
      // de nome parecido (unesp × unesc) conversando normalmente não são golpe.
      // Link só conta se for desconhecido: oficial (gov.br), site muito acessado (LinkedIn) ou domínio de quem escreveu antes
      // na conversa não são pedido. A página inicial do próprio remetente (assinatura) também não.
      const citSet = new Set(citados);
      const linkDeFora = urls.some(u => {
        if (u.official || (u.rank && !u.lookalike) || (u.reg && citSet.has(u.reg))) return false;
        if (u.reg && u.reg === senderReg) { let p = ""; try { p = new URL(/^https?:\/\//i.test(u.url) ? u.url : "http://" + u.url).pathname; } catch { p = ""; } if (!p || p === "/") return false; }
        return true;
      });
      const pedeAlgoCit = signals.some(s => ["bank_change", "bec", "financial", "pay_first", "cta", "credentials", "personal_data"].includes(s.id)) || linkDeFora;
      if (!forte.has(senderReg) && citados.length && pedeAlgoCit && !signals.some(s => s.id === "thread_hijack")) {
        const quase = (a, b) => {
          const x = a.split(".")[0], y = b.split(".")[0];
          if (x === y || Math.min(x.length, y.length) < 5 || Math.abs(x.length - y.length) > 2) return false;
          const d = Array.from({ length: x.length + 1 }, (_, i) => [i].concat(Array(y.length).fill(0)));
          for (let j = 1; j <= y.length; j++) d[0][j] = j;
          for (let i = 1; i <= x.length; i++) for (let j = 1; j <= y.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1));
          return d[x.length][y.length] <= 2;
        };
        const iAlvo = citados.findIndex(d => quase(senderReg, d)), alvo = iAlvo >= 0 ? citados[iAlvo] : undefined;
        // O próprio domínio do remetente na conversa só isenta se aparece MAIS ANTIGO (mais abaixo) que o parecido:
        // uma linha "Fulano <eu@dominio-falso> escreveu:" colada acima da citação verdadeira não basta.
        const proprioAntes = alvo && citados.slice(iAlvo + 1).includes(senderReg);
        if (alvo && !proprioAntes) addSignal({ id: "thread_hijack", label: `Responde a uma conversa, mas de um domínio parecido com o de quem escreveu antes (${senderReg} em vez de ${alvo})`, pts: 30, sev: "high", types: ["bec", "domain_spoofing"], ms: 7, matches: [senderReg, alvo] });
      }
    }
    const toLine = (input.uiText || "").match(/(?:^|\n)[ \t]*(?:para|to|cc)\s*:([^\n]+)/i);
    const toCount = Math.max(headerInfo.recipients, toLine ? (toLine[1].match(/@/g) || []).length : 0);
    if (toCount >= 8) addSignal({ id: "many_rcpt", label: `Muitos destinatários (${toCount}) no campo Para/Cc`, pts: 8, sev: "med", types: ["deceptive"], ms: 8, matches: [toCount + " endereços"] });

    // 8) Gatilho triplo de engenharia social
    const has = id => signals.some(s => s.id === id);

    // oauth_consent só vale quando quem pede é de fora: TI do próprio domínio do destinatário pedindo para autorizar um app é rotina
    if (has("oauth_consent")) {
      const dest = new Set([].concat(headers["to"] || [], headers["delivered-to"] || [], toLine ? [toLine[1]] : []).join(" ").toLowerCase().match(/@[a-z0-9.-]+\.[a-z]{2,}/g) || []);
      const regsDest = [...dest].map(d => registeredDomain(d.slice(1))).filter(Boolean);
      const autenticado = (/^pass$/.test((headerInfo.auth && headerInfo.auth.dmarc) || "") || headerInfo.alinhado === true) && !has("auth_fail") && !has("auth_extra") && !has("self_spoof");
      if (senderReg && autenticado && regsDest.includes(senderReg)) signals.splice(0, signals.length, ...signals.filter(x => x.id !== "oauth_consent"));
    }
    // zip_password sozinho (fornecedor mandando zip com senha) quase não pesa; com link, urgência ou outro risco vira sinal de golpe
    {
      const z = signals.find(x => x.id === "zip_password");
      if (z && (urls.length || signals.some(x => x.id !== "zip_password" && (["urgency", "threat", "risky_file", "double_ext", "macro", "sender_lookalike", "reply_to", "auth_fail"].includes(x.id) || x.sev === "critical")))) { z.pts = 16; z.sev = "high"; }
    }

    // 9) Fatos oficiais: a mensagem pede algo que a própria instituição diz que nunca faz
    // Num boletim, a Receita/Correios/um banco só conta se estiver no nome de quem envia ou no assunto
    const factsHit = (K.OFFICIAL_FACTS || []).filter(fx => fx.re.test(brandText) && (!boletim || fx.re.test(foldDisplay) || fx.re.test(subjF)));
    const senderIsFor = fx => fx.senders.some(d => senderDomain === d || senderDomain.endsWith("." + d));
    const offSender = fx => senderDomain && !senderIsFor(fx);
    const payAsk = /\b(pix|qr ?code|pague|pagar|pagamento|quite|quitar|taxa|tributo|boleto|guia)\b/.test(f);
    factsHit.forEach(fx => {
      if (fx.brand.startsWith("Receita") && payAsk && offSender(fx) && /\b(remessa|encomenda|objeto|importacao|tributad|taxad|alfandeg|aduan|desembaraco|pacote)/.test(f)) {
        addSignal({ id: "fact_receita", label: "Cobra imposto de encomenda por e-mail — a Receita Federal diz que não faz isso", pts: 24, sev: "critical", types: ["deceptive"], ms: 7, matches: ["fonte: gov.br/receitafederal"] });
      }
      if (fx.brand === "Correios" && payAsk && offSender(fx) && !has("fact_receita") && !(isKnownOfficial(senderDomain) && /\b(?:troca|devoluc\w+|devolver)\b/.test(f) && !/\b(?:taxas?|tributo|imposto|pague|quite|pagar|alfandeg\w+|retid[oa]|liber\w+)\b/.test(f))) {
        addSignal({ id: "fact_correios", label: "Cobrança de taxa dos Correios fora do “Minhas Importações”", pts: 18, sev: "high", types: ["deceptive"], ms: 7, matches: ["fonte: Receita Federal"] });
      }
      if (fx.brand === "Febraban" && offSender(fx)) {
        addSignal({ id: "fact_febraban", label: "Usa o nome da Febraban — ela não contata clientes nem oferece empréstimo", pts: 22, sev: "critical", types: ["deceptive"], ms: 7, matches: ["alerta Febraban, out/2026"] });
      }
      if (fx.senders.length && fx.brand !== "Febraban" && !fx.brand.startsWith("Receita") && fx.brand !== "Correios" && offSender(fx) && (has("credentials") || has("mfa") || has("bank_update"))) {
        addSignal({ id: "fact_bank_" + fx.brand, label: `Pede senha/código/validação em nome de ${fx.brand} — o banco diz que não pede isso por mensagem`, pts: 20, sev: "critical", types: ["credential_harvest"], ms: 2, matches: ["fonte: " + (K.SOURCES[fx.source] || {}).name] });
      }
    });

    // 9b) O próprio Gmail/Outlook já avisou (aparece no print, no texto colado ou na leitura da extensão)
    const fUi = f + "\n" + fold(input.uiText || "");
    const avisoGrave = fUi.match(/\b(esta mensagem parece perigosa|essa mensagem parece perigosa|mensagem parece perigosa|this message seems dangerous|this message might be dangerous|mensagem pode ser perigosa)\b/);
    const avisoMedio = avisoGrave ? null : fUi.match(/\b(tenha cuidado com esta mensagem|tenha cuidado com essa mensagem|be careful with this message|nao foi possivel verificar se (?:este|esse) e-?mail|nao foi possivel verificar o remetente|remetente nao (?:pode ser )?verificado|(?:este|esse) remetente nao (?:pode ser|foi) verificado|we can'?t verify that this email came from the sender|unverified sender|por que esta mensagem esta (?:no|na caixa de) spam|why is this message in spam|marcado como lixo eletronico|identificad[ao] como lixo eletronico|this sender failed our fraud detection checks)\b/);
    if (avisoGrave || avisoMedio) {
      addSignal({ id: "provider_warning", label: "O próprio provedor de e-mail (Gmail/Outlook) avisou que a mensagem é suspeita", pts: avisoGrave ? 24 : 16, sev: avisoGrave ? "critical" : "high", types: ["deceptive"], ms: 8, matches: [(avisoGrave || avisoMedio)[0]] });
    }
    // 9c) Alerta de login citando um IP de rede interna/reservado: nenhum banco mostraria esse número
    if (has("account_alert") || has("credentials") || /\b(acesso|login|entrada|tentativa)\b[^\n]{0,80}\b(suspeit|nao reconhec|incomum|novo dispositivo)/.test(f)) {
      const ipInt = content.match(/\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01])|127\.0|169\.254|203\.0\.113|198\.51\.100|192\.0\.2)\.\d{1,3}(?:\.\d{1,3})?\b/);
      if (ipInt && ipInt[0].split(".").length === 4 && !/\b(?:roteador|modem|impressora|wi-?fi|painel|servidor|rede interna|computador da sala)\b/.test(f)) addSignal({ id: "fake_ip", label: "O “IP do acesso” citado é de rede interna/reservado — o alerta é inventado", pts: 10, sev: "med", types: ["deceptive"], ms: 6, matches: [ipInt[0]] });
    }
    // 9d) Fala de empresa brasileira, mas o link termina em domínio de outro país (.ua, .ru, .cn…)
    const brBrands = brandsMentioned.filter(b => b.domains.some(d => /\.br$/.test(d)));
    if (brBrands.length) {
      const fora = urls.filter(u => u.host && !u.official && /\.(ua|ru|cn|in|vn|ng|pk|id|ir|kz|by|bd|ke|gh|ph|th|tr|ro|pl|cz|hu|bg|md|ge|am|az|uz|kg|tj|lk|np|mm|kh|la|et|tz|ug|cm|ci|sn|ma|dz|tn|eg|iq|sy|ye|ve|bo|py|pe)$/.test(u.host));
      if (fora.length) addSignal({ id: "foreign_cctld", label: `Fala de ${brBrands[0].name}, mas o link termina em domínio de outro país`, pts: 10, sev: "med", types: ["website_spoofing"], ms: 1, matches: fora.map(u => u.host).slice(0, 3) });
    }

    // 10) Remetente confiável (domínio oficial + nada de link estranho + sem falha de autenticação)
    const hostedLinks = urls.filter(u => (u.freeHosting || u.tunel) && !u.official);
    if (hostedLinks.length && (has("credentials") || has("cta") || has("collab") || /\b(arquivo|documento|pasta|holerite|login|entrar|acesse|acessar|confirmar|verificar)/.test(f))) {
      // Boletim com "cancelar inscrição", de domínio próprio, que só divulga uma página feita num construtor de sites: nada de login, dado ou ameaça
      const soDivulga = senderDomain && !provider.free && !senderLook && /\b(?:unsubscribe|descadastr\w*|cancelar (?:a )?(?:sua )?inscricao|parar de receber|nao (?:quer|deseja) (?:mais )?receber)\b/.test(f) && !brandsMentioned.length && !pedeAlgoDeVerdade() && !AMEACA_CONTA.test(f) && !["credentials", "collab", "personal_data", "threat", "account_alert", "mailbox", "prize"].some(has);
      if (!soDivulga) addSignal({ id: "hosted_login", label: "Leva a página em hospedagem gratuita pedindo acesso/login — empresas sérias não fazem isso", pts: 22, sev: "critical", types: ["credential_harvest", "website_spoofing"], ms: 1, matches: hostedLinks.map(u => u.host).slice(0, 3) });
    }

    const officialBrand = K.BRANDS.find(b => senderDomain && isOfficialFor(senderDomain, b)) || null;
    const officialSender = !!(senderDomain && !senderLook && (officialBrand || isKnownOfficial(senderDomain)) && !provider.free);
    const semFlagGrave = u => !u.flags.some(fl => fl.sev === "critical" || fl.sev === "high");
    const ehDe = (u, lista) => !!u.host && lista.some(d => u.host === d || u.host.endsWith("." + d));
    // Link "da casa": mesmo domínio do remetente, rodapé de redes/lojas, ou link de app quando o remetente é oficial
    const linkDaCasa = u => semFlagGrave(u) && (mesmaOrg(u.host) || ehDe(u, REDES_E_LOJAS) || (officialSender && ehDe(u, LINKS_DE_APP)));
    const linksClean = urls.concat(destinosLinks).every(u => u.official || (u.rank && semFlagGrave(u)) || linkDaCasa(u));
    // Treino pessoal
    const chaveRem = senderEmail ? chavePerfil(senderEmail) : "";
    const treino = { confiavel: "", bloqueado: [] };
    if (chaveRem && PERFIL.bloqueados.has(chaveRem)) { treino.bloqueado.push(chaveRem); addSignal({ id: "perfil_bloqueado", label: `Você marcou ${chaveRem} como golpe (treino pessoal)`, pts: 30, sev: "critical", types: ["deceptive"], matches: [chaveRem] }); }
    const linksBloq = [...new Set(urls.map(u => u.host && (PERFIL.bloqueados.has(u.host) ? u.host : PERFIL.bloqueados.has(registeredDomain(u.host)) ? registeredDomain(u.host) : "")).filter(Boolean))];
    if (linksBloq.length) { treino.bloqueado.push(...linksBloq); addSignal({ id: "perfil_link", label: "Link para site que você marcou como golpe (treino pessoal)", pts: 30, sev: "critical", types: ["website_spoofing"], matches: linksBloq.slice(0, 3) }); }
    // Confiável só se nada indicar falsificação: domínio imitando, autenticação falhando, e-mail escondido no nome
    if (chaveRem && PERFIL.confiaveis.has(chaveRem) && !senderLook && !["sender_lookalike", "auth_fail", "display_email", "perfil_link"].some(has)) treino.confiavel = chaveRem;
    // Com o cabeçalho na mão, "oficial" precisa de prova: autenticação alinhada ao remetente, conferida por quem recebeu, e um só "De"
    const provado = !headersRaw || (headerInfo.alinhado === true && !headerInfo.naoConferido && !has("dois_remetentes"));
    // Nem com prova: empresa e órgão público não cobram por Pix para celular, CPF ou e-mail gratuito (conta invadida ou endereço só digitado)
    const pixPessoal = PEDE.dinheiro.test(f) && (PIX_PESSOAL.test(f) || pix.some(x => ["CPF", "celular"].includes(x.tipo) || (x.tipo === "e-mail" && Object.hasOwn(K.FREE_PROVIDERS || {}, registeredDomain(x.chave.split("@").pop().toLowerCase())))));
    // Pede o segredo do cartão (ou para responder com a senha), dito de qualquer jeito, fora das frases de aviso
    {
      const RESPONDE = /\b(?:responda|respondendo|responder)\b[^.!?\n]{0,60}\bcom\b[^.!?\n]{0,50}\b(?:senhas?|token|codigo|cvv|numeros? (?:da|de|do))\b/, MANDA = /\b(?:deix\w+|registr\w+|obrigad\w+|precisa\w*|deve\w*|tem que|escrev\w+|encaminh\w+|remet\w+|inform\w+|respond\w+|envi\w+|mand\w+|digit\w+|dit[ae]\w*|fal[ae]\w*|pass[ae]\w*|confirm\w+|escrib\w+|ingres\w+|introduzc\w+|enter|type|send)\b/;
      const fr = foraDoAviso.split(/[.!?\n]+/).find(x => !/\b(?:nunca|jamais|nao|nem)\b[^,]{0,40}\b(?:respond|inform|envi|mand|digit|pass|deix|escrev|fal|dit|compartilh|confirm)/.test(x) && (RESPONDE.test(x) || PEDE_SEGREDO.test(x) && MANDA.test(x)));
      if (fr) addSignal({ id: "pede_segredo", label: "Pede a senha ou os números secretos do cartão (nenhuma empresa pede isso por mensagem)", pts: 30, sev: RESPONDE.test(fr) || /combinacao secreta|de tras/.test(fr) ? "critical" : "high", types: ["credential_harvest", "deceptive"], ms: 2, matches: [fr.trim().slice(0, 80)] });
      const cp = /\bconta (?:segura|protegida|blindada|de protecao)\b/.exec(foraDoAviso);
      if (cp && (PEDE.dinheiro.test(foraDoAviso) || /\b(?:mov(?:a|er|imente)|pass(?:e|ar)|transf\w+|envi(?:e|ar)|mand(?:e|ar)|lev(?:e|ar))\b[^.!?\n]{0,30}\b(?:saldo|dinheiro|valor(?:es)?|economias)\b/.test(foraDoAviso)) && !has("falsa_central")) addSignal({ id: "conta_protecao", label: "Manda passar o dinheiro para uma “conta segura” (isso não existe em banco nenhum)", pts: 28, sev: "critical", types: ["social_engineering", "deceptive"], matches: [cp[0]] });
    }
    // A pessoa em dúvida conta o que aconteceu com ela, sem colar a mensagem. Só em recado curto, sem remetente
    if (!senderEmail && !headersRaw && f.length <= 400 && !/\b(?:alerta|golpistas|criminosos|cuidado|fals[ao]s|desconfiem?|nunca|nao (?:pede|pedimos|solicita\w*))\b/.test(f)) {
      const premio = PREMIO_MEU.test(f) && !PREMIO_COMUM.test(f), pediu = f.split(/[.!?\n]+/).some(x => PEDIRAM_SEGREDO.test(x) && !/\b(?:wi-?fi|nao pediram|nem pediram|rastreio)\b/.test(x)) || (premio || PARA_LIBERAR.test(f)) && PEDIRAM_ALGO.test(f) && !/\bnao (?:me )?(?:pediram|cobraram)\b/.test(f);
      if (pediu) addSignal({ id: "relato_pedido", label: "Você conta que pediram taxa, dado ou código: é assim que esse golpe funciona. Não pague nem passe nada", pts: 26, sev: "high", types: ["deceptive", "social_engineering"], matches: [] });
      else if (premio) addSignal({ id: "relato_premio", label: "Você conta que ganhou um prêmio sem esperar: confirme no site ou na loja antes de acreditar", pts: 8, sev: "med", types: ["deceptive"], matches: [] });
    }
    // O destino fala por si: se todos os links abrem no site oficial, "clique no botão" e "mensagem curta com link" não são isca
    if (urls.length && !phone && urls.every(u => u.official && !u.deTerceiros && !(u.destinos || []).length && semFlagGrave(u))) {
      const tira = id => { const i = signals.findIndex(s => s.id === id); if (i >= 0) signals.splice(i, 1); }, so = (id, re) => { const r = ranges.filter(x => x.id === id); return r.length > 0 && r.every(x => re(f.slice(Math.max(0, x.start - 40), x.start), f.slice(x.start, x.end + 30))); };
      ["short_link", "cta"].forEach(tira);
      // "Recomendamos cadastrar uma senha" e "o link expira em 30 minutos", com o link oficial conferido, são a rotina do login
      if (!pedeForte && !has("reply_bait")) {
        if (so("credentials", a => /\b(?:cadastr|cri|defin)(?:ar|e) (?:uma |sua )?(?:nova )?$/.test(a))) tira("credentials");
        if (so("urgency", (a, b) => /\b(?:link|codigo|convite) $/.test(a) && /^expira(?:m|ra|rao)? em \d+ (?:min|hora)/.test(b))) tira("urgency");
      }
    }
    // Site citado no texto que não é oficial nem o site conhecido do próprio remetente (golpista cita o próprio domínio). Só roda quando as contas baratas passam
    const dominioDeFora = () => umaVez("dominioDeFora", () => (f.replace(/https?:\/\/\S+/g, " ").match(/\b(?:[a-z0-9-]{1,63}\.){1,8}(?:com|net|org|br|io|example|info|xyz|top|site|online|app|me|co|shop|store|live|click|link|ru|cn|tk|biz|cc)\b/g) || [])
      .some(d => { const r = registeredDomain(d); return !(r && (isKnownOfficial(d) || NEUTRAS.has(r) || K.BRANDS.some(x => isOfficialFor(d, x)) || (r === senderReg && !provider.free && !senderLook && topRank(senderReg)))); }));
    // "Baixe o app da loja" no rodapé: só é pedido de instalação se vier com motivo, link de fora ou telefone
    const semSiteDeFora = () => !dominioDeFora() && urls.concat(destinosLinks).every(u => u.official && !u.deTerceiros || (NEUTRAS.has(registeredDomain(u.host)) || senderDomain && mesmaOrg(u.host) || ehDe(u, REDES_E_LOJAS)) && semFlagGrave(u));
    const appRodape = !phone && !/\bapk\b/.test(f) && (f.match(APP_RODAPE) || []).every(x => !APP_COM_MOTIVO.test(x)) && semSiteDeFora();
    {
      const i = signals.findIndex(s => s.id === "install");
      if (i >= 0 && appRodape && signals[i].matches.every(m => /^baixe o (?:app|aplicativo)$/.test(fold(m).trim()))) { signals.splice(i, 1); for (let k = ranges.length - 1; k >= 0; k--) if (ranges[k].id === "install") ranges.splice(k, 1); }
    }
    // Sem o rodapé, com o mesmo comprimento. Só quando não há site de fora: rodapé de golpe com link próprio continua sendo lido
    const semRodape = t => { const g = fold(t); if (g.length !== t.length || phone || !semSiteDeFora()) return t; let o = t; const apaga = re => { re.lastIndex = 0; let m; while ((m = re.exec(g))) { if (!m[0].length) { re.lastIndex++; continue; } if (!pedidos(m[0].replace(/\bbaixe\b/g, " ")).some(k => k !== "acesso") && !MANDA_DADO.test(m[0])) o = o.slice(0, m.index) + " ".repeat(m[0].length) + o.slice(m.index + m[0].length); } }; apaga(RODAPE); if (appRodape) apaga(APP_RODAPE); return o; };
    const textoIA = semRodape(semPix);
    // Boleto do mês, chave "a mesma da mensalidade": sem conta, chave, telefone nem link na mensagem, não há para onde desviar o dinheiro
    {
      const fin = signals.find(s => s.id === "financial");
      if (fin && fin.sev === "med" && !urls.length && !phone && !pix.length && !has("bank_change") && !(input.attachments || []).length && !(input.qrUrls || []).length && !/@|\d[\d.\-\s/]{7,}\d/.test(f.replace(/\br\$ ?[\d.,]+/g, " ")) && !/\b(?:nov[ao]|mud\w+|troc\w+|alter\w+|atualiz\w+)\b[^.!?\n]{0,30}\b(?:conta|chave|banco|dados)\b/.test(f)
        && /\bconstam? (?:do|no) boleto\b|\b[ao] mesm[ao] (?:d[aeo]|de sempre)\b/.test(f)) fin.pts = 6;
    }
    // Conta com número, CNPJ no Pix ou "conta segura": sem o cabeçalho provado, o endereço oficial pode ter sido só escrito
    const contaDeAlguem = PEDE.dinheiro.test(f) && !(headersRaw && provado) && /\bconta (?:segura|de (?:protecao|seguranca|garantia))\b|\bfavorecid[oa]\b|\bag(?:encia|\.)? ?\d{3,5}\b[^\n]{0,20}\bconta\b|\b(?:pix|chave)\b[^\n]{0,60}\bcnpj\b|\bchave(?: pix)?:?[^\S\n]{0,20}\n\s{0,20}[\d+(]/.test(f);
    // Pede para você ENTREGAR senha, código, cartão ou foto (respondendo, por telefone ou "para a gente"): empresa de verdade não faz isso, então o
    // endereço oficial, que qualquer um consegue escrever, deixa de valer como prova
    const mandaControle = senderReg !== "anydesk.com" && senderReg !== "teamviewer.com" && /\b(?:baix|instal|abr[ae]|us[ea]|execut|download|open|run)\w{0,6}\b[^.!?\n]{0,60}\b(?:anydesk|teamviewer|rustdesk|quicksupport)\b/.test(foraDoAviso);
    if (mandaControle) signals.forEach(x => { if (x.id === "install") x.pts = Math.max(x.pts, 26); });
    // Código da entrega dito na porta é o uso certo; pelo telefone ou para "confirmar", é golpe
    const repasse = NUMEROS_ANTES.exec(foraDoAviso) || ((CODIGO_NA_PORTA.test(foraDoAviso) || /\b(?:entregador|motoboy|motorista|carteiro|courier|driver|repartidor)\b/.test(foraDoAviso)) && !/\b(?:telefone|telefonema|lig(?:ar|a|ue|ara|acao)|sms|whats\w*|phone|call|llamar?a?|verificacao|verification|antes de sair)\b/.test(foraDoAviso) ? "" : pedeRepasse(foraDoAviso)), mandaRepassar = !!repasse;
    if (mandaRepassar && !has("codigo_repassa")) addSignal({ id: "codigo_repassa", label: "Quer que você passe para alguém um código que chegou no seu celular ou e-mail: com ele entram na sua conta", pts: 32, sev: "critical", types: ["mitm_mfa", "social_engineering"], ms: 2, matches: [String(repasse[0].length > 1 ? repasse[0] : repasse).trim().slice(0, 90)], source: "conteúdo" });
    const frPede = foraDoAviso.split(/[.!?\n]+/), pedeEntregar = mandaRepassar || has("pede_segredo") || CODIGO_DE_OUTRO_JEITO.test(foraDoAviso) || frPede.some(x => /\b(?:respond\w+|envi[ea]\w*|mand[ea]\w*|encaminh\w+|pass[ea]\w*|me (?:inform|dig|fal)\w+|tenha (?:em maos )?)\b[^.!?\n]{0,80}\b(?:senhas?|cvv|selfie|i?token|numero do cartao|foto (?:do|da) (?:documento|rg|cnh|cartao)|codigo (?:de \d|que (?:chegou|voce recebeu|enviamos)|do sms))\b/.test(x))
      // Empresa de verdade não cobra transferência com hora marcada nem pede o comprovante: o Pix dela nasce no aplicativo ou no boleto
      || pagaComPressa(foraDoAviso)
      // Nem manda instalar programa que mostra e controla a tela
      || mandaControle
      || !!phone && frPede.some(x => /\b(?:ligue|ligar|telefone|chame|whats\w*)\b/.test(x)) && /\b(?:senha|token|cvv|codigo (?:que|do sms|de seguranca))\b/.test(foraDoAviso.replace(/\bsenha (?:para|de) (?:a )?(?:abertura|abrir|acessar|visualizar)\b[^.!?\n]{0,40}\b(?:anexo|arquivo|fatura|documento|pdf|boleto)\b/g, " "));
    const chaveNoTexto = ENTREGA[9].test(foraDoAviso) || /\bchave(?: pix)?[: ]{1,4}[+(]?\d[\d().\s-]{8,20}/.test(foraDoAviso);
    const trusted = provado && !contaDeAlguem && !chaveNoTexto && !has("recolhe_cartao") && !pixPessoal && officialSender && linksClean && !has("auth_fail") && !has("reply_to") && !has("anchor_mismatch") && !pedeEntregar;
    // (Domínio desconhecido com links para ele mesmo NÃO ganha confiança: golpista faz isso com o próprio domínio, ex.: globoplay-pagamento.com)
    // Plataforma aberta: qualquer um abre uma conta e escreve de um subdomínio dela, então o ranking dela não é reputação de quem escreve
    const reputableSender = !!(senderReg && !pixPessoal && !contaDeAlguem && !has("recolhe_cartao") && !(headersRaw && (headerInfo.naoConferido || headerInfo.alinhado === false || has("dois_remetentes"))) && !(senderDomain !== senderReg && PLATAFORMA_ABERTA.has(senderReg)) && topRank(senderReg) && !provider.free && !senderLook);
    // Golpe do adiantamento ("419", herança, doação, prêmio milionário): promete uma fortuna (milhões)
    // a um desconhecido. O valor sozinho não basta (notícia, orçamento); precisa vir com a promessa de
    // que o dinheiro vai para você. Se ainda pede dados, contato ou taxa, é crítico.
    {
      const VALOR_ALTO = /(?:r\$|us\$|u\$s|usd|eur|€|£|\$)\s?\d{1,3}(?:[.,]\d{3}){2,8}(?:,\d{2})?|\d{1,15}(?:[.,]\d{1,15})?\s?(?:milhoes|milhao|bilhoes|bilhao|million|millions|billion|billions)\b|(?<![\d.,])\d{1,3}(?:[.,]\d{3}){2,8}(?:,\d{2})?\s?(?:de\s)?(?:dolares|euros|reais|libras|usd|eur|dollars|euros|pounds)\b/g;
      const SORTE = /\b(herancas?|herdeiros?|next of kin|parente proximo|falecid[oa]|deceased|viuva|widow|doar|doacao|donation|donate|compensacao|indenizacao|fundos? (?:de|nao reclamad)|unclaimed|nao reclamad[oa]|loteria|lottery|sortead[oa]|voce ganhou|you (?:have )?won|beneficiari[oa]|beneficiary|dividir (?:o valor|com voce|a quantia)|partilhar|share (?:the|this)|\d{1,2} ?% (?:do|da|of the|of)|business proposal|proposta de negocio|parceria confidencial|diplomat\w*|caixa diplomatica|consignment|cancer terminal|terminal cancer|transferir (?:o valor|a quantia|para (?:sua|a sua) conta)|transfer (?:the|of) (?:funds|sum|\$))\b/;
      const PEDE = /\b(dados bancarios|numero da conta|conta bancaria|bank details|account number|telefone|phone number|whatsapp|responda|reply|entre em contato|contact (?:me|our)|taxa|fee|pague|pagar|envie (?:seu|sua|seus)|send (?:me )?your|nome completo|full name|passaporte|passport)\b/;
      const valores = []; let mv; VALOR_ALTO.lastIndex = 0;
      while ((mv = VALOR_ALTO.exec(f))) { valores.push(content.slice(mv.index, mv.index + mv[0].length)); ranges.push({ start: mv.index, end: mv.index + mv[0].length, sev: "high" }); }
      // Notícia longa fala de milhões num assunto e de "indenização" em outro: em texto grande, o dinheiro e a promessa precisam estar perto
      const sorteio = valores.length && (nPal > 700 ? (VALOR_ALTO.lastIndex = 0, [...f.matchAll(VALOR_ALTO)].slice(0, 200).some(m => SORTE.test(f.slice(Math.max(0, m.index - 400), m.index + 400)))) : SORTE.test(f));
      if (sorteio) {
        const pede = PEDE.test(f);
        addSignal({ id: "advance_fee", label: pede ? "Promete uma fortuna (milhões) e pede seus dados, contato ou uma taxa — golpe do adiantamento" : "Promete uma fortuna (milhões) a um desconhecido — golpe do adiantamento (herança, doação, prêmio)",
          pts: pede ? 32 : 24, sev: pede ? "critical" : "high", types: ["social_engineering", "deceptive"], ms: 2, matches: [...new Set(valores)].slice(0, 3) });
      }
    }
    if (has("urgency") && (has("threat") || has("prize")) && (has("cta") || has("credentials") || has("personal_data"))) {
      addSignal({ id: "triple", label: "Combinação clássica: urgência + ameaça/recompensa + pedido de ação", pts: 10, sev: "high", types: ["social_engineering"], matches: [] });
    }

    // Aviso de segurança/vazamento: fala muito de senha e dados, mas manda NÃO usar links e não tem botão de ação.
    // Golpe precisa do seu clique ou resposta; quem diz "abra o app como de costume, sem usar links" não está pescando.
    let conselho = false;
    // Histórias de golpe: combinação de peças, lida sem as frases de aviso. Remetente oficial cobra e avisa do jeito dele, com prova própria
    if (!trusted) historiasDe(semRodape(foraDoAviso)).forEach(h => {
      if (h.id === "senha_so_aqui" && !dominioDeFora()) return;
      if (h.fim) ranges.push({ start: h.ini, end: h.fim, sev: "high", id: h.id });
      addSignal({ id: h.id, label: h.label, pts: h.pts, sev: "high", types: h.types, matches: h.fim ? [content.slice(h.ini, h.fim).trim().slice(0, 120)] : [] });
    });

    // Sem botão, ameaça, urgência ou isca: golpe com "não use links" + "confirme sua senha em 24h" não ganha esse desconto
    if (!pedeForte && !["cta", "threat", "urgency", "triple", "short_link", "prize", "br_baits"].some(has) && !hostedLinks.length && /\b(sem (?:usar|clicar em) (?:os )?links|nao (?:traz|contem|tem) links|nao (?:clique|use|utilize) (?:em )?links|abrindo o (?:app|aplicativo)(?: ou o site)?[^.\n]{0,30}como de costume|digitando o endereco)/.test(f)) {
      conselho = !signals.some(s => s.sev === "critical" || s.id.startsWith("brand_") || ["callback", "reply_to", "auth_fail", "display_email"].includes(s.id));
      signals.forEach(s => { if (["credentials", "personal_data", "cred_reuse", "account_alert", "mfa", "financial"].includes(s.id)) s.pts = Math.round(s.pts * 0.35); });
    }

    // "Estou em reunião, te ligo depois": indisponibilidade sem nenhum pedido (dinheiro, dados, clique, pressa) é conversa de colega.
    // Pedido de segredo de verdade ("não comente", "confidencial") continua contando.
    {
      const sg = signals.find(x => x.id === "secrecy");
      const soIndisponivel = sg && sg.matches.every(m => /^(?:estou em (?:uma )?reuniao|nao posso (?:falar|atender) agora|i am in a meeting)$/.test(fold(m).toLowerCase().trim()));
      // "Preciso que você...", "me responde", "está disponível?": é o começo de um pedido (golpe do chefe), não recado
      const pedeAlgo = /\b(?:preciso (?:que (?:voce|vc)|de (?:um|uma|sua|tua)|muito)|me (?:responde|responda|retorne|retorna|ajuda|ajude|faz|faca)|(?:voce|vc) (?:esta|ta|estaria) (?:disponivel|livre|na (?:sua )?mesa|ai|por ai|no escritorio)|consegue (?:me )?(?:ajudar|fazer|resolver)|(?:um|uma) (?:favor|tarefa|ajuda)|hoje|agora mesmo|assim que (?:ver|puder|ler))\b/.test(f);
      if (soIndisponivel && !pedeAlgo && !urls.length && !signals.some(s => PEDE_DINHEIRO_OU_DADOS.includes(s.id) || ["cta", "urgency", "threat", "install", "gift_card", "advance_fee", "sender_lookalike", "display_email", "reply_to", "auth_fail", "self_spoof", "thread_hijack", "authority_name"].includes(s.id) || s.sev === "critical"))
        signals.splice(signals.indexOf(sg), 1);
    }
    // Aviso de caixa postal com o áudio anexado (.mp3, .wav…) e sem link: áudio não abre página nem pede senha.
    // O golpe de "mensagem de voz" usa anexo .htm/.svg (voice_html) ou link, e esses continuam pesando.
    {
      const cb = signals.find(x => x.id === "collab");
      if (cb && !urls.length && cb.matches.every(m => /^(?:mensage[nm]s? de voz|correio de voz)$/.test(fold(m).toLowerCase().trim())) && /(?<![\w-])[\w-]+\.(?:mp3|wav|m4a|ogg|opus|amr|aac)\b/.test(f)
        && !["voice_html", "risky_file", "double_ext", "fake_attachment", "macro", "credentials", "cta", "urgency", "threat", "callback", "reply_bait"].some(has)
        // pedido de retorno por telefone/WhatsApp é o golpe por telefone (callback), não um recado
        && !phone && !/\b(?:ligue|ligar|retorne|retornar|retorno|telefone|whatsapp|zap|protocolo)\b/.test(f))
        signals.splice(signals.indexOf(cb), 1);
    }
    // Texto de conscientização: explica um golpe e não pede nada a você (sem link de fora, sem anexo, sem verbo de pedido).
    // Aí senha, bitcoin, ameaça e prêmio são o ASSUNTO do texto, não um pedido: pesam bem menos.
    let conscientizacao = false;
    {
      // Verbo pedindo algo a quem lê, sem "não/nunca" antes ("não clique" é conselho; "clique aqui" é pedido)
      const PEDIDO = /\b(?:envie|enviar|informe|informar|clique|clicar|acesse|acessar|pague|pagar|transfira|transferir|deposite|responda com|responda (?:este|esta|a esta)|respondendo|confirme|confirmar|atualize|atualizar|digite|preencha|baixe|instale|ligue|mande|forneca|valide|validar|regularize|escaneie|faca (?:o )?login|entre em contato|verifique|cadastre-se|chame|fale com)\b/g;
      let pm, pede = false;
      while ((pm = PEDIDO.exec(f))) if (!/\b(?:nao|nunca|nem|jamais)\s+(?:\w+\s+)?$/.test(f.slice(Math.max(0, pm.index - 20), pm.index))) { pede = true; break; }
      // Pedido disfarçado na voz passiva ("a senha deve ser enviada", "em resposta", "código de resgate") também é pedido
      const pedePassivo = /\b(?:deve(?:m)?|precisa(?:m)?|tera(?:o)? de|tem de|tem que) ser (?:enviad|informad|feit|pag|transferid|depositad|confirmad|atualizad|validad|digitad|respondid)\w*|\bem resposta\b|\b(?:codigo|chave|link) de resgate\b|\bcarteira (?:abaixo|indicada|a seguir)\b|\b(?:bc1|[13])[a-km-zA-HJ-NP-Z1-9]{25,40}\b/.test(f);
      // "Nunca pedimos sua senha, mas desta vez…" com pedido no mesmo e-mail: isca, e vira sinal próprio
      const masDestaVez = /\b(?:nunca|nao) (?:pedimos|solicitamos|enviamos)\b[^.\n]{0,80}\b(?:mas|porem|entretanto|contudo|todavia)\b/.test(f);
      if (masDestaVez && (pede || pedePassivo) && ["credentials", "personal_data", "mfa", "cred_reuse"].some(has))
        addSignal({ id: "never_but", label: "Diz que “nunca pede” seus dados, mas pede agora (“desta vez…”)", pts: 16, sev: "high", types: ["credential_harvest", "deceptive"], ms: 2, matches: [(f.match(/\b(?:nunca|nao) (?:pedimos|solicitamos|enviamos)\b[^.\n]{0,80}\b(?:mas|porem|entretanto|contudo|todavia)\b/) || [""])[0].slice(0, 80)] });
      // Virada de "mas aqui é sério", "o meu é diferente", "nossa plataforma": o alerta era só a isca
      const virada = /\b(?:(?:mas|porem|so que|entretanto|contudo) (?:aqui|o meu|a minha|o nosso|a nossa|nosso|nossa|este|esta|isto|isso)|o meu (?:e|eh) (?:diferente|real|verdadeiro|de verdade|serio)|nossa (?:plataforma|empresa|equipe|oferta) (?:e|eh)|desta vez|aqui (?:e|eh) serio)\b/.test(f);
      // Prêmio, prazo ou investimento falando com VOCÊ
      const recompensaVoce = /\b(?:parabens|seu premio|sua premiacao|basta|vence|vencem|vencid\w*|liberad\w*|invista|invistam|receba|recebam|resgat\w*)\b/.test(f);
      // Telefone, domínio citado ou link que não é oficial nem do próprio remetente (descadastro)
      const ehDescadastro = u => /descadastr|unsubscribe|opt-?out|preferenc|\/sair\b|cancelar-?inscricao/i.test((u.url || "").replace(/^https?:\/\/[^/?#]*/i, "").split(/[?#]/)[0]);
      const linksOk = urls.every(u => u.official || (mesmaOrg(u.host) && ehDescadastro(u) && !u.flags.some(fl => fl.sev === "critical" || fl.sev === "high")));
      const anexo = ["attachment", "risky_file", "double_ext", "fake_attachment", "macro", "zip_password", "voice_html", "qr", "qr_found"].some(has) || !!(input.attachments && input.attachments.length);
      const outroRisco = ["sender_lookalike", "display_email", "reply_to", "auth_fail", "auth_extra", "self_spoof", "dmarc_unaligned", "thread_hijack", "callback", "provider_warning", "anchor_mismatch", "perfil_bloqueado", "perfil_link", "bank_change", "bec", "mfa", "code_fwd", "pay_first", "advance_fee", "get_rich", "easy_job", "install", "hosted_login", "reply_bait", "never_but", "loan_fee"].some(has) || signals.some(s => HIST_IDS.has(s.id)) || signals.some(s => s.id.startsWith("brand_"));
      const critico = signals.some(s => s.sev === "critical");
      const AMORTECE = ["credentials", "crypto", "threat", "urgency", "sextortion", "extortion_password", "prize"];
      // Cada trecho que acendeu esses sinais precisa estar numa frase de relato/conselho ("golpistas pedem sua senha", "desconfie…").
      // Basta um trecho fora disso ("sua senha vence hoje", "parabéns, o seu prêmio") e nada é amortecido.
      const FIM_FRASE = /[.!?;\n]/g;
      const trechosEnquadrados = () => AMORTECE.every(id => {
        if (!has(id)) return true;
        const rule = RULES.find(r => r.id === id); if (!rule) return false;
        const re = new RegExp(rule.re.source, "g"); let m;
        while ((m = re.exec(f))) {
          if (!m[0].length) { re.lastIndex++; continue; }
          let ini = m.index; while (ini > 0 && !".!?;\n".includes(f[ini - 1])) ini--;
          FIM_FRASE.lastIndex = m.index; const mf = FIM_FRASE.exec(f), fim = mf ? mf.index : f.length;
          if (!ENQUADRA_FRASE.test(f.slice(ini, fim))) return false;
        }
        return true;
      });
      if (signals.some(s => AMORTECE.includes(s.id)) && !pede && !pedeForte && !pedePassivo && !masDestaVez && !virada && !recompensaVoce
        && !critico && linksOk && !anexo && !outroRisco && !dominioDeFora() && trechosEnquadrados()) {
        conscientizacao = true;
        signals.forEach(s => { if (AMORTECE.includes(s.id)) { s.pts = Math.round(s.pts * 0.4); if (s.sev === "high") s.sev = "med"; } }); // é o assunto do alerta, não um pedido
      }
    }

    // Aviso de verdade ("nunca pedimos sua senha", "golpistas dizem: faça um Pix"): o que só aparece nessas frases é o golpe descrito.
    // Não vale se fora delas houver pedido, telefone, anexo ou link que não seja oficial nem do site conhecido de quem enviou.
    let soAviso2 = false;
    // "… mas neste canal você deve informar a senha": a ordem veio com "deve", "precisa", "tem que"
    const mandaSegredo = /\b(?:deve\w*|precisa\w*|tem que|tem de|necessario|preciso|obrigatorio|basta|favor)\b[^.!?\n]{0,40}\b(?:informar|enviar|digitar|confirmar|passar|mandar|fornecer|responder|dizer|validar)\b[^.!?\n]{0,60}\b(?:senhas?|codigos?|token|cartao|cpf|dados|pin)\b/.test(foraDoAviso);
    // "Tel. (11) 3333-4444" na assinatura, sem ninguém mandar ligar, não é pedido
    const telAssina = !!phone && /\b(?:tel|telefone|fone|sac|ouvidoria)\b[.: ]{0,3}$/.test(f.slice(Math.max(0, phone.index - 14), phone.index)) && !/\b(?:lig(?:ue|uem|ar)|cham[ae]r?|telefon(?:e para|ar)|whats\w*|zap)\b/.test(f);
    if (avisos.length && !mandaSegredo && !pedeForte && !pedeFora.includes("dados") && (!phone || telAssina) && !(input.attachments || []).length
      && urls.concat(destinosLinks).every(u => (u.official && !u.deTerceiros || u.rank && mesmaOrg(u.host)) && semFlagGrave(u))
      && !signals.some(s => s.source !== "conteúdo" && (s.sev === "critical" || s.sev === "high")) && !dominioDeFora()) {
      // Texto só de alerta, e fora das frases de alerta ninguém fala de senha, dinheiro nem conta
      soAviso2 = conscientizacao && !foraDoAviso.split(/[.!?\n]+/).some(fr => /\b(?:senhas?|codigos?|token|cartao|cartoes|pix|dados|contas?|digitos?|numeros?|segredo|dinheiro|valor)\b/.test(fr) && !ENQUADRA_FRASE.test(fr));
      const dentro = r => avisos.some(([a, b]) => r.start >= a && r.end <= b);
      const some = signals.filter(s => { if (s.source !== "conteúdo") return false; const rs = ranges.filter(r => r.id === s.id); return rs.length && rs.every(dentro); });
      if (some.length) { signals.splice(0, signals.length, ...signals.filter(s => !some.includes(s))); }
    }
    // "Frete grátis" é condição de venda, não prêmio. Quando há sinal grave (imita marca, link falso), continua valendo como isca
    let liquidacao = false;
    {
      const p = signals.find(s => s.id === "prize");
      const semPedido = !/\b(?:pix|boleto|deposit\w*|transfer\w*|whats\w*|telegram|cpf|senha|codigo|premio|sorte\w*)\b/.test(f); // liquidação "só hoje" tem pressa, mas não pede nada fora da loja
      if (p && !premioDeVerdade && !signals.some(s => s.sev === "critical" || (s.sev === "high" && s !== p && !(semPedido && s.id === "urgency")))) { p.pts = 4; p.sev = "low"; liquidacao = semPedido && !urls.length && !phone; }
    }
    // Lista de discussão escreve "fulano@casa via Grupo" no nome. Vale com a lista assinando pelo próprio domínio
    {
      const i = signals.findIndex(s => s.id === "display_email"), lid = ((headers["list-id"] || [])[0] || "").match(/(?<![a-z0-9.-])[.-]*([a-z0-9][a-z0-9.-]*\.[a-z]{2,})>?\s*$/i);
      if (i >= 0 && /\bvia\b/i.test(addr.display) && lid && headerInfo.alinhado === true && !headerInfo.naoConferido && registeredDomain(lid[1].toLowerCase()) === senderReg) signals.splice(i, 1);
    }
    // softfail sozinho é o que todo encaminhamento automático causa. Sem pedido, link nem anexo não há golpe a proteger: no máximo Médio
    {
      const a = signals.find(s => s.id === "auth_fail"), au = headerInfo.auth || {};
      if (a && a.sev === "critical" && au.spf === "softfail" && !/fail|permerror/.test((au.dkim || "") + (au.dmarc || "")) && !urls.length && !phone && !(input.attachments || []).length && !pedidos(f).length
        && !signals.some(s => s !== a && (s.sev === "critical" || s.sev === "high"))) { a.sev = "med"; a.pts = 8; }
    }

    // Aviso automático (código, novo acesso, recibo, reserva, termos, robô de programação) sem nada que leve para fora.
    // O endereço escrito não ajuda nem basta: remetente de domínio desconhecido, número de pessoa ou link de fora tiram a proteção
    const linkDeAuto = u => u.official && !u.deTerceiros && semFlagGrave(u) || /^(?:www\.)?(?:github|gitlab)\.com$/.test(u.host || "") && /^https:\/\/[^/]+\/(?:settings|password_reset|notifications|sessions|-\/profile|[\w.-]+\/[\w.-]+\/(?:actions|security|-\/pipelines))(?:[/?#]|$)/i.test(u.url || "");
    const telAuto = () => { const re = new RegExp("(?<![\\w-])(?:" + phoneRe.source + ")(?![\\w-])", "g"); let m; const x = f.replace(/https?:\/\/\S+/g, " "); while ((m = re.exec(x))) if (!/\b(?:id|pedido|order|protocolo|confirmacao|confirmation|number|numero|transac\w+|meeting|localizador|recibo|receipt|codigo|code)\b[^\n]{0,25}$/.test(x.slice(Math.max(0, m.index - 40), m.index + 1))) return true; return false; };
    const avisoAuto = !cortado && !faltou.size && !pix.length && !(input.attachments || []).length && !(input.qrUrls || []).length && !anchors.some(a => !a.href)
      && !(phone && telAuto()) && !(remSemEmail && !senderEmail && remSemEmail.replace(/\D/g, "").length >= 8) && !(senderEmail && !(officialSender && provado || reputableSender)) && !(headersRaw && !provado)
      && !signals.some(s => s.sev === "critical" || s.source !== "conteúdo" && !/^(?:url_Termos de login|short_link$|format$)/.test(s.id) && (s.sev === "high" || HIST_IDS.has(s.id)))
      && signals.every(s => ["credentials", "cta", "urgency", "collab", "financial", "account_alert", "format", "short_link", "threat", "seasonal", "generic_greeting", "personal_data", "sender_digits", "prize", "br_baits", "sender_invalid"].includes(s.id) || s.id.startsWith("url_Termos de login"))
      && !pedeSegredo(foraDoAviso) && !pedeEntregar && disfarce.invisiveis + disfarce.misturadas < 3 && urls.concat(destinosLinks).every(linkDeAuto) && !dominioDeFora() ? tipoAutomatico(f) : "";
    // Manda clicar para confirmar ou entrar, e o endereço do botão não aparece: aí não dá para dizer que está tudo certo
    const autoSemEndereco = !!avisoAuto && !urls.length && /\b(?:click|tap|follow|clique|toque|pulsa|haz clic)\b[^.!?\n]{0,50}\b(?:button|link|here|below|botao|aqui|abaixo|criar nova senha|enlace|boton)\b/.test(f);
    if (avisoAuto) signals.forEach(s => { if (["credentials", "urgency", "threat", "account_alert", "personal_data", "cta", "collab"].includes(s.id)) { s.pts = Math.min(s.pts, 4); s.sev = "low"; if (s.id === "credentials") s.label = "Fala de senha ou código, mas não pede para você passar a ninguém"; } });

    // ---------- Pontuação ----------
    // "Você pediu para redefinir a senha… se não foi você, ignore": o link vai para o próprio site de quem escreve, sem marca famosa, ameaça nem outro pedido
    if (urls.length && senderDomain && !provider.free && !senderLook && !brandsMentioned.length && !phone && !pix.length && !(input.attachments || []).length && signals.some(s => s.id === "credentials")
      && signals.every(s => ["credentials", "short_link", "format"].includes(s.id)) && urls.concat(destinosLinks).every(u => registeredDomain(u.host) === senderReg && semFlagGrave(u)) && !(headersRaw && !provado)
      && /\b(?:voce (?:pediu|solicitou)|recebemos (?:um|o seu|seu) (?:pedido|solicitacao)|you (?:asked|requested)|we received a request|(?:solicitaste|pediste|recibimos una solicitud))\b[^.!?\n]{0,50}\b(?:redefin\w+|trocar|nova|reset|change|restablecer|cambiar)\b/.test(f) && /\b(?:se (?:voce )?nao (?:foi voce|pediu|solicitou)|if you did(?:n.?t| not)|if this wasn.?t you|si no (?:fuiste|lo solicitaste))\b[^.!?\n]{0,40}\b(?:ignor\w+|desconsider\w+|descart\w+)\b/.test(f)
      && !pedidos(foraDoAviso).some(k => k !== "acesso") && !/\b(?:bloque\w+|suspens\w+|encerrad\w+|expirou|senha atual|codigo)\b/.test(f)) signals.forEach(s => { if (s.id === "credentials") { s.pts = 4; s.sev = "low"; } });
    // Os sinais não dependem dos pesos; o cálculo da % fica em scoreFeat() com os pesos de PESOS.
    const H = signals.reduce((s, x) => s + x.pts, 0);
    const ai = (input._ai || AI).analyze((addr.display ? addr.display + " " : "") + textoIA);
    // Texto comum em volta dilui a nota da IA: ela olha também cada trecho. Vale o pior, só se ELE pede dinheiro ou código
    let trechoGolpe = false, trechoBloqueio = false;
    if (useML) {
      const jan = janelasDe(textoIA).concat(miolo ? janelasDe(miolo).slice(-150) : []), nota = t => (input._ai || AI).nota ? (input._ai || AI).nota(t) : (input._ai || AI).analyze(t).ml;
      if (jan.length > 1) jan.forEach(t => {
        const ft = fold(t); let q = pedidos(ft);
        // conta bloqueada + telefone no mesmo trecho também é isca, mesmo sem falar de dinheiro
        const bloqueio = /\bconta\b[^.!?\n]{0,30}\b(?:bloquead|suspens|encerrad|cancelad|invadid)/.test(ft) && /\b9?\d{4}[-\s]?\d{4}\b/.test(ft);
        if (bloqueio && !avisos.length && nota(t) >= 0.85) { trechoGolpe = trechoBloqueio = true; ai.ml = Math.max(ai.ml, nota(t)); return; }
        if (!q.includes("dinheiro") && !q.includes("codigo")) return;
        if (avisos.length) { q = pedidos(ft.replace(/[^.!?\n]+/g, x => ehAviso(x) ? " " : x)); if (!q.includes("dinheiro") && !q.includes("codigo")) return; }
        const m = nota(t); if (m >= (/\bajudar? (?:com|a pagar)|\bme empresta/.test(ft) ? 0.8 : 0.85)) { trechoGolpe = true; if (m > ai.ml) ai.ml = m; }
      });
    }
    // ---------- E-mail comum de empresa ----------
    // Tira o texto que não é ordem: endereço de link, frases de aviso e o rodapé
    const semLinks = foraDoAviso.replace(/https?:\/\/\S+|\bwww\.\S+/g, " ");
    // O que um golpista ganharia com este texto, mesmo sem link: segredo, dinheiro, programa instalado, troca de conta ou conversa por fora
    // Site só citado ("você compartilhou dados com loja.example"): não é link quando ninguém manda abrir e o remetente está confirmado
    const citado = u => { const raw = String(u.url || ""), h = u.host || ""; if (!h || !(input.senderVerified || officialSender && anchors.length) || senderLook || provider.free) return false;
      const nome = h.replace(/^www\./, ""), as = anchors.filter(a => hostDe(String(a.href || "")) === h); if (!/^(?:https?:\/\/)?[^/?#\s]+\/?$/i.test(raw)) return false;
      // O nome do site está escrito num link que abre a página oficial de quem escreve: quem clica nele não sai da casa
      const escrito = anchors.filter(a => String(a.text || "").trim().toLowerCase().replace(/^(?:https?:\/\/)?(?:www\.)?/, "").replace(/\/$/, "") === nome);
      if (!as.length && officialSender && escrito.length && escrito.every(a => { const d = desembrulharUma(a.href), x = hostDe(d ? d.url : String(a.href || "")); return isKnownOfficial(x) && !PLATAFORMAS.has(registeredDomain(x)); })) return true;
      if (as.length ? !input.senderVerified || !as.every(a => String(a.text || "").trim().toLowerCase().replace(/^www\./, "") === nome && /^https?:\/\/[^/?#]+\/?$/i.test(a.href)) : /^https?:/i.test(raw)) return false;
      let i = -1, n = 0; while ((i = f.indexOf(nome, i + 1)) >= 0) { n++; if (/\b(?:acess\w*|abr[aei]\w*|entr[ae]\w*|visit\w*|digit\w*|cli(?:que|c)\w*|v[aá] (?:em|ate|para)|pel[oa] site|no site|em|link|confir\w+|verif\w+|pag\w+|regulariz\w+|baix\w+|visit|open|go to|click|abra|ingres\w+)\b[^.!?\n]{0,30}$/.test(f.slice(Math.max(0, i - 50), i))) return false; } return n > 0; };
    // Pedido de entrar com CPF ou senha: só é rotina quando TODO link é do mesmo domínio de quem escreve ou de endereço oficial conferido
    const linksReais = urls.concat(destinosLinks).filter(u => u.host && !citado(u) && !ehDe(u, REDES_E_LOJAS));
    const querLogin = pedeLogin(semLinks), loginFora = querLogin && linksReais.some(u => u.deTerceiros || !(u.official && !PLATAFORMAS.has(u.reg) || u.reg === senderReg && !provider.free && !senderLook));
    if (loginFora && linksReais.some(u => !u.official && !u.rastreio && !NEUTRAS.has(u.reg) && u.reg !== senderReg) && senderDomain && !provider.free) addSignal({ id: "login_fora", label: "Pede CPF ou senha num site que não é o de quem enviou", pts: 14, sev: "med", types: ["credential_harvest", "website_spoofing"], ms: 1, matches: [...new Set(linksReais.filter(u => !u.official && u.reg !== senderReg).map(u => u.host))].slice(0, 3) });
    // "Telefone: 11 0000-0000" sozinho na linha, no rodapé de empresa conhecida, é o contato dela, não um pedido para ligar
    const semContato = officialSender ? semLinks.replace(/(^|\n)[^\S\n]{0,20}(?:telefones?|tel|fone|sac)[^\S\n]{0,3}[.:]{1,2}[^\S\n]{0,3}[\d() +-]{8,24}(?=[^\S\n]{0,20}(?:\n|$))/g, "$1") : semLinks;
    const foneSoContato = !!(input.senderVerified && officialSender && phone && !semContato.split(/[.!?\n]/).some(x => FALE_POR_FORA.test(x) && TEL_SOLTO.test(x)));
    const entrega = !!(loginFora || pix.length || pedeSegredo(foraDoAviso) || pedeEntregar || entregaAlgo(semContato, !!phone));
    // CPF E senha na mesma frase: é a chave da conta. Fora do site de quem escreve, em nome de empresa conhecida, nunca fica abaixo de Alto
    const cpfESenha = querLogin && semLinks.split(/[.!?\n]+/).some(x => x.length < 6000 && /\bcpf\b/.test(x) && /\bsenha\b/.test(x) && PEDE_LOGIN.test(x));
    const loginFalso = cpfESenha && loginFora && (officialSender || brandsMentioned.length > 0 || !!senderDomain && !provider.free && nomeAlheio(addr.display, senderDomain));
    const daCasa = u => !u.deTerceiros && semFlagGrave(u) && !!u.host && (!provider.free && !senderLook && !!senderReg && registeredDomain(u.host) === senderReg || (u.official && !PLATAFORMAS.has(registeredDomain(u.host))) || ehDe(u, REDES_E_LOJAS) || officialSender && ehDe(u, LINKS_DE_APP)) || citado(u);
    const nomeProprio = !!senderLabel && senderLabel.length >= 4 && foldDisplay.replace(/[^a-z0-9]/g, "").includes(senderLabel.replace(/[^a-z0-9]/g, "")) && !K.BRANDS.some(b => b.re.test(foldDisplay) && !isOfficialFor(senderDomain, b));
    const SO_ASSUNTO = new Set(["credentials", "cta", "urgency", "collab", "financial", "account_alert", "format", "short_link", "threat", "seasonal", "generic_greeting", "personal_data", "sender_digits", "prize", "br_baits", "too_good", "debt_deal", "attachment", "tax_doc", "job", "authority", "emotional", "taxa_antes", "install"]);
    const dominioConhecido = officialSender || reputableSender;
    const conhecido = !!(senderDomain && !provider.free && !senderLook && provado && !["auth_fail", "reply_to", "perfil_bloqueado", "perfil_link", "sender_lookalike"].some(has) && (input.senderVerified || officialSender || reputableSender) && !(senderDomain !== senderReg && PLATAFORMA_ABERTA.has(senderReg)));
    /* Quem escreve é conhecido, TODO link fica na casa dele e o texto não pede nada que se possa roubar: palavras como "limitado", "seus dados",
       "grátis" e "frete" são o assunto, não o golpe. O endereço escrito sozinho nunca basta: um link de fora ou um pedido desses desliga a regra. */
    // Pedido dito de outro jeito (valor + chave, código + "me passa"): fora de propaganda com "cancelar inscrição", também desliga
    const propaganda = /\b(?:cancel\w+ (?:a )?(?:sua )?inscricao|descadastr\w*|cancelar o recebimento|(?:nao (?:quer|deseja|quiser|desejar) mais|parar de|nao) receber|unsubscribe|darse de baja|cancelar (?:la )?suscripcion|preferencias de (?:e-?mail|comunicacao))\b/.test(f);
    const pedeIndireto = !propaganda && (() => { const sp = semFormaPix(semLinks), q = pedidos(sp), p = lerPecas(sp.slice(0, 3000)); return q.includes("codigo") && !TIPO_AUTO[0][1].test(semLinks) || q.includes("dados") || q.includes("dinheiro") && ["pressa", "antes", "terceiro", "paraMim", "foraDoCanal", "chavePix"].some(p) || p("recebedorNovo") || p("trocaConta"); })();
    const institucional0 = !!(conhecido && !entrega && !(querLogin && !dominioConhecido) && !cortado && !faltou.size && !(input.attachments || []).length && !(input.qrUrls || []).length && !anchors.some(a => !a.href && !a.text) && disfarce.invisiveis + disfarce.misturadas < 3
      && urls.length && urls.some(u => u.host && !citado(u)) && urls.concat(destinosLinks).every(daCasa)
      && !pedeIndireto && (dominioConhecido || (!useML || ai.ml < (propaganda ? 0.9 : 0.7)) && !has("threat") && !has("urgency") && !has("account_alert"))
      && !(!input.senderVerified && has("threat") && has("urgency") && /\b(?:conta|acesso|cartao|cpf|cadastro|account|cuenta)\b[^.!?\n]{0,60}\b(?:bloque|suspen|encerrad|cancelad|desativad|locked|limited|clos|bloquead|suspendid)/.test(f))
      && signals.every(s => SO_ASSUNTO.has(s.id) && s.sev !== "critical" && (s.id !== "install" || !/\bapk\b/.test(f) && s.matches.every(m => /^baixe o (?:app|aplicativo)$/.test(fold(m).trim()))) || s.id === "triple" && input.senderVerified || s.id.startsWith("brand_") && s.id !== "brand_link_mismatch" && nomeProprio || /^url_(?:Termos de login|URL muito longa|Sem HTTPS|Domínio com hífens|Muitos subdomínios)/.test(s.id)));
    /* E-mail comum, de quem quer que seja: nenhum pedido de segredo, dinheiro ou programa, nenhuma ameaça à conta, nenhuma imitação e todo link
       na casa de quem escreve (ou no contador de cliques da ferramenta de envio). Sem prova de quem é, sobra a dúvida normal: no máximo Médio baixo.
       Anúncio do Gmail não tem e-mail: a casa é o site do anunciante. */
    const casaReg = !input.anuncio ? senderReg : registeredDomain(hostDe(/^https?:/i.test(input.site || "") ? input.site : "https://" + (input.site || "")));
    // Botão "fale conosco" no WhatsApp: abre conversa, não some com ninguém. Com vaga, prêmio ou dinheiro no assunto, continua contando
    const zapDeContato = u => /^(?:wa\.me|api\.whatsapp\.com)$/.test(u.host) && !u.contaFalsa && !["job", "prize", "br_baits", "account_alert", "threat"].some(has) && (!useML || ai.ml < 0.65);
    const linkNormal = u => citado(u) || zapDeContato(u) || !!u.host && !u.deTerceiros && semFlagGrave(u) && (daCasa(u) || casaReg && registeredDomain(u.host) === casaReg || u.rastreio || u.official || zapDeContato(u) || NEUTRAS.has(registeredDomain(u.host)) || PLATAFORMAS.has(registeredDomain(u.host)) || !!input.senderVerified && !!u.rank);
    const semMiuda = semRodape(foraDoAviso).replace(/https?:\/\/\S+|\bwww\.\S+/g, " ").replace(/\b(?:isencao d[ae]|sem|isent[oa] d[ae]|zero|nenhuma) taxas?(?: de (?:inscricao|matricula|adesao|entrega))?\b/g, " ").replace(/\b(?:voce )?ganh(?:e|ou) (?:ate |mais )?(?:\d{1,2} ?%(?: de desconto| off)?|r\$ ?\d{1,2}(?:,\d\d)? de desconto|frete gratis|(?:um )?cupom)(?!\w)/g, " ");
    // O endereço escrito pode ser falso: sem o selo, um contador de cliques que não mostra o destino não confirma ninguém
    const confirmado = !!(conhecido && (input.senderVerified || dominioConhecido && urls.concat(destinosLinks).every(daCasa)));
    // Quem o ISCA não conhece só entra com cara de propaganda ("cancelar inscrição", desconto) ou com texto que a IA acha normal. Conta, documento, vaga e dado
    // no assunto, ou presente sem desconto nenhum escrito, pedem mais certeza; "Pix" como forma de pagamento não é assunto de dinheiro
    const assuntoSerio = ["job", "br_baits", "debt_deal", "tax_doc", "account_alert", "threat", "authority", "emotional", "attachment", "credentials", "personal_data", "collab"].some(has) || signals.some(s => s.id === "financial" && !s.matches.every(m => /^(?:pix|cart[aã]o|boletos?)$/i.test(m)));
    const caraDeComum = dominioConhecido || !useML || (propaganda || OFERTA_TXT.test(semMiuda)) && !((assuntoSerio || !/\d ?%|\bcupom\b/.test(semMiuda) && !(propaganda && nPal > 150)) && ai.ml >= 0.9) || ai.ml < (assuntoSerio ? 0.3 : 0.65);
    const usaNomeAlheio = !!senderDomain && !provider.free && !input.senderVerified && nomeAlheio(addr.display, senderDomain)
      // Só pesa quando a mensagem chama para entrar, pagar ou dar dados: citar uma empresa num boletim é normal
      && /\b(?:(?:faca|fazer|efetue) (?:o )?log-?in|log ?in|sign ?in|inicia(?:r)? sesion|entr(?:e|ar) (?:na|com)|acess(?:e|ar) (?:a |na )?(?:sua|minha) conta|senha|password|contrasena|cpf|pix|cartao|pague|pagar|pagamento|confirme|atualize|valide)\b/.test(foraDoAviso);
    const comum = !!(caraDeComum && !usaNomeAlheio && (senderDomain ? !provider.free && !senderLook && provado : input.anuncio && casaReg) && !["auth_fail", "reply_to", "perfil_bloqueado", "perfil_link", "sender_lookalike", "sender_nome", "display_email"].some(has)
      && !(senderDomain !== senderReg && PLATAFORMA_ABERTA.has(senderReg)) && !entrega && !querLogin && !pedeIndireto && !cortado && !faltou.size && !(input.attachments || []).length && !(input.qrUrls || []).length && !anchors.some(a => !a.href && !a.text) && disfarce.invisiveis + disfarce.misturadas < 3
      && (urls.length > 0 || !anchors.length && (!useML || ai.ml < 0.3)) && urls.concat(destinosLinks).every(linkNormal) && !AMEACA_CONTA.test(semMiuda) && (confirmado || !ISCA_FORTE_TXT.test(semMiuda) && !lerPecas(semFormaPix(semMiuda).slice(0, 3000))("chavePix"))
      && signals.every(s => (SO_ASSUNTO.has(s.id) || ["triple", "secrecy", "qr"].includes(s.id)) && s.sev !== "critical" && (s.id !== "install" || !/\bapk\b/.test(f) && s.matches.every(m => /^baixe o (?:app|aplicativo)$/.test(fold(m).trim()))) || s.id.startsWith("brand_") && s.id !== "brand_link_mismatch" && (nomeProprio || confirmado) || /^url_(?:Termos de login|URL muito longa|Sem HTTPS|Domínio com hífens|Muitos subdomínios)/.test(s.id) || s.id.startsWith("url_Encurtador") && urls.filter(u => u.flags.some(fl => /^Encurtador/.test(fl.label))).every(zapDeContato)));
    // Só o selo, de quem o ISCA não conhece: vale para divulgação com "cancelar inscrição". Sem isso, a nota segue a conta normal
    const institucional = institucional0 || comum && confirmado && (dominioConhecido || propaganda);
    if (comum && !institucional) for (let i = signals.length - 1; i >= 0; i--) if (/^(?:taxa_antes|triple)$/.test(signals[i].id)) signals.splice(i, 1);
    /* Divulgação completa (texto longo, com "cancelar inscrição") que leva a um site de fora, sem nada de grave no link, sem pedido, ameaça, isca ou imitação:
       a semelhança que a IA acha nas palavras não basta para acusar. Nunca passa a Baixo, porque o link de fora continua sem prova. */
    const divulga = !comum && !usaNomeAlheio && !institucional && (propaganda || input.senderVerified && dominioConhecido) && (nPal > 120 || nPal > 25 && signals.every(s => ["cta", "format", "seasonal"].includes(s.id) || s.id.startsWith("url_URL muito longa")) && urls.concat(destinosLinks).every(linkNormal)) && !!senderDomain && !provider.free && !senderLook && provado && !entrega && !querLogin && !pedeIndireto && !cortado && !faltou.size && (!phone || foneSoContato) && !(input.attachments || []).length && !(input.qrUrls || []).length
      && !anchors.some(a => !a.href && !a.text) && disfarce.invisiveis + disfarce.misturadas < 3 && !(senderDomain !== senderReg && PLATAFORMA_ABERTA.has(senderReg)) && urls.length > 0 && urls.concat(destinosLinks).every(u => linkNormal(u) || !!u.host && (!u.deTerceiros || NEUTRAS.has(registeredDomain(u.host))) && !u.lookalike && !u.flags.some(fl => fl.sev !== "low"))
      && !AMEACA_CONTA.test(semMiuda) && !ISCA_FORTE_TXT.test(semMiuda) && !lerPecas(semFormaPix(semMiuda).slice(0, 3000))("chavePix") && !["auth_fail", "reply_to", "perfil_bloqueado", "perfil_link", "sender_nome", "display_email", "credentials", "personal_data", "account_alert", "threat", "job", "br_baits", "debt_deal", "tax_doc", "install", "taxa_antes"].some(has)
      && signals.every(s => SO_ASSUNTO.has(s.id) && s.sev !== "critical" || /^url_(?:URL muito longa|Sem HTTPS|Muitos subdomínios)/.test(s.id));
    /* Selo em conta que fala como golpe: conta ameaçada, isca forte, história ou sinal alto que e-mail comum não tem. O desconto do selo encolhe */
    const perigo = !comum && !institucional && ((!useML || ai.ml >= 0.7) && (AMEACA_CONTA.test(semMiuda) || ISCA_FORTE_TXT.test(semMiuda) || pedeIndireto || querLogin || !!phone && !dominioConhecido) || signals.some(s => HIST_IDS.has(s.id) || (s.sev === "critical" || s.sev === "high" && (!useML || ai.ml >= 0.5)) && !SO_ASSUNTO.has(s.id) && s.id !== "triple"));
    if (institucional) {
      for (let i = signals.length - 1; i >= 0; i--) if (/^(?:taxa_antes|triple)$|^brand_/.test(signals[i].id)) signals.splice(i, 1);
      signals.forEach(s => { s.pts = Math.min(s.pts, 4); s.sev = "low"; if (s.id === "credentials") s.label = "Fala de senha ou código, mas não pede para você passar a ninguém"; if (s.id === "personal_data") s.label = "Fala de dados pessoais, mas não pede para você enviar"; if (s.id === "threat") s.label = "Usa palavras como “limitado” ou “cancelado”, sem ameaçar você"; });
    }

    // Código de entrada, sem ninguém pedindo que você passe o código: o remetente é conhecido e não há link nem botão (só o código), ou todo link é do próprio site
    const mandaCodigo = !!senderDomain && !provider.free && !senderLook && provado && !entrega && !phone && !cortado && !(input.attachments || []).length && !(input.qrUrls || []).length && TIPO_AUTO[0][1].test(semLinks) && !brandsMentioned.some(b => !isOfficialFor(senderDomain, b))
      && signals.every(s => ["credentials", "cta", "urgency", "format", "generic_greeting", "short_link", "personal_data"].includes(s.id) || s.id.startsWith("url_Termos de login"));
    const codigoProprio = !mandaCodigo ? "" : !urls.length && !anchors.length && conhecido && !/\b(?:link|botao|button|click|clique|enlace|boton)\b/.test(f) ? "conhecido" : urls.length && urls.concat(destinosLinks).every(u => registeredDomain(u.host) === senderReg && semFlagGrave(u)) ? "proprio" : "";

    /* Código ENTREGUE para você digitar no próprio site ou aplicativo: está escrito na mensagem, ninguém pede de volta e nenhum link sai da casa.
       Sem prova de quem é (nem selo, nem endereço conhecido), um link da "casa" pode ser do golpista: fica em Médio. */
    const codigoEntregue = !!senderDomain && !provider.free && !senderLook && provado && !entrega && !querLogin && !pedeIndireto && !cortado && !faltou.size && !(input.attachments || []).length && !(input.qrUrls || []).length && !anchors.some(a => !a.href && !a.text)
      && /\b(?:codigo|code|otp|clave|token)\b/.test(semLinks) && /(?<![\d.,/$-])(?:\d{4,8}|\d{3}[ -]\d{3})(?![\d/-]|[.,]\d)/.test(semLinks) && !AMEACA_CONTA.test(semMiuda) && urls.concat(destinosLinks).every(linkNormal)
      && !["auth_fail", "reply_to", "perfil_bloqueado", "perfil_link", "sender_nome", "display_email"].some(has) && signals.every(s => s.sev !== "critical" && ["credentials", "cta", "urgency", "format", "generic_greeting", "short_link", "personal_data", "financial", "seasonal"].includes(s.id) || /^url_(?:Termos de login|URL muito longa|Sem HTTPS|Muitos subdomínios)/.test(s.id) || s.id.startsWith("fact_bank_") && officialSender)
      ? (conhecido ? "casa" : !urls.length ? "sem link" : "link") : "";
    if (codigoEntregue) for (let i = signals.length - 1; i >= 0; i--) {
      if (codigoEntregue === "casa" && signals[i].id.startsWith("fact_bank_")) signals.splice(i, 1);
      else if (signals[i].id === "credentials") Object.assign(signals[i], { pts: 4, sev: "low", label: "Fala de senha ou código, mas não pede para você passar a ninguém" });
    }
    // Pix copia e cola do pedido, em endereço oficial, com o nome da própria empresa dentro do código: é o jeito normal de pagar. Continua sendo dinheiro saindo: Médio
    const recebePix = (/000201\d{4}[\s\S]{0,400}?59\d\d([a-z0-9 .&*-]{3,25}?)60\d\d/i.exec(body) || [])[1] || "";
    const pixDePedido = !!(recebePix && officialBrand && officialSender && provado && fold(officialBrand.name).split(/[^a-z0-9]+/).some(w => w.length >= 4 && fold(recebePix).includes(w)) && (!phone || phone[0].startsWith("000201")) && !chaveNoTexto && !cortado && !(input.attachments || []).length
      && urls.concat(destinosLinks).every(linkNormal) && !["auth_fail", "reply_to", "prize", "perfil_bloqueado"].some(has) && signals.every(s => s.sev !== "critical"));

    // "Mude a sua senha" como conselho, com todo link no site de quem escreve: ninguém pediu a senha
    if (!entrega && !querLogin && conhecido && urls.concat(destinosLinks).every(daCasa)) signals.forEach(s => {
      if (s.id === "credentials" && s.matches.every(m => /^(?:senhas?|password)$/i.test(String(m))) && !/\b(?:senhas?|passwords?)\b/.test(semLinks.replace(CRIA_SENHA, " "))) Object.assign(s, { pts: 4, sev: "low", label: "Fala de senha ou código, mas não pede para você passar a ninguém" });
    });
    // Empresa conhecida falando da cobrança dela, com todo link (já desembrulhado) no site dela, sem telefone, chave, senha ou anexo: dúvida, não acusação
    const cobraEmCasa = dominioConhecido && conhecido && urls.length > 0 && urls.concat(destinosLinks).every(daCasa) && !querLogin && !pedeIndireto && !phone && !pix.length && !cortado && !faltou.size && !chaveNoTexto && !pedeEntregar && !pedeSegredo(foraDoAviso) && !(input.attachments || []).length && !(input.qrUrls || []).length
      && signals.every(s => SO_ASSUNTO.has(s.id) && s.sev !== "critical" || /^url_(?:Termos de login|URL muito longa|Muitos subdomínios)/.test(s.id));

    const topSim = ai.phish[0] ? ai.phish[0].similarity : 0;
    // A história parece golpe E ela pede algo: sinal próprio. Não vale para remetente confiável, aviso ou boletim.
    // Aviso comum: ninguém manda pagar, entregar dado nem clicar às cegas, e nada na mensagem leva para fora do que é oficial
    const soSinaisDeAviso = signals.every(s => s.sev !== "critical" && (AVISO_COMUM_IDS.has(s.id) || s.id === "roteiro_golpe"));
    const avisoComum = input._avisoComum === false ? false : (() => {
      if (useML && ai.ml >= 0.85) return false;
      if (f.length > 6000 || phone || pix.length || cortado || (input.attachments || []).length || (input.qrUrls || []).length || anchors.some(a => !a.href)) return false;
      if (!soSinaisDeAviso || lerPecas(f)("trocaConta")) return false;
      if (!semSiteDeFora() || urls.some(u => !u.official && !NEUTRAS.has(registeredDomain(u.host)) && !mesmaOrg(u.host) && !ehDe(u, REDES_E_LOJAS)) || pedeSegredo(foraDoAviso) || pedeEntregar || disfarce.invisiveis + disfarce.misturadas >= 3) return false;
      const fr = semRodape(foraDoAviso).replace(/https?:\/\/\S+/g, " ").split(/[.!?\n]+/), casa = CASA.test(foraDoAviso) || urls.length > 0 && urls.every(u => u.official);
      if (PORTA_CEGA.test(semRodape(foraDoAviso).replace(/\b(?:nao|nunca|sem|nem)\b(?: [a-z]+){0,4} links?\b/g, " ")) || lerPecas(f)("foraDoCanal")) return false;
      if (fr.some(x => MANDA_DINHEIRO.test(x) && (!CASA.test(x) || PIX_NA_MAO.test(x)))) return false;
      // O lugar seguro ("consulte no aplicativo") só desculpa a frase em que está: colado no fim do golpe não apaga a ordem com pressa
      if (fr.some(x => !CASA.test(x) && ORDEM.test(x) && (APERTO.test(x) || lerPecas(x)("ameaca") || MEXE_NA_CONTA.test(x)))) return false;
      if (fr.some(x => !CASA.test(x) && APERTO.test(x) && lerPecas(x)("ameaca")) && fr.some(x => !CASA.test(x) && ORDEM.test(x))) return false;
      if ((f.match(/\b(?:your|you|the|please|account|usted|su cuenta|haga|ingrese)\b/g) || []).length > 1) return false; // estas listas são em português
      // Digitar o CPF ou a senha no próprio site oficial escrito ali é entrar na conta; em qualquer outro lugar é entregar
      if (fr.some(x => MANDA_DADO.test(x) && !/\bcodigo na tela\b|\bcodigo (?:\d{3,8}|de rastreio|informado)\b|\bao entregador\b/.test(x)) && !(urls.length && urls.every(u => u.official))) return false;
      // Pressa sem dizer onde resolver é a cara do golpe; taxa ou valor a pagar, também
      const lp = lerPecas(semRodape(foraDoAviso));
      if (!casa && (APERTO.test(foraDoAviso) || has("taxa_antes") || lp("valor") && (lp("taxa") && lp("antes") || lp("ganho") || lp("volta")))) return false;
      if (/\b(?:agencia e conta|(?:nov[ao]|outr[ao]) (?:conta|chave)|conta d[ao] (?:noss\w+|filial)|mesma senha|manter (?:a )?senha|esportula|por conta do candidato|\d ?x|entrada de)\b/.test(foraDoAviso) && !/\bmesma senha de sempre\b/.test(foraDoAviso)) return false;
      if (has("bank_update") && !signals.find(s => s.id === "bank_update").matches.every(m => /prova de vida/.test(m))) return false;
      // Quem oferece ganho, vaga, crédito ou favor não está dando aviso
      if (/\b(?:ganh(?:e|ei|ou)|premi\w+|sorte\w+|gratis|bonus|resgat\w+|renda|vaga(?! nao)|emprestimo|lucro|invest\w+|empresta|adianta\w*|heranca|doe|doacao|contemplad\w+|voce (?:tem|possui) (?:r\$|um credito|saldo|valor)|parabens|cupom|pontos)\b/.test(foraDoAviso) && (!casa || lp("valor") && (lp("volta") || lp("taxa") || lp("pagar") && lp("ganho")))) return false;
      return casa ? "casa" : "aviso";
    })();
    const pede = (oferece ? pedeFora : pedidos(textoIA === semPix ? f : fold(textoIA))).filter(k => !(k === "acesso" && avisoComum)), baseConfiavel = trusted || (reputableSender && linksClean) || treino.confiavel || input.senderVerified && !entrega || institucional || comum || divulga || !!codigoEntregue || (boletim && !trechoGolpe) || conscientizacao || conselho;
    if (trechoBloqueio && !pede.length && !baseConfiavel && !boletim) addSignal({ id: "roteiro_golpe", label: "Um trecho diz que sua conta será bloqueada e manda você falar com um número", pts: 16, sev: "high", types: [], matches: [] });
    // Pedido dito com outras palavras: valor + pagamento, conta + senha. Só vale com a IA bem segura e sem nada que acalme (retirada, "de sempre", "já está pago")
    const pc = lerPecas(foraDoAviso.length > 1500 ? "" : foraDoAviso);
    const pedeAmplo = pc("valor") && (pc("pagar") || pc("taxa") || pc("manda") || pc("pedeAjuda")) || pc("pagar") && (pc("taxa") || pc("chavePix") || pc("terceiro")) && (pc("antes") || pc("pressa") || pc("manda")) || pc("segredoConta") && (pc("manda") || pc("laranja")) || pedeSegredo(foraDoAviso);
    if (!pede.length && pedeAmplo && ai.ml >= 0.86 && !oferece && !descontoDeCurso(f) && !["calma", "semCusto", "jaPago", "naoPrecisa"].some(pc)) pede.push(!pedeSegredo(foraDoAviso) && (pc("valor") || pc("pagar")) ? "dinheiro" : "dados");
    // Todos os links na casa de quem escreve ou em site oficial: loja e escola também mandam pagar. Aí a IA precisa estar quase certa
    const naCasa = !!urls.length && senderDomain && !provider.free && !senderLook && !linkDeFora && urls.concat(destinosLinks).every(u => !u.deTerceiros && semFlagGrave(u));
    if (useML && !avisoAuto && ai.ml >= (naCasa ? 0.97 : 0.75) && pede.length && !(liquidacao && pede.every(k => k === "dinheiro" || k === "acesso")) && !baseConfiavel && !SO_CANAL_OFICIAL(f) && signals.reduce((s, x) => s + x.pts, 0) < 26) {
      const NOME = { dinheiro: "dinheiro", codigo: "um código", acesso: "que você entre ou instale algo", dados: "seus dados" };
      const quer = pede.map(k => NOME[k]); const lista = quer.length > 1 ? quer.slice(0, -1).join(", ") + " e " + quer[quer.length - 1] : quer[0];
      const trechos = pede.map(k => { const m = PEDE[k].exec(f) || (k === "dinheiro" ? PC.valor.exec(f) || PC.pagar.exec(f) : null); return m ? content.slice(m.index, m.index + m[0].length).trim().slice(0, 90) : ""; }).filter(Boolean);
      addSignal({ id: "roteiro_golpe", label: `A história é parecida com golpes conhecidos e pede ${lista}`, pts: ai.ml >= 0.85 ? 16 : 13, sev: "high", types: [], matches: trechos });
    }
    // A IA quase certa também basta sem pedido escrito (golpe contado em voz passiva, "só falta…", outro idioma), desde que nada na mensagem acalme
    const calmo = ["calma", "semCusto", "jaPago", "naoPrecisa", "noApp"].some(pc) || avisos.length > 0 || AVISO_GOLPE.test(f);
    if (useML && !avisoAuto && ai.ml >= 0.9 && !liquidacao && !(descontoDeCurso(f) && urls.every(semFlagGrave)) && !calmo && !naCasa && !oferece && !avisoComum && !baseConfiavel && pc.texto.split(/\s+/).length >= 10 && !codigoEntregue && !has("roteiro_golpe") && !SO_CANAL_OFICIAL(f) && signals.reduce((s, x) => s + x.pts, 0) < 26)
      addSignal({ id: "roteiro_golpe", label: "A história é muito parecida com golpes conhecidos", pts: 13, sev: "high", types: [], matches: [] });
    if (input._trecho && !institucional && !(codigoProprio && ai.ml < 0.3)) addSignal({ id: "trecho_golpe", label: "Um trecho da mensagem, lido sozinho, parece golpe: o resto do texto pode estar ali para disfarçar", pts: 16, sev: "high", types: ["deceptive", "social_engineering"], matches: [input._trecho.texto.replace(/\s+/g, " ").trim().slice(0, 120)] });
    const crit = signals.filter(s => s.sev === "critical").length;
    const trustKind = trusted ? "official" : (reputableSender && linksClean && !has("auth_fail") && !has("reply_to")) ? "reputable" : null;
    // Marketing comum: o único pedido é "clique no botão" e todos os links são do próprio remetente
    const soCtaDaCasa = !!(urls.length && urls.every(u => mesmaOrg(u.host) || ehDe(u, REDES_E_LOJAS)) && signals.length && signals.every(s => ["cta", "format", "seasonal"].includes(s.id)));
    // Selo azul do Gmail (BIMI): o dono do domínio do remetente foi confirmado. Só a extensão no Gmail informa isso.
    // Não vale se há link para site desconhecido de fora: conta verdadeira invadida manda o golpe por fora (ex.: "PDF" que é link)
    const daCasaOuNome = u => daCasa(u) || !u.deTerceiros && semFlagGrave(u) && !!u.host && (mesmaOrg(u.host) || curtoDaMarca(u.host)); // só para o desconto do selo; "entrega" já cuidou do pedido
    const verificado = !!(input.senderVerified && senderDomain && !senderLook && !provider.free && !has("sender_lookalike") && !urls.concat(destinosLinks).some(u => !citado(u) && (u === linkDeFora && !u.rastreio || u.host && !u.official && !u.rank && !u.rastreio && !daCasaOuNome(u) && !PLATAFORMAS.has(registeredDomain(u.host)))) && !urls.some(u => u.flags.some(fl => fl.sev === "critical")));
    const semVetor = !!(urls.length && !(pedeForte && useML && ai.ml >= 0.85 && !topRank(senderReg)) && senderDomain && !provider.free && !senderLook && !has("sender_lookalike") && !linkDeFora);
    const soAviso = SO_CANAL_OFICIAL(f) && !urls.length && signals.every(s => ["financial", "seasonal", "format", "cta"].includes(s.id));
    // Quem responde "isso é golpe, já apaguei" leva a mensagem original citada embaixo: o texto citado não é pedido de quem respondeu
    const relato = (() => {
      const m = /(?:^|\n)[^\n]{0,200}\b(?:escreveu|wrote):[ \t]*\n([\s\S]*)$/i.exec(body); if (!m) return false;
      const topo = fold(body.slice(0, m.index)), cit = m[1].split("\n").filter(l => l.trim());
      return cit.length > 0 && cit.every(l => /^\s*>/.test(l)) && /\b(?:e|eh|parece|muito) (?:um |uma |claramente |mais um )?(?:tentativa de )?(?:golpe|phishing|fraude|fals[oa]|fake|spam)\b|\bnao (?:clique|clica|abra|abre|caia|cai|responda|responde)\b/.test(topo) && !/\b(?:nao (?:e|eh|parece)|achei|achava|pensei|verdade|verdadeir[oa]|real|seguro|faz|faca|pode)\b/.test(topo) && !VIRADA_AVISO.test(topo.replace(/\baqui\b/g, " "))
        && /\b(?:iss[oa]|ess[ea]|est[ea]|isto|aquil[oa])\b[^.!?\n]{0,30}\b(?:e|eh|parece) /.test(topo) && !phone && !pix.length && !SIGILO_ALGUEM.test(f)
        && !pedidos(topo).length && !PEDIDO_DIRETO_RE.test(topo.replace(/\bnao (?:clique|clica|abra|abre|caia|cai|responda|responde)\b/g, " ")) && !/https?:|www\./.test(topo) && !urls.length && !(input.attachments || []).length && !signals.some(s => s.source !== "conteúdo" && s.sev === "critical");
    })();
    // Resposta de quem já tratou a mensagem como golpe ("isso é golpe, já apaguei", "não clique"): os sinais vêm da parte citada. Só vale se a citação
    // não deixa caminho nenhum para o golpista (telefone, conta, chave, programa, visita, "responda") e quem escreve não pede nada
    const respostaHonesta = relato && (() => {
      const i = body.search(/\b(?:escreveu|wrote):[ \t]*\n/i), topo = fold(body.slice(0, i)), cit = fold(body.slice(i));
      return topo.length <= 400 && /\b(?:iss[oa]|ess[ea]|est[ea]|isto)\b(?: \S+){0,2} (?:e|eh) (?:um |uma |claramente |mais um )?(?:tentativa de )?(?:golpe|phishing|fraude|falso)\b/.test(topo) && /\b(?:(?:ja |eu )?(?:apaguei|bloqueei|denunciei|exclui|ignorei|deletei)|apague|bloqueie|denuncie|nao (?:clique|clica|abra|abre|caia|cai|responda|responde))\b/.test(topo)
        && !pedeSegredo(topo) && !/\d{4}|r\$/.test(cit.replace(/^[^\n]*\n/, "")) && !/\b(?:respond\w+|lig(?:ue|ar)|telefone|whats\w*|zap|chave|pix|transf\w+|deposit\w+|agencia|favorecid\w+|instal\w+|baix(?:e|ar)|anydesk|teamviewer|rustdesk|motoboy|portador|entregue|por aqui|neste (?:canal|numero|e-?mail)|nesta conversa|nao conte)\b/.test(cit)
        && !signals.some(s => s.source !== "conteúdo" && !HIST_IDS.has(s.id) && s.id !== "roteiro_golpe" && s.id !== "pede_segredo" && (s.sev === "critical" || s.sev === "high"));
    })();
    // Remetente oficial e todos os links no site oficial, sem telefone, anexo nem pedido de código ou de resposta: não há por onde o golpista ganhar
    const oficialSemVetor = !!(trusted && !pedidos(foraDoAviso).includes("dinheiro") && urls.length && !destinosLinks.length && urls.every(u => u.official && !u.deTerceiros && semFlagGrave(u)) && !phone && !(input.attachments || []).length && !pedidos(foraDoAviso).includes("codigo") && !pedidos(foraDoAviso).includes("dados") && !pedeSegredo(f) && !has("reply_bait")
      && !pix.length && !/\b[0-9a-f]{8}-[0-9a-f]{4}-|\b(?:instal\w+|baix(?:e|ar)|anydesk|teamviewer|rustdesk|whatsapp|zap)\b/.test(f.replace(/https?:\/\/\S+/g, " ")));
    // Aviso que só manda ver no app, no site ou na agência, sem dizer para clicar, responder ou passar nada: não há por onde o golpista ganhar
    const temHistoria = signals.some(s => HIST_IDS.has(s.id) || s.sev === "critical"), semPorta = !temHistoria && !phone && !pix.length && !(input.attachments || []).length && !(input.qrUrls || []).length && urls.every(u => u.official && !u.deTerceiros && semFlagGrave(u)) && !dominioDeFora();
    const soNoCanal = semPorta && !pedeSegredo(f) && pc("noApp") && !["foraDoCanal", "convite", "terceiro", "paraMim", "apuro", "pedeAjuda", "telaDividida"].some(pc) && signals.every(s => ["financial", "personal_data", "br_baits", "account_alert", "threat", "format", "seasonal", "credentials", "short_link", "generic_greeting", "debt_deal"].includes(s.id))
      && !/\b(?:clique|responda|envie|enviar|mande|informe|preencha|baixe|instale|digite|codigo|autoriz\w+|aceit\w+|compartilhe|ligue (?:para|agora|ja)|copie|leia o qr|gere o pix)\b/.test(foraDoAviso) && !(/\bdesconto\b/.test(foraDoAviso) && pc("pagar"));
    // Conversa de todo dia: conta dividida, retirada no balcão, "de sempre", "já paguei". Sem pressa, sem desculpa e sem sinal que não seja só o assunto
    const rotina = semPorta && !pedeSegredo(f) && !urls.length && ["calma", "jaPago", "racha", "semCusto", "naoPrecisa", "pessoalmente"].some(pc) && !["pressa", "desculpa", "segredo", "foraDoCanal", "convite", "paraMim", "apuro", "segredoConta"].some(pc) && signals.every(s => ["financial", "personal_data", "threat", "format", "seasonal", "attachment", "prize", "sender_invalid", "authority", "collab"].includes(s.id));
    // Há por onde o dinheiro ou o segredo sair: link de fora, telefone, outra pessoa, chave, segredo. "Pague até sexta, segunda via no app" não tem
    const temDestino = linkDeFora || urls.some(u => !u.official && !mesmaOrg(u.host)) || !!phone || pix.length > 0 || pedeSegredo(foraDoAviso) || pedidos(foraDoAviso).includes("codigo") || ["terceiro", "paraMim", "recebedorNovo", "chavePix", "contaSegura", "foraDoCanal", "segredo", "pedeAjuda", "dizCodigo", "reserva", "primeiroPaga", "laranjaUso", "trocaConta"].some(pc) || pc("valor") && (pc("investe") || pc("pagar") && ["desculpa", "parente", "apuro"].some(pc))
      || signals.some(s => s.sev === "critical" || HIST_IDS.has(s.id) || s.sev === "high" && ["secrecy", "crypto", "pedido_no_ar", "personal_data", "reply_bait", "relato_pedido", "install", "bank_change", "thread_hijack", "callback"].includes(s.id));
    // "Frete grátis. Pague com cartão, boleto ou Pix": dizer como dá para pagar não é cobrar. Só vale para propaganda completa (com o
    // "cancelar inscrição"), com todo link no próprio site, sem marca famosa, preço de isca, só Pix, chave ou pedido de dado.
    // "Só hoje" e "última chance" são normais em loja: não contam aqui, porque o conselho já manda pesquisar a loja antes de comprar
    const fLoja = f.replace(/https?:\/\/\S+/g, " ").replace(/\b(?:voce )?ganh(?:e|ou) (?:ate |mais )?(?:\d{1,2} ?%(?: de desconto| off)?|r\$ ?\d{1,2}(?:,\d\d)? de desconto|frete gratis|(?:um )?cupom)(?!\w)/g, " ");
    const loja = naCasa && !brandsMentioned.length && !pix.length && !phone && !(input.attachments || []).length && !(input.qrUrls || []).length && !faltou.size
      && signals.every(s => s.id === "urgency" && s.sev !== "critical" || s.id === "roteiro_golpe" && s.matches.length > 0 && s.matches.every(x => /^(?:pague|pagar|pagando) (?:com|no|em|via|pelo) (?:o )?(?:pix|cart[aã]o|boleto)$/i.test(String(x).trim())) || ["financial", "too_good", "prize", "format", "seasonal", "cta"].includes(s.id) && s.sev !== "critical" && s.sev !== "high")
      && /\b(?:cancel\w+ (?:a )?(?:sua )?(?:inscricao|assinatura d[aeo]s? (?:e-?mails?|novidades))|descadastr\w*|sair d[ae] (?:nossa )?lista|(?:nao (?:quer|deseja|quiser) mais|parar de) receber|para nao receber mais|unsubscribe)\b/.test(f)
      && /\b(?:loja|colecao|compras?|carrinho|ofertas?|desconto|frete|produtos?|livros?|novidades)\b/.test(f)
      && !/\b(?:(?:so|somente|apenas|exclusiv\w+) (?:no|por|pelo|via|com|em) pix|(?:somente|so|apenas) pix|pagamento (?:unico|antecipado|pendente|recusado|em aberto|nao)|pendent\w+|pendencias?|em aberto|em atraso|vagas?|emprego|trabalh\w+|renda|receba|ganh(?:e|ar)|lucr\w+|invest\w+|invist\w+|emprestimo|credito (?:pre|liberado|aprovado)|divida|nome limpo|liber\w+|retid\w+|cobranca|debitos?|seu (?:pedido|envio|pacote)|sua (?:compra|entrega|encomenda)|pague (?:o|a|agora|hoje|ja)|taxa|tarifa|chave|fatura|2a via|segunda via|vencid\w+|venc\w+ (?:hoje|em)|bloque\w+|suspens\w+|cpf|rg|senha|codigo de (?:seguranca|verificacao)|premio|ganhou|ganhador\w*|sorte\w*|contemplad\w*|resgat\w*|cashback|leilao|apreendid\w*|receita federal|estoque da|sem (?:direito a )?(?:devoluc\w+|troca)|nao (?:aceitamos|fazemos|ha|tem) (?:troca|devoluc\w+)|doe|doar|doac\w+|contribu\w+|vaquinha|abrigo|ajude|conta d[oae]|nosso gerente|metade do|sinal de|so o frete|apenas o frete|revend\w+|indi(?:ca|que)\w*|(?:segunda|ultima|proxima) etapa|teste|mensal\w*|por mes|senhas|palavra (?:de acesso|secreta|chave)|palavra-passe|password|passcode|log ?in|pin|clave|contrasena|tarjetas?|card number|numeros? do (?:seu )?cartao|dados do (?:seu )?cartao|cvv|iphone|ipad|macbook|galaxy|playstation|ps5|xbox|notebook|geladeira|smart ?tv|tv \d\d|air ?fryer|whats\w*|zap|telegram|deposit\w*|transf\w*|instal\w*|baix(?:e|ar))\b/.test(fLoja)
      && !/\b(?:[7-9]\d|100) ?%/.test(f);
    const feat = { codigoProprio, codigoEntregue, pixDePedido, cobraEmCasa, loginFalso, cpfNoSite: cpfESenha && !officialSender && !reputableSender, nomeSo: !!nomeSo, divulga, institucional, comum: comum && !institucional, perigo, loginFora, entrega, dominioConhecido, aperta: ['threat', 'urgency', 'account_alert'].some(has), trecho: input._trecho && !institucional && !(codigoProprio && ai.ml < 0.3) ? input._trecho.percent / 100 : 0, avisoComum, loja, smsBanco: has("callback_banco") && signals.every(s => ["callback_banco", "financial", "format"].includes(s.id)), avisoAuto: avisoAuto && !(trechoGolpe && pedidos(foraDoAviso).includes("dinheiro")) ? (autoSemEndereco ? "porta" : avisoAuto) : "", temDestino, guiaOficial: trustKind === "official" && semPorta && urls.length > 0 && !destinosLinks.length && signals.every(x => ["tax_doc", "financial", "format"].includes(x.id)) && !pedeSegredo(f) && !/\b(?:pix|chave|conta|transf\w+|deposit\w+|codigo|senha|whatsapp|zap|instal\w+|baix(?:e|ar))\b/.test(f.replace(/https?:\/\/\S+/g, " ")),
      soConvite: useML && signals.length === 1 && signals[0].id === "cta" && !urls.length && semPorta && !pedeForte && !pedeAmplo,
      soCanalProprio: (pc("noApp") || new RegExp(LIGUE_VERSO.source).test(foraDoAviso)) && semPorta && !urls.length && !pedeForte && !pedeAmplo && !temHistoria && signals.every(x => ["threat", "financial", "account_alert", "urgency", "cta", "format", "generic_greeting", "emotional", "authority"].includes(x.id)),
      historia: signals.some(s => HIST_IDS.has(s.id) && s.pts >= 26) && !baseConfiavel && !naCasa && !oferece, oficialSemPorta: trustKind === "official" && semPorta && !urls.length && !pedeForte && !pedidos(foraDoAviso).includes("dados") && !has("reply_bait") && !["valor", "foraDoCanal", "telaDividida"].some(pc),
      casaComum: naCasa && signals.every(s => ["cta", "financial", "format", "seasonal", "short_link", "attachment"].includes(s.id)), cursoOferta: descontoDeCurso(f) && urls.every(semFlagGrave) && !pede.length && signals.every(s => s.sev !== "critical" && (s.sev !== "high" || s.id === "urgency")), soNoCanal, rotina, semAmplo: pc.texto !== "" && !pede.length && !pedeAmplo && !temHistoria && !/\bcodigo\b/.test(foraDoAviso), sig: signals.map(s => [grupoSinal(s.id), s.pts, s.sev]), soAviso, conselho, conscientizacao, soCtaDaCasa, semVetor, boletim: boletim && !(trechoGolpe && has("threat")), boletimCobra: boletim && has("threat") && /\b(?:pague|regulariz\w*|quite)\b[^.\n]{0,60}\b(?:pix|boleto|taxa)\b/.test(f), perfilOk: !!treino.confiavel, verificado, relato: relato || soAviso2, respostaHonesta, contaPremio: has("relato_premio"), contaPedido: has("relato_pedido"), oficialSemVetor, ml: ai.ml, topSim, legitSim: ai.legitSim, useML, trustKind, roteiro: has("roteiro_golpe"), semPedido: !pede.length && !linkDeFora && !phone,
      oferece, soAssunto: !pedeForte && !pede.includes("dados") && !linkDeFora && !phone, semSaida: !urls.length && !(input.attachments || []).length && !(input.qrUrls || []).length };
    const sc = scoreFeat(feat, PESOS);
    const pH = sc.pH, simScore = sc.sim;
    // Evidência a favor: remetente do domínio oficial da própria marca e links só para sites oficiais/estabelecidos
    const trust = [];
    if (treino.confiavel) trust.push(crit === 0 ? `Você marcou ${treino.confiavel} como remetente de confiança (treino pessoal)` : `Você marcou ${treino.confiavel} como confiável, mas este e-mail tem sinal grave: confira mesmo assim`);
    if (verificado) trust.push(`Remetente verificado pelo Gmail (selo azul): o dono de ${senderDomain} foi confirmado`);
    if (trustKind === "official" && crit === 0) {
      // Sem o cabeçalho, o endereço é só o que está escrito: qualquer um consegue escrever outro
      const conferido = headersRaw && (headerInfo.alinhado === true || /^pass$/.test(headerInfo.auth.dmarc || ""));
      const quem = officialBrand ? `do domínio oficial de ${officialBrand.name} (${senderReg})` : `de domínio oficial (${senderReg})`;
      trust.push(conferido ? "Remetente " + quem : `O endereço escrito é ${quem}, mas sem o cabeçalho não dá para confirmar quem enviou`);
    }
    else if (trustKind === "reputable" && crit === 0) trust.push(`Domínio do remetente é muito acessado e estabelecido (${senderReg}, top ${topRank(senderReg).toLocaleString("pt-BR")} do ranking Tranco)`);
    if (trust.length && headersRaw && headerInfo.auth && /^pass$/.test(headerInfo.auth.dmarc || "")) trust.push("DMARC=pass: o domínio do remetente foi autenticado");
    else if (headersRaw && headerInfo.listUnsub && headerInfo.alinhado === true && crit === 0) trust.push("Envio em massa com descadastro e autenticação alinhada ao remetente");
    if (urls.length && urls.every(u => u.official && !u.deTerceiros && !(u.destinos || []).length)) trust.push("Todos os links levam a domínios oficiais conhecidos");
    if (conscientizacao) trust.push("Parece texto de alerta/educação sobre golpes, sem pedir nada a você");
    const incompleto = Object.keys(INCOMPLETO).filter(k => faltou.has(k));
    if (incompleto.length) trust.length = 0; // sem ler tudo não dá para dizer que está tudo certo
    const percent = sc.percent;
    const level = percent >= 75 ? LEVELS.extreme : percent >= 50 ? LEVELS.high : percent >= 25 ? LEVELS.med : LEVELS.low;

    // Confiança da análise
    const nWords = content.split(/\s+/).filter(Boolean).length;
    let confidence = nWords < 8 ? "Baixa" : nWords < 35 ? "Média" : "Alta";
    if (headersRaw && confidence !== "Baixa") confidence = "Alta";
    if (!senderEmail && confidence === "Alta") confidence = "Média";

    // ---------- Vetores de ataque ----------
    const tScore = {};
    signals.forEach(s => (s.types || []).forEach((t, i) => { tScore[t] = (tScore[t] || 0) + s.pts * (i === 0 ? 1 : 0.6); }));
    ai.phish.forEach((p, i) => { if (p.type && p.similarity > 0.12) tScore[p.type] = (tScore[p.type] || 0) + 22 * p.similarity * (i === 0 ? 1 : 0.5); });
    if (has("generic_greeting") || brandsMentioned.length) tScore.deceptive = (tScore.deceptive || 0) + 4;
    const tTotal = Object.values(tScore).reduce((a, b) => a + b, 0) || 1;
    let attackTypes = Object.entries(tScore).filter(([id]) => K.TYPE_BY_ID[id])
      .sort((a, b) => b[1] - a[1]).slice(0, 4)
      .map(([id, s]) => Object.assign({ share: s / tTotal, score: s }, K.TYPE_BY_ID[id]))
      .filter(t => t.share >= 0.06);
    // Sem sinal e risco baixo: não há "tipo de golpe" para mostrar
    if (level.id === "low" && !signals.length) attackTypes = [];

    // ---------- Checklist Microsoft ----------
    const msFound = new Set(signals.map(s => s.ms).filter(Boolean));
    if (urls.some(u => u.flags.length && !u.official)) msFound.add(1);
    if (urls.some(u => u.lookalike) || (brandsMentioned.length && has("credentials") && urls.length)) msFound.add(10);
    const msChecklist = K.MS_SIGNS.map(s => ({
      ...s,
      status: s.id === 4 ? "manual" : msFound.has(s.id) ? "found" : (s.id === 8 && !headersRaw && !toLine) ? "unknown" : "clear"
    }));

    signals.sort((a, b) => (SEV_ORDER[b.sev] - SEV_ORDER[a.sev]) || (b.pts - a.pts));

    // Na imagem só dá para ver o texto do botão, nunca o endereço que ele abre: o app avisa e pede o link
    const falta = deImagem ? botaoSemConferir(body, input, urls, senderEmail) : "", linkEscondido = falta === "certo", linkTalvez = falta === "talvez";
    // "Mãe, esse é meu número novo", sem pedido nenhum: não é prova de golpe, mas é assim que o do falso parente começa. Só muda o conselho, nunca a nota
    const fnn = nWords <= 60 ? fold(content) : "";
    const parente = /\b(?:mae|maezinha|mamae|pai|paizinho|papai|filh[oa]|vo|vovo|avo|tia|tio|mana|mano|irma|irmao|mom|mum|mommy|dad|daddy|grandma|grandpa|aunt|auntie|uncle|mama|hij[oa]|abuel[oa]|abuelit[oa]|sobrin[oa])\b/.test(fnn) && /\b(?:cambie|cambiado) de (?:numero|celular|telefono)\b|\b(?:numero|celular|telefono) nuevo\b|\bnuevo (?:numero|celular|telefono)\b|\bnew (?:number|phone)\b|\b(?:changed|lost) my (?:number|phone)\b|\b(?:numero|celular|telefone|chip|whats|whatsapp|zap|contato) nov[oa]\b|\bnov[oa] (?:numero|celular|telefone|chip|whats|whatsapp|zap|contato)\b|\b(?:troquei|mudei) (?:de |o |meu |o meu )?(?:numero|celular|telefone|chip|whats|whatsapp|zap)\b/.test(fnn);
    const numeroNovo = level.id === "low" && parente;
    const res = {
      percent, level, confidence, useML, feat, pix, disfarce, temConsolo,
      parts: { heuristic: pH, heuristicPoints: H, ml: ai.ml, lr: ai.lr, nb: ai.nb, similarity: simScore, topSim },
      signals, urls, sender: senderInfo, headers: headerInfo,
      platform: detectPlatform(input.uiText || "", headersRaw, input.platformChoice),
      brandsMentioned: brandsMentioned.map(b => b.name), impersonated: impersonated.map(b => ({ name: b.name, site: b.site })),
      attackTypes, campaigns: ai.phish, legit: { similarity: ai.legitSim, sample: ai.legitSample }, aiTerms: ai.terms,
      msChecklist, ranges, content, subject, body, trust, treino,
      facts: factsHit.map(fx => ({ brand: fx.brand, facts: fx.facts, source: K.SOURCES[fx.source] || null })),
      meta: { words: nWords, cortado, incompleto, linkEscondido, linkTalvez, numeroNovo, parente, remetenteSoNome: deImagem && !!input.sender && !senderEmail, source: input.source || "texto", model: { docs: AI.size, vocab: AI.vocabSize, phishing: AI.phishingCount } }
    };
    if (senderLook && !res.impersonated.some(x => x.name === senderLook.brand.name)) res.impersonated.unshift({ name: senderLook.brand.name, site: senderLook.brand.site });
    urls.forEach(u => { if (u.lookalike && !res.impersonated.some(x => x.name === u.lookalike.brand.name)) res.impersonated.push({ name: u.lookalike.brand.name, site: u.lookalike.brand.site }); });
    // Marca de teste de conscientização: só pelo NOME de um cabeçalho de ferramenta de simulação, nunca pelo texto do e-mail. Não muda a %.
    res.simulation = null;
    if (headersRaw) {
      const sim = Object.keys(headers).find(k => /^x-(?:simulacao[\w-]*|phish[-_]?(?:test|sim)[\w-]*|gophish[\w-]*|knowbe4[\w-]*)$/.test(k));
      // Quem envia escreve o cabeçalho que quiser: só vale com o remetente autenticado (alinhado ou DMARC=pass) e sem falha nem falsificação
      const autenticado = headerInfo.alinhado === true || /^pass$/.test(headerInfo.auth.dmarc || "");
      const suspeito = res.signals.some(x => ["auth_fail", "auth_extra", "self_spoof", "dmarc_unaligned"].includes(x.id));
      if (sim && autenticado && !suspeito) { const orig = headersRaw.match(new RegExp("^(" + sim.replace(/[^\w-]/g, "") + ")\\s*:", "im")); res.simulation = { cabecalho: orig ? orig[1] : sim }; }
    }
    res.gatilhos = gatilhosDe(res);
    res.recommendations = buildRecommendations(res);
    res.headline = buildHeadline(res);
    return res;
  }

  const LEVELS = {
    low: { id: "low", label: "BAIXO", color: "#2ee6a6", summary: "Nenhum sinal forte de phishing. Ainda assim, confira remetente e links antes de agir." },
    med: { id: "med", label: "MÉDIO", color: "#fbbf24", summary: "Há sinais de alerta. Trate como suspeito até confirmar por outro canal." },
    high: { id: "high", label: "ALTO", color: "#fb7a3c", summary: "Forte indício de phishing. Não clique, não responda e não informe dados." },
    extreme: { id: "extreme", label: "EXTREMO", color: "#ff3d6e", summary: "Vários sinais graves de golpe ao mesmo tempo. Não clique, não pague e denuncie." }
  };

  /* ------------------------ Recomendações ---------------------------- */
  const REPORT_STEPS = {
    gmail: ["No computador: abra o e-mail, clique no botão “Mais” (três pontinhos) ao lado de “Responder” e escolha “Denunciar phishing”.", "No app do Gmail: abra o e-mail, toque no botão “Mais” (três pontinhos) no topo e escolha “Denunciar spam”.", "Não use “Cancelar inscrição” em e-mail suspeito — isso confirma ao golpista que seu endereço está ativo."],
    outlook: ["Novo Outlook / Outlook na Web: selecione a mensagem → “Denunciar” → “Denunciar phishing”.", "Outlook clássico (desktop): na faixa de opções, “Denunciar Mensagem” → “Phishing” (orientação da Microsoft).", "Outlook.com: marque a mensagem, clique na seta ao lado de “Lixo eletrônico” → “Phishing” (orientação da Microsoft).", "Microsoft 365 da empresa: avise a TI — o administrador pode enviar a amostra pelo portal de envios do Microsoft Defender."],
    yahoo: ["Abra o e-mail e clique em “Spam” na barra de ferramentas (ou “…” Mais → “Denunciar spam”).", "No app: toque em “…” (Mais) → “Denunciar spam”.", "Se o e-mail imita o próprio Yahoo, acesse sua conta digitando yahoo.com — nunca pelo link."],
    apple: ["Mail/iCloud: mova a mensagem para “Lixo eletrônico”.", "Se o e-mail imita a Apple, encaminhe-o para reportphishing@apple.com."],
    proton: ["Abra a mensagem → menu “…” → “Denunciar phishing”."],
    other: ["No WhatsApp: abra a conversa, toque no nome de quem mandou e escolha “Denunciar”. No SMS: segure a mensagem e escolha a opção de bloquear ou denunciar spam.", "Use a opção “Denunciar phishing” ou “Marcar como spam” do seu provedor de e-mail.", "Se for e-mail corporativo, encaminhe como anexo para a equipe de TI/segurança antes de apagar."]
  };
  const EXTERNAL_CHANNELS = [
    { name: "SaferNet Brasil — canal de denúncias", how: "Denuncie páginas de golpe/phishing", url: "https://new.safernet.org.br/denuncie" },
    { name: "CERT.br — notificação de incidentes", how: "Envie para cert@cert.br com o e-mail original (cabeçalhos completos)", url: "https://www.cert.br/" },
    { name: "APWG — Anti-Phishing Working Group", how: "Encaminhe o e-mail como anexo para reportphishing@apwg.org", url: "https://apwg.org/reportphishing/" },
    { name: "Google Safe Browsing", how: "Denuncie a URL do site falso para ela ser bloqueada nos navegadores", url: "https://safebrowsing.google.com/safebrowsing/report_phish/" },
    { name: "Microsoft Edge", how: "No site suspeito: “…” → Ajuda e comentários → Relatar site não seguro", url: null }
  ];

  // Resumo de uma linha: o que é e o que fazer
  const NOTA_SIMULACAO = "Tem a marca de uma ferramenta de teste de conscientização; a chance não muda. Se a sua empresa faz esses testes, provavelmente é um — mesmo assim, trate como golpe: não clique e denuncie pelo botão de phishing.";
  // O que pode ter ficado sem ler, na ordem em que aparece na frase
  const INCOMPLETO = { corpo: "o texto é grande demais", links: "tem links demais", cabecalho: "o cabeçalho é grande demais", imagem: "tem imagem que eu não consegui ler", anexo: "tem anexo que eu não abri", conversa: "tem mais mensagens na conversa", erro: "uma parte deu erro", cifrado: "o texto está protegido por senha", vazio: "não achei texto na mensagem", ilegivel: "o arquivo não parece um e-mail" };
  function buildHeadline(r) {
    const h = buildHeadlineBase(r), falta = (r.meta && r.meta.incompleto) || [];
    if (falta.length && r.level.id === "low") return `Não deu para ler tudo: ${falta.slice(0, 2).map(k => INCOMPLETO[k]).join(" e ")}. No que eu li não achei sinal forte. Confirme com quem mandou antes de clicar ou pagar.` + (r.simulation ? " " + NOTA_SIMULACAO : "");
    if (!r.simulation) return h;
    // Nunca começa tranquilizando: o aviso de golpe vem primeiro; abaixo de 25% a frase "sem sinais fortes" sai
    return r.level.id === "low" ? NOTA_SIMULACAO : h + " " + NOTA_SIMULACAO;
  }
  // O que o golpe quer, em poucas palavras (a primeira que combinar com os sinais)
  const QUER_CURTO = [
    [["sextortion", "extortion_password"], "faz chantagem para você pagar"],
    [["codigo_dispositivo", "codigo_microsoft", "aparelho_conectado", "le_codigo", "copie_endereco", "code_fwd", "codigo_repassa", "codigo_vindo", "liga_pede_codigo", "codigos_reserva"], "quer entrar na sua conta pelo código que você recebeu"],
    [["credentials", "cred_reuse", "login_terceiro", "hosted_login", "oauth_consent", "form_email", "anexo_escondido", "seed", "palavras_carteira", "documento_senha", "retido_correio", "entrevista_login", "golpe_es_en", "senha_ligacao", "reserva_retida", "passkey_falsa", "senha_desfaz"], "quer a sua senha ou a sua conta"],
    [["clickfix", "install", "macro", "risky_file", "double_ext", "voice_html", "anexo_programa", "anexo_invertido", "abre_no_pc", "apk_mensagem", "visualizador", "teste_script"], "quer que você abra um arquivo ou instale algo"],
    [["conta_alugada"], "quer usar a sua conta para passar dinheiro de crime"],
    [["bank_change", "conta_recebe", "boleto_trocado", "bec"], "quer desviar um pagamento"],
    [["gift_card", "raspe_cartao"], "quer cartões-presente"],
    [["falsa_central", "conta_reserva", "carteira_conecta", "extorsao_ameaca", "tela_banco", "audiencia_video", "emprestimo_engano", "uti_medico", "conta_pessoal", "troco_cheque", "deposito_verificacao", "anuidade_conselho", "inss_devolve", "sem_recibo", "pay_first", "job_fee", "loan_fee", "beneficio_taxa", "sinal_pix", "conta_pix", "pix_terceiro", "pix_pessoa", "advance_fee", "recupera_golpe", "presente_taxa", "toll", "debt_deal", "familiar_emergencia", "achado_cobrado", "venda_presa", "leva_joias", "fura_fila", "emotional", "financial", "bill_discount"], "quer que você mande dinheiro"],
    [["mfa"], "quer o código de segurança que chega para você"],
    [["callback", "ligue_celular", "salario_telefone"], "quer que você ligue para um número deles"],
    [["personal_data", "biometria_pede", "presente_rosto", "reply_bait", "isca_vazamento", "documento_desfaz", "cartao_ingles"], "quer os seus dados"],
    [["get_rich", "dobra_dinheiro", "money_multiplier", "easy_job", "crypto", "money_salary", "prize"], "promete dinheiro fácil"]
  ];
  function buildHeadlineBase(r) {
    const lv = r.level.id;
    const type = r.attackTypes[0] ? r.attackTypes[0].name : "";
    const fact = r.signals.find(s => /^fact_/.test(s.id));
    const fxKey = fact ? (fact.id === "fact_receita" ? "Receita" : fact.id === "fact_correios" ? "Correios" : fact.id === "fact_febraban" ? "Febraban" : fact.id.replace("fact_bank_", "")) : "";
    const fx = fact ? (r.facts.find(x => x.brand.startsWith(fxKey)) || r.facts[0]) : null;
    const factTxt = fx ? " " + fx.facts[0] : "";
    if (lv === "extreme" || lv === "high") {
      const ids = new Set(r.signals.map(s => s.id)), imp = (r.impersonated || [])[0];
      if (!imp && !factTxt && r.meta && r.meta.parente) return "Provável golpe: alguém finge ser da família com número novo. Ligue para o número antigo.";
      const quer = (QUER_CURTO.find(([l]) => l.some(id => ids.has(id))) || [])[1] || "";
      const what = [imp ? "finge ser " + imp.name : "", quer].filter(Boolean).join(" e ") || (/^engenharia social/i.test(type) ? "" : type) || "mensagem muito parecida com golpes conhecidos";
      const act = r.signals.some(s => s.id === "bank_change" || s.id === "bec") ? "Não pague nem transfira: confirme por telefone com quem você já conhece."
        : r.signals.some(s => s.id === "callback") ? "Não ligue para o número da mensagem."
        : r.signals.some(s => ["risky_file", "macro", "attachment"].includes(s.id)) ? "Não abra o anexo nem clique em links."
        : "Não clique, não pague e não informe dados.";
      return `Provável golpe: ${what}.${factTxt} ${act}`;
    }
    if (lv === "med") {
      if (!r.signals.length && !r.feat.avisoAuto) return "Parece com golpes conhecidos, mas não achei uma prova clara. Não responda ainda: confirme pelo app ou pelo número do verso do cartão, nunca pelo número ou link da mensagem.";
      if (r.feat.avisoAuto) return "Parece um aviso automático comum, mas golpista copia esse texto. Não use o botão da mensagem: abra o app ou o site oficial e confira por lá.";
      if (/Sem HTTPS/.test(r.signals[0].label)) return "Suspeito: o link não tem conexão protegida. Confirme pelo app ou site oficial antes de agir.";
      const top = r.signals[0].label.charAt(0).toLowerCase() + r.signals[0].label.slice(1);
      return `Suspeito (${top}). Confirme pelo app ou site oficial antes de agir.`;
    }
    if (r.meta && r.meta.numeroNovo) return "Pode ser verdade, mas o golpe do falso parente começa assim. Ligue para o número antigo antes de responder.";
    if (r.feat.loja) return "Parece propaganda de loja. Se você não conhece a loja, pesquise o nome dela antes de comprar.";
    return "Sem sinais fortes de golpe" + (r.trust && r.trust.length ? `: ${r.trust[0].charAt(0).toLowerCase() + r.trust[0].slice(1)}.` : ".") + ((r.urls || []).length ? " Na dúvida, acesse pelo app oficial em vez do link." : " Na dúvida, confirme com quem mandou.");
  }

  function buildRecommendations(r) {
    const has = id => r.signals.some(s => s.id === id);
    const types = new Set(r.attackTypes.map(t => t.id));
    const lv = r.level.id;
    const now = [];
    if (lv === "extreme" || lv === "high") {
      now.push("Não clique em links, não abra anexos e não responda a esta mensagem.");
      now.push("Não informe senhas, códigos (SMS/token), dados de cartão, CPF ou chave Pix.");
      now.push("Denuncie (veja a aba Denunciar) e guarde um print: ele serve de prova.");
    } else if (lv === "med") {
      now.push("Trate como suspeito: não clique nem baixe nada até confirmar.");
      now.push("Confirme com a empresa/pessoa por outro canal (app oficial, telefone que você já tem, pessoalmente).");
      now.push("Se precisar acessar algo, vá direto pelo app ou digitando o endereço oficial.");
    } else {
      now.push(r.meta.incompleto.length ? "Uma parte desta mensagem não foi lida. Não clique nem pague antes de confirmar com quem mandou." : "Não achei sinal forte de golpe. Mesmo assim, confira quem mandou antes de clicar ou pagar.");
      if (r.feat.avisoAuto === "codigo") now.push("Esse código é só seu: digite apenas no site ou app em que você está entrando e não passe para ninguém.");
      else if (["acesso", "alerta", "mudanca", "redefinir"].includes(r.feat.avisoAuto)) now.push("Foi você? Então está tudo certo. Se não foi, abra o app oficial e troque a senha por lá, sem usar o link da mensagem.");
      if (r.feat.loja) now.push("Não conhece a loja? Procure o nome dela com a palavra “reclamação” e prefira pagar com cartão, que dá para contestar.");
      now.push("Se o pedido for incomum, confirme por outro canal: mensagem escrita por IA pode vir sem nenhum erro.");
    }
    // Troca de conta sozinha (sem link nem anexo): o primeiro passo é confirmar com quem você conhece, antes de denunciar/apagar
    if (has("bank_change") && lv !== "low" && !(r.urls || []).length && !["risky_file", "double_ext", "fake_attachment", "macro", "attachment", "zip_password"].some(has))
      now.unshift("Antes de qualquer pagamento, confirme por telefone com quem você já conhece, num número que você já tinha (nunca o do e-mail).");
    r.impersonated.slice(0, 2).forEach(b => now.push(`Se você tem relação com ${b.name}, abra o app oficial ou digite ${b.site} no navegador para ver se existe alguma pendência real.`));
    if (types.has("bec") || types.has("whaling")) now.push("Pedido de dinheiro/dados bancários: ligue para a pessoa num número que você já tinha (nunca o do e-mail) e siga a regra de dupla aprovação.");
    if (has("callback") || has("callback_banco")) now.push("Não ligue para o telefone do e-mail. Use o número do site oficial ou do verso do cartão.");
    if (has("macro") || has("risky_file") || types.has("attachment")) now.push("Não abra o anexo. Se abriu, NÃO habilite macros/conteúdo e rode o antivírus.");
    if (has("qr") || has("qr_found")) now.push("Não escaneie o QR Code. Se escanear, leia a URL na prévia da câmera e não faça login.");
    if ((lv === "extreme" || lv === "high") && (r.urls || []).some(u => u.flags.length && !u.official)) {
      now.push("Se já abriu o link: só abrir a página já mostra ao golpista seu IP, sua cidade aproximada, o sistema e o navegador. Não digite nada e feche a página.");
      now.push("Se digitou a senha e depois caiu no site verdadeiro, isso NÃO quer dizer que deu certo: os kits de golpe fazem isso de propósito. Troque a senha agora e ative a verificação em duas etapas por aplicativo.");
    }
    if (has("provider_warning")) now.push("O Gmail/Outlook já desconfiou desta mensagem: confie no aviso, não abra links nem anexos.");
    if (has("mfa")) now.push("Nunca repasse nem aprove códigos que você não pediu — nenhum suporte legítimo pede isso.");
    if (has("sextortion")) now.push("Chantagem por e-mail costuma ser blefe em massa: não pague e não responda. Troque a senha citada, se houver.");

    const pid = REPORT_STEPS[r.platform.id] ? r.platform.id : "other";
    const report = { platform: r.platform.id === "unknown" ? "Seu provedor" : r.platform.name, steps: REPORT_STEPS[pid].slice(), channels: EXTERNAL_CHANNELS.slice() };
    if (pid !== "other") report.steps.push(...REPORT_STEPS.other.slice(2));
    r.impersonated.slice(0, 2).forEach(b => report.steps.push(`Avise ${b.name} pelos canais oficiais (${b.site}) — muitas empresas têm um endereço para receber phishing que usa a marca delas.`));

    const safe = [
      "O caminho mais seguro é NÃO usar o link: abra o app oficial ou digite o endereço do site você mesmo.",
      "Para ver o destino real sem abrir: no computador, passe o mouse sobre o link e olhe o canto inferior do navegador; no celular, pressione e segure o link.",
      "Leia o domínio da direita para a esquerda: em “itau.com.br.seguro-acesso.com” o dono real é “seguro-acesso.com”.",
      "O cadeado (HTTPS) só indica conexão cifrada — golpistas também usam cadeado.",
      "Se precisar checar uma URL, use serviços de reputação como VirusTotal ou urlscan.io (atenção: eles recebem a URL que você enviar).",
      "Nunca faça login a partir de um link recebido. Se pedirem senha, feche e entre pelo caminho de sempre."
    ];
    const ifClicked = [
      "Desconecte-se da página e não digite mais nada.",
      "Troque imediatamente as senhas das contas envolvidas (e de onde você repete a mesma senha).",
      "Ative a verificação em duas etapas — de preferência passkeys/chave de segurança.",
      "Se informou dados de cartão ou banco, ligue para o banco (número do verso do cartão) e peça bloqueio.",
      "Se o computador é do trabalho, avise a TI imediatamente.",
      "Rode uma verificação completa do antivírus se baixou/abriu algum arquivo.",
      "Acompanhe extratos e confira no Registrato (Banco Central) se abriram contas ou empréstimos no seu CPF.",
      "Em caso de prejuízo, registre boletim de ocorrência (delegacia online do seu estado) e guarde prints."
    ];
    return { now, report, safe, ifClicked, interacao: buildInteracao(r, has, types) };
  }

  /* "Você interagiu?": passos curtos por tipo de interação, em ordem de urgência.
     Toda chave tem passos genéricos; alguns passos se ajustam ao tipo de ataque. */
  const INTERACAO_OPCOES = [
    { id: "abri", rotulo: "Só abri" },
    { id: "cliquei", rotulo: "Cliquei no link" },
    { id: "senha", rotulo: "Digitei senha/dados" },
    { id: "anexo", rotulo: "Abri o anexo" },
    { id: "paguei", rotulo: "Paguei / fiz Pix" },
    { id: "liguei", rotulo: "Liguei / instalei app" }
  ];
  function buildInteracao(r, has, types) {
    const bec = types.has("bec") || types.has("whaling") || has("bank_change") || has("bec");
    const abri = [
      "Respire: só abrir a mensagem, na maioria das vezes, não causa dano.",
      "Não clique em nada, não baixe anexos e não responda.",
      "Denuncie como phishing/spam (veja a aba Denunciar).",
      "Se ela trazia um pedido de dinheiro ou de dados, confirme com a pessoa ou empresa por um contato que você já tinha."
    ];
    const cliquei = [
      "Feche a página agora e não digite nada nela.",
      "Se o navegador baixou algum arquivo, não abra: apague.",
      "Guarde as provas primeiro: tire print da página e da mensagem e copie o endereço do site e o comprovante, se houver.",
      "Só depois de guardar as provas, limpe o histórico e os dados recentes do navegador.",
      "Passe o antivírus no aparelho para garantir.",
      "Fique atento nos próximos dias a avisos de login e a mensagens estranhas nas suas contas."
    ];
    const senha = [
      "Troque a senha dessa conta agora, de outro aparelho se puder, pelo site ou app oficial.",
      "Se usa a mesma senha em outros lugares, troque nesses também, começando por e-mail e banco.",
      "Ative a verificação em duas etapas, de preferência por aplicativo.",
      "Nas configurações da conta, encerre todas as sessões abertas e confira os aparelhos conectados.",
      "Se deu dados de cartão ou banco, ligue para o banco pelo número do verso do cartão e peça bloqueio.",
      "Se deu CPF e documentos, vigie extratos e consulte o Registrato (Banco Central) para ver se abriram contas no seu nome.",
      "No trabalho, avise a TI e o responsável por segurança hoje mesmo."
    ];
    const anexo = [
      "Se for aparelho do trabalho, avise a TI agora, antes de qualquer outra coisa.",
      "Desconecte o aparelho da internet (Wi-Fi e cabo) para o arquivo não se comunicar.",
      "Não habilite macros nem \"conteúdo\" se o arquivo pediu, e não abra de novo.",
      "Rode o antivírus completo.",
      "De outro aparelho, troque as senhas importantes (e-mail, banco, redes) e ative a verificação em duas etapas.",
      "Se o aparelho ficar lento, abrir janelas sozinho ou mostrar pedidos de resgate, procure ajuda técnica.",
      "Guarde o arquivo sem abrir, para a TI ou para a denúncia, e depois apague."
    ];
    const paguei = bec ? [
      "Ligue agora para o seu banco, no número que você já tinha (verso do cartão ou app oficial), e peça a contestação ou devolução do valor.",
      "Se é a empresa que pagou, avise o Financeiro e a diretoria antes de qualquer outra coisa.",
      "Se foi Pix, peça o MED (a devolução do Pix em caso de golpe). O prazo é de até 80 dias desde o Pix, mas quanto antes, maior a chance. O MED não vale para quem só errou a chave.",
      "Ligue para o fornecedor ou a pessoa real, num número que você já tinha, e confirme a conta correta.",
      "Registre boletim de ocorrência e guarde comprovantes, e-mails e prints. Não apague a mensagem.",
      "Não responda ao golpista nem faça novo pagamento \"para resolver\"."
    ] : [
      "Ligue agora para o seu banco, no número do verso do cartão ou do app oficial, e peça para contestar o Pix ou o pagamento.",
      "Se foi Pix, peça o MED (a devolução do Pix em caso de golpe). O prazo é de até 80 dias desde o Pix, mas quanto antes, maior a chance. O MED não vale para quem só errou a chave.",
      "Se pagou no cartão, peça o bloqueio do cartão e a contestação da compra.",
      "Guarde comprovante, mensagens e prints. Não apague nada.",
      "Registre boletim de ocorrência (delegacia online do seu estado).",
      "Não envie mais dinheiro nem pague \"taxa para liberar\": é parte do golpe.",
      "Se é a empresa que pagou, avise o Financeiro e a diretoria imediatamente."
    ];
    const liguei = [
      "Desconecte o aparelho da internet agora (Wi-Fi e dados móveis): isso corta na hora o acesso remoto.",
      "Desinstale o app de acesso remoto que a pessoa pediu (AnyDesk, TeamViewer, \"suporte\", \"segurança\"). Se não souber qual é, procure ajuda técnica de confiança antes de restaurar o aparelho de fábrica (isso apaga seus dados).",
      "Ligue para o banco pelo número do verso do cartão ou do app oficial, conte o que houve e peça bloqueio de acessos e do cartão. Se fez Pix ou transferência durante a ligação, peça a contestação nessa mesma chamada.",
      "De outro aparelho, troque as senhas do e-mail, do banco e das redes e ative a verificação em duas etapas.",
      "Não retorne a ligação para o número que ligou ou que estava na mensagem. Registre boletim de ocorrência e guarde prints e registros da chamada."
    ];
    // Consentimento OAuth: o app continua com acesso mesmo depois da troca de senha
    if (has("oauth_consent")) {
      const revogar = "Se você autorizou o aplicativo, revogue o acesso do app nas permissões da conta — trocar a senha não remove.";
      senha.unshift(revogar);
      cliquei.splice(1, 0, revogar);
    }
    return { abri, cliquei, senha, anexo, paguei, liguei };
  }

  /* HTML do bloco "Você interagiu?" (puro, testável em Node). esc = escapador de HTML. */
  function interacaoHtml(rec, escolha, esc) {
    const opc = INTERACAO_OPCOES, sel = opc.some(o => o.id === escolha) ? escolha : null;
    const botoes = opc.map(o => `<button type="button" data-interacao="${o.id}" aria-pressed="${o.id === sel}"${o.id === sel ? ' class="on"' : ""}>${esc(o.rotulo)}</button>`).join("");
    let corpo;
    if (sel) {
      const rot = opc.find(o => o.id === sel).rotulo;
      corpo = `<div class="sub-h">${esc(rot)}: o que fazer, em ordem</div><ol class="steps">${rec.interacao[sel].map(s => `<li>${esc(s)}</li>`).join("")}</ol>`;
    } else corpo = `<p class="faint" style="margin:10px 0 0">Escolha o que aconteceu para ver os passos, do mais urgente ao menos urgente. Calma: agir rápido resolve a maioria dos casos.</p>`;
    return `<div class="sub-h" style="margin-top:0">O que você fez com essa mensagem?</div><div class="seg" role="group" aria-label="O que você fez com essa mensagem" style="flex-wrap:wrap;gap:2px">${botoes}</div>${corpo}`;
  }

  /* HTML do cartão "Que gatilhos este e-mail usa?" (puro, testável em Node). esc = escapador de HTML. */
  function gatilhosHtml(r, esc) {
    const g = r.gatilhos || [], on = g.filter(x => x.ativo), baixo = !!(r.level && r.level.id === "low");
    const chips = g.map(x => `<li class="gat-chip ${x.ativo ? "on" : "off"}"><span class="gat-mark" aria-hidden="true">${x.ativo ? "●" : "○"}</span>${esc(x.nome)} <small class="gat-st">${x.ativo ? "presente" : "ausente"}</small></li>`).join("");
    const det = on.map(x => `<li><b>${esc(x.nome)}</b>${x.frases.length ? " " + x.frases.map(f => `<q>${esc(f)}</q>`).join(" ") : ""}<span class="gat-ex">${esc(x.explica)}</span></li>`).join("");
    const foot = baixo ? (on.length ? "Poucos sinais — isso é comum em e-mail legítimo. Se algo pedir pressa, sigilo ou dinheiro, confira por outro canal."
        : "Nenhum gatilho de pressão apareceu aqui. Nesse ponto a mensagem está tranquila; mesmo assim, confira remetente e links antes de agir.")
      : on.length >= 2 ? "Golpes costumam juntar 2 ou mais gatilhos. Quando você sentir pressa, medo ou sigilo, pare e confira por outro canal."
      : on.length === 1 ? "Um gatilho sozinho não prova golpe, mas é o empurrão que os golpistas mais usam. Se sentir pressa, medo ou sigilo, pare e confira por outro canal."
      : "Esta mensagem não usa os seis gatilhos mais comuns, mas tem outros sinais de golpe. Veja abaixo.";
    return `<div class="gat${baixo ? " gat-baixo" : ""}"><ul class="gat-chips" aria-label="Seis gatilhos de engenharia social">${chips}</ul>${det ? `<ul class="gat-det">${det}</ul>` : ""}<p class="gat-foot">${esc(foot)}</p></div>`;
  }

  K.engine = { acharPix, limparTexto, lerHtml, lerEntidades, linksPerigosos, gatilhosHtml, GATILHOS, NOTA_SIMULACAO, carregarAmeacas, setPerfil, chavePerfil, podeBloquear, analyze, scoreFeat, PESOS, PESOS_PADRAO, buildAI, interacaoHtml, fold, escapeHtml, extractUrls, inspectUrl, unwrapUrl, googleReal, notaReescrito, veredictoLink, tituloLink, parseHeaders, parseAddress, registeredDomain, lookalike, domainMarks, defang, detectPlatform, LEVELS, RULES, AI_INFO, retrain };
})();
