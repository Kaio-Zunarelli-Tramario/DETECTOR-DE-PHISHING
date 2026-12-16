/* =====================================================================
   ISCA — Academia ISCA, módulo 1: E-mail
   Uma caixa de entrada fictícia na tela. Tudo inventado: pessoas, empresas
   e endereços (.example). Marcas só como nomes genéricos (Banco Aurora,
   Correio Veloz, Nuvem Clara, Loja Vitrine, Papelaria Central).
   O esquema das variantes e o ctx da cena estão no topo de js/academia.js.

   Cena "email": { tipo: "email", de, para, assunto, data, corpo,
                   anexo?: { nome, tamanho }, cabecalho?: "texto cru",
                   consentimento?: { app, editor, permissoes: [..] },
                   caixa?: [{ de, assunto, hora }] }   (outros e-mails da lista, só ilustração)
   No cabeçalho, {{id}} vira o texto sorteado do trecho (sem botão), para o
   "Subject:" bater com o assunto da tela.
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
  const auth = dom => `Authentication-Results: mx.caixa.example;\n  spf=pass smtp.mailfrom=${dom};\n  dkim=pass header.d=${dom};\n  dmarc=pass header.from=${dom}`;
  const cab = (de, para, assunto, dom) => `From: ${de}\nTo: ${para}\nSubject: ${assunto}\n` + auth(dom);
  /* Mesmo pedido para todo grifar (o legítimo não pode ser entregue pelo enunciado) */
  const GRIFAR = "Este e-mail acabou de chegar. Marque os trechos que fazem você desconfiar. Se nada for suspeito, confira sem marcar.";

  /* Desenho da caixa de entrada: lista à esquerda (em cima no celular) e o e-mail aberto à direita */
  A.registrarCena("email", (c, ctx) => {
    const e = ctx.esc, id = "ac-cab-" + e(ctx.at.id);
    const nomeDe = ctx.plano(c.de || "").replace(/<.*$/, "").trim() || "Remetente";
    const lista = [{ de: nomeDe, assunto: ctx.plano(c.assunto || ""), hora: c.hora || "09:41", aberto: true }].concat((c.caixa || CAIXA).filter(m => m.de !== nomeDe));
    return `<div class="ac-inbox" role="group" aria-label="Caixa de entrada fictícia">
      <ul class="ac-caixa" role="list" aria-label="Lista de e-mails (ilustração)">${lista.map(m => `<li${m.aberto ? ' class="aberto" aria-current="true"' : ""}><b>${e(m.de)}</b><span>${e(m.assunto)}</span><small>${e(m.hora)}${m.aberto ? " · aberto" : ""}</small></li>`).join("")}</ul>
      <article class="ac-leitor" aria-label="E-mail aberto">
        <h4 class="ac-assunto">${ctx.texto(c.assunto)}</h4>
        <dl class="ac-cab-linhas">
          <div><dt>De</dt><dd>${ctx.texto(c.de)}</dd></div>
          <div><dt>Para</dt><dd>${ctx.texto(c.para || "voce@caixa.example")}</dd></div>
          <div><dt>Data</dt><dd>${ctx.texto(c.data || "hoje, 09:41")}</dd></div>
        </dl>
        ${c.cabecalho ? `<div class="ac-cab-box"><button type="button" class="btn ghost sm ac-cab-bt" data-alterna="${id}" aria-expanded="false" aria-controls="${id}">Ver cabeçalho</button><pre class="ac-cab-pre" id="${id}" hidden>${e(ctx.plano(c.cabecalho))}</pre></div>` : ""}
        <div class="ac-corpo">${ctx.texto(c.corpo)}</div>
        ${c.consentimento ? `<figure class="ac-consent"><figcaption>Tela que abre ao clicar (ilustração)</figcaption>
          <p class="ac-consent-tit"><b>${e(c.consentimento.app)}</b> quer acessar sua conta Nuvem Clara</p>
          <p class="ac-consent-ed">Editor: ${e(c.consentimento.editor)}</p>
          <ul>${c.consentimento.permissoes.map(p => `<li>${e(p)}</li>`).join("")}</ul>
          <p class="ac-consent-bts" aria-hidden="true"><span>Cancelar</span><span class="pri">Permitir</span></p></figure>` : ""}
        ${c.anexo ? `<p class="ac-anexo"><span aria-hidden="true">📎</span> Anexo: <b>${e(c.anexo.nome)}</b> <small>${e(c.anexo.tamanho || "")}</small></p>` : ""}
        ${ctx.status("Destino real")}
      </article>
    </div>`;
  });

  /* ------------------------- Posição 1: grifar ------------------------- */
  const grifar = [
    { id: "email-grifar-banco", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "email", de: "Banco Aurora <{{s1}}>", assunto: "{{s2}}", data: "hoje, 09:58",
        corpo: "{{s3}},\n\nDetectamos um acesso à sua conta a partir de um novo aparelho {{s4}}.\n\nPara manter sua conta ativa, {{s5}}.\n\nSe não regularizar em até 2 horas, {{s6}}.\n\n{{s10}}\nAtendimento: {{s7}} · {{s9}}\n{{s8}}",
        cabecalho: cab("Banco Aurora <seguranca@bancoaurora-alerta.example>", "voce@caixa.example", "{{s2}}", "bancoaurora-alerta.example") },
      trechos: [
        { id: "s1", texto: "seguranca@bancoaurora-alerta.example", suspeito: true, porque: "Lido da direita para a esquerda, o domínio é bancoaurora-alerta.example, e não bancoaurora.example. Um hífen e uma palavra a mais já fazem dele um site de outro dono." },
        { id: "s2", texto: ["Sua conta será bloqueada hoje", "Último aviso: bloqueio da conta"], suspeito: true, porque: "Pressa e medo logo no assunto. Banco de verdade não ameaça bloquear sua conta em poucas horas por e-mail." },
        { id: "s3", texto: ["Prezado cliente", "Caro correntista"], suspeito: true, porque: "Saudação genérica: o banco sabe seu nome. Quem manda para milhares de pessoas não sabe." },
        { id: "s4", texto: ["hoje, às 09h12", "ontem, às 21h40"], suspeito: false, porque: "Data e hora de um acesso são detalhe normal em aviso de segurança. \"Hoje\" sozinho não é pressa." },
        { id: "s5", texto: ["confirme seus dados neste link", "clique aqui e confirme sua senha"], suspeito: true, porque: "Pede para confirmar dados por um link do e-mail. Banco não pede senha nem dados por e-mail: abra o app você mesmo." },
        { id: "s6", texto: ["sua conta e seus cartões serão cancelados", "sua conta será encerrada"], suspeito: true, porque: "Ameaça com prazo curto: é para você agir sem pensar." },
        { id: "s7", texto: "segunda a sexta, das 8h às 20h", suspeito: false, porque: "Horário de atendimento é texto comum de rodapé." },
        { id: "s9", texto: "www.bancoaurora.example", suspeito: false, porque: "É o endereço oficial do banco, só escrito, sem link. Golpistas copiam o rodapé verdadeiro para parecer reais; o endereço em si não é o problema." },
        { id: "s10", texto: "Nunca compartilhe sua senha com ninguém.", suspeito: false, porque: "Conselho de segurança comum. Ele não pede nada; quem pede a senha é outro trecho." },
        { id: "s8", texto: "Banco Aurora S.A.", suspeito: false, porque: "O nome da empresa na assinatura é normal (e qualquer um pode escrever)." }
      ],
      porque: "Juntos, o domínio que só parece o do banco, a pressa, a ameaça e o pedido de dados por link entregam o golpe. Data, horário, o endereço oficial escrito no rodapé e o conselho de segurança existem em e-mail de verdade também, por isso não contam.",
      dica: "Recebeu aviso do banco? Feche o e-mail e abra o aplicativo do banco ou digite o endereço que você já conhece. Se houver algo, vai estar lá." },

    { id: "email-grifar-entrega", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "email", contexto: "Você comprou na Loja Vitrine (lojavitrine.example) e espera a entrega esta semana.", de: "Correio Veloz <{{t1}}>", assunto: "{{t2}} aguardando pagamento", data: "hoje, 10:22",
        corpo: "Olá, {{t3}}!\n\nSeu pedido {{t9}} está retido por falta de pagamento da {{t4}}.\n\n{{t5}}.\n\nPrevisão de entrega: {{t6}}\nSite oficial: {{t8}}\n\n{{t7}}",
        cabecalho: cab("Correio Veloz <rastreio@correioveloz.entregas-br.example>", "voce@caixa.example", "{{t2}} aguardando pagamento", "entregas-br.example") },
      trechos: [
        { id: "t1", texto: "rastreio@correioveloz.entregas-br.example", suspeito: true, porque: "O nome Correio Veloz está no começo, mas o dono é quem vem no fim: entregas-br.example. Leia o domínio da direita para a esquerda." },
        { id: "t2", texto: ["Encomenda CV-48213", "Objeto CV-77104"], suspeito: false, porque: "Número de encomenda é normal em aviso de entrega. O problema está no resto." },
        { id: "t3", texto: ["cliente Correio Veloz", "prezado(a) destinatário(a)"], suspeito: true, porque: "Saudação genérica: quem te manda o pedido sabe seu nome." },
        { id: "t9", texto: "da lojavitrine.example", suspeito: false, porque: "É mesmo a loja onde você comprou. Citar uma compra real não prova nada, mas também não é sinal de golpe." },
        { id: "t4", texto: ["taxa de reentrega de R$ 6,90", "taxa de liberação de R$ 4,99"], suspeito: true, porque: "Taxa pequena e inesperada é a isca clássica: parece barata demais para dar trabalho, e o golpe quer o cartão ou o Pix." },
        { id: "t5", texto: ["Pague via Pix em até 24 horas ou o objeto volta ao remetente", "Sem o pagamento, o pacote será devolvido amanhã"], suspeito: true, porque: "Prazo curto e ameaça de perder a encomenda: pressa para você não conferir." },
        { id: "t6", texto: ["hoje, das 8h às 18h", "amanhã, das 8h às 18h"], suspeito: false, porque: "Previsão de entrega com horário é informação comum." },
        { id: "t8", texto: "www.correioveloz.example", suspeito: false, porque: "É o site oficial, escrito sem link. Golpistas copiam o rodapé verdadeiro; o endereço em si não é o problema." },
        { id: "t7", texto: "Equipe Correio Veloz", suspeito: false, porque: "Assinatura com o nome da empresa é normal, mas não prova nada." }
      ],
      porque: "Remetente de outro dono, saudação genérica, uma taxinha surpresa e um prazo curto: é o golpe da encomenda taxada. Número do pedido, a loja onde você comprou, a previsão de entrega e o site oficial escrito no rodapé aparecem nos avisos reais também.",
      dica: "Encomenda de verdade se acompanha pelo site ou app de quem vendeu ou de quem entrega, digitando o endereço você mesmo. Nunca pague taxa por link de e-mail ou SMS." },

    { id: "email-grifar-caixa-cheia", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "email", de: "Suporte Nuvem Clara <{{u1}}>", assunto: "Aviso sobre a sua caixa de entrada", para: "marina@caixa.example", data: "hoje, 11:05",
        corpo: "Olá, {{u2}}.\n\nSua caixa de entrada atingiu o limite de espaço. Novas mensagens serão {{u3}}.\n\nPara liberar espaço grátis, {{u4}}.\n\n{{u7}}\n\n{{u5}}\n{{u6}}",
        cabecalho: cab("Suporte Nuvem Clara <suporte@nuvernclara.example>", "marina@caixa.example", "Aviso sobre a sua caixa de entrada", "nuvernclara.example") },
      trechos: [
        { id: "u1", texto: "suporte@nuvernclara.example", suspeito: true, porque: "Olhe de perto: \"nuvernclara\", com \"rn\" no lugar do \"m\". De longe parece nuvemclara.example, mas é outro domínio." },
        { id: "u2", texto: "Marina", suspeito: false, porque: "Usar seu nome não prova que é verdadeiro (o golpista pode saber), mas também não é sinal de golpe." },
        { id: "u3", texto: ["recusadas a partir das 18h", "devolvidas a partir das 17h"], suspeito: true, porque: "Prazo de horas para você agir correndo." },
        { id: "u4", texto: ["entre com sua senha atual aqui", "confirme seu login e senha neste link"], suspeito: true, porque: "Pede a senha por um link do e-mail. Para ver o espaço, você abre a sua conta pelo caminho de sempre." },
        { id: "u7", texto: "Dica: e-mails antigos com anexos grandes ocupam mais espaço.", suspeito: false, porque: "Dica comum e verdadeira. Não pede nada." },
        { id: "u5", texto: ["Este aviso automático foi enviado hoje, não responda.", "Mensagem automática de hoje: não é preciso responder."], suspeito: false, porque: "Frase comum em avisos automáticos, de verdade ou não. \"Hoje\" aqui é só a data." },
        { id: "u6", texto: "Equipe Nuvem Clara", suspeito: false, porque: "Assinatura comum. Não pesa nem para um lado nem para o outro." }
      ],
      porque: "O domínio com letra trocada (rn no lugar de m), o prazo de horas e o pedido de senha por link entregam o golpe. Seu nome, a dica de espaço e o aviso automático aparecem em e-mails reais também.",
      dica: "Desconfie de \"caixa cheia\" e \"senha expirando\". Abra o seu e-mail pelo app ou pelo endereço que você já usa e veja lá se há algum aviso." },

    { id: "email-grifar-legitimo-extrato", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "email", de: "Banco Aurora <{{v1}}>", assunto: "{{v2}}", para: "marina@caixa.example", data: "hoje, 06:30",
        corpo: "{{v3}}\n\nSeu extrato já pode ser consultado {{v4}}.\n\n{{v5}}\n\nBanco Aurora S.A. · {{v6}}",
        cabecalho: cab("Banco Aurora <avisos@bancoaurora.example>", "marina@caixa.example", "{{v2}}", "bancoaurora.example") },
      trechos: [
        { id: "v1", texto: "avisos@bancoaurora.example", suspeito: false, porque: "O domínio é bancoaurora.example, o mesmo do site oficial do banco que você já conhece, sem letra trocada nem palavra a mais." },
        { id: "v2", texto: ["Seu extrato de novembro está disponível", "Extrato mensal disponível hoje"], suspeito: false, porque: "Assunto informativo, sem pressa nem ameaça." },
        { id: "v3", texto: "Olá, Marina.", suspeito: false, porque: "Saudação com o nome. Não prova nada sozinha, mas não é sinal de golpe." },
        { id: "v4", texto: ["no aplicativo do Banco Aurora", "no app e no site do banco"], suspeito: false, porque: "Manda você ao app, pelo caminho de sempre, sem link para clicar." },
        { id: "v5", texto: ["Lembrete: nunca pedimos senha, token ou código por e-mail, SMS ou telefone.", "O Banco Aurora nunca pede sua senha por e-mail."], suspeito: false, porque: "Lembrete de segurança é comum em bancos de verdade." },
        { id: "v6", texto: "www.bancoaurora.example", suspeito: false, porque: "É o endereço oficial que você já conhece, só escrito, sem link." }
      ],
      porque: "Nada aqui pede senha, dinheiro ou pressa, e não há link para clicar: o e-mail só avisa e manda você ao app. É um e-mail legítimo. Desconfiar é bom, mas nem tudo é golpe. E lembre: o cabeçalho com SPF, DKIM e DMARC passando só mostra que veio do domínio bancoaurora.example; o que tranquiliza aqui é o domínio ser o oficial que você já conhece e o conteúdo não pedir nada.",
      dica: "Mesmo com e-mail legítimo, o hábito mais seguro é o mesmo: abrir o app do banco por conta própria. Se o e-mail não pede nada, você não perde nada fazendo assim." }
  ];

  /* ------------------------- Posição 2: inspecionar ------------------------- */
  const inspecionar = [
    { id: "email-inspecionar-loja", tipo: "inspecionar", titulo: "Inspecione o link",
      enunciado: "Passe o mouse, toque ou use Tab nos links para ver o destino real na barra de baixo. Se quiser, abra o cabeçalho.",
      cena: { tipo: "email", de: "Loja Vitrine <contato@lojavitrine-pedidos.example>", assunto: "Pedido 7781: problema no pagamento", data: "hoje, 13:17",
        corpo: "Olá!\n\nNão conseguimos aprovar o pagamento do seu pedido 7781. Para não perder os itens, confirme o cartão:\n\n{{l1}}\n\nDúvidas? Acesse a {{l2}}.\n\nLoja Vitrine",
        cabecalho: cab("Loja Vitrine <contato@lojavitrine-pedidos.example>", "voce@caixa.example", "Pedido 7781: problema no pagamento", "lojavitrine-pedidos.example") },
      links: [
        { id: "l1", texto: "Ver meu pedido", href: "https://www.lojavitrine.example.pedido-7781.example/cartao" },
        { id: "l2", texto: "Central de ajuda", href: "https://www.lojavitrine.example/ajuda" }
      ],
      pergunta: "Para onde o botão “Ver meu pedido” leva de verdade?",
      opcoes: [
        { id: "a", texto: "Para pedido-7781.example, já que o dono é o que vem no fim do endereço", certa: true, porque: "Isso. O dono do endereço é o que vem logo antes do fim: pedido-7781.example." },
        { id: "b", texto: "Para o site da Loja Vitrine, já que o endereço começa com www.lojavitrine.example", porque: "O começo não manda nada. Lido da direita para a esquerda, o domínio é pedido-7781.example; \"lojavitrine.example\" ali é só um pedaço do nome." },
        { id: "c", texto: "Para a loja: o cabeçalho mostra SPF, DKIM e DMARC passando", porque: "Passar na autenticação só prova que o e-mail saiu de lojavitrine-pedidos.example, um domínio que qualquer um pode registrar. Não diz nada sobre o link." },
        { id: "d", texto: "Para a loja, porque o outro link do e-mail (Central de ajuda) vai para o site dela", porque: "Golpes misturam um link verdadeiro para passar confiança. Cada link precisa ser olhado sozinho." }
      ],
      revelar: "Destino real: https://www.lojavitrine.example.pedido-7781.example/cartao → domínio de verdade: pedido-7781.example. O da loja seria lojavitrine.example.",
      porque: "O link do botão termina em pedido-7781.example: é outro site. O remetente também não é o da loja (lojavitrine-pedidos.example). A autenticação passando e a Central de ajuda verdadeira são distrações.",
      dica: "Antes de clicar, olhe o destino real e leia o domínio da direita para a esquerda, a partir do fim. Problema com pedido? Entre no site ou app da loja digitando o endereço." },

    { id: "email-inspecionar-protecao", tipo: "inspecionar", titulo: "Inspecione o link",
      enunciado: "Na sua empresa (suaempresa.example), todo link chega \"embrulhado\" pela proteção de links do e-mail. Inspecione o link e responda.",
      cena: { tipo: "email", de: "RH Comunicados <comunicados@suaempresa-rh.example>", assunto: "Ajuste no vale-refeição: confirme até sexta", para: "voce@suaempresa.example", data: "hoje, 15:40",
        corpo: "Olá,\n\nO vale-refeição teve reajuste. Para receber o novo valor, confirme seus dados no {{p1}} até sexta.\n\nAtenciosamente,\nRecursos Humanos",
        cabecalho: cab("RH Comunicados <comunicados@suaempresa-rh.example>", "voce@suaempresa.example", "Ajuste no vale-refeição: confirme até sexta", "suaempresa-rh.example") },
      links: [{ id: "p1", texto: "Portal do colaborador", href: "https://protecao-links.correio.example/?url=https%3A%2F%2Fportal-colaborador.acesso-rh.example%2Flogin&data=05%7C02%7Cvoce" }],
      pergunta: "O endereço começa com protecao-links.correio.example, o serviço que protege os links da empresa. O que isso quer dizer?",
      opcoes: [
        { id: "a", texto: "Que o destino real, depois de url=, é acesso-rh.example", certa: true, porque: "Isso. O embrulho é só a proteção. O destino de verdade está depois de url= e termina em acesso-rh.example." },
        { id: "b", texto: "Que o link já foi conferido pela proteção da empresa e está liberado", porque: "A proteção reescreve todos os links e confere na hora do clique, mas não garante nada: site novo de golpe passa. Leia o destino de dentro." },
        { id: "c", texto: "Que é golpe, porque link reescrito desse jeito costuma aparecer em e-mail falso", porque: "Na empresa, todo link chega embrulhado, inclusive os bons. O embrulho não diz nada; o destino de dentro diz." },
        { id: "d", texto: "Que a inspeção não resolve, então o melhor é perguntar ao RH pelo chat interno", parcial: 0.5, porque: "Perguntar pelo chat da empresa é boa atitude! Mas a inspeção já mostrava: o destino de dentro, acesso-rh.example, não é da empresa." }
      ],
      revelar: "Desembrulhado: https://portal-colaborador.acesso-rh.example/login → domínio de verdade: acesso-rh.example. O da empresa é suaempresa.example.",
      porque: "Links reescritos pela proteção de links têm o destino verdadeiro escondido depois de url=. Aqui ele termina em acesso-rh.example, que não é o domínio da empresa. O remetente também é de fora (suaempresa-rh.example).",
      dica: "Viu um link embrulhado? Procure o url= e leia o endereço de dentro, da direita para a esquerda. Na dúvida, abra o portal da empresa pelo favorito de sempre e reporte o e-mail à TI." },

    { id: "email-inspecionar-legitimo", tipo: "inspecionar", titulo: "Inspecione o link",
      enunciado: "Você está esperando uma entrega e sabe que o site oficial da transportadora é correioveloz.example (é o que está no app dela). Inspecione o link e o cabeçalho.",
      cena: { tipo: "email", de: "Correio Veloz <avisos@correioveloz.example>", assunto: "Sua encomenda CV-55120 saiu para entrega", para: "marina@caixa.example", data: "hoje, 08:02",
        corpo: "Olá, Marina!\n\nSua encomenda CV-55120 saiu para entrega e deve chegar hoje, entre 8h e 18h.\n\n{{r1}}\n\nNão é preciso pagar nada na entrega.\nCorreio Veloz",
        cabecalho: cab("Correio Veloz <avisos@correioveloz.example>", "marina@caixa.example", "Sua encomenda CV-55120 saiu para entrega", "correioveloz.example") },
      links: [{ id: "r1", texto: "Acompanhar entrega", href: "https://rastreio.correioveloz.example/CV-55120" }],
      pergunta: "O que a inspeção mostra?",
      opcoes: [
        { id: "a", texto: "Para correioveloz.example, porque é o fim do endereço que manda", certa: true, porque: "Isso. Lido da direita para a esquerda: example, correioveloz (o domínio oficial que você já conhece), e \"rastreio\" é só uma parte do mesmo site." },
        { id: "b", texto: "É golpe: há uma palavra antes do nome da empresa no endereço", porque: "O que vem à esquerda é subdomínio do mesmo dono. Perigoso é quando o nome da empresa está à esquerda e outro domínio no fim." },
        { id: "c", texto: "É seguro: o e-mail tem o nome e a assinatura da transportadora", porque: "Nome e aparência qualquer um copia. O que mostrou que o link é bom foi o domínio real bater com o oficial que você já conhecia." },
        { id: "d", texto: "Não dá para saber, porque só clicando se vê a página", porque: "Não precisa clicar: o destino real aparece ao passar o mouse, focar ou tocar no link." }
      ],
      revelar: "Destino real: https://rastreio.correioveloz.example/CV-55120 → domínio de verdade: correioveloz.example, igual ao domínio oficial que você já conhece.",
      porque: "O link termina no domínio oficial que você já conhecia, correioveloz.example, e o e-mail não pede pagamento, senha nem pressa. É um aviso legítimo. Comparar com o remetente não bastaria (remetente também se imita); a referência é o endereço oficial que você conhece por fora do e-mail.",
      dica: "Nem todo e-mail é golpe. Quando o domínio é o oficial que você já conhece e nada é pedido, tudo bem. Mesmo assim, abrir o app da loja ou da transportadora é um hábito que nunca falha." }
  ];

  /* ------------------------- Posição 3: decidir ------------------------- */
  const decidir = [
    { id: "email-decidir-troca-conta", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Você cuida dos pagamentos de uma loja. Chegou este e-mail do fornecedor de sempre.",
      cena: { tipo: "email", de: "Financeiro Papelaria Central <financeiro@papelariacentral.example>", assunto: "RE: Fatura 3310 — nova conta para pagamento", data: "hoje, 16:12",
        corpo: "Boa tarde!\n\nComo combinado, segue a fatura 3310 (R$ 18.400,00). Atenção: mudamos de banco. Por favor, pague na nova conta abaixo até amanhã:\n\nBanco Horizonte · Ag. 0001 · Conta 99812-3\n\nObrigada,\nPatrícia, Financeiro\nNovo telefone: (11) 90000-0142",
        cabecalho: cab("Financeiro Papelaria Central <financeiro@papelariacentral.example>", "compras@minhaloja.example", "RE: Fatura 3310 — nova conta para pagamento", "papelariacentral.example") },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Ligo para o telefone do fornecedor que já está no meu cadastro antes de pagar", certa: true, porque: "Isso. Confirmar por um canal que você já tinha, fora do e-mail, é o que barra a fraude. Só mude a conta depois dessa confirmação." },
        { id: "b", texto: "Pago na conta nova, já que o e-mail passou no DMARC", porque: "A conta de e-mail do fornecedor pode ter sido invadida. Aí o golpe sai do domínio certo e passa no DMARC. Troca de conta sempre se confirma por fora." },
        { id: "c", texto: "Respondo este e-mail pedindo que confirmem a troca antes de pagar", porque: "Se a conta foi invadida, quem responde é o golpista, e ele vai confirmar." },
        { id: "d", texto: "Ligo para o novo número da assinatura deste e-mail e confirmo a troca", porque: "O \"novo telefone\" veio no mesmo e-mail e pode ser do golpista. Use o telefone que você já tinha no cadastro." }
      ],
      porque: "É a fraude de pagamento (BEC): troca de conta, pressa e um \"novo telefone\" no próprio e-mail. Pode vir de um remetente conhecido de verdade, cuja conta foi invadida. Por isso o e-mail estar certo não basta.",
      dica: "Regra de ouro: mudança de conta bancária se confirma por telefone ou pessoalmente, com contato que você já tinha. Nunca pelo link, telefone ou resposta do mesmo e-mail." },

    { id: "email-decidir-anexo", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Você usa a Nuvem Clara para guardar fotos e não esperava nenhuma cobrança. Chegou este e-mail com anexo.",
      cena: { tipo: "email", de: "Nuvem Clara Cobrança <cobranca@nuvemclara-faturas.example>", assunto: "Fatura em atraso: evite o bloqueio dos seus arquivos", data: "hoje, 12:30",
        corpo: "Olá,\n\nSua assinatura está com pagamento em atraso. Para evitar a exclusão das suas fotos e arquivos em 48 horas, veja a fatura no anexo e regularize.\n\nNuvem Clara",
        anexo: { nome: "Fatura_8812.pdf.html", tamanho: "14 KB" },
        cabecalho: cab("Nuvem Clara Cobrança <cobranca@nuvemclara-faturas.example>", "voce@caixa.example", "Fatura em atraso: evite o bloqueio dos seus arquivos", "nuvemclara-faturas.example") },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Não abro o anexo e vejo minha conta pelo caminho de sempre", certa: true, porque: "Isso. Se a cobrança for real, ela aparece na sua conta. E você não abre um arquivo que não esperava." },
        { id: "b", texto: "Abro o anexo só para ver o valor; se pedir senha, fecho e apago o e-mail", porque: "O nome termina em .html: é uma página, não um PDF. Ela pode abrir uma tela falsa de login igualzinha à verdadeira, e aí já é tarde para perceber." },
        { id: "c", texto: "Encaminho para amigos que usam a Nuvem Clara, perguntando se receberam também", porque: "Encaminhar espalha o anexo perigoso. Melhor reportar como phishing e apagar." },
        { id: "d", texto: "Respondo pedindo a fatura em outro formato, assim não preciso abrir o anexo nem clicar", porque: "Responder confirma que seu e-mail está ativo e abre conversa com o golpista." }
      ],
      porque: "Remetente de outro domínio (nuvemclara-faturas.example), ameaça de apagar seus arquivos em 48 horas e um anexo \".pdf.html\", que é uma página disfarçada de PDF. Mas atenção: um PDF ou arquivo do Office de verdade também pode trazer link, QR Code ou macro. O sinal que conta é se você esperava esse anexo e se ele combina com uma conversa real.",
      dica: "Anexo que você não esperava, com pressa, não se abre. Olhe também o fim do nome (.html, .htm, .exe, .js, .zip, .iso), mas lembre que PDF e Office também carregam links e macros. Cobrança se confere dentro da sua conta, aberta por você." },

    { id: "email-decidir-permissao", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Alguém compartilhou uma planilha com você. Ao clicar em \"Abrir planilha\", apareceu esta tela de permissão.",
      cena: { tipo: "email", de: "Nuvem Clara <compartilhamento@nuvemclara.example>", assunto: "R. Lopes compartilhou \"Bônus 2027 — lista final\" com você", data: "hoje, 17:55",
        corpo: "R. Lopes (r.lopes.bonus@emailzinho.example) compartilhou uma planilha com você:\n\n\"Bônus 2027 — lista final\"\n\nPara abrir, o aplicativo Leitor de Planilhas Pro precisa da sua permissão.",
        consentimento: { app: "Leitor de Planilhas Pro", editor: "não verificado", permissoes: ["Ler, enviar e apagar seus e-mails", "Ver e baixar todos os seus arquivos", "Manter o acesso mesmo quando você não estiver usando o app"] },
        cabecalho: cab("Nuvem Clara <compartilhamento@nuvemclara.example>", "voce@caixa.example", "R. Lopes compartilhou \"Bônus 2027 — lista final\" com você", "nuvemclara.example") },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Cancelo e não autorizo, já que uma planilha não precisa disso; aviso a TI", certa: true, porque: "Isso. Uma planilha não precisa ler, enviar e apagar seus e-mails. Negar e avisar é o certo. Se já tivesse permitido, o passo seria remover o app em \"apps com acesso à conta\"." },
        { id: "b", texto: "Clico em Permitir, já que a tela é do site verdadeiro e não pede senha", porque: "A tela é verdadeira, mas quem pede é um app de terceiro, de editor não verificado. Permitir dá a ele a chave da sua conta sem precisar da senha." },
        { id: "c", texto: "Permito só desta vez para ver a planilha e depois troco a minha senha por garantia", porque: "Trocar a senha nem sempre corta o acesso de um app que você autorizou. O acesso fica até você remover o app." },
        { id: "d", texto: "Peço por e-mail para o R. Lopes confirmar que o app é seguro antes de permitir", porque: "Quem responde é quem mandou. Se for golpe, vai dizer que é seguro. E esse endereço nem é da sua empresa." }
      ],
      porque: "É o golpe da permissão (consentimento OAuth): o e-mail de compartilhamento até é real, mas o app pede acesso total ao seu e-mail e arquivos. Ninguém rouba sua senha: você mesmo daria a chave. A verificação em duas etapas também não segura isso.",
      dica: "Leia sempre o que um app pede antes de clicar em Permitir. Pedido grande para uma tarefa pequena é sinal de alerta. De tempos em tempos, revise os apps com acesso à sua conta e remova os que não reconhece." },

    { id: "email-decidir-legitimo-nf", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Na semana passada você fez o pedido 3310, de R$ 1.240,00, à Papelaria Central. O e-mail dela no seu cadastro é financeiro@papelariacentral.example. Chegou a nota fiscal.",
      cena: { tipo: "email", de: "Financeiro Papelaria Central <financeiro@papelariacentral.example>", assunto: "Nota fiscal do pedido 3310", data: "hoje, 09:15",
        corpo: "Bom dia!\n\nSegue em anexo a nota fiscal do pedido 3310, no valor de R$ 1.240,00, com vencimento dia 20. Os dados bancários são os mesmos do cadastro, sem nenhuma alteração.\n\nQualquer dúvida, estamos à disposição.\n\nPatrícia, Financeiro\nTel.: (11) 90000-0100",
        anexo: { nome: "NF-3310.pdf", tamanho: "92 KB" },
        cabecalho: cab("Financeiro Papelaria Central <financeiro@papelariacentral.example>", "compras@minhaloja.example", "Nota fiscal do pedido 3310", "papelariacentral.example") },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Pago pela conta do cadastro, porque valor e número batem com o meu pedido", certa: true, porque: "Isso. É um e-mail esperado, do endereço que já está no seu cadastro, com o valor do seu pedido, um PDF que combina com a compra e sem mudança de conta. O processo de sempre basta." },
        { id: "b", texto: "Apago sem abrir: anexo de fornecedor anda muito usado em golpe", porque: "Não é. Nota fiscal de um pedido que você fez, esperada e com o valor certo, é o anexo mais normal do mundo. Desconfiar de tudo também atrapalha." },
        { id: "c", texto: "Antes de pagar, ligo para o telefone do rodapé deste e-mail e confirmo a nota", porque: "Telefone que vem no próprio e-mail não serve para confirmar nada: se o e-mail fosse falso, o número também seria. Se um dia precisar confirmar, use o telefone do seu cadastro. Aqui nada mudou, então não precisa." },
        { id: "d", texto: "Peço por e-mail que mandem os dados bancários de novo, só para garantir o pagamento", porque: "Não precisa: a conta é a mesma do cadastro. E pedir dados bancários por e-mail cria o costume que o golpe da troca de conta usa." }
      ],
      porque: "Pedido que você fez, valor que você conhece, endereço que já está no seu cadastro e nada de troca de conta ou pressa: é legítimo. Remetente conhecido pode ser invadido, então o que muda tudo é se o e-mail pede algo diferente do normal. Este não pede.",
      dica: "Pague sempre pela conta que já está no cadastro. Se um dia vier pedido de conta nova, aí sim confirme por telefone com o contato que você já tinha, nunca com o número do e-mail." }
  ];

  /* ------------------------- Posição 4: ordenar ------------------------- */
  const ordenar = [
    { id: "email-ordenar-conta-email", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Você clicou num e-mail falso da Nuvem Clara e digitou a senha do seu e-mail pessoal. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "a", texto: "Trocar a senha do e-mail agora pelo app ou endereço de sempre e conferir o e-mail e o telefone de recuperação", porque: "Primeiro, tirar a chave da mão do golpista. A recuperação vai junto: se ele trocou, consegue pedir uma senha nova quando quiser." },
        { id: "b", texto: "Encerrar as sessões abertas em outros aparelhos e ativar a verificação em duas etapas", porque: "Derruba quem já entrou e dificulta a próxima tentativa." },
        { id: "c", texto: "Trocar a mesma senha nos outros sites onde você a repetia", porque: "Robôs testam a senha roubada em outros serviços em minutos: essas contas estão em risco agora." },
        { id: "d", texto: "Conferir regras de encaminhamento e respostas automáticas que você não criou", porque: "Golpistas deixam \"portas dos fundos\" para continuar lendo seus e-mails. Com a senha trocada e as sessões derrubadas, elas só vazam e-mails novos, então dá para conferir logo depois." },
        { id: "e", texto: "Reportar o e-mail, avisar seus contatos e ficar de olho em avisos de login nos próximos dias", porque: "Ajuda a barrar o golpe para outras pessoas, e um aviso de login estranho mostra se algo escapou." }
      ],
      porque: "A ordem segue a urgência: primeiro tirar o acesso do golpista (senha e sessões), depois proteger as outras contas onde a mesma senha abre a porta (eles testam rápido), em seguida fechar as portas dos fundos que podem ter ficado no e-mail e, por fim, avisar e vigiar.",
      dica: "Caiu? Respire e aja rápido, mas sem vergonha: quem age nos primeiros minutos evita quase todo o estrago. Use sempre o app ou o endereço oficial, nunca o link do e-mail." },

    { id: "email-ordenar-banco", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Num site falso do Banco Aurora, você digitou a senha do app e o código que chegou por SMS. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "a", texto: "Ligar para o banco pelo número do verso do cartão ou do app oficial e pedir o bloqueio", porque: "O banco consegue travar transações na hora. Cada minuto conta." },
        { id: "b", texto: "Trocar a senha pelo app oficial e encerrar as sessões e aparelhos conectados que você não reconhece", porque: "A senha que você digitou já está com o golpista, e ele pode ter cadastrado outro aparelho." },
        { id: "c", texto: "Conferir o extrato e contestar com o banco o que você não reconhece", porque: "Mostra se já houve prejuízo e começa a contestação." },
        { id: "d", texto: "Registrar boletim de ocorrência com prints e guardar o número do protocolo do banco", porque: "Ajuda a pedir o dinheiro de volta e registra o golpe." },
        { id: "e", texto: "Ficar de olho nos próximos dias: nova ligação \"do banco\" ou SMS com código é continuação do golpe", porque: "Golpistas voltam fingindo ser o banco para \"ajudar\" a resolver." }
      ],
      porque: "Primeiro o bloqueio (o golpista pode estar usando o código agora), depois trocar o acesso e derrubar sessões, depois ver e contestar o prejuízo, registrar a ocorrência e, por fim, vigiar as próximas tentativas.",
      dica: "Use só o número do verso do cartão ou do app. Nunca ligue para número que veio no e-mail, no SMS ou no site suspeito." },

    { id: "email-ordenar-trabalho", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "No trabalho, você digitou sua senha numa página falsa de login. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "a", texto: "Avisar a TI agora pelo canal oficial (telefone ou chat interno) que você digitou a senha", porque: "A TI consegue bloquear o acesso e ver se alguém já entrou. Não tenha vergonha: avisar rápido é o que mais ajuda." },
        { id: "b", texto: "Trocar a senha pelo portal oficial da empresa, como a TI orientar", porque: "Tira a senha roubada de circulação." },
        { id: "c", texto: "Encerrar as sessões abertas e revisar com a TI regras de encaminhamento e apps com acesso à conta", porque: "Derruba quem já entrou e fecha as portas dos fundos." },
        { id: "d", texto: "Reportar o e-mail com o botão de phishing para a equipe apagar a mensagem da caixa dos colegas", porque: "Outras pessoas podem ter recebido o mesmo e-mail." },
        { id: "e", texto: "Ficar de olho nos próximos dias e avisar a TI se aparecer pedido de aprovação de login que você não fez", porque: "Pedidos seguidos de aprovação são o golpista tentando passar pela verificação em duas etapas." }
      ],
      porque: "No trabalho, a primeira coisa é avisar a TI: ela age mais rápido e com mais ferramentas. Depois, trocar a senha como ela orientar, derrubar sessões e portas dos fundos, reportar para proteger os colegas e vigiar as próximas tentativas.",
      dica: "Guarde o contato da TI fora do e-mail (telefone, chat). Se a sua conta estiver nas mãos do golpista, responder e-mail não é um canal seguro." }
  ];

  A.registrarModulo({ id: "email", nome: "E-mail", icone: "mail", resumo: "Caixa de entrada: 4 atividades", posicoes: [grifar, inspecionar, decidir, ordenar] });
})();
