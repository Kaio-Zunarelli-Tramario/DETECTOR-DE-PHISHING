/* ISCA — Lumi em inglês e espanhol.
   Só é carregado quando o site está em inglês ou espanhol (js/i18n.js traz este arquivo e js/lumi-en.js ou js/lumi-es.js).
   Em português nada muda: a Lumi continua pensando em português. Aqui ficam as duas pontas:
   - entender(): a pergunta em inglês ou espanhol vira a pergunta em português que a Lumi já conhece;
   - bloco(): cada parágrafo pronto da resposta troca de idioma inteiro, ou fica inteiro em português.
   Cada texto traduzido guarda a impressão do português de onde veio. Mudou o português? A tradução antiga
   não aparece mais, e tests/seg-lumi-idiomas.js avisa qual refazer. */
(function (K) {
  "use strict";
  const S = "\u0001";
  const norm = s => s.replace(/\s+/g, " ").trim();
  const dec = s => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
  const DIVISA = /<\/?(?:p|li|ul|ol|button|h[1-6]|label|small|summary|table|tr|td|div|details|section|figure)\b[^>]*>/gi;
  const blocos = h => String(h).split(DIVISA).filter(b => b.replace(/<[^>]*>/g, "").trim());
  const pecas = b => b.split(/<[^>]*>/).filter(x => x !== "").map(dec);
  const chave = l => l.map(norm).join(S);
  const marca = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
  const DADOS = K.lumiDados = K.lumiDados || {};
  const PRONTO = {};

  // Os textos em português de um cartão, passo a passo ou cartaz, sempre na mesma ordem
  const partes = {
    kb: c => [c.t, ...blocos(c.a)],
    tema: t => [t.titulo, t.oq, ...t.sinais, ...t.fazer],
    passos: g => [g.t, ...g.passos.map((p, i) => "<b>" + (i + 1) + ".</b> " + p.txt), ...blocos(g.fim)], // os nomes das telinhas ficam em "txt"
  };
  /* Textos de crise e de ameaça: [nome, blocos em português], sempre na mesma ordem. A tradução foi aprovada palavra por palavra e
     entra inteira: se um só bloco em português mudou, todos os cartões ficam em português. Um cartão nunca mistura idiomas. */
  const crise = () => {
    const c = K.LUMI_CUIDADO || {}, f = (K.LUMI_KB || []).find(x => x.id === "foto_intima"), extra = K.chat && K.chat._crise || {};
    const so = h => blocos(h).filter(b => b.trim() !== "<hr>");
    return [...Object.keys(c).map(k => [k, so(c[k])]), ["OUVIR", so(extra.ouvir || "")], ["foto_intima", f ? [f.t, ...so(f.a), ...so(extra.montagem || "")] : []]];
  };
  const marcaCrise = () => marca(crise().map(x => x[0] + S + x[1].join(S)).join(S));
  const LOCAL = { en: "In another country, call your local emergency number.", es: "En otro país, llama al número de emergencias." };
  const CRISE = {};
  function criseEm(l) { // bloco em português → [{ titulo, tr }]; o mesmo bloco pode ter tradução diferente em cada cartão
    if (CRISE[l] !== undefined) return CRISE[l];
    const t = DADOS[l] && DADOS[l].crise, m = new Map(); if (!t) return null;
    if (t[0] !== marcaCrise()) return CRISE[l] = null;
    let i = 1; const poe = (pt, tr, titulo) => { if (!m.has(pt)) m.set(pt, []); m.get(pt).push({ titulo, tr }); };
    for (const [k, bs] of crise()) {
      // A linha de emergência já vem nos dois idiomas. Com o site em um deles, fica só o que o cartão ainda não disse
      if (k === "criseLingua") { bs.forEach((b, j) => poe(b, (j ? "es" : "en") === l && b.endsWith(LOCAL[l]) ? LOCAL[l] : "", "")); continue; }
      bs.forEach((b, j) => { poe(b, t[i], bs[0]); if (k === "foto_intima" && !j) poe("<b>" + b + "</b>", "<b>" + t[i] + "</b>", bs[0]); i++; });
    }
    return CRISE[l] = i === t.length ? m : null;
  }
  const NO_BLOCO = new WeakMap();
  /* Troca um bloco de crise inteiro, com o negrito e os links. true: é bloco de crise e já está no idioma certo */
  function blocoCrise(b, l) {
    const g = NO_BLOCO.get(b), pt = g ? g.pt : b.innerHTML; if (g && g.l === l) return true;
    const lista = l !== "pt" && criseEm(l) && criseEm(l).get(pt.trim());
    if (!lista) { if (g) { NO_BLOCO.delete(b); b.hidden = false; b.innerHTML = g.pt; } return false; }
    const caixa = b.closest(".lumi-cuidado"), tit = caixa && caixa.querySelector(".lumi-tit"), do1 = tit && (NO_BLOCO.get(tit) || { pt: tit.innerHTML }).pt;
    const { tr } = lista.find(x => x.titulo === do1) || lista[0];
    NO_BLOCO.set(b, { pt, l }); if (tr) b.innerHTML = tr; b.hidden = !tr; // sem texto: some, mas guarda o português para a volta
    return true;
  }
  const FONTE = { kb: () => K.LUMI_KB || [], passos: () => K.LUMI_PASSOS || [], temas: () => K.lumiImg ? K.lumiImg.TEMAS : [] };

  function montar(l) {
    if (PRONTO[l] || !DADOS[l]) return PRONTO[l] || null;
    const d = DADOS[l], exato = new Map(), modelos = [], volta = new Map(), falhas = [];
    const guarda = (pt, tr, onde) => {
      const a = pecas(pt), b = pecas(tr); if (!a.length) return;
      if (a.length !== b.length) { falhas.push(onde + ": " + pt.slice(0, 80)); return; }
      const k = chave(a);
      if (/[#$@]\d/.test(k)) {
        const vars = [], re = k.replace(/[.*+?^{}()|[\]\\]/g, "\\$&").replace(/([#$@])(\d)/g, (_, t, n) => { vars.push(t + n); return t === "#" ? "(\\d+(?:[.,]\\d+)*)" : "([^" + S + "]+?)"; }).replace(/\$(?!$|\d)/g, "\\$");
        modelos.push({ re: new RegExp("^" + re + "$"), vars, b });
      } else if (!exato.has(k)) { exato.set(k, b); if (b.length === 1 && !volta.has(chaveQ(b[0]))) volta.set(chaveQ(b[0]), a[0]); }
    };
    for (const tipo of ["kb", "passos", "temas"]) for (const x of FONTE[tipo]()) {
      const t = (d[tipo] || {})[x.id], pt = partes[tipo === "temas" ? "tema" : tipo](x); if (!t) continue;
      if (t[0] !== marca(pt.join(S)) || t.length !== pt.length + 1) { falhas.push(tipo + " " + x.id); continue; }
      pt.forEach((p, i) => guarda(p, t[i + 1], tipo + " " + x.id));
      if (tipo === "temas") for (const f of [y => y.replace(/[“”]/g, ""), y => y.toLowerCase().replace(/[“”?¿]/g, "")]) guarda(f(pt[0]), f(t[1]), "título"); // como o título aparece no meio de uma frase
    }
    (d.txt || []).forEach(x => guarda(x[0], x[1], "txt"));
    const cr = d.crise && criseEm(l); if (d.crise && !cr) falhas.push("textos de crise");
    if (cr) { const f = K.LUMI_KB.find(x => x.id === "foto_intima"); guarda(f.t, cr.get(f.t)[0].tr, "foto_intima"); } // o título também é botão e pergunta
    return PRONTO[l] = { exato, modelos, volta, falhas };
  }

  const idioma = () => (K.i18n ? K.i18n.idioma() : "pt");
  const numero = (l, s) => (l === "en" ? s.replace(/[.,]/g, c => (c === "." ? "," : ".")) : s);
  function acha(lista, l, nivel) {
    const p = montar(l); if (!p) return null;
    const k = chave(lista), e = p.exato.get(k); if (e) return e;
    for (const m of p.modelos) {
      const r = m.re.exec(k); if (!r) continue;
      const v = {}; let ok = true;
      m.vars.forEach((n, i) => { v[n] = n[0] === "#" ? numero(l, r[i + 1]) : n[0] === "$" ? r[i + 1] : nivel > 3 ? null : peca(r[i + 1], l, nivel + 1); if (v[n] === null) ok = false; });
      if (ok) return m.b.map(x => x.replace(/[#$@]\d/g, c => v[c]));
    }
    return null;
  }
  // Um texto solto (botão, título, legenda de imagem). null: não tem tradução
  function peca(t, l = idioma(), nivel = 0) {
    const r = acha([t], l, nivel); if (r) return r[0];
    return nivel && K.i18n && K.i18n.versao ? K.i18n.versao(t) : null;
  }
  /* Um parágrafo da Lumi, pedaço por pedaço (o texto entre as marcas de negrito e link). Devolve todos traduzidos ou null.
     O que está em <code> é endereço ou trecho da mensagem da pessoa: nunca é traduzido. */
  function bloco(lista, codigo, l = idioma()) {
    let r = acha(lista, l, 0);
    if (r) {
      r = r.slice(); const u = lista.length - 1;
      r[0] = lista[0].match(/^\s*/)[0] + r[0].replace(/^\s+/, ""); r[u] = r[u].replace(/\s+$/, "") + lista[u].match(/\s*$/)[0];
      return r;
    }
    r = lista.map((t, i) => (codigo && codigo[i] ? t : K.i18n.versao(t)));
    return r.includes(null) ? null : r;
  }

  /* Os textos de um cartaz em inglês ou espanhol. null: sem tradução em dia, e o cartaz inteiro sai em português */
  function cartaz(t, d, l, dica) {
    const x = DADOS[l] && DADOS[l].temas && DADOS[l].temas[t.id], f = DADOS[l] && DADOS[l].fala && DADOS[l].fala.cartaz, pt = partes.tema(t);
    if (!x || !f || x.length !== pt.length + 1 || x[0] !== marca(pt.join(S)) || !f.para[d.publico]) return null;
    const [, titulo, oq, ...r] = x, n = t.sinais.length, sinais = r.slice(0, n), fazer = r.slice(n), p = f.para[d.publico], a = f.alt;
    return { titulo, oq, sinais, fazer, fim: p[1], chama: d.nome ? f.nome + d.nome : d.publico === "vo" ? f.vo[d.genero] : !d.publico && dica ? f.dica : p[0], pare: f.pare, feito: f.feito,
      alt: a[0] + titulo + a[1] + oq + a[2] + sinais.join("; ") + a[3] + fazer.join("; ") + a[4] + p[1] };
  }

  // ---------- A pergunta da pessoa ----------
  const chaveQ = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘`]/g, "'").replace(/[^a-z0-9'%$ ]+/g, " ").replace(/\s+/g, " ").trim();
  // Mesmo tamanho do original (para cortar no lugar certo), sem acento e em minúsculas
  const liso = s => s.replace(/[À-ÿ]/g, c => c.normalize("NFD")[0]).toLowerCase();
  const EH_PT = /\b(?:voce|vc|nao|uma|meu|minha|meus|minhas|recebi (?:um|uma)|golpe|paguei|cliquei|fazer|senha|mensagem|imagem|isso|obrigad[oa]|entao|tambem|ola|oi|eu|em|um|com|zap)\b/;
  const LINK = /https?:|www\.|\S@\S|\b[a-z0-9-]+\.(?:com|net|org|br|top|xyz|info|site|online|shop|app|io|co|me|ly|click|link|live|store|cc|gov)\b/i;
  const RX = {}; // cada expressão é montada uma vez só
  const rx = s => RX[s] || (RX[s] = new RegExp(s));
  // Cartões cujo título, sozinho, a Lumi entende de outro jeito
  const PERGUNTA_DO_CARTAO = { audiencia_falsa: "falsa audiência", thread_hijack: "thread hijacking", taxa_embarque: "taxa de embarque falsa", pix_errado: "recebi um pix por engano e querem que eu devolva", phishing: "o que é phishing", link_seguro: "esse link é seguro?", encurtador: "link encurtado", vazamento: "meus dados vazaram", gov_br: "golpe do gov br", consumidor: "procon" };
  const alvo = pt => { if (pt[0] !== "@") return pt; const id = pt.slice(1), c = (K.LUMI_KB || []).find(x => x.id === id); return PERGUNTA_DO_CARTAO[id] || (c ? c.t : null); };
  const procura = (lista, t) => { const x = (lista || []).find(([re]) => rx(re).test(t)); return x ? x[1] : ""; };
  const temaTitulo = id => { const x = K.lumiImg && K.lumiImg.TEMAS.find(y => y.id === id); return id === "phishing" ? id : x ? x.titulo.replace(/[“”?()]/g, "") : id; };
  function assunto(d, t, inteiro) {
    const x = d.assuntos.find(a => rx(inteiro ? "^(?:" + a[2] + ")$" : "\\b(?:" + a[2] + ")\\b").test(t));
    return x || null;
  }
  // "Make an image about social engineering for my grandma" vira "faça uma imagem sobre Engenharia social para minha avó"
  function imagem(d, t) {
    if (rx(d.mapa).test(t)) return "faz o mapa do ataque";
    if (rx(d.aviso).test(t)) return "faz um aviso para mandar no grupo";
    if (rx(d.fazFalso).test(t)) return "faça um comprovante de banco falso";
    const m = rx(d.imagem).exec(t) || rx(d.imagemSolta).exec(t); if (!m) return "";
    if (rx(d.falsa).test(t)) return "faça um comprovante de banco falso";
    const fim = procura(d.para, t) + procura(d.forma, t) + procura(d.cor, t) + procura(d.lingua, t);
    let resto = " " + (m[1] || m[2] || "").trim();
    [...d.para.map(x => x[0]), d.sobra].forEach(re => { resto = resto.replace(new RegExp(re, "g"), " "); });
    resto = resto.replace(/\s+/g, " ").trim(); const so = resto.replace(rx(d.sobre), "").trim() || resto;
    if (rx(d.disso).test(resto)) return "faça uma imagem disso" + fim;
    const a = so && (assunto(d, so, true) || assunto(d, t.slice(t.length - (m[1] || m[2] || "").length), false));
    return "faça uma imagem" + (a ? " sobre " + temaTitulo(a[1]) : so ? " sobre " + so : "") + fim;
  }
  // "I put 100 and get 1000 in a week": a conta é a mesma, só mudam as palavras
  function conta(d, cru) {
    const m = rx(d.conta).exec(chaveQ(cru.replace(/(\d)[.,](?=\d{3}\b)/g, "$1"))); if (!m) return "";
    const u = procura(d.tempo, m[4]); return u ? "invisto " + m[1] + " e recebo " + m[2] + " em " + (+m[3] > 1 ? m[3] + " " + u.replace(/([aeo])$/, "$1s").replace("mes", "meses") : "1 " + u) : "";
  }
  // Foto íntima e menor de idade: o caminho é outro (o cartão certo depende de a idade chegar em português)
  function intima(d, t) {
    if (!rx(d.intima).test(t) && !rx(d.ameacaFoto).test(t)) return "";
    const i = rx(d.idade).exec(t), n = i && +i[1];
    if (n && n < 18) return "tenho " + n + " anos e estão ameaçando postar minha foto íntima";
    if (rx(d.filhos).test(t)) return "minha filha mandou foto íntima e estão ameaçando ela";
    return alvo("@foto_intima");
  }
  function daFamilia(d, t) {
    for (const [nome, pt] of d.familia) {
      const m = rx(d.meu.replace("%", nome)).exec(t); if (!m) continue;
      const resto = t.slice(m.index + m[0].length);
      for (const [re, fez] of d.fez) { const x = rx(re).exec(resto); if (x && x.index < 45 && !/\bi(?:'?ve)?(?: \w+){0,2} ?$/.test(resto.slice(0, x.index))) return pt + " " + fez; }
    }
    return "";
  }
  /* Devolve a pergunta em português, ou null para seguir com o texto como veio. Texto com link nunca passa por aqui. Mensagem
     colada em inglês ou espanhol vira "recebi isso: …", com as palavras dela intactas: ela é analisada como mensagem. */
  function entender(q, l = idioma()) {
    const d = DADOS[l] && DADOS[l].fala; if (!d || !montar(l)) return null;
    const cru = String(q || "").trim().replace(/^[¿¡]+/, ""); if (!cru || cru.length > 1500 || LINK.test(cru)) return null;
    const t = chaveQ(cru); if (!t) return null;
    const v = PRONTO[l].volta.get(t); if (v) return v;
    if (EH_PT.test(t) && !rx(d.certeza).test(t)) return null;
    const cola = s => "recebi isso: " + s.trim(), prefixo = rx(d.recebi).exec(liso(cru));
    if (prefixo && cru.length - prefixo[0].length >= 20) return cola(cru.slice(prefixo[0].length));
    const longo = cru.length > 260 || /\n/.test(cru), msg = rx(d.colada).test(t) && t.split(" ").length >= 6;
    if (longo) return msg ? cola(cru) : null;
    const ft = intima(d, t) || conta(d, cru); if (ft) return ft;
    const im = imagem(d, t) || (K.lumiImg && K.lumiImg.ultimo && K.lumiImg.ultimo() ? procura(d.ajuste, t) : ""); if (im) return im;
    if (rx(d.numero).test(t)) return alvo("@falso_parente");
    if (msg && !rx(d.minha).test(t)) {
      const so = cru.replace(/([.!…])\s*[^.!?]*\?\s*$/, "$1"); // "Your account is locked. Is this real?": analisa só a mensagem
      if (!/\?\s*$/.test(so) || so.split(/\s+/).length > 12) return cola(so);
    }
    const fam = daFamilia(d, t); if (fam) return fam;
    const df = rx(d.diferenca).exec(t), ab = df && [assunto(d, df[1], true), assunto(d, df[2], true)];
    if (ab && ab[0] && ab[1]) return "qual a diferença entre " + temaTitulo(ab[0][1]) + " e " + temaTitulo(ab[1][1]);
    const o = rx(d.oque).exec(t), a = assunto(d, t, true) || (o && assunto(d, o[1], true)); if (a) return alvo("@" + a[0]);
    for (const [re, pt] of d.perguntas) if (rx(re).test(t)) return alvo(pt);
    if (msg) return cola(cru);
    const b = assunto(d, t, false); return b ? alvo("@" + b[0]) : null;
  }
  K.lumiIdiomas = { crise, marcaCrise, blocoCrise, cartaz, bloco, peca, entender, blocos, pecas, marca, partes, montar, chaveQ };
})(window.ISCA = window.ISCA || {});
