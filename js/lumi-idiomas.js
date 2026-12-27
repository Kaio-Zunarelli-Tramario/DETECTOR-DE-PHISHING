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
    passos: g => [g.t, ...g.passos.map((p, i) => "<b>" + (i + 1) + ".</b> " + p.txt), ...blocos(g.fim)], // os nomes das telinhas ficam em "txt"
  };
  const FONTE = { kb: () => K.LUMI_KB || [], passos: () => K.LUMI_PASSOS || [] };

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
    for (const tipo of ["kb", "passos"]) for (const x of FONTE[tipo]()) {
      const t = (d[tipo] || {})[x.id], pt = partes[tipo](x); if (!t) continue;
      if (t[0] !== marca(pt.join(S)) || t.length !== pt.length + 1) { falhas.push(tipo + " " + x.id); continue; }
      pt.forEach((p, i) => guarda(p, t[i + 1], tipo + " " + x.id));
    }
    (d.txt || []).forEach(x => guarda(x[0], x[1], "txt"));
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

  // ---------- A pergunta da pessoa ----------
  const chaveQ = s => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’‘`]/g, "'").replace(/[^a-z0-9'%$ ]+/g, " ").replace(/\s+/g, " ").trim();
  function regras(l) { const d = DADOS[l]; if (!d || !d.perguntas) return []; return d.re || (d.re = d.perguntas.map(([re, pt]) => [new RegExp(re), pt])); }
  const EH_PT = /\b(?:voce|nao|uma|meu|minha|recebi|golpe|paguei|cliquei|fazer|senha|mensagem|imagem|sobre|isso|obrigad[oa]|entao|tambem|ola|oi)\b/;
  /* Devolve a pergunta em português, ou null para seguir com o texto como veio. Mensagem colada (com link, quebra de linha
     ou comprida) nunca passa por aqui: ela é analisada como mensagem. */
  function entender(q, l = idioma()) {
    if (!DADOS[l] || !montar(l)) return null;
    const cru = String(q || "").trim(); if (!cru || cru.length > 260 || /\n|https?:|www\.|\S@\S|\b[a-z0-9-]+\.(?:com|net|org|br|top|xyz|info|site|online|shop|app|io|co)\b/i.test(cru)) return null;
    const t = chaveQ(cru); if (!t) return null;
    const v = PRONTO[l].volta.get(t); if (v) return v;
    if (DADOS[l].imagem) { const im = DADOS[l].imagem(t, assunto(l)); if (im) return im; }
    if (EH_PT.test(t) && !DADOS[l].certeza.test(t)) return null;
    for (const [re, pt] of regras(l)) if (re.test(t)) return pt;
    return null;
  }
  const assunto = l => t => { for (const [re, pt] of DADOS[l].assuntos || []) if (new RegExp(re).test(t)) return pt; return ""; };
  // A pergunta de um botão aparece na conversa no idioma do site
  const mostrar = q => (idioma() === "pt" ? q : peca(q) || (K.i18n.versao && K.i18n.versao(q)) || q);

  K.lumiIdiomas = { bloco, peca, entender, mostrar, blocos, pecas, marca, partes, montar, chaveQ };
})(window.ISCA = window.ISCA || {});
