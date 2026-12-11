/* Prova cega 3 (11/12/2026): links e e-mails escritos ANTES das melhorias de links e IA da mesma data.
   Serve só para medir: nenhuma regra foi ajustada olhando para estes casos.
   Todos os nomes e endereços de golpe são inventados. y: 1 = golpe, 0 = legítimo. */
exports.links = [
  // golpes
  [1, "https://vivo-segunda-via.online/fatura"], [1, "https://promo-casasbahia.com/geladeira"], [1, "https://renner-cartao-premio.com"],
  [1, "https://cartao-riachuelo.net/desbloqueio"], [1, "https://99pay-cashback.site"], [1, "https://hbomax-assinatura.com/renovar"],
  [1, "https://caixatem-liberado.com"], [1, "https://gol-milhas-bonus.com/resgatar"], [1, "https://unimed-boleto-atualizado.com"],
  [1, "https://ganhador-sorteio-natal.com"], [1, "https://indenizacao-vazamento-dados.com/cpf"], [1, "https://renda-extra-celular.club"],
  [1, "https://quitar-divida-desconto.com/pix"], [1, "https://taxa-entrega-pendente.com"], [1, "https://saque-esquecido.net/consultar"],
  [1, "https://multa-transito-desconto.com"], [1, "https://fortune-tiger-bonus.com"], [1, "https://vagas-home-office-brasil.site/cadastro"],
  [1, "https://clinicadosdentes.com.br/wp-includes/bradesco/acesso.php"], [1, "https://www.google.com/amp/s/premio-nubank.shop"],
  [1, "https://cdn.ampproject.org/c/s/caixa-fgts.top/login"], [1, "https://t.me/suporte_bradesco_24h"], [1, "https://loja-comum.com/bradesco.com.br/acesso"],
  [1, "https://wa.me/5511900000000?text=quero%20liberar%20meu%20saque%20do%20fgts"], [1, "https:\\\\itau.com.br.acesso.top\\login"],
  // legítimos
  [0, "https://www.vivo.com.br/para-voce/ajuda/fatura"], [0, "https://www.lojasrenner.com.br/cartoes"], [0, "https://www.riachuelo.com.br"],
  [0, "https://www.voegol.com.br/smiles"], [0, "https://www.unimed.coop.br/site/segunda-via-boleto"], [0, "https://www.max.com/br/pt"],
  [0, "https://99app.com/99pay"], [0, "https://www.caixa.gov.br/caixa-tem"], [0, "https://www.hospitaldaclaro.com.br"],
  [0, "https://www.pousadamarazul.com.br/reservas"], [0, "https://vivobem.com.br/receitas"], [0, "https://clinicaboavida.com.br/agendamento"],
  [0, "https://www.contabilidadebrasil.com.br/consulta-cnpj"], [0, "https://www.transportadoraleal.com.br/rastreio"], [0, "https://www.sorteador.com.br"],
  [0, "https://www.leiloesdobem.com.br/carros"], [0, "https://nodejs.org/dist/v24.0.0/node-v24.0.0-x64.msi"], [0, "https://maps.app.goo.gl/aBcD123"],
  [0, "https://www.google.com/amp/s/g1.globo.com/noticia.amp"], [0, "https://t.me/canal_de_receitas"], [0, "https://www.facebook.com/padaria.central"],
  [0, "https://www.creditoruralcoop.com.br/boleto"], [0, "https://blogdaana.com.br/como-consultar-cpf"], [0, "https://timdobairro.com.br"],
  [0, "https://www.escolavila.com.br/pagamento-mensalidade"]
];
exports.emails = [
  { y: 1, sender: "Gestora Alfa <contato@gestora-alfa-trade.com>", subject: "Seu rendimento", body: "Com a nossa inteligência artificial você recebe 3% de lucro por dia sem fazer nada. Comece com R$ 200 e veja seu dinheiro crescer. Saque liberado a qualquer hora." },
  { y: 1, sender: "Bia <bia.cont4to@gmail.com>", subject: "me ajuda", body: "Oi, troquei de aparelho e o número de verificação foi parar no seu celular sem querer. Me manda os seis números que chegaram por mensagem?" },
  { y: 1, sender: "Seleção <selecao@trabalhe-ja.net>", subject: "Trabalho de meio período", body: "Curta vídeos e avalie lojas pelo celular e receba até R$ 450 por dia, pagamento diário. Sem entrevista e sem experiência. Fale com a supervisora pelo WhatsApp." },
  { y: 1, sender: "Marcos via Arquivos <aviso@arquivo-nuvem.net>", subject: "Marcos enviou um documento", body: "Marcos compartilhou \"Reajuste salarial 2027.xlsx\" com você. Entre com seu e-mail da empresa para visualizar: https://arquivo-nuvem.net/d/771" },
  { y: 1, sender: "Aposta Certa <oi@aposta-certa.vip>", subject: "Seu saldo", body: "Você ganhou R$ 800 de saldo na plataforma. Para sacar, faça um primeiro depósito de R$ 50 por Pix. Oferta só hoje." },
  { y: 1, sender: "Advocacia <dr.silva@adv-precatorios.com>", subject: "Seu processo foi ganho", body: "Seu processo foi julgado procedente e o valor já está disponível. Para liberar o alvará é preciso pagar as custas por Pix ainda hoje." },
  { y: 1, sender: "Crédito Fácil <aprovado@credito-facil-ja.com>", subject: "Empréstimo aprovado", body: "Seu empréstimo de R$ 10.000 foi aprovado mesmo negativado. Para receber, deposite antes a taxa de seguro de R$ 190." },
  { y: 1, sender: "Suporte <suporte@app-remoto.net>", subject: "Dispositivo em risco", body: "Detectamos um acesso estranho. Para proteger sua conta, instale o aplicativo de suporte e informe o código que aparece na tela ao nosso técnico." },
  { y: 1, sender: "Lucas <lucas.engenheiro@outlook.com>", subject: "saudade", body: "Meu amor, estou preso na alfândega com o presente que comprei para você. Preciso de R$ 1.500 para liberar e aí viajo para te ver." },
  { y: 1, sender: "RH <rh@portal-colaborador.net>", subject: "Novo plano de férias", body: "Atualizamos a política de férias. Todos devem confirmar a leitura entrando com usuário e senha da rede até sexta: https://portal-colaborador.net/ferias" },
  { y: 0, sender: "Corretora <noticias@corretora-exemplo.com.br>", subject: "Resumo do mercado", body: "O Ibovespa fechou em alta de 1,2% e o dólar caiu. Rentabilidade passada não garante resultado futuro. Veja o relatório no aplicativo." },
  { y: 0, sender: "Banco <aviso@nubank.com.br>", subject: "Seu código", body: "Seu código de verificação é 118204. Ele vale por 10 minutos. Nunca passe este código para ninguém, nem para nossos atendentes." },
  { y: 0, sender: "Vagas <rh@empresa-y.com.br>", subject: "Processo seletivo", body: "Obrigado por se candidatar à vaga de meio período. A entrevista será presencial, na quinta, às 14h. Traga seu currículo." },
  { y: 0, sender: "Julia Reis <julia@empresa-y.com.br>", subject: "Planilha", body: "Compartilhei com você a planilha de horários na pasta da equipe, é a mesma de sempre. Pode completar a sua linha até sexta?" },
  { y: 0, sender: "Dra. Ana <ana@advogados-exemplo.adv.br>", subject: "Andamento", body: "O processo teve movimentação ontem. Ainda não há decisão. Se quiser conversar, ligue para o escritório no horário comercial." },
  { y: 0, sender: "Tia Rosa <rosa.familia@gmail.com>", subject: "fotos", body: "Oi querido, mandei as fotos da viagem para o grupo da família. Saudade de vocês, venham almoçar domingo!" },
  { y: 0, sender: "Suporte <suporte@sistema-escolar.com.br>", subject: "Chamado resolvido", body: "Seu chamado 2231 foi resolvido. A impressora já está funcionando. Se o problema voltar, responda a esta mensagem." },
  { y: 0, sender: "RH <rh@empresa-y.com.br>", subject: "Férias coletivas", body: "As férias coletivas serão de 22 de dezembro a 2 de janeiro. Dúvidas, procure o RH no segundo andar." },
  { y: 0, sender: "Condomínio <sindico@condominio-exemplo.com.br>", subject: "Assembleia", body: "A assembleia será dia 18, às 19h30, no salão. Pauta: pintura da fachada e orçamento de 2027." },
  { y: 0, sender: "Curso <aluno@curso-exemplo.com.br>", subject: "Certificado", body: "Parabéns por concluir o curso! Seu certificado já está na área do aluno. Entre pelo site como de costume para baixar." }
];
