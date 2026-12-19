/* ISCA · Ler da tela e escanear com a câmera (sem extensão)
   - Ler da tela: você escolhe a aba ou janela com o e-mail aberto; o ISCA tira UMA foto dela,
     para de compartilhar na hora e lê a foto aqui mesmo (mesmo OCR dos prints).
   - Câmera: aponte para o boleto. Se o navegador sabe ler código de barras (Chrome/Edge no
     Android e em alguns computadores), o ISCA lê o código direto; senão, use "Tirar foto".
   Nada é gravado nem enviado: a imagem só passa pela leitura local e é descartada. */
(function (K) {
  "use strict";
  const $ = id => document.getElementById(id);
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const podeTela = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);
  const podeCamera = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

  function quadroDoVideo(video) {
    const c = document.createElement("canvas");
    c.width = video.videoWidth; c.height = video.videoHeight;
    c.getContext("2d").drawImage(video, 0, 0);
    return new Promise(ok => c.toBlob(b => ok(b), "image/png"));
  }
  const pararTudo = stream => { if (stream) stream.getTracks().forEach(t => t.stop()); };

  // ---------- Ler da tela ----------
  async function tela() {
    if (!podeTela()) { K.toast && K.toast("Este navegador não deixa ler a tela. Use um print (Ctrl+V)."); return; }
    let stream = null;
    try {
      const opcoes = { video: { displaySurface: "browser" }, audio: false, selfBrowserSurface: "exclude", preferCurrentTab: false };
      // No Chrome/Edge dá para continuar no ISCA enquanto a outra aba é compartilhada
      if (window.CaptureController) { const cc = new CaptureController(); opcoes.controller = cc; try { cc.setFocusBehavior("no-focus-change"); } catch (e) { /* navegador antigo */ } }
      stream = await navigator.mediaDevices.getDisplayMedia(opcoes);
      const video = document.createElement("video");
      video.muted = true; video.playsInline = true; video.srcObject = stream;
      await video.play();
      await espera(700); // deixa a imagem estabilizar
      const blob = await quadroDoVideo(video);
      pararTudo(stream); stream = null;
      if (!blob) throw new Error("sem imagem");
      K.analisarArquivo(new File([blob], "tela.png", { type: "image/png" }));
    } catch (e) {
      pararTudo(stream);
      if (e && e.name === "NotAllowedError") return; // a pessoa cancelou
      K.toast && K.toast("Não consegui ler a tela. Tente de novo ou use um print.");
    }
  }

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
      const blob = await quadroDoVideo(video); fecharCamera();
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

  K.capturar = { tela, camera, podeTela, podeCamera, fecharCamera };
})(window.ISCA = window.ISCA || {});
