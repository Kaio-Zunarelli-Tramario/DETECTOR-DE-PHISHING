/* =====================================================================
   ISCA — Passo a passo guiado pela Concha
   A Concha anda pela tela até cada parte do site e explica com um balão.
   O passeio principal é curto; no fim (ou logo no começo) dá para abrir um
   assunto com mais detalhes. Nada é salvo e, ao sair, a tela volta a ser
   como estava: texto digitado, aba, rolagem e menus.
   ===================================================================== */
(function () {
  const $ = s => document.querySelector(s);
  // alvo escondido (ex.: um botão que este aparelho não tem) conta como "sem alvo": a Concha não aponta para o nada
  const vis = sel => { for (const s of [].concat(sel || [])) { const e = $(s); if (e && e.getClientRects().length) return e; } return null; };
  const ativa = () => { const b = $("#nav button.active[data-view]"); return b ? b.dataset.view : "analyze"; };
  const go = v => { const b = $('#nav [data-view="' + v + '"]'); if (b && !b.classList.contains("active")) b.click(); };

  /* Cada passo: tela (view), alvo (sel: um seletor, ou vários em ordem de preferência) e a fala (1 ou 2 frases curtas).
     toque: fala usada no celular. demo: precisa de um resultado na tela. mostra: partes escondidas que o passo revela enquanto dura.
     aba: aba das Configurações que o passo abre. */
  const STEPS = [
    { view: "analyze", sel: "#btn-privacy", title: "Oi! Eu sou a Concha", text: "Vou te mostrar o ISCA em poucos passos. Tudo roda no seu aparelho e nada é salvo: clique neste selo quando quiser saber mais.", pular: true },
    { view: "analyze", sel: "#dropzone", title: "1. Mande a mensagem", text: "Copie o print e aperte Ctrl+V, ou arraste o arquivo para cá. Serve para e-mail, WhatsApp e SMS.", toque: "Toque aqui e escolha o print. Serve para e-mail, WhatsApp e SMS." },
    { view: "analyze", sel: "#body", title: "2. Ou cole o texto", text: "Cole a mensagem aqui. Se copiar direto do e-mail, os links escondidos nos botões vêm junto." },
    { view: "analyze", sel: "#captura-acoes", title: "3. Ou leia da tela e do papel", text: "Em Ler da tela, corte só a mensagem ou grave enquanto rola. Com a câmera, aponte para o boleto ou a mensagem impressa.", toque: "Com a câmera, aponte para o boleto ou a mensagem impressa." },
    { view: "analyze", sel: "#email-form button[type=submit]", title: "4. Escaneie", text: "Clique em Escanear mensagem. Em segundos o resultado aparece na tela." },
    { view: "analyze", sel: ["#verdict .gauge", "#verdict"], demo: true, title: "5. Leia o resultado", text: "Aqui está a chance de ser golpe. Quanto mais perto de 100%, mais perigoso. Os motivos aparecem logo abaixo.",
      textDemo: "Usei um exemplo de banco falso. Aqui está a chance de ser golpe: quanto mais perto de 100%, mais perigoso." },
    { view: "analyze", sel: "#link-escondido", mostra: ["#link-escondido", "#link-pega-certo"], demo: true, title: "6. Confira o botão", text: "A foto não mostra para onde um botão leva. Quando este quadro aparecer, copie o link do botão, sem abrir, e cole aqui." },
    { view: "analyze", sel: "#btn-vovo", demo: true, title: "7. Explica pra minha avó", text: "O resultado em três frases, com letra grande e lido em voz alta." },
    { view: "analyze", sel: "#btn-jacliquei", demo: true, title: "8. Já clicou ou pagou?", text: "Calma. Clique aqui e veja o que fazer primeiro. Agir rápido ajuda muito." },
    { view: "links", sel: "#ld-form", title: "Detector de links", text: "Recebeu só um link? Cole aqui. O ISCA confere o endereço sem abrir a página." },
    { view: "library", sel: ".lib-busca", title: "Biblioteca de golpes", text: "Busque um golpe pelo nome e clique nele para ver um exemplo explicado." },
    { view: "academia", sel: ["#ac-inicio .ac-form", "#academia-palco"], title: "Academia ISCA", text: "Treine com mensagens de mentira. Com 70% ou mais, você ganha o certificado do ISCA." },
    { view: "analyze", sel: "#chat-fab", title: "Dúvidas? Chame a Lumi", text: "Pergunte “já cliquei, e agora?” ou peça uma imagem para mandar à família." },
    { view: "analyze", sel: "#btn-settings", title: "Configurações", text: "Aqui você muda as cores e o idioma, instala o ISCA como app e baixa a extensão." },
    { view: "analyze", title: "Pronto!", text: "Quer ver mais? Escolha um assunto. Para rever tudo, clique em Passo a passo no menu.", menu: true, video: true }
  ];

  // Assuntos: abrem só para quem quer mais detalhes
  const CAPITULOS = [
    { nome: "Resultado e laudo", icone: "file-search", passos: [
      { view: "analyze", sel: "#btn-pdf", demo: true, title: "Laudo em PDF", text: "Baixe o resultado com os sinais e os links, para guardar ou mandar ao banco ou à equipe de TI." },
      { view: "analyze", sel: "#verdict .lumi-acoes", demo: true, title: "Imagens da Lumi", text: "O Mapa do ataque mostra o caminho do golpe. O Aviso para o grupo sai pronto para mandar à família." },
      { view: "analyze", sel: "#feedback-bar", demo: true, title: "O ISCA errou? Ensine", text: "Marque Era golpe ou Era legítimo. O treino some ao fechar a aba: para guardar, exporte nas Configurações." }
    ] },
    { nome: "Links e Biblioteca", icone: "link-2", passos: [
      { view: "links", sel: "#ld-presets", title: "Testar com exemplos", text: "Sem link agora? Clique num exemplo e veja como o Doutor Siba desmascara um endereço falso." },
      { view: "links", sel: ["#rt-ver", "#ld-out .ld-olha", "#ld-out"], title: "Quem é o dono do site", text: "A resposta aparece aqui. Depois, o botão Ver a página sem abrir mostra uma foto do site e precisa de internet." },
      { view: "library", sel: "#lib-filtros", title: "Filtre os golpes", text: "Veja só os golpes de e-mail, WhatsApp, ligação ou outro canal." }
    ] },
    { nome: "Certificado e Top", icone: "award", passos: [
      { view: "academia", sel: ["#ac-inicio .ac-cert-info", "#academia-palco"], title: "Seu certificado", text: "Ao passar, escolha a cor e baixe a imagem. Para postar no LinkedIn, o ISCA mostra cada passo." },
      { view: "academia", sel: "#top-semana", title: "Top da semana", text: "As melhores notas da semana aparecem aqui. Para participar, mande seu certificado ao autor pelo LinkedIn." },
      { view: "academia", sel: ["#ac-conferir-box", "#academia-palco"], title: "Conferir um certificado", text: "Recebeu um certificado? Digite os dados e o código para saber se alguém mudou a imagem." }
    ] },
    { nome: "App e ajustes", icone: "settings", passos: [
      { view: "analyze", aba: "geral", sel: "#settings-menu", title: "Cores e idioma", text: "Escolha fundo escuro ou claro, e português, inglês ou espanhol." },
      { view: "analyze", aba: "app", sel: "#ext-item", title: "Extensão para o computador", text: "Mostra a chance de golpe dentro do Gmail e do Outlook. Funciona no Chrome, Edge e Brave." },
      { view: "analyze", aba: "app", sel: "#btn-install", title: "ISCA como aplicativo", text: "Instale para abrir numa janela própria e usar sem internet." },
      { view: "analyze", aba: "treino", sel: '[data-pane="treino"]', title: "Seu treino", text: "Exporte para guardar o que você ensinou ao ISCA. Na próxima visita, importe o arquivo." }
    ] }
  ];

  const FIM = STEPS.length - 1;
  let lista = STEPS, i = 0, root, crab, bubble, spot, lastX = null, prevFocus = null, antes = null, demo = "", revelados = [];
  const layout = () => $("#view-analyze .layout");
  const reduce = () => window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const aberto = id => { const e = $("#" + id); return !!e && !e.classList.contains("hidden"); };
  const CAMPOS = ["#sender", "#subject", "#body", "#headers"];
  const rascunho = () => CAMPOS.some(s => $(s) && $(s).value.trim());

  /* Passos do resultado: se não há nenhum na tela, usa o que a pessoa já escreveu; sem nada escrito, o exemplo do banco.
     Nunca roda durante a leitura de um arquivo nem por cima do aviso de falha. Devolve true se acabou de analisar. */
  function mostrarResultado() {
    if (aberto("result") || aberto("falha") || aberto("dz-busy")) return false;
    if (rascunho()) { const b = $("#email-form button[type=submit]"); if (!b) return false; b.click(); demo = "rascunho"; return true; }
    const ex = $('#presets [data-p="0"]'); if (!ex) return false;
    ex.click(); demo = "exemplo"; return true;
  }
  function desfazerResultado() {
    if (!demo) return;
    if (demo === "exemplo") { const b = $("#btn-clear"); if (b) b.click(); }
    else $("#body").dispatchEvent(new Event("input", { bubbles: true })); // o texto fica; só o resultado fecha
    const p = $("#platform"); if (p) p.value = antes.plataforma;
    // a análise do passo a passo não fica no histórico da sessão (só dá para limpar se ele estava vazio)
    const h = $("#btn-clear-history"), t = $("#toast"); if (h && !antes.historico) { h.click(); if (t) t.classList.add("hidden"); }
    demo = "";
  }
  const esconderRevelado = () => { revelados.forEach(e => e.classList.add("hidden")); revelados = []; };
  const abrirAba = nome => {
    const m = $("#settings-menu"); if (!m) return;
    if (nome) { const a = $('.st-tabs [data-st="' + nome + '"]'); if (a && !a.classList.contains("on")) a.click(); m.scrollTop = 0; }
    m.classList.toggle("hidden", !nome);
  };

  function build() {
    root = document.createElement("div"); root.className = "tour"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Passo a passo do ISCA");
    root.innerHTML = `<div class="tour-spot"></div>
      <div class="tour-crab"><span class="mascot mascot-concha"><img src="assets/personagens/concha-feliz.webp" alt="" /></span></div>
      <div class="tour-bubble">
        <div aria-live="polite"><b class="tour-title"></b><p class="tour-text"></p></div>
        <div class="tour-assuntos hidden" role="group" aria-label="Assuntos">${CAPITULOS.map((c, n) => `<button type="button" class="btn sm" data-cap="${n}"><i data-lucide="${c.icone}" class="i"></i><span>${c.nome}</span></button>`).join("")}</div>
        <button type="button" class="btn sm tour-video hidden" data-t="video"><i data-lucide="circle-play" class="i"></i>Ver o vídeo</button>
        <button type="button" class="tour-pular hidden" data-t="assuntos">Já conheço. Escolher um assunto</button>
        <div class="tour-foot"><span class="tour-count"></span>
          <button type="button" class="btn ghost sm" data-t="close">Sair</button>
          <button type="button" class="btn sm" data-t="prev">Voltar</button>
          <button type="button" class="btn primary sm" data-t="next">Próximo</button></div>
      </div>`;
    document.body.appendChild(root);
    spot = root.querySelector(".tour-spot"); crab = root.querySelector(".tour-crab"); bubble = root.querySelector(".tour-bubble");
    root.addEventListener("click", e => {
      e.stopPropagation(); // clicar no balão não pode fechar o menu que o passo abriu
      const c = e.target.closest("[data-cap]"); if (c) { lista = CAPITULOS[+c.dataset.cap].passos; show(0); return; }
      const b = e.target.closest("[data-t]"); if (!b) return; const t = b.dataset.t;
      if (t === "next") next(); else if (t === "prev") prev(); else if (t === "video") close(verVideo); else if (t === "assuntos") assuntos(); else close();
    });
    if (window.lucide) window.lucide.createIcons();
  }
  function onKey(e) {
    if (!root) return;
    if (e.key === "Escape") { close(); return; }
    if (e.key === "Tab") { // o Tab roda só entre os botões do balão
      const b = [...bubble.querySelectorAll("button")].filter(x => !x.disabled && x.getClientRects().length), n = b.indexOf(document.activeElement);
      e.preventDefault(); if (b.length) b[(n + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); return;
    }
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") prev();
  }
  // último passo: abre Configurações já na aba do vídeo
  const verVideo = () => { const m = $("#settings-menu"), aba = $('.st-tabs [data-st="video"]'); if (!m || !aba) return; m.classList.remove("hidden"); aba.click(); $("#video-abrir").focus(); };
  const assuntos = () => { lista = STEPS; show(FIM); };
  const next = () => (i < lista.length - 1 ? show(i + 1) : lista === STEPS ? close() : assuntos());
  const prev = () => (i > 0 ? show(i - 1) : lista === STEPS ? null : assuntos());

  const medidas = () => { const W = innerWidth, H = innerHeight, mobile = W < 700, CW = mobile ? 86 : 120, topo = $("header"), fixo = topo && /sticky|fixed/.test(getComputedStyle(topo).position); return { W, H, mobile, CW, CH: CW * 0.8, topo: (fixo ? topo.getBoundingClientRect().height : 0) + 14 }; };
  const presoNaTela = e => !!e.closest("header, .chat-fab"); // não anda com a rolagem

  function place() {
    if (!root || closing) return;
    const el = vis(lista[i].sel), { W, H, mobile, CW, CH, topo } = medidas(), BW = mobile ? W - 20 : Math.min(340, W - 16), pad = mobile ? 5 : 8, G = 14;
    let cx, cy, bx, by, r = null;
    if (el) {
      r = el.getBoundingClientRect();
      const x0 = Math.max(4, r.left - pad), x1 = Math.min(W - 4, r.right + pad); // o contorno fica sempre dentro da tela
      spot.style.cssText = `opacity:1;left:${x0}px;top:${r.top - pad}px;width:${x1 - x0}px;height:${r.height + pad * 2}px`;
    } else spot.style.cssText = "opacity:1;left:50%;top:-60px;width:0;height:0"; // só escurece o fundo
    // celular: o balão fica embaixo e a Concha senta em cima dele. Se o alvo mora lá embaixo, o balão sobe
    if (mobile) {
      const bh = bubble.offsetHeight || 180, emCima = !!r && r.bottom + pad > H - bh - 10 && r.top - pad > bh + CH + 10;
      bubble.className = "tour-bubble " + (emCima ? "alto" : "bottom"); bubble.style.transform = "";
      cx = W - CW - 14; cy = Math.max(8, H - bh - 10 - CH + 6);
      if (emCima) { cx = 14; cy = 10 + bh - 6; }
      else if (r && r.right > cx - 4 && r.bottom + pad > cy && r.left - pad > CW + 18) cx = 14; // o alvo está nesse canto: senta no outro
      if (!emCima && r && r.bottom + pad > cy && r.top < H - bh - 10) cy = Math.min(r.bottom + pad, H - bh - 24); // sem lugar: espia por trás do balão
    } else {
      const bh = bubble.offsetHeight || 170, LARG = CW + 16 + BW, ALT = Math.max(CH, bh);
      let bloco;
      if (r) {
        const x = Math.min(Math.max(r.left + Math.min(r.width * 0.15, 60), 8), W - LARG - 8), y = Math.min(Math.max(r.top + r.height / 2 - ALT / 2, topo), H - ALT - 8);
        // embaixo, em cima, à direita, à esquerda: o primeiro lugar em que nada cobre o alvo
        bloco = [[x, r.bottom + G + pad], [x, r.top - ALT - G - pad], [r.right + G + pad, y], [r.left - LARG - G - pad, y]]
          .find(([a, b]) => a >= 8 && a + LARG <= W - 8 && b >= 8 && b + ALT <= H - 8) || [W - LARG - 8, H - ALT - 8];
      } else bloco = [(W - LARG) / 2, (H - ALT) / 2];
      // perto da borda direita a Concha fica do lado direito do balão, junto do alvo
      const direita = !!r && r.left + r.width / 2 > bloco[0] + LARG / 2 + 60 && r.width < LARG;
      cx = bloco[0] + (direita ? BW + 16 : 0); bx = bloco[0] + (direita ? 0 : CW + 16);
      cy = bloco[1] + (ALT - CH) / 2; by = bloco[1] + (ALT - bh) / 2;
      bubble.className = "tour-bubble " + (direita ? "from-right" : "from-left");
      bubble.style.transform = `translate(${bx}px, ${by}px)`;
    }
    // vira para o lado em que está andando
    crab.classList.toggle("left", lastX !== null && cx < lastX);
    crab.classList.add("walking"); clearTimeout(place.t); place.t = setTimeout(() => crab.classList.remove("walking"), reduce() ? 0 : 950);
    lastX = cx;
    crab.style.width = CW + "px"; crab.style.transform = `translate(${cx}px, ${cy}px)`;
  }

  // Rola até sobrar lugar para o alvo e para o balão, os dois inteiros quando couberem. Devolve quanto esperar
  function rolar(el) {
    const { H, mobile, CH, topo } = medidas(), bh = bubble.offsetHeight || 180;
    let alvo = 0;
    if (el && !presoNaTela(el)) {
      const r = el.getBoundingClientRect(), livre = H - topo - (mobile ? bh + CH + 14 : Math.max(bh, CH) + 40);
      const y = r.height < livre ? topo + (livre - r.height) / 2 : topo + 6;
      if (!mobile && r.top >= topo && r.bottom <= topo + livre) return 0; // já está bom
      alvo = scrollY + r.top - y;
    }
    alvo = Math.max(0, Math.min(alvo, document.documentElement.scrollHeight - H));
    if (Math.abs(alvo - scrollY) < 4) return 0;
    scrollTo({ top: alvo, behavior: reduce() ? "auto" : "smooth" });
    return reduce() ? 0 : 420;
  }

  let showT, vigiaT, onde = "";
  // Se o alvo mudar de lugar depois de medido (resultado abrindo, letra carregando), traz de volta à vista e mede de novo
  function vigiar() {
    if (!root || closing) return;
    const el = vis(lista[i].sel), r = el && el.getBoundingClientRect(), agora = r ? [i, r.left, r.top + (presoNaTela(el) ? 0 : scrollY), r.width, r.height].map(Math.round).join() : i + "";
    if (agora !== onde && onde.split(",")[0] === String(i)) { rolar(el); place(); }
    onde = agora;
  }
  function show(n) {
    if (n < 0 || n >= lista.length) return;
    i = n; const st = lista[i];
    clearTimeout(showT);
    esconderRevelado(); go(st.view); abrirAba(st.aba);
    if (st.demo && mostrarResultado()) { showT = setTimeout(() => root && !closing && show(n), 650); return; }
    if (st.mostra && aberto("result") && !vis(st.mostra[0])) { revelados = st.mostra.map($).filter(e => e && e.classList.contains("hidden")); revelados.forEach(e => e.classList.remove("hidden")); }
    // se a entrada foi recolhida depois de uma análise, abre de novo para a Concha ter o que mostrar
    const alvo = st.sel && $([].concat(st.sel)[0]);
    if (alvo && alvo.closest(".layout.recolhida .input-col")) { const b = $("#btn-expandir"); if (b) b.click(); }
    // o texto entra antes da rolagem: a altura do balão decide onde o alvo para
    const t = $("#btn-tela"), toque = st.sel === "#captura-acoes" ? !!t && t.hidden : !vis(".dz-mouse") && !!vis(".dz-toque"), menu = !!st.menu, cap = lista !== STEPS;
    root.querySelector(".tour-title").textContent = st.title;
    root.querySelector(".tour-text").textContent = (st.demo && demo === "exemplo" && st.textDemo) || (toque && st.toque) || st.text;
    root.querySelector(".tour-count").textContent = (i + 1) + " de " + lista.length;
    root.querySelector(".tour-video").classList.toggle("hidden", !st.video);
    root.querySelector(".tour-assuntos").classList.toggle("hidden", !menu);
    root.querySelector(".tour-pular").classList.toggle("hidden", !st.pular);
    root.querySelector('[data-t="prev"]').disabled = i === 0 && !cap;
    root.querySelector('[data-t="next"]').textContent = i < lista.length - 1 ? "Próximo" : cap ? "Mais assuntos" : "Concluir";
    showT = setTimeout(() => requestAnimationFrame(place), rolar(vis(st.sel)));
    root.querySelector('[data-t="next"]').focus({ preventScroll: true });
  }

  function open() {
    if (root) return;
    prevFocus = document.activeElement;
    const L = layout(), aba = $(".st-tabs button.on"), h = $("#history");
    antes = { view: ativa(), y: scrollY, recolhida: !!L && L.classList.contains("recolhida"), temResultado: !!L && L.classList.contains("tem-resultado"), aba: aba && aba.dataset.st, plataforma: $("#platform") ? $("#platform").value : "auto", historico: !!h && !!h.querySelector("[data-h]"), chat: aberto("chat-panel") };
    abrirAba("");
    if (antes.chat) $("#chat-close").click();
    build(); lastX = null; demo = ""; lista = STEPS;
    // a Concha sai do selo "100% Local" (onde ela mora) e anda até o primeiro ponto
    const home = $("#concha-pill");
    if (home) { const r = home.getBoundingClientRect(); crab.style.transition = "none"; crab.style.width = r.width + "px"; crab.style.transform = `translate(${r.left}px, ${r.top}px)`; lastX = r.left; void crab.offsetWidth; crab.style.transition = ""; home.closest(".mascot").classList.add("tour-away"); }
    document.addEventListener("keydown", onKey); addEventListener("resize", place); addEventListener("scroll", place, { passive: true });
    onde = ""; vigiaT = setInterval(vigiar, 300);
    show(0);
  }
  // Tudo volta a ser como era antes do passo a passo
  function restaurar() {
    esconderRevelado();
    if (antes.aba) abrirAba(antes.aba);
    abrirAba("");
    const tinhaDemo = !!demo; desfazerResultado();
    const L = layout();
    if (L) {
      if (tinhaDemo && !antes.temResultado) L.classList.remove("tem-resultado");
      if (L.classList.contains("recolhida") !== antes.recolhida && (!antes.recolhida || aberto("result"))) { const b = $(antes.recolhida ? "#btn-recolher" : "#btn-expandir"); if (b) b.click(); }
    }
    go(antes.view);
    scrollTo({ top: antes.y, behavior: "auto" });
  }
  let closing = false;
  function close(depois) {
    if (!root || closing) return;
    closing = true; clearTimeout(showT); clearInterval(vigiaT);
    document.removeEventListener("keydown", onKey); removeEventListener("resize", place); removeEventListener("scroll", place);
    restaurar();
    // o balão some e a Concha volta andando para o selo "100% Local"
    root.classList.add("closing");
    const home = $("#concha-pill"), r = home && home.getBoundingClientRect();
    const end = () => {
      if (root) root.remove(); root = null; closing = false;
      if (home) home.closest(".mascot").classList.remove("tour-away");
      if (antes.chat && typeof depois !== "function") $("#chat-fab").click();
      const b = $("#btn-tour"), f = b && b.getClientRects().length ? b : prevFocus; if (f && f.focus) f.focus({ preventScroll: true });
      if (typeof depois === "function") depois();
    };
    if (!r || reduce()) return end();
    crab.classList.toggle("left", lastX !== null && r.left < lastX);
    crab.classList.add("walking"); clearTimeout(place.t);
    crab.style.width = r.width + "px"; crab.style.transform = `translate(${r.left}px, ${r.top}px)`;
    setTimeout(end, 1000);
  }
  const b = $("#btn-tour"); if (b) b.addEventListener("click", open);
  window.ISCA = window.ISCA || {}; window.ISCA.tour = { open, close: () => close(), _passos: STEPS, _capitulos: CAPITULOS };
})();
