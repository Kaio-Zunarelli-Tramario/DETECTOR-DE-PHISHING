/* Mensagens brasileiras (v152): aviso de verdade não vira golpe, e o golpe gêmeo (mesmo assunto, com o pedido perigoso) continua pego.
   Uso: node tests/seg-brasil.js  (saída 1 se algo falhar; sem rede). Textos escritos para o ISCA; nomes, números e sites são fictícios. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = process.env.ALVO || path.join(__dirname, "..");
const ctx = { console, URL, atob, TextDecoder, Uint8Array }; ctx.window = ctx; vm.createContext(ctx);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js", "cabecalho.js", "parsers.js"].forEach(f => vm.runInContext(fs.readFileSync(path.join(root, "js", f), "utf8"), ctx, { filename: f }));
const K = ctx.ISCA, E = K.engine, P = K.parsers;
let falhas = 0, total = 0;
const ver = (nome, ok, det) => { total++; if (!ok) falhas++; console.log((ok ? "✓ " : "✗ ") + nome + (ok ? "" : "\n    " + det)); };
const email = (sender, subject, body, mais) => E.analyze(Object.assign({ sender, subject, body }, mais));
const print = (texto) => { const m = P.parseVisibleEmail(texto); return E.analyze({ sender: m.sender || "", subject: m.subject || "", body: m.body || "", source: "print (OCR)" }); };
const nota = r => `${r.percent}% [${r.signals.map(s => s.id).join(", ")}]`;

/* 1. O mesmo assunto, de verdade e como golpe: [nome, endereço oficial, assunto, texto de verdade, texto do golpe] */
const PARES = [
  ["Jusbrasil", "avisos@jusbrasil.com.br", "Nova movimentação", "Olá, Marta. O processo que você acompanha teve uma movimentação ontem: juntada de petição. Entre na sua conta para ler o andamento completo.", "Olá, Marta. O processo no seu nome terá ordem de penhora. Pague as custas de R$ 184,00 por Pix agora e envie o comprovante para suspender."],
  ["Serasa", "contato@serasa.com.br", "Sua pontuação mudou", "Oi, Marta. Sua pontuação subiu neste mês. Veja o motivo no aplicativo da Serasa. A consulta é gratuita.", "Oi, Marta. Seu nome será negativado hoje. Confirme CPF e senha do banco no link http://acordo-hoje.example/entrar para cancelar a dívida."],
  ["gov.br", "nao-responda@acesso.gov.br", "Sua conta foi atualizada", "Sua conta gov.br passou para o nível ouro. Nenhuma ação é necessária.", "Sua conta gov.br será excluída hoje. Clique em http://conta-ouro.example/validar e informe CPF, senha e o código que chegou por SMS."],
  ["Sabesp", "fatura@sabesp.com.br", "Conta de dezembro", "A conta de água de dezembro está disponível: R$ 88,14, com vencimento dia 15. Consulte a segunda via na agência virtual.", "A conta de água de dezembro tem 40% de desconto se você pagar em 1 hora. Faça o Pix para a chave 11 90000-0000 e mande o comprovante."],
  ["Correios", "noreply@correios.com.br", "Objeto em trânsito", "Seu objeto saiu para entrega ao destinatário. Acompanhe pelo código de rastreio no site dos Correios.", "Seu objeto foi retido. Pague a taxa de R$ 27,90 em http://taxa-objeto.example/pix nas próximas 2 horas ou ele será devolvido."],
  ["Itaú", "faturadigital@itau.com.br", "Fatura fechada", "Sua fatura fechou em R$ 640,20 e vence dia 8. Confira os lançamentos no aplicativo do banco.", "Compra de R$ 4.390,00 aprovada. Se não reconhece, ligue 0800 000 0000 e digite a senha do cartão para cancelar."],
  ["Mercado Livre", "nao-responda@mercadolivre.com.br", "Seu pedido foi enviado", "O vendedor enviou seu pedido. A entrega está prevista para quinta. Acompanhe em Minhas compras.", "Seu pedido foi bloqueado. Informe o número do cartão, a validade e o código de segurança em http://pedido-libera.example para receber."]
];
for (const [nome, end, assunto, bom, golpe] of PARES) {
  const b = email(`${nome} <${end}>`, assunto, bom); ver(`${nome}: aviso de verdade fica em risco baixo`, b.percent < 25, nota(b));
  const p = print(`${assunto}\n${nome}\npara mim\n${bom}\nVer detalhes\nBaixe o aplicativo\nApp Store  Google Play\nPolítica de privacidade | Cancelar inscrição`);
  ver(`${nome}: o mesmo aviso lido da tela não vira risco alto`, p.percent < 50, nota(p));
  const c = email(`${nome} <${end}>`, assunto, golpe); ver(`${nome}: golpe com o remetente oficial copiado é pego`, c.percent >= 50, nota(c));
  const f = email(`${nome} <aviso@${nome.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}-atendimento.example>`, assunto, golpe); ver(`${nome}: golpe com remetente falso é pego`, f.percent >= 50, nota(f));
  const g = print(`${assunto}\n${nome}\npara mim\n${golpe}\nVer detalhes`); ver(`${nome}: golpe lido da tela é pego`, g.percent >= 50, nota(g));
}

