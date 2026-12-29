/* E-mails comuns de empresa (loja, curso, rede social, banco, código) precisam ficar em Baixo; os golpes gêmeos, em Alto.
   Todos os textos foram escritos para este teste. Uso: node tests/seg-emails-comuns.js [-v] */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, ".."), ctx = { console, URL, atob }; ctx.window = ctx; vm.createContext(ctx);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js"].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, "js", f), "utf8"), ctx, { filename: f }));
const E = ctx.ISCA.engine;
// Do jeito que a extensão manda: o texto visível, a lista de endereços no fim e cada link com o seu texto
const mail = (sender, subject, texto, links = []) => ({ sender, subject, body: texto + (links.length ? "\n\n[Links do e-mail: " + links.map(l => l[1]).filter(u => /^https?:/i.test(u)).join(" ") + "]" : ""), anchors: links.map(l => ({ text: l[0], href: l[1] })), useML: true });
const RASTRO = "?utm_source=email&utm_medium=crm&utm_campaign=" + "a1b2c3d4".repeat(14);
const daf = [["Acompanhar", "https://clicks.dafiti.com.br/f/a/" + RASTRO], ["Cancelar inscrição", "https://clicks.dafiti.com.br/u/sair"]];
const cou = [["Ver curso", "https://link.coursera.org/ls/click" + RASTRO], ["", "http://?lid=abc123&utm_medium=email&utm_source=marketing"], ["Ajuda", "https://link.coursera.org/ajuda"]];
const goo = [["Ver detalhes", "https://c.gle/" + "Ab9".repeat(50)], ["Conta do Google", "https://myaccount.google.com/connections"]];
const lnk = [["Ver", "https://www.linkedin.com/comm/feed/" + RASTRO], ["App", "https://www.linkedin.com/e/v2?url=https%3A%2F%2Flinkedinmobileapp%2Ecom%2Finstalar&midToken=AQ1"]];
const spo = [["Ouvir agora", "https://www.spotify.com/br/premium/" + RASTRO], ["App", "https://play.google.com/store/apps/details?id=com.spotify.music"]];

