/* =====================================================================
   ISCA — "Lendo o cabeçalho": modelo e HTML da parte técnica.
   Só formata o que o motor já devolveu em r.headers; não lê rede.
   Usado pela tela (js/app.js) e pelo laudo (js/pdf.js).
   ===================================================================== */
(function () {
  const K = (window.ISCA = window.ISCA || {});
  const FRASE = "Passar prova que o e-mail veio mesmo desse domínio — não que o domínio é confiável.";
  const DICA = "Para ver o caminho e a autenticação, copie os cabeçalhos do e-mail: no Gmail use “Mostrar original”; no Outlook use “Exibir origem da mensagem”. Depois cole no campo de cabeçalhos.";
  const LEITURA = "Leia de baixo para cima: a linha de baixo é por onde o e-mail começou, a de cima é onde ele chegou até você.";

  function dominioDe(valor, reg) {
    // Só o fim do campo interessa (um domínio tem no máximo 253 letras): campo gigante não trava a leitura
    const fim = String(valor || "").trimEnd().replace(/>$/, "").trimEnd().slice(-320);
    const m = fim.match(/([a-z0-9][a-z0-9.-]{0,252}\.[a-z]{2,63})$/i);
    return m ? reg(m[1].toLowerCase()) : "";
  }

  const MAX_SALTOS = 30, MAX_CAMPO = 500;
  const corta = v => { v = String(v || ""); return v.length > MAX_CAMPO ? v.slice(0, MAX_CAMPO) + "…" : v; };

  // Dados puros (sem HTML) para a tela e o PDF. E = K.engine
  function modelo(r, E) {
    const h = r.headers || {};
    if (!h.present) return { present: false, dica: DICA };
    const reg = d => (E && E.registeredDomain ? E.registeredDomain(d) : d);
    const refDom = dominioDe(h.from, reg);
    const linha = (campo, valor, porque) => {
      if (!valor) return null;
      const d = dominioDe(valor, reg);
      valor = corta(valor);
      if (!refDom || !d) return { campo, valor, ok: null, porque: "" };
      const igual = d === refDom;
      return { campo, valor, ok: igual, porque: igual ? "mesmo domínio do remetente" : porque };
    };
    const linhas = [
      h.from ? { campo: "De", valor: corta(h.from), ok: null, porque: "endereço que aparece como remetente" } : null,
      linha("Return-Path", h.returnPath, "domínio diferente do remetente; comum em serviços de envio em massa, mas vale conferir"),
      linha("Reply-To", h.replyTo, "as respostas vão para outro domínio, não para o remetente"),
      linha("Message-ID", h.messageId, "identificador criado em outro domínio; costuma ser normal em serviços de envio, confira com o resto")
    ].filter(Boolean);
    // Os saltos mais recentes são os do seu provedor; os de baixo o remetente pode inventar aos milhares
    const saltos = (h.received || []).slice(-MAX_SALTOS).reverse(), omitidos = Math.max(0, (h.received || []).length - MAX_SALTOS);
    const caminho = saltos.map(x => ({
      de: corta(x.de), ip: x.ip ? corta(x.ip) : x.ip, por: corta(x.por),
      entregou: !!(h.entregou && h.entregou.de === x.de && (h.entregou.ip || null) === (x.ip || null))
    }));
    const auth = ["spf", "dkim", "dmarc"].map(k => ({
      nome: k.toUpperCase(), valor: (h.auth || {})[k] ? corta(h.auth[k]) : null, dominio: (h.authDom || {})[k] ? corta(h.authDom[k]) : null,
      bom: /pass/.test((h.auth || {})[k] || "")
    }));
    return {
      present: true, linhas, caminho, omitidos, auth,
      alinhado: h.alinhado === true ? "alinhado" : h.alinhado === false ? (auth.some(a => a.bom && a.nome !== "DMARC") ? "não alinhado" : "autenticação falhou") : null,
      nota: h.notaAlinhamento || null, frase: FRASE, leitura: LEITURA
    };
  }

  // HTML da tela. esc = escapeHtml do motor; todo valor vem do cabeçalho (controlado por quem enviou)
  function html(r, E, esc) {
    const m = modelo(r, E);
    if (!m.present) return `<p class="faint cab-dica" style="margin:0">${esc(m.dica)}</p>`;
    const marca = ok => ok === true ? `<span class="cab-ok" aria-label="confere">✓</span>` : ok === false ? `<span class="cab-aviso" aria-label="atenção">⚠</span>` : `<span class="cab-neutro">·</span>`;
    const tabela = m.linhas.length ? `<div class="cab-tabela">${m.linhas.map(l => `
      <div class="cab-linha ${l.ok === false ? "aviso" : ""}">${marca(l.ok)}<div><div><b>${esc(l.campo)}</b> <span class="mono">${esc(l.valor)}</span></div>${l.porque ? `<div class="faint">${esc(l.porque)}</div>` : ""}</div></div>`).join("")}</div>` : "";
    const caminho = m.caminho.length ? `
      <div class="cab-sub">Caminho da mensagem</div>
      <div class="faint cab-leitura">${esc(m.leitura)}</div>
      <ol class="cab-caminho">${m.caminho.map(c => `<li class="${c.entregou ? "entregou" : ""}"><span class="mono">${esc(c.de)}${c.ip ? ` [${esc(c.ip)}]` : ""}</span> <span class="faint">→ ${esc(c.por)}</span>${c.entregou ? ` <span class="tag">chegou de fora aqui</span>` : ""}</li>`).join("")}</ol>${m.omitidos ? `<div class="faint">Mais ${m.omitidos} passagens antigas não mostradas.</div>` : ""}` : "";
    const authLinhas = m.auth.map(a => `<div class="cab-auth-linha"><b>${a.nome}</b> <span class="tag ${a.valor ? (a.bom ? "good" : "bad") : ""}">${esc(a.valor || "não informado")}</span>${a.dominio ? ` <span class="faint">avaliou</span> <span class="mono">${esc(a.dominio)}</span>` : ""}</div>`).join("");
    const alin = m.alinhado ? `<div class="cab-auth-linha"><b>Domínio avaliado</b> <span class="tag ${m.alinhado === "alinhado" ? "good" : "warn"}">${esc(m.alinhado)}</span>${m.alinhado === "autenticação falhou" ? "" : ` <span class="faint">com o remetente</span>`}</div>` : "";
    return `${tabela}${caminho}
      <div class="cab-sub">Autenticação</div>
      ${authLinhas}${alin}
      ${m.nota ? `<div class="cab-nota"><b>Obs.:</b> ${esc(m.nota)}</div>` : ""}
      <div class="cab-frase">${esc(m.frase)}</div>`;
  }

  K.cabecalho = { modelo, html, FRASE, DICA, LEITURA };
})();
