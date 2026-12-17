/* ISCA — o segredo do fundo do mar (página Sobre).
   Uma concha fechada na areia, no fim da página. Clicou, ela abre, a pérola brilha, a turma aparece
   e sai uma dica secreta. Nada é salvo. */
(function () {
  const btn = document.getElementById("segredo-concha"), painel = document.getElementById("segredo-painel");
  if (!btn || !painel) return;
  const DICAS = [
    "Golpista tem pressa; você não precisa ter. Toda mensagem que diz “só hoje” pode esperar cinco minutos de conferência.",
    "Combine com a família uma palavra-código. Se alguém pedir Pix “de um número novo”, peça a palavra.",
    "O endereço verdadeiro de um site é o que vem logo antes do .com.br. O resto pode ser enfeite de golpista.",
    "Banco nenhum precisa da sua senha para “cancelar uma compra”. Quem pede senha não é o banco.",
    "Ligou dizendo ser do banco? Desligue e ligue você mesmo, de outro telefone, para o número do verso do cartão.",
    "Código que chega por SMS é como a chave da sua casa: não se entrega para ninguém, nem para “o suporte”.",
    "Prêmio de sorteio que você não lembra de ter entrado não existe. Frete “simbólico” é a isca.",
    "QR Code colado por cima de outro, no estacionamento ou no restaurante, merece desconfiança antes do Pix."
  ];
  let k = Math.floor(Math.random() * DICAS.length);
  const dica = document.getElementById("segredo-dica"), outra = document.getElementById("segredo-outra");
  const mostrar = () => { dica.textContent = "Dica secreta: " + DICAS[k % DICAS.length]; };
  btn.addEventListener("click", () => {
    const abre = painel.hidden;
    painel.hidden = !abre; btn.classList.toggle("aberta", abre); btn.setAttribute("aria-expanded", String(abre));
    if (abre) {
      mostrar();
      const box = document.getElementById("segredo");
      for (let n = 0; n < 14; n++) { const b = document.createElement("i"); b.className = "segredo-bolha"; b.style.left = (40 + Math.random() * 20) + "%"; b.style.setProperty("--d", (Math.random() * 0.6) + "s"); b.style.setProperty("--s", (6 + Math.random() * 12) + "px"); b.style.setProperty("--x", (Math.random() * 160 - 80) + "px"); box.appendChild(b); setTimeout(() => b.remove(), 2600); }
      setTimeout(() => painel.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "nearest" }), 200);
    }
  });
  if (outra) outra.addEventListener("click", () => { k++; mostrar(); });
})();
