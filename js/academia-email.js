/* =====================================================================
   ISCA — Academia ISCA, módulo 1: E-mail
   Uma caixa de entrada fictícia na tela. Tudo inventado: pessoas, empresas
   e endereços (.example). Marcas só como nomes genéricos (Banco Aurora,
   Correio Veloz, Nuvem Clara, Loja Vitrine, Papelaria Central).
   O esquema das variantes está explicado no topo de js/academia.js.

   Cena "email": { tipo: "email", de, para, assunto, data, corpo,
                   anexo?: { nome, tamanho }, cabecalho?: "texto cru",
                   consentimento?: { app, editor, permissoes: [..] },
                   caixa?: [{ de, assunto, hora }] }   (outros e-mails da lista, só ilustração)
   ===================================================================== */
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const A = G.ISCA && G.ISCA.academia;
  if (!A) return;

  const CAIXA = [
    { de: "Loja Vitrine", assunto: "Ofertas da semana", hora: "08:10" },
    { de: "Agenda", assunto: "Lembrete: dentista amanhã", hora: "ontem" },
    { de: "Clara Souza", assunto: "Fotos do aniversário", hora: "ontem" }
  ];
  const auth = (dom, rot) => `Authentication-Results: mx.caixa.example;\n  spf=pass smtp.mailfrom=${dom};\n  dkim=pass header.d=${dom};\n  dmarc=pass header.from=${dom}` + (rot ? "\nReturn-Path: <" + rot + ">" : "");

  /* Desenho da caixa de entrada: lista à esquerda (em cima no celular) e o e-mail aberto à direita */
  A.registrarCena("email", (c, ctx) => {
    const e = ctx.esc, id = "ac-cab-" + e(ctx.at.id);
    const nomeDe = String(c.de || "").replace(/\{\{[^}]+\}\}/g, "").replace(/<.*$/, "").trim() || "Remetente";
    const lista = [{ de: nomeDe, assunto: String(c.assunto || "").replace(/\{\{[^}]+\}\}/g, m => { const t = (ctx.at.trechos || []).find(x => "{{" + x.id + "}}" === m); return t ? t.texto : ""; }), hora: c.hora || "09:41", aberto: true }].concat((c.caixa || CAIXA).filter(m => m.de !== nomeDe));
    return `<div class="ac-inbox" role="group" aria-label="Caixa de entrada fictícia">
      <ul class="ac-caixa" aria-label="Lista de e-mails (ilustração)">${lista.map(m => `<li${m.aberto ? ' class="aberto" aria-current="true"' : ""}><b>${e(m.de)}</b><span>${e(m.assunto)}</span><small>${e(m.hora)}${m.aberto ? " · aberto" : ""}</small></li>`).join("")}</ul>
      <article class="ac-leitor" aria-label="E-mail aberto">
        <h4 class="ac-assunto">${ctx.texto(c.assunto)}</h4>
        <dl class="ac-cab-linhas">
          <div><dt>De</dt><dd>${ctx.texto(c.de)}</dd></div>
          <div><dt>Para</dt><dd>${ctx.texto(c.para || "voce@caixa.example")}</dd></div>
          <div><dt>Data</dt><dd>${ctx.texto(c.data || "hoje, 09:41")}</dd></div>
        </dl>
        ${c.cabecalho ? `<div class="ac-cab-box"><button type="button" class="btn ghost sm ac-cab-bt" data-alterna="${id}" aria-expanded="false" aria-controls="${id}">Ver cabeçalho</button><pre class="ac-cab-pre" id="${id}" hidden>${e(c.cabecalho)}</pre></div>` : ""}
        <div class="ac-corpo">${ctx.texto(c.corpo)}</div>
        ${c.consentimento ? `<figure class="ac-consent"><figcaption>Tela que abre ao clicar (ilustração)</figcaption>
          <p class="ac-consent-tit"><b>${e(c.consentimento.app)}</b> quer acessar sua conta Nuvem Clara</p>
          <p class="ac-consent-ed">Editor: ${e(c.consentimento.editor)}</p>
          <ul>${c.consentimento.permissoes.map(p => `<li>${e(p)}</li>`).join("")}</ul>
          <p class="ac-consent-bts" aria-hidden="true"><span>Cancelar</span><span class="pri">Permitir</span></p></figure>` : ""}
        ${c.anexo ? `<p class="ac-anexo"><span aria-hidden="true">📎</span> Anexo: <b>${e(c.anexo.nome)}</b> <small>${e(c.anexo.tamanho || "")}</small></p>` : ""}
        ${ctx.status()}
      </article>
    </div>`;
  });

  /* ------------------------- Posição 1: grifar ------------------------- */
  const grifar = [
    { id: "email-grifar-banco", tipo: "grifar", titulo: "Grife o que é suspeito",
      enunciado: "Este e-mail chegou agora. Marque os trechos que fazem você desconfiar.",
      cena: { tipo: "email", de: "Banco Aurora <{{s1}}>", assunto: "{{s2}}", data: "hoje, 07:58",
        corpo: "{{s3}},\n\nDetectamos um acesso à sua conta a partir de um novo aparelho {{s4}}.\n\nPara manter sua conta ativa, {{s5}}.\n\nSe não regularizar em até 2 horas, {{s6}}.\n\nAtendimento: {{s7}}\n{{s8}}",
        cabecalho: "From: Banco Aurora <seguranca@bancoaurora-alerta.example>\nTo: voce@caixa.example\nSubject: Sua conta será bloqueada hoje\n" + auth("bancoaurora-alerta.example") },
      trechos: [
        { id: "s1", texto: "seguranca@bancoaurora-alerta.example", suspeito: true, porque: "Lido da direita para a esquerda, o domínio é bancoaurora-alerta.example, e não bancoaurora.example. Um hífen e uma palavra a mais já fazem dele um site de outro dono." },
        { id: "s2", texto: ["Sua conta será bloqueada hoje", "Último aviso: bloqueio da conta hoje"], suspeito: true, porque: "Pressa e medo logo no assunto. Banco de verdade não ameaça bloquear sua conta em poucas horas por e-mail." },
        { id: "s3", texto: ["Prezado cliente", "Caro correntista"], suspeito: true, porque: "Saudação genérica: o banco sabe seu nome. Quem manda para milhares de pessoas não sabe." },
        { id: "s4", texto: ["no dia 14/12, às 09h12", "ontem, às 21h40"], suspeito: false, porque: "Data e hora de um acesso são um detalhe normal em aviso de segurança. Sozinhas não dizem nada." },
        { id: "s5", texto: ["confirme seus dados neste link", "clique aqui e confirme sua senha"], suspeito: true, porque: "Pede para confirmar dados por um link do e-mail. Banco não pede senha nem dados por e-mail: abra o app você mesmo." },
        { id: "s6", texto: ["sua conta e seus cartões serão cancelados", "sua conta será encerrada"], suspeito: true, porque: "Ameaça com prazo curto: é para você agir sem pensar." },
        { id: "s7", texto: "segunda a sexta, das 8h às 20h", suspeito: false, porque: "Horário de atendimento é texto comum de rodapé." },
        { id: "s8", texto: "Banco Aurora S.A.", suspeito: false, porque: "O nome da empresa na assinatura é normal (e qualquer um pode escrever)." }
      ],
      porque: "Juntos, o domínio que só parece o do banco, a pressa, a ameaça e o pedido de dados por link entregam o golpe. Data, horário e assinatura existem em e-mail de verdade também, por isso não contam.",
      dica: "Recebeu aviso do banco? Feche o e-mail e abra o aplicativo do banco ou digite o endereço que você já conhece. Se houver algo, vai estar lá." },

    { id: "email-grifar-entrega", tipo: "grifar", titulo: "Grife o que é suspeito",
      enunciado: "Você espera uma encomenda esta semana. Marque o que faz desconfiar deste aviso.",
      cena: { tipo: "email", de: "Correio Veloz <{{t1}}>", assunto: "{{t2}} aguardando pagamento", data: "hoje, 10:22",
        corpo: "Olá, {{t3}}!\n\nSua encomenda está retida por falta de pagamento da {{t4}}.\n\n{{t5}}.\n\nHorário de entrega: {{t6}}\n\n{{t7}}",
        cabecalho: "From: Correio Veloz <rastreio@correioveloz.entregas-br.example>\nTo: voce@caixa.example\nSubject: Encomenda CV-48213 aguardando pagamento\n" + auth("entregas-br.example") },
      trechos: [
        { id: "t1", texto: "rastreio@correioveloz.entregas-br.example", suspeito: true, porque: "O nome Correio Veloz está no começo, mas o dono é quem vem no fim: entregas-br.example. Leia o domínio da direita para a esquerda." },
        { id: "t2", texto: ["Encomenda CV-48213", "Objeto CV-77104"], suspeito: false, porque: "Número de encomenda é normal em aviso de entrega. O problema está no resto." },
        { id: "t3", texto: ["cliente Correio Veloz", "prezado(a) destinatário(a)"], suspeito: true, porque: "Saudação genérica: quem te manda o pedido sabe seu nome." },
        { id: "t4", texto: ["taxa de reentrega de R$ 6,90", "taxa de liberação de R$ 4,99"], suspeito: true, porque: "Taxa pequena e inesperada é a isca clássica: parece barata demais para dar trabalho, e o golpe quer o cartão ou o Pix." },
        { id: "t5", texto: ["Pague via Pix em até 24 horas ou o objeto volta ao remetente", "Sem o pagamento hoje, o pacote será devolvido"], suspeito: true, porque: "Prazo curto e ameaça de perder a encomenda: pressa para você não conferir." },
        { id: "t6", texto: "das 8h às 18h", suspeito: false, porque: "Horário de entrega é informação comum." },
        { id: "t7", texto: "Equipe Correio Veloz", suspeito: false, porque: "Assinatura com o nome da empresa é normal, mas não prova nada." }
      ],
      porque: "Remetente de outro dono, saudação genérica, uma taxinha surpresa e um prazo curto: é o golpe da encomenda taxada. Número do pedido e horário de entrega aparecem nos avisos reais também.",
      dica: "Encomenda de verdade se acompanha pelo site ou app de quem vendeu ou de quem entrega, digitando o endereço você mesmo. Nunca pague taxa por link de e-mail ou SMS." },

    { id: "email-grifar-caixa-cheia", tipo: "grifar", titulo: "Grife o que é suspeito",
      enunciado: "Chegou um aviso sobre o seu e-mail. Marque os trechos suspeitos.",
      cena: { tipo: "email", de: "Suporte Nuvem Clara <{{u1}}>", assunto: "Aviso sobre a sua caixa de entrada", para: "marina@caixa.example", data: "hoje, 11:05",
        corpo: "Olá, {{u2}}.\n\nSua caixa de entrada atingiu o limite de espaço. Novas mensagens serão {{u3}}.\n\nPara liberar espaço grátis, {{u4}}.\n\n{{u5}}\n{{u6}}",
        cabecalho: "From: Suporte Nuvem Clara <suporte@nuvernclara.example>\nTo: marina@caixa.example\nSubject: Aviso sobre a sua caixa de entrada\n" + auth("nuvernclara.example") },
      trechos: [
        { id: "u1", texto: "suporte@nuvernclara.example", suspeito: true, porque: "Olhe de perto: \"nuvernclara\", com \"rn\" no lugar do \"m\". De longe parece nuvemclara.example, mas é outro domínio." },
        { id: "u2", texto: "Marina", suspeito: false, porque: "Usar seu nome não prova que é verdadeiro (o golpista pode saber), mas também não é sinal de golpe." },
        { id: "u3", texto: ["recusadas a partir de hoje às 18h", "devolvidas a partir das 17h"], suspeito: true, porque: "Prazo de horas para você agir correndo." },
        { id: "u4", texto: ["entre com sua senha atual aqui", "confirme seu login e senha neste link"], suspeito: true, porque: "Pede a senha por um link do e-mail. Para ver o espaço, você abre a sua conta pelo caminho de sempre." },
        { id: "u5", texto: "Este é um e-mail automático, não responda.", suspeito: false, porque: "Frase comum em avisos automáticos, de verdade ou não." },
        { id: "u6", texto: "Equipe Nuvem Clara", suspeito: false, porque: "Assinatura comum. Não pesa nem para um lado nem para o outro." }
      ],
      porque: "O domínio com letra trocada (rn no lugar de m), o prazo de horas e o pedido de senha por link entregam o golpe. Seu nome e o \"não responda\" aparecem em e-mails reais também.",
      dica: "Desconfie de \"caixa cheia\" e \"senha expirando\". Abra o seu e-mail pelo app ou pelo endereço que você já usa e veja lá se há algum aviso." },

    { id: "email-grifar-legitimo-extrato", tipo: "grifar", titulo: "Grife o que é suspeito",
      enunciado: "Mais um e-mail na caixa. Marque só o que for suspeito de verdade. Se nada for, confira sem marcar.",
      cena: { tipo: "email", de: "Banco Aurora <{{v1}}>", assunto: "{{v2}}", para: "marina@caixa.example", data: "hoje, 06:30",
        corpo: "{{v3}}\n\nSeu extrato já pode ser consultado {{v4}}.\n\n{{v5}}\n\nBanco Aurora S.A.",
        cabecalho: "From: Banco Aurora <avisos@bancoaurora.example>\nTo: marina@caixa.example\nSubject: Seu extrato de novembro está disponível\n" + auth("bancoaurora.example") },
      trechos: [
        { id: "v1", texto: "avisos@bancoaurora.example", suspeito: false, porque: "O domínio é bancoaurora.example, o mesmo do site do banco, sem letra trocada nem palavra a mais." },
        { id: "v2", texto: ["Seu extrato de novembro está disponível", "Extrato mensal disponível"], suspeito: false, porque: "Assunto informativo, sem pressa nem ameaça." },
        { id: "v3", texto: "Olá, Marina.", suspeito: false, porque: "Saudação com o nome. Não prova nada sozinha, mas não é sinal de golpe." },
        { id: "v4", texto: ["no aplicativo do Banco Aurora", "no app e no site do banco"], suspeito: false, porque: "Manda você ao app, pelo caminho de sempre, sem link para clicar." },
        { id: "v5", texto: ["Lembrete: nunca pedimos senha, token ou código por e-mail, SMS ou telefone.", "O Banco Aurora nunca pede sua senha por e-mail."], suspeito: false, porque: "Lembrete de segurança é comum em bancos de verdade." }
      ],
      porque: "Nada aqui pede senha, dinheiro ou pressa, e não há link para clicar: o e-mail só avisa e manda você ao app. É um e-mail legítimo. Desconfiar é bom, mas nem tudo é golpe. E lembre: o cabeçalho com SPF, DKIM e DMARC passando só mostra que veio do domínio bancoaurora.example; o que tranquiliza aqui é o conteúdo não pedir nada.",
      dica: "Mesmo com e-mail legítimo, o hábito mais seguro é o mesmo: abrir o app do banco por conta própria. Se o e-mail não pede nada, você não perde nada fazendo assim." }
  ];

  /* ------------------------- Posição 2: inspecionar ------------------------- */
  const inspecionar = [
    { id: "email-inspecionar-loja", tipo: "inspecionar", titulo: "Inspecione o link",
      enunciado: "Passe o mouse, toque ou use Tab nos links para ver o destino real na barra de baixo. Se quiser, abra o cabeçalho.",
      cena: { tipo: "email", de: "Loja Vitrine <contato@lojavitrine-pedidos.example>", assunto: "Pedido 7781: problema no pagamento", data: "hoje, 13:17",
        corpo: "Olá!\n\nNão conseguimos aprovar o pagamento do seu pedido 7781. Para não perder os itens, confirme o cartão:\n\n{{l1}}\n\nDúvidas? Acesse a {{l2}}.\n\nLoja Vitrine",
        cabecalho: "From: Loja Vitrine <contato@lojavitrine-pedidos.example>\nTo: voce@caixa.example\nSubject: Pedido 7781: problema no pagamento\n" + auth("lojavitrine-pedidos.example") },
      links: [
        { id: "l1", texto: "Ver meu pedido", href: "https://www.lojavitrine.example.pedido-7781.example/cartao" },
        { id: "l2", texto: "Central de ajuda", href: "https://www.lojavitrine.example/ajuda" }
      ],
      pergunta: "Para onde o botão “Ver meu pedido” leva de verdade?",
      opcoes: [
        { id: "a", texto: "Para pedido-7781.example, um site de outro dono que só usa o nome da loja no começo", certa: true, porque: "Isso. O dono do endereço é o que vem logo antes do fim: pedido-7781.example." },
        { id: "b", texto: "Para o site da Loja Vitrine, porque o endereço começa com www.lojavitrine.example", porque: "O começo não manda nada. Lido da direita para a esquerda, o domínio é pedido-7781.example; \"lojavitrine.example\" ali é só um pedaço do nome." },
        { id: "c", texto: "É seguro, porque o cabeçalho mostra SPF, DKIM e DMARC passando", porque: "Passar na autenticação só prova que o e-mail saiu de lojavitrine-pedidos.example, um domínio que qualquer um pode registrar. Não prova que é a loja nem que o link é bom." },
        { id: "d", texto: "É seguro, porque o outro link (Central de ajuda) vai para o site certo", porque: "Golpes misturam um link verdadeiro para passar confiança. Cada link precisa ser olhado sozinho." }
      ],
      revelar: "Destino real: https://www.lojavitrine.example.pedido-7781.example/cartao → domínio de verdade: pedido-7781.example. O da loja seria lojavitrine.example.",
      porque: "O link do botão termina em pedido-7781.example: é outro site. O remetente também não é o da loja (lojavitrine-pedidos.example). A autenticação passando e a Central de ajuda verdadeira são distrações.",
      dica: "Antes de clicar, olhe o destino real e leia o domínio da direita para a esquerda, a partir do fim. Problema com pedido? Entre no site ou app da loja digitando o endereço." },

    { id: "email-inspecionar-protecao", tipo: "inspecionar", titulo: "Inspecione o link",
      enunciado: "No trabalho, todo link chega \"embrulhado\" pela proteção do e-mail. Inspecione o link e responda.",
      cena: { tipo: "email", de: "RH Comunicados <comunicados@suaempresa-rh.example>", assunto: "Ajuste no vale-refeição: confirme até sexta", para: "voce@suaempresa.example", data: "hoje, 15:40",
        corpo: "Olá,\n\nO vale-refeição teve reajuste. Para receber o novo valor, confirme seus dados no {{p1}} até sexta.\n\nAtenciosamente,\nRecursos Humanos",
        cabecalho: "From: RH Comunicados <comunicados@suaempresa-rh.example>\nTo: voce@suaempresa.example\nSubject: Ajuste no vale-refeição: confirme até sexta\n" + auth("suaempresa-rh.example") },
      links: [{ id: "p1", texto: "Portal do colaborador", href: "https://protecao-links.correio.example/?url=https%3A%2F%2Fportal-colaborador.acesso-rh.example%2Flogin&data=05%7C02%7Cvoce" }],
      pergunta: "O endereço começa com protecao-links.correio.example, o serviço que protege os links da empresa. O que isso quer dizer?",
      opcoes: [
        { id: "a", texto: "Que preciso ler o endereço de dentro, depois de url=: o destino é acesso-rh.example, que não é o domínio da empresa", certa: true, porque: "Isso. O embrulho é só a proteção. O destino de verdade está depois de url= e termina em acesso-rh.example." },
        { id: "b", texto: "Que o link foi verificado e é seguro", porque: "A proteção reescreve todos os links e confere na hora do clique, mas não garante nada: site novo de golpe passa. Leia o destino de dentro." },
        { id: "c", texto: "Que é golpe, porque link embrulhado é sempre golpe", porque: "Na empresa, todo link chega embrulhado, inclusive os bons. O embrulho não diz nada; o destino de dentro diz." },
        { id: "d", texto: "Que não dá para saber; o melhor é perguntar ao RH pelo chat da empresa", parcial: 0.5, porque: "Perguntar pelo chat da empresa é boa atitude! Mas a inspeção já mostrava: o destino de dentro, acesso-rh.example, não é da empresa." }
      ],
      revelar: "Desembrulhado: https://portal-colaborador.acesso-rh.example/login → domínio de verdade: acesso-rh.example. O da empresa seria suaempresa.example.",
      porque: "Links reescritos pela proteção (como Safe Links) têm o destino verdadeiro escondido depois de url=. Aqui ele termina em acesso-rh.example, que não é da empresa. O remetente também é de fora (suaempresa-rh.example).",
      dica: "Viu um link embrulhado? Procure o url= e leia o endereço de dentro, da direita para a esquerda. Na dúvida, abra o portal da empresa pelo favorito de sempre e reporte o e-mail à TI." },

    { id: "email-inspecionar-legitimo", tipo: "inspecionar", titulo: "Inspecione o link",
      enunciado: "Você comprou um presente e está esperando a entrega. Inspecione o link e o cabeçalho.",
      cena: { tipo: "email", de: "Correio Veloz <avisos@correioveloz.example>", assunto: "Sua encomenda CV-55120 saiu para entrega", para: "marina@caixa.example", data: "hoje, 08:02",
        corpo: "Olá, Marina!\n\nSua encomenda CV-55120 saiu para entrega e deve chegar hoje, entre 8h e 18h.\n\n{{r1}}\n\nNão é preciso pagar nada na entrega.\nCorreio Veloz",
        cabecalho: "From: Correio Veloz <avisos@correioveloz.example>\nTo: marina@caixa.example\nSubject: Sua encomenda CV-55120 saiu para entrega\n" + auth("correioveloz.example") },
      links: [{ id: "r1", texto: "Acompanhar entrega", href: "https://rastreio.correioveloz.example/CV-55120" }],
      pergunta: "O que a inspeção mostra?",
      opcoes: [
        { id: "a", texto: "O link vai para rastreio.correioveloz.example, que é do próprio correioveloz.example", certa: true, porque: "Isso. Lido da direita para a esquerda: example, correioveloz, e \"rastreio\" é só uma parte do mesmo site." },
        { id: "b", texto: "É golpe: tem uma palavra antes do nome da empresa (rastreio.)", porque: "O que vem à esquerda é subdomínio do mesmo dono. Perigoso é quando o nome da empresa está à esquerda e outro domínio no fim." },
        { id: "c", texto: "É seguro porque o e-mail tem o nome e o jeito da empresa", porque: "Nome e aparência qualquer um copia. O que mostrou que o link é da empresa foi o domínio real." },
        { id: "d", texto: "Só dá para saber clicando", porque: "Não precisa clicar: o destino real aparece ao passar o mouse, focar ou tocar no link." }
      ],
      revelar: "Destino real: https://rastreio.correioveloz.example/CV-55120 → domínio de verdade: correioveloz.example, o mesmo do remetente.",
      porque: "Remetente e link são do mesmo domínio, correioveloz.example, e o e-mail não pede pagamento, senha nem pressa. É um aviso legítimo. O DMARC passando aqui combina com o resto, mas sozinho não seria prova.",
      dica: "Nem todo e-mail é golpe. Quando o domínio confere e nada é pedido, tudo bem. Mesmo assim, abrir o app da loja ou da transportadora é um hábito que nunca falha." }
  ];

  /* ------------------------- Posição 3: decidir ------------------------- */
  const decidir = [
    { id: "email-decidir-troca-conta", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Você cuida dos pagamentos de uma loja. Chegou este e-mail do fornecedor de sempre.",
      cena: { tipo: "email", de: "Financeiro Papelaria Central <financeiro@papelariacentral.example>", assunto: "RE: Fatura 3310 — nova conta para pagamento", data: "hoje, 16:12",
        corpo: "Boa tarde!\n\nComo combinado, segue a fatura 3310 (R$ 18.400,00). Atenção: mudamos de banco. Por favor, pague na nova conta abaixo até amanhã:\n\nBanco Horizonte · Ag. 0001 · Conta 99812-3\n\nEstamos sem telefone por causa da mudança, então responda só por aqui.\n\nObrigada,\nPatrícia, Financeiro",
        cabecalho: "From: Financeiro Papelaria Central <financeiro@papelariacentral.example>\nTo: compras@minhaloja.example\nSubject: RE: Fatura 3310 — nova conta para pagamento\n" + auth("papelariacentral.example") },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Ligo para o fornecedor no telefone que já está no meu cadastro e só pago na conta nova depois que confirmarem", certa: true, porque: "Isso. Confirmar por um canal que você já tinha, fora do e-mail, é o que barra a fraude." },
        { id: "b", texto: "Pago na conta nova: o e-mail é do domínio certo e passou no DMARC", porque: "A conta de e-mail do fornecedor pode ter sido invadida. Aí o golpe sai do domínio certo e passa no DMARC. Troca de conta sempre se confirma por fora." },
        { id: "c", texto: "Respondo o e-mail pedindo para confirmarem a troca", porque: "Se a conta foi invadida, quem responde é o golpista, e ele vai confirmar." },
        { id: "d", texto: "Ligo para o número que está na assinatura deste e-mail", porque: "O número que vem no próprio e-mail pode ser do golpista. Use o telefone que você já tinha no cadastro." }
      ],
      porque: "É a fraude de pagamento (BEC): troca de conta, pressa e \"não ligue, responda só por aqui\". Pode vir de um remetente conhecido de verdade, cuja conta foi invadida. Por isso o e-mail estar certo não basta.",
      dica: "Regra de ouro: mudança de conta bancária se confirma por telefone ou pessoalmente, com contato que você já tinha. Nunca pelo link, telefone ou resposta do mesmo e-mail." },

    { id: "email-decidir-anexo", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Você usa a Nuvem Clara para guardar fotos. Chegou uma cobrança com anexo.",
      cena: { tipo: "email", de: "Nuvem Clara Cobrança <cobranca@nuvemclara-faturas.example>", assunto: "Fatura em atraso: evite o bloqueio dos seus arquivos", data: "hoje, 12:30",
        corpo: "Olá,\n\nSua assinatura está com pagamento em atraso. Para evitar a exclusão das suas fotos e arquivos em 48 horas, veja a fatura no anexo e regularize.\n\nNuvem Clara",
        anexo: { nome: "Fatura_8812.pdf.html", tamanho: "14 KB" },
        cabecalho: "From: Nuvem Clara Cobrança <cobranca@nuvemclara-faturas.example>\nTo: voce@caixa.example\nSubject: Fatura em atraso: evite o bloqueio dos seus arquivos\n" + auth("nuvemclara-faturas.example") },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Não abro o anexo. Entro na minha conta da Nuvem Clara pelo app ou digitando o endereço que conheço e vejo se há fatura", certa: true, porque: "Isso. Se a cobrança for real, ela aparece na sua conta. E você não abre um arquivo que não esperava." },
        { id: "b", texto: "Abro o anexo para ver o valor, afinal é só um PDF", porque: "O nome termina em .html: é uma página, não um PDF. Esse tipo de anexo costuma abrir uma tela falsa de login." },
        { id: "c", texto: "Encaminho para os amigos perguntando se alguém também recebeu", porque: "Encaminhar espalha o anexo perigoso. Melhor reportar como phishing e apagar." },
        { id: "d", texto: "Respondo pedindo a fatura em outro formato", porque: "Responder confirma que seu e-mail está ativo e abre conversa com o golpista." }
      ],
      porque: "Remetente de outro domínio (nuvemclara-faturas.example), ameaça de apagar seus arquivos em 48 horas e um anexo \".pdf.html\", que é uma página disfarçada de PDF. Anexo inesperado com pressa é motivo para não abrir.",
      dica: "Olhe o fim do nome do anexo: .html, .htm, .exe, .js, .zip e .iso merecem desconfiança. Cobrança se confere dentro da sua conta, aberta por você." },

    { id: "email-decidir-permissao", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Alguém compartilhou uma planilha com você. Ao clicar em \"Abrir planilha\", apareceu esta tela de permissão.",
      cena: { tipo: "email", de: "Nuvem Clara <compartilhamento@nuvemclara.example>", assunto: "R. Lopes compartilhou \"Bônus 2027 — lista final\" com você", data: "hoje, 17:55",
        corpo: "R. Lopes (r.lopes.bonus@caixa-livre.example) compartilhou uma planilha com você:\n\n\"Bônus 2027 — lista final\"\n\nPara abrir, o aplicativo Leitor de Planilhas Pro precisa da sua permissão.",
        consentimento: { app: "Leitor de Planilhas Pro", editor: "não verificado", permissoes: ["Ler, enviar e apagar seus e-mails", "Ver e baixar todos os seus arquivos", "Manter o acesso mesmo quando você não estiver usando o app"] },
        cabecalho: "From: Nuvem Clara <compartilhamento@nuvemclara.example>\nTo: voce@caixa.example\nSubject: R. Lopes compartilhou \"Bônus 2027 — lista final\" com você\n" + auth("nuvemclara.example") },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Clico em Cancelar, não dou a permissão e aviso a TI. Se já tivesse permitido, removeria o app em \"apps com acesso à conta\"", certa: true, porque: "Isso. Uma planilha não precisa ler, enviar e apagar seus e-mails. Negar e avisar é o certo." },
        { id: "b", texto: "Clico em Permitir: a tela é do site verdadeiro da Nuvem Clara, então é seguro", porque: "A tela é verdadeira, mas quem pede é um app de terceiro, de editor não verificado. Permitir dá a ele a chave da sua conta sem precisar da senha." },
        { id: "c", texto: "Permito só desta vez e depois troco a senha", porque: "Trocar a senha nem sempre corta o acesso de um app que você autorizou. O acesso fica até você remover o app." },
        { id: "d", texto: "Peço por e-mail para quem compartilhou confirmar se é seguro", porque: "Quem responde é quem mandou. Se for golpe, vai dizer que é seguro. E esse endereço nem é da sua empresa." }
      ],
      porque: "É o golpe da permissão (consentimento OAuth): o e-mail de compartilhamento até é real, mas o app pede acesso total ao seu e-mail e arquivos. Ninguém rouba sua senha: você mesmo daria a chave. A verificação em duas etapas também não segura isso.",
      dica: "Leia sempre o que um app pede antes de clicar em Permitir. Pedido grande para uma tarefa pequena é sinal de alerta. De tempos em tempos, revise os apps com acesso à sua conta e remova os que não reconhece." },

    { id: "email-decidir-legitimo-nf", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Você fez o pedido 3310 à Papelaria Central na semana passada. Chegou a nota fiscal.",
      cena: { tipo: "email", de: "Financeiro Papelaria Central <financeiro@papelariacentral.example>", assunto: "Nota fiscal do pedido 3310", data: "hoje, 09:15",
        corpo: "Bom dia!\n\nSegue em anexo a nota fiscal do pedido 3310, no valor de R$ 1.240,00, com vencimento dia 20. Os dados bancários são os mesmos do cadastro, sem nenhuma alteração.\n\nQualquer dúvida, estamos à disposição.\n\nPatrícia, Financeiro",
        anexo: { nome: "NF-3310.pdf", tamanho: "92 KB" },
        cabecalho: "From: Financeiro Papelaria Central <financeiro@papelariacentral.example>\nTo: compras@minhaloja.example\nSubject: Nota fiscal do pedido 3310\n" + auth("papelariacentral.example") },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Confiro se o valor e o número batem com o meu pedido e pago normalmente, pela conta que já está no cadastro", certa: true, porque: "Isso. É um e-mail esperado, de um pedido seu, com PDF de verdade e sem mudança de conta. Conferir com o pedido e pagar pelo processo de sempre basta." },
        { id: "b", texto: "Apago: e-mail com anexo é sempre golpe", porque: "Não é. Nota fiscal de um pedido que você fez, em PDF, é o anexo mais normal do mundo. Desconfiar de tudo também atrapalha." },
        { id: "c", texto: "Ligo para o número do rodapé do e-mail para confirmar antes", parcial: 0.5, porque: "Confirmar não faz mal, mas se for ligar, use o telefone do seu cadastro, não o do e-mail. E aqui nada mudou, então o processo normal basta." },
        { id: "d", texto: "Peço por e-mail que mandem os dados bancários de novo, para garantir", porque: "Não precisa: a conta é a mesma do cadastro. E pedir dados bancários por e-mail cria o costume que o golpe da troca de conta usa." }
      ],
      porque: "Pedido que você fez, valor que você conhece, PDF esperado e nada de troca de conta ou pressa: é legítimo. Lembre que remetente conhecido pode ser invadido, então o que muda tudo é se o e-mail pede algo diferente do normal. Este não pede.",
      dica: "Pague sempre pela conta que já está no cadastro. Se um dia vier pedido de conta nova, aí sim confirme por telefone com o contato que você já tinha." }
  ];

  /* ------------------------- Posição 4: ordenar ------------------------- */
  const ordenar = [
    { id: "email-ordenar-conta-email", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Você clicou num e-mail falso da Nuvem Clara e digitou a senha do seu e-mail pessoal. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "1", texto: "Trocar a senha do e-mail agora, pelo app ou digitando o endereço de sempre (nunca pelo link do e-mail)", porque: "Primeiro, tirar a chave da mão do golpista." },
        { id: "2", texto: "Encerrar as sessões abertas em outros aparelhos e ativar a verificação em duas etapas", porque: "Derruba quem já entrou e dificulta a próxima tentativa." },
        { id: "3", texto: "Conferir regras de encaminhamento, respostas automáticas e e-mail de recuperação que você não criou", porque: "Golpistas deixam \"portas dos fundos\" para continuar lendo seus e-mails." },
        { id: "4", texto: "Trocar a mesma senha nos outros sites onde você a repetia", porque: "Eles testam a senha roubada em outros serviços." },
        { id: "5", texto: "Reportar o e-mail como phishing e avisar seus contatos de que podem receber golpe em seu nome", porque: "Ajuda a barrar o golpe para outras pessoas." }
      ],
      porque: "A ordem segue a urgência: primeiro tirar o acesso do golpista (senha e sessões), depois fechar as portas que ele pode ter deixado, depois proteger as outras contas e, por fim, avisar.",
      dica: "Caiu? Respire e aja rápido, mas sem vergonha: quem age nos primeiros minutos evita quase todo o estrago. Use sempre o app ou o endereço oficial, nunca o link do e-mail." },

    { id: "email-ordenar-banco", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Num site falso do Banco Aurora, você digitou a senha do app e o código que chegou por SMS. Coloque os passos na ordem.",
      passos: [
        { id: "1", texto: "Ligar para o banco pelo número do verso do cartão ou do app oficial e pedir o bloqueio", porque: "O banco consegue travar transações na hora. Cada minuto conta." },
        { id: "2", texto: "Trocar a senha do app e cadastrar o aparelho de novo, pelo app oficial", porque: "A senha que você digitou já está com o golpista." },
        { id: "3", texto: "Conferir o extrato e contestar com o banco o que você não reconhece", porque: "Mostra se já houve prejuízo e começa a contestação." },
        { id: "4", texto: "Registrar boletim de ocorrência com prints e guardar o número do protocolo do banco", porque: "Ajuda a pedir o dinheiro de volta e registra o golpe." }
      ],
      porque: "Primeiro o bloqueio (o golpista pode estar usando o código agora), depois trocar o acesso, depois ver e contestar o prejuízo e, com tudo em mãos, registrar a ocorrência.",
      dica: "Use só o número do verso do cartão ou do app. Nunca ligue para número que veio no e-mail, no SMS ou no site suspeito." },

    { id: "email-ordenar-trabalho", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "No trabalho, você digitou sua senha numa página falsa de login. Coloque os passos na ordem.",
      passos: [
        { id: "1", texto: "Avisar a TI agora pelo canal oficial (telefone ou chat interno) que você digitou a senha", porque: "A TI consegue bloquear o acesso e ver se alguém já entrou. Não tenha vergonha: avisar rápido é o que mais ajuda." },
        { id: "2", texto: "Trocar a senha pelo portal oficial da empresa, como a TI orientar", porque: "Tira a senha roubada de circulação." },
        { id: "3", texto: "Recusar qualquer pedido de aprovação de login que você não fez", porque: "Golpistas tentam passar pela verificação em duas etapas mandando pedidos seguidos." },
        { id: "4", texto: "Reportar o e-mail com o botão de phishing para a equipe apagar a mensagem da caixa dos colegas", porque: "Outras pessoas podem ter recebido o mesmo e-mail." }
      ],
      porque: "No trabalho, a primeira coisa é avisar a TI: ela age mais rápido e com mais ferramentas. Depois, trocar a senha como ela orientar, não aprovar logins estranhos e reportar o e-mail para proteger os colegas.",
      dica: "Guarde o contato da TI fora do e-mail (telefone, chat). Se a sua conta estiver nas mãos do golpista, responder e-mail não é um canal seguro." }
  ];

  A.registrarModulo({ id: "email", nome: "E-mail", icone: "mail", resumo: "Caixa de entrada: 4 atividades", posicoes: [grifar, inspecionar, decidir, ordenar] });
})();
