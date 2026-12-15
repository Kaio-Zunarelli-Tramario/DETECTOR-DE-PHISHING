/* =====================================================================
   ISCA — "Treine o olho: você decide" (dentro da Biblioteca de golpes)
   A pessoa classifica um e-mail inventado de cada vez; depois vê a resposta,
   a explicação e a análise AO VIVO do ISCA para o mesmo e-mail.
   Nada é salvo: a pontuação só existe na memória da página.
   (Não confundir com o "Treino" das configurações, que é o treino pessoal da IA.)
   As funções "puras" (sem tela) ficam em K.olho e são testadas em Node.
   ===================================================================== */
(function () {
  const K = (typeof window !== "undefined" ? window : globalThis).ISCA = (typeof window !== "undefined" ? window : globalThis).ISCA || {};
  const O = K.olho = K.olho || {};

  O.ROTULOS = { golpe: "É golpe", legitimo: "É legítimo", simulacao: "Simulação da empresa", extorsao: "Extorsão/chantagem", bec: "Fraude de pagamento (BEC)" };
  const ARIA = { golpe: "É golpe", legitimo: "É legítimo", simulacao: "Simulação da empresa", extorsao: "Extorsão ou chantagem", bec: "Fraude de pagamento (BEC)" };
  const PERIGOSAS = ["golpe", "extorsao", "bec", "simulacao"]; // tudo que não é "legitimo": não clicar

  /* Embaralha uma cópia (Fisher-Yates). rnd: função que devolve [0,1) (facilita testar). */
  O.embaralhar = (lista, rnd) => {
    const a = lista.slice(), r = rnd || Math.random;
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  /* Resumo da análise do motor: % , nível e os 3 sinais que mais pesaram */
  O.resumo = r => {
    const sinais = (r.signals || []).slice().sort((a, b) => (b.pts || 0) - (a.pts || 0)).filter(s => (s.pts || 0) > 0).slice(0, 3);
    return { percent: r.percent, nivel: r.level ? r.level.label : "", nivelId: r.level ? r.level.id : "low", sinais: sinais.map(s => String(s.label || s.id)) };
  };

  /* Frase gentil sobre a escolha. Acertar é celebrado; errar é normal e ensina. */
  /* Vale como acerto: a resposta certa ou uma "aceita" (ex.: tratar a simulação como golpe) */
  O.acerta = (caso, escolha) => escolha === caso.resposta || (caso.aceita || []).includes(escolha);
  O.fraseResultado = (caso, escolha) => {
    if (escolha === caso.resposta) return { acertou: true, longe: false, texto: "Isso mesmo, você acertou!" };
    if (O.acerta(caso, escolha)) return { acertou: true, longe: false, texto: "Tratar como golpe e reportar também é a atitude certa. De fora, ninguém consegue ter certeza se é um teste da empresa." };
    const certa = O.ROTULOS[caso.resposta];
    let t;
    if (caso.resposta === "legitimo") t = "Quase! Este era um e-mail de verdade. Desconfiar é um bom hábito, mas aqui nada pedia pressa, dados ou dinheiro.";
    else if (escolha === "legitimo") t = "Sem problema, este engana muita gente. Ele parece de verdade, mas tinha um detalhe que o entrega.";
    else if (PERIGOSAS.includes(escolha)) t = "Você percebeu que não era para confiar, e isso é o mais importante. Só o tipo era outro (“" + certa + "”).";
    else t = "Quase! Vamos ver o que aconteceu aqui.";
    return { acertou: false, longe: (caso.resposta === "legitimo") !== (escolha === "legitimo"), texto: t };
  };

  /* Mensagem final por faixa de acertos (total = quantidade de casos) */
  O.mensagemFinal = (acertos, total) => {
    const p = total ? acertos / total : 0;
    if (p >= 0.85) return "Excelente! Seu olho está afiado. Continue desconfiando de pressa, pedidos de dinheiro e endereços parecidos.";
    if (p >= 0.6) return "Muito bem! Você já pega a maioria. Reveja os casos em que errou e tente de novo com a ordem trocada.";
    if (p >= 0.3) return "Bom começo! Golpe é feito para enganar, então errar faz parte. Recomece e repare nas dicas de cada caso.";
    return "Tudo bem, é assim que se aprende. Leia a dica de cada caso, recomece e veja quanto sobe a sua pontuação.";
  };

  /* O e-mail como cartão. Tudo passa por esc(). */
  O.cartaoHtml = (c, esc) => `<article class="panel olho-mail" aria-label="E-mail para classificar">
      <div class="olho-row"><span>De</span><b>${esc(c.remetente)}</b></div>
      <div class="olho-row"><span>Assunto</span><b>${esc(c.assunto)}</b></div>
      <div class="olho-corpo">${esc(c.corpo).replace(/\n/g, "<br>")}</div>
      ${c.cabecalhos ? `<details class="olho-cab"><summary>Ver cabeçalhos técnicos</summary><pre>${esc(c.cabecalhos)}</pre></details>` : ""}
    </article>`;

  /* Botões de resposta. escolha = o que a pessoa marcou (ou null). */
  O.botoesHtml = (esc, escolha, resposta, aceita) => `<div class="olho-botoes" role="group" aria-label="O que é este e-mail?">${Object.keys(O.ROTULOS).map(k => {
    const marcado = escolha === k, revelado = !!escolha;
    const cls = "olho-op" + (revelado && k === resposta ? " certa" : "") + (marcado && k !== resposta && !(aceita || []).includes(k) ? " errada" : "");
    const nota = revelado ? (k === resposta ? " (resposta certa)" : marcado ? " (sua resposta)" : "") : "";
    return `<button type="button" class="${cls}" data-op="${esc(k)}" aria-pressed="${marcado}"${revelado ? " disabled" : ""} aria-label="${esc(ARIA[k] + nota)}">${esc(O.ROTULOS[k])}${revelado && k === resposta ? " ✓" : ""}</button>`;
  }).join("")}</div>`;

  /* Tudo que aparece depois de escolher. r = resultado de E.analyze; gatilhos = E.gatilhosHtml já pronto (ou ""). */
  O.revelarHtml = (c, r, escolha, esc, opts) => {
    const o = opts || {}, f = O.fraseResultado(c, escolha), s = O.resumo(r);
    const sinais = s.sinais.length ? `<ol class="olho-sinais">${s.sinais.map(x => `<li>${esc(x)}</li>`).join("")}</ol>` : `<p class="olho-sem">Nenhum sinal forte de golpe encontrado.</p>`;
    return `<section class="panel olho-rev ${f.acertou ? "ok" : "ops"}" id="olho-rev" tabindex="-1" aria-labelledby="olho-rev-t" aria-describedby="olho-certa">
      <h4 id="olho-rev-t">${f.acertou ? "Acertou!" : f.longe ? "Dessa vez não" : "Quase!"}</h4>
      <p>${esc(f.texto)}</p>
      <p class="olho-certa" id="olho-certa">Resposta certa: <b>${esc(O.ROTULOS[c.resposta] || c.resposta)}</b></p>
      ${c.resposta === "simulacao" ? `<p class="olho-sem">De fora, uma pessoa comum não consegue distinguir uma simulação de um golpe de verdade. Por isso, tratar como golpe e reportar também é a atitude certa.</p>` : ""}
      <div class="olho-expl">
        <p><b>Por quê:</b> ${esc(c.porque)}</p>
        <p><b>Olhe para isto:</b> ${esc(c.dica)}</p>
        <p><b>O que fazer:</b> ${esc(c.oQueFazer)}</p>
      </div>
      <div class="olho-isca" style="--lv:var(--${esc(s.nivelId === "med" ? "med" : s.nivelId)})">
        <h5>O que o ISCA acha deste e-mail</h5>
        <p class="olho-pct"><b>${esc(s.percent)}%</b> de chance de golpe <span class="olho-nivel">${esc(s.nivel)}</span></p>
        ${r.simulation ? `<p class="olho-selo">Marca de teste de conscientização encontrada no cabeçalho.</p>` : ""}
        <p class="olho-sub">Principais sinais:</p>${sinais}
        ${o.gatilhos || ""}
      </div>
      <div class="olho-acoes">
        <button type="button" class="btn" data-ac="ver">Ver análise completa</button>
        <button type="button" class="btn primary" data-ac="prox">${o.ultimo ? "Ver minha pontuação" : "Próximo"}</button>
      </div>
    </section>`;
  };

  O.placarHtml = (acertos, total, esc) => `<section class="panel olho-fim" id="olho-fim" tabindex="-1" aria-labelledby="olho-fim-t">
      <h4 id="olho-fim-t">Você acertou ${esc(acertos)} de ${esc(total)}</h4>
      <p>${esc(O.mensagemFinal(acertos, total))}</p>
      <p class="olho-sem">Esta pontuação não é salva em lugar nenhum. Ao fechar a página, ela some.</p>
      <div class="olho-acoes"><button type="button" class="btn primary" data-ac="reiniciar">Recomeçar</button></div>
    </section>`;

  /* ----------------------------- Tela (só no navegador) ----------------------------- */
  if (typeof document === "undefined" || !document.getElementById("olho-palco")) return;
  const E = K.engine, esc = E.escapeHtml, $ = id => document.getElementById(id);
  const palco = $("olho-palco"), total = O.CASOS.length;
  let ordem, i, acertos, escolha, fim, bloqueio = 0;
  function iniciar() { ordem = O.embaralhar(O.CASOS); i = 0; acertos = 0; escolha = null; fim = false; desenhar(true); }
  const atual = () => ordem[i];

  function desenhar(foco) {
    if (fim) { palco.innerHTML = O.placarHtml(acertos, total, esc); if (foco) $("olho-fim").focus(); return; }
    const c = atual();
    let html = `<div class="olho-topo"><span class="olho-prog" id="olho-prog">Caso ${i + 1} de ${total}</span>
        <span class="olho-pont">Acertos: ${acertos}</span></div>
      <progress class="olho-barra" max="${total}" value="${i + (escolha ? 1 : 0)}" aria-label="Progresso do treino"></progress>
      <h4 class="olho-q" id="olho-q" tabindex="-1">O que é este e-mail?</h4>${O.cartaoHtml(c, esc)}${O.botoesHtml(esc, escolha, c.resposta, c.aceita)}
      <div id="olho-rev-box" aria-live="polite"></div>`;
    palco.innerHTML = html;
    if (escolha) mostrarRevelacao(false);
    else if (foco) $("olho-q").focus();
  }
  function mostrarRevelacao(foco) {
    const c = atual();
    const r = E.analyze({ sender: c.remetente, subject: c.assunto, body: c.corpo, headers: c.cabecalhos || "", useML: true });
    $("olho-rev-box").innerHTML = O.revelarHtml(c, r, escolha, esc, { gatilhos: E.gatilhosHtml(r, esc), ultimo: i === total - 1 });
    if (foco) $("olho-rev").focus();
  }
  palco.addEventListener("click", e => {
    const op = e.target.closest("[data-op]"), ac = e.target.closest("[data-ac]");
    if (op && !escolha && !fim) {
      if (Date.now() < bloqueio) return; // duplo clique logo após avançar
      escolha = op.dataset.op; if (O.acerta(atual(), escolha)) acertos++;
      desenhar(false); mostrarRevelacao(true);
    } else if (ac) {
      const a = ac.dataset.ac;
      if (a === "prox") { bloqueio = Date.now() + 300; if (i >= total - 1) fim = true; else { i++; escolha = null; } desenhar(true); window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }
      else if (a === "reiniciar") { bloqueio = Date.now() + 300; iniciar(); window.scrollTo({ top: 0, left: 0, behavior: "instant" }); }
      else if (a === "ver" && K.carregarNoFormulario) { const c = atual(); K.carregarNoFormulario({ sender: c.remetente, subject: c.assunto, body: c.corpo, headers: c.cabecalhos || "" }); }
    }
  });

  /* Abas do topo da Biblioteca: Os golpes | Treine o olho */
  function aba(qual) {
    const olho = qual === "olho";
    $("lib-aba-catalogo").setAttribute("aria-pressed", String(!olho)); $("lib-aba-olho").setAttribute("aria-pressed", String(olho));
    $("lib-catalogo").classList.toggle("hidden", olho); $("olho").classList.toggle("hidden", !olho);
    const busca = $("lib-search"); if (busca) busca.classList.toggle("hidden", olho);
    if (olho && !ordem) iniciar();
  }
  $("lib-aba-catalogo").addEventListener("click", () => aba("catalogo"));
  $("lib-aba-olho").addEventListener("click", () => aba("olho"));
  /* Abre a seção (usado pela Lumi): vai para a Biblioteca e escolhe a aba */
  K.abrirTreinoOlho = () => {
    const b = document.querySelector('#nav [data-view="library"]'); if (b && !b.classList.contains("active")) b.click();
    aba("olho"); const t = $("olho-titulo"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
  };
})();
