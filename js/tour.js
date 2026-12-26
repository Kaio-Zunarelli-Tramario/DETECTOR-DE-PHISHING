/* =====================================================================
   ISCA — Passo a passo guiado pela Concha
   A Concha anda pela tela até cada parte do site e explica com um balão.
   Nada é salvo: o passo a passo só existe enquanto está aberto.
   ===================================================================== */
(function () {
  const $ = s => document.querySelector(s);
  // alvo escondido (ex.: resultado antes da primeira análise) conta como "sem alvo": a Concha não aponta para o nada
  const vis = sel => { const e = sel && $(sel); return e && e.getClientRects().length ? e : null; };
  const go = v => { const b = document.querySelector('#nav [data-view="' + v + '"]'); if (b && !b.classList.contains("active")) b.click(); };

  // Cada passo: tela (view), alvo (seletor) e a fala da Concha
  const STEPS = [
    { view: "analyze", title: "Oi! Eu sou a Concha", text: "Vou te mostrar como o ISCA funciona, tela por tela. Pode ficar tranquilo: daqui não sai nada, tudo roda no seu computador." },
    { view: "analyze", sel: "#dropzone", title: "1. Mande a mensagem", text: "Serve para e-mail, WhatsApp e SMS. Arraste o print ou o arquivo .eml, ou aperte Ctrl+V com o print copiado. O print é lido aqui mesmo." },
    { view: "analyze", sel: "#body", title: "2. Ou cole o texto", text: "Cole o texto do e-mail aqui. Se colar o e-mail inteiro, o remetente e o assunto se preenchem sozinhos." },
    { view: "analyze", sel: "#captura-acoes", title: "3. Ou leia da tela e do papel", text: "Sem extensão: em Ler da tela, uma janelinha do ISCA fica por cima do e-mail. Corte só a mensagem ou grave enquanto rola, e a análise começa sozinha. Em Escanear com a câmera, aponte para o boleto ou para a mensagem impressa. Nada é gravado em disco nem enviado." },
    { view: "analyze", sel: "#platform", title: "4. Onde você recebeu?", text: "Escolha Gmail, Outlook e outros. Se não souber, deixe no automático." },
    { view: "analyze", sel: "#email-form button[type=submit]", title: "5. Escaneie", text: "Clique em Escanear mensagem. Em segundos o resultado aparece na tela." },
    { view: "analyze", sel: "#verdict", demo: true, title: "6. Leia o resultado", text: "Aqui você vê a chance de ser golpe, o nível de risco e o porquê de cada sinal. Dá para baixar um laudo em PDF e ensinar a IA com “Era golpe” ou “Era legítimo”.",
      textDemo: "Usei o exemplo do banco falso para te mostrar. Aqui você vê a chance de ser golpe, o nível de risco e o porquê de cada sinal. Dá para baixar um laudo em PDF e ensinar a IA com “Era golpe” ou “Era legítimo”." },
    { view: "analyze", sel: "#btn-vovo", demo: true, title: "7. Explica pra minha avó", text: "O resultado em três frases, com letra grande, lido em voz alta. Se a mensagem tiver boleto, o ISCA confere o banco, o valor e os dígitos. E a Lumi desenha o Mapa do ataque e um Aviso pronto para o grupo da família." },
    { view: "links", sel: "#ld-form", title: "Detector de links", text: "Recebeu um link solto por SMS ou WhatsApp? Cole aqui e clique em Analisar. O site não é aberto: o ISCA só olha o endereço. Na Análise, cada link do e-mail tem o botão Conferir no Detector de links, que traz ele direto para cá." },
    { view: "links", sel: "#ld-presets", title: "Testar com exemplos", text: "Sem link agora? Clique num exemplo para ver como o Doutor Siba desmascara um endereço falso." },
    { view: "library", sel: "#lib-search", title: "Biblioteca de golpes", text: "Busque um tipo de golpe (BEC, QR Code, SMS…) e veja os sinais e como se proteger." },
    { view: "academia", sel: "#ac-inicio .ac-comecar", title: "Academia ISCA", text: "Quer aprender de verdade? Faça a trilha: investigue e-mails, inspecione links e decida o que fazer. Com 70% ou mais, você ganha o certificado do ISCA. Nada é salvo." },
    { view: "protect", sel: "#view-protect .team", title: "Sobre", text: "Aqui você conhece a turma e encontra as dicas de proteção e o que fazer se caiu num golpe." },
    { view: "analyze", sel: "#chat-fab", title: "Dúvidas? Chame a Lumi", text: "A Lumi é a assistente local. Pergunte “posso clicar no link?” ou “já cliquei, e agora?”." },
    { view: "analyze", sel: "#btn-settings", title: "Configurações", text: "Troque o tema (Mar profundo ou Águas rasas) e veja o treino pessoal: os exemplos que você ensinou à IA. Para guardar, exporte um arquivo." },
    { view: "analyze", sel: "#btn-privacy", title: "Pronto!", text: "Clique aqui para ver como seus dados são tratados. Quando quiser rever este passo a passo, é só clicar em Passo a passo lá em cima. Ficou com alguma dúvida? Veja o vídeo.", video: true }
  ];

  // demo: o passo do resultado roda um exemplo quando ainda não há análise na tela (e desfaz ao sair)
  let i = 0, root, crab, bubble, spot, lastX = null, prevFocus = null, demoFeito = false;
  const temResultado = () => !!$("#view-analyze .layout.tem-resultado");
  const reduce = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

  function build() {
    root = document.createElement("div"); root.className = "tour"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Passo a passo do ISCA");
    root.innerHTML = `<div class="tour-spot"></div>
      <div class="tour-crab"><span class="mascot mascot-concha"><img src="assets/personagens/concha-feliz.webp" alt="" /></span></div>
      <div class="tour-bubble" aria-live="polite">
        <b class="tour-title"></b><p class="tour-text"></p>
        <button type="button" class="btn sm tour-video hidden" data-t="video"><i data-lucide="circle-play" class="i"></i>Ver o vídeo</button>
        <div class="tour-foot"><span class="tour-count"></span>
          <button type="button" class="btn ghost sm" data-t="close">Sair</button>
          <button type="button" class="btn sm" data-t="prev">Voltar</button>
          <button type="button" class="btn primary sm" data-t="next">Próximo</button></div>
      </div>`;
    document.body.appendChild(root);
    spot = root.querySelector(".tour-spot"); crab = root.querySelector(".tour-crab"); bubble = root.querySelector(".tour-bubble");
    root.addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; const t = b.dataset.t; if (t === "next") next(); else if (t === "prev") show(i - 1); else if (t === "video") close(verVideo); else close(); });
    if (window.lucide) window.lucide.createIcons();
  }
  function onKey(e) {
    if (!root) return;
    if (e.key === "Escape") close(); else if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") show(i - 1);
  }
  // último passo: abre Configurações já na aba do vídeo
  const verVideo = () => { const m = $("#settings-menu"), aba = $('.st-tabs [data-st="video"]'); if (!m || !aba) return; m.classList.remove("hidden"); aba.click(); $("#video-abrir").focus(); };
  const next = () => (i >= STEPS.length - 1 ? close() : show(i + 1));

  function place() {
    const st = STEPS[i], el = vis(st.sel), W = innerWidth, H = innerHeight, mobile = W < 700;
    const CW = mobile ? 86 : 120, CH = CW * 0.8;
    let cx, cy, tr = null;
    if (el) {
      const r = el.getBoundingClientRect(), pad = 8; tr = r;
      spot.style.cssText = `opacity:1;left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
      // a Concha fica embaixo do alvo (ou em cima, se não couber), perto da borda esquerda dele
      cx = Math.min(Math.max(r.left + Math.min(r.width * 0.15, 60), 8), W - CW - 8);
      cy = r.bottom + 14 + CH < H - 8 ? r.bottom + 14 : Math.max(8, r.top - CH - 14);
      if (r.height > H * 0.6) cy = Math.min(H - CH - 16, r.top + r.height * 0.5);
    } else {
      spot.style.cssText = "opacity:1;left:50%;top:50%;width:0;height:0;border-width:0"; // só escurece o fundo
      cx = W / 2 - CW - 40; cy = H / 2 - CH / 2;
    }
    // celular: o balão fica fixo embaixo e a Concha senta em cima dele, no canto direito,
    // para não cobrir o que está sendo explicado
    if (mobile) {
      bubble.className = "tour-bubble bottom"; bubble.style.transform = "";
      const topoBalao = bubble.getBoundingClientRect().top || (H - 200);
      cx = W - CW - 14; cy = Math.max(8, topoBalao - CH + 6);
    }
    // vira para o lado em que está andando
    crab.classList.toggle("left", lastX !== null && cx < lastX);
    crab.classList.add("walking"); clearTimeout(place.t); place.t = setTimeout(() => crab.classList.remove("walking"), reduce() ? 0 : 950);
    lastX = cx;
    crab.style.width = CW + "px"; crab.style.transform = `translate(${cx}px, ${cy}px)`;
    // balão ao lado da Concha
    if (mobile) return;
    const BW = 340, right = cx + CW + 16 + BW < W - 8;
    const bx = right ? cx + CW + 16 : Math.max(8, cx - BW - 16);
    bubble.className = "tour-bubble " + (right ? "from-left" : "from-right");
    const bh = bubble.offsetHeight || 170; let by = cy + CH / 2 - bh / 2;
    // o balão nunca cobre o que está sendo explicado
    if (tr && tr.height < H * 0.6) { if (cy >= tr.bottom) by = Math.max(by, tr.bottom + 14); else by = Math.min(by, tr.top - bh - 14); }
    by = Math.min(Math.max(8, by), H - bh - 8);
    bubble.style.transform = `translate(${bx}px, ${by}px)`;
  }

  let showT;
  function show(n) {
    if (n < 0 || n >= STEPS.length) return;
    i = n; const st = STEPS[i];
    go(st.view);
    if (st.demo && !temResultado()) {
      const ex = $('#presets [data-p="0"]');
      if (ex) { ex.click(); demoFeito = true; clearTimeout(showT); showT = setTimeout(() => root && show(n), 650); return; }
    }
    // se a entrada foi recolhida depois de uma análise, abre de novo para a Concha ter o que mostrar
    if (st.sel && $(st.sel) && $(st.sel).closest(".layout.recolhida .input-col")) { const b = $("#btn-expandir"); if (b) b.click(); }
    const el = vis(st.sel);
    let wait = 0;
    if (el) {
      const r = el.getBoundingClientRect();
      // alvo mais alto que a tela: mostra o começo dele em vez do meio (senão o destaque fica cortado)
      if (r.top < 70 || r.bottom > innerHeight - 140) { el.scrollIntoView({ block: r.height > innerHeight - 220 ? "start" : "center", behavior: reduce() ? "auto" : "smooth" }); wait = reduce() ? 0 : 380; }
    } else if (scrollY > 0) { scrollTo({ top: 0, behavior: reduce() ? "auto" : "smooth" }); wait = reduce() ? 0 : 380; }
    // o texto troca no mesmo instante em que a Concha começa a andar até o novo ponto
    clearTimeout(showT);
    showT = setTimeout(() => requestAnimationFrame(() => {
      if (!root) return;
      root.querySelector(".tour-title").textContent = st.title;
      root.querySelector(".tour-text").textContent = (st.demo && demoFeito && st.textDemo) || st.text;
      root.querySelector(".tour-count").textContent = (i + 1) + " de " + STEPS.length;
      root.querySelector(".tour-video").classList.toggle("hidden", !st.video);
      root.querySelector('[data-t="prev"]').disabled = i === 0;
      root.querySelector('[data-t="next"]').textContent = i === STEPS.length - 1 ? "Concluir" : "Próximo";
      place();
    }), wait);
    root.querySelector('[data-t="next"]').focus({ preventScroll: true });
  }

  function open() {
    if (root) return;
    prevFocus = document.activeElement;
    const m = $("#settings-menu"); if (m) m.classList.add("hidden");
    const cp = $("#chat-panel"); if (cp && !cp.classList.contains("hidden")) $("#chat-close").click();
    build(); lastX = null; demoFeito = false;
    // a Concha sai do selo "100% Local" (onde ela mora) e anda até o primeiro ponto
    const home = $("#concha-pill");
    if (home) { const r = home.getBoundingClientRect(); crab.style.transition = "none"; crab.style.width = r.width + "px"; crab.style.transform = `translate(${r.left}px, ${r.top}px)`; lastX = r.left; void crab.offsetWidth; crab.style.transition = ""; home.closest(".mascot").classList.add("tour-away"); }
    document.addEventListener("keydown", onKey); addEventListener("resize", place); addEventListener("scroll", place, { passive: true });
    show(0);
  }
  let closing = false;
  function close(depois) {
    if (!root || closing) return;
    closing = true; clearTimeout(showT);
    document.removeEventListener("keydown", onKey); removeEventListener("resize", place); removeEventListener("scroll", place);
    go("analyze");
    // se o passo a passo rodou o exemplo, volta a tela inicial como estava
    if (demoFeito && temResultado()) { const nova = $("#btn-nova"); if (nova) nova.click(); }
    demoFeito = false;
    scrollTo({ top: 0 });
    // o balão some e a Concha volta andando para o selo "100% Local"
    root.classList.add("closing");
    const home = $("#concha-pill"), r = home && home.getBoundingClientRect();
    const end = () => {
      if (root) root.remove(); root = null; closing = false;
      if (home) home.closest(".mascot").classList.remove("tour-away");
      const b = $("#btn-tour"); (b || prevFocus) && (b || prevFocus).focus();
      if (typeof depois === "function") depois();
    };
    if (!r || reduce()) return end();
    crab.classList.toggle("left", lastX !== null && r.left < lastX);
    crab.classList.add("walking"); clearTimeout(place.t);
    crab.style.width = r.width + "px"; crab.style.transform = `translate(${r.left}px, ${r.top}px)`;
    setTimeout(end, 1000);
  }
  const b = $("#btn-tour"); if (b) b.addEventListener("click", open);
  window.ISCA = window.ISCA || {}; window.ISCA.tour = { open, close: () => close() };
})();