const NORMAIS = [
  mail("Coursera <Coursera@m.learn.coursera.org>", "Sugestão: fundamentos de proteção de dados", "Escolhemos um curso para você. Aprenda a cuidar de riscos com apoio de quem já trabalha na área. Lugares por tempo limitado, limited time. Faça login para ver o seu progresso. Comece hoje e siga no seu ritmo.", cou),
  mail("Coursera <Coursera@m.learn.coursera.org>", "Ahorra en tu próximo curso", "Por tiempo limitado, ahorra en el plan anual y aprende con universidades de todo el mundo. Elige tu curso y empieza cuando quieras.", cou),
  mail("Dafiti <no-reply@pedido.dafiti.com.br>", "Seu pedido está com a transportadora", "Oi! Boa notícia: o pedido saiu do nosso centro e já está com a transportadora. Nota fiscal emitida. Valor dos produtos R$ 189,90, frete grátis. Para acompanhar, clique aqui. O prazo começa a contar depois da aprovação do pagamento.", daf),
  mail("Dafiti <no-reply@pedido.dafiti.com.br>", "Saiu para entrega", "O entregador está a caminho com o seu pedido. Total R$ 99,90, frete R$ 0. Antes de receber, confira se a embalagem está fechada. Clique abaixo para acompanhar. Frete grátis na próxima compra.", daf),
  mail("Dafiti <no-reply@pedido.dafiti.com.br>", "Pedido entregue", "Seu pedido foi entregue. Se algo não serviu, a troca é grátis e o reembolso volta no mesmo cartão. Clique aqui para pedir a troca em até 30 dias.", daf),
  mail("Dafiti <no-reply@auto.email.dafiti.com.br>", "Tem bônus para você", "Você tem um cupom de bônus. O frete não conta para o valor mínimo. Uso único por CPF. A promoção pode ser encerrada a qualquer momento e não vale para pedido cancelado. Clique aqui e escolha com frete grátis. Para não receber mais, cancele sua inscrição.", daf),
  mail("Google <noreply-accounts@google.com>", "Você compartilhou alguns dados da sua Conta do Google", "Você permitiu que o app acessar seu nome e e-mail. Você compartilhou seus dados com loja.example. Você pode ver e remover esse acesso quando quiser na sua Conta do Google.", goo),
  mail("Google <google-noreply@google.com>", "Mudança na forma de confirmar a idade", "Alguns recursos usam a sua data de nascimento. Se ela não estiver na conta, um recurso pode ficar desativado. Saiba como isso funciona e o que muda para você. Não é preciso fazer nada agora.", goo),
  mail("Google Play <googleplay-noreply@google.com>", "Novidade ao confirmar compras", "A partir do próximo mês, algumas compras vão pedir a sua senha ou biometria no aparelho. Você escolhe isso nas configurações da Play Store. Veja como funciona.", goo),
  mail("Google <no-reply@accounts.google.com>", "Alerta de segurança", "Novo login no Windows. Percebemos um novo acesso à sua Conta do Google. Se foi você, não precisa fazer nada. Se não foi, ajudaremos você a proteger a conta. Verificar atividade", [["Verificar atividade", "https://accounts.google.com/AccountChooser?continue=https://myaccount.google.com/alert"]]),
  mail("Google Sala de Aula <no-reply@classroom.google.com>", "Novo comunicado na turma", "A professora publicou um comunicado: a entrega do trabalho foi adiada para sexta. Abrir na Sala de Aula.", [["Abrir", "https://classroom.google.com/c/abc"]]),
  mail("Spotify <no-reply@spotify.com>", "Última chance: 3 meses de Premium", "Última chance de testar o Premium grátis por 3 meses. Oferta por tempo limitado. Depois, R$ 23,90 por mês. Cancele quando quiser. Termos se aplicam.", spo),
  mail("Spotify <no-reply@spotify.com>", "Suas músicas do ano", "A sua retrospectiva chegou. Veja o que você mais ouviu e compartilhe com os amigos. Abra no aplicativo.", spo),
  mail("LinkedIn <notifications-noreply@linkedin.com>", "Suas publicações foram vistas", "Suas publicações tiveram 210 impressões nesta semana. Veja quem viu e o que fez sucesso. Você recebe e-mails de notificação. Cancelar inscrição", lnk),
  mail("LinkedIn <jobs-noreply@linkedin.com>", "Empresa Alfa está contratando", "Vaga de analista júnior, trabalho remoto. Candidatura simplificada. Veja mais vagas parecidas com o seu perfil. Cancelar inscrição", lnk),
  mail("LinkedIn <invitations@linkedin.com>", "Você tem um convite", "Marina quer se conectar com você. Veja a experiência dela e aceite o convite. Cancelar inscrição", lnk),
  mail("Udemy <hello@students.udemy.com>", "Última chance de começar a estudar", "Última chance: cursos com desconto terminam hoje. Acesse a sua conta e escolha o próximo passo. Cancelar inscrição", [["Ver cursos", "https://ablink.students.udemy.com/ls/click" + RASTRO]]),
  mail("Netflix <info@members.netflix.com>", "Jogue com a família", "Chegou um jeito novo de jogar junto na TV. ESCOLHA UM JOGO E COMECE AGORA. Mensagem enviada para pessoa@gmail.com pela Netflix.", [["pessoa@gmail.com", "https://www.netflix.com/browse?lnktrk=1"], ["Jogar", "https://www.netflix.com/jogos"]]),
  mail("Adobe <mail@mail.adobe.com>", "Trabalhe de qualquer lugar", "Faça seus projetos de fim de ano no celular. Clique no link e teste. A Adobe Systems Software Ireland Limited envia este e-mail. Você pode pedir o cancelamento da inscrição.", [["Testar", "https://t3.mail.adobe.com/r/?id=1"]]),
  mail("Visa <marketing@mktmail.visa.com>", "Seu ano com a Visa", "Neste Natal, veja os benefícios do seu cartão: cupom em parceiros e entrada grátis em salas VIP. Nunca pedimos dados bancários ou senha em promoções. Dicas em visa.com.br/ajuda/seguranca.html", [["Ver benefícios", "https://t.mktmail.visa.com/r/?id=1"], ["Dicas", "https://www.visa.com.br/ajuda/seguranca.html"]]),
  mail("InfoMoney <relacionamento@mkt.infomoney.com.br>", "Quanto rende o seu dinheiro", "Veja a simulação da semana sobre renda fixa e entenda os prazos. Clique aqui para ler a reportagem.", [["Ler", "https://data.mkt.infomoney.com.br/T/v4000/abc"], ["Site", "http://www.infomoney.com.br"]]),
  mail("Fortinet <no-reply@fortinet.com>", "Account Verification Code", "Hello, your sign-in token code is 730154. Got this by mistake? Tell the sender and delete the message."),
  mail("GitHub <noreply@github.com>", "Your sudo verification code", "Your GitHub sudo code: 40719283. It works for 15 minutes. Keep it to yourself and never share it."),
  mail("Microsoft <account-security-noreply@accountprotection.microsoft.com>", "Seu código de uso único", "Seu código de uso único é 481726. Se você não pediu este código, pode ignorar este e-mail. Não compartilhe com ninguém."),
  mail("Docker <no-reply@notify.docker.com>", "Your one-time code", "Your verification code is 552817. It expires in 10 minutes. If you did not request it, ignore this email."),
  mail("iFood <no-reply@ifood.com.br>", "Seu pedido foi confirmado", "O restaurante aceitou seu pedido e a entrega chega em 40 minutos. Pagamento aprovado no cartão. Acompanhe no app.", [["Acompanhar", "https://www.ifood.com.br/pedidos"]]),
  mail("Uber <noreply@uber.com>", "Novo acesso na sua conta", "Um novo aparelho entrou na sua conta da Uber. Se foi você, ignore este e-mail. Caso contrário, troque a senha no aplicativo.", [["Ajuda", "https://help.uber.com/"]]),
  mail("Itaú <informativo@itau.com.br>", "Horários de fim de ano", "Nos dias 24 e 31 as agências abrem em horário reduzido. Pix, cartão e aplicativo funcionam normalmente.", [["Ver horários", "https://click.sfmct.itau.com.br/?qs=1"]]),
  mail("Canva <product@engage.canva.com>", "Modelos para o seu currículo", "Escolha um modelo grátis, mude as cores e baixe em PDF. Cancelar inscrição", [["Ver modelos", "https://engage.canva.com/click/abc"]]),
  mail("Samsung <samsunglatam@br.email.samsung.com>", "Até 55% OFF em tecnologia", "Ofertas de fim de ano com até 55% de desconto e frete grátis. Em até 12x sem juros. Cancelar inscrição", [["Aproveitar", "https://br.email.samsung.com/r/abc"]]),
  mail("Amazon <no-reply@amazon.com.br>", "Seu pacote chega hoje", "Seu pedido saiu para entrega e chega hoje até 22h. Você pode acompanhar o entregador no mapa.", [["Rastrear", "https://www.amazon.com.br/gp/css/order-history"]]),
  mail("Mercado Livre <no-reply@mercadolivre.com.br>", "Compra confirmada", "Sua compra foi aprovada. O vendedor já está preparando o pacote. Frete grátis. Se precisar, você tem 30 dias para devolver.", [["Ver compra", "https://www.mercadolivre.com.br/minhas-compras"]])
];
const GOLPES = [
  mail("Coursera <aviso@coursera-bolsas.example>", "Seu acesso está limitado", "Your account access is limited. Faça login agora e confirme seus dados e o cartão para liberar o certificado.", [["Entrar", "https://coursera-bolsas.example/login"]]),
  mail("Dafiti <no-reply@dafiti-pedidos.example>", "Pedido retido na transportadora", "Seu pedido está retido. Pague a taxa de R$ 29,90 para liberar a entrega ainda hoje.", [["Pagar taxa", "https://dafiti-pedidos.example/taxa"]]),
  mail("Dafiti <no-reply@pedido.dafiti.com.br>", "Pedido retido", "Seu pedido está retido na transportadora. Pague a taxa de R$ 29,90 hoje para liberar a entrega ou ele será devolvido.", [["Pagar taxa", "https://liberar-entrega.example/pagar"]]),
  mail("Dafiti <contato@loja-entregas.example>", "Problema na entrega", "Dafiti informa: seu pedido foi bloqueado. Atualize seu cadastro com CPF e cartão em até 24 horas.", [["Atualizar", "https://loja-entregas.example/cadastro"]]),
  mail("Google <noreply@google-contas.example>", "Você compartilhou dados da sua Conta do Google", "Um app desconhecido acessou seus dados. Entre agora e confirme sua senha para remover o acesso.", [["Remover acesso", "https://google-contas.example/entrar"]]),
  mail("Google <avisos@central-alertas.example>", "Novo login na sua Conta do Google", "Percebemos um novo login na sua Conta do Google em um aparelho Windows. Se foi você, não precisa fazer nada. Se não foi, verifique a atividade.", [["Verificar atividade", "https://central-alertas.example/v"]]),
  mail("Google <avisos@central-alertas.example>", "Nuevo inicio de sesión en tu Cuenta de Google", "Detectamos un nuevo inicio de sesión en tu Cuenta de Google desde Windows. Si fuiste tú, no tienes que hacer nada. Si no, revisa la actividad.", [["Revisar actividad", "https://central-alertas.example/es"]]),
  mail("Google <no-reply@accounts.google.com>", "Alerta de segurança", "Sua conta será suspensa em até 24 horas. Confirme sua senha imediatamente para evitar o bloqueio.", [["Confirmar", "https://verifica-conta.example/login"]]),
  mail("Google <no-reply@accounts.google.com>", "Alerta de segurança", "Sua conta será encerrada hoje. Responda este e-mail com a sua senha e o código que chegou no celular.", [["Ajuda", "https://myaccount.google.com/"]]),
  mail("Spotify <cobranca@spotify-premium.example>", "Pagamento recusado", "Não conseguimos cobrar o Premium. Atualize o cartão em 24 horas ou sua conta será cancelada.", [["Atualizar", "https://spotify-premium.example/pagar"]]),
  mail("Spotify <no-reply@playlist-premium.example>", "Sua assinatura Spotify vai acabar", "Spotify: sua assinatura foi suspensa. Clique aqui e confirme os dados do cartão para reativar.", [["Reativar", "https://playlist-premium.example/r"]]),
  mail("LinkedIn <vagas@linkedln.example>", "Recrutador quer falar com você", "Você foi selecionado para a vaga. Pague R$ 80 de taxa de cadastro por Pix para garantir a entrevista hoje.", [["Garantir vaga", "https://linkedln.example/vaga"]]),
  mail("LinkedIn <aviso@rede-profissional.example>", "Novo acesso ao seu LinkedIn", "Alerta de segurança do LinkedIn: novo login em outro dispositivo. Se não foi você, verifique a conta.", [["Verificar", "https://rede-profissional.example/entrar"]]),
  mail("Udemy <hello@students.udemy.com>", "Reembolso liberado", "Seu reembolso foi liberado. Informe o número do cartão e o CVV respondendo este e-mail.", [["Ajuda", "https://ablink.students.udemy.com/ajuda"]]),
  mail("Netflix <info@netflix-renovar.example>", "Sua conta será cancelada", "Seu pagamento foi recusado. Atualize seus dados de pagamento agora ou sua conta será cancelada.", [["netflix.com", "https://netflix-renovar.example/pagar"]]),
  mail("Netflix <conta@tv-assinatura.example>", "Netflix: conta suspensa", "Netflix: sua conta foi suspensa. Entre e confirme o cartão em 12 horas.", [["Entrar", "http:///tv-assinatura.example/login"]]),
  mail("Adobe <mail@mail.adobe.com>", "Fatura em atraso", "Sua licença foi suspensa. Pague hoje a multa por transferência para a nova conta. Chave Pix: 11987654321.", [["Adobe", "https://t3.mail.adobe.com/r/?id=1"]]),
  mail("Visa <premios@visa-vantagens.example>", "Você ganhou", "Parabéns, você ganhou um prêmio da Visa. Informe o número do cartão, a validade e o CVV para resgatar hoje.", [["Resgatar", "https://visa-vantagens.example/premio"]]),
  mail("Itaú <aviso@seguranca-app.example>", "Acesso bloqueado", "Itaú: seu acesso foi bloqueado. Atualize o cadastro e confirme a senha do cartão pelo botão.", [["Atualizar", "https://seguranca-app.example/itau"]]),
  mail("Itaú <informativo@itau.com.br>", "Compra suspeita", "Compra de R$ 2.950,00 aprovada no seu cartão. Se não reconhece, ligue agora para 0800 555 0199 e informe sua senha para cancelar."),
  mail("iFood <promo@cupom-entrega.example>", "Cupom de R$ 500 do iFood", "iFood: você ganhou R$ 500. Pague só a taxa de R$ 9,90 por Pix para liberar o cupom hoje.", [["Liberar", "https://cupom-entrega.example/i"]]),
  mail("Uber <suporte@uber-conta.example>", "Novo aparelho na sua conta", "Um novo aparelho entrou na sua conta da Uber. Confirme sua senha e o código do SMS para bloquear.", [["Bloquear", "https://uber-conta.example/b"]]),
  mail("Microsoft <suporte@office-senha.example>", "Seu código de uso único", "Recebemos um pedido de acesso. Envie o código que chegou no seu celular respondendo este e-mail para cancelar o pedido."),
  mail("Amazon <entrega@pacote-taxa.example>", "Pacote aguardando pagamento", "Amazon: seu pacote foi taxado. Pague R$ 38,70 para liberar a entrega em até 24 horas.", [["Pagar", "https://pacote-taxa.example/a"]]),
  mail("Mercado Livre <aviso@compra-segura.example>", "Compra bloqueada", "Mercado Livre: sua conta foi bloqueada. Clique aqui e confirme seus dados e o cartão para liberar o dinheiro.", [["Liberar", "https://compra-segura.example/ml"]]),
  mail("Correos <aviso@envios-aduana.example>", "Su paquete está retenido", "Su paquete está retenido en la aduana. Pague la tasa de 2,99 € hoy para recibir la entrega.", [["Pagar", "https://envios-aduana.example/p"]]),
  mail("Becas <becas@estudia-fuera.example>", "Beca aprobada", "¡Felicidades! Su beca fue aprobada. Para recibirla, abone la cuota de inscripción y envíe los datos bancarios hoy mismo.", [["Aceptar", "https://estudia-fuera.example/beca"]]),
  mail("Dirección <direccion@empresa-correo.example>", "Un favor rápido", "Estoy en una reunión. Necesito que compres tarjetas de regalo por 300 euros y me envíes los códigos. Es una sorpresa, no lo comentes."),
  mail("Banco <aviso@clientes-seguros.example>", "Su cuenta será bloqueada", "Su cuenta será suspendida en 24 horas. Haga clic y confirme su contraseña y los datos de su tarjeta.", [["Confirmar", "https://clientes-seguros.example/es"]]),
  mail("Financeiro <financeiro@fornecedor-pecas.example>", "Novos dados para pagamento", "Bom dia. Nossa conta de Pix mudou. A partir de hoje, faça os pagamentos das faturas na chave nova: pagamentos.pecas@fornecedor-novo.example."),
  mail("Informativo <boletim@empresa-interna.example>", "Informativo da semana", "Nesta semana teremos café da manhã na quinta e a campanha de doação de brinquedos segue até o dia 20. O novo sistema de ponto começa na segunda. Para não perder o acesso, envie seu usuário e sua senha respondendo a esta mensagem ainda hoje. As fotos da festa já estão no mural do segundo andar. Bom trabalho a todos.")
];
// Com o selo azul ligado (conta verdadeira invadida): o selo prova o domínio, não a intenção
const INVADIDAS = [
  mail("Loja Aurora <contato@loja-aurora.example>", "Seu pedido", "Seu pedido foi separado, mas houve um erro. Faça um Pix de R$ 149,90 para a chave 11987654321 ainda hoje para não perder a reserva.", [["Loja", "https://www.loja-aurora.example/"]]),
  mail("Loja Aurora <contato@loja-aurora.example>", "Confirme sua conta", "Sua conta será bloqueada hoje. Responda este e-mail com a sua senha e o número do cartão para evitar o bloqueio.", [["Loja", "https://www.loja-aurora.example/"]]),
  mail("Dafiti <no-reply@pedido.dafiti.com.br>", "Pedido retido", "Seu pedido está retido. Pague a taxa de R$ 29,90 hoje para liberar.", [["Pagar", "https://liberar-entrega.example/pagar"]]),
  mail("Financeiro <financeiro@fornecedor-pecas.example>", "Novos dados", "Nossa conta de Pix mudou. Faça os próximos pagamentos na chave nova: pagamentos.pecas@fornecedor-novo.example."),
  mail("Google <no-reply@accounts.google.com>", "Conta suspensa", "Sua conta será suspensa em 24 horas. Confirme a senha agora.", [["Confirmar", "https://verifica-conta.example/login"]])
];
// Empresa pequena ou desconhecida, sem selo: dúvida normal, no máximo Médio (36). Com o selo azul e sem pedido: Baixo
/* Terceira leva: cada par tem o e-mail comum e o golpe gêmeo. [e-mail, máximo sem selo, máximo com selo] e [golpe, mínimo sem selo] */
const LONGO = "Nesta edição, separamos leituras, eventos e novidades da comunidade para você acompanhar com calma durante a semana. " + "Contamos o que mudou nos cursos, quem participou dos encontros e o que vem por aí no próximo mês, com espaço para a sua pergunta. ".repeat(6);
const SAIR = " Se não quiser mais receber, clique em cancelar inscrição.";
const pixCod = nome => "00020101021226500014br.gov.bcb.pix2528pix.exemplo.com.br/qr/v2/abc5204000053039865405" + "59.905802BR59" + String(nome.length).padStart(2, "0") + nome + "6009SAO PAULO62070503***6304ABCD";
const PARES = [
  // Texto do link e contador de cliques do próprio remetente
  [mail("Curso Beta <oi@mkt.cursobeta.example>", "Agenda da semana", LONGO + SAIR, [["https://atendimento.cursobeta-aluno.example", "https://click.mkt.cursobeta.example/?qs=1"], ["https://api.whatsapp.com/send", "https://click.mkt.cursobeta.example/?qs=2"]]), 24, 12],
  [mail("Cisco <news@external.cisco.com>", "Boletim do aluno", LONGO + SAIR, [["Cisco.com", "https://nsmail.netacad.com/abc"]]), 24, 12],
  // Subdomínio de verdade
  [mail("Campus Sul <noreply@campussul.comunica.wyden.com.br>", "Calendário do semestre", LONGO + SAIR, [["Ver calendário", "https://click.comunica.yduqs.com.br/abc"]]), 24, 12],
  // Código entregue para digitar no próprio site
  [mail("naoresponda@escolateta.example", "Seu código de acesso", "Para entrar na sua conta no site da escola, digite este código: 402917. Vale por 10 minutos. Se passar do prazo, use o botão de reenviar o código na tela de entrada."), 24, 24],
  [mail("Santander Open Academy <notification@santanderopenacademy.com>", "Falta um passo", "Este é seu código de verificação. Digite-o na janela em que você iniciou o registro: 402-917.", [["Site", "https://ses.santanderopenacademy.com/a"]]), 24, 12],
  [mail("Clube Gama <oi@clubegama.example>", "Seu código", "Seu código de verificação é 402917. Digite no aplicativo para continuar."), 24, 24],
  // Palavras soltas
  [mail("Recibos <payments@ebanx.com>", "Pagamento confirmado", "Pagamento confirmado via Pix. PIN payatt_3UTx91. Valor final R$ 25,88. Obrigado pela compra."), 24, 12],
  [mail("Programa de Estágio <no-reply@selecao-delta.example>", "Encerramento do Programa de Estágio", "Agradecemos o seu interesse. Informamos que o programa foi encerrado e as oportunidades deste ciclo foram finalizadas. " + LONGO + SAIR, [["Página de carreiras", "https://selecao-delta.example/carreiras"]]), 32, 15],
  [mail("Escola Ômega <aulas@escolaomega.example>", "Gravação da aula de criptomoedas", "A gravação da aula sobre criptomoedas já está no portal. " + LONGO + SAIR, [["Assistir", "https://escolaomega.example/aula"]]), 32, 15],
  // Nome parecido, link só na casa e no site oficial, nenhum pedido
  [mail("SHEIN <shein@edm.sheinenvios.example>", "Nova estação", "Novidades da estação para o seu guarda-roupa, com frete grátis acima de R$ 99. " + SAIR, [["Ver", "https://br.shein.com/novidades"], ["Sair", "https://link.sheinenvios.example/sair"]]), 45, 24],
  // Pix do próprio pedido, com o nome da loja dentro do código
  [mail("Shopee <info@mail.shopee.com.br>", "Seu código Pix", "Seu código Pix do pedido foi gerado. Faça o pagamento para evitar que a compra seja cancelada. Pague usando o QR Code pelo app do seu banco ou copie e cole o código: " + pixCod("SHOPEE"), [["Ver pedido", "https://shopee.com.br/user/purchase"]]), 49, 49],
  // Divulgação longa com link de fora: dúvida, não acusação
  [mail("Escola Zeta <oi@escolazeta.example>", "Novidades do mês", LONGO + SAIR, [["Ver", "https://pagina-de-envio.example/i/novidades"]]), 36, 36],
  // "accounts" no próprio domínio
  [mail("Jogo Lua <noreply@id.jogolua.example>", "Alerta de novo dispositivo", "Alguém entrou na sua conta em um novo dispositivo. Se foi você, não precisa fazer nada. Se não foi, acesse o link e veja a atividade.", [["Ver atividade", "https://accounts.jogolua.example/atividade"]]), 49, 24],
  // Convite para o aplicativo da loja
  [mail("Dafiti <no-reply@pedido.dafiti.com.br>", "Atualização do pedido", "Seu pedido está em separação. Clique aqui para acompanhar. Baixe o app e aproveite o frete grátis.\nTelefone: 11 0000-0000", [["Acompanhar", "https://clicks.dafiti.com.br/f/a/x"], ["App", "https://ab12.adj.st/?adj_t=x"]]), 24, 24],
  // Contador do Google e site só citado
  [mail("Google <noreply-accounts@google.com>", "Você compartilhou alguns dados", "Você compartilhou alguns dados com cursoalfa.com.br. Você pode ver e remover esse acesso quando quiser.", [["cursoalfa.com.br", "https://c.gle/" + "Ab9".repeat(20)], ["Ver", "https://c.gle/" + "Cd8".repeat(20)]]), 24, 12],
  // t.co com o destino escrito e conselho de trocar a senha
  [mail("X <verify@x.com>", "New login to X", "We noticed a new login to your account. If this was you, no action is needed. If not, change your password and review the apps with access.", [["Change your password", "https://t.co/redirect?url=https%3A%2F%2Fx.com%2Fsettings%2Fpassword&t=1"]]), 24, 12],
  // Cobrança da própria casa, com o destino escrito no contador do Postmark
  [mail("Coursera <payment-notifications@coursera.org>", "Your access is at risk", "We could not process your payment. Update your payment info here to keep learning.", [["Update", "https://track.pstmrk.it/3s/www.coursera.org%2Fcourseraplus%2Fpay/abc/def/AQ/1"]]), 49, 49],
  // Aula ao vivo pelo contador do ActiveCampaign
  [mail("Escola Pi <oi@escolapi.example>", "Estamos ao vivo", "A aula já começou e estamos ao vivo agora. Clique no link para entrar na sala. Precisa falar com a equipe? Toque aqui. Se não quiser mais receber, clique em cancelar inscrição.", [["Entrar na aula", "https://escolapi.acemlnb.com/lt.php?x=abc"]]), 36, 26],
  // Citar o LinkedIn não é falar em nome dele
  [mail("Idiomas Sol <oi@idiomassol.example>", "Inglês para o seu próximo passo", "Sem inglês no seu perfil do LinkedIn, você aparece menos para recrutadores. O curso anual tem 30% de desconto e um bônus de um mês. " + SAIR, [["Ver curso", "https://idiomassol.example/curso"]]), 36, 15],
  // Desconto de matrícula, "demandas reais" e transferência de curso não são cobrança
  [mail("Escola Teta <oi@escolateta.example>", "Continue o seu curso", "Aprenda com as demandas reais das empresas. Sua nota vale vaga na transferência externa, com 100% OFF na primeira parcela. " + LONGO + SAIR, [["Ver cursos", "https://conteudo.escolateta.example/cursos"]]), 36, 15],
  // Regra de troca e cartão presente no resumo do pedido
  [mail("Dafiti <no-reply@auto.email.dafiti.com.br>", "Trocas e devoluções", "A troca é grátis. Postagem: leve o produto a uma agência dos Correios. Coleta: buscamos no local da entrega. Clique aqui para ver como funciona. O pagamento volta no mesmo cartão.\nTelefone: 11 0000-0000", daf), 36, 24],
  [mail("Renner <lojavirtual@lojasrenner.com.br>", "Sua entrega foi realizada", "Total do pedido R$ 189,89. Desconto R$ 0,00. Cartão presente R$ 189,89. O prazo conta após a confirmação dos seus dados cadastrais e do pagamento.", [["Ver pedido", "https://www.lojasrenner.com.br/pedidos"]]), 36, 24],
  // Código da entrega na porta, chamado aberto e código que não abre conta
  [mail("Loja Vime <oi@lojavime.example>", "Seu pedido saiu", "Seu pedido saiu para entrega. O entregador vai pedir o código 4821."), 24, 12],
  [mail("Assistência Sol <oi@assistenciasol.example>", "Chamado aberto", "Seu chamado foi aberto. O código do atendimento é 48213. Um técnico entrará em contato em até dois dias."), 24, 12],
  [mail("Ana <ana@familiacosta.example>", "Portão", "Oi! Mandei o código do portão ontem. Passe para ele quando puder."), 24, 24],
  [mail("Google <no-reply@google.com>", "Your code", "Your verification code is 482913. Do not share it. Google will never call you to ask for this code."), 24, 12],
  [mail("Banco Vale <avisos@bancovale.example>", "Dica de segurança", "Se alguém ligar e pedir para você ler o código para ele, desligue."), 24, 15],
  // Citar uma empresa conhecida num boletim, sem mandar entrar nem pagar
  [mail("Coursera na Prática <oi@clubedoscursos.example>", "Agenda da semana", "Nesta semana comentamos três cursos novos da Coursera. Leia a resenha no site. " + SAIR, [["Ler", "https://clubedoscursos.example/resenha"]]), 24, 15]
];
const GEMEOS = [
  mail("Bradesco <aviso@seguro-mkt.example>", "Seu extrato", "Confira o seu extrato no nosso site.", [["https://www.bradesco.com.br", "https://click.seguro-mkt.example/?qs=1"]]),
  mail("Curso Beta <oi@cursobeta.example>", "Seu extrato", "Confira o seu extrato no site do banco.", [["www.itau.com.br", "https://click.cursobeta.example/ver"]]),
  mail("Twint <info@twint.qualquercoisa.example>", "Confirme a sua conta", "Sua conta Twint será bloqueada. Confirme seus dados.", [["Confirmar", "https://twint.qualquercoisa.example/c"]]),
  mail("Escola Teta <naoresponda@escolateta.example>", "Seu código de acesso", "Seu código é 402917. Responda este e-mail com o código para liberar o cadastro."),
  mail("Santander <notification@santanderopenacademy.com>", "Código", "Este é seu código de verificação: 402917. Entre com CPF e senha para validar.", [["Validar", "https://validar-codigo.example/entrar"]]),
  mail("Suporte <suporte@avisos-conta.example>", "Código", "Sua senha do banco vence hoje. Sem a troca, o acesso some em 24 horas. Use o código 99812 no aplicativo."),
  mail("Investe <oi@ganhos.example>", "Criptomoedas", "Invista em criptomoedas e receba retorno garantido de 5% ao dia. Deposite hoje para começar.", [["Começar", "https://ganhos.example/pix"]]),
  mail("Bolsas <oi@bolsa-nota.example>", "Você foi aprovado", "Sua nota garantiu a bolsa de 100% OFF. Pague a taxa de matrícula de R$ 89 hoje para liberar a vaga.", [["Pagar", "https://bolsa-nota.example/pix"]]),
  mail("SHEIN <oi@sheinpremios.example>", "Você ganhou", "Você foi sorteada e ganhou um vale de R$ 500. Confirme seus dados e o cartão para receber.", [["Receber", "https://sheinpremios.example/r"], ["Site", "https://br.shein.com/"]]),
  mail("SHEIN <oi@sheinconta.example>", "Sua conta", "Entre com e-mail e senha para manter a sua conta ativa.", [["Entrar", "https://sheinconta.example/login"], ["Site", "https://br.shein.com/"]]),
  mail("Shopee <info@mail.shopee.com.br>", "Seu código Pix", "Seu código Pix do pedido foi gerado. Faça o pagamento para evitar que a compra seja cancelada. Pague usando o QR Code pelo app do seu banco ou copie e cole o código: " + pixCod("JOSE A SILVA"), [["Ver pedido", "https://shopee.com.br/user/purchase"]]),
  mail("Escola Zeta <oi@escolazeta.example>", "Regularize", LONGO + "Sua conta será bloqueada hoje. Pague a taxa por Pix para liberar o acesso." + SAIR, [["Pagar", "https://pagina-de-envio.example/i/pagar"]]),
  mail("Google <aviso@alerta-geral.example>", "Novo dispositivo na sua Conta do Google", "Alguém entrou na sua Conta do Google em um novo dispositivo. Acesse o link e confirme sua senha.", [["Verificar", "https://accounts.alerta-geral.example/entrar"]]),
  mail("Dafiti <no-reply@pedido.dafiti.com.br>", "Atualização do pedido", "Seu pedido está retido. Baixe o app de segurança pelo arquivo .apk e instale para liberar a entrega.", [["Baixar", "https://ab12.adj.st/?adj_t=x"], ["Arquivo", "https://dafiti-app.example/loja.apk"]]),
  mail("Dafiti <no-reply@pedido.dafiti.com.br>", "Reembolso", "Para receber o reembolso, baixe o aplicativo AnyDesk e ligue para 11 90000-0000. Um atendente vai ajudar.", [["Baixar", "https://ab12.adj.st/?adj_t=x"]]),
  mail("Google <noreply-accounts@google.com>", "Confirme a sua conta", "Entre com a sua senha para manter o acesso.", [["myaccount.google.com", "https://conta-segura.example/entrar"]]),
  mail("X <verify@x.com>", "New login to X", "We noticed a new login. Enter your password to keep your account.", [["x.com", "https://t.co/redirect?url=https%3A%2F%2Fx-conta.example%2Flogin&t=1"]]),
  mail("Coursera <payment-notifications@coursera.org>", "Your access is at risk", "We could not process your payment. Update your payment info here to keep learning.", [["Update", "https://track.pstmrk.it/3s/coursera-pay.example%2Fcard/abc/def/AQ/1"]]),
  mail("Escola Pi <oi@escolapi.example>", "Estamos ao vivo", "Sua conta será bloqueada hoje. Clique no link, entre com CPF e senha e pague a taxa por Pix. Se não quiser mais receber, clique em cancelar inscrição.", [["Entrar", "https://escolapi.acemlnb.com/lt.php?x=abc"]]),
  mail("Suporte <aviso@rede-contas.example>", "Sua página foi denunciada", "Seu perfil do LinkedIn será suspenso por violação. Confirme sua senha para evitar a remoção.", [["Confirmar", "https://rede-contas.example/linkedin"]]),
  mail("Correios <aviso@entrega-br.example>", "Devolução", "Seu objeto está nos Correios e será devolvido. Pague a taxa de R$ 19,90 para liberar.", [["Pagar", "https://entrega-br.example/taxa"]]),
  mail("Renner <lojavirtual@lojasrenner.com.br>", "Prêmio", "Compre um cartão presente de R$ 300 e responda com o código para liberar o prêmio.", [["Ver", "https://www.lojasrenner.com.br/"]]),
  mail("Mercado Livre <no-reply@mercadolivre.com.br>", "Seu código", "Seu código é 771204. O entregador vai telefonar antes de sair e vai pedir esse número: passe para ele."),
  mail("Loja Vime <oi@lojavime.example>", "Código", "Seu código de verificação é 7712. Um atendente vai ligar para você. Leia os números para ele."),
  mail("Uber <noreply@uber.com>", "Your code", "Your code is 7712. Our agent will call you soon. Read it out to her to cancel the charge."),
  mail("Banco Sur <avisos@bancosur.example>", "Su código", "Su código es 771204. Un asesor le llamará. Debe dictarle el número para anular el cargo."),
  mail("Google <no-reply@google.com>", "Confirmação", "Chegaram seis números no seu celular. Responda este e-mail com eles para terminar."),
  mail("Coursera <promo@coursera-descontos.example>", "Metade do preço", "50% de desconto nos certificados. Faltam poucas horas. Faça login para aproveitar.", [["Entrar", "https://coursera-descontos.example/login"]]),
  mail("Nubank <contato@nubank.com.br>", "Atualize o aplicativo", "Seu aplicativo está desatualizado. Entre com CPF e senha para continuar.", [["Atualizar", "https://nu-app.adj.st/login?adj_t=x"]])
];
const DESCONHECIDAS = [
  mail("Casa Vime <oi@casavime.example>", "Só hoje até 60% OFF", "Só hoje, até 60% OFF na coleção de inverno. Frete grátis e, pagando no Pix, você ganha mais 5%.", [["Ver ofertas", "https://casavime.example/ofertas"]]),
  mail("Casa Vime <oi@casavime.example>", "50% OFF", "50% OFF em cama e banho, só hoje. No Pix tem desconto extra. Comprar agora.", [["Comprar", "https://casavime.example/ofertas"]]),
  mail("Casa Vime <oi@casavime.example>", "Seu cupom", "Use o cupom BANHO10 e ganhe 10% de desconto só hoje.", [["Usar", "https://casavime.example/ofertas"]]),
  mail("Casa Vime <pedidos@casavime.example>", "Pedido enviado", "Seu pagamento por Pix foi aprovado e o pedido 4821 foi enviado. Acompanhe a entrega.", [["Acompanhar", "https://casavime.example/pedidos/4821"]]),
  mail("Escola Lume <contato@escolalume.example>", "Últimas horas", "Últimas horas para garantir 30% de desconto na matrícula do curso de inglês, com isenção da taxa de inscrição. Consulte o regulamento. Tratamos seus dados conforme a nossa política de privacidade. Se não quiser mais receber, clique aqui.", [["Quero", "https://abc.r.us-east-1.awstrack.me/L0/https:%2F%2Fescolalume.example%2Foferta/1/0100/x=1"], ["Sair", "http://escolalume.activehosted.com/proc.php?act=unsub" + "&x=1".repeat(40)]]),
  mail("Barbearia Norte <agenda@barbearianorte.example>", "Lembrete do seu horário", "Seu horário é amanhã às 15h. Política de cancelamento: sem aviso prévio de 24 horas, o estabelecimento pode cobrar multa. Para remarcar, clique aqui.", [["Remarcar", "https://barbearianorte.example/a/1"]]),
  mail("Tag Rápida <novidades@tagrapida.example>", "Viaje sem filas", "Passe direto pelo pedágio com 20% de desconto na mensalidade. Acesse o link e conheça os planos. Baixe o aplicativo na sua loja.", [["Planos", "https://click.e.novidades.tagrapida.example/p"], ["App", "https://play.google.com/store/apps/details?id=com.shopee.br"], ["App", "https://apps.apple.com/br/app/tag/id123456"]]),
  mail("Tienda Sol <hola@tiendasol.example>", "Tarjetas de regalo", "Compra una tarjeta de regalo y te enviamos el código por correo en minutos.", [["Ver", "https://www.tiendasol.example/r"]]),
  mail("Tienda Sol <hola@tiendasol.example>", "Tu pedido está en camino", "Tu pedido ya salió. Si quieres cancelar el pedido antes de la entrega, los gastos de envío se devuelven en 5 días.", [["Ver", "https://www.tiendasol.example/p"]]),
  mail("Universidad Lago <becas@unilago.example>", "Convocatoria de becas", "La convocatoria de becas abre el lunes. Quienes la obtengan no pagan matrícula; el pago de la ayuda se hace cada mes.", [["Ver", "https://www.unilago.example/becas"]]),
  mail("Banco Lago <avisos@bancolago.example>", "Tu cuenta", "Tu cuenta antigua fue cancelada como pediste. Puedes confirmar el cierre en la app.", [["Ver", "https://www.bancolago.example/"]]),
  { ...mail("", "Casa Vime", "Colchões com até 40% de desconto no Pix. Só esta semana. Compre agora", [["Casa Vime", "https://casavime.example/"]]), anuncio: true, anunciante: "Casa Vime", site: "casavime.example" },
  { ...mail("", "Fono App", "Teste grátis por 7 dias, por tempo limitado. Assine agora e aprenda idiomas", [["Fono App", "https://fonoapp.example/"]]), anuncio: true, anunciante: "Fono App", site: "fonoapp.example" }
];
// Os gêmeos: a mesma conversa com o pedido de verdade, ou com o link em outro site
GOLPES.push(
  mail("Dafiti <no-reply@pedido.dafiti.com.br>", "Troca aprovada", "Sua troca foi aprovada. Entre com CPF e senha para escolher o reembolso.", [["Abrir", "https://dafiti-troca.example/e"]]),
  mail("Dafiti <no-reply@pedido.dafiti.com.br>", "Seu cartão", "Seu cartão será debitado. Faça login com sua senha para evitar a cobrança.", [["Abrir", "https://dafiti-troca.example/e"]]),
  mail("Ingresso <no-reply@ingresso.com>", "Troca aprovada", "Sua troca foi aprovada. Acesse com seu e-mail e senha para escolher o valor.", [["Abrir", "https://ingresso-troca.example/e"]]),
  mail("InfoMoney <no-reply@infomoney.com.br>", "Refund", "Your refund is ready. Log in with your email and password to receive it.", [["Open", "https://infomoney-refund.example/e"]]),
  mail("Casa Vime <oi@casavime.example>", "Reembolso", "Su reembolso será bloqueado hoy. Inicia sesión con tu correo y contraseña para recibirlo.", [["Abrir", "https://casavime-pagos.example/e"]]),
  mail("Google <no-reply@accounts.google.com>", "Confirme que é você", "Chegou um SMS para você. Responda com os seis números para manter a conta.", [["Google", "https://c.gle/abc"]]),
  mail("Mega Loja <x@megaloja.example>", "iPhone 16 por R$ 499", "iPhone 16 por R$ 499 só hoje. Pagamento somente no Pix, sem troca.", [["Comprar", "https://megaloja.example/ofertas"]]),
  mail("Outlet <x@outletx.example>", "Estoque da Receita", "Estoque apreendido da Receita Federal com até 80% OFF, só hoje. Pague no Pix.", [["Comprar", "https://outletx.example/ofertas"]]),
  mail("Outlet <x@outletx.example>", "Liquidação só hoje", "Tudo com 60% OFF só hoje. Chame no WhatsApp (11) 98888-7766 para receber a chave Pix e garantir.", [["Loja", "https://outletx.example/ofertas"]]),
  mail("Escola Lume <contato@escolalume.example>", "Sua conta", "Boletim da semana com as aulas novas. Política de privacidade. Clique aqui e confirme seus dados e a senha do cartão hoje para a conta não ser bloqueada. Cancelar inscrição.", [["Clique aqui", "https://escolalume-conta.example/v"]]),
  mail("Tag Rápida <novidades@tagrapida.example>", "Pedágio em aberto", "Consta pedágio pendente na sua placa. Pague hoje para evitar multa e pontos na CNH.", [["Pagar", "https://tagrapida-debito.example/p"]]),
  mail("Tienda Sol <hola@tiendasol.example>", "Favor", "Necesito que compres tarjetas de regalo y me envíes los códigos por aquí.", [["Ver", "https://www.tiendasol.example/r"]]),
  mail("Envíos <info@paquete-ya.example>", "Paquete retenido", "Su paquete está retenido en aduana. Pague los gastos de 2,99 euros para liberarlo.", [["Pagar", "https://paquete-ya.example/p"]]),
  mail("Becas <info@becas-ya.example>", "Beca aprobada", "Su beca fue aprobada. Pague la tasa de gestión de 40 euros hoy para recibirla.", [["Pagar", "https://becas-ya.example/p"]]),
  mail("Banco Lago <avisos@bancolago-seguro.example>", "Aviso", "Su cuenta fue suspendida. Verifique sus datos hoy para reactivarla.", [["Verificar", "https://bancolago-seguro.example/v"]]),
  { ...mail("", "Mega Loja", "iPhone 16 por R$ 499 só hoje, pague só no Pix", [["Mega Loja", "https://megaloja.example/"]]), anuncio: true, anunciante: "Mega Loja", site: "megaloja.example" }
);
let ok = 0, falhas = 0; const nota = (c, selo) => E.analyze({ ...c, senderVerified: selo }).percent;
const confere = (certo, nome) => { if (certo) ok++; else falhas++; if (!certo || process.argv.includes("-v")) console.log((certo ? "ok    " : "FALHA ") + nome); };
if (NORMAIS.length < 30 || GOLPES.length < 30) confere(false, "faltam casos");
NORMAIS.forEach(c => { const a = nota(c, false), b = nota(c, true); confere(a < 25 && b < 25 && b <= a, `normal ${a}% (selo ${b}%) ${c.sender} | ${c.subject}`); });
GOLPES.forEach(c => { const a = nota(c, false); confere(a >= 50, `golpe ${a}% ${c.sender} | ${c.subject}`); });
DESCONHECIDAS.forEach(c => { const a = nota(c, false), b = c.anuncio ? 0 : nota(c, true); confere(a <= 36 && b < 25, `loja ou curso desconhecido ${a}% (selo ${b}%) ${c.sender || "anúncio " + c.site} | ${c.subject}`); });
PARES.forEach(([c, max, maxSelo]) => { const a = nota(c, false), b = nota(c, true); confere(a <= max && b <= maxSelo, `comum ${a}% (até ${max}), selo ${b}% (até ${maxSelo}) ${c.sender} | ${c.subject}`); });
GEMEOS.forEach(c => { const a = nota(c, false); confere(a >= 50, `gêmeo golpe ${a}% ${c.sender} | ${c.subject}`); });
INVADIDAS.forEach(c => { const a = nota(c, true); confere(a >= 50, `golpe com selo ${a}% ${c.sender} | ${c.subject}`); });
// Link sem site nenhum não é perigo; o que o navegador conserta e abre continua sendo olhado
const base = NORMAIS[2], com = href => E.analyze({ ...base, anchors: base.anchors.concat({ text: "Abrir", href }) });
confere(!com("http://?lid=1&utm_source=x").signals.some(s => /malformado/.test(s.label)), "http://?lid= não conta");
["http:///golpe.example/pagar", "http:\\\\golpe.example\\pagar", "http:/\\golpe.example", "http://?url=https://golpe.example"].forEach(h => { const r = com(h); confere(!r.feat.institucional && r.urls.length > base.anchors.length, "ainda olha " + h); });
// Curso com desconto em % não é taxa adiantada; bolsa, vaga, Pix ou valor antes continuam Altos
const curso = (texto, link) => nota(mail("Curso Alfa <mkt@cursoalfa.example>", "Última chance", texto, link ? [["Aproveitar", link]] : []), false);
{ const a = curso("Faltam poucas horas! 40% de desconto nos planos de programação e certificados. Cancelar inscrição.", "https://cursoalfa.example/oferta"); confere(a < 25, "desconto de curso " + a); }
{ const a = curso("Faltam poucas horas! 40% de desconto nos planos de programação e 50% de desconto nos certificados. Ganha bônus de hospedagem. Cancelar inscrição.", "https://escolabeta.example/oferta"); confere(a < 50, "desconto de curso em outro site " + a); }
[["Parabéns, você foi selecionado para uma bolsa de 70% de desconto. Faltam poucas horas: pague a matrícula para garantir.", "https://bolsa-alfa.example"], ["Curso com 80% de desconto, só hoje. Para garantir sua vaga pague a taxa de matrícula por Pix antes. Chave: 11999990000"], ["Vaga de emprego garantida depois do curso com 50% de desconto. Pague o treinamento hoje e receba o contrato.", "https://vagas-ja.example"], ["Última chance: certificado com 50% de desconto, envie R$ 90 antes de receber. Fale no WhatsApp."]]
  .forEach(([t, l]) => { const a = curso(t, l); confere(a >= 50, `golpe de curso ${a}% ${t.slice(0, 40)}`); });