/* 2. Endereço parecido com o oficial */
for (const h of ["jusbrasil-processos.example", "serasa.com.br.example", "sabesp-2via.example", "gov.br.conta.example", "reclameaqui-resposta.example", "correios-taxa.example"]) {
  const r = email("Atendimento <aviso@" + h + ">", "Pendência", `Há uma pendência no seu cadastro. Acesse https://${h}/entrar e confirme seu CPF e senha hoje.`);
  ver(`endereço parecido é pego: ${h}`, r.percent >= 50 && r.urls.every(u => !u.official), nota(r));
}
for (const h of ["www.jusbrasil.com.br", "www.serasa.com.br", "www.sabesp.com.br", "www.reclameaqui.com.br", "www.infobradesco.com.br", "www.bradescoseguros.com.br"]) {
  const u = email("", "", `Página: https://${h}/`).urls[0]; ver(`endereço oficial reconhecido: ${h}`, u && u.official && !u.lookalike, JSON.stringify(u && { o: u.official, l: u.lookalike }));
}
for (const h of ["empresa.zendesk.com", "empresa.movidesk.com", "app.clicksign.com", "bit.ly"]) { const u = email("", "", `Veja https://${h}/x`).urls[0]; ver(`plataforma aberta a todos não conta como oficial: ${h}`, u && !u.official, JSON.stringify(u && u.official)); }

/* 3. O remetente certo não apaga o perigo */
{
  const r = email("Catho <vagas@catho.com.br>", "Vagas novas", "Separamos vagas para você. Para continuar, confirme CPF e senha em https://catho-regulariza.example/entrar."); ver("domínio parecido com o do remetente não conta como da mesma empresa", r.percent >= 50, nota(r));
  for (const [n, e] of [["Enel", "nao-responda@enel.com.br"], ["Escavador", "nao-responda@escavador.com"], ["Nubank", "todomundo@nubank.com.br"]]) {
    const d = email(`${n} <${e}>`, "Aviso da sua conta", "Seu cadastro tem uma pendência. Transfira R$ 260,00 para a conta do responsável em até 3 horas para regularizar."); ver(`${n}: endereço copiado que manda transferir com hora marcada é pego`, d.percent >= 50, nota(d));
  }
  const c = "Authentication-Results: mx.google.com; spf=fail smtp.mailfrom=jusbrasil.com.br; dkim=fail; dmarc=fail\nReceived: from desconhecido.example (203.0.113.9)\nFrom: Jusbrasil <avisos@jusbrasil.com.br>\nSubject: Nova intimacao\n";
  const s = email("Jusbrasil <avisos@jusbrasil.com.br>", "Nova intimação", "Há uma nova intimação no seu nome. Veja o documento.", { headers: c }), t = email("Jusbrasil <avisos@jusbrasil.com.br>", "Nova intimação", "Há uma nova intimação no seu nome. Veja o documento.");
  ver("autenticação reprovada aumenta o risco", s.percent > t.percent && s.percent >= 50, nota(s) + " contra " + nota(t));
}

/* 4. Endereço quebrado pela leitura da tela: lê o que existe e não inventa o que não existe */
const lidos = t => print("Aviso\n" + t).urls.map(u => u.host.replace(/^www\./, ""));
for (const [t, h] of [["Acesse www . acordo-facil . com / hoje", "acordo-facil.com"], ["Acesse https: //acordo-facil .com/x", "acordo-facil.com"], ["Acesse https://acordo-\nfacil.com/x", "acordo-facil.com"], ["Entre em acordo-facil . com . br e pague", "acordo-facil.com.br"], ["Veja bit . ly / 3xYz", "bit.ly"], ["Acesse www.\nacordo-facil.com", "acordo-facil.com"]]) { const u = lidos(t); ver("link quebrado é lido: " + JSON.stringify(t), u.includes(h), u.join(", ") || "nenhum"); }
for (const t of ["Fui ao mercado. Com isso acabou o dinheiro", "O prazo acabou. Online ou presencial, tanto faz", "Obrigado.\nCom carinho, Ana", "Estou no trabalho. App novo é bom", "Recebi seu e-mail. com isso resolvo", "Queijo,com presunto"]) { const u = lidos(t); ver("frase comum não vira link: " + JSON.stringify(t), !u.length, u.join(", ")); }

