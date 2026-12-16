/* =====================================================================
   ISCA — Academia ISCA, módulo 3: Redes, apps e Wi-Fi
   Lista de redes Wi-Fi, pedido de permissão de app (e o "entrar com"),
   perfil ou anúncio em rede social. Tudo inventado: pessoas, empresas,
   apps e endereços (.example). Redes e marcas só como nomes genéricos
   (Mural, a rede social fictícia; Mercado Praça; Nuvem Clara; Banco Aurora).
   O esquema das variantes e o ctx da cena estão no topo de js/academia.js.
   Usa também a cena "celular" de js/academia-celular.js (carregado antes).

   Cena "wifi":      { tipo: "wifi", rotulo?, redes: [{ nome, protegida: bool, sinal: 1..4, conectada? }],
                       portal?: { titulo, endereco, corpo, campos: [..], botao } }
   Cena "permissao": { tipo: "permissao", modo?: "app" | "entrar", app, desenvolvedor, info?,
                       descricao?, conta? (no modo "entrar"), permissoes: [..], rodape?, rotulo? }
   Cena "perfil":    { tipo: "perfil", rede?, respostaA?: { nome, usuario, texto },
                       patrocinado?: true | "texto", nome, usuario, verificado?: true | "texto",
                       seguidores?, criado?, bio?, post, rotulo? }
   Os textos das redes, do portal, das permissões e do perfil passam por ctx.texto:
   podem ter {{id}} de trecho (grifar) ou de "link" (inspecionar). Num link, o href
   é o detalhe mostrado na barra ("Detalhes da rede", "O que significa o pedido").
   ===================================================================== */
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const A = G.ISCA && G.ISCA.academia;
  if (!A) return;

  const inicial = s => { const m = String(s || "").match(/[A-Za-zÀ-ÿ]/); return m ? m[0].toUpperCase() : "#"; };
  const GRIFAR = "Esta tela acabou de aparecer no seu celular. Marque os trechos que fazem você desconfiar. Se nada for suspeito, confira sem marcar.";

  /* Lista de Wi-Fi: cadeado com texto ("Protegida"/"Aberta"), sinal em barras com texto para leitor de tela */
  A.registrarCena("wifi", (c, ctx) => {
    const e = ctx.esc;
    const redes = (c.redes || []).map(r => {
      const s = Math.max(1, Math.min(4, +r.sinal || 1));
      return `<li class="ac-rede${r.conectada ? " conectada" : ""}">
        <span class="ac-rede-sinal s${s}" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <span class="ac-rede-nome">${ctx.texto(r.nome)}</span>
        <span class="ac-rede-info"><i data-lucide="${r.protegida ? "lock" : "lock-open"}" class="i" aria-hidden="true"></i>${r.protegida ? "Protegida" : "Aberta"}<span class="ac-sr">, sinal ${s} de 4</span>${r.conectada ? " · <b>Conectada</b>" : ""}</span>
      </li>`;
    }).join("");
    const p = c.portal;
    const portal = p ? `<figure class="ac-portal"><figcaption>Página que abriu sozinha ao conectar</figcaption>
        <p class="ac-portal-url"><span aria-hidden="true">🌐</span> ${ctx.texto(p.endereco)}</p>
        <p class="ac-portal-tit">${e(p.titulo)}</p>
        <p>${ctx.texto(p.corpo)}</p>
        <ul class="ac-portal-campos" role="list" aria-label="Campos da página">${(p.campos || []).map(f => `<li><span class="ac-sr">Campo: </span>${e(f)}</li>`).join("")}</ul>
        <p class="ac-portal-bt" aria-hidden="true"><span>${e(p.botao || "Entrar")}</span></p></figure>` : "";
    return `<div class="ac-wifi" role="group" aria-label="Configurações de Wi-Fi do celular (fictício)">
      <p class="ac-wifi-tit"><i data-lucide="wifi" class="i" aria-hidden="true"></i> Wi-Fi <span>· redes disponíveis</span></p>
      <ul class="ac-redes" role="list" aria-label="Redes Wi-Fi">${redes}</ul>
      ${portal}
      ${ctx.status(c.rotulo || "Detalhes da rede", "toque ou use Tab no nome de uma rede")}
    </div>`;
  });

  /* Pedido de permissão (ou "entrar com"): app, desenvolvedor, a lista do que ele pede */
  A.registrarCena("permissao", (c, ctx) => {
    const e = ctx.esc, entrar = c.modo === "entrar";
    return `<div class="ac-perm" role="group" aria-label="${entrar ? "Tela de entrar com a sua conta (fictícia)" : "Pedido de permissão de um app (fictício)"}">
      ${entrar ? `<p class="ac-perm-conta">Entrar com a conta ${e(c.conta || "Nuvem Clara")}</p>` : ""}
      <div class="ac-perm-topo">
        <span class="ac-perm-ic" aria-hidden="true">${e(inicial(ctx.plano(c.app)))}</span>
        <div><p class="ac-perm-app">${ctx.texto(c.app)}</p><p class="ac-perm-dev">Desenvolvedor: ${ctx.texto(c.desenvolvedor)}</p>${c.info ? `<p class="ac-perm-info">${ctx.texto(c.info)}</p>` : ""}</div>
      </div>
      ${c.descricao ? `<p class="ac-perm-desc">${ctx.texto(c.descricao)}</p>` : ""}
      <p class="ac-perm-sub">${entrar ? `<b>${e(ctx.plano(c.app))}</b> vai poder:` : "O que este app pede:"}</p>
      <ul class="ac-perm-lista" role="list">${(c.permissoes || []).map(p => `<li>${ctx.texto(p)}</li>`).join("")}</ul>
      ${c.rodape ? `<p class="ac-perm-rod">${ctx.texto(c.rodape)}</p>` : ""}
      <p class="ac-perm-bts" aria-hidden="true"><span>${entrar ? "Cancelar" : "Recusar"}</span><span class="pri">${entrar ? "Continuar" : "Permitir"}</span></p>
      ${ctx.status(c.rotulo || "O que significa o pedido", "toque ou use Tab num pedido da lista")}
    </div>`;
  });

  /* Perfil ou anúncio em rede social: nome, @, selo (com texto), seguidores, data de criação, publicação */
  A.registrarCena("perfil", (c, ctx) => {
    const e = ctx.esc, r = c.respostaA;
    const selo = c.verificado === true ? `<span class="ac-perfil-ver">✓ verificado</span>` : typeof c.verificado === "string" ? `<span class="ac-perfil-ver">${ctx.texto(c.verificado)}</span>` : "";
    const meta = [c.seguidores, c.criado].filter(Boolean).map(x => ctx.texto(x)).join(" · ");
    return `<div class="ac-perfil" role="group" aria-label="Publicação fictícia na rede ${e(c.rede || "Mural")}">
      ${r ? `<div class="ac-perfil-orig"><p class="ac-perfil-meta"><b>${e(r.nome)}</b> ${e(r.usuario)}</p><p>${ctx.texto(r.texto)}</p></div><p class="ac-perfil-resp">↳ Resposta à sua publicação</p>` : ""}
      <article class="ac-perfil-card">
        ${c.patrocinado ? `<p class="ac-perfil-patro">${c.patrocinado === true ? "Patrocinado" : ctx.texto(c.patrocinado)}</p>` : ""}
        <div class="ac-perfil-topo">
          <span class="ac-perfil-av" aria-hidden="true">${e(inicial(ctx.plano(c.nome)))}</span>
          <div><p class="ac-perfil-nome"><b>${ctx.texto(c.nome)}</b> ${selo}</p><p class="ac-perfil-user">${ctx.texto(c.usuario)}</p></div>
        </div>
        ${meta ? `<p class="ac-perfil-meta">${meta}</p>` : ""}
        ${c.bio ? `<p class="ac-perfil-bio">${ctx.texto(c.bio)}</p>` : ""}
        <div class="ac-perfil-post">${ctx.texto(c.post)}</div>
        <p class="ac-perfil-acoes" aria-hidden="true"><span>Curtir</span><span>Responder</span><span>Compartilhar</span></p>
      </article>
      ${ctx.status(c.rotulo || "Destino real")}
    </div>`;
  });

  /* ------------------------- Posição 1: grifar ------------------------- */
  const grifar = [
    { id: "redes-grifar-suporte-falso", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "perfil", rede: "Mural", contexto: "A conta oficial do Banco Aurora no Mural é @bancoaurora, com selo de verificado e milhões de seguidores. Você reclamou numa publicação que seu Pix não caiu.",
        respostaA: { nome: "Marina Arvoredo", usuario: "@marina.arvoredo", texto: "@bancoaurora meu Pix de ontem não caiu até agora e ninguém resolve!" },
        nome: "{{s1}}", usuario: "{{s2}}", seguidores: "{{s4}}", criado: "{{s3}}",
        post: "{{s5}} {{s7}}: {{s8}}\n{{s6}}\n{{s9}}" },
      trechos: [
        { id: "s1", texto: "Banco Aurora Atendimento", suspeito: false, porque: "Nome e logo qualquer um copia. Sozinho, o nome não prova nada nem é o sinal." },
        { id: "s2", texto: ["@bancoaurora_suporte24h", "@aurora.atendimento.oficial"], suspeito: true, porque: "Não é o @bancoaurora oficial. Palavras como suporte, oficial e 24h no @ são truque comum de conta falsa." },
        { id: "s3", texto: ["Entrou há 3 semanas", "Conta criada há 20 dias"], suspeito: true, porque: "Conta criada há poucas semanas, enquanto o banco existe há anos." },
        { id: "s4", texto: ["312 seguidores", "87 seguidores"], suspeito: true, porque: "Poucos seguidores para a conta de um banco grande." },
        { id: "s5", texto: ["Olá, Marina! Sentimos muito pelo transtorno.", "Oi, Marina! Lamentamos o ocorrido."], suspeito: false, porque: "Educação e o seu nome (que está na sua própria publicação) não dizem nada." },
        { id: "s7", texto: "Chame nosso atendente pelo link", suspeito: true, porque: "Tira você do canal oficial e leva para uma conversa controlada por quem respondeu." },
        { id: "s8", texto: "atendimento-aurora.example/chat", suspeito: true, porque: "O destino não é bancoaurora.example: é outro dono, com o nome do banco só no meio." },
        { id: "s6", texto: ["Atendimento hoje até as 22h.", "Hoje estamos on-line até as 22h."], suspeito: false, porque: "Horário de atendimento é texto comum. \"Hoje\" aqui é só a data." },
        { id: "s9", texto: "Por segurança, não publique sua senha nem dados aqui.", suspeito: false, porque: "Conselho que contas reais também dão. Ele não pede nada; o pedido está no link." }
      ],
      porque: "O @ que não é o oficial, a conta de poucas semanas com poucos seguidores e o convite para sair do canal oficial por um link entregam o perfil falso. Ele responde rápido de propósito: golpistas vigiam reclamações públicas. Nome com a marca, educação, horário e o aviso de segurança aparecem em contas reais também.",
      dica: "Reclamou de uma empresa numa rede? Desconfie de quem responde primeiro. Confira o @ que o site oficial da empresa indica e resolva pelo app ou pelo número do verso do cartão." },

    { id: "redes-grifar-anuncio-investimento", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "perfil", rede: "Mural", contexto: "Este anúncio apareceu no meio das publicações dos seus amigos no Mural.", patrocinado: "{{i1}}",
        nome: "Investe Fácil", usuario: "@investefacil", verificado: "{{i7}}", seguidores: "48 mil seguidores", criado: "Entrou há 2 meses",
        post: "{{i2}} {{i3}}. {{i4}} {{i5}}\nCadastro: investefacil-app.example\n{{i6}}" },
      trechos: [
        { id: "i1", texto: "Patrocinado", suspeito: false, porque: "Anúncio pago é normal em rede social. O problema é o que este anúncio promete." },
        { id: "i7", texto: "✓ verificado", suspeito: false, porque: "O selo ajuda, mas pode ser comprado ou falsificado num print. Ele não confere se a promessa é verdadeira, então não pesa para nenhum lado aqui." },
        { id: "i2", texto: ["Apresentador famoso revela o segredo:", "Empresário conhecido da TV conta tudo:"], suspeito: true, porque: "Famoso \"recomendando\" investimento é montagem comum: usam fotos e vídeos de gente conhecida sem autorização." },
        { id: "i3", texto: ["R$ 300 viram R$ 4.500 em 7 dias", "renda de R$ 2.000 por semana sem sair de casa"], suspeito: true, porque: "Ganho alto, rápido e fácil não existe em investimento de verdade." },
        { id: "i4", texto: ["Rendimento garantido, risco zero.", "Lucro certo e sem risco."], suspeito: true, porque: "Todo investimento tem risco. Quem promete lucro garantido está mentindo." },
        { id: "i5", texto: ["Só hoje: últimas 20 vagas.", "As vagas acabam à meia-noite."], suspeito: true, porque: "Pressa e \"vagas\" para você não pesquisar antes." },
        { id: "i6", texto: ["Invista com responsabilidade.", "Consulte as regras antes de investir."], suspeito: false, porque: "Frase de aviso comum, que aparece até em anúncio de golpe. Ela não pede nada." }
      ],
      porque: "Famoso usado sem autorização, ganho alto e rápido, \"lucro garantido\" e pressa: é golpe de investimento. O selo e o \"Patrocinado\" não mudam nada: anúncio pago e selo podem ser comprados, e um print com selo se falsifica.",
      dica: "Antes de investir, confira se a empresa tem autorização do órgão que regula o mercado (no Brasil, a CVM) e desconfie de qualquer promessa de lucro garantido. Famoso em anúncio não é garantia de nada." },

    { id: "redes-grifar-app-lanterna", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "permissao", contexto: "Você queria só uma lanterna e baixou este app na loja de apps do celular.", app: "Lanterna Turbo Max", desenvolvedor: "{{l1}}", info: "{{l2}}",
        permissoes: ["{{l3}}", "{{l4}}", "{{l5}}", "{{l6}}", "{{l7}}", "{{l8}}"] },
      trechos: [
        { id: "l1", texto: "Super Utilities Global", suspeito: false, porque: "Desenvolvedor desconhecido não é, sozinho, sinal de golpe: muitos apps bons são de empresas pequenas." },
        { id: "l2", texto: ["4,8 ★ · 500 mil downloads", "4,7 ★ · 1 milhão de downloads"], suspeito: false, porque: "Nota e downloads ajudam pouco, porque podem ser inflados. Não pesam para nenhum lado aqui." },
        { id: "l3", texto: "Câmera e flash", suspeito: false, porque: "A lanterna usa o flash, que fica junto da câmera. Combina com o app." },
        { id: "l4", texto: "Ler e enviar SMS", suspeito: true, porque: "Lanterna não precisa de SMS. Com isso, o app lê os códigos de verificação que chegam e pode mandar mensagens." },
        { id: "l5", texto: "Acessibilidade: ver e controlar a tela", suspeito: true, porque: "É das permissões mais perigosas: deixa o app ler tudo na tela e tocar por você, até no app do banco." },
        { id: "l6", texto: "Ver e editar seus contatos", suspeito: true, porque: "Lanterna não usa contatos. Lista de contatos vale dinheiro para golpista." },
        { id: "l7", texto: "Acesso à internet (para anúncios)", suspeito: false, porque: "Comum em app gratuito com anúncios. Sozinho, não é o problema." },
        { id: "l8", texto: "Vibrar", suspeito: false, porque: "Inofensivo e comum." }
      ],
      porque: "Uma lanterna só precisa do flash. SMS, acessibilidade e contatos não têm nada a ver com o que o app faz: é o pacote de quem quer roubar códigos e mexer no seu celular. Desenvolvedor pequeno, nota e internet para anúncios não decidem nada aqui.",
      dica: "Antes de aceitar, pergunte: o app precisa disso para fazer o que promete? Acessibilidade e SMS estão entre as permissões mais perigosas: dê só a apps que você conhece e que precisam delas de verdade." },

    { id: "redes-grifar-legitimo-scanner", tipo: "grifar", titulo: "Grife o que é suspeito", enunciado: GRIFAR,
      cena: { tipo: "permissao", contexto: "A escola indicou o app Escaneia Doc, da Papel Digital Ltda, para mandar documentos digitalizados. Você baixou pela loja de apps do celular.", app: "Escaneia Doc", desenvolvedor: "{{m1}}", info: "{{m2}}",
        descricao: "Digitalize documentos com a câmera e salve em PDF.", permissoes: ["{{m3}}", "{{m4}}"], rodape: "{{m5}}" },
      trechos: [
        { id: "m1", texto: "Papel Digital Ltda", suspeito: false, porque: "É o desenvolvedor que a escola indicou." },
        { id: "m2", texto: ["4,6 ★ · 1 milhão de downloads", "4,5 ★ · 800 mil downloads"], suspeito: false, porque: "Nota e downloads não provam nada sozinhos, mas aqui também não são sinal de problema." },
        { id: "m3", texto: ["Câmera: só enquanto o app estiver em uso", "Câmera (para fotografar os documentos)"], suspeito: false, porque: "Um app de digitalizar precisa da câmera. Combina com o que ele faz." },
        { id: "m4", texto: "Salvar arquivos: os PDFs que você criar", suspeito: false, porque: "Precisa guardar os PDFs que faz. Também combina." },
        { id: "m5", texto: "Você pode mudar as permissões depois em Ajustes > Apps.", suspeito: false, porque: "Informação comum e verdadeira. Não pede nada." }
      ],
      porque: "O app pede só o que precisa para digitalizar: câmera e lugar para salvar os PDFs. Nada de SMS, contatos ou acessibilidade. E é o app e o desenvolvedor que a escola indicou. É legítimo: nem toda permissão é perigo, ela só precisa combinar com o que o app faz.",
      dica: "Permissão boa é a que combina com o app. Quando der, escolha \"só enquanto o app estiver em uso\" e revise de vez em quando em Ajustes > Apps." }
  ];

  /* ------------------------- Posição 2: inspecionar ------------------------- */
  const REDES = "Toque (ou use Tab) em cada rede para ver os detalhes na barra de baixo e responda.";
  const inspecionar = [
    { id: "redes-inspecionar-gemea", tipo: "inspecionar", titulo: "Inspecione as redes", enunciado: REDES,
      cena: { tipo: "wifi", contexto: "Você está no Café Central. O cartaz no balcão diz: rede Cafe_Central, senha no recibo.",
        redes: [{ nome: "{{w1}}", protegida: true, sinal: 2 }, { nome: "{{w2}}", protegida: false, sinal: 4 }, { nome: "{{w3}}", protegida: true, sinal: 1 }] },
      links: [
        { id: "w1", texto: "Cafe_Central", href: "protegida (WPA2), pede senha · o mesmo nome do cartaz do balcão" },
        { id: "w2", texto: "Cafe Central Free", href: "aberta, sem senha · nome parecido, mas diferente do cartaz · sinal muito forte: pode ser um aparelho aqui perto" },
        { id: "w3", texto: "Apto_302", href: "protegida, pede senha · rede de algum vizinho" }
      ],
      pergunta: "Em qual rede você entra?",
      opcoes: [
        { id: "a", texto: "Na Cafe_Central, que é a do cartaz; a Free só imita o nome do café", certa: true, porque: "Isso. O cartaz diz qual nome usar; o nome parecido e o sinal forte não dizem nada. Só lembre que uma gêmea pode copiar até o nome exato: para coisas sensíveis, use https, o app oficial ou os dados do celular." },
        { id: "b", texto: "Na Cafe Central Free: tem o sinal mais forte aqui dentro", porque: "Sinal forte só mostra que o aparelho está perto, e pode ser o de alguém sentado ao seu lado. O nome não é o do cartaz." },
        { id: "c", texto: "Na Cafe_Central, porque o cadeado mostra que a rede é mesmo do café", parcial: 0.5, porque: "A rede é a certa, mas pelo motivo errado: o cadeado só quer dizer que a conexão até o roteador é cifrada. Qualquer um cria uma rede com senha e nome igual. Quem diz qual nome usar é o cartaz." },
        { id: "d", texto: "Em qualquer uma das duas: as duas levam o nome do café na rede", porque: "Nome de rede qualquer um escolhe. Por isso existe a rede \"gêmea\": um nome parecido para você entrar na rede de outra pessoa." }
      ],
      revelar: "Cafe Central Free: aberta, com um nome que não está no cartaz e sinal fortíssimo. É o jeito de uma rede \"gêmea\" criada por alguém perto, para ver por onde você navega ou mostrar páginas falsas.",
      porque: "Use o nome que o café informa (cartaz ou equipe). Qualquer pessoa pode criar uma rede com nome parecido, ou até igual, e sinal forte só mostra que o aparelho está perto. O cadeado não prova o dono: só diz que a conexão até o roteador é cifrada. Por isso, mesmo na rede certa, coisas sensíveis vão por https, pelo app oficial ou pelos dados do celular.",
      dica: "Em lugar público, confirme o nome exato da rede com a equipe ou no cartaz. Na dúvida, use os dados do celular. E prefira sites e apps com https, que protegem o conteúdo mesmo numa rede ruim." },

    { id: "redes-inspecionar-portal", tipo: "inspecionar", titulo: "Inspecione a rede e a página",
      enunciado: "Leia a barra de endereço da página. Toque (ou use Tab) na rede e nos links da página para ver os detalhes na barra de baixo e responda.",
      cena: { tipo: "wifi", rotulo: "Detalhes", contexto: "No aeroporto, você conectou na rede aberta Aeroporto_WiFi_Gratis e esta página abriu sozinha. O site oficial do aeroporto é aeroportocentral.example.",
        redes: [{ nome: "{{c1}}", protegida: false, sinal: 3, conectada: true }, { nome: "Lounge_Clientes", protegida: true, sinal: 2 }],
        portal: { titulo: "Wi-Fi grátis do Aeroporto Central", endereco: "http://login.conectar-gratis.example/entrar", corpo: "Para navegar grátis por 2 horas, {{c2}} e aceite os {{c3}}.", campos: ["E-mail", "Senha do e-mail"], botao: "Entrar e navegar" } },
      links: [
        { id: "c1", texto: "Aeroporto_WiFi_Gratis", href: "aberta, sem senha · qualquer pessoa por perto pode criar uma rede com este nome" },
        { id: "c2", texto: "entre com a sua conta de e-mail", href: "http://login.conectar-gratis.example/entrar/email" },
        { id: "c3", texto: "termos de uso do aeroporto", href: "https://www.aeroportocentral.example/termos-wifi" }
      ],
      pergunta: "O que você faz com esta página?",
      opcoes: [
        { id: "a", texto: "Não digito, porque Wi-Fi não precisa da senha do meu e-mail", certa: true, porque: "Isso. E a barra de endereço mostra outro dono (conectar-gratis.example), sem https." },
        { id: "b", texto: "Entro, porque a página abriu sozinha ao conectar, como nos portais de verdade", porque: "Abrir sozinha é normal em portal de Wi-Fi, de verdade ou falso. O que entrega é pedir a senha do e-mail." },
        { id: "c", texto: "Entro, já que o link dos termos leva ao site oficial do aeroporto", porque: "Golpes misturam um link verdadeiro para passar confiança. A página em si, e o botão de entrar, são de conectar-gratis.example. E nome de rede qualquer um escolhe." },
        { id: "d", texto: "Digito uma senha antiga que não uso mais, para liberar sem arriscar a atual", porque: "Senha antiga ajuda o golpista a adivinhar a nova e pode ainda abrir outras contas. E dá a ele seu e-mail confirmado." }
      ],
      revelar: "Barra de endereço: http://login.conectar-gratis.example/entrar → domínio de verdade: conectar-gratis.example, sem https; o oficial é aeroportocentral.example. Só o link dos termos ia para o site do aeroporto.",
      porque: "Portais de Wi-Fi existem e abrem sozinhos, mas pedem aceite de termos, número do voo ou um código, e não a senha do seu e-mail. A página é de outro dono (conectar-gratis.example), mesmo com um link verdadeiro dos termos no meio. E rede aberta com nome de lugar qualquer um cria.",
      dica: "Página de Wi-Fi pedindo senha de e-mail, banco ou rede social: feche e esqueça a rede. Se digitou, troque a senha usando os dados do celular." },

    { id: "redes-inspecionar-entrar-com", tipo: "inspecionar", titulo: "Inspecione o pedido",
      enunciado: "Toque (ou use Tab) em cada pedido do app para ver o que ele permite e responda.",
      cena: { tipo: "permissao", modo: "entrar", contexto: "Uma amiga postou o Quiz das Estrelas no Mural. Para jogar, ele pede para você entrar com a sua conta Nuvem Clara.",
        app: "Quiz das Estrelas", desenvolvedor: "QuizMania Apps (não verificado)", conta: "Nuvem Clara", permissoes: ["{{o1}}", "{{o2}}", "{{o3}}", "{{o4}}"] },
      links: [
        { id: "o1", texto: "Ver seu nome e foto do perfil", href: "normal no \"entrar com\": serve para mostrar seu nome no jogo." },
        { id: "o2", texto: "Ler, enviar e apagar seus e-mails", href: "acesso completo ao e-mail: dá para ler códigos de recuperação e mandar golpes em seu nome." },
        { id: "o3", texto: "Ver e baixar todos os seus arquivos", href: "fotos, documentos e tudo o que está guardado na nuvem." },
        { id: "o4", texto: "Ver e editar seus contatos", href: "a lista de contatos, para mandar o mesmo golpe aos seus amigos." }
      ],
      pergunta: "Você só queria jogar o quiz. O que a lista mostra?",
      opcoes: [
        { id: "a", texto: "Que pede muito além de nome e foto, então cancelo e não autorizo o app", certa: true, porque: "Isso. Para um quiz, nome e foto bastam. Ler e apagar e-mails é a chave da sua conta." },
        { id: "b", texto: "Que é seguro, porque a tela é da Nuvem Clara e eu não digito senha", porque: "A tela é verdadeira, mas quem recebe o acesso é o app. Sem senha nenhuma, ele entra no seu e-mail." },
        { id: "c", texto: "Que dá para aceitar agora e tirar o acesso depois, se o jogo for ruim", porque: "Em minutos o app pode ler e copiar seus e-mails e arquivos. Tirar depois não desfaz o que ele já levou." },
        { id: "d", texto: "Que é o pacote padrão de quem usa \"entrar com\", já que vem da tela oficial", porque: "O padrão é nome, foto e às vezes e-mail. Cada app escolhe o que pede, e este pede demais." }
      ],
      revelar: "Pedido normal: nome e foto. Pedidos demais para um quiz: ler, enviar e apagar e-mails; baixar todos os arquivos; editar contatos.",
      porque: "\"Entrar com\" só precisa de nome, foto e, às vezes, e-mail. Um quiz pedindo para ler e apagar e-mails, baixar arquivos e editar contatos quer a chave da sua conta. A tela ser da Nuvem Clara de verdade não muda nada: quem recebe o acesso é o app.",
      dica: "No \"entrar com\", leia a lista antes de aceitar. Pedido grande para algo pequeno: cancele. De tempos em tempos, revise os apps conectados à sua conta e remova os que não usa." },

    { id: "redes-inspecionar-legitimo-cafe", tipo: "inspecionar", titulo: "Inspecione as redes", enunciado: REDES,
      cena: { tipo: "wifi", contexto: "No Café Aroma, você perguntou no balcão e a atendente disse: a rede dos clientes é CafeAroma_Clientes, e a senha está no recibo.",
        redes: [{ nome: "{{n1}}", protegida: true, sinal: 3 }, { nome: "{{n2}}", protegida: true, sinal: 3 }, { nome: "Celular-de-Ana-7781", protegida: true, sinal: 1 }] },
      links: [
        { id: "n1", texto: "CafeAroma_Clientes", href: "protegida (WPA2), pede senha · o mesmo nome que a atendente disse" },
        { id: "n2", texto: "CafeAroma_Equipe", href: "protegida, pede senha · rede interna da equipe, que a atendente não indicou" }
      ],
      pergunta: "Em qual rede você entra, e o que o cadeado quer dizer?",
      opcoes: [
        { id: "a", texto: "Na CafeAroma_Clientes; o cadeado só cifra o trecho até o roteador", certa: true, porque: "Isso. A rede é a que a equipe confirmou, e o cadeado protege o trecho entre o celular e o roteador, não diz quem é o dono." },
        { id: "b", texto: "Na CafeAroma_Equipe, porque rede da equipe costuma ser mais protegida", porque: "A rede da equipe não é para clientes e a atendente não indicou. A que você confirmou é a CafeAroma_Clientes." },
        { id: "c", texto: "Na CafeAroma_Clientes; com cadeado, ninguém vê nada do que eu faço lá", porque: "A rede é a certa, mas o cadeado não esconde tudo: ele cifra até o roteador, e quem controla a rede ainda vê por onde você navega. O https dos sites é que protege o conteúdo." },
        { id: "d", texto: "Em nenhuma: rede de café é perigosa, uso os dados do celular", parcial: 0.5, porque: "Usar os dados é uma escolha segura. Mas a rede confirmada pela equipe também serve, com o cuidado de usar sites e apps com https." }
      ],
      revelar: "CafeAroma_Clientes: protegida, com o mesmo nome que a equipe confirmou. Cadeado = conexão cifrada entre o celular e o roteador; não diz quem é o dono da rede.",
      porque: "A rede tem o nome que a equipe confirmou: pode usar para navegar (uma gêmea poderia copiar até esse nome, então o cuidado com coisas sensíveis continua). O cadeado quer dizer que a conexão entre o celular e o roteador é cifrada; ele não diz quem é o dono da rede nem protege o que acontece depois do roteador. Por isso, siga usando sites e apps com https.",
      dica: "Rede confirmada com a equipe é uma boa escolha. Para coisas sensíveis, como o banco, os dados do celular continuam sendo a opção mais tranquila." }
  ];

  /* ------------------------- Posição 3: decidir ------------------------- */
  const decidir = [
    { id: "redes-decidir-marketplace", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Você quer comprar um celular usado anunciado no Mercado Praça. O vendedor respondeu no chat do anúncio.",
      cena: { tipo: "celular", app: "Mercado Praça · chat do anúncio", contexto: "No Mercado Praça, o pagamento feito pelo site fica guardado até você confirmar que recebeu o produto.", contato: "Lucas Eletrônicos", numero: "★ 4,9 · 37 vendas", hora: "15:12",
        msgs: [
          { de: "ele", hora: "15:02", texto: "Oi! O celular ainda está disponível sim 😊" },
          { de: "eu", hora: "15:05", texto: "Ótimo, vou comprar pelo site." },
          { de: "ele", hora: "15:09", texto: "Pelo site demora e tem taxa. Faz um Pix direto pra mim que te dou 15% de desconto e envio hoje." },
          { de: "ele", hora: "15:09", texto: "Chave: lucas.vendas@emailzinho.example" }
        ] },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Compro pelo site do Mercado Praça, que guarda o pagamento até eu receber", certa: true, porque: "Isso. Dentro da plataforma, se o celular não chegar, o dinheiro volta. Fora dela, não há quem devolva." },
        { id: "b", texto: "Faço o Pix direto, já que o perfil dele tem nota 4,9 e já fez várias vendas", porque: "Nota e vendas podem ser de uma conta invadida ou comprada. Fora do site, você perde a proteção." },
        { id: "c", texto: "Peço uma foto do documento dele antes de fazer o Pix fora do site", porque: "Foto de documento se rouba ou se inventa. Ela não traz o seu dinheiro de volta." },
        { id: "d", texto: "Faço o Pix de metade agora e pago o resto quando o celular chegar", porque: "Metade perdida ainda é perda. O golpista some com o que você mandou." }
      ],
      porque: "Pagando fora da plataforma, você perde a proteção dela: se o produto não chegar, ninguém devolve. Nota e vendas podem ser de uma conta invadida ou comprada, e foto de documento se rouba ou se inventa. O desconto é a isca.",
      dica: "Negocie e pague dentro da plataforma. Vendedor que insiste em Pix direto, outro app de mensagens ou link de pagamento por fora: denuncie o anúncio." },

    { id: "redes-decidir-legitimo-suporte", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Você reclamou no Mural que seu Pix não caiu. Esta resposta chegou.",
      cena: { tipo: "perfil", rede: "Mural", contexto: "O site do Banco Aurora (bancoaurora.example) indica que a conta oficial dele no Mural é @bancoaurora.",
        respostaA: { nome: "Marina Arvoredo", usuario: "@marina.arvoredo", texto: "@bancoaurora meu Pix de ontem não caiu até agora!" },
        nome: "Banco Aurora", usuario: "@bancoaurora", verificado: true, seguidores: "2,1 milhões de seguidores", criado: "Entrou em março de 2011",
        post: "Oi, Marina! Sentimos muito. Não mande dados por aqui nem por mensagem privada. Abra o app do Banco Aurora e vá em Ajuda > Pix, ou acesse bancoaurora.example/ajuda. Se preferir, ligue para o número do verso do seu cartão." },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Sigo a orientação dela e abro o app do banco pelo caminho de sempre", certa: true, porque: "Isso. É a conta oficial e ela não pede nada: só manda você ao app, ao site e ao telefone oficiais." },
        { id: "b", texto: "Ignoro a resposta, porque selo de verificado também pode ser comprado", porque: "O selo sozinho não provaria, é verdade. Mas aqui o @ é o mesmo que o site do banco indica, a conta é antiga e não pede nada." },
        { id: "c", texto: "Mando meu CPF e o comprovante por mensagem privada, para agilizar", porque: "A própria resposta disse para não mandar dados. E mensagem privada é onde golpistas fingem ser o banco." },
        { id: "d", texto: "Respondo com meu telefone, para a equipe do banco me ligar mais rápido", porque: "Telefone publicado atrai golpistas que vigiam essas conversas e ligam fingindo ser o banco." }
      ],
      porque: "É a conta oficial: o @ é o mesmo que o site do banco indica, a conta é antiga e a resposta não pede nada, só manda você ao app e ao site oficial. O selo sozinho não provaria, mas aqui ele vem junto com tudo isso. Publicar telefone ou mandar dados atrai golpistas que vigiam essas conversas.",
      dica: "Conta oficial de verdade manda você para o app, o site ou o telefone oficial, e não pede dados. Para conferir o @, veja o que o site oficial da empresa indica." },

    { id: "redes-decidir-codigo-amiga", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Chegaram estas mensagens da Bia no Mural.",
      cena: { tipo: "celular", app: "Mural · mensagens", contexto: "A Bia é sua amiga da faculdade; vocês conversam no Mural há anos. Um minuto depois destas mensagens, chegou um SMS: “Mural: seu código para entrar na conta é 552 019.”", contato: "Bia Moreira", hora: "20:41",
        msgs: [
          { de: "ele", hora: "20:38", texto: "Amigaaa, tô concorrendo num concurso de fotos! 📸" },
          { de: "ele", hora: "20:38", texto: "Vai chegar um código de 6 dígitos no seu celular pra validar o voto. Me manda aqui? É rapidinho!" },
          { de: "ele", hora: "20:39", texto: "Ah, e vota também por esse link: concurso-fotos.example/votar" }
        ] },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Não mando o código e aviso a Bia por outro canal que a conta dela foi invadida", certa: true, porque: "Isso. O SMS diz para que serve o código: entrar na SUA conta. E a Bia precisa saber que perdeu a dela." },
        { id: "b", texto: "Mando o código: é a conta da Bia, com as fotos e as conversas de anos", porque: "A conta é dela, mas quem escreve agora é outra pessoa. Com o código, ela toma a sua conta também." },
        { id: "c", texto: "Peço um áudio dela antes; se for a voz da Bia, aí mando o código", porque: "Áudio pode ser antigo, tirado de outra conversa, ou imitado. E nenhum áudio torna seguro passar um código de entrada." },
        { id: "d", texto: "Voto só pelo link que ela mandou, sem passar o código que chegou", porque: "O link do \"concurso\" é a mesma armadilha: costuma pedir login ou o mesmo código." }
      ],
      porque: "O SMS diz para que serve o código: entrar na SUA conta. Quem pede é quem tomou a conta da Bia e quer a sua também. Áudio pode ser antigo ou imitado, e o link do \"concurso\" é a mesma armadilha.",
      dica: "Código de verificação não serve para votar, ganhar prêmio nem confirmar nada para os outros. Pediram o seu? É golpe, mesmo vindo de amigo. Avise a pessoa por outro canal." },

    { id: "redes-decidir-sorteio", tipo: "decidir", titulo: "O que você faz agora?",
      enunciado: "Esta mensagem chegou no Mural, depois que você comentou no sorteio da Loja Vitrine.",
      cena: { tipo: "celular", app: "Mural · mensagens", contexto: "A Loja Vitrine anunciou um sorteio de celular no perfil oficial @lojavitrine, que é o que o site lojavitrine.example indica.", contato: "Loja Vitrine Sorteios", numero: "@lojavitrine.sorteios", hora: "12:06",
        msgs: [
          { de: "ele", hora: "12:04", texto: "Parabéns! 🎉 Você foi sorteada no sorteio do celular novo da Loja Vitrine!" },
          { de: "ele", hora: "12:04", texto: "Para receber, pague só o frete de R$ 29,90 em até 1 hora: lojavitrine-premios.example/frete" }
        ] },
      pergunta: "O que você faz agora?",
      opcoes: [
        { id: "a", texto: "Confiro no perfil oficial @lojavitrine se saiu o resultado, sem pagar", certa: true, porque: "Isso. O resultado de verdade aparece no perfil oficial, e prêmio não se paga para receber." },
        { id: "b", texto: "Pago o frete: R$ 29,90 é pouco perto do preço de um celular novo", porque: "É assim que o golpe funciona: valor pequeno para um prêmio grande que não existe. E o cartão digitado ainda pode ser usado de novo." },
        { id: "c", texto: "Mando meu endereço e o CPF, mas sem pagar o frete, para garantir o prêmio", porque: "Endereço e CPF alimentam outros golpes e cadastros falsos. E o perfil nem é o oficial." },
        { id: "d", texto: "Pago o frete com cartão, já que dá para contestar a compra depois", porque: "Contestar pode não dar certo, e os dados do cartão ficam com o golpista para novas compras." }
      ],
      porque: "Perfil parecido, mas não é o oficial (@lojavitrine.sorteios), prazo de 1 hora e cobrança para liberar prêmio: é o golpe do falso sorteio. Prêmio de verdade não cobra frete por link. Endereço e CPF também alimentam outros golpes.",
      dica: "Ganhou sorteio? Confira no perfil oficial (o que o site da loja indica) se o resultado saiu. Não pague nada para receber prêmio." }
  ];

  /* ------------------------- Posição 4: ordenar ------------------------- */
  const ordenar = [
    { id: "redes-ordenar-app-malicioso", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Você instalou um app que pediu acessibilidade e SMS, e agora o celular está fazendo coisas sozinho. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "a", texto: "Pôr o celular em modo avião para cortar a internet do app", porque: "Sem internet, o app não manda seus códigos nem recebe ordens do golpista." },
        { id: "b", texto: "Tirar a acessibilidade do app e desinstalá-lo em Ajustes > Apps", porque: "Acessibilidade é o que deixa o app mexer na tela por você. Tirando, ele para de agir." },
        { id: "c", texto: "De outro aparelho, ligar para o banco pelo número do verso do cartão e contar o que houve", porque: "O banco pode travar transações enquanto você limpa o celular." },
        { id: "d", texto: "Trocar as senhas do e-mail e do banco, de um aparelho de confiança", porque: "O app pode ter lido o que você digitou." },
        { id: "e", texto: "Ficar de olho em códigos por SMS e compras que você não fez", porque: "Código que você não pediu mostra que alguém ainda tenta entrar." }
      ],
      porque: "Primeiro cortar o app (modo avião e tirar a acessibilidade), depois proteger o dinheiro pelo banco, trocar as senhas de um lugar limpo e vigiar.",
      dica: "Baixe apps só da loja oficial e confira se as permissões combinam com o que o app faz. Se ainda houver algo estranho, leve o celular a uma assistência de confiança." },

    { id: "redes-ordenar-conta-invadida", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Alguém entrou na sua conta do Mural e está mandando mensagens para seus amigos. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "a", texto: "Recuperar a conta pelo \"esqueci a senha\" do app ou do site oficial do Mural", porque: "Primeiro, voltar a mandar na conta." },
        { id: "b", texto: "Trocar a senha e encerrar as sessões em outros aparelhos", porque: "Derruba o golpista de onde ele estiver logado." },
        { id: "c", texto: "Ativar a verificação em duas etapas", porque: "Mesmo com a senha, ele não entra de novo sem o segundo passo." },
        { id: "d", texto: "Avisar seus amigos por outro canal para ignorarem pedidos de dinheiro ou de código", porque: "Os pedidos feitos em seu nome continuam lá; seus amigos precisam saber." },
        { id: "e", texto: "Revisar e remover apps conectados à conta que você não reconhece", porque: "Um app autorizado pode ser a porta dos fundos por onde ele entrou." }
      ],
      porque: "Recuperar, trocar a senha e derrubar sessões, trancar com duas etapas, avisar quem pode ser enganado e, por fim, fechar as portas dos fundos (apps conectados).",
      dica: "Se o golpista trocou o e-mail e o telefone da conta, use a opção de recuperação \"minha conta foi invadida\" do app oficial. Nunca pague \"especialista\" que promete recuperar contas." },

    { id: "redes-ordenar-wifi-falso", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Numa rede Wi-Fi falsa, você digitou a senha do seu e-mail numa página de login. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "a", texto: "Desconectar da rede e mandar o celular esquecê-la", porque: "Para o celular não voltar a entrar sozinho na rede falsa." },
        { id: "b", texto: "Pelos dados do celular, trocar a senha do e-mail no app ou no site oficial", porque: "A senha digitada já está com quem criou a rede." },
        { id: "c", texto: "Encerrar as sessões abertas e ativar a verificação em duas etapas", porque: "Derruba quem já entrou e dificulta a próxima tentativa." },
        { id: "d", texto: "Trocar a senha nos outros sites onde você usava a mesma", porque: "Robôs testam a senha roubada em outros serviços." },
        { id: "e", texto: "Avisar a equipe do local sobre a rede falsa e ficar de olho em avisos de login", porque: "Protege outras pessoas, e um aviso de login estranho mostra se algo escapou." }
      ],
      porque: "Sair da rede falsa, trocar a senha por uma conexão confiável, derrubar sessões, proteger as outras contas com a mesma senha e, por fim, avisar e vigiar.",
      dica: "Página de Wi-Fi não precisa de senha de e-mail, banco ou rede social. Se pedir, feche." },

    { id: "redes-ordenar-pix-fora", tipo: "ordenar", titulo: "Ponha os passos na ordem",
      enunciado: "Você fez um Pix direto para um vendedor do Mercado Praça, fora do site, e o produto não chegou. Coloque os passos na ordem em que fazer.",
      passos: [
        { id: "a", texto: "Avisar seu banco agora, pelo app ou número do verso do cartão, e pedir a devolução do Pix por golpe (MED)", porque: "Quanto antes o banco souber, maior a chance de bloquear o dinheiro na conta do golpista." },
        { id: "b", texto: "Registrar boletim de ocorrência com prints e o comprovante, e denunciar o anúncio no Mercado Praça", porque: "Registra o golpe para o pedido de devolução e tira o anúncio do ar, protegendo outros compradores." },
        { id: "d", texto: "Acompanhar o pedido de devolução com o protocolo do banco", porque: "O banco responde pelo protocolo; guarde o número." },
        { id: "e", texto: "Desconfiar de quem aparecer prometendo recuperar o dinheiro em troca de uma taxa", porque: "É o \"golpe da recuperação\": cobra de quem já perdeu." }
      ],
      porque: "Dinheiro primeiro: o pedido de devolução do Pix (MED) funciona melhor nas primeiras horas. Depois registrar e denunciar, acompanhar o pedido e não cair no segundo golpe.",
      dica: "Pagou fora da plataforma? Não tenha vergonha de avisar o banco na hora. E da próxima vez: pagamento só dentro do site." }
  ];

  A.registrarModulo({ id: "redes", nome: "Redes, apps e Wi-Fi", icone: "wifi", resumo: "Wi-Fi, apps e perfis: 4 atividades", posicoes: [grifar, inspecionar, decidir, ordenar] });
})();
