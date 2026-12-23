/* ISCA · primeira coisa que roda: liga a animação de abertura (arquivo separado para a CSP não precisar aceitar script solto na página) */
// Tema: sempre abre no Mar profundo (escuro). Águas rasas só se você trocar nas configurações (não é salvo).
// Abertura: o site se monta ao abrir (não toca nos prints automáticos ?shot=1)
if (!/[?&]shot=1/.test(location.search)) document.documentElement.classList.add("abrindo");
