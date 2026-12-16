/* =====================================================================
   ISCA — Academia ISCA, módulo 2: SMS e ligação
   A tela de um celular (SMS e mensageiro) e o roteiro de uma ligação.
   Tudo inventado: pessoas, números, empresas e endereços (.example).
   Marcas só como nomes genéricos (Banco Aurora, Correio Veloz, Loja Vitrine,
   Papo, o mensageiro fictício). O esquema das variantes e o ctx da cena
   estão no topo de js/academia.js.

   Cena "celular": { tipo: "celular", app: "sms" | "papo" | "rótulo livre",
                     contato, numero?, aviso?, hora?, rotulo?,
                     msgs: [{ de: "ele" | "eu", texto, hora?, dia? }],
                     extra?: { titulo, linhas: [..] } }   (ex.: a tela de confirmação do Pix)
   Cena "ligacao": { tipo: "ligacao", identificador, numero?, estado?, duracao?, rotulo?,
                     falas: [{ quem: "Atendente" | "Você" | …, texto }] }
   contato, numero, aviso, msgs[].texto, extra.linhas, identificador e falas[].texto
   passam por ctx.texto: podem ter {{id}} de trecho (grifar) ou de link (inspecionar).
   Um "link" serve também para inspecionar o remetente ou o identificador de chamada:
   o href vira o detalhe mostrado na barra, com o rótulo de cena.rotulo.
   ===================================================================== */
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const A = G.ISCA && G.ISCA.academia;
  if (!A) return;

  const APPS = { sms: "Mensagens (SMS)", papo: "Papo" };
  const inicial = s => { const m = String(s || "").match(/[A-Za-zÀ-ÿ]/); return m ? m[0].toUpperCase() : "#"; };
  /* Mesmo pedido para todo grifar (o legítimo não pode ser entregue pelo enunciado) */
  const GRIFAR = "Esta mensagem acabou de chegar no seu celular. Marque os trechos que fazem você desconfiar. Se nada for suspeito, confira sem marcar.";

  /* Tela do celular: barra de cima, contato, balões (recebidos à esquerda, enviados à direita, com "Você") */
  A.registrarCena("celular", (c, ctx) => {
    const e = ctx.esc, app = APPS[c.app] || c.app || APPS.sms, sms = !c.app || c.app === "sms";
    const msgs = (c.msgs || []).map(m => {
      const dia = m.dia ? `<li class="ac-dia"><span>${e(m.dia)}</span></li>` : "";
      const eu = m.de === "eu";
      return dia + `<li class="ac-bolha ${eu ? "eu" : "ele"}"><span class="ac-sr">${eu ? "Você enviou" : "Recebida"}${m.hora ? ", " + e(m.hora) : ""}: </span><p>${ctx.texto(m.texto)}</p><small aria-hidden="true">${eu ? "Você · " : ""}${e(m.hora || "")}</small></li>`;
    }).join("");
    const extra = c.extra ? `<figure class="ac-fone-extra"><figcaption>${e(c.extra.titulo)}</figcaption><ul role="list">${(c.extra.linhas || []).map(l => `<li>${ctx.texto(l)}</li>`).join("")}</ul></figure>` : "";
    return `<div class="ac-fone ${sms ? "sms" : "chat"}" role="group" aria-label="Celular fictício: conversa em ${e(app)}">
      <div class="ac-fone-barra" aria-hidden="true"><span>${e(c.hora || "09:41")}</span><span>4G ▮▮▮</span></div>
      <div class="ac-fone-topo">
        <span class="ac-fone-av" aria-hidden="true">${e(inicial(ctx.plano(c.contato)))}</span>
        <div class="ac-fone-quem"><p class="ac-fone-nome">${ctx.texto(c.contato)}</p>${c.numero ? `<p class="ac-fone-num">${ctx.texto(c.numero)}</p>` : ""}</div>
        <span class="ac-fone-app">${e(app)}</span>
      </div>
      ${c.aviso ? `<p class="ac-fone-aviso">${ctx.texto(c.aviso)}</p>` : ""}
      <ol class="ac-bolhas" role="list" aria-label="Mensagens da conversa">${msgs}</ol>
      ${extra}
      ${ctx.status(c.rotulo || "Destino real", "toque e segure (aqui: toque ou use Tab) num link")}
      <div class="ac-fone-digitar" aria-hidden="true"><span>Mensagem</span></div>
    </div>`;
  });

  /* Ligação: a tela da chamada (quem aparece como chamador) e o roteiro, fala por fala */
  A.registrarCena("ligacao", (c, ctx) => {
    const e = ctx.esc;
    return `<div class="ac-lig" role="group" aria-label="Ligação fictícia">
      <div class="ac-lig-tela">
        <p class="ac-lig-estado">${e(c.estado || "Chamada recebida")}${c.duracao ? ` · ${e(c.duracao)}` : ""}</p>
        <span class="ac-lig-av" aria-hidden="true">${e(inicial(ctx.plano(c.identificador)))}</span>
        <p class="ac-lig-nome">${ctx.texto(c.identificador)}</p>
        ${c.numero ? `<p class="ac-lig-num">${ctx.texto(c.numero)}</p>` : ""}
        <p class="ac-lig-bts" aria-hidden="true"><span>Mudo</span><span>Teclado</span><span class="fim">Encerrar</span></p>
      </div>
      <div class="ac-lig-roteiro">
        <p class="ac-lig-tit">O que foi dito na ligação</p>
        <ol class="ac-turnos" role="list">${(c.falas || []).map(f => `<li class="ac-turno ${f.quem === "Você" ? "eu" : "ele"}"><b>${e(f.quem)}:</b> ${ctx.texto(f.texto)}</li>`).join("")}</ol>
      </div>
      ${ctx.status(c.rotulo || "Detalhe", "toque ou use Tab no nome de quem liga")}
    </div>`;
  });

  /* ------------------------- Posição 1: grifar ------------------------- */
  const grifar = [
    { id: "celular-grifar-entrega", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "celular", app: "sms", contexto: "Você comprou na Loja Vitrine (lojavitrine.example) e espera a entrega esta semana.", contato: "{{e0}}", hora: "10:23",
        msgs: [
          { de: "ele", hora: "10:22", texto: "{{e1}}: o pedido {{e2}} da {{e3}} está parado na nossa base. {{e4}} {{e5}}: {{e6}}" },
          { de: "ele", hora: "10:22", texto: "{{e7}}" }
        ] },
      trechos: [
        { id: "e0", texto: "+55 11 94821-0773", suspeito: true, porque: "Aviso de empresa costuma chegar por número curto ou pelo app dela. Este é um celular comum, que qualquer pessoa tem. Mas atenção: remetente também se falsifica, então número curto sozinho não provaria nada." },
        { id: "e1", texto: "Correio Veloz", suspeito: false, porque: "O nome da empresa no começo do SMS é normal, e qualquer um pode escrever. Não pesa para nenhum lado." },
        { id: "e2", texto: ["CV-48213", "CV-77104"], suspeito: false, porque: "Número de pedido é detalhe comum em aviso de entrega." },
        { id: "e3", texto: "lojavitrine.example", suspeito: false, porque: "É mesmo a loja onde você comprou. Golpistas mandam o mesmo SMS para muita gente e às vezes acertam a loja: citar a compra não é o sinal." },
        { id: "e4", texto: ["Falta pagar a taxa de reentrega de R$ 3,90.", "Há uma taxa de liberação de R$ 5,49 em aberto."], suspeito: true, porque: "Taxa pequena e inesperada é a isca clássica: parece barata demais para dar trabalho, e o golpe quer o seu cartão ou o seu Pix." },
        { id: "e5", texto: ["Pague via Pix até hoje, 23h59", "Regularize em até 2 horas"], suspeito: true, porque: "Prazo curto para você pagar sem conferir." },
        { id: "e6", texto: "correioveloz.taxa-envio.example/pagar", suspeito: true, porque: "Lido da direita para a esquerda, o dono do endereço é taxa-envio.example, e não correioveloz.example. O nome da empresa no começo é só enfeite." },
        { id: "e7", texto: ["Entregas de hoje: das 8h às 18h.", "Horário das entregas hoje: 8h às 18h."], suspeito: false, porque: "Horário de entrega é informação comum. \"Hoje\" aqui é só a data." }
      ],
      porque: "Remetente de celular comum, uma taxinha surpresa, prazo curto e um link cujo dono é taxa-envio.example: é o golpe da entrega taxada. O nome da transportadora, o número do pedido, a loja onde você comprou e o horário de entrega aparecem em avisos reais também.",
      dica: "Acompanhe a entrega pelo app ou site da loja onde você comprou, digitando o endereço. Transportadora não cobra taxa surpresa por link de SMS; se houver algo a pagar, vai aparecer lá dentro." },

    { id: "celular-grifar-banco", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "celular", app: "sms", contexto: "Os avisos de compra do Banco Aurora chegam nesta conversa. O site oficial do banco é bancoaurora.example.", contato: "Banco Aurora", hora: "07:52",
        msgs: [
          { dia: "Ontem", de: "ele", hora: "18:03", texto: "{{b1}}" },
          { dia: "Hoje", de: "ele", hora: "07:51", texto: "Banco Aurora: {{b2}}. {{b3}}, {{b4}} {{b5}}.\n{{b6}}" }
        ] },
      trechos: [
        { id: "b1", texto: ["Banco Aurora: compra aprovada de R$ 42,10 na PADARIA SOL, cartão final 4821.", "Banco Aurora: compra de R$ 18,50 no MERCADO BOM, cartão final 4821."], suspeito: false, porque: "Aviso antigo e comum. Mas repare: golpistas conseguem fazer o SMS falso cair na MESMA conversa dos avisos verdadeiros, porque o nome do remetente pode ser falsificado. Estar aqui não prova nada." },
        { id: "b2", texto: ["identificamos uma compra de R$ 2.389,00 no seu cartão", "um Pix de R$ 1.870,00 foi agendado na sua conta"], suspeito: true, porque: "Um valor alto que você não reconhece dá susto, e o susto é para você agir correndo." },
        { id: "b3", texto: ["Se não foi você", "Caso não reconheça"], suspeito: false, porque: "Frase comum em alerta de verdade também. Sozinha, não diz nada." },
        { id: "b4", texto: ["cancele em bancoaurora.cancelar-compra.example", "acesse bancoaurora.seguranca-app.example"], suspeito: true, porque: "Lido da direita para a esquerda, o endereço termina em outro domínio (cancelar-compra.example ou seguranca-app.example), e não em bancoaurora.example." },
        { id: "b5", texto: ["e confirme sua senha e o token", "e informe seus dados e a senha do cartão"], suspeito: true, porque: "Banco não pede senha nem token por SMS ou por link. Quem pede é golpista." },
        { id: "b6", texto: ["Proteja sua senha: não a mostre a ninguém.", "Dica: ative os avisos de compra no app."], suspeito: false, porque: "Conselho de segurança comum, que não pede nada. Golpistas copiam essas frases para parecer o banco; o pedido está em outro trecho." }
      ],
      porque: "O susto com um valor alto, o endereço de outro dono e o pedido de senha e token entregam o golpe. Estar na mesma conversa dos avisos antigos não prova nada: o nome de quem manda SMS pode ser falsificado. O aviso antigo, o \"se não foi você\" e o conselho de segurança aparecem em mensagens reais também.",
      dica: "Recebeu alerta de compra? Não use o link do SMS. Abra o app do banco você mesmo ou ligue para o número do verso do cartão: se a compra existir, ela está lá." },

    { id: "celular-grifar-parente", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "celular", app: "papo", contexto: "Sua filha Júlia está viajando a trabalho. O número dela está salvo nos seus contatos.", contato: "+55 21 98714-3302", aviso: "Número fora dos seus contatos", hora: "09:13",
        msgs: [
          { de: "ele", hora: "09:02", texto: "{{f0}} {{f1}}" },
          { de: "ele", hora: "09:02", texto: "{{f2}} {{f8}}" },
          { de: "eu", hora: "09:10", texto: "Oi, filha! Tudo bem?" },
          { de: "ele", hora: "09:11", texto: "{{f3}}, {{f4}}" },
          { de: "ele", hora: "09:11", texto: "{{f5}}\n{{f6}}" },
          { de: "ele", hora: "09:12", texto: "{{f7}}" }
        ] },
      trechos: [
        { id: "f0", texto: ["Bom dia! 🌞", "Oiii! ☀️"], suspeito: false, porque: "Cumprimento comum. Não diz nada." },
        { id: "f1", texto: ["É a Júlia, troquei de número. Salva esse aqui!", "Mãe, é a Júlia. Esse é meu número novo, pode salvar"], suspeito: true, porque: "Troca de número com pedido para salvar o novo é a abertura clássica do golpe do falso parente. Confira ligando para o número antigo, que está nos seus contatos." },
        { id: "f2", texto: ["Hoje cedo a reunião foi ótima.", "A viagem tá boa, hoje tem reunião cedo."], suspeito: false, porque: "Conversa do dia a dia. Golpistas às vezes usam detalhes tirados das redes, mas este trecho não pede nada e não é o sinal." },
        { id: "f8", texto: "Saudade de você! ❤️", suspeito: false, porque: "Carinho é comum entre família. Sozinho, não pesa para nenhum lado." },
        { id: "f3", texto: ["Preciso de um favor urgente", "Me ajuda agora, é urgente"], suspeito: true, porque: "Pressa logo depois da troca de número: é para você não parar para conferir." },
        { id: "f4", texto: ["paga um boleto de R$ 1.350 pra mim? Amanhã te devolvo", "faz um Pix de R$ 980 pra mim? Amanhã devolvo"], suspeito: true, porque: "Pedido de dinheiro pelo número novo é o objetivo do golpe." },
        { id: "f5", texto: ["Chave Pix: 31.442.118/0001-07", "Chave Pix: pagamentos.rm@caixa-livre.example"], suspeito: true, porque: "A chave não é da Júlia: o nome que aparecer na hora de pagar vai ser de outra pessoa ou empresa." },
        { id: "f6", texto: ["(é a conta de um amigo, a minha tá bloqueada)", "(é de uma colega, o app do meu banco travou)"], suspeito: true, porque: "Conta no nome de outra pessoa, com desculpa pronta: sinal forte de golpe." },
        { id: "f7", texto: ["Não dá pra ligar agora, o microfone tá ruim", "Agora não consigo atender ligação, tô numa reunião"], suspeito: true, porque: "Fugir de ligação de voz é para você não perceber que não é ela." }
      ],
      porque: "Número novo, pressa, pedido de dinheiro numa conta de outra pessoa e desculpa para não falar por voz: é o golpe do falso parente. O cumprimento, o carinho e a conversa do dia a dia aparecem em mensagens reais também e não contam.",
      dica: "Antes de qualquer Pix, ligue para o número antigo que está nos seus contatos, ou faça uma pergunta que só a pessoa saberia. Vale combinar uma palavra-senha com a família." },

    { id: "celular-grifar-legitimo-codigo", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "celular", app: "sms", contexto: "Agora mesmo você pediu para entrar no app do Banco Aurora num celular novo. O site oficial do banco diz que os códigos chegam pelo número curto 29043.", contato: "{{g0}}", hora: "14:02",
        msgs: [{ de: "ele", hora: "14:02", texto: "{{g1}}: {{g2}} é o seu código para {{g3}}. {{g4}}\n{{g5}}" }] },
      trechos: [
        { id: "g0", texto: "29043", suspeito: false, porque: "É o número curto que o banco informa no site oficial. Remetente pode ser imitado, então o que tranquiliza de verdade é você ter acabado de pedir este código." },
        { id: "g1", texto: "Banco Aurora", suspeito: false, porque: "O nome do banco no começo é normal. Sozinho, não prova nada." },
        { id: "g2", texto: ["482913", "730518"], suspeito: false, porque: "É o código que você pediu. Ele serve para digitar no app que VOCÊ abriu, e só nele." },
        { id: "g3", texto: ["entrar no app em um novo aparelho", "liberar o app no celular novo"], suspeito: false, porque: "Bate com o que você acabou de fazer." },
        { id: "g4", texto: ["Ele vale por 5 minutos.", "Válido por 10 minutos."], suspeito: false, porque: "Código tem validade curta por segurança. Não é pressa para você fazer nada além do que já estava fazendo." },
        { id: "g5", texto: ["Não passe este código a ninguém, nem a funcionários do banco.", "O banco não pede este código por ligação ou mensagem."], suspeito: false, porque: "Aviso de segurança comum em código de verdade." }
      ],
      porque: "Você pediu o código, ele chegou do número que o banco informa e traz só o código e o aviso para não passar adiante, sem link e sem pedido. É legítimo. O perigo do código é outro: alguém ligar ou escrever pedindo que você o repasse.",
      dica: "Código que você pediu: digite só no app ou site que você mesmo abriu. Código que você NÃO pediu: não passe a ninguém e troque a senha da conta, porque alguém pode estar tentando entrar." }
  ];

  /* ------------------------- Posição 2: inspecionar ------------------------- */
  const TOQUE = "No celular não dá para passar o mouse: toque e segure o link (aqui, toque ou use Tab) para ver o destino real na barra de baixo.";
  const inspecionar = [
    { id: "celular-inspecionar-link-curto", tipo: "inspecionar", titulo: "Inspecione o link", enunciado: TOQUE,
      cena: { tipo: "celular", app: "sms", contexto: "O site oficial do Banco Aurora é bancoaurora.example.", contato: "Banco Aurora", hora: "08:16",
        msgs: [
          { dia: "Ontem", de: "ele", hora: "19:40", texto: "Banco Aurora: compra de R$ 89,90 na FARMÁCIA BEM, cartão final 4821." },
          { dia: "Hoje", de: "ele", hora: "08:15", texto: "Banco Aurora: seu acesso ao app será suspenso hoje. Atualize seu cadastro: {{k1}}" }
        ] },
      links: [{ id: "k1", texto: "aurora.link.example/a7Kp2", href: "https://bancoaurora.acesso-cadastro.example/login" }],
      pergunta: "Para onde o link leva de verdade?",
      opcoes: [
        { id: "a", texto: "Para acesso-cadastro.example, já que o dono é quem vem no fim do endereço", certa: true, porque: "Isso. O encurtador escondia o destino; lido da direita para a esquerda, o dono é acesso-cadastro.example." },
        { id: "b", texto: "Para o Banco Aurora, porque o endereço real começa com bancoaurora", porque: "O começo não manda nada. \"bancoaurora\" ali é só um pedaço do nome; o dono é o que vem no fim: acesso-cadastro.example." },
        { id: "c", texto: "Para o banco: o SMS caiu na mesma conversa dos avisos dele", porque: "O nome de quem manda SMS pode ser falsificado, e aí a mensagem falsa cai junto das verdadeiras. A conversa não prova nada; o destino real, sim." },
        { id: "d", texto: "Para um encurtador do banco que abre o app oficial e atualiza o cadastro", porque: "O destino real não é o app nem bancoaurora.example: é uma página de login em acesso-cadastro.example." }
      ],
      revelar: "Destino real: https://bancoaurora.acesso-cadastro.example/login → domínio de verdade: acesso-cadastro.example. O oficial é bancoaurora.example.",
      porque: "O link encurtado escondia o destino. Inspecionado, ele termina em acesso-cadastro.example, que é outro dono. Estar na mesma conversa dos avisos verdadeiros não prova nada: o nome do remetente de SMS pode ser falsificado.",
      dica: "No celular, toque e segure o link para ver o endereço sem abrir. Melhor ainda: não use link de SMS do banco; abra o app você mesmo." },

    { id: "celular-inspecionar-remetente", tipo: "inspecionar", titulo: "Inspecione o remetente",
      enunciado: "Toque (ou use Tab) no remetente e no telefone da mensagem para ver os detalhes na barra de baixo.",
      cena: { tipo: "celular", app: "sms", rotulo: "Detalhes", contexto: "O site oficial do Banco Aurora diz que os SMS dele chegam pelo número curto 29043. O número do verso do seu cartão é 0800 555 0101.", contato: "{{q1}}", hora: "11:48",
        msgs: [{ de: "ele", hora: "11:47", texto: "BANCO AURORA: seu Pix de R$ 1.200,00 foi retido por suspeita de fraude. Para liberar, ligue já para a central: {{q2}}" }] },
      links: [
        { id: "q1", texto: "+55 11 97320-4418", href: "remetente com número de celular comum, não o 29043 do banco. E lembre: nome ou número de quem manda SMS também pode ser falsificado." },
        { id: "q2", texto: "0800 555 0199", href: "telefone que veio dentro da mensagem. Não é o 0800 555 0101 do verso do seu cartão." }
      ],
      pergunta: "O que a inspeção mostra?",
      opcoes: [
        { id: "a", texto: "Que veio de um celular comum, com um telefone que não é o do cartão", certa: true, porque: "Isso. E mesmo que aparecesse 29043, isso também se imita. O número para falar com o banco é o do verso do cartão." },
        { id: "b", texto: "Que é do banco: a mensagem começa com BANCO AURORA e cita meu Pix", porque: "Qualquer um escreve o nome do banco. E o Pix \"retido\" é só a isca para você ligar." },
        { id: "c", texto: "Que dá para ligar, já que 0800 é uma linha gratuita de empresa", porque: "Golpistas também contratam 0800. O que vale é o número do verso do cartão, e este não é." },
        { id: "d", texto: "Que é golpe por vir de celular; se viesse do 29043, eu ligaria para esse 0800", porque: "O remetente 29043 também pode ser falsificado. Telefone que vem dentro da mensagem não serve para confirmar nada, venha de onde vier." }
      ],
      revelar: "Remetente: +55 11 97320-4418 (celular comum, não o 29043). Telefone do SMS: 0800 555 0199. Número do verso do cartão: 0800 555 0101.",
      porque: "O SMS veio de um celular comum e manda ligar para um número que não é o do cartão. Mas o ponto principal: mesmo se aparecesse 29043 ou \"Banco Aurora\", isso também se falsifica. Telefone que vem dentro da mensagem não serve para confirmar nada.",
      dica: "Para falar com o banco, use só o número do verso do cartão ou o app. Remetente de SMS e número de quem liga podem ser imitados." },

    { id: "celular-inspecionar-legitimo-entrega", tipo: "inspecionar", titulo: "Inspecione o link", enunciado: TOQUE,
      cena: { tipo: "celular", app: "sms", contexto: "Você comprou na Loja Vitrine. O app da loja diz que a entrega é da Correio Veloz, e o site oficial dela é correioveloz.example.", contato: "28150", hora: "08:06",
        msgs: [{ de: "ele", hora: "08:05", texto: "Correio Veloz: o pedido CV-55120 da Loja Vitrine saiu para entrega e chega hoje até 18h. Não há nada a pagar. Acompanhe: {{h1}}" }] },
      links: [{ id: "h1", texto: "rastreio.correioveloz.example/CV55120", href: "https://rastreio.correioveloz.example/CV55120" }],
      pergunta: "O que a inspeção mostra?",
      opcoes: [
        { id: "a", texto: "Que leva a correioveloz.example, o site oficial, e o SMS não pede nada", certa: true, porque: "Isso. Lido da direita para a esquerda: example, correioveloz (o oficial que você conhece pelo app da loja); \"rastreio\" é só uma parte do mesmo site." },
        { id: "b", texto: "Que é golpe: aviso de entrega com link por SMS costuma ser falso, então apago", porque: "Muitos são, mas não este: o destino é o site oficial que você já conhecia e nada é cobrado. Desconfiar de tudo também atrapalha." },
        { id: "c", texto: "Que é confiável: veio de número curto, que golpista não consegue usar", porque: "Remetente de SMS pode ser falsificado, número curto também. O que mostrou que está tudo bem foi o destino real bater com o oficial e não haver cobrança." },
        { id: "d", texto: "Que só abrindo o link e vendo a página dá para saber se ela cobra", porque: "Não precisa abrir: o destino real aparece ao tocar e segurar, e o próprio SMS diz que não há nada a pagar." }
      ],
      revelar: "Destino real: https://rastreio.correioveloz.example/CV55120 → domínio de verdade: correioveloz.example, igual ao site oficial que o app da loja mostra.",
      porque: "O link termina no site oficial que você já conhecia pelo app da loja, a entrega bate com a sua compra e nada é pedido: é um aviso legítimo. O número curto ajuda pouco (remetente se imita); o que vale é o destino real bater com o oficial e não haver cobrança.",
      dica: "Nem todo SMS é golpe. Se o destino é o oficial que você conhece e nada é cobrado, tudo bem. Mesmo assim, acompanhar pelo app da loja é um hábito que nunca falha." },

    { id: "celular-inspecionar-identificador", tipo: "inspecionar", titulo: "Inspecione quem liga",
      enunciado: "Leia a ligação. Toque (ou use Tab) no nome de quem liga para ver o detalhe na barra de baixo e responda.",
      cena: { tipo: "ligacao", rotulo: "Identificador de chamada", contexto: "O número do verso do seu cartão do Banco Aurora é 0800 555 0101.", identificador: "{{c1}}", numero: "0800 555 0101", duracao: "01:32",
        falas: [
          { quem: "Atendente", texto: "Boa tarde! Aqui é da central de segurança do Banco Aurora. Falo com a senhora Marina?" },
          { quem: "Você", texto: "Sim, sou eu." },
          { quem: "Atendente", texto: "Identificamos uma compra de R$ 3.200,00 no seu cartão final 4821. Foi a senhora?" },
          { quem: "Você", texto: "Não fui eu!" },
          { quem: "Atendente", texto: "Fique tranquila, vou cancelar. Veja que estou ligando do número do verso do seu cartão. Para confirmar, digite a senha do cartão no teclado do telefone." }
        ] },
      links: [{ id: "c1", texto: "Banco Aurora", href: "o nome e o número na tela são enviados por quem liga. Golpistas conseguem fazer aparecer o número verdadeiro do banco." }],
      pergunta: "A tela mostra o número do verso do cartão. O que isso prova?",
      opcoes: [
        { id: "a", texto: "Nada sobre quem liga, porque o número na tela pode ser imitado", certa: true, porque: "Isso. O identificador de chamada se falsifica. E o pedido de senha do cartão já entrega o golpe." },
        { id: "b", texto: "Que é o banco, já que é o mesmo número que está no verso do cartão", porque: "O número que aparece é enviado por quem liga e pode ser imitado. Ligar PARA o verso do cartão é seguro; receber uma ligação que mostra esse número não prova nada." },
        { id: "c", texto: "Que é golpe, porque banco de verdade não liga para o cliente", porque: "Bancos ligam, sim. O que entrega este golpe é o pedido de senha; e, na dúvida, você desliga e liga você mesmo." },
        { id: "d", texto: "Que posso seguir, já que o atendente sabia meu nome e o final do cartão", porque: "Nome e final de cartão vazam e se compram. Saber dados seus não prova quem está do outro lado." }
      ],
      revelar: "Identificador de chamada: o nome e o número são informados por quem liga e podem ser falsificados. Banco não pede a senha do cartão por telefone.",
      porque: "O identificador de chamada pode ser falsificado: o golpista faz aparecer \"Banco Aurora\" e até o 0800 verdadeiro. Saber seu nome e o final do cartão também não prova nada, porque dados vazam. E o pedido de senha entrega: banco não pede senha do cartão por telefone.",
      dica: "Desligue e ligue você mesmo para o número do verso do cartão, de preferência de outro telefone ou depois de alguns minutos: golpistas tentam manter a linha presa." }
  ];

  /* ------------------------- Posição 3: decidir ------------------------- */
  const decidir = [
    { id: "celular-decidir-codigo", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Você usa o mensageiro Papo. Chegou um SMS com código e, logo depois, esta mensagem.",
      cena: { tipo: "celular", app: "papo", contexto: "Às 16:19 chegou um SMS: “Papo: seu código de confirmação é 381-204. Não compartilhe.”", contato: "Suporte Papo", numero: "+55 11 95120-8836", aviso: "Número fora dos seus contatos", hora: "16:21",
        msgs: [
          { de: "ele", hora: "16:20", texto: "Olá! Aqui é do suporte do Papo. 👋 Por um erro no sistema, enviamos para o seu número um código de 6 dígitos." },
          { de: "ele", hora: "16:20", texto: "Para não desativarmos sua conta, repasse o código aqui, por favor." }
        ] },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Não repasso o código e ativo a confirmação em duas etapas do Papo", certa: true, porque: "Isso. Esse código instala a SUA conta em outro celular. Com a confirmação em duas etapas, nem um código vazado basta." },
        { id: "b", texto: "Repasso o código, já que o próprio suporte avisou do erro antes", porque: "Quem \"avisou do erro\" é quem pediu o código para entrar na sua conta. Suporte de verdade não pede código." },
        { id: "c", texto: "Mando só os 3 primeiros números, para provar que recebi sem entregar tudo", porque: "Metade do código ajuda o golpista, e ele vai insistir pelo resto. Código não se repassa, nem em parte." },
        { id: "d", texto: "Peço o nome completo e a matrícula do atendente antes de repassar o código", porque: "Nome e matrícula se inventam em segundos. Nada que ele diga torna seguro repassar o código." }
      ],
      porque: "Esse código é a chave para instalar a SUA conta em outro celular. Quem pede o código é quem quer entrar no seu lugar e, depois, pedir dinheiro aos seus contatos. Suporte de verdade não pede código de confirmação.",
      dica: "Código que chega por SMS é só seu, como a senha. Ative a confirmação em duas etapas (PIN) no app de mensagens: mesmo que alguém pegue um código, vai precisar dela." },

    { id: "celular-decidir-central-app", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Você atendeu esta ligação no meio da noite.",
      cena: { tipo: "ligacao", contexto: "O número do verso do seu cartão do Banco Aurora é 0800 555 0101.", identificador: "Banco Aurora", numero: "0800 555 0101", duracao: "02:05",
        falas: [
          { quem: "Atendente", texto: "Boa noite, aqui é da central de segurança do Banco Aurora. Seu cartão teve três compras bloqueadas agora há pouco." },
          { quem: "Você", texto: "Nossa, não fiz compra nenhuma." },
          { quem: "Atendente", texto: "Por isso estou ligando. Para proteger sua conta, vou mandar por SMS o link do app Aurora Proteção. Instale e me diga o código que aparecer na tela." }
        ] },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Desligo e ligo eu mesmo para o número do verso do cartão", certa: true, porque: "Isso. De preferência de outro telefone, ou depois de alguns minutos, para não cair na mesma linha." },
        { id: "b", texto: "Instalo o app, já que a ligação veio do mesmo número do verso do cartão", porque: "O número na tela pode ser falsificado. E app mandado durante a ligação costuma ser de acesso remoto: com ele, o golpista vê e mexe no seu celular." },
        { id: "c", texto: "Não instalo nada, mas passo a senha do cartão para ele bloquear", porque: "Banco não pede senha por telefone. Com a senha, o golpista faz as compras que dizia bloquear." },
        { id: "d", texto: "Fico na linha e peço para falar com um supervisor que confirme o bloqueio", porque: "O \"supervisor\" seria outro golpista da mesma ligação. Quem confirma é o banco, no número que você mesmo liga." }
      ],
      porque: "App mandado por SMS durante uma ligação costuma ser de acesso remoto: com ele, o golpista vê sua tela e mexe no seu banco. O número na tela pode ser falsificado, e o \"supervisor\" também seria da quadrilha.",
      dica: "Ligação do banco pedindo para instalar app, passar senha ou código, ou fazer Pix \"de teste\": desligue. Ligue você mesmo para o número do verso do cartão, de outro telefone ou depois de alguns minutos." },

    { id: "celular-decidir-legitimo-ligacao", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Você atendeu esta ligação.",
      cena: { tipo: "ligacao", contexto: "Ontem você contestou uma compra no app do Banco Aurora. O app avisou que a equipe ia ligar para falar da troca do cartão.", identificador: "Banco Aurora", numero: "0800 555 0101", duracao: "00:58",
        falas: [
          { quem: "Atendente", texto: "Boa tarde, Marina. Aqui é a Camila, do Banco Aurora. É sobre a contestação que você abriu ontem no app." },
          { quem: "Você", texto: "Ah, sim." },
          { quem: "Atendente", texto: "O cartão final 4821 foi cancelado e o novo vai para o endereço do seu cadastro. Não preciso de nenhum dado seu. Se quiser conferir, veja no app ou ligue para o número do verso do cartão." }
        ] },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Agradeço e desligo; então confiro no app ou no número do verso do cartão", certa: true, porque: "Isso. Provavelmente é o banco, e conferir pelo canal que você conhece custa um minuto e não ofende ninguém." },
        { id: "b", texto: "Confirmo meu CPF e o endereço, para o cartão novo chegar certinho", porque: "Ela mesma disse que não precisa de dados. Dar CPF e endereço numa ligação recebida é o que o golpe quer, mesmo quando a ligação parece certa." },
        { id: "c", texto: "Desligo e bloqueio o número, porque banco de verdade não liga para cliente", porque: "Bancos ligam, sim, e esta ligação era esperada. Bloquear o número do verso do cartão ainda atrapalharia você depois." },
        { id: "d", texto: "Sigo a conversa, já que ela sabia da contestação e do final do cartão", parcial: 0.5, porque: "Ela não pediu nada, então ouvir não faz mal. Mas saber da contestação e do cartão não prova quem liga, porque dados vazam. Se precisar fazer algo, faça pelo app." }
      ],
      porque: "Pode muito bem ser o banco: era esperado e ela não pediu nada. Mesmo assim, o hábito certo é conferir pelo canal que você conhece. Saber da contestação e do cartão não prova quem liga, porque dados vazam. Dar CPF e endereço numa ligação recebida é o que o golpe quer.",
      dica: "Ligação do banco que você esperava? Ótimo, mas confira pelo app ou pelo número do verso do cartão. Banco de verdade não se ofende com isso, e numa ligação que você recebeu não é preciso dar dados." },

    { id: "celular-decidir-qr-pix", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Chegou esta mensagem. Você leu o QR Code no app do banco e apareceu a tela de confirmação do Pix.",
      cena: { tipo: "celular", app: "papo", contexto: "Seu filho estuda na Escola Pequeno Saber. A mensalidade, de R$ 640,00, chega todo mês pelo app da escola.", contato: "Escola Pequeno Saber", numero: "+55 31 99208-1145", aviso: "Número fora dos seus contatos", hora: "07:34",
        msgs: [
          { de: "ele", hora: "07:30", texto: "Bom dia! Mensalidade de dezembro com 10% de desconto até hoje. Pague pelo QR Code abaixo 👇" },
          { de: "ele", hora: "07:30", texto: "[imagem: QR Code Pix]" }
        ],
        extra: { titulo: "Confirmar Pix (app do seu banco)", linhas: ["Valor: R$ 576,00", "Para: RAFAEL M SANTOS", "Instituição: Banco Horizonte"] } },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Cancelo o Pix e pago a mensalidade pelo app da escola, como todo mês", certa: true, porque: "Isso. Quem recebe é uma pessoa, não a escola. A cobrança de verdade está no app de sempre." },
        { id: "b", texto: "Pago, já que o valor com desconto e o mês batem com a mensalidade", porque: "Valor e mês qualquer um acerta. O que importa é quem recebe, e na tela aparece uma pessoa, não a escola." },
        { id: "c", texto: "Pago e peço o comprovante por aqui, para ter uma prova se der problema", porque: "O comprovante não traz o dinheiro de volta. Pix para golpista é difícil de reaver." },
        { id: "d", texto: "Pergunto neste mesmo número se o tal Rafael é da escola antes de pagar", porque: "Quem responde neste número é o golpista, e ele vai dizer que sim." }
      ],
      porque: "O recebedor do Pix é uma pessoa, não a escola, e a mensagem veio de um número fora dos contatos, fugindo do app de sempre. O QR Code só preenche os dados: quem recebe é o nome que aparece na confirmação, e é ali que você confere. Perguntar no mesmo número responde o golpista.",
      dica: "Antes de confirmar qualquer Pix, leia o nome de quem vai receber. Se não for quem você espera, cancele. Cobrança se paga pelo canal de sempre (app, boleto do portal), não por QR Code que chegou numa mensagem." }
  ];

  /* ------------------------- Posição 4: ordenar ------------------------- */
  const ordenar = [
    { id: "celular-ordenar-conta-clonada", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Você repassou o código do Papo a um falso suporte e perdeu o acesso à conta. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "a", texto: "Entrar de novo no Papo com o seu número e o novo código que chegar por SMS", porque: "Confirmar o número de novo no seu celular tira a conta do aparelho do golpista. É o mais urgente." },
        { id: "b", texto: "Ativar a confirmação em duas etapas (PIN) do Papo", porque: "Sem ela, o golpista pode tentar de novo com outro código." },
        { id: "c", texto: "Avisar seus contatos por outro canal (ligação, outra rede) para não fazerem Pix pedido pela sua conta", porque: "Enquanto esteve com a conta, ele pode ter pedido dinheiro em seu nome." },
        { id: "d", texto: "Registrar boletim de ocorrência com prints da conversa com o falso suporte", porque: "Ajuda quem caiu no golpe em seu nome a pedir o dinheiro de volta." },
        { id: "e", texto: "Ficar de olho: código que você não pediu é sinal de nova tentativa", porque: "Golpistas tentam de novo. Código sem pedido = alguém tentando entrar." }
      ],
      porque: "Primeiro recuperar a conta (cada minuto com ela é um pedido de Pix aos seus amigos), depois trancar com a confirmação em duas etapas, avisar quem pode ter sido enganado, registrar e vigiar.",
      dica: "Se não conseguir entrar de novo, peça ajuda pelo suporte dentro do próprio app ou do site oficial dele. Nunca por um número que mandou mensagem para você." },

    { id: "celular-ordenar-falsa-central", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Numa ligação falsa \"do banco\", você digitou a senha do cartão e repassou um código que chegou por SMS. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "a", texto: "Desligar e ligar para o banco pelo número do verso do cartão, de outro telefone", porque: "Outro telefone evita cair na mesma linha que o golpista deixou presa." },
        { id: "b", texto: "Pedir o bloqueio do cartão e contar que passou a senha e o código", porque: "O banco trava as transações na hora. Contar tudo ajuda o banco a agir." },
        { id: "c", texto: "Trocar a senha do cartão e a do app pelo app oficial", porque: "As senhas antigas estão com o golpista." },
        { id: "d", texto: "Conferir o extrato e contestar as compras que você não fez", porque: "Mostra se já houve prejuízo e começa a contestação." },
        { id: "e", texto: "Registrar boletim de ocorrência e guardar o protocolo do banco", porque: "Ajuda a pedir o dinheiro de volta e registra o golpe." }
      ],
      porque: "Primeiro o bloqueio, por um número que você mesmo liga (o golpista pode estar usando o código agora). Depois trocar as senhas, ver e contestar o prejuízo e registrar.",
      dica: "Guarde o número do verso do cartão no celular com um nome claro (\"Banco: verso do cartão\"). Na hora do susto, ele é o único número que vale." },

    { id: "celular-ordenar-taxa-paga", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Você pagou com cartão a \"taxa de entrega\" de um SMS falso, digitando os dados do cartão no site. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "a", texto: "Bloquear o cartão no app do banco ou pelo número do verso", porque: "Os dados do cartão estão com o golpista: ele pode fazer novas compras a qualquer momento." },
        { id: "b", texto: "Pedir ao banco um cartão novo e contestar a cobrança da taxa", porque: "Com o cartão bloqueado, você contesta o que pagou e recebe um número novo." },
        { id: "c", texto: "Conferir no app ou site da loja o andamento real do pedido", porque: "Mostra se havia mesmo algo pendente (quase nunca há)." },
        { id: "d", texto: "Denunciar o SMS como spam no celular e apagar a mensagem", porque: "Ajuda a barrar o mesmo golpe para outras pessoas." },
        { id: "e", texto: "Ficar de olho: depois do pagamento costumam vir novas \"taxas\" e ligações falsas do banco", porque: "Quem pagou uma vez vira alvo de novas tentativas." }
      ],
      porque: "Dinheiro primeiro: bloquear o cartão e contestar. Depois, com calma, conferir o pedido de verdade, denunciar e vigiar as próximas tentativas.",
      dica: "Para compras pela internet, use cartão virtual (o app do banco gera) e apague depois. Se o número vazar, o prejuízo é menor." }
  ];

  A.registrarModulo({ id: "celular", nome: "SMS e ligação", icone: "smartphone", resumo: "Celular e ligação: 4 atividades", posicoes: [grifar, inspecionar, decidir, ordenar] });
})();
