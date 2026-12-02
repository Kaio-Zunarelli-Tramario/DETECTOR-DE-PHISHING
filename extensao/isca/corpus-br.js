/* =====================================================================
   ISCA — Base ampliada (Brasil, 2026)
   - Mais marcas e domínios oficiais
   - Fatos oficiais ("a empresa X nunca faz Y") com fonte
   - Modelos de golpes reais PARAFRASEADOS (sem dados de vítimas), a
     maioria registrada no Catálogo de Fraudes da RNP entre jun e out/2026
   - E-mails legítimos "difíceis" (avisos reais de banco, fatura, NF-e…)
     para a IA aprender o que NÃO é golpe
   ===================================================================== */
(function () {
  const K = window.ISCA;

  /* --------------------------- Fontes extras --------------------------- */
  Object.assign(K.SOURCES, {
    rnp: { name: "RNP — Catálogo de Fraudes (golpes reais por e-mail, jun–out/2026)", url: "https://catalogodefraudes.rnp.br/" },
    receita: { name: "Receita Federal — Recebi um e-mail suspeito (atualizado em 26/10/2026)", url: "https://www.gov.br/receitafederal/pt-br/assuntos/aduana-e-comercio-exterior/manuais/remessas-postal-e-expressa/e-golpe/recebi-um-e-mail-suspeito" },
    nubank: { name: "Nubank — Phishing: o que é e como funciona (atualizado em 13/10/2026)", url: "https://blog.nubank.com.br/phishing/" },
    mcom: { name: "Ministério das Comunicações — Ataque phishing: como identificar (jul/2026)", url: "https://www.gov.br/mcom/pt-br/noticias/noticias_alt/2026/julho/ataque-phishing-como-identificar-tentativas-de-fraude-na-internet" },
    santander: { name: "Santander — O que é phishing", url: "https://www.santander.com.br/blog/o-que-e-phishing" },
    itau: { name: "Itaú — Golpes na sua conta: roubo de dados", url: "https://www.itau.com.br/seguranca/golpes-na-sua-conta/roubo-dados" },
    febraban: { name: "Febraban — Golpes e fraudes", url: "https://portal.febraban.org.br/AntiFraude" },
    psl: { name: "Public Suffix List (Mozilla)", url: "https://publicsuffix.org/" },
    tranco: { name: "Tranco — ranking de domínios populares", url: "https://tranco-list.eu/" },
    unicode: { name: "Unicode UTS #39 — caracteres confundíveis", url: "https://www.unicode.org/reports/tr39/" }
  });

  /* ---------------------------- Marcas extras -------------------------- */
  K.BRANDS.push(
    { name: "Claro", re: /\b(claro|minha claro|claro net)\b/, domains: ["claro.com.br", "netcombo.com.br", "clarotv.com.br"], site: "claro.com.br" },
    { name: "Vivo", re: /\b(vivo fibra|vivo|meu vivo|telefonica)\b/, domains: ["vivo.com.br", "telefonica.com.br"], site: "vivo.com.br" },
    { name: "TIM", re: /\b(tim brasil|meu tim|operadora tim)\b/, domains: ["tim.com.br"], site: "tim.com.br" },
    { name: "Pedágio eletrônico (Sem Parar/ConectCar/Veloe)", re: /\b(sem parar|conectcar|veloe|move mais|pedagio digital|sistema nacional de pedagio|free flow)\b/, domains: ["semparar.com.br", "conectcar.com", "veloe.com.br", "movemais.com"], site: "site/app da sua tag ou da concessionária" },
    { name: "Febraban", re: /\b(febraban|federacao brasileira de bancos)\b/, domains: ["febraban.org.br"], site: "febraban.org.br" },
    { name: "Banco Pan", re: /\bbanco pan\b/, domains: ["bancopan.com.br"], site: "bancopan.com.br" },
    { name: "PagBank / PagSeguro", re: /\b(pagbank|pagseguro)\b/, domains: ["pagbank.com.br", "pagseguro.com.br", "pagseguro.uol.com.br"], site: "pagbank.com.br" },
    { name: "Neon", re: /\bbanco neon\b/, domains: ["neon.com.br"], site: "neon.com.br" },
    { name: "Smiles / LATAM Pass / Azul", re: /\b(smiles|latam pass|tudoazul|azul fidelidade)\b/, domains: ["smiles.com.br", "latam.com", "latampass.com", "voeazul.com.br"], site: "app do programa de milhas" },
    { name: "Porto Seguro", re: /\bporto seguro\b/, domains: ["portoseguro.com.br"], site: "portoseguro.com.br" },
    { name: "Binance", re: /\bbinance\b/, domains: ["binance.com"], site: "binance.com" },
    { name: "Zoom", re: /\bzoom\b/, domains: ["zoom.us", "zoom.com"], site: "zoom.us" },
    { name: "Steam", re: /\bsteam(community)?\b/, domains: ["steampowered.com", "steamcommunity.com"], site: "store.steampowered.com" }
  );
  // Ampliar regex de marcas existentes com os temas mais usados em 2026
  K.BRANDS.forEach(b => {
    if (b.name.startsWith("Receita")) b.re = /\b(receita federal|gov\.?br|ministerio da|governo federal|inss|meu inss|carteira de trabalho digital|simples nacional|guia das|pgdas|desenrola brasil|programa desenrola|e-?cac|rfb)\b/;
    if (b.name === "Bradesco") b.re = /\b(bradesco|next banco|bradescard|bradesco principal)\b/;
    if (b.name === "Banco do Brasil") b.re = /\b(banco do brasil|bb\.com\.br|ourocard|bb empresa|gerente digital bb|chave j)\b/;
  });

  // Hospedagens gratuitas fora da Public Suffix List (qualquer pessoa publica uma página)
  K.FREE_HOSTING_EXTRA = ["glitch.me", "weebly.com", "000webhostapp.com", "godaddysites.com", "canva.site", "jimdosite.com", "ipfs.dweb.link", "dweb.link", "storage.googleapis.com", "firebasestorage.app", "replit.dev", "mystrikingly.com", "wordpress.com", "sites.google.com", "site123.me", "tilda.ws", "webcindario.com", "atwebpages.com", "forms.gle", "docs.google.com/forms", "typedream.app", "wix.com", "blogspot.com.br", "linodeobjects.com", "digitaloceanspaces.com"];
  // Domínios legítimos de serviços de envio em massa (e-mail de marketing usa estes no Return-Path / links)
  K.ESP_DOMAINS = ["sendgrid.net", "mailchimp.com", "mcsv.net", "mcdlv.net", "list-manage.com", "amazonses.com", "sparkpostmail.com", "rsgsv.net", "salesforce.com", "exacttarget.com", "mktomail.com", "rdstation.com.br", "hubspotemail.net", "mailgun.org", "braze.com", "sailthru.com", "e-goi.com", "allin.com.br"];

  /* ---------------- Fatos oficiais (o que a empresa NUNCA faz) ---------- */
  K.OFFICIAL_FACTS = [
    { brand: "Receita Federal / gov.br", re: /\b(receita federal|rfb|remessa internacional|tributad[ao]|taxad[ao]|desembaraco|alfandeg\w*|minhas importacoes|imposto de importacao)\b/,
      senders: ["rfb.gov.br"], source: "receita",
      facts: ["A Receita Federal não envia e-mails nem cartas cobrando compras internacionais.",
              "E-mails da Receita só vêm de endereços @rfb.gov.br.",
              "A Receita não recebe pagamento de remessas por Pix, QR Code, depósito ou cartão: o pagamento é só no “Minhas Importações” dos Correios ou no site da transportadora autorizada.",
              "Ter seu nome, CPF e endereço corretos na mensagem NÃO prova que ela é verdadeira."] },
    { brand: "Correios", re: /\b(correios|sedex|minhas importacoes|encomenda (?:retida|taxada|tributada)|objeto (?:retido|taxado|tributado))\b/,
      senders: ["correios.com.br"], source: "receita",
      facts: ["Taxas de importação dos Correios são pagas somente em “Minhas Importações” (site ou app oficial dos Correios), nunca por link recebido."] },
    { brand: "Nubank", re: /\b(nubank|nu pagamentos|roxinho)\b/, senders: ["nubank.com.br", "nu.com.br"], source: "nubank",
      facts: ["O Nubank nunca pede senha, token ou código de segurança por ligação ou mensagem.",
              "O Nubank não pede para baixar aplicativo, fazer reconhecimento facial ou mandar Pix para desbloquear conta ou cancelar transação.",
              "Denúncias de golpe: denunciargolpes.nubank.com.br."] },
    { brand: "Santander", re: /\bsantander\b/, senders: ["santander.com.br"], source: "santander",
      facts: ["E-mails oficiais do Santander vêm de @santander.com.br.",
              "O banco não pede senha completa, dados do cartão ou código do token por e-mail, SMS ou WhatsApp.",
              "Mensagens suspeitas podem ser encaminhadas para suspeita@santander.com.br."] },
    { brand: "Itaú", re: /\b(itau|iti|itoken|personnalite)\b/, senders: ["itau.com.br", "itau.com", "iti.com.br"], source: "itau",
      facts: ["O Itaú não pede senha nem token por e-mail.", "Links oficiais do Itaú apontam para itau.com.br."] },
    { brand: "Febraban", re: /\b(febraban|federacao brasileira de bancos)\b/, senders: ["febraban.org.br"], source: "febraban",
      facts: ["A Febraban não é banco: não entra em contato com clientes para “procedimentos de segurança” e não oferece empréstimos (alerta da entidade, out/2026)."] },
    { brand: "Bancos em geral", re: /\b(banco|bancari[ao]|conta corrente|internet banking|cartao de credito|agencia)\b/, senders: [], source: "mcom",
      facts: ["Bancos não pedem senha, código de autenticação ou dados do cartão por mensagem (orientação do Ministério das Comunicações).",
              "Desconfie de aviso de bloqueio imediato, atualização urgente de cadastro, prêmio/reembolso inesperado e links encurtados."] }
  ];

  /* ------------------ Corpus extra: golpes reais (BR) ------------------
     [texto, rótulo, campanha, tipo]
     Textos reescritos com nossas palavras a partir dos relatos públicos. */
  const P = (t, c, ty) => [t, 1, c, ty || "deceptive"];
  const L = (t, c) => [t, 0, c, null];

  K.CORPUS.push(
    // ---- Correios / Receita (RNP 17006, 17007, 17050, 17069, 17079, 17090)
    P("Correios: sua encomenda internacional foi tributada pela alfândega. Pague para liberar a entrega. Consulte e pague os tributos pelo portal Minhas Importações via PIX com aprovação instantânea. Após 30 dias o objeto volta ao remetente", "Correios — encomenda tributada, pague via PIX (RNP jun–out/2026)"),
    P("Sua encomenda encontra-se parada devido a taxas não processadas. Você tem 72 horas para regularizar, senão o pacote será devolvido. Acessar portal", "Correios — taxas não processadas, 72h (RNP jun/2026)"),
    P("Seu pacote será devolvido ao remetente. O objeto internacional não pode ser despachado hoje porque o imposto não foi confirmado. Clique para gerar a guia de pagamento. Prazo de 8 dias para retirada", "Correios — guia de imposto não confirmado (RNP out/2026)"),
    P("Notificação de importação: sua encomenda foi fiscalizada e taxada. Quite os tributos para recebê-la. Protocolo de atendimento. Pagamento via PIX", "Correios — notificação de importação taxada (RNP out/2026)"),
    P("Encomenda taxada. Última chamada: 72h para devolução ao remetente. Pague a taxa de importação agora", "Correios — última chamada taxa (RNP ago/2026)"),
    P("Receita Federal informa: identificamos remessa internacional em seu CPF com imposto de importação pendente. Efetue o pagamento por QR Code PIX para evitar a apreensão da mercadoria", "Receita — imposto de importação por QR Code", "quishing"),
    P("Aviso aduaneiro: sua compra internacional ficou retida no desembaraço. O pagamento da taxa deve ser feito hoje pelo link, caso contrário seu nome será negativado", "Receita/Correios — retenção aduaneira + ameaça de negativação"),
    // ---- Simples Nacional / DAS (RNP 17048, 17051, 17056, 17061, 17080, 17084, 17087)
    P("Documento do Simples Nacional disponível. O DAS deste mês está em anexo, efetue o pagamento até o vencimento para evitar multa e juros", "Simples Nacional — DAS em anexo (RNP 2026)", "attachment"),
    P("Aviso de guia DAS não paga. A dívida poderá ser encaminhada para a União. O pagamento deve ser feito em até 1 dia útil após o vencimento", "Simples Nacional — DAS não pago, dívida com a União (RNP set–out/2026)", "attachment"),
    P("Escritório Contábil: segue em anexo o documento referente ao DAS para conferência e pagamento", "Falso escritório contábil — guia DAS (RNP out/2026)", "attachment"),
    P("Comunicado Simples Nacional: boleto anexado com o valor do imposto. Pague dentro do prazo para não perder o enquadramento", "Simples Nacional — boleto anexado (RNP ago/2026)", "attachment"),
    // ---- Receita / IR / restrição (RNP 17071)
    P("Comunicado de restrição financeira Banco Central e SERASA. Consta pendência no seu Imposto de Renda. Veja a certidão de intimação e o relatório de débitos em anexo. Sem regularização haverá bloqueio de contas, PIX e TED e multa de até 150%", "Receita — restrição financeira BC/Serasa com anexos (RNP set/2026)", "attachment"),
    // ---- Desenrola / dívidas no CPF (RNP 17067, 17091)
    P("Programa Desenrola Brasil: condição especial de quitação disponível para seu CPF. Pagamento via PIX. Acesse meu acordo. Se não regularizar, as restrições serão mantidas", "Desenrola Brasil falso — quitação via PIX (RNP out/2026)"),
    P("Notificação de débito renegociável: existem propostas para regularizar seu CPF com até 90% de desconto e nome limpo em 2 dias. Acessar plataforma oficial", "Desenrola falso — 90% de desconto (RNP set/2026)"),
    P("Serasa Limpa Nome: sua dívida tem desconto de 95% somente hoje. Pague via PIX e tenha o nome limpo em 48 horas", "Serasa falso — desconto relâmpago via PIX"),
    // ---- Pedágio / multas / CNH (RNP 17052–17058, 17065, 17066, 17072, 17075, 17088, 17089)
    P("Seu veículo tem passagens de pedágio sem pagamento. O débito será encaminhado ao DETRAN nas próximas horas, gerando multa e pontos na CNH. Consulte sua placa agora sem cadastro", "Pedágio sem pagamento → DETRAN (RNP out/2026)"),
    P("Pedágio pendente: pontos na CNH podem ser aplicados. Notificação urgente, consulte sua placa", "Pedágio pendente — pontos na CNH (RNP set/2026)"),
    P("Sua consulta encontrou informações de pedágio vinculadas aos seus dados. A falta de pagamento pode gerar multa e pontos. Consultar meus registros", "Pedágio — consulta de registros (RNP set/2026)"),
    P("Há informações de pedágio disponíveis para consulta. Existem passagens registradas com status pendente. Acessar área de consulta para evitar encargos", "Pedágio — passagens registradas pendentes (RNP ago/2026)"),
    P("Pendência na sua passagem eletrônica precisa ser quitada hoje. Notificação de autuação: evasão de pedágio é infração grave. Consultar detalhes e regularizar", "Sistema Nacional de Pedágio falso — evasão (RNP ago/2026)"),
    P("Free flow: identificamos passagem sem tag no pórtico eletrônico. Pague em até 24 horas para evitar multa gravíssima", "Free flow — passagem sem tag"),
    P("Suspensão de CNH em processamento. Regularize urgente. Há infração grave não regularizada e sua carteira será suspensa por até 12 meses", "DETRAN — suspensão de CNH em processamento (RNP out/2026)"),
    P("Aviso importante do DETRAN: CNH em processo de suspensão por excesso de velocidade. Regularizar situação da CNH", "DETRAN — CNH em suspensão por velocidade (RNP set/2026)"),
    P("Multas em aberto associadas ao seu CPF, com risco de suspensão da CNH e negativação do nome. Consultar infrações", "GOV.BR falso — multas no CPF (RNP set/2026)"),
    P("Carteira Digital de Trânsito: você possui multa com 40% de desconto até hoje. Pague por PIX pelo link abaixo", "CDT falsa — multa com desconto"),
    // ---- Bancos (RNP 17042, 17081, 17083, 17086, 17068, 17077)
    P("Atenção: existem informações a confirmar. Para a atualização da chave J, informe seu telefone e o melhor horário de retorno. Sem confirmação o acesso será bloqueado", "Banco do Brasil — chave J, responda com telefone (RNP out/2026)", "vishing"),
    P("Como parte das medidas contínuas de proteção, disponibilizamos uma atualização dos recursos de segurança. Para evitar bloqueio no app e no computador, acesse a atualização de segurança. Gerente Digital", "BB Empresa — atualização de segurança (RNP ago/2026)", "credential_harvest"),
    P("BB: última oportunidade, transforme seus pontos acumulados em dinheiro direto na conta. Seus pontos estão parados e perdem a validade em 3 dias. Resgatar meus pontos", "Banco do Brasil — pontos parados viram dinheiro (RNP out/2026)"),
    P("Parabéns, o seu perfil foi selecionado para o segmento Principal com cartões premium. Aceite o convite no portal com validação digital pelo computador", "Bradesco — convite para segmento premium (RNP out/2026)", "credential_harvest"),
    P("Hoje é o último dia para resgatar seus pontos. Resgate em 1 minuto por PIX, TED, milhas ou vale-compras. Confirmar meus pontos", "Livelo/Bradesco — pontos vencem hoje (RNP out/2026)"),
    P("Você vai perder seus pontos nesta data? Resgate em 3 cliques em cashback, passagens ou produtos. Quero resgatar", "Livelo/Bradesco — vai perder pontos (RNP set/2026)"),
    P("Itaú: sua fatura do cartão está disponível em PDF em anexo. Abra o arquivo para conferir os lançamentos", "Itaú — fatura falsa em PDF com malware", "attachment"),
    P("Open Finance: precisamos que você confirme seus dados bancários para manter o compartilhamento ativo. Confirme agora para não ter a conta suspensa", "Open Finance — confirmação de dados (Itaú/Bradesco)", "credential_harvest"),
    P("Nubank: identificamos uma compra suspeita no seu cartão. Para cancelar, ligue para a central ou responda com o código que você recebeu por SMS", "Nubank — compra suspeita, passe o código", "mitm_mfa"),
    P("Sua conta Nubank foi bloqueada preventivamente. Baixe o aplicativo de segurança e faça o reconhecimento facial para desbloquear", "Nubank — desbloqueio com app e reconhecimento facial", "credential_harvest"),
    P("Caixa: seu acesso ao internet banking expirou. Recadastre sua assinatura eletrônica e senha de 6 dígitos pelo link", "Caixa — recadastro de assinatura eletrônica", "credential_harvest"),
    P("Santander informa: dispositivo não reconhecido tentou acessar sua conta. Valide seu token e os dados do cartão para evitar o bloqueio", "Santander — dispositivo não reconhecido", "credential_harvest"),
    P("Valores a receber: o Banco Central identificou valores esquecidos no seu CPF. Informe sua chave PIX e pague a taxa de saque para liberar", "Valores a receber (Banco Central) falso"),
    P("Febraban informa: sua conta foi selecionada para o novo procedimento de segurança. Atualize seus dados no link para evitar suspensão", "Febraban falsa — procedimento de segurança"),
    P("Empréstimo pré-aprovado sem consulta ao SPC e Serasa. Para liberar o valor pague antes a taxa de cadastro via PIX", "Empréstimo falso — taxa antecipada"),
    // ---- Telecom / streaming (RNP 17041, 17055, 17060, 17070, 17074, 17078, 17085)
    P("Minha Claro Fatura: sua fatura está pronta com 18% de desconto pagando hoje até 23h59. Pague via PIX copia e cola ou boleto, liberação em 1 hora", "Claro — fatura com 18% de desconto hoje (RNP ago–set/2026)"),
    P("Veja: seu pagamento mensal Claro está disponível. O pagamento da conta não foi identificado, acesse sua conta para quitar. Ganhe desconto com débito automático", "Claro — pagamento não identificado (RNP out/2026)"),
    P("Vivo: sua nota fiscal já está disponível. Visualizar PDF ou baixar XML", "Vivo — falsa nota fiscal de serviço (RNP set/2026)", "attachment"),
    P("Problema com o banco emissor, verifique sua conta. O seu método de pagamento não funcionou, atualize agora mesmo para não perder o serviço. Atualizar método de pagamento", "Netflix — problema com o banco emissor (RNP out/2026)", "credential_harvest"),
    P("Pagamento não identificado, revise seus dados. Atualize o método de pagamento imediatamente para não perder o acesso", "Netflix — pagamento não identificado (RNP set/2026)", "credential_harvest"),
    P("TIM: sua linha será bloqueada por falta de pagamento. Regularize hoje com desconto pelo PIX", "TIM — linha bloqueada"),
    P("Enel: sua conta de luz está em atraso e o fornecimento será cortado amanhã. Pague a segunda via com desconto pelo PIX", "Conta de luz — corte amanhã"),
    // ---- E-commerce / NF-e (RNP 17045, 17076)
    P("Sua compra está a caminho. A nota fiscal eletrônica do pedido já está disponível. Ver detalhes da compra e baixar a nota", "Mercado Livre — NF-e para baixar (RNP out/2026)", "attachment"),
    P("Documento fiscal referente ao período. A nota fiscal eletrônica está disponível, baixe pelo botão ou pelo acesso alternativo. Se você não reconhece, ignore", "NF-e genérica para baixar (RNP ago/2026)", "attachment"),
    P("Shopee: você ganhou um cupom de R$ 500 no aniversário da loja. Resgate em até 2 horas confirmando seus dados de pagamento", "Shopee — cupom falso"),
    P("Magalu: seu pedido foi cancelado por falha no pagamento. Confirme os dados do cartão para reprocessar", "Magalu — pedido cancelado"),
    // ---- Genéricos / outros (RNP 17043, 17044, 17054, 17059, 17063, 17073)
    P("Verificação necessária: atualização da sua conta de e-mail. Sua conta será bloqueada sem a confirmação de identidade. Confirmar minha conta", "Conta de e-mail — verificação necessária (RNP set/2026)", "credential_harvest"),
    P("Os seus dados pessoais foram revelados devido a atividades suspeitas. Tenho um vídeo seu e vou enviar aos seus contatos se você não pagar em Bitcoin em 2 dias", "Sextorsão em Bitcoin (RNP set/2026)", "social_engineering"),
    P("A aguardar o pagamento. Você tem 48 horas para transferir o equivalente em Bitcoin, a transação não é rastreável", "Sextorsão — aguardando pagamento (RNP ago/2026)", "social_engineering"),
    P("Currículo para análise. Compartilho meu currículo em anexo, abra o arquivo pelo link para visualizar", "Falso currículo com link/anexo (RNP set/2026)", "attachment"),
    P("Acompanhamento de carga retida no posto fiscal. Inconsistência na GNRE e DIFAL. Prazo de 48 horas para regularizar, senão apreensão e auto de infração. Use o código de retenção no link", "Sefaz — carga retida GNRE/DIFAL (RNP ago/2026)"),
    P("Projeto Brasil: tenho um cliente que deseja investir no Brasil e procura um parceiro local. Responda este e-mail para receber os detalhes", "Investidor estrangeiro — isca de resposta (RNP ago/2026)", "social_engineering"),
    P("Sua caixa postal atingiu o limite. Mensagens novas estão sendo devolvidas. Valide sua conta pelo portal do webmail para liberar espaço", "Webmail — caixa cheia", "credential_harvest"),
    P("Documento compartilhado com você via OneDrive. Faça login com sua conta corporativa para visualizar a proposta", "OneDrive — documento compartilhado", "collab_apps"),
    P("Você recebeu uma mensagem de voz. Ouça a gravação fazendo login no portal", "Correio de voz falso", "collab_apps"),
    P("Assinatura pendente no DocuSign: contrato aguardando sua revisão. Acesse o documento com seu e-mail e senha", "DocuSign falso", "collab_apps"),
    P("Microsoft 365: sua senha expira hoje. Clique para manter a mesma senha", "Microsoft 365 — senha expira hoje", "credential_harvest"),
    P("Pix recebido aguardando confirmação. Para liberar o valor na sua conta, confirme seus dados bancários e a senha do cartão", "Pix aguardando confirmação"),
    P("Ganhe dinheiro avaliando produtos e curtindo vídeos. Renda extra de 300 reais por dia, chame no WhatsApp", "Tarefas pagas (golpe da renda extra)", "social_engineering"),
    P("Oi, sou eu, troquei de número. Pode me fazer um pix urgente? Te devolvo amanhã", "Falso parente — troquei de número", "social_engineering"),
    P("Atualização obrigatória do módulo de segurança. Instale o novo plugin para continuar acessando sua conta pelo computador", "Falso módulo de segurança bancário", "attachment"),
    P("Seu benefício do INSS foi bloqueado para prova de vida. Faça a validação biométrica pelo link para não perder o pagamento", "INSS — prova de vida falsa"),
    P("FGTS: você tem saque disponível. Informe CPF e dados bancários para receber hoje", "FGTS — saque falso"),
    P("Smiles: suas milhas expiram amanhã. Troque agora por produtos com frete grátis", "Programa de milhas — milhas expiram"),
    P("Binance: detectamos saque não autorizado. Verifique sua carteira e informe a frase de recuperação para bloquear", "Binance — frase de recuperação", "credential_harvest"),
    P("Steam: você foi denunciado por fraude e sua conta será banida. Faça login para contestar", "Steam — conta será banida", "credential_harvest"),
    P("Your Apple ID has been locked for security reasons. Verify your identity within 24 hours to avoid permanent suspension", "Apple ID locked (EN)", "credential_harvest"),
    P("We noticed unusual sign-in activity on your account. Confirm your password and payment information to restore access", "Unusual sign-in (EN)", "credential_harvest"),
    P("Final notice: your invoice is overdue. Download the attached HTML file to view and pay", "Overdue invoice HTML attachment (EN)", "attachment"),
    P("Your parcel is on hold due to unpaid customs duty. Pay the small fee now to schedule delivery", "Customs duty parcel (EN)"),

    // ---- Legítimos "difíceis" (mesmo assunto, sem golpe)
    L("Sua fatura fechou. O valor e a data de vencimento estão disponíveis no app. Pague pelo aplicativo ou pelo código de barras da fatura", "Banco — fatura fechou (legítimo)"),
    L("Seu extrato mensal já está disponível no aplicativo e no internet banking. Nunca pedimos sua senha por e-mail", "Banco — extrato disponível (legítimo)"),
    L("Compra aprovada no seu cartão final 1234 no valor de 89,90 em Supermercado. Se não reconhece, fale com a gente pelo app", "Banco — compra aprovada (legítimo)"),
    L("Seu Pix de 150 reais para Maria foi concluído. O comprovante está no app", "Banco — Pix enviado (legítimo)"),
    L("Lembrete: sua fatura vence em 3 dias. Se já pagou, desconsidere. Acesse o app para ver os detalhes", "Banco — lembrete de vencimento (legítimo)"),
    L("Informamos que alteramos as tarifas do pacote de serviços a partir do próximo mês, conforme regras do Banco Central. Consulte a tabela no site", "Banco — aviso de tarifas (legítimo)"),
    L("Seu cartão novo foi enviado e chega em até 10 dias úteis. Desbloqueie pelo app quando receber", "Banco — cartão enviado (legítimo)"),
    L("Seus pontos foram creditados. Você acumulou 1.200 pontos neste mês e pode consultar o extrato no app", "Programa de pontos — crédito (legítimo)"),
    L("Seus pontos vencem no fim do mês. Veja as opções de troca entrando no aplicativo do programa", "Programa de pontos — vencimento informativo (legítimo)"),
    L("Objeto postado: seu pedido foi entregue aos Correios e pode ser acompanhado pelo código de rastreio no site ou app dos Correios", "Correios — objeto postado (legítimo)"),
    L("Seu pedido saiu para entrega e deve chegar hoje até as 20h", "Loja — saiu para entrega (legítimo)"),
    L("Pedido entregue. Conte o que achou da sua compra avaliando o produto no app", "Loja — entregue (legítimo)"),
    L("Segue a nota fiscal da sua compra em PDF. Obrigado por comprar com a gente", "Loja — NF-e enviada (legítimo)"),
    L("Prezado cliente, segue em anexo a guia do DAS de outubro para pagamento até o dia 20. Qualquer dúvida estamos à disposição. Contabilidade Silva", "Contador real — DAS mensal (legítimo)"),
    L("Oi, tudo bem? Segue o boleto do aluguel deste mês, vencimento dia 10", "Imobiliária — boleto aluguel (legítimo)"),
    L("Sua conta de outubro já está disponível. Valor e código de barras no app da operadora. Cadastre o débito automático se preferir", "Operadora — conta disponível (legítimo)"),
    L("Não conseguimos processar seu pagamento. Atualize sua forma de pagamento nas configurações da conta quando puder. Seu plano segue ativo por 7 dias", "Streaming — falha de pagamento real (legítimo)"),
    L("Novo acesso à sua conta Microsoft a partir de um novo dispositivo. Se foi você, ignore. Caso contrário, revise a atividade recente em account.microsoft.com", "Microsoft — alerta de segurança (legítimo)"),
    L("Alerta de segurança: um novo login foi feito no Windows. Se não foi você, verifique sua conta em myaccount.google.com", "Google — alerta de segurança (legítimo)"),
    L("Seu código de verificação é 482913. Não compartilhe este código com ninguém, nem com nossa equipe", "Código OTP solicitado (legítimo)"),
    L("Recebemos uma solicitação para redefinir sua senha. Se não foi você, ignore este e-mail, sua senha continua a mesma", "Redefinição de senha pedida (legítimo)"),
    L("Sua declaração do Imposto de Renda foi recebida. Acompanhe o processamento pelo e-CAC ou app Meu Imposto de Renda", "IR — recibo de entrega (legítimo)"),
    L("Seu agendamento no Poupatempo está confirmado para quinta-feira às 9h. Leve documento com foto", "Serviço público — agendamento (legítimo)"),
    L("Você tem uma nova mensagem no portal do aluno sobre a matrícula do próximo semestre", "Universidade — portal (legítimo)"),
    L("Nova vaga que combina com seu perfil: analista de dados em São Paulo. Veja a vaga no LinkedIn", "LinkedIn — alerta de vaga (legítimo)"),
    L("Fulano compartilhou a pasta Projeto 2027 com você. Abrir no Drive", "Drive — compartilhamento interno (legítimo)"),
    L("Convite: reunião de alinhamento sexta às 15h no Teams. Aceitar ou recusar no calendário", "Teams — convite (legítimo)"),
    L("Black Friday: até 50% em eletrônicos no site e no app. Ofertas válidas até domingo", "Varejo — promoção (legítimo)"),
    L("Seu recibo de pagamento: plano anual renovado. Obrigado por continuar com a gente", "SaaS — recibo (legítimo)"),
    L("Sua viagem está confirmada. Cartão de embarque disponível 48 horas antes do voo no app da companhia", "Companhia aérea — viagem (legítimo)"),
    L("Pessoal, a planilha do orçamento foi atualizada com os valores do fornecedor. Revisem até amanhã", "Trabalho — orçamento (legítimo)"),
    L("Segue em anexo o contrato revisado com as alterações que discutimos na reunião. Aguardo seu retorno", "Trabalho — contrato revisado (legítimo)"),
    L("Fatura do condomínio de novembro disponível no portal do condômino. Vencimento dia 5", "Condomínio — boleto (legítimo)"),
    L("Seu exame está pronto. Consulte o resultado no site do laboratório com o protocolo do atendimento", "Laboratório — resultado (legítimo)"),
    L("Thanks for your payment. Your receipt is available in your account dashboard", "Payment receipt (EN, legítimo)"),
    L("A new sign-in to your account was detected. If this was you, no action is needed", "Sign-in notice (EN, legítimo)"),
    L("Your monthly statement is ready. Log in to the app to view it", "Statement ready (EN, legítimo)")
  );
})();
