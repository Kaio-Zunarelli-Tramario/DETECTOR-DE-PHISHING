/* =====================================================================
   ISCA — Academia ISCA: mais casos para a trilha
   Acrescenta variantes às 4 posições dos três módulos já registrados,
   para a trilha mudar bastante de uma tentativa para a outra.
   Mesmo esquema de js/academia.js. Tudo inventado (endereços .example).
   ===================================================================== */
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const A = G.ISCA && G.ISCA.academia;
  if (!A || !A.modulos) return;
  const T = { grifar: "Grife o que é suspeito", inspecionar: "Inspecione o link", decidir: "O que você faz agora?", ordenar: "Ponha os passos na ordem" };
  const t = (id, texto, suspeito, porque) => ({ id, texto, suspeito, porque });
  const o = (id, texto, porque, certa) => (certa ? { id, texto, certa: true, porque } : { id, texto, porque });
  const p = (id, texto, porque) => ({ id, texto, porque });
  const auth = dom => `Authentication-Results: mx.caixa.example;\n  spf=pass smtp.mailfrom=${dom};\n  dkim=pass header.d=${dom};\n  dmarc=pass header.from=${dom}`;
  const cab = (de, assunto, dom) => `From: ${de}\nTo: voce@caixa.example\nSubject: ${assunto}\n` + auth(dom);
  const decidir = (id, enunciado, cena, opcoes, porque, dica) => ({ id, tipo: "decidir", titulo: T.decidir, enunciado, cena, pergunta: T.decidir, opcoes, porque, dica });
  const ordenar = (id, enunciado, passos, porque, dica) => ({ id, tipo: "ordenar", titulo: T.ordenar, enunciado, passos, porque, dica });
  const msg = (hora, texto, de) => ({ de: de || "ele", hora, texto });

  /* mods[id].posicoes = [grifar, inspecionar, decidir, ordenar]; o enunciado de grifar é o mesmo do módulo */
  const somar = (id, novas) => {
    const m = A.modulos().find(x => x.id === id); if (!m) return;
    novas.forEach((lista, i) => lista.forEach(v => {
      if (v.tipo === "grifar") v.enunciado = m.posicoes[i][0].enunciado;
      if (!m.posicoes[i].some(x => x.id === v.id)) m.posicoes[i].push(v);
    }));
  };

  /* ============================== E-MAIL ============================== */
  somar("email", [
    [
      { id: "email-grifar-reserva", tipo: "grifar", titulo: T.grifar,
        cena: { tipo: "email", de: "Hotel Mar Azul <{{s1}}>", assunto: "{{s2}}", data: "hoje, 18:20",
          corpo: "{{s3}}\n\n{{s4}}\n\nA operadora recusou o seu cartão. {{s5}} em {{s6}}.\n\n{{s7}}\n\n{{s8}}\n{{s9}}",
          cabecalho: cab("Hotel Mar Azul <reservas@hotelmarazul-confirma.example>", "{{s2}}", "hotelmarazul-confirma.example") },
        trechos: [
          t("s1", "reservas@hotelmarazul-confirma.example", true, "O hotel usa hotelmarazul.example. Com “-confirma” no nome, já é um endereço de outro dono."),
          t("s2", ["Sua reserva será cancelada em 6 horas", "Último aviso: reserva perto do cancelamento"], true, "Prazo curto no assunto, para você agir antes de conferir."),
          t("s3", ["Olá, Renata!", "Prezada Renata,"], false, "Seu nome pode ser verdadeiro e mesmo assim vir de um vazamento. Sozinho, não prova golpe nem segurança."),
          t("s4", "Reserva de 27 a 30 de dezembro, quarto para 2 pessoas.", false, "São os dados certos da sua reserva. Golpistas usam dados vazados para parecer reais, mas o trecho em si não pede nada."),
          t("s5", ["Informe o número do cartão e o código de trás", "Confirme o cartão com o código de segurança"], true, "Hotel não pede o código de segurança por e-mail. É o dado que falta para comprar no seu nome."),
          t("s6", "pagamento-reserva.example/mar-azul", true, "O endereço é de outro site: o nome do hotel só aparece depois da barra."),
          t("s7", ["Sem a confirmação, o quarto será vendido hoje", "Se não confirmar hoje, você perde o valor pago"], true, "Ameaça de perder a viagem: é pressão para você pagar sem ligar para o hotel."),
          t("s8", "Entrada a partir das 14h, com documento.", false, "Regra comum de hotel. Não pede nada."),
          t("s9", "Site do hotel: www.hotelmarazul.example", false, "É o endereço oficial, só escrito. Golpistas copiam o rodapé verdadeiro para parecer reais; compare com o remetente.")
        ],
        porque: "O endereço parecido, a pressa e o pedido do cartão num site de outro dono entregam o golpe. Os dados certos da reserva não provam que é o hotel: podem ter vindo de um vazamento.",
        dica: "Problema com reserva? Abra o app onde você reservou ou ligue para o hotel pelo telefone do site oficial." }
    ],
    [
      { id: "email-inspecionar-aerea", tipo: "inspecionar", titulo: T.inspecionar,
        enunciado: "Passe o mouse, toque ou use Tab nos links para ver o destino real na barra de baixo. Se quiser, abra o cabeçalho.",
        cena: { tipo: "email", de: "Voe Lux <avisos@voelux.example>", assunto: "Mudança no horário do seu voo LX 4021", data: "hoje, 08:05",
          corpo: "Olá, Renata!\n\nSeu voo de sábado mudou das 9h10 para as 10h40.\n\nVocê pode aceitar ou remarcar sem custo: {{l1}}\n\nSe preferir, abra o app ou procure o balcão. {{l2}}\n\nVoe Lux",
          cabecalho: cab("Voe Lux <avisos@voelux.example>", "Mudança no horário do seu voo LX 4021", "voelux.example") },
        links: [
          { id: "l1", texto: "Ver minha viagem", href: "https://www.voelux.example/minhas-viagens" },
          { id: "l2", texto: "Regras de remarcação", href: "https://ajuda.voelux.example/remarcacao" }
        ],
        pergunta: "A companhia usa voelux.example. O que os links mostram?",
        opcoes: [
          o("a", "Que os dois são do domínio da companhia, inclusive o que começa com ajuda", "Isso. Em ajuda.voelux.example, o dono continua sendo voelux.example: “ajuda” é só uma parte do site.", true),
          o("b", "Que um é falso, porque ajuda.voelux.example é diferente de www.voelux.example", "O que vem antes do domínio é escolhido pelo próprio dono. Os dois terminam em voelux.example."),
          o("c", "Que é golpe, já que mudança de voo por e-mail é uma isca conhecida", "É mesmo uma isca comum, mas aqui o remetente e os links são da companhia, e nada é cobrado."),
          o("d", "Que não dá para saber sem clicar", "Dá, sim: o destino aparece na barra antes do clique.")
        ],
        porque: "O remetente e os dois links terminam em voelux.example. Não há cobrança nem pedido de senha, e o e-mail ainda oferece o app e o balcão.",
        dica: "Leia o domínio de trás para a frente. O que vem antes dele (www, ajuda, conta) pertence ao mesmo dono." }
    ],
    [
      decidir("email-decidir-codigo-dispositivo", "Você trabalha numa empresa que usa a Nuvem Clara. Chegou este e-mail.",
        { tipo: "email", de: "Reuniões <convite@parceiro-eventos.example>", assunto: "Entre na reunião de alinhamento", data: "hoje, 14:02",
          corpo: "Olá!\n\nPara entrar na sala, siga os passos:\n\n1. Abra nuvemclara.example/dispositivo (página oficial)\n2. Digite o código HK7-Q2P\n3. Entre com a sua conta e aprove\n\nO código vale por 15 minutos.",
          cabecalho: cab("Reuniões <convite@parceiro-eventos.example>", "Entre na reunião de alinhamento", "parceiro-eventos.example") },
        [
          o("a", "Não digito o código, porque ele liga outro aparelho à minha conta", "Isso. O código foi gerado pelo golpista. Ao aprovar, você coloca o aparelho dele dentro da sua conta.", true),
          o("b", "Digito, já que a página é a oficial da Nuvem Clara e o endereço está certo", "A página é verdadeira, e é por isso que engana. O problema é o código, que foi criado por quem mandou o e-mail."),
          o("c", "Digito, porque a verificação em duas etapas vai barrar qualquer estranho", "Não barra: quem faz a verificação é você, e o acesso fica com o aparelho do golpista."),
          o("d", "Espero passar os 15 minutos e tento de novo", "Com um código novo o risco é o mesmo.")
        ],
        "É o golpe do código de dispositivo, que cresceu muito em 2026. Não há site falso nem roubo de senha: você mesmo autoriza o aparelho do golpista numa página verdadeira.",
        "Só digite código de dispositivo que apareceu num aparelho seu, que você acabou de ligar. Reunião não pede isso."),
      decidir("email-decidir-vazamento", "Você é cliente da Voe Lux (site oficial: voelux.example), que teve dados vazados na semana passada. Chegou este e-mail.",
        { tipo: "email", de: "Voe Lux Indenizações <acordo@voelux-indeniza.example>", assunto: "Você tem direito a R$ 1.500 pelo vazamento", data: "hoje, 10:31",
          corpo: "Prezada Renata, CPF final 00,\n\nPor causa do vazamento, você tem direito a R$ 1.500. Para receber, preencha seus dados bancários e a senha do app até hoje:\n\nvoelux-indeniza.example/receber\n\nVoe Lux",
          cabecalho: cab("Voe Lux Indenizações <acordo@voelux-indeniza.example>", "Você tem direito a R$ 1.500 pelo vazamento", "voelux-indeniza.example") },
        [
          o("a", "Apago e vejo no site oficial da Voe Lux se existe algum comunicado", "Isso. Quem confirma é o canal oficial, aberto por você.", true),
          o("b", "Preencho, já que eles sabem meu nome e o final do meu CPF, e isso só a empresa teria", "Depois do vazamento, esses dados estão também com os golpistas. Saber quem você é não prova nada."),
          o("c", "Preencho só a conta bancária, sem a senha", "Eles usam os dados para o próximo golpe, com uma ligação “do banco”."),
          o("d", "Respondo pedindo um documento da empresa, porque assim eu confirmo antes", "Quem responde é o golpista, e documento se falsifica em minutos.")
        ],
        "Depois de um vazamento de verdade vêm os golpes que usam a notícia e os seus dados. O domínio não é o da companhia, há prazo de um dia e pedido de senha.",
        "Seus dados vazaram? Espere mensagens mais convincentes nos meses seguintes e confirme tudo pelo app ou site oficial."),
      decidir("email-decidir-legitimo-ferias", "Você pediu férias na semana passada, e o domínio da sua empresa é suaempresa.example. Chegou este e-mail do RH.",
        { tipo: "email", de: "RH <rh@suaempresa.example>", assunto: "Férias de janeiro aprovadas", data: "hoje, 09:20",
          corpo: "Olá, Renata!\n\nSuas férias de 5 a 24 de janeiro foram aprovadas. O recibo está no portal do colaborador, em Documentos.\n\nBoas férias!\nEquipe de RH",
          cabecalho: cab("RH <rh@suaempresa.example>", "Férias de janeiro aprovadas", "suaempresa.example") },
        [
          o("a", "Abro o portal do colaborador como faço no dia a dia e vejo o recibo", "Isso. O e-mail combina com o que você pediu, e você entra pelo caminho de sempre.", true),
          o("b", "Denuncio como phishing, já que fala em documento e em aprovação", "Essas palavras sozinhas não fazem um golpe. Não há link, anexo, prazo nem pedido de dado."),
          o("c", "Respondo com meu CPF, porque assim o RH libera o recibo mais rápido", "Ninguém pediu o CPF. Não mande dado que não foi pedido."),
          o("d", "Apago e aviso o chefe", "É um e-mail legítimo, e você perderia a informação.")
        ],
        "Domínio da empresa, assunto esperado e nenhum pedido. Reconhecer o que é legítimo também faz parte do treino.",
        "Pergunte: eu esperava isto? Pede alguma coisa? Posso conferir pelo caminho de sempre? Aqui, tudo bate.")
    ],
    [
      ordenar("email-ordenar-codigo-dispositivo", "Você digitou um código que veio por e-mail e aprovou o acesso na conta do trabalho. Coloque os passos na ordem em que fazer.", [
        p("a", "Ligar para a TI e contar que aprovou um código de dispositivo", "A TI consegue cortar o acesso na hora, e a senha sozinha não resolve."),
        p("b", "Encerrar as sessões e remover os aparelhos que você não conhece", "O golpista entrou como um aparelho aprovado. É preciso tirar esse aparelho."),
        p("c", "Trocar a senha da conta pelo portal oficial", "Fecha a porta para uma nova entrada, depois que o aparelho dele já saiu."),
        p("d", "Conferir regras de encaminhamento e e-mails enviados enquanto ele tinha acesso", "Mostra o que foi lido ou enviado no seu nome."),
        p("e", "Avisar quem recebeu mensagem estranha sua", "Evita que o golpe passe para os colegas e clientes.")
      ], "Primeiro a TI e o corte do acesso. Só depois a senha, porque o aparelho aprovado continua dentro mesmo com a senha nova. Por fim, ver o estrago e avisar as pessoas.",
        "Trocar a senha não derruba sozinha um aparelho já aprovado. Encerre as sessões também."),
      ordenar("email-ordenar-cartao-reserva", "Num site falso de hotel, você digitou o número do cartão e o código de segurança. Coloque os passos na ordem em que fazer.", [
        p("a", "Bloquear o cartão no app do banco", "Corta novas compras na hora."),
        p("b", "Olhar a fatura e contestar as compras que não são suas", "Quanto antes contestar, mais fácil é cancelar."),
        p("c", "Pedir um cartão novo e trocar o cadastro nos sites que você usa", "O número antigo não serve mais."),
        p("d", "Avisar o hotel de verdade e o site onde reservou", "Eles conferem se a reserva segue valendo e alertam outros hóspedes."),
        p("e", "Guardar prints e registrar o boletim de ocorrência", "Serve de prova se o banco pedir.")
      ], "Primeiro travar o cartão, depois contestar, trocar o cartão, avisar o hotel e registrar o caso.",
        "Para reservas pela internet, prefira o cartão virtual: dá para apagar depois.")
    ]
  ]);

  /* ========================== SMS E LIGAÇÃO ========================== */
  somar("celular", [
    [
      { id: "celular-grifar-toque-fantasma", tipo: "grifar", titulo: T.grifar,
        cena: { tipo: "celular", app: "papo", contexto: "O Banco Aurora só tem um aplicativo, chamado Banco Aurora, na loja oficial do celular. Você não pediu nenhum atendimento.", contato: "Banco Aurora Cartões", numero: "+55 11 90000-0477", aviso: "Número fora dos seus contatos", hora: "15:44",
          msgs: [
            msg("15:40", "{{f1}} {{f2}}"),
            msg("15:41", "{{f3}}"),
            msg("15:41", "{{f4}}"),
            msg("15:42", "{{f5}}"),
            msg("15:43", "{{f6}} {{f7}}")
          ] },
        trechos: [
          t("f1", ["Boa tarde, Renata!", "Olá, Renata, tudo bem?"], false, "Educação e nome certo não provam nada, nem para um lado nem para o outro."),
          t("f2", "Sou do setor de cartões.", false, "Qualquer um escreve isso. O sinal está no que ele pede depois."),
          t("f3", ["Seu cartão vai ser bloqueado hoje por falta de validação", "Seu cartão perde a função aproximação hoje"], true, "Ameaça com prazo de um dia, para você obedecer sem conferir."),
          t("f4", ["Instale o app Proteção Cartões por este arquivo que vou mandar", "Baixe o Valida Cartão pelo link que envio aqui"], true, "Aplicativo fora da loja oficial e que não é o do banco: é o programa que rouba os dados."),
          t("f5", ["Depois encoste o cartão na parte de trás do celular e segure", "Aproxime o cartão do celular e deixe por 30 segundos"], true, "É assim que o app falso lê o cartão por aproximação e compra em outro lugar."),
          t("f6", ["E digite a senha do cartão no app para confirmar", "No fim, o app pede a senha do cartão"], true, "Com a senha, o golpista faz compras de valor alto."),
          t("f7", "Atendimento hoje até as 18h.", false, "Horário de atendimento é texto comum.")
        ],
        porque: "Ameaça de bloqueio, app fora da loja, cartão encostado no celular e senha: é o golpe do toque fantasma. O cumprimento e o horário aparecem em conversas reais e não contam.",
        dica: "Banco não pede para encostar o cartão no seu celular. Instale apps só pela loja oficial e fale com o banco pelo número do verso do cartão." }
    ],
    [
      { id: "celular-inspecionar-abono", tipo: "inspecionar", titulo: T.inspecionar,
        enunciado: "Toque (ou use Tab) no remetente e no link para ver os detalhes na barra de baixo.",
        cena: { tipo: "celular", app: "sms", rotulo: "Detalhes", contexto: "O 13º cai direto na sua conta-salário. O site do governo para trabalhadores, nesta história, é trabalho.example.", contato: "{{q1}}", hora: "08:15",
          msgs: [msg("08:14", "ABONO 2026: R$ 842,00 de diferença do seu 13o. Saque ate hoje: {{q2}}")] },
        links: [
          { id: "q1", texto: "TRABALHO", href: "nome escolhido por quem enviou. O nome que aparece no SMS pode ser inventado." },
          { id: "q2", texto: "trabalho.example-saque.example/abono", href: "https://trabalho.example-saque.example/abono" }
        ],
        pergunta: "O que a inspeção mostra?",
        opcoes: [
          o("a", "Que o site é example-saque.example, e trabalho é só um pedaço do nome", "Isso. O dono é o que vem logo antes do fim do endereço. O nome TRABALHO no remetente também se inventa.", true),
          o("b", "Que é do governo, já que o remetente aparece como TRABALHO e não como um número", "Quem manda o SMS escolhe esse nome. Ele não passa por conferência."),
          o("c", "Que é do governo, porque o endereço começa com trabalho.example", "O começo engana. Depois dele vem “-saque.example”, e isso muda o dono do site."),
          o("d", "Que falta o https no texto do SMS", "O https existe e não garante nada: site falso também tem.")
        ],
        revelar: "Remetente: nome TRABALHO, escolhido por quem enviou. Link: https://trabalho.example-saque.example/abono → domínio de verdade: example-saque.example.",
        porque: "O link parece do governo no começo, mas o domínio é example-saque.example. O 13º é pago pela empresa na sua conta, sem saque por link.",
        dica: "Leia o endereço a partir do fim. Dúvida sobre 13º ou abono? Fale com o RH ou abra o app oficial." }
    ],
    [
      decidir("celular-decidir-presente", "É semana de Natal. Uma pessoa na portaria diz que trouxe flores e chocolates para você e mandou esta mensagem.",
        { tipo: "celular", app: "papo", contexto: "Você não estava esperando presente, e a pessoa não diz quem mandou.", contato: "Entregas Flor do Vale", numero: "+55 11 90000-0518", aviso: "Número fora dos seus contatos", hora: "11:26",
          msgs: [msg("11:24", "Oi! Estou na portaria com um presente de Natal para você 🎁"), msg("11:25", "Só preciso que passe R$ 5,90 da entrega no cartão. O visor da maquininha está com defeito, mas o valor é esse mesmo.")] },
        [
          o("a", "Não passo o cartão e pergunto quem mandou, para confirmar com a pessoa", "Isso. Quem dá o presente paga a entrega. Sem ver o valor, você pode aprovar uma compra enorme.", true),
          o("b", "Passo o cartão, já que R$ 5,90 é um valor baixo e o risco é pequeno", "O valor falado é baixo. O digitado pode ser milhares de reais, e o visor quebrado esconde isso."),
          o("c", "Pago por aproximação, porque assim não preciso digitar a senha na maquininha", "Por aproximação também passa um valor alto, e você continua sem ver quanto é."),
          o("d", "Peço um desconto na taxa", "O problema não é o preço, é a maquininha sem valor visível.")
        ],
        "É o golpe do presente, comum no fim do ano. O brinde deixa a pessoa feliz e com pressa, e a maquininha com defeito esconde o valor verdadeiro.",
        "Presente não cobra de quem recebe. Sem ler o valor no visor, não digite a senha nem aproxime o cartão."),
      decidir("celular-decidir-pix-errado", "Caiu um Pix de R$ 300 na sua conta, de alguém que você não conhece. Logo depois, chegou esta mensagem.",
        { tipo: "celular", app: "papo", contexto: "No extrato do seu banco, o Pix de R$ 300 aparece mesmo, com um botão “Devolver”.", contato: "+55 62 90000-0290", aviso: "Número fora dos seus contatos", hora: "17:12",
          msgs: [msg("17:10", "Oi, desculpa! Mandei um Pix de R$ 300 para você sem querer 😥"), msg("17:11", "Pode devolver nesta chave da minha esposa? É urgente, é o dinheiro do aluguel.")] },
        [
          o("a", "Uso o botão Devolver do próprio Pix, no app do banco", "Isso. O dinheiro volta para a conta de onde saiu, e fica registrado que você devolveu.", true),
          o("b", "Mando R$ 300 para a chave da esposa, já que o dinheiro caiu mesmo na minha conta", "Ele pode contestar o primeiro Pix no banco e receber duas vezes: a sua transferência e o estorno."),
          o("c", "Fico com o dinheiro, porque o erro foi dele e eu não pedi nada", "Ficar com um dinheiro que não é seu pode dar problema na Justiça. Devolva pelo caminho certo."),
          o("d", "Bloqueio o contato e ignoro", "O valor segue na sua conta. Devolva pelo app ou fale com o banco.")
        ],
        "O Pix pode ter sido mesmo um engano ou o começo de um golpe. O botão Devolver resolve os dois casos: manda de volta para a mesma conta e deixa registro.",
        "Pix errado se devolve pelo botão do próprio Pix, nunca para outra chave."),
      decidir("celular-decidir-legitimo-entrega", "Você comprou uma cafeteira na Loja Vitrine e ela chega hoje. Recebeu esta mensagem dentro do app da loja.",
        { tipo: "celular", app: "Loja Vitrine · avisos", contexto: "O app da loja diz: “Hoje você recebe o pedido 7781. Informe o código de entrega ao entregador”.", contato: "Loja Vitrine", hora: "13:05",
          msgs: [msg("13:04", "Seu pedido 7781 está chegando! Código de entrega: 4417."), msg("13:04", "Diga o código só quando estiver com o pacote na mão.")] },
        [
          o("a", "Recebo o pacote, confiro e só então digo o código ao entregador", "Isso. É para isso que o código serve, e a ordem protege você.", true),
          o("b", "Não digo o código a ninguém, já que código que chega no celular é segredo meu", "Código de login é segredo. Este é da entrega e foi feito para o entregador, depois que o pacote está com você."),
          o("c", "Digo o código por telefone, porque assim o entregador já adianta a entrega", "Se disser antes, ele pode marcar como entregue sem entregar."),
          o("d", "Cancelo a compra por segurança", "É a sua compra, no app da loja, sem cobrança. Não há golpe aqui.")
        ],
        "O aviso está no app da loja, bate com a sua compra e não cobra nada. O código de entrega é diferente do código de login: leia para que ele serve.",
        "Todo código vem com uma explicação. Leia a frase inteira antes de decidir se pode dizer.")
    ],
    [
      ordenar("celular-ordenar-toque-fantasma", "Você instalou um app “do banco” por um arquivo, encostou o cartão no celular e digitou a senha. Coloque os passos na ordem em que fazer.", [
        p("a", "Colocar o celular em modo avião", "Corta a ligação do app falso com o golpista na mesma hora."),
        p("b", "De outro telefone, ligar para o número do verso do cartão e bloquear tudo", "O cartão e a senha estão com ele. O outro telefone evita usar o aparelho infectado."),
        p("c", "Apagar o app falso e, se puder, restaurar o celular", "Tira o programa que lê o cartão e as mensagens."),
        p("d", "Trocar as senhas do banco e do e-mail", "Só depois de limpar o celular, senão o app vê as novas."),
        p("e", "Contestar as compras e registrar o boletim de ocorrência", "Começa o pedido do dinheiro de volta.")
      ], "Cortar a conexão, bloquear o cartão por outro aparelho, limpar o celular, trocar as senhas e contestar. Trocar a senha antes de limpar entrega a senha nova.",
        "Aplicativo de banco vem só da loja oficial. Arquivo recebido por mensagem, não instale."),
      ordenar("celular-ordenar-pix-golpe", "Você fez um Pix e percebeu na hora que era golpe. Coloque os passos na ordem em que fazer.", [
        p("a", "Abrir o app do banco e contestar o Pix, pedindo a devolução por golpe (MED)", "O banco avisa o outro banco, que pode travar o dinheiro se ele ainda estiver lá."),
        p("b", "Ligar para o banco pelo número oficial e anotar o protocolo", "Reforça o pedido e deixa registro."),
        p("c", "Guardar a conversa, o comprovante e os dados de quem recebeu", "São as provas do que aconteceu."),
        p("d", "Registrar o boletim de ocorrência com essas provas", "O banco pode pedir, e a polícia junta os casos."),
        p("e", "Desconfiar de quem prometer recuperar o dinheiro cobrando taxa", "É um segundo golpe, feito com quem já perdeu dinheiro.")
      ], "No Pix, os primeiros minutos valem mais: conteste antes de tudo. Depois vêm o protocolo, as provas, a ocorrência e o cuidado com o golpe da recuperação.",
        "O pedido de devolução pode ser feito em até 80 dias, mas a chance é maior nos primeiros minutos.")
    ]
  ]);

  /* ========================= REDES E APLICATIVOS ========================= */
  somar("redes", [
    [
      { id: "redes-grifar-loja-natal", tipo: "grifar", titulo: T.grifar,
        cena: { tipo: "perfil", rede: "Mural", contexto: "A Loja Vitrine existe há 20 anos. O perfil oficial, indicado no site dela, é @lojavitrine.",
          nome: "{{s1}}", usuario: "{{s2}}", seguidores: "{{s4}}", criado: "{{s3}}",
          post: "{{s5}}\n{{s6}}\n{{s7}}\n{{s8}}\n{{s9}}" },
        trechos: [
          t("s1", "Loja Vitrine Natal", false, "O nome qualquer um escreve. O que identifica a conta é o @."),
          t("s2", ["@lojavitrine.natal2026", "@vitrine_outlet_natal"], true, "Não é o @lojavitrine que o site oficial indica."),
          t("s3", ["Entrou há 12 dias", "Conta criada há 9 dias"], true, "A loja tem 20 anos e a conta tem poucos dias."),
          t("s4", ["41 mil seguidores", "28 mil seguidores"], false, "Número de seguidores se compra. Aqui ele não ajuda nem atrapalha."),
          t("s5", ["Celular novo de R$ 3.200 por R$ 499!", "Cafeteira de R$ 900 por R$ 129!"], true, "Desconto fora da realidade: é a isca."),
          t("s6", ["Só hoje, restam 6 unidades", "Últimas 4 unidades, acaba à meia-noite"], true, "Contagem de estoque para apressar."),
          t("s7", ["Pagamento somente por Pix, direto no chat", "Aceitamos só Pix, chame no direct"], true, "Só Pix e fora do site: sem proteção se nada chegar."),
          t("s8", "Trocas em até 30 dias, com nota.", false, "Frase comum de loja. Ela não pede nada."),
          t("s9", "Envio hoje para todo o Brasil.", false, "Informação normal de entrega. “Hoje” aqui é só o dia do envio.")
        ],
        porque: "O @ diferente do oficial, a conta de poucos dias, o preço impossível, a pressa e o pagamento só por Pix no chat entregam a loja falsa. Seguidores, prazo de troca e envio aparecem em lojas de verdade.",
        dica: "Antes de comprar, abra o site da loja digitando o endereço e siga o perfil que ele indica." }
    ],
    [
      { id: "redes-inspecionar-convite", tipo: "inspecionar", titulo: "Inspecione o pedido de acesso",
        enunciado: "Leia a barra de endereço da página. Toque (ou use Tab) na rede e nos links para ver os detalhes na barra de baixo e responda.",
        cena: { tipo: "wifi", rotulo: "Detalhes", contexto: "Você está no Hotel Mar Azul. No cartão do quarto está escrito: rede HotelMarAzul_Hospedes, site hotelmarazul.example.",
          redes: [{ nome: "{{c1}}", protegida: false, sinal: 3, conectada: true }, { nome: "HotelMarAzul_Hospedes", protegida: true, sinal: 3 }],
          portal: { titulo: "Bem-vindo ao Hotel Mar Azul", endereco: "https://hotelmarazul.wifi-hospede.example/quarto", corpo: "Para liberar a internet, {{c2}}. Veja também o {{c3}}.", campos: ["Número do quarto", "Cartão de crédito"], botao: "Liberar internet" } },
        links: [
          { id: "c1", texto: "HotelMarAzul_Gratis", href: "aberta, sem senha · não é a rede escrita no cartão do quarto" },
          { id: "c2", texto: "confirme o cartão da reserva", href: "https://hotelmarazul.wifi-hospede.example/cartao" },
          { id: "c3", texto: "cardápio do restaurante", href: "https://www.hotelmarazul.example/restaurante" }
        ],
        pergunta: "O que você faz com esta página?",
        opcoes: [
          o("a", "Saio desta rede e uso a que está no cartão do quarto, sem digitar o cartão", "Isso. A rede tem outro nome, e o site é de wifi-hospede.example, não do hotel.", true),
          o("b", "Digito o cartão, já que o endereço tem https e começa com hotelmarazul", "O https só protege o caminho até o site, mesmo que ele seja falso. E o dono é wifi-hospede.example."),
          o("c", "Digito o cartão, porque o cardápio abre no site verdadeiro do hotel", "Um link verdadeiro no meio serve para dar confiança. O pedido do cartão vai para outro site."),
          o("d", "Digito só o número do quarto", "Já ajuda o golpista a ligar para o seu quarto fingindo ser a recepção.")
        ],
        revelar: "Rede conectada: HotelMarAzul_Gratis, aberta. No cartão do quarto: HotelMarAzul_Hospedes. Página: https://hotelmarazul.wifi-hospede.example → domínio de verdade: wifi-hospede.example.",
        porque: "Alguém criou uma rede com nome parecido e uma página que imita o hotel. Wi-Fi de hotel pede, no máximo, quarto e sobrenome, e não o cartão de crédito.",
        dica: "Confira o nome exato da rede na recepção ou no cartão do quarto. Pediu cartão ou senha? Saia." }
    ],
    [
      decidir("redes-decidir-hospedagem", "Você achou uma casa de praia para o Réveillon no site Casa & Mar. O anfitrião respondeu no chat.",
        { tipo: "celular", app: "Casa & Mar · chat", contexto: "O Casa & Mar só repassa o dinheiro ao anfitrião depois da sua entrada na casa.", contato: "Anfitrião Beto", numero: "★ 4,8 · 22 estadias", hora: "20:18",
          msgs: [msg("20:14", "Oi! A casa está livre de 29 a 2, sim 🌊"), msg("20:16", "Se fechar por fora do site, faço 25% mais barato. Metade no Pix hoje para segurar a data, tem outra família querendo.")] },
        [
          o("a", "Reservo pelo site, que segura o dinheiro até eu entrar na casa", "Isso. Se a casa não existir, o site devolve. Por fora, não há a quem recorrer.", true),
          o("b", "Faço o Pix da metade, já que ele tem nota 4,8 e várias estadias no site", "A conta pode ter sido invadida ou comprada. Por fora, a nota não protege você."),
          o("c", "Peço um vídeo da casa e faço o Pix, porque vídeo não dá para copiar", "Dá, sim: vídeos se copiam de outros anúncios e também se criam com IA."),
          o("d", "Mando só R$ 100 de sinal", "É menos dinheiro, mas perdido do mesmo jeito.")
        ],
        "O desconto e a “outra família” servem para tirar você do site e apressar o Pix. Dentro da plataforma, o pagamento fica protegido.",
        "Hospedagem de temporada: converse e pague dentro da plataforma. Convite para sair dela, denuncie."),
      decidir("redes-decidir-zip-cliente", "Você tem uma loja e atende pelo Papo Web no computador. Um cliente antigo mandou isto.",
        { tipo: "celular", app: "papo", contexto: "O número é o mesmo de sempre, mas ele nunca mandou arquivo assim.", contato: "Seu Antônio (cliente)", numero: "Salvo nos contatos", hora: "10:07",
          msgs: [msg("10:05", "Bom dia! Segue o pedido de orçamento."), msg("10:05", "📎 ORCAMENTO_1412.zip"), msg("10:06", "Abre no computador, no celular não funciona.")] },
        [
          o("a", "Não abro e ligo para o Seu Antônio, para saber se foi ele que mandou", "Isso. O computador dele pode estar infectado e mandando o vírus sozinho.", true),
          o("b", "Abro, já que o contato está salvo e eu converso com ele há anos neste número", "É assim que o vírus se espalha: pela conta de quem já foi infectado, para quem confia nele."),
          o("c", "Pergunto no chat se é seguro e abro se ele disser que sim, porque ele conhece o arquivo", "Quem responde pode ser o próprio golpista ou uma resposta automática. Confirme por ligação."),
          o("d", "Mando para o celular de um colega testar", "Você só passaria o risco para outra pessoa.")
        ],
        "Em 2026, vírus que roubam bancos se espalharam no Brasil assim: arquivo compactado, vindo de um contato conhecido e pedindo para abrir no computador.",
        "Arquivo inesperado, mesmo de conhecido: confirme por ligação. “Só abre no computador” é um sinal forte."),
      decidir("redes-decidir-legitimo-suporte-app", "Você abriu um pedido de ajuda no app Mercado Praça porque um produto veio quebrado. Veja a resposta no próprio app.",
        { tipo: "celular", app: "Mercado Praça · ajuda", contexto: "Seu pedido de ajuda é o 90211, aberto por você hoje de manhã, dentro do app.", contato: "Ajuda Mercado Praça", numero: "Atendimento 90211", hora: "14:33",
          msgs: [msg("14:31", "Olá, Renata! Recebemos as fotos do produto quebrado."), msg("14:32", "O valor volta para o mesmo cartão da compra em até 2 faturas. Você não precisa enviar mais nada.")] },
        [
          o("a", "Aguardo o estorno e acompanho o atendimento 90211 pelo app", "Isso. Foi você quem abriu o pedido, no app oficial, e nada foi pedido a mais.", true),
          o("b", "Mando o número do cartão, já que assim o estorno cai mais rápido", "Ninguém pediu. A loja já sabe em qual cartão devolver."),
          o("c", "Denuncio como suporte falso, porque golpistas também falam em estorno e cartão", "Falam, mas pedem dados ou levam você para outro app. Aqui a conversa está no app oficial e não pede nada."),
          o("d", "Procuro na internet o telefone do suporte para confirmar", "A busca pode mostrar anúncio com telefone falso. O caminho certo é o app, onde você já está.")
        ],
        "Atendimento aberto por você, dentro do app, com número que confere e sem pedido de dado: é legítimo.",
        "Suporte de verdade continua a conversa onde você começou. Desconfie de quem chega por fora oferecendo ajuda.")
    ],
    [
      ordenar("redes-ordenar-loja-falsa", "Você comprou por Pix numa loja falsa de uma rede social, e o perfil sumiu. Coloque os passos na ordem em que fazer.", [
        p("a", "Contestar o Pix no app do banco, pedindo a devolução por golpe", "Quanto antes, maior a chance de o dinheiro ainda estar na conta que recebeu."),
        p("b", "Salvar prints do perfil, do anúncio, da conversa e do comprovante", "O golpista apaga tudo rápido."),
        p("c", "Registrar o boletim de ocorrência com os prints", "Junta as provas num documento."),
        p("d", "Denunciar o perfil e o anúncio na rede social", "Ajuda a tirar a loja falsa do ar."),
        p("e", "Ignorar quem aparecer oferecendo recuperar o dinheiro por uma taxa", "É outro golpe, com quem já caiu no primeiro.")
      ], "Primeiro o dinheiro, depois as provas, a ocorrência e a denúncia. Por fim, cuidado com a falsa recuperação.",
        "Antes de comprar de loja nova: compare o preço, veja a idade do perfil e procure o CNPJ."),
      ordenar("redes-ordenar-zip-aberto", "Você abriu no computador um arquivo ORCAMENTO.zip que veio pelo mensageiro, e ele rodou um programa. Coloque os passos na ordem em que fazer.", [
        p("a", "Desligar o Wi-Fi ou tirar o cabo de rede do computador", "Corta o acesso do golpista e impede o vírus de mandar mensagens por você."),
        p("b", "Pelo celular, desconectar o computador da sua conta do mensageiro", "O vírus usa a versão web para se espalhar."),
        p("c", "Pelo celular, falar com o banco e trocar as senhas", "Usa um aparelho limpo, já que o computador pode estar gravando o que você digita."),
        p("d", "Avisar os contatos para não abrirem arquivo vindo de você", "Quebra a corrente do golpe."),
        p("e", "Limpar ou formatar o computador antes de voltar a usar o banco nele", "Só apagar o arquivo não tira o vírus que já rodou.")
      ], "Isolar o computador, derrubar a sessão do mensageiro, proteger o banco por outro aparelho, avisar as pessoas e só então limpar a máquina.",
        "Não use o computador infectado para trocar senhas: ele pode ver as novas.")
    ]
  ]);
})();
