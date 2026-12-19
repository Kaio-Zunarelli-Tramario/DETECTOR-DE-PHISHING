/* ISCA · Ler da tela e escanear com a câmera (sem extensão)
   - Ler da tela: você compartilha a janela do e-mail, vê a prévia, abre o e-mail com calma e
     clica em "Analisar agora": só então o ISCA tira UMA foto, para de compartilhar e lê aqui mesmo.
   - Câmera: aponte para o boleto. Se o navegador sabe ler código de barras (Chrome/Edge no
     Android e em alguns computadores), o ISCA lê o código direto; senão, use "Tirar foto".
   Nada é gravado nem enviado: a imagem só passa pela leitura local e é descartada. */
(function (K) {
  "use strict";
  const $ = id => document.getElementById(id);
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
  // A janela compartilhada aparece ao vivo numa prévia. Você abre o e-mail com calma e só quando
  // clicar em "Analisar agora" o ISCA tira a foto. Dá para analisar várias vezes; "Parar" desliga.
  let telaStream = null;
  async function tela() {
    if (!podeTela()) { K.toast && K.toast("Este navegador não deixa ler a tela. Use um print (Ctrl+V)."); return; }
    fecharTela();
    try {
      const opcoes = { video: { displaySurface: "window" }, audio: false, selfBrowserSurface: "exclude", preferCurrentTab: false };
      telaStream = await navigator.mediaDevices.getDisplayMedia(opcoes);
    } catch (e) {
      telaStream = null;
      if (e && e.name === "NotAllowedError") return; // a pessoa cancelou
      K.toast && K.toast("Não consegui ler a tela. Tente de novo ou use um print."); return;
    }
    const el = document.createElement("div");
    el.id = "tela"; el.className = "cam-bg"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Ler da tela");
    el.innerHTML = `
      <div class="cam cam-tela">
        <button class="vovo-x cam-x" type="button" aria-label="Parar de compartilhar"><i data-lucide="x" class="i"></i></button>
        <h2>Ler da tela</h2>
        <p class="cam-dica">Abra o e-mail na janela compartilhada. Quando ele estiver aparecendo aqui, clique em <b>Analisar agora</b>. Nada é gravado: só a imagem desse momento é lida, aqui no computador.</p>
        <div class="cam-vid"><video playsinline muted></video></div>
        <p class="cam-status" role="status">Compartilhando. Abra o e-mail e volte aqui.</p>
        <div class="cam-acoes"><button class="btn primary cam-foto" type="button"><i data-lucide="scan-search" class="i"></i>Analisar agora</button><button class="btn cam-parar" type="button"><i data-lucide="square" class="i"></i>Parar de compartilhar</button></div>
      </div>`;
    document.body.appendChild(el);
    if (window.lucide) window.lucide.createIcons();
    const video = el.querySelector("video");
    video.srcObject = telaStream;
    try { await video.play(); } catch (e) { /* segue: o quadro chega em seguida */ }
    // Se a pessoa parar pelo aviso do navegador, fecha a janela também
    telaStream.getVideoTracks().forEach(t => t.addEventListener("ended", fecharTela));
    el.addEventListener("click", e => { if (e.target.closest(".cam-x, .cam-parar")) fecharTela(); });
    el.addEventListener("keydown", e => { if (e.key === "Escape") fecharTela(); });
    el.querySelector(".cam-foto").addEventListener("click", async () => {
      if (!video.videoWidth) { el.querySelector(".cam-status").textContent = "A imagem ainda não chegou. Espere um instante e clique de novo."; return; }
      const blob = await quadroDoVideo(video);
      fecharTela(); // desliga o compartilhamento assim que a foto é tirada
      if (blob) K.analisarArquivo(new File([blob], "tela.png", { type: "image/png" }));
    });
    el.querySelector(".cam-foto").focus();
  }
  function fecharTela() { pararTudo(telaStream); telaStream = null; const el = $("tela"); if (el) el.remove(); }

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

  K.capturar = { tela, camera, podeTela, podeCamera, fecharCamera, fecharTela };
})(window.ISCA = window.ISCA || {});
