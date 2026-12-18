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
    }
  ];
})();
