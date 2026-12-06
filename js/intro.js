/* Abertura do ISCA: a animação é toda em CSS (assets/intro.css), ligada pela classe html.abrindo.
   Aqui só: clique, toque ou tecla pulam, e no fim a classe e as bolhas saem da página. */
(() => {
  const html = document.documentElement, intro = document.getElementById("intro");
  const fim = () => {
    html.classList.remove("abrindo");
    if (intro) intro.remove();
    document.removeEventListener("pointerdown", fim, true);
    document.removeEventListener("keydown", fim, true);
  };
  if (!html.classList.contains("abrindo") || !intro || getComputedStyle(intro).display === "none") { fim(); return; }
  document.addEventListener("pointerdown", fim, true);
  document.addEventListener("keydown", fim, true);
  setTimeout(fim, 2900);
})();
