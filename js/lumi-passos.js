/* =====================================================================
   ISCA — Guias passo a passo da Lumi, com telinhas desenhadas
   Cada passo vira uma tela de celular simplificada (desenho do ISCA, não print de app),
   com o item a tocar destacado. Os nomes dos menus podem mudar um pouco entre versões
   e entre Android e iPhone; quando mudam, o guia diz o que procurar.
   Formato: { id, t (título), quando (regex que a pergunta precisa ter, já sem acento),
              card (cartão da Lumi relacionado), passos: [{ app, tela, itens, toque, txt }], fim }
   ===================================================================== */
(function () {
  const K = (window.ISCA = window.ISCA || {});
  K.LUMI_PASSOS = [
    {
      id: "wpp_2etapas", t: "Ativar a confirmação em duas etapas no WhatsApp", card: "whatsapp_clonado",
      quando: [/\b(?:whatsapp|zap|wpp)\b/, /\b(?:duas etapas|2 etapas|dois fatores|pin|verificacao|confirmacao|proteger|seguranca|clonar|clonem)\b/],
      passos: [
        { app: "WhatsApp", tela: "Conversas", itens: ["Conversas", "Atualizações", "Comunidades", "Configurações"], toque: 3, txt: "Abra o WhatsApp e toque em <b>Configurações</b> (no Android fica no menu <b>⋮</b>, no iPhone é a aba de baixo)." },
        { app: "WhatsApp", tela: "Configurações", itens: ["Conta", "Privacidade", "Conversas", "Notificações"], toque: 0, txt: "Toque em <b>Conta</b>." },
        { app: "WhatsApp", tela: "Conta", itens: ["Notificações de segurança", "Chaves de acesso", "Confirmação em duas etapas", "Mudar número"], toque: 2, txt: "Toque em <b>Confirmação em duas etapas</b>." },
        { app: "WhatsApp", tela: "Duas etapas", itens: ["Ativar"], toque: 0, txt: "Toque em <b>Ativar</b>, crie um <b>PIN de 6 números</b> que só você sabe e confirme." },
        { app: "WhatsApp", tela: "E-mail", itens: ["Adicionar e-mail", "Pular"], toque: 0, txt: "Cadastre um <b>e-mail</b>: é ele que te salva se esquecer o PIN." }
      ],
      fim: "Pronto: mesmo que alguém consiga o código do SMS, não entra sem o seu PIN. <b>Nunca</b> passe esse PIN nem o código de 6 dígitos para ninguém."
    },
    {
      id: "wpp_denunciar", t: "Denunciar e bloquear um golpista no WhatsApp", card: "denunciar",
      quando: [/\b(?:whatsapp|zap|wpp)\b/, /\b(?:denunci\w*|bloque\w*|reportar)\b/],
      passos: [
        { app: "WhatsApp", tela: "Conversa", itens: ["(nome ou número no topo)", "Oi mãe, troquei de número…", "Me faz um Pix?"], toque: 0, txt: "Abra a conversa e toque no <b>nome ou número</b> lá em cima." },
        { app: "WhatsApp", tela: "Dados do contato", itens: ["Mídia, links e docs", "Mensagens temporárias", "Bloquear", "Denunciar"], toque: 3, txt: "Role até o fim e toque em <b>Denunciar</b>." },
        { app: "WhatsApp", tela: "Denunciar", itens: ["☑ Bloquear e apagar a conversa", "Denunciar"], toque: 1, txt: "Deixe marcado <b>bloquear</b> e confirme em <b>Denunciar</b>. O WhatsApp recebe as últimas mensagens para investigar." }
      ],
      fim: "Se o golpista usou o nome ou a foto de alguém, avise essa pessoa por outro caminho (ligação, pessoalmente). Se você perdeu dinheiro, faça também o boletim de ocorrência."
    },
    {
      id: "wpp_recuperar", t: "Recuperar um WhatsApp clonado", card: "whatsapp_clonado",
      quando: [/\b(?:whatsapp|zap|wpp)\b/, /\b(?:clonad\w*|clonaram|roubaram|invadi\w*|hackea\w*|recuper\w*|perdi (?:o|meu) (?:acesso|whatsapp|zap))\b/],
      passos: [
        { app: "WhatsApp", tela: "Boas-vindas", itens: ["Concordar e continuar"], toque: 0, txt: "No <b>seu</b> celular, abra o WhatsApp (ou reinstale) e entre de novo com o <b>seu número</b>." },
        { app: "WhatsApp", tela: "Código por SMS", itens: ["_ _ _  _ _ _", "Reenviar SMS", "Me ligue"], toque: 0, txt: "Digite o <b>código de 6 números</b> que chega por SMS. Ao entrar, o golpista é desconectado." },
        { app: "WhatsApp", tela: "PIN", itens: ["Digite o PIN de duas etapas", "Esqueceu o PIN?"], toque: 1, txt: "Se pedir um <b>PIN que você não criou</b>, o golpista ativou as duas etapas: toque em <b>Esqueceu o PIN?</b>. Sem o e-mail, o WhatsApp libera depois de <b>7 dias</b>." },
        { app: "WhatsApp", tela: "Configurações", itens: ["Conta", "Confirmação em duas etapas", "Aparelhos conectados"], toque: 2, txt: "Já dentro: confira <b>Aparelhos conectados</b> e saia dos que você não conhece. Depois ative <b>suas</b> duas etapas." }
      ],
      fim: "Avise seus contatos por outro caminho (Instagram, ligação) que o número foi clonado e que <b>ninguém</b> deve fazer Pix pedido por ele."
    },
    {
      id: "pix_med", t: "Pedir a devolução de um Pix de golpe (MED)", card: "pix_med",
      quando: [/\bpix\b/, /\b(?:devolu\w*|devolv\w*|contest\w*|med|recuper\w*|estorn\w*|golpe|cai|paguei|fiz)\b/],
      passos: [
        { app: "App do banco", tela: "Início", itens: ["Pix", "Extrato", "Cartões", "Ajuda"], toque: 0, txt: "Abra o app do <b>seu</b> banco o quanto antes (as primeiras horas contam) e entre na área <b>Pix</b>." },
        { app: "App do banco", tela: "Pix", itens: ["Pagar", "Receber", "Minhas transações", "Fui vítima de golpe"], toque: 3, txt: "Procure <b>Contestar Pix</b>, <b>Fui vítima de golpe</b> ou <b>Minhas transações</b>: o nome muda de banco para banco." },
        { app: "App do banco", tela: "Pix enviado", itens: ["R$ 450,00 para Fulano", "Comprovante", "Contestar este Pix"], toque: 2, txt: "Abra o Pix do golpe e peça a <b>contestação</b> (é o MED, o Mecanismo Especial de Devolução)." },
        { app: "App do banco", tela: "Contestação", itens: ["Conte o que aconteceu", "Enviar"], toque: 1, txt: "Explique em poucas linhas e <b>anote o protocolo</b>. Não achou no app? Ligue no número do <b>verso do cartão</b>." }
      ],
      fim: "Depois, registre o <b>boletim de ocorrência</b> (a delegacia online do seu estado aceita) e guarde prints da conversa. O banco analisa e, se ainda houver dinheiro na conta do golpista, devolve."
    },
    {
      id: "google_2etapas", t: "Ativar a verificação em duas etapas da conta Google (Gmail)", card: "mfa",
      quando: [/\b(?:google|gmail|android|youtube)\b/, /\b(?:duas etapas|2 etapas|dois fatores|2fa|mfa|verificacao|proteger|seguranca)\b/],
      passos: [
        { app: "Navegador", tela: "myaccount.google.com", itens: ["Página inicial", "Informações pessoais", "Segurança", "Privacidade"], toque: 2, txt: "Entre em <b>myaccount.google.com</b> (digite o endereço) e toque em <b>Segurança</b>." },
        { app: "Conta Google", tela: "Segurança", itens: ["Atividade recente", "Verificação em duas etapas", "Senha", "Seus dispositivos"], toque: 1, txt: "Toque em <b>Verificação em duas etapas</b>." },
        { app: "Conta Google", tela: "Duas etapas", itens: ["Ativar a verificação em duas etapas"], toque: 0, txt: "Toque em <b>Ativar</b> e siga: o Google confirma pelo seu celular." },
        { app: "Conta Google", tela: "Mais opções", itens: ["Chaves de acesso", "App autenticador", "Códigos de backup"], toque: 2, txt: "Gere os <b>códigos de backup</b> e guarde fora do celular (papel, cofre de senhas)." }
      ],
      fim: "Se alguém pedir um código do Google por mensagem ou ligação, é golpe: o código é só para você digitar no site oficial."
    },
    {
      id: "insta_2fa", t: "Ativar a autenticação de dois fatores no Instagram", card: "mfa",
      quando: [/\b(?:instagram|insta|facebook|face)\b/, /\b(?:duas etapas|2 etapas|dois fatores|2fa|mfa|autenticacao|proteger|seguranca|hackea\w*|invadi\w*)\b/],
      passos: [
        { app: "Instagram", tela: "Seu perfil", itens: ["Editar perfil", "☰ Menu"], toque: 1, txt: "No seu perfil, toque no menu <b>☰</b>." },
        { app: "Instagram", tela: "Menu", itens: ["Central de Contas", "Salvos", "Atividade"], toque: 0, txt: "Toque em <b>Central de Contas</b>." },
        { app: "Central de Contas", tela: "Configurações", itens: ["Dados pessoais", "Senha e segurança", "Preferências de anúncios"], toque: 1, txt: "Toque em <b>Senha e segurança</b>." },
        { app: "Central de Contas", tela: "Senha e segurança", itens: ["Alterar senha", "Autenticação de dois fatores", "Onde você entrou"], toque: 1, txt: "Toque em <b>Autenticação de dois fatores</b>, escolha a conta e prefira <b>app autenticador</b>." }
      ],
      fim: "Aproveite e abra <b>Onde você entrou</b>: saia de qualquer aparelho que você não reconhece."
    },
    {
      id: "conferir_link", t: "Conferir um link no celular antes de abrir", card: "link_seguro",
      quando: [/\b(?:link|links|endereco|site)\b/, /\b(?:confer\w*|verific\w*|checar|saber se|seguro|antes de (?:abrir|clicar)|copiar)\b/],
      passos: [
        { app: "Mensagem", tela: "SMS / WhatsApp", itens: ["Sua entrega está retida", "bit.ly/entrega-hoje", "(segure o dedo no link)"], toque: 1, txt: "<b>Não toque</b> no link: <b>segure o dedo</b> em cima dele." },
        { app: "Mensagem", tela: "Opções do link", itens: ["Abrir", "Copiar endereço do link", "Compartilhar"], toque: 1, txt: "Escolha <b>Copiar</b> (ou <b>Copiar endereço do link</b>)." },
        { app: "ISCA", tela: "Detector de links", itens: ["Cole o link aqui", "Analisar"], toque: 1, txt: "Abra o ISCA, vá em <b>Detector de links</b>, cole e toque em <b>Analisar</b>. Nada é aberto." }
      ],
      fim: "Mesmo com resultado baixo, prefira entrar pelo <b>app oficial</b> ou digitando o site, principalmente se o assunto é pagamento ou senha."
    },
    {
      id: "celular_roubado", t: "Celular roubado ou furtado: o que fazer, na ordem", card: "celular_roubado",
      quando: [/\b(?:celular|telefone|iphone|aparelho)\b/, /\b(?:roubad\w*|furtad\w*|roubaram|furtaram|levaram|perdi|assalt\w*)\b/],
      passos: [
        { app: "Outro telefone", tela: "Operadora", itens: ["Bloquear chip", "Segunda via de chip"], toque: 0, txt: "De outro telefone, ligue para a <b>operadora</b> e bloqueie o <b>chip</b> (assim não chegam seus códigos por SMS)." },
        { app: "Outro telefone", tela: "Bancos", itens: ["Bloquear acesso pelo app", "Bloquear cartões"], toque: 0, txt: "Ligue para <b>cada banco</b> (número do verso do cartão) e peça para bloquear o acesso pelo celular." },
        { app: "Computador", tela: "Encontrar aparelho", itens: ["Tocar som", "Bloquear", "Apagar dados"], toque: 1, txt: "Em <b>android.com/find</b> (Android) ou <b>icloud.com/find</b> (iPhone), <b>bloqueie</b> o aparelho; se não tiver volta, <b>apague</b>." },
        { app: "gov.br", tela: "Celular Seguro", itens: ["Registrar ocorrência", "Avisar contatos"], toque: 0, txt: "Use o <b>Celular Seguro</b> do gov.br para avisar bancos e operadoras de uma vez, e faça o <b>boletim de ocorrência</b> com o IMEI." }
      ],
      fim: "Depois, troque as senhas do e-mail e das redes num aparelho seguro, e avise os contatos que golpistas podem pedir dinheiro em seu nome."
    },
    {
      id: "bloquear_cartao", t: "Bloquear o cartão pelo app do banco", card: "dei_cartao",
      quando: [/\bcart(?:ao|oes)\b/, /\b(?:bloque\w*|travar|trava|cancel\w*|clonad\w*|perdi|roubaram|roubado|furtado)\b/],
      passos: [
        { app: "App do banco", tela: "Início", itens: ["Saldo", "Pix", "Cartões", "Mais"], toque: 2, txt: "Abra o <b>app oficial do seu banco</b> (nunca por link) e toque em <b>Cartões</b>." },
        { app: "App do banco", tela: "Cartões", itens: ["Cartão físico final 1234", "Cartão virtual", "Fatura"], toque: 0, txt: "Escolha o cartão que você quer proteger." },
        { app: "App do banco", tela: "Cartão final 1234", itens: ["Bloqueio temporário", "Bloquear por perda ou roubo", "Ajustar limite"], toque: 1, txt: "Se passou os dados para golpista ou perdeu o cartão, use <b>Bloquear por perda ou roubo</b> (o nome muda de banco para banco). O temporário serve só se você acha que está em casa." },
        { app: "App do banco", tela: "Confirmar", itens: ["Confirmar bloqueio", "Pedir cartão novo"], toque: 0, txt: "Confirme e peça um <b>cartão novo</b>. Os cartões virtuais também podem precisar ser apagados." }
      ],
      fim: "Depois, olhe a fatura e conteste toda compra que você não fez pelo app ou pelo telefone do verso do cartão. <b>Nenhum banco manda motoboy buscar cartão.</b>"
    },
    {
      id: "registrato", t: "Ver se abriram conta ou empréstimo no seu nome (Registrato)", card: "registrato",
      quando: [/\b(?:registrato|conta no meu nome|emprestimo no meu nome|contas? em meu nome|abriram (?:uma )?conta|fizeram (?:um )?emprestimo|cpf usado|usaram meu cpf)\b/],
      passos: [
        { app: "Navegador", tela: "registrato.bcb.gov.br", itens: ["Acessar com gov.br"], toque: 0, txt: "Digite você mesmo <b>registrato.bcb.gov.br</b> (é do Banco Central) e toque em <b>Acessar com gov.br</b>." },
        { app: "gov.br", tela: "Entrar", itens: ["CPF", "Senha", "Entrar"], toque: 2, txt: "Entre com o <b>seu</b> CPF e senha do gov.br. Precisa de conta nível prata ou ouro." },
        { app: "Registrato", tela: "Relatórios", itens: ["Empréstimos e financiamentos", "Contas e relacionamentos", "Chaves Pix", "Câmbio"], toque: 1, txt: "Abra <b>Contas e relacionamentos</b> e depois <b>Empréstimos e financiamentos</b> e <b>Chaves Pix</b>. É grátis." },
        { app: "Registrato", tela: "Contas e relacionamentos", itens: ["Banco A — conta desde 2019", "Banco Z — conta desde ontem ⚠", "Baixar PDF"], toque: 1, txt: "Procure banco que você <b>não reconhece</b>. Se achar, baixe o PDF." }
      ],
      fim: "Achou conta ou empréstimo que não é seu? Ligue para esse banco pedindo o encerramento, registre boletim de ocorrência e reclame no Banco Central (bcb.gov.br, Fale Conosco) se não resolverem."
    },
    {
      id: "gmail_original", t: "Ver no Gmail quem mandou de verdade (Mostrar original)", card: "cabecalhos",
      quando: [/\b(?:gmail|e-?mail|email)\b/, /\b(?:mostrar original|cabecalho\w*|remetente|quem mandou|de verdade|spf|dkim|dmarc|e original)\b/],
      passos: [
        { app: "Gmail (computador)", tela: "E-mail aberto", itens: ["Responder", "Encaminhar", "⋮ Mais"], toque: 2, txt: "Abra o e-mail no <b>Gmail pelo computador</b> e clique nos <b>três pontinhos ⋮</b> ao lado de Responder." },
        { app: "Gmail (computador)", tela: "Menu ⋮", itens: ["Responder a todos", "Filtrar mensagens assim", "Mostrar original", "Denunciar phishing"], toque: 2, txt: "Clique em <b>Mostrar original</b>." },
        { app: "Gmail (computador)", tela: "Mensagem original", itens: ["SPF: PASS", "DKIM: PASS", "DMARC: FAIL ⚠", "Copiar para a área de transferência"], toque: 3, txt: "Veja <b>SPF, DKIM e DMARC</b>: FAIL é mau sinal. Clique em <b>Copiar para a área de transferência</b>." },
        { app: "ISCA", tela: "Análise", itens: ["Colar o e-mail inteiro", "Analisar"], toque: 0, txt: "Cole tudo na tela <b>Análise</b> do ISCA: ele lê os cabeçalhos e diz se o remetente é quem diz ser." }
      ],
      fim: "PASS não garante que é seguro (golpista também tem domínio próprio), mas DMARC FAIL usando nome de empresa grande é quase sempre golpe. No celular, o Gmail não mostra o original: use o computador."
    },
    {
      id: "telegram_2etapas", t: "Ativar a senha de duas etapas no Telegram", card: "mfa",
      quando: [/\btelegram\b/, /\b(?:duas etapas|2 etapas|dois fatores|senha|proteger|seguranca|clonar|clonem|invadi\w*)\b/],
      passos: [
        { app: "Telegram", tela: "Menu", itens: ["Meu perfil", "Contatos", "Mensagens salvas", "Configurações"], toque: 3, txt: "Abra o Telegram e toque em <b>Configurações</b>." },
        { app: "Telegram", tela: "Configurações", itens: ["Notificações e sons", "Privacidade e segurança", "Dados e armazenamento", "Dispositivos"], toque: 1, txt: "Toque em <b>Privacidade e segurança</b>." },
        { app: "Telegram", tela: "Privacidade e segurança", itens: ["Código de bloqueio", "Verificação em duas etapas", "Sessões ativas"], toque: 1, txt: "Toque em <b>Verificação em duas etapas</b>." },
        { app: "Telegram", tela: "Senha", itens: ["Definir senha", "Dica da senha", "E-mail de recuperação"], toque: 0, txt: "Crie uma <b>senha</b> diferente das outras e cadastre um <b>e-mail de recuperação</b>." }
      ],
      fim: "Aproveite e abra <b>Dispositivos</b>: encerre toda sessão que você não reconhece. Código de login do Telegram nunca se passa para ninguém, nem para “o suporte”."
    },
    {
      id: "sms_denunciar", t: "Bloquear e denunciar um SMS de golpe", card: "smishing",
      quando: [/\b(?:sms|mensagem de texto|torpedo)\b/, /\b(?:denunci\w*|bloque\w*|spam|reportar|parar)\b/],
      passos: [
        { app: "Mensagens (Android)", tela: "Conversa", itens: ["⋮ Mais", "Sua encomenda foi taxada…", "Responder"], toque: 0, txt: "Abra o SMS sem tocar no link e toque nos <b>três pontinhos ⋮</b> (no iPhone, toque no número lá em cima)." },
        { app: "Mensagens (Android)", tela: "Menu", itens: ["Detalhes", "Bloquear e denunciar spam", "Excluir"], toque: 1, txt: "Toque em <b>Bloquear e denunciar spam</b>. No iPhone: <b>Bloquear este contato</b> e depois <b>Denunciar lixo</b> na conversa." },
        { app: "Mensagens (Android)", tela: "Confirmar", itens: ["☑ Denunciar como spam", "OK"], toque: 1, txt: "Deixe <b>denunciar como spam</b> marcado e confirme." }
      ],
      fim: "Golpista troca de número toda hora, então bloquear um não basta: <b>nunca abra link de SMS</b> de banco, Correios ou governo. Na dúvida, cole o texto aqui que eu analiso."
    },
    {
      id: "insta_denunciar", t: "Denunciar um perfil falso no Instagram", card: "redes_sociais",
      quando: [/\b(?:instagram|insta)\b/, /\b(?:denunci\w*|perfil falso|fake|fingindo|se passando|loja falsa|golpista)\b/],
      passos: [
        { app: "Instagram", tela: "Perfil suspeito", itens: ["Seguir", "Mensagem", "⋯"], toque: 2, txt: "Abra o perfil e toque nos <b>três pontinhos ⋯</b> lá em cima." },
        { app: "Instagram", tela: "Menu", itens: ["Sobre esta conta", "Restringir", "Bloquear", "Denunciar"], toque: 3, txt: "Toque em <b>Denunciar</b>. Antes, veja em <b>Sobre esta conta</b> desde quando ela existe e de que país é." },
        { app: "Instagram", tela: "Denunciar", itens: ["Publicação ou comentário", "Conta", "Está fingindo ser outra pessoa", "Golpe ou fraude"], toque: 2, txt: "Escolha <b>Está fingindo ser outra pessoa</b> (ou <b>Golpe ou fraude</b> para loja falsa) e siga até o fim." }
      ],
      fim: "Depois, <b>bloqueie</b> o perfil. Se ele usa o seu nome ou fotos, peça a amigos que também denunciem. Loja só no Instagram, que só aceita Pix e tem preço baixo demais, é sinal forte de golpe."
    },
    {
      id: "govbr_2etapas", t: "Ativar a verificação em duas etapas no gov.br", card: "gov_br",
      quando: [/\bgov\.? ?br\b/, /\b(?:duas etapas|2 etapas|dois fatores|proteger|seguranca|invadi\w*|ativar)\b/],
      passos: [
        { app: "gov.br", tela: "Início", itens: ["Serviços", "Carteira", "Segurança da conta", "Perfil"], toque: 2, txt: "Abra o <b>app gov.br</b> (baixado da loja oficial) e toque em <b>Segurança da conta</b>." },
        { app: "gov.br", tela: "Segurança da conta", itens: ["Alterar senha", "Verificação em duas etapas", "Dispositivos confiáveis"], toque: 1, txt: "Toque em <b>Verificação em duas etapas</b>." },
        { app: "gov.br", tela: "Duas etapas", itens: ["Habilitar", "Usar o app gov.br para gerar o código"], toque: 0, txt: "Toque em <b>Habilitar</b> e siga as instruções. O código passa a sair do próprio app." }
      ],
      fim: "Com isso, quem descobrir sua senha não entra sem o seu celular. O gov.br nunca manda link por SMS ou WhatsApp pedindo a senha ou a “prova de vida”."
    }
  ];
})();
