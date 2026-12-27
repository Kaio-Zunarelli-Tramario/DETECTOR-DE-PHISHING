/* ISCA — app instalável (PWA): abre sem internet depois da primeira visita.
   O service worker guarda só os arquivos do próprio ISCA, nunca e-mails. */
(function () {
  const K = window.ISCA || {};
  const $ = id => document.getElementById(id);
  if (!/^https?:$/.test(location.protocol)) return;

  /* ------------------------------ Uma versão só na tela ------------------------------
     Logo depois de uma publicação, a hospedagem pode entregar a página de uma versão com o visual ou o código de outra.
     PAGINA é a versão do index.html (o "?v=" que ele pediu); VERSAO é a deste arquivo; cada css traz a sua na primeira linha. */
  const VERSAO = "156"; // escrito por tools/versao.js
  const PAGINA = (/[?&]v=(\w+)/.exec((document.currentScript || {}).src || "") || [])[1] || ""; // vazia: página de antes da versão 155, sempre velha
  const misturada = () => VERSAO !== PAGINA || [...document.querySelectorAll('link[rel="stylesheet"][href*="?v="]')].some(l =>
    getComputedStyle(document.documentElement).getPropertyValue("--versao-" + l.getAttribute("href").match(/([\w-]+)\.css/)[1]).trim() !== PAGINA);

  // Só recarrega sozinho se a pessoa ainda não mexeu em nada; mensagem compartilhada também conta como mexer
  let mexeu = location.hash === "#compartilhado", avisou = false;
  ["pointerdown", "touchstart", "click", "keydown", "wheel", "input", "change", "paste", "drop", "hashchange"].forEach(t => window.addEventListener(t, () => { mexeu = true; }, { capture: true, passive: true }));
  const livre = () => !mexeu && !($("result") && !$("result").classList.contains("hidden")) &&
    ![...document.querySelectorAll("textarea, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file])")].some(c => c.value !== c.defaultValue);

  // A tentativa fica no próprio endereço (nada é salvo): no máximo uma pela rede e uma pelo app guardado, nunca em círculo
  const tentou = (/[?&]nova=(\w+)/.exec(location.search) || [])[1];
  if (tentou) window.addEventListener("load", () => setTimeout(() => {
    history.replaceState(history.state, "", location.pathname + location.search.replace(/([?&])nova=\w+&?/, "$1").replace(/[?&]$/, "") + location.hash);
  }, 0));
  function trocarVersao(como) {
    if (livre() && (!tentou || (tentou === "rede" && como !== "rede"))) {
      mexeu = true; // já está recarregando
      location.replace(location.pathname + (location.search ? location.search + "&" : "?") + "nova=" + como + location.hash);
    } else if (!avisou && K.toast) { avisou = true; K.toast("Nova versão do ISCA pronta — recarregue a página para usar."); }
  }
  if (misturada()) trocarVersao("rede");

  if (!("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker, perguntar = () => { if (sw.controller) sw.controller.postMessage("versao"); };
  sw.addEventListener("message", e => { const v = e.data && e.data.isca; if (v && (v !== PAGINA || misturada())) trocarVersao(v); });
  sw.addEventListener("controllerchange", perguntar);

  // Se a hospedagem ainda não tem a versão nova inteira, a instalação é recusada: tenta de novo daqui a pouco
  let tentativas = 0;
  function vigiar(reg) {
    const nw = reg.installing; if (!nw || nw.vigiado) return;
    let instalou = false; nw.vigiado = true;
    nw.addEventListener("statechange", () => {
      if (nw.state === "installed") instalou = true;
      if (nw.state === "redundant" && !instalou && ++tentativas <= 6) setTimeout(() => registrar(true), 2 * 60 * 1000);
    });
  }
  const registrar = deNovo => sw.register("sw.js").then(reg => {
    if (!reg.vigiado) { reg.vigiado = true; reg.addEventListener("updatefound", () => vigiar(reg)); }
    vigiar(reg); if (deNovo) return reg.update();
  }).catch(() => { /* sem service worker: o app continua funcionando online */ });
  window.addEventListener("load", () => { registrar(); perguntar(); });

  // O botão "Instalar" fica sempre no menu (menos quando o ISCA já está aberto como app).
  // Se o navegador oferecer a instalação direta, usamos; senão, mostramos o caminho pelo menu do navegador.
  let deferred = null;
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const showItem = () => { const it = $("install-item"); if (it && !standalone()) it.classList.remove("hidden"); };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", showItem) : showItem();
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); deferred = e; showItem(); });
  document.addEventListener("click", async e => {
    if (!e.target.closest("#btn-install")) return;
    if (deferred) { deferred.prompt(); await deferred.userChoice.catch(() => null); deferred = null; return; }
    const edge = /Edg\//.test(navigator.userAgent);
    const msg = edge
      ? "No Edge: menu ⋯ (canto superior direito) → Aplicativos → Instalar este site como aplicativo. Se já estiver instalado, abra o ISCA pelo menu Iniciar e clique com o botão direito no ícone da barra de tarefas → Fixar na barra de tarefas."
      : "No Chrome: menu ⋮ → Transmitir, salvar e compartilhar → Instalar página como app. Se já estiver instalado, abra o ISCA pelo menu Iniciar e clique com o botão direito no ícone da barra de tarefas → Fixar na barra de tarefas.";
    const T = (window.ISCA || {}).toast; if (T) T(msg, 12000); else alert(msg);
  });
  window.addEventListener("appinstalled", () => { if (K.toast) K.toast("ISCA instalado. Ele abre sem internet e, no Android, aparece no Compartilhar do WhatsApp e do SMS."); });
})();
