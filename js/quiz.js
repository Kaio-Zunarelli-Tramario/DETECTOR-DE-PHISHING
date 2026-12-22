/* =====================================================================
   ISCA — "Treine o olho": quiz rápido na tela da Academia
   5 mensagens curtas por rodada, sorteadas; a pessoa decide "É golpe" ou "É legítimo"
   e vê na hora se acertou e qual detalhe entregava (ou inocentava) a mensagem.
   Não pede nome, não dá certificado e não salva nada. Tudo é fictício.
   Formato: { id, golpe, canal, de, texto (com [[trecho que decide]]), porque }
   ===================================================================== */
(function (K) {
  "use strict";
  const Q = (K.quiz = {});
  Q.POR_RODADA = 5;
  Q.CASOS = [
    { id: "entrega", golpe: true, canal: "SMS", de: "+55 11 90000-0000", texto: "Sua encomenda está retida. Pague a taxa de R$ 12,90 em [[rastreio-entrega.example/taxa]] para liberar.", porque: "O link não é da transportadora, e cobrança de taxa por SMS é isca clássica. Consulte o código no app ou no site oficial." },
    { id: "parente", golpe: true, canal: "WhatsApp", de: "Número desconhecido", texto: "Oi, mãe! Troquei de número, salva esse. [[Você consegue fazer um Pix pra mim agora?]] Depois eu explico.", porque: "Número novo com pedido de dinheiro e pressa. Ligue para o número antigo antes de qualquer Pix." },
    { id: "central", golpe: true, canal: "Ligação", de: "“Central de segurança” do banco", texto: "Detectamos uma invasão na sua conta. Para proteger o saldo, [[transfira tudo para a conta segura]] que vou informar.", porque: "“Conta segura” não existe. Banco nenhum pede transferência para proteger dinheiro: desligue e ligue você." },
    { id: "clickfix", golpe: true, canal: "Site", de: "Página de “verificação”", texto: "Prove que você é humano: [[aperte Windows + R, cole com Ctrl + V e tecle Enter]].", porque: "É o golpe ClickFix: o que você cola é um comando que instala vírus. Verificação de verdade nunca pede isso." },
    { id: "senha", golpe: true, canal: "E-mail", de: "Suporte TI <suporte@empresa-acesso.example>", texto: "Sua senha vence em 1 hora. [[Responda este e-mail com a senha atual]] para não perder o acesso.", porque: "Nenhuma equipe de TI precisa da sua senha. O prazo curto serve para você não pensar." },
    { id: "codigo-pedido", golpe: true, canal: "WhatsApp", de: "“Suporte” do aplicativo", texto: "Para confirmar seu cadastro, [[me mande o código de 6 dígitos]] que acabou de chegar por SMS.", porque: "Com esse código a pessoa toma a sua conta. Código de verificação não se passa para ninguém." },
    { id: "codigo", golpe: false, canal: "SMS", de: "Banco Aurora", texto: "Seu código é 482913. [[Não compartilhe com ninguém]], nem com funcionários do banco.", porque: "Só informa o código que você acabou de pedir. Não tem link nem pede resposta. Se você não pediu, ignore e troque a senha." },
    { id: "compra", golpe: false, canal: "Notificação do app", de: "Banco Aurora", texto: "Compra aprovada: R$ 38,50 em Padaria Sol, cartão final 0000. [[Não reconhece? Bloqueie o cartão aqui no app.]]", porque: "O aviso manda você para dentro do próprio app. Não pede senha, não traz link e não manda ligar para ninguém." },
    { id: "consulta", golpe: false, canal: "WhatsApp", de: "Clínica Bem Viver (número já salvo)", texto: "Olá! Sua consulta é amanhã, às 14h. [[Responda 1 para confirmar ou 2 para remarcar.]]", porque: "Combina com uma consulta que você marcou, vem de um número já salvo e não pede dado nem dinheiro." },
    { id: "reuniao", golpe: false, canal: "E-mail", de: "Marina Alves <marina@suaempresa.example>", texto: "Oi! A reunião de quinta mudou para as 10h, na mesma sala. [[O convite na sua agenda já está atualizado.]]", porque: "Remetente do domínio da própria empresa, assunto esperado e nenhum link, anexo ou pedido estranho." },
    { id: "fatura", golpe: false, canal: "E-mail", de: "Luz do Vale <aviso@luzdovale.example>", texto: "Sua fatura de dezembro fechou. [[Para ver o valor, abra o app ou digite nosso site no navegador.]]", porque: "Não traz link nem boleto: manda você entrar pelo caminho que já conhece. É assim que um aviso deve ser." },
    { id: "alerta", golpe: false, canal: "E-mail", de: "Segurança da Informação <seguranca@suaempresa.example>", texto: "Atenção: circula um golpe que pede a senha por mensagem. [[Nunca informe a sua. Em dúvida, ligue no ramal da TI.]]", porque: "Fala de golpe, mas para avisar. Não pede nada e indica um contato interno que você já conhece." }
  ];

  /* Sorteia uma rodada com pelo menos 2 golpes e 2 legítimos. rnd = função de sorteio (testável). */
  Q._sortear = (rnd, casos) => {
    const mistura = l => { const a = l.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const l = casos || Q.CASOS, g = mistura(l.filter(c => c.golpe)), s = mistura(l.filter(c => !c.golpe));
    const base = g.slice(0, 2).concat(s.slice(0, 2)), resto = mistura(g.slice(2).concat(s.slice(2)));
    return mistura(base.concat(resto.slice(0, Q.POR_RODADA - base.length)));
  };
  Q._final = (n, t) => n === t ? "Olho de lince! Nenhuma passou." : n >= t - 1 ? "Muito bem! Seu olho está afiado." : n >= t / 2 ? "Bom começo. Mais uma rodada ajuda a fixar." : "Tudo bem errar aqui: é para isso que serve o treino.";

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const texto = (t, mostra) => esc(t).replace(/\[\[(.+?)\]\]/g, mostra ? "<mark>$1</mark>" : "$1");

  /* HTML de cada fase (puro, testável em Node). st = { fase, rodada, i, pontos, resp } */
  Q._html = st => {
    if (st.fase === "inicio") return `<div class="olho-txt"><h3 class="ac-q" id="olho-t">Treine o olho</h3><p>Golpe ou legítimo? ${Q.POR_RODADA} mensagens rápidas para testar seu reflexo. Sem nome, sem nota salva.</p></div>
      <button type="button" class="btn primary" data-olho="comecar"><i data-lucide="eye" class="i" aria-hidden="true"></i>Começar o quiz</button>`;
    const n = st.rodada.length;
    if (st.fase === "fim") return `<div class="olho-txt"><h3 class="ac-q" id="olho-t" tabindex="-1">Você acertou ${st.pontos} de ${n}</h3><p>${esc(Q._final(st.pontos, n))}</p></div>
      <div class="olho-bts"><button type="button" class="btn primary" data-olho="comecar"><i data-lucide="rotate-ccw" class="i" aria-hidden="true"></i>Jogar de novo</button><button type="button" class="btn ghost" data-olho="sair">Fechar</button></div>`;
    const c = st.rodada[st.i], feito = st.resp !== null, certo = feito && st.resp === c.golpe;
    const bt = (v, ic, r) => `<button type="button" class="btn olho-op${feito ? (v === c.golpe ? " certa" : st.resp === v ? " errada" : "") : ""}" data-olho="${v ? "golpe" : "legitimo"}"${feito ? " disabled" : ""}><i data-lucide="${ic}" class="i" aria-hidden="true"></i>${r}</button>`;
    return `<div class="olho-jogo"><div class="olho-topo"><h3 class="ac-q" id="olho-t" tabindex="-1">Golpe ou legítimo?</h3><span class="olho-n">${st.i + 1} de ${n}</span></div>
      <div class="olho-msg"><div class="olho-de"><span class="ac-tag">${esc(c.canal)}</span> <b>${esc(c.de)}</b></div><p>${texto(c.texto, feito)}</p></div>
      <div class="olho-bts">${bt(true, "shield-alert", "É golpe")}${bt(false, "badge-check", "É legítimo")}</div>
      <div class="olho-res" role="status">${feito ? `<p class="${certo ? "ok" : "nao"}"><b>${certo ? "Acertou!" : "Não foi dessa vez."}</b> <span>${c.golpe ? "Era golpe." : "Era legítimo."}</span></p><p>${esc(c.porque)}</p>
        <button type="button" class="btn primary" data-olho="proxima">${st.i + 1 < n ? "Próxima" : "Ver resultado"}</button>` : ""}</div></div>`;
  };

  if (typeof document === "undefined" || !document.getElementById) return;
  const caixa = document.getElementById("olho"); if (!caixa) return;
  let st = { fase: "inicio" };
  const desenhar = foco => {
    caixa.innerHTML = Q._html(st); caixa.classList.toggle("jogando", st.fase !== "inicio");
    if (window.lucide) window.lucide.createIcons();
    const f = foco && caixa.querySelector(foco); if (f) f.focus({ preventScroll: true });
  };
  caixa.addEventListener("click", e => {
    const b = e.target.closest("[data-olho]"); if (!b || b.disabled) return;
    const a = b.dataset.olho;
    if (a === "comecar") { st = { fase: "jogo", rodada: Q._sortear(Math.random), i: 0, pontos: 0, resp: null }; desenhar("#olho-t"); }
    else if (a === "sair") { st = { fase: "inicio" }; desenhar('[data-olho="comecar"]'); }
    else if (a === "proxima") { if (st.i + 1 < st.rodada.length) { st.i++; st.resp = null; } else st.fase = "fim"; desenhar("#olho-t"); }
    else if (st.resp === null) { st.resp = a === "golpe"; if (st.resp === st.rodada[st.i].golpe) st.pontos++; desenhar('[data-olho="proxima"]'); }
  });
  desenhar();
})(window.ISCA = window.ISCA || {});
