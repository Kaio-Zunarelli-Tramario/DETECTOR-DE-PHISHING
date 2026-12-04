/* =====================================================================
   ISCA — Biblioteca de golpes: exemplo em destaque
   Ao clicar num golpe, abre o exemplo grande e um personagem explica,
   num balão, o que aconteceu. Todos os exemplos são fictícios (marcas,
   nomes e endereços inventados). Trechos entre [[ ]] ficam destacados.
   ===================================================================== */
(function () {
  const K = window.ISCA || {}, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hl = s => esc(s).replace(/\[\[(.+?)\]\]/g, "<mark>$1</mark>").replace(/\n/g, "<br>");
  const WHO = {
    siba: ["Doutor Siba", "siba-alerta", "Especialista em disfarces"],
    tico: ["Tico", "tico-alerta", "O guia"],
    concha: ["Concha", "concha-alerta", "Guardiã da privacidade"],
    lumi: ["Lumi", "lumi-alerta", "Assistente local"]
  };

  // tipo do exemplo: email | sms | web | call | chat | social | wifi | search
  const EX = {
    deceptive: { who: "siba", kind: "email", from: "Banco Aurora <[[avisos@aurora-clientes-online.com]]>", subject: "[[Sua conta será bloqueada em 24h]]",
      body: "[[Prezado cliente]],\n\nIdentificamos uma atualização pendente no seu cadastro. Para evitar o bloqueio, [[clique no link abaixo]] e confirme seus dados.\n\n[[https://aurora-clientes-online.com/atualizar]]\n\nAtenciosamente,\nEquipe Banco Aurora",
      say: "Esse e-mail foi disparado para milhares de pessoas ao mesmo tempo. Repare: ele não sabe nem o seu nome, o endereço não é o do banco e a ameaça de bloqueio serve para você agir sem pensar." },
    spear: { who: "concha", kind: "email", from: "Marina Costa <[[marina.costa.rh@gmail.com]]>", subject: "Avaliação do projeto Delta — sua assinatura",
      body: "Oi, Rafael! Tudo bem?\n\nComo você está liderando o [[projeto Delta]] desde março, preciso que [[assine a avaliação de desempenho até hoje]] para fechar o ciclo do RH.\n\n[[Acesse com seu login da empresa: https://portal-rh-avaliacao.net]]\n\nObrigada!",
      say: "O golpista pesquisou a vítima no LinkedIn: sabe o nome, o projeto e o cargo. Por isso parece real. Mas o RH usando Gmail e pedindo login num site de fora da empresa é o disfarce caindo." },
    whaling: { who: "lumi", kind: "email", from: "Escritório Lima & Prado Advogados <[[juridico@limaprado-adv.co]]>", subject: "[[CONFIDENCIAL]] — Notificação judicial à diretoria",
      body: "Sr. Diretor,\n\nSua empresa foi citada em um processo que pode gerar [[bloqueio de contas em 48 horas]]. Por se tratar de assunto sigiloso, [[não comente com outros setores]].\n\nO documento está disponível para leitura restrita: [[https://limaprado-adv.co/processo]]",
      say: "Isso mira quem está no topo: um diretor recebe um susto jurídico, com prazo curto e pedido de sigilo. O sigilo é a parte mais perigosa, porque impede que ele confira com o jurídico de verdade." },
    bec: { who: "lumi", kind: "email", from: "Carlos Mendes (CEO) <[[carlos.mendes@empresa-grupo.com]]>", subject: "Pagamento urgente",
      body: "Ana, estou em reunião e não posso falar agora.\n\nPreciso que você faça uma [[transferência de R$ 48.900 hoje]] para o fornecedor novo. [[Os dados bancários mudaram]], segue a conta abaixo.\n\n[[Não precisa passar pelo financeiro]], eu aprovo depois.",
      say: "Ninguém clicou em link nenhum: o golpe é só conversa. O falso CEO pede pressa, troca a conta do fornecedor e pula o processo. A defesa é simples: ligar para o CEO num número que você já tem." },
    clone: { who: "siba", kind: "email", from: "Nuvem365 <[[faturas@nuvem365-billing.net]]>", subject: "RE: Fatura de novembro — [[link atualizado]]",
      body: "Olá,\n\n[[Reenviando]] a fatura de novembro, pois o link anterior expirou.\n\nBaixe o documento pelo novo endereço: [[https://nuvem365-billing.net/fatura-nov]]\n\nEquipe Nuvem365",
      say: "Esse é o mesmo e-mail que você recebeu semana passada, copiado letra por letra. Só trocaram o link. O “reenviando” é a desculpa para você clicar sem desconfiar." },
    credential_harvest: { who: "siba", kind: "web", url: "https://[[login-nuvem365.account-verify.com]]/entrar", title: "Entrar na sua conta Nuvem365",
      body: "E-mail: rafael@empresa.com\nSenha: ••••••••\n\n[[Sua sessão expirou. Digite a senha novamente para continuar.]]",
      say: "A tela é idêntica à de verdade: logo, cores e botões. O disfarce só aparece no endereço. O nome da marca está no começo, mas o dono do site é “account-verify.com”." },
    https_phishing: { who: "tico", kind: "email", from: "Entregas <[[noreply@rastreio-pedidos.top]]>", subject: "Pedido 48213",
      body: "[[Seu pedido aguarda confirmação.]]\n\n[[https://rastreio-pedidos.top/p/48213]]",
      say: "Quase não tem texto, de propósito: menos palavras, menos coisa para o filtro pegar. O link tem cadeado (HTTPS), mas o cadeado só diz que a conexão é cifrada, não que o site é honesto." },
    domain_spoofing: { who: "siba", kind: "email", from: "Suporte Microsoft <[[suporte@micros0ft-security.com]]>", subject: "Atividade incomum na sua conta",
      body: "Detectamos um acesso de outro país à sua conta.\n\nSe não foi você, [[proteja sua conta agora]]: [[https://micros0ft-security.com/verificar]]",
      say: "Olhe com calma o endereço: “micros0ft” tem um zero no lugar da letra O, e ainda tem “-security” no fim. É o meu disfarce favorito de desmascarar: uma letra trocada que passa batido." },
    website_spoofing: { who: "siba", kind: "web", url: "https://www.[[lojavitrlne.com.br]]/checkout", title: "Loja Vitrine — Finalizar compra",
      body: "Smart TV 55\" 4K — [[de R$ 3.499 por R$ 899]]\n\nPagamento: [[somente PIX]] (aprovação imediata)\nChave: 0f3a-91c2-golpe",
      say: "O site copia a loja inteira, mas o endereço é “vitrlne”, com L no lugar do I. Preço bom demais e “só PIX” são os outros sinais: no PIX não dá para contestar a compra depois." },
    attachment: { who: "concha", kind: "email", from: "Financeiro <[[nf-e@notas-fiscais-online.com]]>", subject: "Nota fiscal eletrônica nº 228193",
      body: "Segue em anexo a nota fiscal referente ao seu pedido.\n\n📎 [[NF-228193.pdf.exe]]\n\n[[Caso o documento não abra, clique em “Habilitar conteúdo”.]]",
      say: "O anexo parece um PDF, mas termina em “.exe”: é um programa. Pedir para “habilitar conteúdo” é outro truque para rodar o vírus. Se não esperava a nota, não abra." },
    quishing: { who: "tico", kind: "email", from: "TI Corporativa <[[ti-suporte@empresa-mfa.com]]>", subject: "[[Ação obrigatória]]: renove sua autenticação",
      body: "Sua autenticação de dois fatores [[expira hoje]].\n\nAponte a câmera do celular para o código abaixo para renovar:\n\n[[▣ ▣ ▣  QR CODE  ▣ ▣ ▣]]\n\nEquipe de TI",
      say: "Não tem link para clicar, só um QR Code. Assim o golpe escapa dos filtros que leem texto, e você abre a página falsa no celular, onde fica mais difícil ver o endereço." },
    callback: { who: "lumi", kind: "email", from: "AssinaPlus <[[cobranca@assinaplus-faturas.com]]>", subject: "Renovação confirmada — R$ 1.249,90",
      body: "Sua assinatura anual foi [[renovada automaticamente]] no valor de [[R$ 1.249,90]].\n\nNão reconhece a cobrança? [[Ligue agora: 0800 000 1234]] para cancelar.",
      say: "Esse e-mail não tem link, então parece inofensivo. A armadilha é o telefone: quem atende é o golpista, que pede para você instalar um programa de “acesso remoto” para “estornar” o valor." },
    smishing: { who: "tico", kind: "sms", from: "+55 11 9xxxx-0001",
      body: "CORREIO EXPRESS: sua encomenda foi [[retida por falta de pagamento da taxa]]. Regularize em até [[2 horas]]: [[bit.ly/entrega-rx7]]",
      say: "Todo mundo espera alguma entrega, e é nisso que o golpe aposta. O link encurtado esconde o endereço de verdade, e o prazo de 2 horas é para você pagar sem pensar." },
    vishing: { who: "lumi", kind: "call", from: "Ligação de “Central de Segurança Banco Aurora”",
      body: "— Boa tarde, aqui é da [[central de segurança]] do Banco Aurora. Identificamos uma compra de R$ 2.300 no seu cartão.\n— Não fui eu!\n— Fique tranquilo, vamos cancelar. Para isso, [[me informe o código que chegou por SMS]].",
      say: "A voz é calma e profissional, às vezes até gerada por IA. Mas nenhum banco pede o código do SMS: esse código é a chave da sua conta. Desligue e ligue você para o número do cartão." },
    mitm_mfa: { who: "concha", kind: "web", url: "https://[[nuvem365-login.session-proxy.io]]/mfa", title: "Verificação em duas etapas",
      body: "Aprovar o login no aplicativo autenticador?\n\n[[Pedido 7 de 7 — toque em Aprovar para parar as notificações]]",
      say: "Aqui o golpista fica no meio do caminho: você digita a senha no site falso e ele repassa para o real, ao vivo. Depois manda aprovação atrás de aprovação até você aceitar só para parar. Não aprove o que você não pediu." },
    collab_apps: { who: "lumi", kind: "chat", from: "[[Suporte TI (Externo)]]",
      body: "Oi! Precisamos que você revise o documento “[[Reajuste salarial 2027]]” compartilhado com você.\n\n[[https://share-docs-online.net/reajuste]]\n\nO acesso expira em 1 hora.",
      say: "A mensagem chegou pelo aplicativo de trabalho, onde a gente baixa a guarda. Mas veja a etiqueta “Externo”: quem escreveu nem é da empresa. E o assunto “reajuste salarial” foi escolhido para despertar curiosidade." },
    open_redirect: { who: "siba", kind: "email", from: "Banco Aurora <avisos@bancoaurora.com.br>", subject: "Novo comprovante disponível",
      body: "Seu comprovante já está disponível.\n\n[[https://www.bancoaurora.com.br/redirect?url=https://aurora-comprovantes.xyz]]",
      say: "Esse link começa no site verdadeiro do banco, e é aí que está o disfarce. Ele usa uma “porta de redirecionamento” do próprio site para te jogar, no fim, em outro endereço. Leia o link até o final." },
    pharming: { who: "siba", kind: "web", url: "https://www.bancoaurora.com.br/login", title: "Banco Aurora — Internet Banking",
      body: "[[Para sua segurança, informe todas as posições do seu cartão de senhas.]]\n\n[[Aviso do navegador: o certificado deste site não é confiável.]]",
      say: "O endereço está certo, mas a página não. A rede ou o computador foi adulterado para mandar você ao site falso mesmo digitando o endereço correto. Aviso de certificado e pedido de “todas as posições” são o sinal." },
    angler: { who: "tico", kind: "social", from: "[[@BancoAurora_Atendimento]] respondeu ao seu comentário",
      body: "Olá! Vimos sua reclamação sobre o PIX. [[Chame no direct]] e informe [[seu CPF e senha]] para resolvermos em minutos. 💙",
      say: "Você reclamou do banco numa rede social e uma “conta de atendimento” respondeu rapidinho. Mas é um perfil falso, com nome parecido, esperando quem reclama. Atendimento de verdade nunca pede senha." },
    watering_hole: { who: "concha", kind: "web", url: "https://www.associacao-contadores.org.br/noticias", title: "Associação de Contadores — Notícias",
      body: "Nova tabela do IR 2027 disponível.\n\n[[Para visualizar, atualize seu leitor de documentos: Baixar atualização.exe]]",
      say: "O site é verdadeiro e você visita sempre. O golpista invadiu esse site porque sabe que o seu grupo de profissionais passa por ali. Atualização de verdade vem do próprio programa, nunca de um site de notícias." },
    popup: { who: "tico", kind: "web", url: "https://[[protecao-pc-alerta.com]]/scan", title: "⚠ ALERTA DE SEGURANÇA",
      body: "[[SEU COMPUTADOR ESTÁ INFECTADO COM 5 VÍRUS!]]\n\nNão desligue o computador. [[Ligue imediatamente para o suporte: 0800 000 5678]]",
      say: "Essa janela é só uma página tentando te assustar, com som e tela cheia. O navegador não sabe se o seu computador tem vírus. Feche a aba (ou o navegador) e não ligue para o número." },
    image_phishing: { who: "siba", kind: "email", from: "Nuvem365 <[[alerta@nuvem365-mail.info]]>", subject: "Mensagens retidas",
      body: "[[(o e-mail inteiro é uma imagem, sem texto selecionável)]]\n\n[ Você tem 6 mensagens retidas — LIBERAR AGORA ]",
      say: "O golpista transformou o texto em imagem para os filtros não conseguirem ler. Quando você não consegue selecionar o texto de um e-mail “oficial”, desconfie. O ISCA lê prints, então dá para conferir." },
    search_engine: { who: "tico", kind: "search", from: "Pesquisa: “segunda via conta de luz”",
      body: "[[Patrocinado · 2via-energia-facil.com]]\nSegunda Via Conta de Luz — Pague com Desconto Hoje\n\nCompanhia de Energia · energia.com.br\nSegunda via de conta — Portal do cliente",
      say: "O primeiro resultado é um anúncio pago pelo golpista, e aparece antes do site oficial. “Desconto” numa conta de luz já é estranho. Prefira o endereço que está na sua própria conta ou no app." },
    evil_twin: { who: "concha", kind: "wifi", from: "Redes Wi-Fi disponíveis",
      body: "Cafe_Grao_Clientes\n[[Cafe_Grao_Clientes_FREE]]  (aberta, sinal forte)\nAeroporto_Visitantes\n\n[[Para navegar, entre com seu e-mail e senha do Google.]]",
      say: "Existem duas redes com o mesmo nome e a falsa tem o sinal mais forte, porque o golpista está sentado ali perto. Ela pede seu login logo de cara. Prefira os dados do celular para coisas importantes." },
    ai_generated: { who: "siba", kind: "email", from: "Equipe de Benefícios <[[beneficios@rh-portal-colaborador.com]]>", subject: "Atualização do plano de saúde 2027",
      body: "Olá, Rafael.\n\nConforme alinhado na última reunião, o novo plano de saúde entra em vigor em janeiro. [[Para manter seus dependentes]], confirme os dados no portal até sexta-feira.\n\n[[Acessar portal do colaborador]]",
      say: "Texto perfeito, sem um erro, no tom da empresa: foi escrito por IA. Por isso “português ruim” já não serve como sinal. Olhe para o que não muda: o domínio do remetente e o pedido de dados." },
    seasonal: { who: "tico", kind: "sms", from: "+55 21 9xxxx-0042",
      body: "BLACK FRIDAY: você ganhou [[um cupom de R$ 500]] na Loja Vitrine! Válido [[só hoje]]: [[vitrine-cupom.shop/bf]]",
      say: "Golpes aproveitam datas: Black Friday, Natal, imposto de renda, volta às aulas. Na correria da data, um prêmio que você nem pediu parece normal. Se a promoção é real, ela está no app da loja." },
    social_engineering: { who: "concha", kind: "chat", from: "Mensagem de [[número desconhecido]]",
      body: "Oi mãe, [[troquei de número]]! Salva esse.\nTô com um problema, preciso pagar um boleto [[urgente]] e meu app travou.\n[[Consegue fazer um PIX de R$ 1.800 pra mim?]] Te devolvo amanhã ❤",
      say: "Não tem link nem vírus: é só manipulação. O golpista se passa por alguém querido, cria urgência e pede dinheiro. Antes de qualquer PIX, ligue para o número antigo da pessoa ou faça uma pergunta que só ela saberia." }
  };

  function mock(t, ex) {
    const head = { email: "E-mail", sms: "SMS", web: "Navegador", call: "Ligação", chat: "Mensagem", social: "Rede social", wifi: "Wi-Fi", search: "Busca" }[ex.kind] || "Exemplo";
    let inner;
    if (ex.kind === "email") inner = `<div class="lm-mail"><div class="lm-row"><span>De</span><b>${hl(ex.from)}</b></div><div class="lm-row"><span>Assunto</span><b>${hl(ex.subject)}</b></div><div class="lm-text">${hl(ex.body)}</div></div>`;
    else if (ex.kind === "web") inner = `<div class="lm-web"><div class="lm-bar"><i></i><i></i><i></i><span class="lm-url">${hl(ex.url)}</span></div><div class="lm-page"><b>${hl(ex.title)}</b><div class="lm-text">${hl(ex.body)}</div></div></div>`;
    else if (ex.kind === "sms" || ex.kind === "chat" || ex.kind === "social") inner = `<div class="lm-phone ${ex.kind}"><div class="lm-from">${hl(ex.from)}</div><div class="lm-msg">${hl(ex.body)}</div></div>`;
    else inner = `<div class="lm-mail"><div class="lm-row"><span>${esc(head)}</span><b>${hl(ex.from)}</b></div><div class="lm-text">${hl(ex.body)}</div></div>`;
    return `<div class="lm-kind"><span>${esc(head)}</span><em>Exemplo fictício</em></div>${inner}`;
  }

  // ícones dos cartões (traço simples, herdam a cor)
  const ICO = {
    alerta: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 2.8 19.5h18.4L12 3.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 10v4.2M12 16.9v.1" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
    escudo: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 4.5 5.6v5.6c0 4.6 3.1 8.4 7.5 10 4.4-1.6 7.5-5.4 7.5-10V5.6L12 2.8Z" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m8.8 12 2.2 2.2 4.2-4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
  };
  // corais em tons suaves para os cantos de baixo (o da direita é o mesmo espelhado)
  // corais com volume (degradês), em tons apagados; p = prefixo para os ids de cada lado
  const CORAL = p => {
    // galhos do coral laranja: [x0, y0, x1, y1, curvatura]
    const gal = [[44, 150, 30, 92, -10], [30, 92, 18, 58, -6], [30, 92, 40, 62, 8], [44, 150, 58, 96, 8], [58, 96, 52, 62, -6], [58, 96, 74, 70, 10], [74, 70, 80, 48, 4], [52, 62, 46, 38, -4], [18, 58, 8, 38, -4], [40, 62, 44, 42, 3], [44, 150, 44, 104, 2], [44, 104, 36, 76, -4],
      [30, 92, 6, 80, -6], [6, 80, 0, 62, -3], [58, 96, 90, 86, 8], [90, 86, 98, 66, 4], [74, 70, 92, 58, 5], [36, 76, 28, 56, -3], [44, 104, 62, 120, 4], [62, 120, 82, 112, 3], [82, 112, 92, 98, 3], [18, 58, 26, 40, 3], [52, 62, 62, 44, 4]]
      .map(([x0, y0, x1, y1, c]) => `<path d="M${x0} ${y0}Q${(x0 + x1) / 2 + c} ${(y0 + y1) / 2} ${x1} ${y1}"/>`).join("");
    const pontas = [[8, 38], [26, 40], [44, 42], [46, 38], [62, 44], [80, 48], [92, 58], [98, 66], [0, 62], [28, 56], [92, 98]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join("");
    const bolhas = [[96, 128, 14], [116, 118, 17], [136, 132, 14], [104, 146, 13], [126, 148, 12], [82, 146, 11], [142, 110, 11], [124, 100, 10], [104, 108, 9]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${p}rs)"/><circle cx="${x}" cy="${y}" r="${r * 0.38}" fill="#3d1240" opacity=".55"/>`).join("");
    const contas = [[150, 142, 5], [160, 146, 4.5], [70, 148, 5], [62, 144, 4], [170, 140, 4]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${p}rx)"/>`).join("");
    return `<svg class="lm-coral" viewBox="0 0 220 160" aria-hidden="true"><defs>
      <linearGradient id="${p}lj" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b8521f"/><stop offset=".6" stop-color="#e8862f"/><stop offset="1" stop-color="#ffc56e"/></linearGradient>
      <radialGradient id="${p}rs" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#ff9cc8"/><stop offset=".55" stop-color="#d8418f"/><stop offset="1" stop-color="#7a1f5c"/></radialGradient>
      <radialGradient id="${p}az" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#4f86d6"/><stop offset=".6" stop-color="#244f9e"/><stop offset="1" stop-color="#132c5e"/></radialGradient>
      <radialGradient id="${p}rx" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#c7a6ff"/><stop offset="1" stop-color="#6a45b8"/></radialGradient></defs>
      <path d="M-6 160C-8 128 8 112 30 114s40 18 40 46Z" fill="url(#${p}az)"/>
      <g fill="none" stroke="url(#${p}lj)" stroke-width="9.5" stroke-linecap="round">${gal}</g>
      <g fill="#ffc98a">${pontas}</g>
      ${bolhas}
      <path d="M150 160c0-20 14-30 34-30s38 12 38 30Z" fill="url(#${p}az)"/>
      ${contas}</svg>`;
  };
  // cenário do fundo do mar (decorativo): luz da superfície, bolhas subindo, areia e corais
  const MAR = `<div class="lm-mar" aria-hidden="true"><span class="lm-raios"></span>
    <span class="lm-bolhas">${"<i></i>".repeat(10)}</span>
    <svg class="lm-chao" viewBox="0 0 1000 120" preserveAspectRatio="none"><path class="areia" d="M0 98C140 84 260 108 420 96S720 80 860 94 1000 92 1000 92V120H0Z" /></svg>
    <span class="lm-corais esq">${CORAL("ce")}</span><span class="lm-corais dir">${CORAL("cd")}</span></div>`;

  let root, list = [], idx = 0, prevFocus = null;
  function render() {
    const t = list[idx], ex = EX[t.id];
    const who = ex ? ex.who : "siba", [nome, img, papel] = WHO[who];
    root.querySelector(".lm-scroll").innerHTML = `
      <header class="lm-head"><div><span class="lm-ch">${esc(t.channel)}</span><h2 id="lm-title">${esc(t.name)}</h2><p>${esc(t.desc)}</p></div>
        <button class="lm-x" type="button" data-lm="close" aria-label="Fechar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header>
      <div class="lm-grid">
        <section class="lm-box lm-ex">${ex ? mock(t, ex) : `<p class="faint">Exemplo em breve.</p>`}</section>
        <section class="lm-box lm-fala who-${who}">
          <img class="lm-pers" src="assets/personagens/${img}.webp" alt="${esc(nome)}" />
          <small>${esc(nome)} · ${esc(papel)}</small><h3>O que aconteceu aqui?</h3><p>${esc(ex ? ex.say : t.desc)}</p></section>
        <section class="lm-box lm-lista lm-sinais"><h3>Sinais</h3><ul>${t.indicators.map(i => `<li>${ICO.alerta}<span>${esc(i)}</span></li>`).join("")}</ul></section>
        <section class="lm-box lm-lista lm-protege"><h3>Como se proteger</h3><ul>${t.prevention.map(i => `<li>${ICO.escudo}<span>${esc(i)}</span></li>`).join("")}</ul></section>
      </div>
      <footer class="lm-foot"><span>${idx + 1} de ${list.length} · marcas, nomes e endereços inventados para estudo</span>
        <button class="lm-btn" type="button" data-lm="prev"${idx ? "" : " disabled"}>Anterior</button>
        <button class="lm-btn primario" type="button" data-lm="next"${idx < list.length - 1 ? "" : " disabled"}>Próximo golpe</button></footer>`;
    root.querySelector(".lm-scroll").scrollTop = 0;
  }
  function open(id) {
    list = K.ATTACK_TYPES.filter(t => document.querySelector(`.lib-card[data-id="${t.id}"]`));
    idx = Math.max(0, list.findIndex(t => t.id === id));
    prevFocus = document.activeElement;
    root = document.createElement("div"); root.className = "lib-modal"; root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-labelledby", "lm-title");
    root.innerHTML = `<div class="lm-card">${MAR}<div class="lm-scroll"></div></div>`;
    document.body.appendChild(root); document.body.classList.add("lm-open");
    render(); root.querySelector('[data-lm="close"]').focus();
    root.addEventListener("click", e => { const b = e.target.closest("[data-lm]"); if (e.target === root) return close(); if (!b) return;
      const a = b.dataset.lm; if (a === "close") close(); else if (a === "next" && idx < list.length - 1) { idx++; render(); } else if (a === "prev" && idx) { idx--; render(); } });
    document.addEventListener("keydown", onKey);
  }
  function onKey(e) {
    if (!root) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight" && idx < list.length - 1) { idx++; render(); }
    else if (e.key === "ArrowLeft" && idx) { idx--; render(); }
  }
  function close() {
    if (!root) return; document.removeEventListener("keydown", onKey);
    root.remove(); root = null; document.body.classList.remove("lm-open"); prevFocus && prevFocus.focus && prevFocus.focus();
  }

  const grid = $("#lib-grid");
  if (grid) {
    grid.addEventListener("click", e => { const c = e.target.closest(".lib-card[data-id]"); if (c) open(c.dataset.id); });
    grid.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".lib-card[data-id]")) { e.preventDefault(); open(e.target.dataset.id); } });
  }
  K.biblioteca = { open, close, EX };
})();
