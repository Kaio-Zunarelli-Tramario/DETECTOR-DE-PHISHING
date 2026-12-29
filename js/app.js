/* =====================================================================
   ISCA — Interface
   ===================================================================== */
(function () {
  const K = window.ISCA, E = K.engine, P = K.parsers;
  const esc = E.escapeHtml;
  const $ = id => document.getElementById(id);
  const icons = () => { if (window.lucide) window.lucide.createIcons(); };

  const VERSAO = "159"; // a mesma do sw.js (tests/seg-tela.js confere)
  const state = { ocrText: "", source: "texto", incompleto: [], porque: [], analisado: "", partes: null, vez: 0, lendo: null, qrUrls: [], anchors: [], last: null, history: [], thumbUrl: null, chat: [], ollamaModel: "" };

  /* ------------------------------ Presets ------------------------------ */
  const PRESETS = [
    { label: "Banco (Itaú falso)", color: "var(--extreme)", sender: "Itaú Unibanco <atendimento@itau-seguranca-digital.com>", subject: "Urgente: seu iToken expirou — acesso será bloqueado hoje",
      body: "Prezado cliente,\n\nIdentificamos que o seu dispositivo de segurança iToken expirou. Para evitar o bloqueio do seu acesso ao internet banking, atualize seus dados imediatamente.\n\nClique aqui e confirme sua senha de 6 dígitos e os dados do cartão:\nhttps://itau.com.br.atualizacao-cadastral.top/login/verificar\n\nO prazo expira em 24 horas.\n\nAtenciosamente,\nCentral de Segurança Itaú" },
    { label: "Correios taxado", color: "var(--high)", sender: "Correios <rastreamento@correios-entregas.online>", subject: "Sua encomenda está retida — pagamento pendente",
      body: "Olá,\n\nSua encomenda foi taxada e está retida no centro de distribuição aguardando pagamento da taxa de liberação de R$ 39,90.\n\nRealize o pagamento via PIX em até 48 horas ou o objeto será devolvido ao remetente.\n\nPagar agora: https://bit.ly/correios-taxa-2026\n\nCorreios" },
    { label: "CEO pede PIX (BEC)", color: "var(--high)", sender: "Roberto Andrade - Diretor <diretoria.roberto@outlook.com>", subject: "Pedido confidencial",
      body: "Oi, você está disponível?\n\nPreciso que você faça uma transferência urgente para um fornecedor ainda hoje. Estou em reunião e não posso falar agora. Mantenha isso em sigilo, depois explico.\n\nMe responda por aqui que te passo os dados bancários.\n\nRoberto" },
    { label: "Microsoft 365 + QR", color: "var(--med)", sender: "Microsoft 365 <no-reply@rnicrosoft-security.com>", subject: "Ação necessária: sua senha expira hoje",
      body: "Sua senha do Microsoft 365 expira hoje.\n\nPara manter a mesma senha e evitar a suspensão da sua caixa de correio, escaneie o QR code abaixo com seu celular e faça login.\n\n[QR CODE]\n\nEquipe de TI" },
    { label: "Renovação Norton (ligue)", color: "var(--med)", sender: "Norton Billing <invoice@nortonsecure-billing.com>", subject: "Pedido #NT-88231 confirmado",
      body: "Sua assinatura do Norton 360 foi renovada automaticamente no valor de R$ 1.499,00 e será debitada em 24 horas.\n\nSe você não reconhece esta compra e deseja cancelar, ligue imediatamente para nossa central: 0800 591 2233.\n\nObrigado por escolher Norton." },
    { label: "E-mail legítimo", color: "var(--low)", sender: "Mariana Silva <mariana.silva@empresa.com.br>", subject: "Reunião de equipe amanhã às 10h — pauta",
      body: "Olá pessoal,\n\nSegue o relatório mensal para revisão antes da reunião de amanhã às 10h na sala 3. Obrigado pela atualização do projeto nesta semana.\n\nPodem confirmar a disponibilidade?\n\nAbraços,\nMariana" }
  ];
  $("presets").innerHTML = PRESETS.map((p, i) => `<button type="button" class="chip" data-p="${i}"><span class="sw" style="background:${p.color}"></span>${esc(p.label)}</button>`).join("");
  $("presets").addEventListener("click", e => {
    const b = e.target.closest("[data-p]"); if (!b) return;
    const p = PRESETS[+b.dataset.p];
    resetInputExtras();
    $("sender").value = p.sender; $("subject").value = p.subject; $("body").value = p.body; $("headers").value = "";
    updateCount(); run();
  });

  $("model-info").textContent = `Modelo: ${E.AI_INFO.docs} amostras · ${E.AI_INFO.vocab} termos`;

  /* ------------------------------ Tema / navegação ------------------------------ */
  const syncTheme = () => document.querySelectorAll("#theme-seg button").forEach(b => { const on = b.dataset.t === document.documentElement.getAttribute("data-theme"); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  syncTheme();
  $("theme-seg").addEventListener("click", e => { const b = e.target.closest("[data-t]"); if (!b) return; document.documentElement.setAttribute("data-theme", b.dataset.t); syncTheme(); });
  $("btn-settings").addEventListener("click", e => { e.stopPropagation(); $("settings-menu").classList.toggle("hidden"); });
  document.addEventListener("click", e => { if (!e.target.closest(".settings")) $("settings-menu").classList.add("hidden"); });
  new MutationObserver(() => $("btn-settings").setAttribute("aria-expanded", String(!$("settings-menu").classList.contains("hidden")))).observe($("settings-menu"), { attributes: true, attributeFilter: ["class"] });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && !$("settings-menu").classList.contains("hidden")) { $("settings-menu").classList.add("hidden"); $("btn-settings").focus(); } });
  // Janelas: o foco entra, o Tab não escapa para trás, Esc fecha e o foco volta para onde estava
  ["ext-modal", "treino-modal", "privacy-modal", "video-modal"].forEach(id => {
    const el = $(id); let fora = null, volta = null;
    new MutationObserver(() => {
      const aberta = !el.classList.contains("hidden");
      if (aberta && !fora) {
        volta = document.activeElement; if (!volta || volta === document.body || volta.closest(".hidden") || el.contains(volta)) volta = $("btn-settings");
        fora = [...document.body.children].filter(x => x !== el && !x.inert && x.id !== "toast"); fora.forEach(x => { x.inert = true; });
        if (!el.contains(document.activeElement)) { const alvo = el.querySelector("[data-close], button"); if (alvo) alvo.focus(); }
      } else if (!aberta && fora) { fora.forEach(x => { x.inert = false; }); fora = null; if (volta && volta.isConnected) volta.focus(); }
    }).observe(el, { attributes: true, attributeFilter: ["class"] });
    if (id !== "video-modal") el.addEventListener("keydown", e => { if (e.key === "Escape") { e.stopPropagation(); el.classList.add("hidden"); } });
  });
  // Rola até o elemento sem deixar o começo dele escondido atrás da barra do topo (que é fixa no computador)
  const irAte = el => { const b = document.querySelector(".topbar"), h = b && getComputedStyle(b).position === "sticky" ? b.offsetHeight : 0; el.style.scrollMarginTop = (h + 12) + "px"; el.scrollIntoView({ behavior: calmo() ? "auto" : "smooth", block: "start" }); };
  const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  $("nav").addEventListener("click", e => {
    const b = e.target.closest("[data-view]"); if (!b) return;
    document.querySelectorAll("#nav button").forEach(x => { x.classList.toggle("active", x === b); if (x === b) x.setAttribute("aria-current", "page"); else x.removeAttribute("aria-current"); });
    // celular: o menu rola para o lado; a aba aberta fica no meio, à vista
    const nav = $("nav"); if (nav.scrollWidth > nav.clientWidth + 4 && b.getBoundingClientRect) { const r = b.getBoundingClientRect(), q = nav.getBoundingClientRect(); nav.scrollLeft += r.left - q.left - (q.width - r.width) / 2; }
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("hidden", v.id !== "view-" + b.dataset.view));
    document.body.dataset.view = b.dataset.view;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  });
  // Logo do ISCA: volta para a tela principal (Análise) sem recarregar a página
  $("brand-home").addEventListener("click", e => { e.preventDefault(); document.querySelector('#nav [data-view="analyze"]').click(); });
  $("btn-privacy").addEventListener("click", () => { cspAoVivo(); $("privacy-modal").classList.remove("hidden"); });
  // Lê a regra CSP desta própria página e mostra, em português, o que ela bloqueia
  function cspAoVivo() {
    const m = document.querySelector('meta[http-equiv="Content-Security-Policy"]'), lista = $("csp-regras");
    if (!m) { $("csp-estado").textContent = "não encontrado"; $("csp-tag").textContent = "ausente"; lista.innerHTML = ""; return; }
    const d = {};
    m.content.split(";").forEach(p => { const [k, ...v] = p.trim().split(/\s+/); if (k) d[k] = v; });
    const fora = k => (d[k] || []).filter(v => /^https?:/.test(v));
    const locais = h => /localhost|127\.0\.0\.1/.test(h);
    const conexoes = fora("connect-src"), imgs = fora("img-src");
    // "<b>Título:</b> texto" vira um cartãozinho: ícone, título e texto em linhas separadas
    const reg = (ok, t) => { const m = t.match(/^<b>(.*?):<\/b>\s*(.*)$/); return `<li class="${ok ? "ok" : "av"}"><i data-lucide="${ok ? "check-circle-2" : "info"}" class="i"></i><div><b>${m ? m[1] : ""}</b><span>${m ? m[2] : t}</span></div></li>`; };
    const nada = k => (d[k] || []).join(" ") === "'none'";
    lista.innerHTML = [
      reg(conexoes.every(locais), conexoes.every(locais) ? "<b>Conexões:</b> só com o próprio ISCA" + (conexoes.length ? " e com o Ollama no seu computador (opcional)" : "") + ". Nenhum site de fora." : "<b>Conexões:</b> " + esc(conexoes.join(", "))),
      reg(nada("form-action"), "<b>Formulários:</b> não conseguem enviar nada para fora."),
      reg(nada("frame-src"), "<b>Sites embutidos:</b> bloqueados (nenhuma página de fora aparece dentro do ISCA)."),
      reg(nada("object-src"), "<b>Plugins:</b> bloqueados."),
      reg(!fora("media-src").length, "<b>Vídeo:</b> só o do próprio ISCA, e só quando você clica."),
      reg(nada("base-uri"), "<b>Endereço base:</b> travado, ninguém redireciona os arquivos do ISCA."),
      reg(!imgs.length, imgs.length ? "<b>Imagens de fora:</b> só " + esc(imgs.join(", ")) + ", usado na prévia de link opcional, e só quando você pede." : "<b>Imagens de fora:</b> nenhuma.")
    ].join("");
    $("csp-estado").textContent = "ativo nesta página"; $("csp-tag").textContent = "ativo";
    if (window.lucide) window.lucide.createIcons();
  }
  // Extensão: baixa o .zip do próprio site e abre o passo a passo certo para o navegador da pessoa
  {
    const ua = navigator.userAgent, celular = /Android|iPhone|iPad|Mobile/i.test(ua) || matchMedia("(hover: none) and (pointer: coarse)").matches;
    const nav = ua.includes("Edg/") ? "edge" : navigator.brave ? "brave" : ua.includes("Firefox/") ? "firefox" : "chrome";
    $("ext-url").textContent = nav === "edge" ? "edge://extensions" : nav === "brave" ? "brave://extensions" : "chrome://extensions";
    $("ext-menu-caminho").textContent = nav === "edge" ? "⋯ (canto superior direito) → Extensões → Gerenciar extensões" : nav === "brave" ? "☰ (canto superior direito) → Extensões" : "⋮ (canto superior direito) → Extensões → Gerenciar extensões";
    // No Edge o botão e a chave têm outro nome e lugar
    $("ext-dev-onde").textContent = nav === "edge" ? "embaixo, no canto esquerdo da página" : "no canto superior direito da página";
    $("ext-carregar").textContent = nav === "edge" ? "Carregar sem pacote" : "Carregar sem compactação";
    if (celular || nav === "firefox") {
      $("ext-aviso").textContent = celular
        ? "A extensão funciona só no navegador do computador (Chrome, Edge ou Brave): o navegador do celular não aceita extensões. Abra o ISCA no computador para instalar."
        : "A extensão funciona no Chrome, no Edge e no Brave. O Firefox ainda não é aceito.";
      $("ext-passos").classList.add("hidden"); document.querySelector("#ext-modal .ext-pronto").classList.add("hidden");
    }
    const abrir = () => { $("settings-menu").classList.add("hidden"); $("ext-modal").classList.remove("hidden"); };
    $("ext-baixar").addEventListener("click", () => { if (!celular && nav !== "firefox") $("ext-link").click(); abrir(); });
    $("ext-copiar").addEventListener("click", async () => {
      try { await navigator.clipboard.writeText($("ext-url").textContent); toast("Endereço copiado: cole na barra do navegador"); }
      catch { toast("Não deu para copiar: digite " + $("ext-url").textContent); }
    });
    $("ext-modal").addEventListener("click", e => { if (e.target.id === "ext-modal" || e.target.closest("[data-close]")) $("ext-modal").classList.add("hidden"); });
  }
  // Vídeo do ISCA: mora em Configurações > Vídeo. O arquivo só é baixado depois do clique.
  {
    const v = $("video-isca"), modal = $("video-modal");
    const CAPS = [[0, "Começo"], [35, "Mandar o e-mail"], [85, "Ler o resultado"], [141, "Análise técnica"], [195, "Explica pra avó"], [218, "Laudo em PDF"], [262, "Lumi"], [339, "Detector de links"], [367, "Biblioteca"], [400, "Academia"], [450, "Configurações"], [475, "Extensão"]];
    const mmss = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
    $("video-caps").innerHTML = CAPS.map(([s, t]) => `<button type="button" class="btn sm" data-seg="${s}"><small>${mmss(s)}</small><span>${t}</span></button>`).join("");
    const tocar = () => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    const abrir = () => { $("settings-menu").classList.add("hidden"); modal.classList.remove("hidden"); $("video-erro").classList.add("hidden"); if (!v.getAttribute("src") || v.error) { v.src = v.dataset.src; v.load(); } tocar(); v.focus(); };
    // Pular exige que o servidor entregue o arquivo em pedaços. O site entrega; o "Abrir ISCA.bat" não:
    // aí o vídeo inteiro é lido para a memória (do próprio computador) e o pulo funciona.
    const pular = async s => {
      if (!v.readyState) await new Promise(r => { v.addEventListener("loadedmetadata", r, { once: true }); setTimeout(r, 4000); });
      const da = () => v.seekable.length && v.seekable.end(v.seekable.length - 1) >= s;
      if (!da() && !v.src.startsWith("blob:")) {
        try { const b = await (await fetch(v.dataset.src)).blob(); const pronto = new Promise(r => v.addEventListener("loadedmetadata", r, { once: true })); v.src = URL.createObjectURL(b); await pronto; } catch (_) { /* fica onde está */ }
      }
      v.currentTime = s; tocar();
    };
    const fechar = () => { v.pause(); modal.classList.add("hidden"); $("btn-settings").focus(); };
    v.addEventListener("error", () => $("video-erro").classList.remove("hidden"));
    $("video-abrir").addEventListener("click", abrir);
    $("video-caps").addEventListener("click", e => { const b = e.target.closest("[data-seg]"); if (b) pular(+b.dataset.seg); });
    modal.addEventListener("click", e => { if (e.target === modal || e.target.closest("[data-close]")) fechar(); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !modal.classList.contains("hidden")) fechar(); });
  }
  $("privacy-modal").addEventListener("click", e => { if (e.target.id === "privacy-modal" || e.target.closest("[data-close]")) $("privacy-modal").classList.add("hidden"); });

  let toastT;
  K.toast = (m, ms) => toast(m, ms);
  function toast(msg, ms = 4500) { $("toast-msg").textContent = msg; $("toast").classList.remove("hidden"); clearTimeout(toastT); toastT = setTimeout(() => $("toast").classList.add("hidden"), ms); }

  /* ------------------------------ Formulário ------------------------------ */
  function updateCount() { const n = $("body").value.length; $("char-count").textContent = n + (n === 1 ? " caractere" : " caracteres"); }
  $("body").addEventListener("input", updateCount);

  function resetInputExtras() { state.ocrText = ""; state.qrUrls = []; state.anchors = []; state.attachments = []; state.eml = null; state.incompleto = []; state.porque = []; state.source = "texto"; resetDrop(); }
  // O que está escrito agora e se a pessoa escreveu algo que ainda não foi analisado
  const campos = () => ["sender", "subject", "body", "headers"].map(id => $(id).value).join("\n\n");
  const temRascunho = () => !!campos().trim() && campos() !== state.analisado;
  function limparCampos() { ["sender", "subject", "body", "headers"].forEach(id => { $(id).value = ""; }); updateCount(); }

  // Chegou outra mensagem: remetente, assunto e cabeçalhos que ainda são os da última analisada não valem para ela
  function largarAnterior() {
    const p = state.partes; if (!p) return;
    const herdados = ["sender", "subject", "headers"].filter(id => $(id).value && $(id).value === p[id]);
    herdados.forEach(id => { $(id).value = ""; });
    resetInputExtras(); state.partes = null;
    if (herdados.length) toast("Tirei o remetente e os dados da mensagem anterior");
  }
  // O corpo virou outro texto, ou é só um ajuste no mesmo? (o que sobrou igual no começo e no fim)
  function outroTexto(antes, agora) {
    if (!antes) return false;
    const menor = Math.min(antes.length, agora.length), basta = 0.3 * Math.max(1, menor); let n = 0;
    while (n < menor && n < basta && antes[n] === agora[n]) n++;
    for (let i = 1; n < basta && i <= menor - n && antes[antes.length - i] === agora[agora.length - i];) { n++; i++; }
    return n < basta;
  }
  // Mexeu em qualquer campo: a nota que estava ali não é mais do que está escrito
  ["sender", "subject", "body", "headers"].forEach(id => $(id).addEventListener("input", e => {
    const veioPronto = /^insertFromDrop/.test(e.inputType || "") || String(e.data || "").length >= 20; // arrastado ou colado pelo teclado do celular
    if (id === "body" && state.partes && (veioPronto || outroTexto(state.partes.body, $("body").value))) largarAnterior();
    if (state.last || state.lendo || !$("falha").classList.contains("hidden")) esconderResultado({ manterLugar: true });
  }));

  // Só uma leitura de arquivo por vez: qualquer entrada nova muda state.vez e a leitura anterior desiste em silêncio
  function cancelarLeitura() {
    state.vez++;
    const job = state.lendo; if (!job) return;
    state.lendo = null; pararJob(job); busy(false); resetDrop();
  }
  function pararJob(job) { job.cancelado = true; if (job.parar) job.parar(); }

  /* Toda entrada nova começa por aqui: o resultado anterior nunca fica ao lado de outra mensagem.
     Se a leitura ou a análise falhar, aparece o aviso neutro, sem nota: falhar não quer dizer "seguro". */
  function esconderResultado({ manterLugar = false, mesma = false } = {}) {
    const tinha = !!state.last;
    cancelarLeitura(); state.last = null;
    if (!manterLugar) { recolherEntrada(false); layoutEl.classList.remove("tem-resultado"); } // enquanto a pessoa digita, a tela não muda de lugar
    // Tudo que mostra o veredito fecha junto
    if (K.vovo) K.vovo.fechar();
    const zoom = $("rt-zoom"), x = zoom && zoom.querySelector('[data-z="x"]'); if (x) x.click();
    if (!mesma) $("treino-aviso").classList.add("hidden");
    if (tinha && !mesma && state.chat.length) cortarConversa();
    $("result").classList.add("hidden"); $("falha").classList.add("hidden");
    $("boleto-box").innerHTML = "";
    if (K.lumiImg && (K.lumiImg.fonteAtual() || {}).tipo === "msg") K.lumiImg.usar(null);
    setMood(null);
  }
  function mostrarFalha(motivo) {
    esconderResultado();
    $("falha-motivo").textContent = motivo || ""; $("ocr-error").classList.add("hidden"); // o motivo aparece uma vez só, no cartão
    layoutEl.classList.add("tem-resultado"); $("falha").classList.remove("hidden"); // role="alert": o leitor de tela lê sozinho
    if (window.innerWidth < 1020) irAte($("falha"));
  }
  // Na Lumi, a conversa fica, mas marcada: avisos, mapas e respostas de cima são da mensagem anterior
  function cortarConversa() {
    const c = $("chat-body"); if (c.lastElementChild && c.lastElementChild.classList.contains("chat-corte")) return;
    const d = document.createElement("div"); d.className = "chat-corte"; d.textContent = "Daqui para cima, a conversa é sobre a mensagem anterior.";
    c.appendChild(d);
  }
  $("btn-falha-print").addEventListener("click", () => $("file-input").click());

  function fillFields(p) {
    if (p.sender) $("sender").value = p.sender;
    if (p.subject) $("subject").value = p.subject;
    $("body").value = p.body || "";
    if (p.headers) { $("headers").value = p.headers; }
    if (p.anchors) state.anchors = p.anchors;
    if (p.attachments) state.attachments = p.attachments;
    if (p.eml) state.eml = p.eml;
    state.incompleto = p.incompleto || [];
    updateCount();
  }

  // Os links que vieram escondidos na cópia entram na análise (js/parsers.js: linksDaCopia)
  function pegarLinks(cd, somar) {
    let l = []; try { l = P.linksDaCopia(cd.getData("text/html")); } catch (err) { console.error(err); }
    if (l.length) state.anchors = (somar ? state.anchors : []).concat(l);
    return l.length;
  }
  const falaLinks = n => n === 1 ? "Achei 1 link na cópia e vou conferir também" : `Achei ${n} links na cópia e vou conferir também`;
  $("body").addEventListener("input", () => { if (!$("body").value.trim() && !state.lendo) state.anchors = []; }); // apagou a mensagem: os links dela saem junto
  // Colar e-mail completo no corpo → preenche os campos
  $("body").addEventListener("paste", e => {
    const t = e.clipboardData && e.clipboardData.getData("text/plain");
    if (!t || [...(e.clipboardData.items || [])].some(i => i.type.startsWith("image/"))) return;
    const todo = $("body").selectionStart === 0 && $("body").selectionEnd === $("body").value.length;
    esconderResultado({ manterLugar: true });
    let parsed = null;
    if (todo || t.trim().length >= 20) largarAnterior(); // colar uma palavra no meio é só ajuste
    try { parsed = P.parsePasted(t); } catch (err) { console.error(err); } // não separou os campos: o texto entra como foi colado
    if (parsed) {
      e.preventDefault();
      resetInputExtras(); $("headers").value = ""; // cabeçalho de outra mensagem não vale para esta
      state.source = parsed.kind === "raw" ? "e-mail bruto colado" : "e-mail encaminhado colado";
      state.ocrText = t;
      fillFields(parsed); const n = pegarLinks(e.clipboardData, true);
      toast(n ? falaLinks(n) : parsed.kind === "raw" ? "E-mail completo reconhecido: cabeçalhos e corpo separados" : "Campos De/Assunto preenchidos automaticamente");
    } else { const n = pegarLinks(e.clipboardData, !todo); if (n) toast(falaLinks(n)); }
  });

  /* Altura real do topo (muda quando o menu quebra em duas linhas): a tela inicial usa para caber sem rolar */
  const topo = document.querySelector(".topbar");
  const medirTopo = () => document.documentElement.style.setProperty("--topo-h", (topo ? topo.offsetHeight : 90) + "px");
  medirTopo(); addEventListener("resize", medirTopo); addEventListener("load", medirTopo);
  if (topo && window.ResizeObserver) new ResizeObserver(medirTopo).observe(topo);

  /* ---------- Cena da tela inicial: Tico e Doutor Siba falam ao passar o mouse, focar ou tocar ---------- */
  const FALAS = {
    tico: ["Oi, eu sou o Tico! Recebeu uma mensagem estranha? Cole aqui e eu digo se parece golpe.", "Vale e-mail, WhatsApp, SMS ou print. Nada sai do seu aparelho.", "Golpista tem pressa. A gente não: lê com calma.", "Sem mensagem agora? Toque num exemplo ali embaixo e veja como funciona."],
    siba: ["Eu sou o Doutor Siba: mostro cada disfarce do golpista.", "Nome de banco no remetente não prova nada. Eu confiro o domínio.", "Link bonito engana. Eu olho para onde ele leva de verdade.", "Pedido de PIX urgente do “chefe”? Confirme por outro canal."]
  };
  const cenaVez = { tico: 0, siba: 0 }, cenaT = {};
  function falar(quem, ficar) {
    Object.keys(FALAS).forEach(o => { if (o !== quem) calar(o, true); });
    const b = document.querySelector(".fala-" + quem), p = document.querySelector('.cena-pers[data-quem="' + quem + '"]');
    if (!b || !p) return;
    clearTimeout(cenaT[quem]);
    if (!b.classList.contains("on")) { b.querySelector("span").textContent = FALAS[quem][cenaVez[quem]++ % FALAS[quem].length]; }
    b.classList.add("on"); p.classList.remove("falando"); void p.offsetWidth; p.classList.add("falando");
    if (ficar) cenaT[quem] = setTimeout(() => calar(quem), ficar);
  }
  function calar(quem, ja) {
    clearTimeout(cenaT[quem]);
    const fim = () => { const b = document.querySelector(".fala-" + quem), p = document.querySelector('.cena-pers[data-quem="' + quem + '"]'); if (b) b.classList.remove("on"); if (p) p.classList.remove("falando"); };
    if (ja) fim(); else cenaT[quem] = setTimeout(fim, 1400);
  }
  document.querySelectorAll(".cena-pers").forEach(p => {
    const q = p.dataset.quem;
    p.addEventListener("mouseenter", () => falar(q));
    p.addEventListener("mouseleave", () => calar(q));
    p.addEventListener("focus", () => falar(q));
    p.addEventListener("blur", () => calar(q));
    // toque (celular) ou Enter: troca a frase e deixa o balão um tempo na tela
    p.addEventListener("click", () => { const b = document.querySelector(".fala-" + q); if (b) b.classList.remove("on"); falar(q, 5000); });
  });
  // o Tico se apresenta sozinho e, logo depois de o balão dele sumir, o Doutor Siba
  // (espera a abertura terminar; só não fala por cima de quem está com o mouse ou o foco num personagem)
  const inicioFalas = document.getElementById("intro") ? 3000 : 1100;
  const podeFalar = () => !document.querySelector("#view-analyze .layout.tem-resultado") && !document.querySelector(".cena-pers:hover, .cena-pers:focus-visible");
  setTimeout(() => { if (podeFalar()) falar("tico", 6000); }, inicioFalas);
  // tenta de novo a cada segundo (até 6 s) se o mouse estiver num personagem na hora
  const sibaFala = (tentativas) => { if (podeFalar()) falar("siba", 4200); else if (tentativas > 0) setTimeout(() => sibaFala(tentativas - 1), 1000); };
  setTimeout(() => sibaFala(6), inicioFalas + 8000);

  /* ---------- Entrada recolhível: depois de analisar, o resultado ganha a tela ---------- */
  const layoutEl = document.querySelector("#view-analyze .layout");
  const largo = () => window.matchMedia("(min-width: 1021px)").matches; // em 1 coluna não há o que recolher
  function recolherEntrada(sim) {
    layoutEl.classList.toggle("recolhida", !!sim);
    $("btn-expandir").setAttribute("aria-expanded", "false");
    $("btn-recolher").setAttribute("aria-expanded", sim ? "false" : "true");
  }
  $("btn-recolher").addEventListener("click", () => { recolherEntrada(true); $("btn-expandir").focus(); });
  $("btn-expandir").addEventListener("click", () => { recolherEntrada(false); $("btn-recolher").focus(); });
  $("btn-nova").addEventListener("click", () => { $("btn-clear").click(); window.scrollTo({ top: 0, behavior: calmo() ? "auto" : "smooth" }); $("body").focus({ preventScroll: true }); });

  $("btn-clear").addEventListener("click", () => {
    esconderResultado(); limparCampos();
    $("platform").value = "auto";
    resetInputExtras(); updateCount();
    $("form-error").classList.add("hidden");
  });

  /* ------------------------- Personagens ------------------------- */
  // Tico (guia), Concha (privacidade), Doutor Siba (disfarces) e Lumi (assistente)
  const PERS = n => "assets/personagens/" + n + ".webp";
  // Humor da turma conforme o último resultado: tranquila, desconfiada ou em alerta
  function mood(r) { return !r ? "ok" : r.level.id === "low" ? (naoLido(r).length ? "warn" : "ok") : r.level.id === "med" ? "warn" : "bad"; }
  function setMood(r) {
    const m = mood(r), alert = m !== "ok";
    $("concha-pill").src = PERS(alert ? "concha-alerta" : "concha-feliz");
    document.querySelectorAll(".lumi-img").forEach(im => { im.src = PERS(alert ? "lumi-alerta" : "lumi-feliz"); });
  }
  const TICO = {
    ok: ["Tico aprovou", "Tudo tranquilo por aqui! Mesmo assim, nunca passe senha ou código por e-mail."],
    warn: ["Tico ficou desconfiado", "Hmm, tem algo estranho aqui. Não use o telefone nem o link da mensagem: ligue para o número do verso do cartão ou abra o app."],
    certo: ["Tico quer ver o botão", "No texto não achei nada estranho. Antes de clicar, me mostre para onde o botão leva."],
    talvez: ["Tico olhou a imagem", "Não achei nada estranho no texto. Se tiver botão ou link, confira comigo antes de clicar."],
    numero: ["Tico quer que você ligue antes", "Quem diz que trocou de número pode ser golpista. Ligue para o número antigo e ouça a voz da pessoa antes de responder."],
    parte: ["Tico não leu tudo", "Uma parte ficou de fora, então não dá para dizer que está tudo bem. Confirme pelo canal oficial antes de clicar ou pagar."],
    bad: ["Tico está em alerta", "Opa! Isso tem cara de golpe. Não clique, não responda e não pague."]
  };

  document.addEventListener("isca-idioma-falhou", () => toast({ en: "Part of the translation didn't load. Check your connection and choose the language again.", es: "Parte de la traducción no se cargó. Revisa tu conexión y elige el idioma otra vez." }[K.i18n.idioma()] || "Parte da tradução não carregou. Confira a internet e escolha o idioma de novo.", 7000));
  $("email-form").addEventListener("submit", e => { e.preventDefault(); run(); });
  // Chegou algo pelo "Compartilhar" do celular (app instalado): lê, apaga e analisa na hora
  async function receberCompartilhado() {
    if (location.hash !== "#compartilhado" || !("caches" in window)) return;
    history.replaceState(null, "", location.pathname + location.search);
    const vez = state.vez;
    try {
      const c = await caches.open("isca-compartilhado");
      const rj = await c.match("compartilhado.json"), rb = await c.match("compartilhado.bin");
      await c.delete("compartilhado.json"); await c.delete("compartilhado.bin");
      if (!rj && !rb) return;
      const d = rj ? await rj.json() : {}, blob = rb ? await rb.blob() : null;
      // Um site também pode mandar algo para cá: o que a pessoa escreveu só sai se ela deixar
      if ((temRascunho() || vez !== state.vez) && !confirm("Recebido pelo Compartilhar. Trocar o texto que você escreveu por ele?")) return;
      esconderResultado(); largarAnterior();
      usarCompartilhado(d, blob, rb && rb.headers.get("x-nome"));
    } catch (err) { console.error(err); mostrarFalha(); }
  }
  function usarCompartilhado(d, blob, nome) {
    const aviso = () => toast("Mensagem recebida pelo Compartilhar. Não foi você? Toque em Limpar tudo.", 9000);
    if (d.grande) { resetInputExtras(); mostrarFalha("Imagem grande demais (mais de 20 MB). Mande um print menor ou cole o texto."); return; }
    if (blob) { try { nome = decodeURIComponent(nome || "print"); } catch (_) { nome = "print"; } abrirArquivo(new File([blob], nome, { type: blob.type })); aviso(); return; }
    const t = [d.title, d.text].filter(Boolean).join("\n").trim(), u = (d.url || "").trim();
    const soLink = (!t || t === u || /^\S+$/.test(t)) && /^(https?:\/\/|www\.)\S+$|^\S+\.\S+\/?\S*$/i.test(u || t);
    if (soLink) {
      const bt = document.querySelector('[data-view="links"]'); if (bt) bt.click();
      $("ld-url").value = u || t; $("ld-form").requestSubmit();
    } else {
      resetInputExtras(); limparCampos();
      if (d.cortado) state.incompleto = ["corpo"];
      $("body").value = t + (u && !t.includes(u) ? "\n" + u : ""); updateCount();
      if (!run()) return;
    }
    aviso();
  }
  window.addEventListener("load", () => setTimeout(receberCompartilhado, 300));
  window.addEventListener("hashchange", receberCompartilhado);
  $("toggle-ml").addEventListener("change", () => { if (state.last) run(false); });
  $("platform").addEventListener("change", () => { if (state.last) run(false); });

  /* ------------------------------ Análise ------------------------------ */
  // Devolve true só quando há um resultado novo na tela
  function run(save = true) {
    esconderResultado({ mesma: campos() === state.analisado });
    try { return analisar(save); }
    catch (err) { console.error(err); mostrarFalha(); return false; }
  }
  function analisar(save) {
    const input = {
      sender: $("sender").value, subject: $("subject").value, body: $("body").value, headers: $("headers").value,
      useML: $("toggle-ml").checked, platformChoice: $("platform").value,
      uiText: [state.ocrText, $("headers").value ? "" : ""].join("\n"), qrUrls: state.qrUrls, anchors: state.anchors, attachments: state.attachments || [], eml: state.eml, source: state.source, incompleto: state.incompleto, porque: state.porque
    };
    if (!input.sender.trim() && !input.subject.trim() && !input.body.trim() && !input.headers.trim()) { $("form-error").classList.remove("hidden"); $("body").focus(); return false; }
    $("form-error").classList.add("hidden");
    state.analisado = campos(); state.partes = { sender: input.sender, subject: input.subject, body: input.body, headers: input.headers };
    const r = E.analyze(input);
    if (!r || !Number.isFinite(r.percent)) throw new Error("análise sem resultado");
    if (!naoLido(r).length && state.incompleto.length) r.meta.incompleto = state.incompleto.slice();
    // Print de e-mail, ou imagem lida pela metade: pode haver um botão que o texto não mostra, mesmo com outro endereço escrito
    const m = r.meta, semLink = !(state.anchors || []).some(a => /^(?:https?:\/\/|www\.)/i.test(String((a && a.href) || "").trim()));
    if (deImagem(r) && semLink && !semConferir(r) && r.percent < 50 && !/c[âa]mera \(/i.test(m.source) && ((r.urls.length && r.platform && /gmail|outlook|yahoo|mail/i.test(r.platform.name)) || naoLido(r).length)) m.linkTalvez = true;
    if (semConferir(r)) r.msChecklist.forEach(c => { if (c.id === 1 && c.status === "clear") c.status = "unknown"; }); // destino do botão: ninguém viu ainda
    r.meta.porque = naoLido(r).length ? state.porque.filter(k => NAO_LI[k]) : [];
    state.last = r;
    if (K.lumiImg) K.lumiImg.usar({ tipo: "msg", r });
    if (save) marcarAba("now"); // cada análise começa pelo "Agora"
    render(r);
    // Boleto no texto ou no print: banco, valor, vencimento e se os dígitos conferem (só informa)
    const bol = K.boleto ? K.boleto.ler([input.subject, input.body, state.ocrText].join("\n")) : null;
    $("boleto-box").innerHTML = (bol ? K.boleto.cartao(bol, r) : "") + (K.boleto && r.pix && r.pix.length ? r.pix.slice(0, 2).map(x => K.boleto.cartaoPix(x, r)).join("") : "");
    if (window.lucide) window.lucide.createIcons();
    // O leitor de tela lê sempre o resultado que está na tela; o foco só vai até ele quando a pessoa pediu a análise
    const t = $("verdict-title"); t.setAttribute("aria-label", `Risco ${r.level.label.toLowerCase()}, ${r.percent}%. ${t.textContent}. ${$("verdict-sub").textContent}`);
    if (save) {
      state.abriuEm = Date.now();
      t.focus({ preventScroll: true });
      document.dispatchEvent(new Event("isca:analisou"));
      state.history.unshift({ input, percent: r.percent, level: r.level, time: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) });
      state.history = state.history.slice(0, 10);
      renderHistory();
    }
    return true;
  }

  // O print mostra o botão, mas não o endereço: a pessoa cola o link copiado e a mensagem é analisada de novo com ele
  function passosDoLink(abre) { $("link-pega-passos").classList.toggle("hidden", !abre); $("link-pega-como").setAttribute("aria-expanded", String(abre)); }
  function linkRuim(ruim) { $("link-pega-erro").classList.toggle("hidden", !ruim); $("link-pega-url").setAttribute("aria-invalid", String(ruim)); }
  $("link-pega-como").addEventListener("click", () => passosDoLink($("link-pega-passos").classList.contains("hidden")));
  $("link-pega-form").addEventListener("submit", e => {
    e.preventDefault();
    const u = $("link-pega-url").value.trim(), ok = /^(?:https?:\/\/|www\.)?[^\s\/.]+\.[^\s]{2,}$/i.test(u);
    linkRuim(!ok);
    if (!ok) { $("link-pega-url").focus(); return; }
    state.anchors = state.anchors.concat({ text: "", href: /^(?:https?:\/\/|www\.)/i.test(u) ? u : "https://" + u });
    $("link-pega-url").value = "";
    if (run()) toast("Conferi o link junto com a mensagem.");
  });

  // Partes da mensagem que o ISCA não leu: uma linha curta embaixo do veredito, e nada de verde
  const NAO_LI = { imagem: "A mensagem é uma imagem: mande o print.", corpo: "Só li parte do texto.", links: "Só li parte dos links.", conversa: "Só li parte da conversa.", anexo: "Não li os anexos.", cabecalho: "Só li parte dos cabeçalhos.", erro: "Não consegui ler uma parte.", cifrado: "O texto está protegido por senha.", vazio: "Não achei texto na mensagem.", ilegivel: "O arquivo não parece um e-mail.",
    // Quando dá para saber o que faltou numa imagem, a frase diz
    rolagem: "A rolagem pulou um pedaço. Grave de novo, mais devagar.", limite: "A mensagem é muito comprida: não li o final.", borrado1: "Não consegui ler um texto borrado ou apagado no começo da imagem.", borrado2: "Não consegui ler um texto borrado ou apagado no meio da imagem.", borrado3: "Não consegui ler um texto borrado ou apagado no fim da imagem.", tempo: "A leitura demorou demais e um pedaço ficou sem ler.", qr: "Não deu tempo de procurar QR Code na imagem." };
  const linhasNaoLi = r => { const p = (r.meta && r.meta.porque) || [], f = naoLido(r); return (p.length ? p : Object.keys(NAO_LI).filter(k => f.includes(k))).slice(0, 2); };
  // Análise de imagem com botão que ninguém conferiu: "certo" (vi o botão), "talvez" (pode haver) ou ""
  function semConferir(r) { const m = (r && r.meta) || {}; return m.linkEscondido ? "certo" : m.linkTalvez ? "talvez" : ""; }
  const deImagem = r => /OCR|câmera/i.test((r.meta && r.meta.source) || "");
  function naoLido(r) { return (r && r.meta && r.meta.incompleto) || []; }

  const SEVC = { critical: ["CRÍTICO", "var(--extreme)"], high: ["ALTO", "var(--high)"], med: ["MÉDIO", "var(--med)"], low: ["BAIXO", "var(--low)"] };
  const lvVar = r => `var(--${r.level.id === "med" ? "med" : r.level.id})`;

  function render(r) {
    layoutEl.classList.add("tem-resultado");
    if (largo()) recolherEntrada(true);
    const res = $("result"); res.classList.remove("hidden");
    res.classList.remove("scanning"); void res.offsetWidth; res.classList.add("scanning");
    document.querySelectorAll("#result > .panel, #result > .grid-2").forEach((el, i) => { el.classList.remove("fade-in"); void el.offsetWidth; el.style.animationDelay = (i * 45) + "ms"; el.classList.add("fade-in"); });

    // Veredito
    const falta = naoLido(r), semVerde = falta.length > 0 && r.level.id === "low";
    const numNovo = !semVerde && r.level.id === "low" && !!(r.meta && r.meta.numeroNovo); // "mãe, esse é meu número novo"
    const lc = lvVar(r); // a cor é sempre a do nível: risco baixo é verde. O que faltou ler fica no quadro amarelo
    const linhas = linhasNaoLi(r);
    $("nao-li").classList.toggle("hidden", !falta.length);
    // A imagem mostra o botão, mas não o destino dele: o caminho para conferir aparece sempre que falta um endereço
    const pend = semConferir(r), pega = $("link-escondido"); pega.classList.toggle("hidden", !pend); pega.classList.toggle("talvez", pend === "talvez");
    $("link-pega-certo").classList.toggle("hidden", pend !== "certo"); $("link-pega-talvez").classList.toggle("hidden", pend !== "talvez"); linkRuim(false); passosDoLink(false);
    $("nao-li").innerHTML = (linhas.length ? linhas : falta.length ? ["erro"] : []).map(k => `<span>${esc(NAO_LI[k])}</span>`).join(" ");
    $("verdict").style.setProperty("--lv", lc); $("verdict-sub").classList.toggle("falta-ler", semVerde || numNovo);
    $("lv-badge").style.setProperty("--lv", lc);
    $("lv-text").textContent = "RISCO " + r.level.label;
    $("needle").style.transform = `rotate(${-90 + r.percent * 1.8}deg)`;
    animateNumber($("pct"), r.percent);
    const titles = { low: "Parece seguro — nenhum sinal forte de golpe", med: "Suspeito — confirme antes de qualquer ação", high: "Tem muita cara de golpe", extreme: "Golpe quase certo — não interaja" };
    $("verdict-title").textContent = semVerde ? "Não li tudo — confirme antes de agir" : numNovo ? "Número novo: confirme antes de responder" : r.level.id === "low" && pend ? (pend === "certo" ? "Nada estranho no texto — falta conferir o botão" : "Nada estranho no texto da imagem") : titles[r.level.id];
    $("verdict-sub").textContent = semVerde && (r.meta.porque || []).length ? "No que eu li não achei sinal forte. Confirme com quem mandou antes de clicar ou pagar." : r.headline || r.level.summary;
    $("verdict-sub").title = r.level.summary;
    const m = mood(r);
    $("tico-react").className = "panel card-oceano mascot-react " + m;
    $("tico-react-img").src = PERS(m === "ok" && !numNovo ? "tico-feliz" : "tico-alerta");
    const fala = TICO[semVerde ? "parte" : numNovo ? "numero" : m === "ok" && pend ? pend : m]; $("tico-react-title").textContent = fala[0]; $("tico-react-msg").textContent = fala[1];
    setMood(r);
    [...$("scale").children].forEach((d, i) => d.classList.toggle("on", ["low", "med", "high", "extreme"][i] === r.level.id));
    const chips = [
      ["mail", "Plataforma", r.platform.name + (r.platform.confidence && r.platform.confidence < 1 ? ` · ${Math.round(r.platform.confidence * 100)}%` : "")],
      ["user", "Remetente", r.sender.provider.name + (r.signals.some(x => x.id === "auth_fail") ? " — mas a autenticação FALHOU" : "")]
    ].filter(c => c[2] && c[2] !== "—" && c[2] !== "Não identificada");
    $("meta-chips").innerHTML = chips.map(([ic, k, v]) => `<span class="mchip"><i data-lucide="${ic}" class="i" style="width:13px;height:13px"></i>${k}: <b>${esc(v)}</b></span>`).join("");

    // Gatilhos de engenharia social (só explica; não muda a %)
    $("gatilhos").innerHTML = E.gatilhosHtml(r, esc);

    // Motor
    const bar = (label, v, color, sub) => `<div class="bar-row"><div class="top"><span>${label}</span><span>${Math.round(v * 100)}%</span></div><div class="bar"><div style="background:${color}" data-w="${Math.round(v * 100)}"></div></div>${sub ? `<div class="bar-sub">${sub}</div>` : ""}</div>`;
    $("engine").innerHTML =
      bar("Heurística <span class='faint'>· peso 55%</span>", r.parts.heuristic, "var(--accent-2)", `${r.parts.heuristicPoints} pontos em ${r.signals.length} sinais`) +
      (r.useML ? bar("IA local <span class='faint'>· peso 30%</span>", r.parts.ml, "var(--accent-2)", `Regressão Logística ${Math.round(r.parts.lr * 100)}% · Naive Bayes ${Math.round(r.parts.nb * 100)}%`) : `<div class="bar-row faint">IA local desativada</div>`) +
      bar("Similaridade com golpes <span class='faint'>· peso 15%</span>", r.parts.similarity, "var(--accent-2)", r.campaigns[0] ? "mais parecido: " + esc(r.campaigns[0].campaign) : "") +
      bar("<b>Resultado final</b>", r.percent / 100, lc, "confiança da análise: " + esc(r.confidence)) +
      (r.useML && r.aiTerms.length ? `<div class="faint" style="margin-top:8px">Termos que mais pesaram para a IA:</div><div class="terms">${r.aiTerms.map(t => `<span class="term">${esc(t)}</span>`).join("")}</div>` : "");

    // Vetores
    $("vectors").innerHTML = r.attackTypes.length ? r.attackTypes.map(t => `
      <div class="vec"><div class="vec-head"><span class="vec-name">${esc(t.name)}</span><span class="vec-share">${Math.round(t.share * 100)}%</span></div>
      <p>${esc(t.desc)}</p><div class="bar"><div style="background:var(--accent)" data-w="${Math.round(t.share * 100)}"></div></div></div>`).join("")
      : `<div class="ok-box"><i data-lucide="shield-check" class="i"></i>Nenhum tipo de ataque dominante identificado.</div>`;

    // Sinais
    $("sig-count").textContent = "(" + r.signals.length + ")";
    $("signals").innerHTML = r.signals.length ? r.signals.map(s => {
      const [lab, c] = SEVC[s.sev] || SEVC.low;
      return `<li class="sig"><span class="sev" style="--c:${c}">${lab}</span><div><div class="t">${esc(s.label)}</div>${s.matches.length ? `<div class="m">${s.matches.slice(0, s.id === "sender_lookalike" ? 1 : 5).map(m => `<code>${esc(m)}</code>`).join("")}</div>` : ""}${s.id === "sender_lookalike" && s.matches[1] ? `<div class="faint">${esc(s.matches[1])}</div>` : ""}</div><span class="pts">+${s.pts}</span></li>`;
    }).join("") : `<li class="ok-box"><i data-lucide="check-circle-2" class="i"></i>Nenhum padrão suspeito específico nas regras heurísticas.</li>`;
    if (r.trust && r.trust.length) $("signals").innerHTML += r.trust.map(t => `<li class="sig trust"><span class="sev" style="--c:var(--low)">A FAVOR</span><div><div class="t">${esc(t)}</div></div><span class="pts">−</span></li>`).join("");

    // Domínio com as letras trocadas destacadas
    const marksHtml = mk => !mk ? "" : `<div class="dmarks" role="note">
        <div class="dm-line mono" aria-label="Domínio analisado">${mk.parts.map(p => p.k === "miss" ? `<mark class="dm miss" title="${esc(p.hint)}">‸</mark>` : p.k === "ok" || p.k === "plain" ? esc(p.t) : `<mark class="dm ${p.k}" title="${esc(p.hint || "")}">${esc(p.t)}</mark>`).join("")}</div>
        <div class="dm-ref">oficial: <span class="mono">${esc(mk.official)}</span></div>
        ${mk.notes.length ? `<ul class="dm-notes">${mk.notes.slice(0, 4).map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
      </div>`;

    // Remetente
    const s = r.sender;
    const tag = (t, cls) => `<span class="tag ${cls}">${esc(t)}</span>`;
    const auth = r.headers.auth || {};
    const authTxt = r.headers.present ? ["spf", "dkim", "dmarc"].map(k => `${k.toUpperCase()} ${tag(auth[k] || "?", /pass/.test(auth[k] || "") ? "good" : auth[k] ? "bad" : "")}`).join(" ") : `<span class="faint">cole os cabeçalhos para verificar</span>`;
    $("sender-info").innerHTML = `
      <dt>Nome exibido</dt><dd>${esc(s.display || "—")}</dd>
      <dt>E-mail</dt><dd class="mono">${esc(s.email || "não identificado")}</dd>
      <dt>Domínio real</dt><dd class="mono">${esc(s.reg || "—")} ${s.lookalike ? tag("imita " + s.lookalike.official, "bad") : s.provider.free ? tag("gratuito/pessoal", "warn") : s.provider.brand ? tag("oficial", "good") : ""}</dd>
      ${s.marks ? `<dd class="dm-full">${marksHtml(s.marks)}</dd>` : ""}
      <dt>Provedor</dt><dd>${esc(s.provider.name)}</dd>
      <dt>Reputação</dt><dd>${s.rank ? `entre os ${s.rank <= 1000 ? "1.000" : "10.000"} domínios mais acessados ${tag("Tranco #" + s.rank.toLocaleString("pt-BR"), "good")}` : s.reg ? `<span class="faint">fora do top 10 mil (normal para empresas pequenas; golpes quase sempre estão aqui)</span>` : "—"}</dd>
      <dt>Marcas citadas</dt><dd>${r.brandsMentioned.length ? esc(r.brandsMentioned.join(", ")) : "—"}${r.impersonated.length ? " " + tag("domínio não confere", "bad") : ""}</dd>
      ${r.headers.replyTo ? `<dt>Reply-To</dt><dd class="mono">${esc(r.headers.replyTo)}</dd>` : ""}
      <dt>Autenticação</dt><dd>${authTxt}</dd>
      <dt>Plataforma</dt><dd>${esc(r.platform.name)}<div class="faint">${esc(r.platform.evidence.join(" · "))}</div></dd>`;

    // Links
    $("link-count").textContent = "(" + r.urls.length + ")";
    $("links").innerHTML = r.urls.length ? r.urls.slice(0, 12).map(u => `
      <div class="link-item">
        <div class="host">${esc(u.display || u.host || "inválido")} ${u.official ? tag("domínio oficial conhecido", "good") : u.rank ? tag("site popular (Tranco #" + u.rank.toLocaleString("pt-BR") + ")", "") : ""}</div>
        ${marksHtml(u.marks)}
        <div class="raw">${esc(u.defanged)}</div>
        ${u.reescrito ? `<div class="faint" style="margin:4px 0">${esc(E.notaReescrito(u.reescrito, u.defanged))}</div>` : ""}
        <div class="flags">${u.flags.length ? u.flags.map(f => `<span class="flag" style="--c:${(SEVC[f.sev] || SEVC.low)[1]}">${esc(f.label)}</span>`).join("") : `<span class="faint">Sem alertas extras na URL</span>`}</div>
        ${u.url ? `<button type="button" class="link-ir" data-ir-link="${esc(u.url)}" title="Abre este link no Detector de links, com o medidor e a explicação item por item (sem abrir o site)"><i data-lucide="scan-search" class="i"></i>Conferir no Detector de links<i data-lucide="arrow-right" class="i"></i></button>` : ""}
      </div>`).join("") : pend ? "" : `<p class="faint" style="margin:0">${deImagem(r) ? "Nenhum endereço escrito foi lido na imagem." : "Nenhum link encontrado."} ${r.signals.some(x => x.id === "callback") ? "Golpes sem link costumam pedir para você ligar (callback)." : ""}</p>`;
    if (pend) $("links").innerHTML += `<p class="faint" style="margin:0">${pend === "certo" ? "Falta o link do botão: a imagem não mostra para onde ele leva." : "A imagem não mostra para onde um botão ou link leva."}</p><button type="button" class="link-ir" data-ir-pega><i data-lucide="link" class="i"></i>Mostrar como conferir</button>`;

    // Campanhas
    $("campaigns").innerHTML = r.campaigns.map(c => `<div class="camp"><span class="pct">${Math.round(c.similarity * 100)}%</span><div style="min-width:0"><div class="nm">${esc(c.campaign)}</div><div class="sm">“${esc(c.sample)}”</div></div></div>`).join("")
      + `<div class="faint" style="margin-top:8px">Mais parecido com e-mail legítimo: ${Math.round(r.legit.similarity * 100)}% (${esc(r.legit.sample || "—")})</div>`
      + (r.facts && r.facts.length ? `<div class="facts"><div class="facts-h"><i data-lucide="landmark" class="i"></i>O que as instituições citadas dizem oficialmente</div>` + r.facts.slice(0, 3).map(fx => `<div class="fact"><b>${esc(fx.brand)}</b><ul>${fx.facts.map(t => `<li>${esc(t)}</li>`).join("")}</ul>${fx.source ? `<a class="faint" href="${esc(fx.source.url)}" target="_blank" rel="noopener noreferrer">Fonte: ${esc(fx.source.name)}</a>` : ""}</div>`).join("") + `</div>` : "");

    // Checklist Microsoft
    const found = r.msChecklist.filter(c => c.status === "found").length;
    $("ms-score").textContent = found + "/10 presentes";
    $("ms-check").innerHTML = r.msChecklist.map(c => `<div class="check ${c.status}"><span class="ck">${c.status === "found" ? "!" : c.status === "clear" ? "✓" : "?"}</span><span>${esc(c.text)}${c.status === "manual" ? " <i class='faint'>(só você sabe)</i>" : ""}</span></div>`).join("");

    // Lendo o cabeçalho + selo de simulação
    $("cabecalho-info").innerHTML = K.cabecalho.html(r, E, esc);
    $("sim-badge").classList.toggle("hidden", !r.simulation);
    if (r.simulation) $("sim-badge").title = "Encontrado o cabeçalho " + r.simulation.cabecalho + ". Tem a marca de uma ferramenta de teste de conscientização. Se a sua empresa faz esses testes, provavelmente é um — mesmo assim, trate como golpe: não clique e denuncie pelo botão de phishing. A chance de phishing não muda.";

    // Plano
    state.interacao = null;
    renderPlan(document.querySelector("#plan-tabs .active").dataset.tab);

    // Texto
    $("text-hl").innerHTML = highlight(r);
    $("text-raw").textContent = state.ocrText || r.content || "";

    icons();
    requestAnimationFrame(() => document.querySelectorAll("#result [data-w]").forEach(d => { d.style.width = d.dataset.w + "%"; }));
    if (window.innerWidth < 1020) irAte($("verdict"));
  }

  function animateNumber(el, to) {
    if (calmo()) { el.innerHTML = to + "<small>%</small>"; return; }
    // o 1º quadro pode vir com hora anterior a t0: sem o Math.max aparecia "-1%"
    const t0 = performance.now(), dur = 800;
    const step = now => { const k = Math.min(1, Math.max(0, (now - t0) / dur)); el.innerHTML = Math.round(to * (1 - Math.pow(1 - k, 3))) + "<small>%</small>"; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  function highlight(r) {
    const text = r.content;
    if (!text) return `<span class="faint">Nenhum texto informado.</span>`;
    const order = { critical: 3, high: 3, med: 2, low: 1 };
    const rs = r.ranges.filter(x => x.sev !== "low").sort((a, b) => a.start - b.start || (order[b.sev] - order[a.sev]));
    let out = "", pos = 0;
    rs.forEach(x => {
      if (x.start < pos) return;
      out += esc(text.slice(pos, x.start)) + `<mark class="${order[x.sev] >= 3 ? "hi" : "md"}">${esc(text.slice(x.start, x.end))}</mark>`;
      pos = x.end;
    });
    out += esc(text.slice(pos));
    if (r.subject) out = out.replace(esc(r.subject), m => `<b>${K.i18n ? K.i18n.traduz("Assunto:") : "Assunto:"}</b> ${m}`);
    return out;
  }

  // Plano de ação
  function marcarAba(tab) { document.querySelectorAll("#plan-tabs button").forEach(x => { const on = x.dataset.tab === tab; x.classList.toggle("active", on); x.setAttribute("aria-pressed", on); }); }
  $("plan-tabs").addEventListener("click", e => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    marcarAba(b.dataset.tab); renderPlan(b.dataset.tab);
  });
  // Atalho para quem já caiu: abre os passos certos e leva até eles
  $("btn-jacliquei").addEventListener("click", () => {
    if (!state.last) return; marcarAba("clicked"); renderPlan("clicked");
    irAte($("plano-card"));
    const b = $("plan").querySelector("[data-interacao]"); if (b) b.focus({ preventScroll: true });
  });
  $("plan").addEventListener("click", e => {
    const b = e.target.closest("[data-interacao]"); if (!b) return;
    state.interacao = b.dataset.interacao; renderPlan("clicked");
    const nb = $("plan").querySelector(`[data-interacao="${state.interacao}"]`); if (nb) nb.focus();
  });
  function renderPlan(tab) {
    const r = state.last; if (!r) return;
    const rec = r.recommendations;
    const steps = arr => `<ol class="steps">${arr.map(s => `<li>${esc(s)}</li>`).join("")}</ol>`;
    let html = "";
    if (tab === "now") html = steps(rec.now);
    if (tab === "report") html = `<div class="sub-h" style="margin-top:0">${esc(rec.report.platform)}</div>` + steps(rec.report.steps) + `<div class="sub-h">Canais externos</div>` +
      rec.report.channels.map(c => `<div class="channel"><i data-lucide="flag" class="i" style="color:var(--accent);margin-top:2px"></i><div><b>${esc(c.name)}</b><span>${esc(c.how)}</span>${c.url ? ` · <a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.url.replace(/^https?:\/\//, ""))}</a>` : ""}</div></div>`).join("");
    if (tab === "safe") {
      html = steps(rec.safe);
      const official = r.impersonated.length ? `<div class="alert info"><i data-lucide="compass" class="i"></i><span>Caminho oficial: ${r.impersonated.map(b => `<b>${esc(b.name)}</b> → digite <code>${esc(b.site)}</code>`).join(" · ")}</span></div>` : "";
      const links = r.urls.length ? `<div class="sub-h">Destino real de cada link</div>` + r.urls.slice(0, 6).map(u => `<div class="channel"><i data-lucide="${u.flags.length ? "shield-alert" : "link-2"}" class="i" style="color:${u.flags.length ? "var(--extreme)" : "var(--muted)"};margin-top:2px"></i><div><b class="mono">${esc(u.reg || u.host)}</b><span>${u.flags.length ? "Não acesse — " + esc(u.flags[0].label) : "Mesmo sem alertas, prefira acessar pelo caminho oficial."}</span></div></div>`).join("") : "";
      html = official + html + links;
    }
    if (tab === "clicked") html = E.interacaoHtml(rec, state.interacao, esc) + `<div class="alert info" style="margin-top:12px"><i data-lucide="message-circle" class="i"></i><span>Tem dúvidas sobre o seu caso? Chame a <b>Lumi</b> e conte o que aconteceu (ex.: “informei minha senha”).</span></div>`;
    $("plan").innerHTML = html; icons();
  }

  $("text-tabs").addEventListener("click", e => {
    const b = e.target.closest("[data-tab]"); if (!b) return;
    document.querySelectorAll("#text-tabs button").forEach(x => x.classList.toggle("active", x === b));
    $("text-hl").classList.toggle("hidden", b.dataset.tab !== "hl");
    $("text-raw").classList.toggle("hidden", b.dataset.tab !== "raw");
  });

  /* ------------------------------ Histórico ------------------------------ */
  function renderHistory() {
    $("btn-clear-history").classList.toggle("hidden", !state.history.length);
    if (!state.history.length) { $("history").innerHTML = `<p class="faint" style="margin:0">Nada analisado ainda. O histórico some ao fechar a aba.</p>`; return; }
    $("history").innerHTML = state.history.map((h, i) => `<button data-h="${i}"><span class="hp" style="--c:var(--${h.level.id})">${h.percent}%</span><span class="hs"><b>${esc(h.input.subject || (h.input.body || "").replace(/\s+/g, " ").trim().slice(0, 40) || "(sem assunto)")}</b><span>${esc(h.input.sender || "remetente não informado")} · ${h.time}</span></span></button>`).join("");
  }
  $("history").addEventListener("click", e => {
    const b = e.target.closest("[data-h]"); if (!b) return;
    const h = state.history[+b.dataset.h]; if (!h) return;
    esconderResultado(); resetDrop();
    $("sender").value = h.input.sender; $("subject").value = h.input.subject; $("body").value = h.input.body; $("headers").value = h.input.headers || "";
    state.ocrText = h.input.uiText || ""; state.qrUrls = h.input.qrUrls || []; state.anchors = h.input.anchors || []; state.attachments = h.input.attachments || []; state.eml = h.input.eml || null; state.incompleto = h.input.incompleto || []; state.porque = h.input.porque || []; state.source = h.input.source;
    updateCount(); run(false);
  });
  $("btn-clear-history").addEventListener("click", () => { state.history = []; renderHistory(); toast("Histórico da sessão apagado"); });

  /* ------------------------------ Exportar ------------------------------ */
  const T = t => (K.i18n && K.i18n.frase ? K.i18n.frase(t) : t); // textos do ISCA; o que veio da mensagem nunca passa por aqui
  const idiomaPronto = () => (K.i18n && K.i18n.pronto ? K.i18n.pronto() : Promise.resolve());
  $("btn-pdf").addEventListener("click", async () => {
    if (!state.last) return;
    if (K.i18n && K.i18n.idioma() !== "pt") await idiomaPronto();
    if (!window.jspdf) { toast("A biblioteca de PDF não carregou. Recarregue a página."); return; }
    try { const id = K.pdf.generate(state.last, { date: new Date() }); toast("Laudo " + id + " baixado"); }
    catch (err) { console.error(err); toast("Erro ao gerar o PDF — tente copiar o resumo."); }
  });
  $("btn-vovo").addEventListener("click", () => { if (state.last && K.vovo) K.vovo.abrir(state.last); });
  const agora = () => new Date().toLocaleString(K.i18n && K.i18n.completo && K.i18n.completo() ? { en: "en-US", es: "es-419" }[K.i18n.idioma()] : "pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
  $("btn-copy").addEventListener("click", async () => {
    const r = state.last; if (!r) return;
    if (K.i18n && K.i18n.idioma() !== "pt") await idiomaPronto();
    const d = K.lumiImg.desarmaTexto; // nada do que veio da mensagem sai clicável
    const txt = [
      `${T("ISCA — Análise de phishing")}: ${r.percent}% (${T(r.level.label)})`,
      `${T("Gerado em")} ${agora()} | ${T("ISCA versão")} ${VERSAO} | ${T("Confiança da análise")}: ${T(r.confidence)}`,
      ...linhasNaoLi(r).map(k => T("Atenção:") + " " + T(NAO_LI[k])),
      `${T("Remetente")}: ${d(r.sender.raw) || "-"} | ${T("Assunto")}: ${d(r.subject) || "-"}`,
      `${T("Plataforma")}: ${T(r.platform.name)} | ${T("Tipo provável")}: ${r.attackTypes.map(t => T(t.name)).join(", ") || "-"}`,
      "", T("Sinais:"), ...r.signals.map(s => `- [${T((SEVC[s.sev] || SEVC.low)[0])}] ${d(T(s.label))}`),
      "", T("Links (desarmados):"), ...(r.urls.length ? r.urls.map(u => `- ${u.defanged}${u.flags.length ? " — " + u.flags.map(f => d(T(f.label))).join("; ") : ""}`) : semConferir(r) ? [] : ["- " + T(deImagem(r) ? "nenhum endereço escrito na imagem" : "nenhum")]), ...(semConferir(r) ? ["- " + T("a imagem não mostra para onde um botão leva: " + (semConferir(r) === "certo" ? "falta conferir o botão" : "se houver botão ou link, falta conferir"))] : []),
      "", T("O que fazer:"), ...r.recommendations.now.map(s => "- " + d(T(s))),
      "", T("Resultado indicativo, gerado localmente.")
    ].join("\n");
    try { await navigator.clipboard.writeText(txt); toast("Resumo copiado"); }
    catch { const ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); toast("Resumo copiado"); }
  });
  // Indicadores para profissionais: colunas por tabulação, links e domínios desarmados, sem fórmula de planilha
  K.indicadores = r => {
    const h = r.headers || {}, d = s => String(s || "").replace(/\./g, "[.]").replace(/^http/i, "hxxp");
    const cel = v => { const t = String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]+/g, " ").trim(); return /^["']?[=+\-@]/.test(t) ? "'" + t : t; };
    return [["tipo", "valor", "contexto"].map(T), [T("gerado em"), agora(), T("ISCA versão") + " " + VERSAO], [T("risco"), r.percent + "%", T(r.level.label)], [T("remetente"), d(r.sender.email), K.lumiImg.desarmaTexto(r.sender.display)], [T("dominio"), d(r.sender.reg), T("remetente")],
      ["reply-to", d(h.replyTo), ""], ["return-path", d(h.returnPath), ""], ["message-id", d(h.messageId), ""],
      ...["spf", "dkim", "dmarc"].map(k => [k, (h.auth || {})[k] || "", T("cabeçalho")]),
      ...(h.received || []).filter(x => x && x.ip).map(x => ["ip", d(x.ip), "Received"]),
      ...r.urls.map(u => ["url", u.defanged, K.lumiImg.desarmaTexto(u.flags.map(f => T(f.label)).join("; "))]),
      ...r.signals.map(s => [T("sinal"), s.id, K.lumiImg.desarmaTexto(T(s.label))])].filter(l => l[1]).map(l => l.map(cel).join("\t")).join("\n");
  };
  $("btn-ioc").addEventListener("click", async () => {
    if (!state.last) return;
    if (K.i18n && K.i18n.idioma() !== "pt") await idiomaPronto();
    try { await navigator.clipboard.writeText(K.indicadores(state.last)); toast("Indicadores copiados: cole na planilha ou no chamado"); } catch { toast("Não deu para copiar neste navegador."); }
  });
  $("btn-ask").addEventListener("click", () => { openChat(); ask("Por que deu esse resultado?", true); });

  /* ------------------------------ Print / arquivo ------------------------------ */
  const dz = $("dropzone");
  function resetDrop() {
    if (state.thumbUrl) { URL.revokeObjectURL(state.thumbUrl); state.thumbUrl = null; }
    $("file-input").value = ""; $("dz-idle").classList.remove("hidden"); $("dz-busy").classList.add("hidden");
    $("ocr-error").classList.add("hidden"); $("ocr-progress").classList.remove("err"); $("ocr-progress").firstElementChild.style.width = "0";
  }
  function dzError(msg) { $("ocr-error").classList.remove("info"); $("ocr-error").classList.add("err"); $("ocr-error-msg").textContent = msg; $("ocr-error").classList.remove("hidden"); $("ocr-progress").classList.add("err"); $("ocr-progress").firstElementChild.style.width = "100%"; }
  const setProg = (p, status, sub) => { $("ocr-progress").firstElementChild.style.width = p + "%"; if (status) $("ocr-status").textContent = status; if (sub) $("ocr-sub").textContent = sub; };

  async function handleFile(file, extra = {}) { // extra: tela gravada enquanto rolava, em partes (js/capturar.js)
    if (!file) return;
    // Depois de cada espera: se a pessoa já mandou outra coisa (ou cancelou), esta leitura para aqui, sem tocar na tela
    const vez = state.vez, job = state.lendo || {}, passou = () => vez !== state.vez;
    const isEml = /\.(eml|txt|ics)$/i.test(file.name || "") || file.type === "text/calendar" || file.type === "message/rfc822" || file.type === "text/plain";
    if (isEml) {
      if (file.size > 40 * 1024 * 1024) { dzError("Arquivo grande demais (mais de 40 MB). Cole só o texto da mensagem."); return; }
      let text, parsed;
      busy(true);
      try {
        text = await file.text();
        if (passou()) return;
        parsed = /^\s*BEGIN:VCALENDAR/i.test(text) ? { sender: ((text.replace(/\r?\n[ \t]/g, "").match(/^ORGANIZER[^\n]*?mailto:([^\s;]+)/im) || [])[1] || ""), subject: "", body: P.lerConvite(text) || text } : P.ehArquivoDeEmail(file.name, file.type, text) || P.looksLikeRawEmail(text) ? P.parseRawEmail(text) : (P.parsePasted(text) || { sender: "", subject: "", body: text });
      } catch (err) {
        if (passou()) return;
        console.error(err);
        resetDrop(); // libera o campo para escolher o mesmo arquivo de novo
        dzError(text === undefined ? "Não consegui abrir este arquivo. Ele pode ter sido movido, apagado ou estar em uso. Escolha o arquivo de novo ou cole o texto da mensagem." : "Não consegui entender este arquivo: ele parece danificado. Baixe o e-mail de novo ou cole o texto da mensagem.");
        return;
      } finally { if (!passou()) busy(false); }
      resetInputExtras();
      state.source = "arquivo " + (file.name || ".eml"); state.ocrText = text.slice(0, 20000);
      $("sender").value = ""; $("subject").value = ""; $("headers").value = "";
      fillFields(parsed);
      if (run()) toast("Arquivo lido localmente" + (parsed.attachments && parsed.attachments.length ? ` · ${parsed.attachments.length} anexo(s) listado(s)` : ""));
      return;
    }
    if (!file.type.startsWith("image/")) { $("ocr-error-msg").textContent = "Use uma imagem (PNG, JPG, WebP) ou um arquivo .eml."; $("ocr-error").classList.remove("hidden"); return; }
    resetDrop();
    const grande = P.imagemGrande ? await P.imagemGrande(file).catch(() => "") : ""; // antes de abrir: imagem gigante derruba a aba
    if (passou()) return;
    if (grande) { dzError(grande); return; }
    state.thumbUrl = URL.createObjectURL(file);
    $("ocr-thumb").src = state.thumbUrl;
    $("dz-idle").classList.add("hidden"); $("dz-busy").classList.remove("hidden");
    busy(true);
    try {
    setProg(6, "Procurando QR Codes…", "Lendo aqui no seu aparelho. A imagem não é enviada.");
    const partes = extra.partes || [file], qr = [];
    qr.incompleto = (extra.incompleto || []).slice(); const porque = (extra.porque || []).slice(), diz = k => { if (!porque.includes(k)) porque.push(k); };
    for (const p of partes) {
      const um = await lerQr(p, job);
      if (passou()) return;
      if (um.aviso) { qr.aviso = um.aviso; break; }
      um.forEach(u => { if (!qr.includes(u)) qr.push(u); });
      (um.incompleto || []).forEach(x => { if (!qr.incompleto.includes(x)) qr.incompleto.push(x); diz("qr"); });
    }
    if (qr.aviso) { dzError(qr.aviso); return; }
    if (typeof Tesseract === "undefined") { dzError("O módulo de OCR não carregou. Preencha os campos manualmente."); return; }
    if (location.protocol === "file:") { dzError("Para ler prints, abra pelo “Abrir ISCA.bat”, pelo site ou pelo app instalado (o navegador bloqueia o OCR em arquivos abertos com duplo clique). Você ainda pode colar o texto."); return; }
    try {
      setProg(10, "Melhorando a imagem para leitura…");
      await respirar();
      if (passou()) return;
      let prep = null, raw = "", conf = 0, letras = 0, certo = "", confCerto = 0, parcial = false;
      for (let i = 0; i < partes.length; i++) {
        let lido = null;
        try { lido = await lerImagem(partes[i], job, passou, m => {
          if (passou()) return;
          if (m.status === "recognizing text") setProg(Math.max(20, Math.round((i + m.progress) / partes.length * 100)), "Lendo texto do print…"); // a barra mostra o avanço; o leitor de tela não fala cada número
        }, () => { if (!i) setProg(14, "Carregando modelo de leitura (OCR)…"); });
        } catch (err) { if (passou()) return; if (partes.length < 2 || err.message !== "tempo" || i === partes.length - 1 && !raw) throw err; parcial = true; diz("tempo"); continue; } // um pedaço travou: os outros ainda valem
        if (passou()) return;
        prep = lido.prep; parcial = parcial || lido.parcial; if (lido.falta >= 0) diz("borrado" + (1 + Math.min(2, Math.floor((i + lido.falta) / partes.length * 3)))); const t = lido.texto; if (!t) continue;
        raw += (raw ? "\n" : "") + t; conf += lido.conf * t.length; letras += t.length;
        certo += (certo ? "\n" : "") + lido.certo; confCerto += lido.confCerto * lido.certo.length;
      }
      state.ocrConfidence = letras ? Math.round(conf / letras) : null;
      if (!raw && !qr.length) { dzError("Não encontrei texto legível nesta imagem. Recorte de novo, mais de perto, só a mensagem. Ou copie o texto dela e cole aqui."); $("ocr-status").textContent = "Nenhum texto encontrado"; return; }
      // Só vira análise o que parece mensagem (e-mail, SMS, chat, ligação, anúncio). Uma imagem qualquer não ganha porcentagem.
      let pm = P.pareceMensagem(raw, state.ocrConfidence);
      // Um desenho no meio baixou a nota geral, mas uma parte foi bem lida: analisa essa parte e avisa que falta o resto
      if (!pm.ok && pm.motivo !== "isca" && certo) { const p2 = P.pareceMensagem(certo, Math.round(confCerto / certo.length)); if (p2.ok) { pm = p2; parcial = true; } }
      if (parcial && !qr.incompleto.includes("erro")) qr.incompleto.push("erro"); // a tela avisa: "Não consegui ler uma parte"
      // Foto de boleto também vale (não é "mensagem", mas o ISCA confere a linha digitável)
      if (!qr.length && !pm.ok && !(K.boleto && K.boleto.ler(raw))) { naoMensagem(raw, prep, pm.motivo); return; }
      state.porque = porque; aplicarOcr(raw, prep, qr);
    } catch (err) {
      if (passou()) return;
      console.error(err);
      dzError(err.message === "tempo" ? "A leitura demorou demais e parou. Tente um print menor, só da mensagem, ou cole o texto." : "Falha ao ler a imagem localmente. Tente outro print ou preencha os campos.");
      $("ocr-status").textContent = "Falha no OCR";
    }
    } finally { if (!passou()) busy(false); }
  }
  // Usados pela leitura da tela e pela câmera (js/capturar.js)
  // Porta única dos arquivos: some o resultado antigo e, se nada foi analisado, a tela avisa
  async function abrirArquivo(file, extra) {
    if (!file) return;
    // O texto da mensagem anterior sai já: se esta leitura falhar, "Escanear" não pode analisar a antiga. O que a pessoa escreveu e não analisou fica.
    const rascunho = temRascunho();
    esconderResultado(); largarAnterior(); resetInputExtras();
    if (!rascunho) limparCampos();
    const vez = state.vez, job = state.lendo = {};
    state.soltos = (extra && extra.anchors) || []; // links que a pessoa arrastou até a janelinha
    try { await handleFile(file, extra); }
    catch (err) { if (vez === state.vez) { console.error(err); dzError("Não consegui ler este arquivo. Tente outro print ou cole o texto da mensagem."); } }
    if (vez !== state.vez) return;
    if (state.lendo === job) state.lendo = null;
    busy(false);
    mostrarFalha($("ocr-error").classList.contains("hidden") ? "" : $("ocr-error-msg").textContent); // ninguém analisou nada desde então
  }
  K.analisarArquivo = (f, extra) => abrirArquivo(f, extra);
  K.tirarResultado = () => esconderResultado();
  // Da análise técnica (05 · Links) direto para o Detector de links
  $("links").addEventListener("click", e => { if (!e.target.closest("[data-ir-pega]")) return; passosDoLink(true); $("link-escondido").scrollIntoView({ block: "center", behavior: calmo() ? "auto" : "smooth" }); $("link-pega-url").focus({ preventScroll: true }); });
  $("links").addEventListener("click", e => { const b = e.target.closest("[data-ir-link]"); if (b && K.links && K.links.abrir) K.links.abrir(b.dataset.irLink); });
  K.toast = toast;
  $("btn-tela").addEventListener("click", () => K.capturar && K.capturar.tela());
  $("btn-camera").addEventListener("click", () => K.capturar && K.capturar.camera());
  if (!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia)) $("btn-tela").hidden = true; // celular não tem
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) $("btn-camera").hidden = true;
  K.analisarTexto = (texto, fonte) => {
    resetInputExtras(); $("sender").value = ""; $("subject").value = ""; $("headers").value = "";
    $("body").value = texto; state.source = fonte || "câmera"; updateCount(); if (run()) toast("Lido pela câmera e analisado");
  };
  function aplicarOcr(raw, prep, qr) {
    state.lendo = null; busy(false); // terminou de ler: daqui para a frente é a análise
    $("ocr-error").classList.add("hidden"); state.qrUrls = [...qr];
    state.ocrText = raw; state.source = "print (OCR)"; state.anchors = state.soltos.slice(); state.attachments = []; state.eml = null; // eram da mensagem anterior
    const parsed = P.parseVisibleEmail(raw); state.incompleto = (parsed.incompleto || []).concat(qr.incompleto || []);
    $("headers").value = "";
    $("sender").value = parsed.sender; $("subject").value = parsed.subject; const qrPix = state.qrUrls.filter(u => /^000201/.test(u)), qrLinks = state.qrUrls.filter(u => !/^000201/.test(u));
    $("body").value = parsed.body + (qrLinks.length ? "\n\n[QR Code na imagem aponta para: " + qrLinks.join(" , ") + "]" : "") + qrPix.map(x => "\n\n[QR Code de Pix na imagem]\n" + x).join("");
    updateCount();
    setProg(100, "Texto extraído e analisado ✓", state.qrUrls.length ? `${state.qrUrls.length} QR Code(s) decodificado(s) — confira os campos` : (state.ocrConfidence != null && state.ocrConfidence < 70 ? `Leitura com ${state.ocrConfidence}% de confiança — confira o remetente e os links` : "Confira se o remetente foi lido corretamente") + (prep && prep.note ? " · " + prep.note : ""));
    if (run()) toast("Print lido e analisado");
  }
  // A imagem não parece mensagem: avisa, não analisa, e deixa a pessoa forçar se for mesmo uma mensagem
  function naoMensagem(raw, prep, motivo) {
    // Imagem que não é mensagem não é aceita: erro, sem porcentagem. Quem tem uma mensagem de verdade pode colar o texto.
    setProg(100, "Imagem não aceita", "Nenhuma porcentagem foi dada");
    if (motivo === "isca") { state.lendo = null; busy(false); state.vez++; } // print do próprio ISCA: não há mensagem para tratar como suspeita
    $("ocr-error-msg").textContent = motivo === "isca"
      ? "Imagem não aceita: é um print do próprio ISCA, não de uma mensagem. Envie o print do e-mail, SMS ou conversa que você quer conferir."
      : "Não achei uma mensagem nesta imagem. Abra o e-mail, SMS ou conversa e recorte de perto, só a mensagem. Ou copie o texto dela e cole aqui.";
    $("ocr-error").classList.remove("hidden", "info"); $("ocr-error").classList.add("err"); $("ocr-progress").classList.add("err");
  }
  // Estado "carregando" do botão de escanear enquanto o print é lido
  function busy(on) {
    const b = document.querySelector("button.scan");
    if (!b) return;
    b.classList.toggle("is-loading", on); b.disabled = on;
    if (on) b.setAttribute("aria-busy", "true"); else b.removeAttribute("aria-busy");
    $("btn-cancelar-leitura").classList.toggle("hidden", !on); $("btn-remove-print").classList.toggle("hidden", on);
  }
  $("btn-cancelar-leitura").addEventListener("click", e => { e.stopPropagation(); esconderResultado(); toast("Leitura cancelada"); $("dropzone").focus(); });

  /* ---------- OCR: worker reaproveitado + pré-processamento da imagem ---------- */
  let ocrWorkerP = null, ocrProgress = null;
  function getOcrWorker() {
    if (!ocrWorkerP) {
      const base = new URL("vendor/tesseract/", location.href).href;
      ocrWorkerP = Tesseract.createWorker(["por", "eng"], 1 /* só LSTM: o modelo mais preciso */, {
        workerPath: base + "worker.min.js",
        corePath: base + "core/",
        langPath: base + "lang",
        gzip: true,
        cacheMethod: "none", // não grava nada no navegador; o service worker já guarda o modelo
        logger: m => { if (ocrProgress) ocrProgress(m); else if (/load|initializ/.test(m.status || "")) setProg(16, "Preparando OCR local…"); }
      }).then(async w => { await w.setParameters({ preserve_interword_spaces: "1", user_defined_dpi: "300" }); return w; })
        .catch(err => { ocrWorkerP = null; throw err; });
    }
    return ocrWorkerP;
  }

  // Uma leitura de cada vez, com limite de tempo e que dá para cancelar. Parar encerra o leitor; o próximo print abre outro.
  const OCR_LIMITE = 30000, OCR_CARREGAR = 60000, QR_LIMITE = 8000; // ms (carregar o modelo na primeira vez pode depender da internet)
  const respirar = () => new Promise(r => setTimeout(r, 0)); // deixa a tela atender um clique entre duas contas pesadas
  let filaOcr = Promise.resolve();
  function lerOcr(canvas, job, progresso, modo) {
    const minha = filaOcr.then(() => umOcr(canvas, job, progresso, modo));
    filaOcr = minha.catch(() => {});
    return minha;
  }
  function umOcr(canvas, job, progresso, modo) { // modo: jeito de procurar o texto na página (3 é o comum)
    return new Promise((certo, erro) => {
      if (job.cancelado) { erro(new Error("cancelado")); return; }
      let acabou = false, relogio;
      const fim = (f, v) => { if (acabou) return; acabou = true; clearTimeout(relogio); job.parar = null; ocrProgress = null; f(v); };
      const encerrar = motivo => { const w = ocrWorkerP; ocrWorkerP = null; if (w) w.then(x => x.terminate()).catch(() => {}); fim(erro, new Error(motivo)); };
      job.parar = () => encerrar("cancelado");
      relogio = setTimeout(() => encerrar("tempo"), OCR_CARREGAR);
      getOcrWorker().then(async w => {
        if (acabou) return null;
        clearTimeout(relogio); relogio = setTimeout(() => encerrar("tempo"), OCR_LIMITE);
        ocrProgress = progresso;
        if (!modo) return w.recognize(canvas);
        await w.setParameters({ tessedit_pageseg_mode: modo });
        try { return await w.recognize(canvas); } finally { await w.setParameters({ tessedit_pageseg_mode: "3" }); }
      }).then(r => fim(certo, r), e => fim(erro, e));
    });
  }

  /* QR Code fora da linha da tela: numa imagem cheia de ruído, o jsQR leva segundos e congelaria a página.
     Se o navegador não deixar abrir o ajudante, cai na leitura comum de parsers.js. */
  async function lerQr(file, job) {
    if (typeof Worker !== "function" || location.protocol === "file:") return P.decodeQrFromFile(file);
    let bmp, w, endereco;
    try {
      bmp = await createImageBitmap(file);
      if (bmp.width * bmp.height > P.TETO.pixels) return Object.assign([], { aviso: "Imagem com pontos demais para ler aqui. Tire um print só da mensagem." });
      const maior = Math.max(bmp.width, bmp.height), lados = [Math.min(maior, P.TETO.ladoQr)].concat(maior > 700 ? [600] : []);
      const codigo = `importScripts(${JSON.stringify(new URL("vendor/jsQR.min.js", location.href).href)});onmessage=e=>{const m=e.data,r=jsQR(new Uint8ClampedArray(m.d),m.w,m.h,{inversionAttempts:"attemptBoth"});postMessage(r&&r.data?r.data:"")}`;
      endereco = URL.createObjectURL(new Blob([codigo], { type: "text/javascript" })); w = new Worker(endereco);
      let achado = "", demorou = false;
      const prazo = Date.now() + QR_LIMITE;
      for (const lado of lados) {
        if (job.cancelado || achado || demorou) break;
        const k = lado / maior, c = document.createElement("canvas"); c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
        const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(bmp, 0, 0, c.width, c.height);
        const d = x.getImageData(0, 0, c.width, c.height).data.buffer;
        achado = await new Promise((certo, erro) => {
          const t = setTimeout(() => { demorou = true; certo(""); }, Math.max(0, prazo - Date.now()));
          job.parar = () => { clearTimeout(t); certo(""); };
          w.onmessage = e => { clearTimeout(t); certo(String(e.data || "").trim()); };
          w.onerror = () => { clearTimeout(t); erro(new Error("ajudante do QR não abriu")); };
          w.postMessage({ d, w: c.width, h: c.height }, [d]);
        });
      }
      const bom = /^000201/.test(achado) || /^(https?:\/\/|www\.)/i.test(achado) || /\.[a-z]{2,}\//i.test(achado); // Pix ou endereço, como em parsers.js
      return Object.assign(bom ? [achado] : [], demorou ? { incompleto: ["erro"] } : {});
    } catch (err) {
      if (job.cancelado) return [];
      return P.decodeQrFromFile(file);
    } finally { job.parar = null; if (w) w.terminate(); if (endereco) URL.revokeObjectURL(endereco); if (bmp && bmp.close) bmp.close(); }
  }

  /* Lê uma imagem. Se a primeira passada sai ruim (pouco texto seguro), tenta a imagem preparada de outro jeito e fica com a melhor.
     Quando a primeira já demorou, não repete: a pessoa não espera o dobro de uma leitura longa. */
  const OCR_REPETE = 5000;
  async function lerImagem(file, job, passou, progresso, antes) {
    let prep = await preprocessImage(file);
    if (passou()) return null;
    if (antes) antes();
    const inicio = Date.now(), ler = async (c, modo) => { const x = await lerOcr(c, job, progresso, modo); return P.textoDoOcr(x && x.data); };
    // Sobrou linha escrita sem ler? Com o fundo separado, procura na própria imagem: rabisco de foto não conta como texto perdido
    const conferir = b => { b.falta = -1; b.pulou = []; if (!prep.plano || !b.texto) return b; b.pulou = K.rolagem.faixasPuladas(prep.plano, prep.canvas.width, prep.canvas.height, b.caixas); return avaliar(b); };
    const avaliar = b => { const f = b.pulou.filter(x => !x.curta); b.parcial = b.duvida || f.length > 0; b.falta = f.length ? f[0].y0 / prep.canvas.height : -1; return b; };
    // Linha nítida que o leitor pulou (acontece com texto de botão perto de foto): recorta só ela e tenta de novo
    const relerPuladas = async b => {
      const novas = [];
      for (const f of b.pulou.slice(0, 8)) {
        const c = document.createElement("canvas"), m = 14; c.width = f.x1 - f.x0 + m * 2; c.height = f.y1 - f.y0 + m * 2;
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(prep.canvas, f.x0 - 6, f.y0 - 6, f.x1 - f.x0 + 12, f.y1 - f.y0 + 12, m - 6, m - 6, f.x1 - f.x0 + 12, f.y1 - f.y0 + 12);
        const x = await lerOcr(c, job, null, "7"); if (passou()) return;
        const l = P.textoDoOcr(x && x.data).linhas.filter(k => k.c >= 70 && k.lida); if (!l.length) continue;
        l.forEach(k => novas.push({ t: k.t, c: k.c, b: f })); b.pulou = b.pulou.filter(k => k !== f);
      }
      for (const n of novas) { const i = b.linhas.findIndex(k => k.b && k.b.y0 > n.b.y0); b.linhas.splice(i < 0 ? b.linhas.length : i, 0, n); b.certo += (b.certo ? "\n" : "") + n.t; }
      if (novas.length) b.texto = b.linhas.map(k => k.t).join("\n");
      avaliar(b);
    };
    let bom = await ler(prep.canvas);
    if (passou()) return null;
    const reler = async b => { if (!b.pulou.length) return; try { await relerPuladas(b); } catch (err) { if (passou() || !b.texto) throw err; } };
    await reler(conferir(bom)); if (passou()) return null; // tem linha escrita que não foi lida: a tela avisa, em vez de dizer que está tudo certo
    if ((bom.parcial || bom.conf < 60 || bom.nota < 20) && Date.now() - inicio < OCR_REPETE) {
      try {
        const outro = prep.plano ? await preprocessImage(file, true) : prep;
        if (passou()) return null;
        const b2 = await ler(outro.canvas, prep.plano ? null : "11"); // 11: textos espalhados, sem procurar colunas
        if (b2.nota > bom.nota * 1.1) { prep = outro; bom = conferir(b2); await reler(bom); if (passou()) return null; }
      } catch (err) { if (passou() || !bom.texto) throw err; } // a segunda falhou: vale a primeira
    }
    return Object.assign(bom, { prep });
  }

  // Amplia prints pequenos, converte para tons de cinza, inverte tema escuro e aumenta o contraste
  async function preprocessImage(file, comum) { // comum: só o jeito antigo, da imagem inteira
    const bmp = await createImageBitmap(file);
    const longSide = Math.max(bmp.width, bmp.height);
    let scale = 1;
    if (bmp.width < 1600) scale = Math.min(3, 1600 / bmp.width);
    if (longSide * scale > 5000) scale = 5000 / longSide;
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bmp, 0, 0, w, h);
    if (bmp.close) bmp.close();
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    const ampliada = scale > 1.05 ? `imagem ampliada ${scale.toFixed(1)}×` : "";
    // Print de tela: cada fundo liso vira branco (js/rolagem.js). Imagem enorme pula, para não pesar na memória
    const plano = !comum && w * h <= 8e6 && K.rolagem && K.rolagem.fundoBranco ? await K.rolagem.fundoBranco(d, w, h, respirar) : null;
    if (plano) {
      for (let i = 0, j = 0; j < d.length; i++, j += 4) { d[j] = d[j + 1] = d[j + 2] = plano.cinza[i]; d[j + 3] = 255; }
      ctx.putImageData(img, 0, 0); return { canvas: c, note: ampliada, plano: plano.cinza };
    }
    const hist = new Uint32Array(256); let sum = 0;
    const FATIA = 4e6; // 1 milhão de pontos por vez: imagem grande não prende a tela
    for (let i = 0; i < d.length; i += 4) { if (i && i % FATIA === 0) await respirar(); const y = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000 | 0; d[i] = y; hist[y]++; sum += y; }
    const n = d.length / 4, mean = sum / n, dark = mean < 110;
    // limites para esticar o contraste (ignora 1% mais claro e mais escuro)
    let lo = 0, hi = 255, acc = 0;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc > n * 0.01) { lo = v; break; } }
    acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc > n * 0.01) { hi = v; break; } }
    const range = Math.max(30, hi - lo);
    for (let i = 0; i < d.length; i += 4) {
      if (i && i % FATIA === 0) await respirar();
      let y = (d[i] - lo) * 255 / range; y = y < 0 ? 0 : y > 255 ? 255 : y;
      if (dark) y = 255 - y;
      d[i] = d[i + 1] = d[i + 2] = y; d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    const notes = [];
    if (ampliada) notes.push(ampliada);
    if (dark) notes.push("tema escuro invertido");
    return { canvas: c, note: notes.join(", ") };
  }

  dz.addEventListener("click", e => { if (e.target.closest("#btn-remove-print")) return; $("file-input").click(); });
  dz.addEventListener("keydown", e => { if (e.target !== dz) return; if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("file-input").click(); } });
  $("btn-remove-print").addEventListener("click", e => { e.stopPropagation(); esconderResultado(); resetDrop(); state.qrUrls = []; });
  $("file-input").addEventListener("change", () => abrirArquivo($("file-input").files[0]));
  ["dragenter", "dragover"].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add("drag"); }));
  ["dragleave", "drop"].forEach(ev => dz.addEventListener(ev, () => dz.classList.remove("drag")));
  dz.addEventListener("drop", e => { e.preventDefault(); abrirArquivo(e.dataTransfer.files[0]); });
  // Soltou fora do quadro: analisa do mesmo jeito (sem isto, o navegador sairia do ISCA e abriria o arquivo).
  // Texto arrastado para dentro de um campo continua normal.
  const soltarFora = e => {
    if (e.defaultPrevented) return false; // o quadro ou a Lumi já cuidaram
    const arquivo = [...((e.dataTransfer && e.dataTransfer.types) || [])].includes("Files");
    if (!arquivo && e.target && e.target.closest && e.target.closest("input, textarea")) return false;
    e.preventDefault(); return arquivo;
  };
  document.addEventListener("dragover", soltarFora);
  document.addEventListener("drop", e => { if (!soltarFora(e)) return; const f = e.dataTransfer.files[0]; if (!f) return; document.querySelector('[data-view="analyze"]').click(); abrirArquivo(f); });

  // Ctrl+V em qualquer lugar: imagem → OCR; texto fora dos campos → corpo
  document.addEventListener("paste", e => {
    const cd = e.clipboardData; if (!cd) return;
    const img = [...cd.items].find(i => i.type.startsWith("image/"));
    // Colado dentro do chat: a Lumi lê a imagem ali mesmo
    if (img && e.target && e.target.closest && e.target.closest("#chat-panel")) { e.preventDefault(); lerImagemChat(img.getAsFile()); return; }
    if (img) { e.preventDefault(); document.querySelector('[data-view="analyze"]').click(); abrirArquivo(img.getAsFile()); return; }
    const tgt = e.target;
    if (tgt && (tgt.tagName === "INPUT" || tgt.tagName === "TEXTAREA")) return;
    const t = cd.getData("text/plain");
    if (t && t.trim()) {
      e.preventDefault();
      document.querySelector('[data-view="analyze"]').click();
      // Remetente e cabeçalho da mensagem já analisada não valem para a nova
      if (!temRascunho()) limparCampos();
      esconderResultado(); largarAnterior(); resetInputExtras();
      let parsed;
      try { parsed = P.parsePasted(t); } catch (err) { console.error(err); $("body").value = t; updateCount(); mostrarFalha(); return; }
      if (parsed) { state.source = "e-mail colado"; state.ocrText = t; $("sender").value = ""; $("subject").value = ""; $("headers").value = ""; fillFields(parsed); }
      else { $("body").value = t; updateCount(); }
      const n = pegarLinks(cd, true);
      if (run()) toast(n ? falaLinks(n) : "Texto colado e analisado");
    }
  });

  /* ------------------------------ Biblioteca / proteção ------------------------------ */
  // Filtros por canal (um golpe pode estar em mais de um: "E-mail / Web" aparece em E-mail e em Sites)
  const CANAIS = [
    { id: "todos", nome: "Todos", ok: () => true },
    { id: "email", nome: "E-mail", ok: c => /e-mail/.test(c) },
    { id: "web", nome: "Sites e links", ok: c => /web|dns/.test(c) },
    { id: "celular", nome: "WhatsApp, SMS e ligação", ok: c => /sms|telefone|whatsapp|ligacao|mensage|voz|video|presencial/.test(c) },
    { id: "redes", nome: "Redes, apps e Wi-Fi", ok: c => /rede|teams|slack|chat|wi-?fi|app/.test(c.replace(/whatsapp/g, "")) },
    { id: "geral", nome: "Qualquer canal", ok: c => /^todos$/.test(c) }
  ];
  let canal = "todos";
  // "Simulação" é treino de empresa, não golpe: só aparece se a pessoa procurar por ela
  const NA_GRADE = K.ATTACK_TYPES.filter(t => !t.oculto);
  const porCanal = id => NA_GRADE.filter(t => CANAIS.find(x => x.id === id).ok(E.fold(t.channel)));
  $("lib-filtros").innerHTML = CANAIS.map(c => `<button type="button" class="chip lib-filtro" data-canal="${c.id}" aria-pressed="${c.id === canal}">${esc(c.nome)} <span class="n">${porCanal(c.id).length}</span></button>`).join("");
  // Busca como a pessoa fala: palavras em qualquer ordem, sem "golpe do/da", "falso" acha "falsa", e nomes que a ficha escreve de outro jeito
  const LIB_VAZIAS = new Set("golpe golpes de do da dos das no na nos nas em o a os as um uma e ou por pelo pela com para que meu minha".split(" "));
  const LIB_IGUAL = { correio: ["entrega"], correios: ["entrega"], encomenda: ["entrega"], pacote: ["entrega"], emprego: ["vaga", "tarefa"], clonado: ["clonad", "sequestr", "rouba"], clonaram: ["sequestr", "rouba"], mae: ["parente"], pai: ["parente"], filha: ["parente"], neto: ["parente"], troquei: ["numero novo"], namoro: ["romance"], namorado: ["romance"], leilao: ["lojas falsas"], chip: ["codigo"], pedagio: ["pedagio"], presidente: ["famoso"] };
  function buscarGolpes(lista, texto) {
    const f = E.fold(texto).trim(); if (!f) return { list: lista, perto: false };
    const fichas = lista.map(t => [t, E.fold([t.name, t.desc, t.channel, ...t.indicators].join(" "))]);
    const inteira = fichas.filter(x => x[1].includes(f)); if (inteira.length) return { list: inteira.map(x => x[0]), perto: false };
    const ps = f.split(/[^a-z0-9]+/).filter(p => p && !LIB_VAZIAS.has(p)).map(p => [p.length > 4 ? p.replace(/(?:os|as|o|a)$/, "") : p, ...(LIB_IGUAL[p] || [])]);
    const tem = (x, p) => p.some(q => x[1].includes(q)), todas = ps.length ? fichas.filter(x => ps.every(p => tem(x, p))) : [];
    if (todas.length) return { list: todas.map(x => x[0]), perto: false };
    const fortes = ps.filter(p => !/^fals$/.test(p[0])), algumas = fichas.filter(x => fortes.some(p => tem(x, p)));
    return { list: algumas.map(x => x[0]), perto: algumas.length > 0 };
  }
  function renderLibrary() {
    const f = E.fold($("lib-search").value.trim());
    const { list, perto } = buscarGolpes(f && canal === "todos" ? K.ATTACK_TYPES : porCanal(canal), $("lib-search").value);
    const nomeCanal = CANAIS.find(x => x.id === canal).nome;
    $("lib-count").textContent = list.length === NA_GRADE.length ? `${list.length} golpes` : `${list.length} de ${NA_GRADE.length} golpes` + (canal !== "todos" ? ` · ${nomeCanal}` : "") + (f ? ` · busca “${$("lib-search").value.trim()}”` : "");
    $("lib-grid").innerHTML = (perto ? `<p class="lib-perto">Não achei com todas as palavras. Estes são os mais próximos:</p>` : "") + (list.map(t => `
      <article class="panel lib-card" data-id="${esc(t.id)}" tabindex="0" role="button" aria-label="${esc(t.name)}: ver exemplo explicado">
        <div class="ch">${esc(t.channel)}</div><h3>${esc(t.name)}</h3><p>${esc(t.desc)}</p>
        <div class="sub-h" style="margin-top:6px">Sinais</div><ul>${t.indicators.map(i => `<li>${esc(i)}</li>`).join("")}</ul>
        <div class="sub-h">Proteção</div><ul>${t.prevention.map(i => `<li>${esc(i)}</li>`).join("")}</ul>
        <div class="src">${t.sources.map(s => `<span class="src-tag">${esc(K.SOURCES[s].name.split(" —")[0])}</span>`).join("")}</div>
      </article>`).join("") || `<div class="lib-vazio"><p>Não achei com essas palavras. Tente uma só, como Pix, banco ou WhatsApp, ou pergunte à Lumi.</p><button type="button" class="chip" id="lib-limpar">Limpar busca e filtro</button></div>`);
  }
  $("lib-search").addEventListener("input", renderLibrary);
  $("lib-filtros").addEventListener("click", e => {
    const b = e.target.closest(".lib-filtro"); if (!b) return;
    canal = b.dataset.canal;
    $("lib-filtros").querySelectorAll(".lib-filtro").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
    renderLibrary();
  });
  $("lib-grid").addEventListener("click", e => {
    if (!e.target.closest("#lib-limpar")) return;
    $("lib-search").value = ""; canal = "todos";
    $("lib-filtros").querySelectorAll(".lib-filtro").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.canal === "todos")));
    renderLibrary(); $("lib-search").focus();
  });
  renderLibrary();

  // Três cartões de leitura rápida, abaixo dos golpes
  $("lib-dicas").innerHTML = `
    <div class="panel"><div class="panel-head"><h3 class="panel-title"><span class="idx">1</span> O que SPF, DKIM e DMARC provam</h3></div><ol class="steps">
      <li><b>Provam</b> que o e-mail saiu de servidores autorizados pelo domínio que aparece no remetente.</li>
      <li><b>Não provam</b> que o domínio é confiável: um golpista pode registrar <code>banco-aurora-clientes.example</code> e configurar tudo certinho. Esse e-mail passa.</li>
      <li>Falhou? É um sinal de alerta forte, mas lista de discussão e encaminhamento automático também podem fazer o DMARC falhar. Passou? Só quer dizer que o endereço não foi forjado, e o resto da análise continua valendo.</li>
      <li><b>Alinhamento</b>: o domínio conferido pelo SPF ou pelo DKIM precisa ser o mesmo do remetente. Se for outro, o aviso de “passou” não ajuda.</li></ol></div>
    <div class="panel"><div class="panel-head"><h3 class="panel-title"><span class="idx">2</span> Leia o link da direita para a esquerda</h3></div><ol class="steps">
      <li>Pare na primeira barra depois do <code>https://</code>: o que vem antes dela é o endereço do site.</li>
      <li>Nesse trecho, leia de trás para frente. O dono é o nome que vem logo antes da terminação. Terminações como <code>.com</code>, <code>.example</code> e também <code>.com.br</code> contam como uma só. Exemplo: em <code>banco-aurora.entrar.contas-seguras.example</code>, o dono é <b>contas-seguras.example</b>, e não o banco. Em <code>aurora.pagamentos-rapidos.com.br</code>, a terminação é <code>.com.br</code> e o dono é <b>pagamentos-rapidos.com.br</b>.</li>
      <li>Nomes bonitos antes (<code>banco-aurora.</code>) são só enfeite que o golpista escolhe.</li>
      <li>O que vem depois da barra (<code>/aurora/login</code>) não muda o dono do site.</li></ol></div>
    <div class="panel"><div class="panel-head"><h3 class="panel-title"><span class="idx">3</span> Falsos positivos comuns</h3></div><ol class="steps">
      <li>E-mail verdadeiro de empresa grande com envio em massa: o remetente técnico é de outra empresa, e está certo.</li>
      <li>Aviso de segurança real do seu banco, que também fala em “não clique em links” e “nunca pedimos sua senha”.</li>
      <li>Teste de conscientização da sua empresa: parece golpe de propósito. Mesmo com a marca de teste no cabeçalho, trate como golpe e denuncie pelo botão de phishing.</li>
      <li>Newsletter com link de descadastro e muito texto de venda. Se você assinou, é só propaganda.</li>
      <li>Na dúvida, use <b>Era legítimo</b> para ensinar o ISCA e confira pelo app ou site oficial.</li></ol></div>`;

  const steps = arr => `<ol class="steps">${arr.map(s => `<li>${s}</li>`).join("")}</ol>`;
  $("protect-grid").innerHTML = `
    <div class="panel"><div class="panel-head"><h3 class="panel-title"><span class="idx">A</span> Os 10 sinais (Microsoft)</h3></div>${steps(K.MS_SIGNS.map(s => esc(s.text)))}</div>
    <div class="panel"><div class="panel-head"><h3 class="panel-title"><span class="idx">B</span> Hábitos que protegem</h3></div>${steps([
      "Não abra anexos nem links de e-mails não solicitados — mesmo de remetentes conhecidos.",
      "Nunca forneça dados pessoais ou financeiros por e-mail, site desconhecido ou telefone.",
      "Na dúvida, contate a empresa por um canal que você já conhece.",
      "Confirme por um <b>segundo canal</b> qualquer pedido de transferência, troca de dados bancários ou envio de informação confidencial.",
      "Use MFA resistente a phishing (passkeys / FIDO2) — códigos por SMS podem ser interceptados.",
      "Lembre dos 4 gatilhos: <b>urgência, autoridade forjada, quebra de processo, recompensa/ameaça</b>.",
      "Texto sem erros não é garantia: golpes gerados por IA são impecáveis."])}</div>
    <div class="panel"><div class="panel-head"><h3 class="panel-title"><span class="idx">C</span> Se você caiu</h3></div>${steps([
      "Computador do trabalho? Avise a TI imediatamente.",
      "Troque na hora as senhas das contas afetadas.",
      "Comunique o banco e a operadora do cartão sobre a atividade fraudulenta.",
      "PIX enviado a golpista: peça ao banco o MED (Mecanismo Especial de Devolução).",
      "Registre boletim de ocorrência e guarde as provas."])}</div>
    <div class="panel"><div class="panel-head"><h3 class="panel-title"><span class="idx">D</span> Para empresas</h3></div>${steps([
      "Treine e simule phishing com a equipe; incentive relatar na hora.",
      "Dupla aprovação para pagamentos e mudanças de dados de fornecedores.",
      "Filtros de e-mail, sandbox de anexos e macros bloqueadas por padrão.",
      "Publique SPF, DKIM e DMARC com política restritiva.",
      "Restrinja convidados externos no Teams/Slack e use navegação isolada para sites não confiáveis."])}</div>
    <details class="panel fontes-sanfona" style="grid-column:1/-1"><summary class="panel-head"><h3 class="panel-title"><span class="idx">E</span> Fontes estudadas <span class="fontes-n">${Object.keys(K.SOURCES).length} fontes</span></h3><span class="fontes-seta" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span></summary>
      <p class="fontes-credito">Ideia inicial do Detector de links: <a href="https://github.com/malalassia4-hash/phishing-link-detector-1" target="_blank" rel="noopener noreferrer">Phishing Link Detector, de Assia Malal</a>. O código do ISCA foi escrito do zero.</p>
      <div class="fontes-lista">${Object.values(K.SOURCES).map(s => `<div class="channel"><i data-lucide="book-open" class="i" style="color:var(--accent);margin-top:2px"></i><div><b>${esc(s.name)}</b><a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.url)}</a></div></div>`).join("")}</div>
    </details>`;

  /* ------------------------------ Chat ------------------------------ */
  const SUGS = ["Já cliquei, e agora?", "Caí num golpe do Pix", "Por que deu esse resultado?", "Posso clicar no link?", "Clonaram meu WhatsApp", "Como sei se um e-mail é golpe?", "Faça uma imagem sobre phishing", "O que é passkey?", "Como denuncio?"];
  $("chat-sugs").innerHTML = SUGS.map(s => `<button class="chip" type="button" data-q="${esc(s)}">${esc(s)}</button>`).join("");
  $("chat-sugs").addEventListener("click", e => { const b = e.target.closest(".chip"); if (b) ask(b.dataset.q, true); });
  $("chat-body").addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (b) ask(b.dataset.q, true); });
  // Telinhas da Lumi: um passo por vez, com Voltar e Avançar (o recado final aparece no último passo)
  $("chat-body").addEventListener("click", e => {
    const b = e.target.closest("[data-lp]"); if (!b) return;
    const g = b.closest(".lp-guia"), ls = [...g.querySelectorAll(".lp")], n = Math.max(0, Math.min(ls.length - 1, ls.findIndex(l => l.classList.contains("ativo")) + Number(b.dataset.lp)));
    ls.forEach((l, i) => l.classList.toggle("ativo", i === n));
    const [volta, avanca] = g.querySelectorAll("[data-lp]"), fim = n === ls.length - 1;
    volta.disabled = n === 0; avanca.disabled = fim; g.querySelector(".lp-n").textContent = `${n + 1} de ${ls.length}`;
    g.querySelector(".lp-fim").classList.toggle("hidden", !fim);
    if (b.disabled) (fim ? volta : avanca).focus({ preventScroll: true });
    g.scrollIntoView({ block: "nearest" });
  });
  // "Conferir um certificado" fica na entrada da Academia; no meio de uma tentativa ele não aparece, e aí a Academia só abre onde estava
  function abrirConferir() {
    K.abrirAcademia(); const d = $("ac-conferir-box"); if (!d) { toast("Termine a tentativa para abrir “Conferir um certificado”."); return; }
    d.open = true; d.scrollIntoView({ block: "start" }); const c = d.querySelector("input"); if (c) c.focus({ preventScroll: true });
  }
  // Botão dentro da resposta da Lumi que leva a outra parte do site (ex.: a Academia)
  $("chat-body").addEventListener("click", e => { const g = e.target.closest("[data-go]"); if (!g) return; const abrir = g.dataset.go === "academia" ? K.abrirAcademia : g.dataset.go === "conferir" ? abrirConferir : null; if (abrir) { abrir(); $("chat-panel").classList.add("hidden"); $("chat-fab").classList.remove("hidden"); } });
  let chatOpened = false;
  function openChat() {
    $("chat-panel").classList.remove("hidden"); $("chat-fab").classList.add("hidden");
    if (!chatOpened) {
      chatOpened = true;
      botMsg(K.chat.localAnswer("oi", state.last));
      K.chat.probeOllama().then(models => {
        if (!models.length) return;
        $("ollama-wrap").classList.remove("hidden");
        $("ollama-model").innerHTML = `<option value="">Motor local (offline)</option>` + models.map(m => `<option>${esc(m)}</option>`).join("");
      }).catch(() => { /* sem Ollama: a Lumi responde sozinha */ });
    }
    setTimeout(() => $("chat-input").focus(), 50);
  }
  $("chat-fab").addEventListener("click", openChat);
  // "Já paguei ou cliquei", na entrada: os mesmos passos do resultado, sem precisar analisar nada antes
  const ajudaCaiu = escolha => `<p>Calma, vamos por partes.</p>` + E.interacaoHtml(E.analyze({ body: "ajuda" }).recommendations, escolha, esc);
  $("btn-ja-cai").addEventListener("click", () => {
    openChat();
    try { botMsg(ajudaCaiu(null)).classList.add("ajuda-caiu"); icons(); } catch (err) { console.error(err); ask("Caí num golpe do Pix", true); }
  });
  $("chat-body").addEventListener("click", e => {
    const b = e.target.closest("[data-interacao]"), m = b && b.closest(".ajuda-caiu"); if (!m) return;
    m.innerHTML = ajudaCaiu(b.dataset.interacao);
    const nb = m.querySelector(`[data-interacao="${b.dataset.interacao}"]`); if (nb) nb.focus({ preventScroll: true });
    const passos = m.querySelector(".steps"), alvo = passos && passos.previousElementSibling, cb = $("chat-body");
    if (alvo) cb.scrollTop += alvo.getBoundingClientRect().top - cb.getBoundingClientRect().top - 10; else m.scrollIntoView({ block: "nearest" }); // celular: os passos aparecem na hora
  });
  const fecharChat = () => { $("chat-panel").classList.add("hidden"); $("chat-fab").classList.remove("hidden"); $("chat-fab").focus(); };
  $("chat-close").addEventListener("click", fecharChat);
  $("chat-panel").addEventListener("keydown", e => { if (e.key === "Escape") fecharChat(); });
  $("chat-clear").addEventListener("click", () => { pararImagemChat(); $("chat-body").innerHTML = ""; state.chat = []; botMsg(K.chat.localAnswer("oi", state.last)); });
  $("ollama-model").addEventListener("change", e => {
    state.ollamaModel = e.target.value;
    $("chat-engine").textContent = state.ollamaModel ? "Ollama neste computador · " + state.ollamaModel : "Motor local (offline)";
    if (state.ollamaModel && K.chat.avisoOllama) botMsg(K.chat.avisoOllama()); // o que vai para o modelo, antes de mandar
  });
  $("chat-form").addEventListener("submit", e => { e.preventDefault(); const q = $("chat-input").value.trim(); if (q) { $("chat-input").value = ""; ask(q); } });

  function addMsg(cls, html) {
    const d = document.createElement("div"); d.className = "msg " + cls; d.innerHTML = html;
    let node = d;
    if (/(^| )bot( |$)/.test(cls)) { node = document.createElement("div"); node.className = "msg-row"; const av = document.createElement("span"); av.className = "msg-av"; av.setAttribute("aria-hidden", "true"); const li = document.createElement("img"); li.className = "lumi-img"; li.alt = ""; li.src = PERS(mood(state.last) === "ok" ? "lumi-feliz" : "lumi-alerta"); av.appendChild(li); node.append(av, d); }
    $("chat-body").appendChild(node); $("chat-body").scrollTop = 1e9; return d;
  }
  function botMsg(html) { return addMsg("bot", html); }

  // Imagem mandada para a Lumi (clipe, Ctrl+V ou arrastar): QR Code + OCR aqui no computador; nada sai daqui
  let jobChat = null;
  // Outra imagem, "Limpar conversa" ou o botão Cancelar param a leitura anterior
  function pararImagemChat(texto) { const j = jobChat; jobChat = null; if (!j) return; pararJob(j); if (j.balao && texto) j.balao.innerHTML = `<p>${texto}</p>`; }
  $("chat-body").addEventListener("click", e => { if (e.target.closest("[data-parar-img]")) pararImagemChat("Leitura cancelada."); });
  /* Certificado do ISCA com a nota ilegível (letra branca no selo azul): amplia só a nota e lê de novo. Vale para a imagem inteira, 4 por 3. */
  async function notaDoSelo(file, job) {
    const bmp = await createImageBitmap(file);
    try {
      if (Math.abs(bmp.width / bmp.height - 4 / 3) > 0.02 || bmp.width < 500) return "";
      const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = 600; c.height = 200;
      g.imageSmoothingQuality = "high"; g.drawImage(bmp, bmp.width * 0.762, bmp.height * 0.146, bmp.width * 0.153, bmp.height * 0.068, 30, 30, 540, 140);
      const im = g.getImageData(0, 0, 600, 200), d = im.data;
      for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = d[i + 3] && Math.min(d[i], d[i + 1], d[i + 2]) > 170 ? 0 : 255;
      for (let i = 3; i < d.length; i += 4) d[i] = 255;
      g.putImageData(im, 0, 0);
      const x = await lerOcr(c, job, null, "7"), m = /(?:^|\s)(\d{2,3}(?:[.,]\d)?) ?%/.exec(String(x && x.data && x.data.text || ""));
      return m && x.data.confidence >= 40 ? "Nota final " + m[1] + "%" : "";
    } finally { if (bmp.close) bmp.close(); }
  }
  async function lerImagemChat(file) {
    if (!file) return;
    pararImagemChat("Parei de ler esta imagem: você mandou outra.");
    if (!/^image\//.test(file.type || "")) { botMsg("<p>Só consigo ler imagens (PNG, JPG ou WebP). Para e-mail em arquivo .eml, use a tela <b>Análise</b>.</p>"); return; }
    const job = jobChat = {}, passou = () => jobChat !== job;
    const grande = P.imagemGrande ? await P.imagemGrande(file).catch(() => "") : "";
    if (passou()) return;
    if (grande) { jobChat = null; botMsg(`<p>${esc(grande)}</p>`); return; }
    const url = URL.createObjectURL(file);
    addMsg("user", `<img class="msg-img" src="${url}" alt="Imagem enviada para a Lumi" />`);
    const typing = botMsg(`<p class="faint"><span class="typing"><span></span><span></span><span></span></span> Lendo a imagem aqui no seu computador…</p><button type="button" class="btn ghost sm" data-parar-img>Cancelar</button>`); job.balao = typing;
    try {
      const qr = await lerQr(file, job).catch(() => []);
      if (passou()) return;
      if (qr.aviso) { typing.innerHTML = `<p>${esc(qr.aviso)}</p>`; return; }
      let texto = "", conf = null, certo = null, parcial = false;
      if (typeof Tesseract !== "undefined" && location.protocol !== "file:") {
        const lido = await lerImagem(file, job, passou, null);
        if (passou()) return;
        texto = lido.texto; conf = texto ? lido.conf : null; certo = lido; parcial = lido.parcial;
      } else if (!qr.length) {
        typing.innerHTML = "<p>O leitor de imagens não funciona com o ISCA aberto direto do arquivo. Abra pelo site ou pelo app instalado, ou cole o texto da mensagem aqui.</p>"; return;
      }
      let pm = texto ? P.pareceMensagem(texto, conf) : { ok: false };
      const cert = texto && K.chat.certificadoNaImagem ? K.chat.certificadoNaImagem(texto, qr) : null;
      if (cert && cert !== "suspeito" && !cert.nota) { const n = await notaDoSelo(file, job).catch(() => ""); if (passou()) return; if (n) texto += "\n" + n; }
      if (!pm.ok && pm.motivo !== "isca" && certo && certo.certo) { const p2 = P.pareceMensagem(certo.certo, certo.confCerto); if (p2.ok) { pm = p2; parcial = true; } }
      typing.innerHTML = K.chat.respImagem({ texto, qr, ok: pm.ok, motivo: pm.motivo, conf }) + (pm.ok && parcial ? "<p>Uma parte da imagem eu não consegui ler. Para conferir tudo, copie o texto da mensagem e cole aqui.</p>" : "");
      state.chat.push({ role: "user", content: "[imagem enviada] " + texto.slice(0, 600) });
    } catch (err) {
      if (passou()) return;
      console.error(err);
      typing.innerHTML = err.message === "tempo" ? "<p>A leitura demorou demais e parou. Mande um print menor, só da mensagem, ou cole o texto aqui.</p>" : "<p>Não consegui ler essa imagem. Tente outro print ou cole o texto da mensagem aqui.</p>";
    } finally { if (!passou()) jobChat = null; }
    icons(); $("chat-body").scrollTop = 1e9;
  }
  $("chat-anexo").addEventListener("click", () => $("chat-file").click());
  $("chat-file").addEventListener("change", e => { const f = e.target.files[0]; e.target.value = ""; lerImagemChat(f); });
  ["dragenter", "dragover"].forEach(ev => $("chat-panel").addEventListener(ev, e => { if ([...(e.dataTransfer && e.dataTransfer.types || [])].includes("Files")) { e.preventDefault(); $("chat-panel").classList.add("drag"); } }));
  ["dragleave", "drop"].forEach(ev => $("chat-panel").addEventListener(ev, () => $("chat-panel").classList.remove("drag")));
  $("chat-panel").addEventListener("drop", e => { if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); lerImagemChat(e.dataTransfer.files[0]); } });

  // Imagens que a Lumi desenha (mapa do ataque e aviso para o grupo), sem internet
  const IMGS = [];
  const MUDOU = "<p>Você trocou de mensagem enquanto eu desenhava. Peça de novo para eu fazer com a nova.</p>";
  async function respImagemLumi(tipo, q) {
    const I = K.lumiImg; if (!I) return null;
    // Cartaz sobre um golpe, pedido com as palavras da pessoa. Sem assunto, vale a mensagem que ela está analisando
    if (tipo === "cartaz") {
      const d = I.pedido(q), semTema = d && d.tipo === "perguntar" && !(d.isso && K.chat.topico()) && !I.ajuste(q);
      if (!semTema || !I.fonteAtual()) return I.responder(q, K.chat.topico());
    } else if (tipo === "aviso" && !I.fonteAtual() && I.pedido(q)) return I.respTexto(q) || I.responder(q, K.chat.topico());
    if (tipo === "mapa") {
      if (!state.last) return "<p>Para desenhar o <b>mapa do ataque</b>, analise uma mensagem primeiro (aba Análise). Aí eu mostro, em 6 passos, do golpista até você.</p>";
      const r = state.last, url = await I.mapaAtaque(r);
      if (state.last !== r) return MUDOU;
      IMGS.push({ url, nome: "isca-mapa-do-ataque.png", txt: "" });
      return `<p>Aqui está o <b>mapa do ataque</b>, no mesmo estilo do laudo: quem o golpista finge ser, por onde chegou, a isca, o que ele quer, para onde leva e o que você faz agora.</p>${imgHtml(IMGS.length - 1)}<p class="faint">Desenhei no seu computador; nada foi enviado. Quer avisar alguém? Peça “aviso para o grupo”.</p>`;
    }
    const f = I.fonteAtual();
    if (!f) return "<p>Para fazer o <b>aviso para o grupo</b>, analise uma mensagem ou um link primeiro. Aí eu monto uma imagem pronta para mandar no WhatsApp, com o link desarmado para ninguém clicar sem querer.</p>";
    const tom = I.tomFonte(f), opts = I.opcoesAviso({}, tom);
    const url = await I.avisoGrupo(f, opts);
    if (I.fonteAtual() !== f) return MUDOU;
    IMGS.push({ url, nome: "isca-aviso-para-o-grupo.png", txt: I.textoAviso(f, opts), fonte: f, opts, tom });
    return `<p>Pronto! Um <b>aviso para mandar no grupo</b> ${f.tipo === "link" ? "sobre o link que você conferiu" : "sobre a mensagem que você analisou"}. O link vai desarmado (hxxp e [.]), então ninguém abre sem querer. Toque em <b>Personalizar</b> para mudar o título, o recado ou para quem é.</p>${imgHtml(IMGS.length - 1)}<p class="faint">Sem nomes nem dados seus na imagem. Confira antes de mandar.</p>${tipo === "cartaz" ? "<p class=\"faint\">Quer sobre outro assunto? Peça, por exemplo: “imagem sobre phishing para minha avó”.</p>" : ""}`;
  }
  const imgHtml = i => { const it = IMGS[i], P = K.lumiImg.PUBLICOS; return `<figure class="lumi-img"><img src="${it.url}" alt="Imagem feita pela Lumi" data-img="${i}" title="Clique para ampliar" /></figure><div class="lumi-img-acoes"><a class="btn sm" href="${it.url}" download="${it.nome}" data-img-dl="${i}"><i data-lucide="download" class="i"></i>Baixar</a><button class="btn sm" type="button" data-img-share="${i}"><i data-lucide="share-2" class="i"></i>Compartilhar</button>${it.txt ? `<button class="btn sm" type="button" data-img-txt="${i}"><i data-lucide="copy" class="i"></i>Copiar texto</button>` : ""}${it.opts ? `<button class="btn sm" type="button" data-img-edit="${i}" aria-expanded="false"><i data-lucide="pencil" class="i"></i>Personalizar</button>` : ""}</div>${it.opts ? `<form class="lumi-img-form hidden" data-img-form="${i}">
      <label>Para quem<select name="publico">${Object.entries(P).map(([k, v]) => `<option value="${k}"${k === it.opts.publico ? " selected" : ""}>${esc(v.nome)}</option>`).join("")}</select></label>
      <label>Título <span class="faint">(vazio = automático)</span><input name="titulo" maxlength="90" value="${esc(it.opts.titulo)}" placeholder="Ex.: Golpe do falso Pix do sobrinho" /></label>
      <label>Seu recado<textarea name="recado" maxlength="220" rows="2">${esc(it.opts.recado)}</textarea></label>
      <label class="lumi-img-check"><input type="checkbox" name="link"${it.opts.link ? " checked" : ""} /> Mostrar o link/mensagem desarmado</label>
      <button class="btn sm primary" type="submit"><i data-lucide="refresh-cw" class="i"></i>Atualizar imagem</button>
    </form>` : ""}`; };
  // Trocar "Para quem" troca o recado pronto (se a pessoa ainda não escreveu o dela)
  $("chat-body").addEventListener("change", e => {
    const sel = e.target.closest("select[name=publico]"); if (!sel) return;
    const f = sel.form, it = IMGS[+f.dataset.imgForm], I = K.lumiImg;
    if (!f.recado.value.trim() || I.ehPadrao(f.recado.value)) f.recado.value = I.recadoPadrao(sel.value, it.tom);
  });
  $("chat-body").addEventListener("submit", async e => {
    const f = e.target.closest("[data-img-form]"); if (!f) return;
    e.preventDefault();
    const i = +f.dataset.imgForm, it = IMGS[i], I = K.lumiImg;
    it.opts = I.opcoesAviso({ publico: f.publico.value, titulo: f.titulo.value, recado: f.recado.value, link: f.link.checked }, it.tom);
    it.url = await I.avisoGrupo(it.fonte, it.opts); it.txt = I.textoAviso(it.fonte, it.opts);
    const box = f.parentElement; box.querySelector(`img[data-img="${i}"]`).src = it.url; box.querySelector(`[data-img-dl="${i}"]`).href = it.url;
    toast("Aviso atualizado");
  });
  $("chat-body").addEventListener("click", async e => {
    const z = e.target.closest("img[data-img]"); if (z && K.links && K.links.abrirZoom) { K.links.abrirZoom(z.src, z.alt, z); return; }
    const ed = e.target.closest("[data-img-edit]"); if (ed) { const f = ed.closest(".lumi-img-acoes").nextElementSibling; const ab = f.classList.toggle("hidden") === false; ed.setAttribute("aria-expanded", ab); if (ab) f.titulo.focus(); return; }
    const t = e.target.closest("[data-img-txt]"); if (t) { try { await navigator.clipboard.writeText(IMGS[+t.dataset.imgTxt].txt); toast("Texto copiado: cole no grupo junto com a imagem"); } catch (_) { toast("Não consegui copiar"); } return; }
    const s = e.target.closest("[data-img-share]"); if (!s) return;
    const it = IMGS[+s.dataset.imgShare];
    try {
      const blob = await (await fetch(it.url)).blob(), file = new File([blob], it.nome, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: it.txt || undefined }); return; }
    } catch (err) { if (err && err.name === "AbortError") return; }
    const a = document.createElement("a"); a.href = it.url; a.download = it.nome; a.click(); toast("Este navegador não compartilha direto: baixei a imagem");
  });
  K.lumiPedir = q => { openChat(); ask(q, true); };
  $("btn-mapa").addEventListener("click", () => K.lumiPedir("Lumi, faz o mapa do ataque"));
  $("btn-aviso").addEventListener("click", () => { if (K.lumiImg && state.last) K.lumiImg.usar({ tipo: "msg", r: state.last }); K.lumiPedir("Lumi, faz um aviso para mandar no grupo"); });

  const SEM_RESPOSTA = "<p>Não consegui responder agora. Se você pagou ou passou dados, ligue para o banco pelo número do verso do cartão.</p>";
  // doBotao: a pergunta é nossa (sugestão, "Saiba também"): aparece no idioma do site. O que a pessoa digita nunca muda.
  async function ask(q, doBotao) {
    // Crise primeiro: a resposta sai daqui mesmo. Nem esta pergunta nem o histórico dela vão para o Ollama.
    let urgente = null, conferido = true, p = q; // p: a pergunta em português, quando a pessoa escreve em inglês ou espanhol
    const fora = !doBotao && !!K.i18n && K.i18n.idioma() !== "pt";
    if (fora && K.lumiIdiomas) try { p = K.lumiIdiomas.entender(q) || q; } catch (err) { console.error(err); }
    try { urgente = fora && K.chat.urgenteLingua ? K.chat.urgenteLingua(q, p, state.last) : K.chat.urgente?.(q, state.last); } catch (err) { console.error(err); conferido = false; }
    const local = h => K.i18n && K.i18n.idioma() !== "pt" && K.chat.comLocal ? K.chat.comLocal(h) : h; // fora do Brasil, o 188 e o 192 não atendem
    addMsg(doBotao ? "user botao" : "user", esc(q));
    $("chat-sugs").classList.toggle("hidden", !!urgente); // numa crise, só o apoio na tela
    const linha = urgente && K.chat.soLinha ? K.chat.soLinha(urgente) : ""; // só a linha do 188: ela fica em cima do desenho pedido
    const tipoImg = (!urgente || linha) && K.lumiImg ? K.lumiImg.intencao(p) : null;
    if (urgente && tipoImg) $("chat-sugs").classList.remove("hidden");
    if (urgente && !tipoImg) { const m = botMsg(local(urgente)), c = $("chat-body"); icons(); c.scrollTop += (m.closest(".msg") || m).getBoundingClientRect().top - c.getBoundingClientRect().top - 8; return; }
    state.chat.push({ role: "user", content: q });
    const typing = botMsg(`<span class="typing"><span></span><span></span><span></span></span>`);
    if (tipoImg) {
      respImagemLumi(tipoImg, p).then(html => { typing.innerHTML = linha + html; state.chat.push({ role: "assistant", content: typing.textContent }); icons(); const im = typing.querySelector("img"), cz = typing.querySelector("figure.lumi-img"), c = $("chat-body");
        if (cz) $("chat-sugs").classList.add("hidden"); // com a imagem na conversa, o espaço é dela (as sugestões voltam na próxima pergunta)
        const desce = () => { if (cz) c.scrollTop += typing.getBoundingClientRect().top - c.getBoundingClientRect().top - 8; else c.scrollTop = 1e9; }; desce(); if (im) im.addEventListener("load", desce, { once: true }); }).catch(err => { console.error(err); typing.innerHTML = SEM_RESPOSTA; });
      return;
    }
    if (state.ollamaModel && conferido) {
      try {
        const full = await K.chat.ollamaAnswer(state.ollamaModel, state.chat, state.last, txt => { typing.innerHTML = "<p>" + K.chat.mdLite(txt) + "</p>"; $("chat-body").scrollTop = 1e9; });
        state.chat.push({ role: "assistant", content: full });
        typing.innerHTML = "<p>" + K.chat.mdLite(full) + `</p><div class="src">Ollama neste computador · ${esc(state.ollamaModel)}</div>`;
        return;
      } catch (err) {
        typing.innerHTML = `<p class="faint">O Ollama não respondeu (${esc(err.message)}). Usando o motor local.</p>`;
      }
    }
    setTimeout(() => {
      let html;
      try { html = local(K.chat.localAnswer(p, state.last)); } catch (err) { console.error(err); html = SEM_RESPOSTA; }
      if (typing.querySelector(".typing")) typing.innerHTML = html; else botMsg(html);
      state.chat.push({ role: "assistant", content: typing.textContent });
      // Resposta maior que a janela: mostra o começo dela, que é onde está o primeiro passo
      const cb = $("chat-body"), m = typing.closest(".msg") || typing; cb.scrollTop = 1e9;
      const sobe = m.getBoundingClientRect().top - cb.getBoundingClientRect().top - 8; if (sobe < 0) cb.scrollTop += sobe;
    }, 380);
  }

  icons();

  /* --------------------------- Treino pessoal --------------------------- */
  const FB = K.feedback;
  // Marca o e-mail atual e mostra, na hora, o que mudou (com Desfazer)
  function teach(label) {
    if (!state.last || !FB) return;
    const before = state.last.percent;
    const m = FB.add(state.last, label);
    if (!m) return;
    if (!run(false)) return;
    const depois = state.last.percent;
    const det = label ? (m.bloqueados.length ? `Bloqueado: <b>${m.bloqueados.map(esc).join(", ")}</b>. E-mails e links desses endereços passam a ser alerta crítico.` : "Nenhum endereço novo foi bloqueado (sites oficiais nunca entram na lista).")
      : (m.confiavel ? `<b>${esc(m.confiavel)}</b> entrou nos remetentes de confiança: e-mails dele sem sinal grave ficam em Baixo.` : "O remetente não entrou na lista de confiança (ele imita uma marca).");
    const av = $("treino-aviso");
    av.className = "panel treino-aviso " + (label ? "golpe" : "legit");
    av.innerHTML = `<div class="ta-top"><i data-lucide="graduation-cap" class="i"></i><b>Você ensinou: ${label ? "era golpe" : "era legítimo"}</b><span class="ta-pct">${before}% → <b>${depois}%</b></span></div>
      <p>${det} A IA também aprendeu com o texto.</p>
      <div class="row-btns"><button class="btn ghost sm" type="button" id="ta-desfazer"><i data-lucide="undo-2" class="i"></i>Desfazer</button><button class="btn ghost sm" type="button" id="ta-ver"><i data-lucide="graduation-cap" class="i"></i>Ver meu treino</button><button class="btn ghost sm" type="button" id="ta-exp"><i data-lucide="download" class="i"></i>Exportar</button></div>`;
    icons();
    $("ta-desfazer").onclick = () => { m.desfazer(); av.classList.add("hidden"); run(false); toast("Desfeito."); };
    $("ta-ver").onclick = abrirTreino;
    $("ta-exp").onclick = () => FB.exportFile();
  }
  $("fb-phish").addEventListener("click", () => teach(1));
  $("fb-legit").addEventListener("click", () => teach(0));
  const exportar = () => { if (!FB.count()) { toast("Ainda não há nada ensinado para exportar."); return; } FB.exportFile(); };
  $("fb-export").addEventListener("click", exportar);
  $("fb-import").addEventListener("click", () => $("fb-file").click());
  $("fb-file").addEventListener("change", async () => {
    const f = $("fb-file").files[0]; $("fb-file").value = "";
    try { const n = await FB.importFile(f); toast(`Importado: ${n.exemplos} exemplo(s) e ${n.listas} endereço(s). O ISCA já está usando.`); if (state.last) run(false); }
    catch (err) { toast("Não consegui importar: " + (err.message || "arquivo inválido")); }
  });

  // Tela "Meu treino"
  function desenharTreino() {
    const T = FB.estado();
    $("st-conf").textContent = T.confiaveis.length; $("st-bloq").textContent = T.bloqueados.length; $("st-ex").textContent = T.exemplos.length;
    $("model-info").textContent = `Modelo: ${E.AI_INFO.docs} amostras · ${E.AI_INFO.vocab} termos${T.exemplos.length ? ` · ${T.exemplos.length} seus` : ""}`;
    if ($("treino-modal").classList.contains("hidden")) return;
    const vazio = t => `<li class="tr-vazio">${t}</li>`;
    $("tr-n-conf").textContent = `(${T.confiaveis.length})`; $("tr-n-bloq").textContent = `(${T.bloqueados.length})`; $("tr-n-ex").textContent = `(${T.exemplos.length})`;
    $("tr-conf").innerHTML = T.confiaveis.map((x, i) => `<li><span><code>${esc(x.chave)}</code>${x.nome ? ` <span class="faint">${esc(x.nome)}</span>` : ""}<small>${esc(x.origem || "")} · ${esc(x.quando || "")}</small></span><button class="tr-x" data-rm="confiaveis" data-i="${i}" title="Remover" aria-label="Remover">×</button></li>`).join("") || vazio("Nenhum ainda. Clique em <b>Era legítimo</b> num e-mail ou adicione abaixo.");
    $("tr-bloq").innerHTML = T.bloqueados.map((x, i) => `<li><span><code>${esc(x.chave)}</code><small>${esc(x.origem || "")} · ${esc(x.quando || "")}</small></span><button class="tr-x" data-rm="bloqueados" data-i="${i}" title="Remover" aria-label="Remover">×</button></li>`).join("") || vazio("Nenhum ainda. Clique em <b>Era golpe</b> num e-mail ou adicione abaixo.");
    $("tr-ex").innerHTML = T.exemplos.map((x, i) => [x, i]).reverse().map(([x, i]) => { const m = x[4] || {};
      return `<li><span><span class="tr-tag ${x[1] ? "golpe" : "legit"}">${x[1] ? "golpe" : "legítimo"}</span> ${m.assunto ? `<b>${esc(m.assunto)}</b> ` : ""}<span class="faint">${esc(x[0].slice(0, 110))}…</span><small>${m.remetente ? esc(m.remetente) + " · " : ""}${m.antes != null ? `estava em ${m.antes}% · ` : ""}${esc(m.quando || "")}</small></span><button class="tr-x" data-rm="exemplos" data-i="${i}" title="Remover" aria-label="Remover">×</button></li>`; }).join("") || vazio("Nenhum exemplo ainda.");
  }
  function abrirTreino() { $("settings-menu").classList.add("hidden"); $("treino-modal").classList.remove("hidden"); desenharTreino(); icons(); }
  FB.onChange(desenharTreino);
  desenharTreino();
  $("treino-abrir").addEventListener("click", abrirTreino);
  $("treino-modal").addEventListener("click", e => {
    if (e.target.id === "treino-modal" || e.target.closest("[data-close]")) { $("treino-modal").classList.add("hidden"); return; }
    const x = e.target.closest("[data-rm]"); if (x) { FB.remover(x.dataset.rm, +x.dataset.i); if (state.last) run(false); }
  });
  $("treino-modal").addEventListener("submit", e => {
    const f = e.target.closest(".tr-add"); if (!f) return; e.preventDefault();
    const v = f.querySelector("input").value.trim(); if (!v) return;
    const ok = f.dataset.tipo === "conf" ? FB.confiar(v) : FB.bloquear(v);
    if (ok) { f.querySelector("input").value = ""; if (state.last) run(false); } else toast(f.dataset.tipo === "bloq" ? "Esse endereço é de um site oficial ou muito acessado: não dá para bloquear." : "Endereço inválido.");
  });
  const ensinar = label => { const ok = FB.ensinarTexto($("tr-txt").value, label, $("tr-rem").value.trim()); if (!ok) { toast("Cole um texto um pouco maior."); return; } $("tr-txt").value = ""; $("tr-rem").value = ""; toast("Aprendido. A IA já foi retreinada."); if (state.last) run(false); };
  $("tr-golpe").addEventListener("click", () => ensinar(1));
  $("tr-legit").addEventListener("click", () => ensinar(0));
  $("tr-import").addEventListener("click", () => $("fb-file").click());
  $("tr-export").addEventListener("click", exportar);
  $("tr-limpar").addEventListener("click", () => { if (!FB.count()) return; if (confirm("Apagar todo o seu treino desta aba? (O arquivo que você exportou continua guardado.)")) { FB.limpar(); if (state.last) run(false); } });

  // Estrela: aparece falando depois da primeira análise (uma vez nesta aba); o × cala
  let estrelaFalou = false;
  const estrela = $("estrela-gh");
  $("estrela-x").addEventListener("click", e => { e.preventDefault(); estrela.classList.remove("falando"); estrela.classList.add("calada"); });
  // Clique duplo em "Escanear": o resultado abre embaixo do mouse, e o segundo clique não pode apertar "Era golpe" sem querer
  $("result").addEventListener("click", e => { if (e.detail > 0 && Date.now() - (state.abriuEm || 0) < 600) { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener("isca:analisou", () => {
    // só pede estrela quando o resultado é tranquilo: nunca na hora do susto
    if (estrelaFalou || !state.last || mood(state.last) !== "ok" || state.last.meta.numeroNovo) return; estrelaFalou = true;
    setTimeout(() => { if (document.body.dataset.view === "academia") return; estrela.classList.add("falando"); setTimeout(() => estrela.classList.remove("falando"), 7000); }, 1800);
  });

  // Configurações em abas
  document.querySelector(".st-tabs").addEventListener("click", e => {
    const b = e.target.closest("[data-st]"); if (!b) return; e.stopPropagation();
    document.querySelectorAll(".st-tabs [data-st]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
    document.querySelectorAll(".st-pane").forEach(p => p.classList.toggle("hidden", p.dataset.pane !== b.dataset.st));
  });
})();
