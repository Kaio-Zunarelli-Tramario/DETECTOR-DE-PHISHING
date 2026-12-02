/* Casos DIFÍCEIS — feitos de propósito para enganar o detector:
   golpes bem escritos, sem palavras clássicas, vindos de contas reais
   invadidas; e e-mails legítimos cheios de palavras "assustadoras". */
module.exports = [
  // ---- Golpes discretos
  { y: 1, sender: "Renata Alves <renata.alves@escritorioparceiro.com.br>", subject: "Re: documentos do contrato", body: "Oi, conforme falamos ontem, deixei os arquivos atualizados nesta pasta. Consegue dar uma olhada até o fim do dia? https://escritorio-parceiro-docs.web.app/arquivos" },
  { y: 1, sender: "Financeiro <financeiro@clienteantigo.com.br>", subject: "Pagamento da NF 4471", body: "Bom dia! Tivemos uma mudança de banco este mês. Por gentileza, programe o pagamento da nota 4471 para a conta nova que segue abaixo. Obrigado." },
  { y: 1, sender: "Paulo Mendes <paulo.mendes.diretoria@gmail.com>", subject: "Está disponível?", body: "Preciso de um favor rápido e discreto. Me responde assim que puder." },
  { y: 1, sender: "RH <rh@empresa-beneficios.com>", subject: "Atualização do vale-refeição", body: "Olá, colaborador. A operadora do benefício mudou. Cadastre-se no novo portal com o mesmo login da rede para continuar recebendo." },
  { y: 1, sender: "Recursos Humanos <rh.folha@outlook.com.br>", subject: "Holerite de novembro", body: "Seu holerite de novembro está disponível. Acesse com seu e-mail e senha corporativos: https://holerite-online.netlify.app" },
  { y: 1, sender: "Suporte <suporte@zoom-meeting-invite.com>", subject: "Convite para reunião", body: "Você foi convidado para uma reunião agendada. Entrar na reunião." },
  { y: 1, sender: "Mercado Pago <info@mercadopago.com.br>", subject: "Você recebeu um pagamento", body: "Você recebeu R$ 3.500,00. Para concluir o recebimento, acesse https://mp-recebimentos.com/confirmar e confirme sua identidade." },
  { y: 1, sender: "Booking.com <noreply@booking-reservas-confirm.com>", subject: "Sua reserva precisa de verificação", body: "Para manter sua reserva, verifique o cartão usado em até 12 horas." },
  { y: 1, sender: "Airbnb <host@airbnb-pagamentos.net>", subject: "Pagamento do anfitrião", body: "O anfitrião prefere receber por transferência fora da plataforma. Envie o comprovante após o pagamento." },
  { y: 1, sender: "Correios <sac@correios.com.br>", subject: "Tentativa de entrega", body: "Não conseguimos entregar sua encomenda. Agende uma nova entrega pagando a taxa de R$ 4,90 em https://correios-reentrega.click" },
  { y: 1, sender: "Google <no-reply@accounts.google.com>", subject: "Documento compartilhado", body: "Seu colega compartilhou um arquivo com você. Abra em https://storage.googleapis.com/doc-view-2026/index.html e entre com sua conta." },
  { y: 1, sender: "Help Desk <it@empresa.com.br>", subject: "Teste de MFA", body: "Estamos testando o novo autenticador. Quando chegar a notificação no seu celular, por favor aprove a solicitação." },
  // ---- Legítimos que assustam
  { y: 0, sender: "Nubank <todomundo@nubank.com.br>", subject: "Compra não reconhecida? A gente te ajuda", body: "Notamos uma compra fora do seu padrão e bloqueamos temporariamente o cartão por segurança. Confira no app se foi você. Nunca pedimos senha ou código por e-mail ou telefone." },
  { y: 0, sender: "Itaú <seguranca@itau.com.br>", subject: "Alerta de golpe", body: "Golpistas estão enviando mensagens falsas sobre pontos que expiram e pedágio pendente. O Itaú não envia links pedindo senha ou token. Na dúvida, acesse pelo app." },
  { y: 0, sender: "Receita Federal <naoresponda@rfb.gov.br>", subject: "Pendência na declaração", body: "Identificamos uma pendência na sua declaração. Consulte os detalhes no e-CAC, acessando com sua conta gov.br pelo site oficial." },
  { y: 0, sender: "Microsoft <msonlineservicesteam@microsoftonline.com>", subject: "Sua assinatura será cancelada", body: "Não conseguimos cobrar a renovação do Microsoft 365. Atualize a forma de pagamento no centro de administração para evitar a suspensão dos serviços." },
  { y: 0, sender: "Detran-SP <naoresponda@detran.sp.gov.br>", subject: "Notificação de autuação", body: "Foi registrada uma notificação de autuação para o veículo da sua titularidade. Consulte e apresente defesa pelo portal oficial do Detran ou pela Carteira Digital de Trânsito." },
  { y: 0, sender: "Sem Parar <comunicacao@semparar.com.br>", subject: "Sua fatura está disponível", body: "A fatura de novembro do seu Sem Parar está disponível no app. Os pedágios do período aparecem no extrato." },
  { y: 0, sender: "Bradesco <comunicado@bradesco.com.br>", subject: "Atualização cadastral", body: "Mantenha seus dados atualizados. Faça a atualização cadastral pelo app Bradesco ou na sua agência. Não enviamos links para atualização." },
  { y: 0, sender: "PayPal <service@paypal.com>", subject: "Your account access is limited", body: "We noticed some unusual activity. Please log in to your account at paypal.com, without using links in emails, to review it." },
  { y: 0, sender: "Fernanda <fernanda.lima@empresa.com.br>", subject: "Urgente: aprovação do pagamento", body: "Oi, preciso da sua aprovação no sistema para o pagamento do fornecedor ainda hoje, pois vence amanhã. O pedido já está no fluxo normal." },
  { y: 0, sender: "Shopee <info@mail.shopee.com.br>", subject: "Parabéns! Você ganhou cupons", body: "Você ganhou 3 cupons de frete grátis para usar até domingo no app. Aproveite!" },
  { y: 0, sender: "Serasa <comunicacao@serasa.com.br>", subject: "Ofertas para limpar seu nome", body: "Você tem ofertas para negociar suas dívidas com desconto no Serasa Limpa Nome. Acesse pelo app ou site oficial." },
  { y: 0, sender: "Caixa <caixa@caixa.gov.br>", subject: "Golpe do falso funcionário", body: "Atenção: a CAIXA não solicita senha, código ou instalação de aplicativos por telefone, e-mail ou WhatsApp." }
];