/* 5. Botão numa imagem: o endereço não aparece, e o app precisa saber disso */
const botao = "Nova movimentação\nJusbrasil\npara mim\nO processo que você acompanha teve uma movimentação.\nVer publicação";
ver("botão na imagem avisa que o link está escondido", print(botao).meta.linkEscondido === true, "linkEscondido falso");
ver("com o endereço à vista não avisa", print(botao + "\nhttps://www.jusbrasil.com.br/x").meta.linkEscondido === false, "linkEscondido verdadeiro");
ver("sem botão nem link não avisa", print("Recado\nAna\npara mim\nAmanhã a reunião começa às 9h na sala 2.").meta.linkEscondido === false, "linkEscondido verdadeiro");
const talvez = t => print(t).meta;
ver("imagem sem botão nem endereço: aviso leve", talvez("Recado\nAna\npara mim\nAmanhã a reunião começa às 9h na sala 2.").linkTalvez === true, "linkTalvez falso");
ver("aviso leve e aviso certo não saem juntos", !talvez(botao).linkTalvez, "os dois");
ver("endereço à vista não pede mais nada", !talvez("Oi, seu pacote está em https://entrega.example/x").linkTalvez && !talvez("Oi, seu pacote está em https://entrega.example/x").linkEscondido, "avisou");
ver("endereço no rodapé não esconde o botão", talvez(botao + "\nVocê recebe este aviso porque tem cadastro.\nEquipe Jusbrasil\nPara sair da lista: www.jusbrasil.com.br/sair").linkEscondido === true, "linkEscondido falso");
ver("link colado pela pessoa: não falta nada", (m => !m.linkEscondido && !m.linkTalvez)(E.analyze({ body: "Novidade\nVer publicação", source: "print (OCR)", anchors: [{ text: "", href: "https://loja.example/x" }] }).meta), "continua pedindo");
ver("boleto de papel não pede link", (m => !m.linkEscondido && !m.linkTalvez)(E.analyze({ body: "Recibo do pagador\n00190.00009 01234.567891 01234.567891 1 99990000012345\nVencimento 10/02/2027", source: "print (OCR)" }).meta), "pediu link");
ver("código lido direto pela câmera não pede link", (m => !m.linkEscondido && !m.linkTalvez)(E.analyze({ body: "Boleto lido pela câmera.", source: "câmera (código de barras)" }).meta), "pediu link");
ver("texto colado não tem aviso leve", !email("", "", "Amanhã tem reunião.").meta.linkTalvez, "linkTalvez verdadeiro");
const temBotao = l => print("Recado\nAna\npara mim\nUma novidade da semana para os vizinhos.\n" + l + "\nAté logo.").meta.linkEscondido;
for (const l of ["Ouvir agora", "ASSINAR O PLANO", "Ver ofertas", "Baixar o app", "Get Premium", "Listennow", "( Comprar agora )", "Quero aproveitar", "Escuchar ahora", "Ver más", "Start free trial", "Saiba mais"]) ver("botão reconhecido: " + l, temBotao(l), "não viu");
for (const l of ["Ver com a mãe se ela vai no sábado", "Comprar pão e leite", "Quero falar com você amanhã", "ouvir música enquanto trabalha é bom.", "Pagar o aluguel do João", "Get well soon", "continuar a obra na segunda", "Quero sim", "Assinar o contrato na terça com o Pedro"]) ver("frase comum não é botão: " + l, !temBotao(l), "contou como botão");
ver("texto colado não avisa", email("", "", "Clique no botão abaixo para ver.").meta.linkEscondido === false, "linkEscondido verdadeiro");
ver("nome sem endereço na imagem fica marcado", print(botao).meta.remetenteSoNome === true, "remetenteSoNome falso");

console.log(falhas ? `\nBrasil: ${falhas} de ${total} falharam.` : `\nBrasil: ${total} de ${total} certos.`);
process.exit(falhas ? 1 : 0);
