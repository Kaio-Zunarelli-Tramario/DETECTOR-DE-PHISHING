/* Abertura do ISCA: a animação é toda em CSS (assets/intro.css).
   Aqui só: clique, toque ou tecla pulam a abertura, e o elemento sai da página quando termina. */
(() => {
  const intro = document.getElementById("intro");
  if (!intro) return;
  const tirar = () => intro.remove();
  if (getComputedStyle(intro).display === "none") { tirar(); return; }
  const pular = () => { intro.classList.add("pular"); setTimeout(tirar, 260); };
  intro.addEventListener("click", pular);
  document.addEventListener("keydown", function k() { document.removeEventListener("keydown", k); if (intro.isConnected) pular(); });
  intro.addEventListener("animationend", e => { if (e.target === intro && /intro-(mergulha|some)/.test(e.animationName)) tirar(); });
  setTimeout(tirar, 3200); // garantia
})();
