/* ISCA · primeira coisa que roda: liga a animação de abertura (arquivo separado para a CSP não precisar aceitar script solto na página) */
// Tema: sempre abre no Mar profundo (escuro). Águas rasas só se você trocar nas configurações (não é salvo).
// Abertura: o site se monta ao abrir (não toca nos prints automáticos ?shot=1)
const emMoldura = window.top !== window.self;
if (!emMoldura && !/[?&]shot=1/.test(location.search)) document.documentElement.classList.add("abrindo");
// Dentro de outra página, um site poderia pôr algo por cima e fazer a pessoa clicar no ISCA sem ver.
// Página estática não consegue proibir isso (depende do cabeçalho da hospedagem); aqui o app se esconde e dá o link direto.
if (emMoldura) {
  document.documentElement.classList.add("emoldurado");
  document.addEventListener("DOMContentLoaded", () => {
    const d = document.createElement("div"), p = document.createElement("p"), a = document.createElement("a");
    d.className = "moldura"; p.textContent = "Por segurança, o ISCA não funciona dentro de outra página.";
    a.textContent = "Abra o ISCA direto"; a.href = location.origin + location.pathname; a.target = "_blank"; a.rel = "noopener noreferrer";
    d.append(p, a); document.body.appendChild(d);
  });
}