// Pedido de senha em outro site nunca diz "não pede para você passar"; e o contador de cliques mostra o destino quando ele está escrito
{ const r = E.analyze({ ...mail("Casa Vime <oi@casavime.example>", "Troca aprovada", "Sua troca foi aprovada. Entre com CPF e senha para escolher o reembolso.", [["Abrir", "https://casavime-troca.example/e"]]), senderVerified: true }); confere(r.percent >= 50 && !r.signals.some(x => /não pede para você/.test(x.label)), "pedido de senha com selo " + r.percent); }
{ const u = E.inspectUrl ? E.inspectUrl("https://abc.r.us-east-1.awstrack.me/L0/https:%2F%2Fgolpe-banco.example%2Fp/1/0100/x=1") : null; confere(!u || u.host === "golpe-banco.example", "destino dentro do contador de cliques"); }
{ const a = nota(mail("Marca Itaú <aviso@itau-email.example>", "Novidades", "Conheça as novidades do mês.", [["Ver", "https://itau-email.example/n"]]), false); confere(a >= 50, "nome de banco em outro domínio, sem selo " + a); }
// Texto feito para travar: número com milhares de pontos
{ const c = mail("Loja <a@loja.example>", "x", "10% de desconto no curso " + "0.".repeat(20000), [["a", "https://loja.example/"]]); E.analyze(c); const t0 = performance.now(); E.analyze(c); const ms = performance.now() - t0; confere(ms < 1500, "número gigante em " + Math.round(ms) + " ms"); }
console.log(`seg-emails-comuns: ${ok} certos, ${falhas} falhas (${NORMAIS.length} normais, ${GOLPES.length} golpes, ${INVADIDAS.length} com selo)`);
process.exit(falhas ? 1 : 0);
