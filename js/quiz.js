/* =====================================================================
   ISCA — "Treine o olho": quiz rápido na tela da Academia
   5 mensagens curtas por rodada, sorteadas do banco em js/quiz-casos.js, sem repetir; a pessoa decide "É golpe" ou "É legítimo"
   e vê na hora se acertou e qual detalhe entregava (ou inocentava) a mensagem.
   Não pede nome, não dá certificado e não salva nada. Tudo é fictício.
   Formato: { id, golpe, canal, de, texto (com [[trecho que decide]]), porque }
   ===================================================================== */
(function (K) {
  "use strict";
  const Q = (K.quiz = {});
  Q.POR_RODADA = 5;
  Q.CASOS = K.QUIZ_CASOS || []; // js/quiz-casos.js

  /* Sorteia uma rodada com pelo menos 2 golpes e 2 legítimos. rnd = função de sorteio (testável).
     vistos = Set de ids já usados: só repete quando acabam as inéditas daquele lado (golpe ou legítima). */
  Q._sortear = (rnd, casos, vistos) => {
    const mistura = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const l = casos || Q.CASOS, nG = 2 + Math.floor(rnd() * (Q.POR_RODADA - 3));
    const tirar = (golpe, n) => {
      const lado = l.filter(c => c.golpe === golpe), novas = mistura(lado.filter(c => !vistos || !vistos.has(c.id))).slice(0, n);
      if (novas.length < n) { // acabou o baralho deste lado: recomeça, sem repetir dentro da rodada
        lado.forEach(c => vistos && vistos.delete(c.id));
        novas.push(...mistura(lado.filter(c => !novas.includes(c))).slice(0, n - novas.length));
      }
      if (vistos) novas.forEach(c => vistos.add(c.id));
      return novas;
    };
    return mistura(tirar(true, nG).concat(tirar(false, Q.POR_RODADA - nG)));
  };
  Q._final = (n, t) => n === t ? "Olho de lince! Nenhuma passou." : n >= t - 1 ? "Muito bem! Seu olho está afiado." : n >= t / 2 ? "Bom começo. Mais uma rodada ajuda a fixar." : "Tudo bem errar aqui: é para isso que serve o treino.";

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const texto = (t, mostra) => esc(t).replace(/\[\[(.+?)\]\]/g, mostra ? "<mark>$1</mark>" : "$1");

  /* Mensagem no idioma escolhido (js/idiomas-academia.js); o caso sorteado e a resposta certa não mudam */
  const naLingua = c => { const L = K.i18n; return L && L.copia && L.completo() ? L.copia(c) : c; };

  /* HTML de cada fase (puro, testável em Node). st = { fase, rodada, i, pontos, resp } */
  Q._html = st => {
    if (st.fase === "inicio") return `<div class="olho-txt"><h3 class="ac-q" id="olho-t">Treine o olho</h3><p>Golpe ou legítimo? ${Q.POR_RODADA} mensagens por rodada, sorteadas entre ${Q.CASOS.length}. Jogar de novo traz sempre mensagens novas. Sem nome, sem nota salva.</p></div>
      <button type="button" class="btn primary" data-olho="comecar"><i data-lucide="eye" class="i" aria-hidden="true"></i>Começar o quiz</button>`;
    const n = st.rodada.length;
    if (st.fase === "fim") return `<div class="olho-txt"><h3 class="ac-q" id="olho-t" tabindex="-1">Você acertou ${st.pontos} de ${n}</h3><p>${esc(Q._final(st.pontos, n))}</p></div>
      <div class="olho-bts"><button type="button" class="btn primary" data-olho="comecar"><i data-lucide="rotate-ccw" class="i" aria-hidden="true"></i>Jogar de novo</button><button type="button" class="btn ghost" data-olho="sair">Fechar</button></div>`;
    const c = naLingua(st.rodada[st.i]), feito = st.resp !== null, certo = feito && st.resp === c.golpe;
    const bt = (v, ic, r) => `<button type="button" class="btn olho-op${feito ? (v === c.golpe ? " certa" : st.resp === v ? " errada" : "") : ""}" data-olho="${v ? "golpe" : "legitimo"}"${feito ? " disabled" : ""}><i data-lucide="${ic}" class="i" aria-hidden="true"></i>${r}</button>`;
    return `<div class="olho-jogo"><div class="olho-topo"><h3 class="ac-q" id="olho-t" tabindex="-1">Golpe ou legítimo?</h3><span class="olho-n">${st.i + 1} de ${n}</span></div>
      <div class="olho-msg"><div class="olho-de"><span class="ac-tag">${esc(c.canal)}</span> <b>${esc(c.de)}</b></div><p>${texto(c.texto, feito)}</p></div>
      <div class="olho-bts">${bt(true, "shield-alert", "É golpe")}${bt(false, "badge-check", "É legítimo")}</div>
      <div class="olho-res" role="status">${feito ? `<p class="${certo ? "ok" : "nao"}"><b>${certo ? "Acertou!" : "Não foi dessa vez."}</b> <span>${c.golpe ? "Era golpe." : "Era legítimo."}</span></p><p>${esc(c.porque)}</p>
        <button type="button" class="btn primary" data-olho="proxima">${st.i + 1 < n ? "Próxima" : "Ver resultado"}</button>` : ""}</div></div>`;
  };

  if (typeof document === "undefined" || !document.getElementById) return;
  const caixa = document.getElementById("olho"); if (!caixa) return;
  let st = { fase: "inicio" };
  const vistos = new Set(); // só na memória: evita repetir enquanto a página está aberta
  const desenhar = foco => {
    caixa.innerHTML = Q._html(st); caixa.classList.toggle("jogando", st.fase !== "inicio");
    if (window.lucide) window.lucide.createIcons();
    const f = foco && caixa.querySelector(foco); if (f) f.focus({ preventScroll: true });
  };
  caixa.addEventListener("click", e => {
    const b = e.target.closest("[data-olho]"); if (!b || b.disabled) return;
    const a = b.dataset.olho;
    if (a === "comecar") { st = { fase: "jogo", rodada: Q._sortear(Math.random, null, vistos), i: 0, pontos: 0, resp: null }; desenhar("#olho-t"); }
    else if (a === "sair") { st = { fase: "inicio" }; desenhar('[data-olho="comecar"]'); }
    else if (a === "proxima") { if (st.i + 1 < st.rodada.length) { st.i++; st.resp = null; } else st.fase = "fim"; desenhar("#olho-t"); }
    else if (st.resp === null) { st.resp = a === "golpe"; if (st.resp === st.rodada[st.i].golpe) st.pontos++; desenhar('[data-olho="proxima"]'); }
  });
  if (K.i18n && K.i18n.aoMudar) K.i18n.aoMudar(() => { if (st.fase === "jogo") { const a = document.activeElement, d = a && caixa.contains(a) && a.dataset.olho; desenhar(d ? `[data-olho="${d}"]` : ""); } });
  desenhar();
})(window.ISCA = window.ISCA || {});
