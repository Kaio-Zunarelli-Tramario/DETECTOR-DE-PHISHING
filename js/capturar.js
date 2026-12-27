/* ISCA · Ler da tela e escanear com a câmera (sem extensão)
   - Ler da tela: você compartilha a aba ou janela do e-mail e os botões do ISCA ficam numa janelinha por cima dela:
     "Cortar tela" (arrasta em volta da mensagem e solta), "Gravar rolagem" (mensagem comprida) e "Ler toda a tela".
     Depois de cada um, o compartilhamento desliga, o ISCA volta para a frente e a análise começa.
     Navegador sem janelinha (Firefox, Safari): os mesmos botões aparecem na própria página.
   - Câmera: aponte para o boleto. Se o navegador sabe ler código de barras (Chrome/Edge no
     Android e em alguns computadores), o ISCA lê o código direto; senão, use "Tirar foto".
   Nada é gravado nem enviado: a imagem só passa pela leitura local e é descartada. */
(function (K) {
  "use strict";
  const $ = id => document.getElementById(id);
  const podeTela = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
  const podeCamera = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

  const pararTudo = stream => { if (stream) stream.getTracks().forEach(t => t.stop()); };

  // ---------- Ler da tela ----------
  const TETO_QUADROS = 240, PASSO = 250, TETO_PARTES = 12; // até 1 minuto de rolagem
  const T = t => (K.i18n ? K.i18n.traduz(t) : t);
  const respirar = () => new Promise(r => setTimeout(r, 0));
  const avisar = t => { if (K.toast) K.toast(T(t)); };
  const foto = c => new Promise(ok => c.toBlob(ok, "image/png"));
  let sessao = null; // { stream, win, el, fim }

  const OPCOES = { video: { displaySurface: "browser", frameRate: { ideal: 15 } }, audio: false, selfBrowserSurface: "exclude", monitorTypeSurfaces: "exclude", surfaceSwitching: "include", preferCurrentTab: false };
  const BARRA = [560, 118]; // tamanho da janelinha com os botões
  // Ícones desenhados aqui: a janelinha é outra página e não tem a biblioteca de ícones do site
  const ico = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ICO = {
    corte: ico('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M9 12h6M12 9v6"/>'),
    gravar: ico('<rect x="6" y="3" width="12" height="18" rx="6"/><path d="M12 7v4M9.500 14.500 12 17l2.500-2.500"/>'),
    tudo: ico('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'),
    x: ico('<path d="M6 6l12 12M18 6 6 18"/>'), volta: ico('<path d="M15 5l-7 7 7 7"/>'), ok: ico('<path d="M5 12.500l4.500 4.500L19 7"/>')
  };
  /* A ordem importa (medida no Chrome e no Edge, com o seletor de verdade): primeiro compartilhar, depois abrir a
     janelinha. Assim o navegador leva a pessoa direto para a aba escolhida. Com a janelinha já aberta, o Chrome
     deixa o ISCA na frente. O clique em "Compartilhar" vale como gesto para abrir a janelinha, mesmo com demora. */
  async function tela() {
    if (!podeTela()) { avisar("Este navegador não deixa ler a tela. Use um print (Ctrl+V)."); return; }
    if (sessao && !sessao.stream) return; // o navegador já está perguntando o que compartilhar
    fecharTela();
    const s = sessao = { stream: null, win: null, el: null, relogio: 0, fechada: false };
    try { s.stream = await navigator.mediaDevices.getDisplayMedia(OPCOES); }
    catch (e) {
      encerrar(s); if (!(e && e.name === "NotAllowedError")) avisar("Não consegui ler a tela. Tente de novo ou use um print."); // NotAllowedError: a pessoa cancelou
      return;
    }
    s.stream.getVideoTracks().forEach(t => t.addEventListener("ended", () => { if (s.modo !== "fim") encerrar(s); }));
    if (window.documentPictureInPicture) try { s.win = await window.documentPictureInPicture.requestWindow({ width: BARRA[0], height: BARRA[1], disallowReturnToOpener: true, preferInitialWindowPlacement: true }); } catch (e) { s.win = null; } // recusou: os botões ficam na página
    if (s.fechada) { if (s.win) s.win.close(); return; } // parou de compartilhar enquanto a janelinha abria
    preparar(s);
    s.video = s.doc.createElement("video"); s.video.muted = true; s.video.playsInline = true; s.video.srcObject = s.stream;
    botoes(s);
    s.video.play().catch(() => { /* o quadro chega em seguida */ });
  }
  // Onde os botões ficam: na janelinha por cima de tudo ou, sem ela, numa caixa na página
  function preparar(s) {
    s.doc = s.win ? s.win.document : document;
    s.el = s.doc.createElement("div"); s.el.id = "tela"; s.el.className = "pt"; s.el.setAttribute("role", "dialog"); s.el.setAttribute("aria-label", T("Ler da tela"));
    if (s.win) {
      const css = s.doc.createElement("link"); css.rel = "stylesheet"; css.href = new URL("assets/painel-tela.css?v=156", location.href).href; s.doc.head.appendChild(css);
      s.doc.title = "ISCA"; s.doc.documentElement.lang = document.documentElement.lang; s.doc.body.className = "pt-janela";
      s.win.addEventListener("pagehide", () => encerrar(s));
      soltarLink(s);
    } else s.el.classList.add("pt-pagina");
    s.doc.body.appendChild(s.el);
    s.el.addEventListener("keydown", e => { if (e.key === "Escape") { if (s.modo === "corte" || s.modo === "gravar") botoes(s); else encerrar(s); } });
  }
  /* A imagem não mostra o endereço de um botão. Arrastando o botão do e-mail até a janelinha, o navegador entrega
     o endereço sem abrir a página. */
  function soltarLink(s) {
    s.links = [];
    const tem = e => [...(e.dataTransfer ? e.dataTransfer.types : [])].some(t => t === "text/uri-list" || t === "text/html");
    s.doc.addEventListener("dragover", e => { e.preventDefault(); if (tem(e)) { e.dataTransfer.dropEffect = "copy"; s.el.classList.add("pt-solta"); } else e.dataTransfer.dropEffect = "none"; });
    s.doc.addEventListener("dragleave", e => { if (!e.relatedTarget) s.el.classList.remove("pt-solta"); });
    s.doc.addEventListener("drop", e => {
      e.preventDefault(); s.el.classList.remove("pt-solta"); // sem isto a janelinha abriria o link
      let l = []; try { l = K.parsers.linksDaCopia(e.dataTransfer.getData("text/html")); } catch (x) { /* fica só o endereço */ }
      if (!l.length) l = e.dataTransfer.getData("text/uri-list").split(/\r?\n/).filter(u => /^https?:\/\//i.test(u)).map(u => ({ text: "", href: u }));
      l.forEach(a => { if (s.links.length < 20 && !s.links.some(b => b.href === a.href)) s.links.push(a); });
      const d = s.el.querySelector(".pt-dica"); if (!d) return;
      const t = !l.length ? T("Isso não é um link. Arraste o botão ou o link da mensagem.") : s.links.length === 1 ? T("Peguei 1 link, sem abrir. Agora leia a mensagem.") : T("Peguei {n} links, sem abrir. Agora leia a mensagem.").replace("{n}", s.links.length);
      d.textContent = t; s.padrao = t;
    });
  }
  function botoes(s, recado) {
    clearInterval(s.relogio); s.modo = "botoes"; s.el.classList.remove("pt-corte"); tamanho(s, ...BARRA);
    const b = (a, nome, sobre) => `<button type="button" class="pt-b" data-a="${a}" title="${sobre}">${ICO[a]}<b>${nome}</b></button>`;
    s.el.innerHTML = `
      <div class="pt-barra">
        ${b("corte", T("Cortar tela"), T("arraste só em volta da mensagem"))}${b("gravar", T("Gravar rolagem"), T("mensagem comprida: role até o fim"))}${b("tudo", T("Ler toda a tela"), T("lê menus e marcadores também"))}
        <button type="button" class="pt-x" data-a="parar" aria-label="${T("Parar de compartilhar")}" title="${T("Parar de compartilhar")}">${ICO.x}</button>
      </div>
      <p class="pt-dica" role="status">${recado ? T(recado) : s.padrao || T(s.win ? "Tem botão? Depois eu mostro como conferir. Ou arraste ele até aqui antes." : "Abra a mensagem e escolha como ler.")}</p>`;
    s.dica = s.el.querySelector(".pt-dica"); const padrao = () => s.padrao || inicial, inicial = s.dica.textContent;
    s.el.querySelectorAll(".pt-b").forEach(x => { for (const ev of ["pointerenter", "focus"]) x.addEventListener(ev, () => { s.dica.textContent = x.title; }); x.addEventListener("pointerleave", () => { s.dica.textContent = padrao(); }); });
    s.el.onclick = e => {
      const b = e.target.closest("[data-a]"), a = b && b.dataset.a; if (!a) return;
      if (a === "parar") { voltar(s); encerrar(s); return; }
      if (!s.video.videoWidth) { s.el.querySelector(".pt-dica").textContent = T("A imagem ainda não chegou. Espere um instante e clique de novo."); return; }
      if (a === "corte") corte(s);
      if (a === "gravar") gravar(s);
      if (a === "tudo") { const c = quadro(s.video); entregar(s, async () => ({ fotos: [await foto(c)] })); }
    };
  }
  const tamanho = (s, w, h) => { if (s.win) try { s.win.resizeTo(w + s.win.outerWidth - s.win.innerWidth, h + s.win.outerHeight - s.win.innerHeight); } catch (e) { /* sem clique recente: fica do tamanho que está */ } };
  function quadro(v) { const c = document.createElement("canvas"); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext("2d").drawImage(v, 0, 0); return c; }

  // Cortar: a tela congela, a pessoa arrasta em volta da mensagem e, ao soltar, a análise começa
  function corte(s) {
    s.modo = "corte"; const c = quadro(s.video);
    const larg = Math.min(screen.availWidth * 0.9, 1500), alt = Math.min(screen.availHeight * 0.88, larg * c.height / c.width + 60);
    tamanho(s, Math.round(larg), Math.round(alt));
    s.el.classList.add("pt-corte");
    s.el.innerHTML = `<div class="pt-linha"><p class="pt-dica" role="status">${T("Arraste em volta da mensagem. Ao soltar, o ISCA analisa.")}</p><button type="button" class="pt-x" data-a="volta" aria-label="${T("Voltar")}" title="${T("Voltar")}">${ICO.volta}</button></div><div class="pt-foto"><div class="pt-sel" hidden></div></div>`;
    s.el.onclick = e => { if (e.target.closest("[data-a=volta]")) botoes(s); };
    const caixa = s.el.querySelector(".pt-foto"), sel = s.el.querySelector(".pt-sel"); caixa.prepend(c); s.el.querySelector("button").focus();
    let ini = null, m = null;
    const ponto = e => { const r = c.getBoundingClientRect(), f = (v, a, t) => Math.min(1, Math.max(0, (v - a) / t)); return { x: f(e.clientX, r.left, r.width), y: f(e.clientY, r.top, r.height) }; };
    caixa.addEventListener("pointerdown", e => { if (e.button) return; ini = ponto(e); m = null; caixa.setPointerCapture(e.pointerId); e.preventDefault(); });
    caixa.addEventListener("pointermove", e => {
      if (!ini) return; const p = ponto(e), r = c.getBoundingClientRect(), b = caixa.getBoundingClientRect();
      m = { x: Math.min(ini.x, p.x), y: Math.min(ini.y, p.y), w: Math.abs(p.x - ini.x), h: Math.abs(p.y - ini.y) }; sel.hidden = false;
      Object.assign(sel.style, { left: r.left - b.left + m.x * r.width + "px", top: r.top - b.top + m.y * r.height + "px", width: m.w * r.width + "px", height: m.h * r.height + "px" });
    });
    caixa.addEventListener("pointercancel", () => { ini = null; sel.hidden = true; });
    caixa.addEventListener("pointerup", () => {
      if (!ini) return; ini = null;
      if (!m || m.w < 0.04 || m.h < 0.03) { sel.hidden = true; s.el.querySelector(".pt-dica").textContent = T("Ficou pequeno demais. Arraste de um canto ao outro da mensagem."); return; }
      const f = recorte(c, Math.round(m.x * c.width), Math.round(m.y * c.height), Math.round(m.w * c.width), Math.round(m.h * c.height));
      entregar(s, async () => ({ fotos: [await foto(f)] }));
    });
  }
  function recorte(img, x, y, w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, w); c.height = Math.max(1, h); c.getContext("2d").drawImage(img, x, y, w, h, 0, 0, c.width, c.height); return c; }

  // Gravar rolagem: guarda quadros só na memória, enquanto a pessoa rola, e junta o que se mexeu (js/rolagem.js)
  function gravar(s) {
    const L = K.rolagem, q = []; let cheio = false, mexeu = false, ocupado = false; const inicio = Date.now();
    s.modo = "gravar"; tamanho(s, ...BARRA);
    s.el.innerHTML = `
      <div class="pt-barra">
        <button type="button" class="pt-x" data-a="volta" aria-label="${T("Voltar")}" title="${T("Voltar")}">${ICO.volta}</button>
        <span class="pt-rec"><b>${T("Gravando a rolagem")}</b> <span class="pt-tempo">0 s</span></span>
        <button type="button" class="pt-b pt-forte" data-a="fim" disabled>${ICO.ok}<b>${T("Terminar e analisar")}</b></button>
      </div>
      <p class="pt-dica" role="status">${T("Role a mensagem devagar, do começo ao fim.")}</p>`;
    const dica = s.el.querySelector(".pt-dica"), fim = s.el.querySelector("[data-a=fim]"), tempo = s.el.querySelector(".pt-tempo");
    const mini = document.createElement("canvas"), g = mini.getContext("2d", { willReadFrequently: true });
    const olhar = async () => {
      tempo.textContent = Math.round((Date.now() - inicio) / 1000) + " s";
      const v = s.video; if (ocupado || cheio || !v.videoWidth) return;
      if (q.length && (q[0].W !== v.videoWidth || q[0].H !== v.videoHeight)) { botoes(s, "A janela mudou de tamanho. Comece a gravação de novo."); return; }
      ocupado = true;
      try {
        const c = quadro(v), h = Math.min(1080, c.height); mini.width = L.COL; mini.height = h; g.drawImage(c, 0, 0, L.COL, h);
        const a = L.assinatura(g.getImageData(0, 0, L.COL, h).data, h);
        if (q.length && L.mudou(q[q.length - 1].a, a) < 0.004) return;
        const foto = await new Promise(ok => c.toBlob(ok, "image/jpeg", 0.95));
        if (!foto || s.modo !== "gravar") return;
        q.push({ a, foto, W: c.width, H: c.height });
        if (!mexeu && L.areaQueMexe(q.slice(-6).map(x => x.a))) { mexeu = true; fim.disabled = false; dica.textContent = T("Estou vendo a mensagem rolar. Vá até o fim e clique em Terminar."); }
        if (q.length >= TETO_QUADROS) { cheio = true; dica.textContent = T("Chegou no limite da gravação. Clique em Terminar para analisar o que já foi lido."); }
      } finally { ocupado = false; }
    };
    // O relógio é o da janelinha: o da página do ISCA fica lento quando ela está atrás de outra
    clearInterval(s.relogio); s.relogio = (s.win || window).setInterval(olhar, PASSO); olhar();
    s.el.onclick = e => {
      const b = e.target.closest("[data-a]"); if (!b) return;
      if (b.dataset.a === "volta") botoes(s); else { avisar("Juntando os pedaços da mensagem…"); entregar(s, () => juntar(q, cheio)); }
    };
  }
  async function juntar(q, cheio) {
    const L = K.rolagem, p = await L.costura(q.map(x => x.a), respirar);
    if (!p) return { erro: "Não vi a mensagem rolar. Tente de novo ou use Cortar tela." };
    // As contas são feitas numa miniatura; "k" volta para os pontos de verdade
    const { W, H } = q[0], k = H / q[0].a.h, x0 = Math.max(0, Math.floor((p.area.x0 - 1) * W / L.COL)), x1 = Math.min(W, Math.ceil((p.area.x1 + 2) * W / L.COL)), larg = x1 - x0;
    const px = v => Math.round(v * k); let teto = px(p.altura), porque = p.faltou ? ["rolagem"] : cheio ? ["limite"] : [];
    if (teto > TETO_PARTES * 1400) { teto = TETO_PARTES * 1400; porque.push("limite"); }
    const c = document.createElement("canvas"); c.width = larg; c.height = teto; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, larg, teto);
    for (const f of p.faixas) {
      if (f.n < 1 || px(f.em) >= teto) continue;
      const b = await createImageBitmap(q[f.i].foto), de = px(f.de), em = px(f.em), n = Math.min(H - de, px(f.em + f.n) - em);
      g.drawImage(b, x0, de, larg, n, 0, em, larg, n); b.close();
    }
    const m = document.createElement("canvas"); m.width = L.COL; m.height = teto; const mg = m.getContext("2d", { willReadFrequently: true }); mg.drawImage(c, 0, 0, L.COL, teto);
    const y = L.cortes(L.assinatura(mg.getImageData(0, 0, L.COL, teto).data, teto), 1000), fotos = []; // pedaços curtos: cada um tem o seu tempo de leitura
    for (let i = 1; i < y.length; i++) fotos.push(await foto(recorte(c, 0, y[i - 1], larg, y[i] - y[i - 1])));
    return { fotos, porque };
  }

  // Fim de todos os botões: desliga o compartilhamento, volta para o ISCA e analisa
  function voltar(s) { if (s.win) try { window.focus(); } catch (e) { /* o navegador não deixou: fica o botão "Ver no ISCA" */ } }
  async function entregar(s, preparo) {
    clearInterval(s.relogio); s.modo = "fim"; voltar(s); pararTudo(s.stream);
    if (s.win) { // ISCA ainda escondido (o navegador não deixou trazer de volta sozinho)? Fica um botão para isso.
      s.el.classList.remove("pt-corte"); s.el.onclick = () => { voltar(s); encerrar(s); };
      s.el.innerHTML = `<div class="pt-barra"><span class="pt-pronto">${ICO.ok}<b>${T("Pronto! O ISCA está analisando.")}</b></span><button type="button" class="pt-b pt-forte"><b>${T("Ver no ISCA")}</b></button></div>`;
      setTimeout(() => { if (!document.hidden) encerrar(s); }, 500);
      document.addEventListener("visibilitychange", () => { if (!document.hidden) encerrar(s); }, { once: true }); // a pessoa voltou por conta própria
    } else encerrar(s);
    if (K.tirarResultado) K.tirarResultado(); // a nota da mensagem anterior sai já, mesmo se esta leitura falhar
    try {
      const r = await preparo(), fotos = (r.fotos || []).filter(Boolean);
      if (!fotos.length) { avisar(r.erro || "Não consegui ler a tela. Tente de novo ou use um print."); return; }
      const arq = fotos.map((b, i) => new File([b], fotos.length > 1 ? "tela-" + (i + 1) + ".png" : "tela.png", { type: "image/png" }));
      K.analisarArquivo(arq[0], { partes: arq, incompleto: r.porque && r.porque.length ? ["corpo"] : [], porque: r.porque || [], anchors: s.links || [] });
    } catch (e) { console.error(e); avisar("Não consegui ler a tela. Tente de novo ou use um print."); }
  }
  function encerrar(s) {
    if (s.fechada) return; s.fechada = true;
    clearInterval(s.relogio); pararTudo(s.stream); s.stream = null;
    if (s.win) { try { s.win.close(); } catch (e) { /* já fechada */ } } else if (s.el) s.el.remove();
    if (sessao === s) sessao = null;
  }
  function fecharTela() { if (sessao) encerrar(sessao); }

  // ---------- Câmera (boleto e prints em papel) ----------
  let camStream = null, loop = 0;
  async function camera() {
    if (!podeCamera()) { K.toast && K.toast("Este navegador não deixa usar a câmera."); return; }
    fecharCamera();
    const el = document.createElement("div");
    el.id = "cam"; el.className = "cam-bg"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Escanear com a câmera");
    el.innerHTML = `
      <div class="cam">
        <button class="vovo-x cam-x" type="button" aria-label="Fechar"><i data-lucide="x" class="i"></i></button>
        <h2>Escanear com a câmera</h2>
        <p class="cam-dica">Aponte para o <b>código de barras do boleto</b> ou para a mensagem impressa. Tudo é lido aqui, no aparelho.</p>
        <div class="cam-vid"><video playsinline muted></video><div class="cam-mira" aria-hidden="true"></div></div>
        <p class="cam-status" role="status">Abrindo a câmera…</p>
        <div class="cam-acoes"><button class="btn primary cam-foto" type="button"><i data-lucide="camera" class="i"></i>Tirar foto e ler</button><button class="btn cam-fechar" type="button">Cancelar</button></div>
      </div>`;
    document.body.appendChild(el);
    if (window.lucide) window.lucide.createIcons();
    const video = el.querySelector("video"), status = el.querySelector(".cam-status");
    el.addEventListener("click", e => { if (e.target === el || e.target.closest(".cam-x, .cam-fechar")) fecharCamera(); });
    el.addEventListener("keydown", e => { if (e.key === "Escape") fecharCamera(); });
    try {
      camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
      video.srcObject = camStream; await video.play();
    } catch (e) {
      status.textContent = e && e.name === "NotAllowedError" ? "A câmera não foi liberada. Libere no cadeado da barra de endereço ou envie uma foto." : "Não encontrei câmera neste aparelho.";
      el.querySelector(".cam-foto").disabled = true; return;
    }
    el.querySelector(".cam-foto").addEventListener("click", async () => {
      const c = quadro(video); fecharCamera(); const blob = await foto(c);
      if (blob) K.analisarArquivo(new File([blob], "camera.png", { type: "image/png" }));
    });
    // Leitura automática do código de barras do boleto (ITF de 44 dígitos), quando o navegador sabe ler
    let det = null;
    try { if ("BarcodeDetector" in window) { const f = await BarcodeDetector.getSupportedFormats(); if (f.includes("itf")) det = new BarcodeDetector({ formats: ["itf", "qr_code"] }); } } catch (e) { det = null; }
    status.textContent = det ? "Procurando o código de barras… (ou toque em Tirar foto)" : "Enquadre e toque em Tirar foto.";
    if (!det) return;
    const minha = ++loop;
    const varrer = async () => {
      if (minha !== loop || !camStream) return;
      try {
        const achados = await det.detect(video);
        for (const a of achados) {
          const v = String(a.rawValue || "");
          if (a.format === "itf" && /^\d{44}$/.test(v) && K.boleto) {
            const linha = K.boleto.deCodigoDeBarras(v);
            if (linha) { fecharCamera(); K.analisarTexto("Boleto lido pela câmera.\nLinha digitável: " + linha, "câmera (código de barras)"); return; }
          }
          if (a.format === "qr_code" && v) { fecharCamera(); K.analisarTexto("QR Code lido pela câmera: " + v, "câmera (QR Code)"); return; }
        }
      } catch (e) { /* quadro ruim, tenta de novo */ }
      setTimeout(varrer, 350);
    };
    varrer();
  }
  function fecharCamera() { loop++; pararTudo(camStream); camStream = null; const el = $("cam"); if (el) el.remove(); }

  K.capturar = { tela, camera, podeTela, podeCamera, fecharCamera, fecharTela };
})(window.ISCA = window.ISCA || {});
