/* ISCA — app instalável (PWA): abre sem internet depois da primeira visita.
   O service worker guarda só os arquivos do próprio ISCA, nunca e-mails. */
(function () {
  const K = window.ISCA || {};
  const $ = id => document.getElementById(id);
  if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js").then(reg => {
      reg.addEventListener("updatefound", () => {
        const nw = reg.installing;
        nw && nw.addEventListener("statechange", () => {
          if (nw.state === "installed" && navigator.serviceWorker.controller && K.toast) K.toast("Nova versão do ISCA pronta — recarregue a página para usar.");
        });
      });
    }).catch(() => { /* sem service worker: o app continua funcionando online */ });
  });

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
