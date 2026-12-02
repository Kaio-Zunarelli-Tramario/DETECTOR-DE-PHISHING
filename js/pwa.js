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

  let deferred = null;
  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault(); deferred = e;
    const it = $("install-item"); if (it) it.classList.remove("hidden");
  });
  document.addEventListener("click", async e => {
    if (!e.target.closest("#btn-install") || !deferred) return;
    deferred.prompt();
    await deferred.userChoice.catch(() => null);
    deferred = null; $("install-item").classList.add("hidden");
  });
  window.addEventListener("appinstalled", () => { if (K.toast) K.toast("ISCA instalado. Ele abre mesmo sem internet."); });
})();
