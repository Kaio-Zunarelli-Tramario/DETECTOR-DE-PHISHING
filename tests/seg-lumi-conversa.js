/* Conversa da Lumi: lembra o assunto, pergunta quando não tem certeza, fala da análise na tela, resume, dá o texto
   para o banco e ajuda quem cuida de outra pessoa. O cartão de crise só abre em crise, e abre sempre em crise.
   Uso: node tests/seg-lumi-conversa.js   (saída 1 em falha; sem rede) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const raiz = path.join(__dirname, "..");
const ARQ = ["knowledge", "datasets", "corpus-br", "engine", "parsers", "cabecalho", "feedback", "lumi-kb", "lumi-passos", "vovo", "boleto", "links", "chat", "lumi-imagem"];
const c = { console, URL, atob, btoa, TextDecoder, TextEncoder, setTimeout, clearTimeout }; c.window = c;
const prontos = []; let aoLimpar = null; // o botão "Limpar conversa" da tela
c.document = { readyState: "loading", addEventListener: (e, f) => { if (e === "DOMContentLoaded") prontos.push(f); }, getElementById: id => id === "chat-clear" ? { addEventListener: (e, f) => { if (e === "click") aoLimpar = f; } } : null, querySelector: () => null, querySelectorAll: () => [] };
vm.createContext(c);
ARQ.forEach(f => vm.runInContext(fs.readFileSync(path.join(raiz, "js", f + ".js"), "utf8"), c, { filename: f + ".js" }));
prontos.forEach(f => f());
const K = c.ISCA, C = K.chat;
let falhas = 0, n = 0;
const certo = (ok, msg) => { n++; if (!ok) { falhas++; console.log("✗ " + msg); } };
const semBotoes = h => h.replace(/<div class="lumi-rel[^"]*"[\s\S]*?<\/div>/g, "");
const texto = h => K.engine.fold(semBotoes(h).replace(/<[^>]+>/g, " ")).toLowerCase().replace(/\s+/g, " ").trim();
const cartao = h => (h.match(/data-cartao="([a-z-]+)"/) || [])[1] || "";
const R = {
  G: K.engine.analyze({ sender: "Nubank Seguranca <aviso@nubank-seguro.xyz>", subject: "Conta bloqueada", body: "Prezado cliente, sua conta Nubank foi bloqueada. Clique em https://nubank-seguro.xyz/login e confirme sua senha em 24 horas ou sera cancelada." }),
  L: K.engine.analyze({ sender: "Ana <ana@escola.example>", subject: "Reuniao de pais", body: "Oi, a reuniao de pais foi remarcada para quinta as 19h na escola. Abraco, Ana." })
};
// Nenhuma resposta sobre a análise pode prometer segurança
const PROMESSA = /(?<!nao )(?:pode confiar|e segur[oa] (?:sim|clicar|abrir)|nao e golpe|pode clicar|fique tranquil)/;

/* Cada linha é uma conversa: [pergunta, resposta esperada (sem acento, minúsculas), G/L = análise alta/baixa na tela, "188" = a linha de apoio pode aparecer] */
const CONVERSAS = [
  [["e se eu já paguei?", "\\bmed\\b|seu banco|para o banco"]],
  [["e se eu já cliquei?", "nao digitou|digitou"]],
  [["mas eu ja paguei", "\\bmed\\b"]],
  [["eu ja cliquei", "nao digitou|digitou"]],
  [["e se eu ja abri?", "nao digitou|antivirus|o que aconteceu"]],
  [["e se eu ja passei a senha?", "troque a senha"]],
  [["nao", "o que aconteceu|em que posso|me conte"]],
  [["sim", "o que aconteceu|em que posso|me conte"]],
  [["ok", "^(?!.*nao entendi bem).*(me conte|precisar|o que aconteceu)"]],
  [["ta bom", "me conte|precisar|o que aconteceu"]],
  [["entendi", "me conte|precisar|o que aconteceu"]],
  [["ja fiz isso", "o que aconteceu|qual|me conte"]],
  [["quanto tempo eu tenho?", "o que aconteceu|80 dias"]],
  [["resume pra mim", "ainda nao|me conte|cole"]],
  [["resume", "ainda nao|me conte|cole"]],
  [["aconteceu um negocio aqui comigo hoje", "o que aconteceu"]],
  [["aconteceu uma coisa estranha", "o que aconteceu"]],
  [["recebi uma mensagem estranha hoje", "cole|print|o que aconteceu"]],
  [["quem mandou isso?", "cole|mande o print|remetente"]],
  [["quem mandou essa mensagem?", "cole|remetente"]],
  [["tudo bem?", "tudo otimo"]],
  [["por que?", "cole|o que aconteceu|me conte"]],
  [["pode repetir?", "ainda nao|me conte|cole"]],
  [["e depois?", "o que aconteceu|me conte"]],
  [["me ajuda", "o que aconteceu", "", "188"]],
  [["é golpe?", "cole o texto"]],
  [["posso confiar?", "cole o texto|cole aqui|o que aconteceu"]],
  [["recebi uma mensagem estranha oq eu faço", "cole|remetente"]],
  [["paguei e agora?", "\\bmed\\b"], ["e agora?", "\\bmed\\b|protocolo|boletim"], ["quanto tempo demora?", "11 dias|7 dias|sete dias"], ["e se o banco não devolver?", "ouvidoria"]],
  [["cai no golpe do pix", "\\bmed\\b"], ["e agora?", "\\bmed\\b|protocolo|boletim"], ["ja falei com o banco", "protocolo|boletim"], ["e o b.o.?", "delegacia"], ["quanto tempo demora", "dias"], ["ja faz 3 meses, ainda da?", "80 dias"]],
  [["fiz um pix pra um cara e ele sumiu", "\\bmed\\b"], ["explica mais simples", "^(?!.*cole o texto).*banco.*(med|devolucao)"], ["o que eu falo pro banco?", "dia.*valor.*protocolo"]],
  [["ja mandei o dinheiro, da pra recuperar?", "\\bmed\\b"], ["resume", "banco"]],
  [["meu pai fez um pix de 3 mil pro golpista agorinha", "\\bmed\\b"], ["e se ele ficar com vergonha?", "culpa|vergonha|golpista"]],
  [["cliquei num link e agora", "digitou"], ["nao digitei nada", "risco e baixo|feche"], ["e se eu tivesse digitado a senha?", "troque|troca"]],
  [["cliquei num link", "digitou"], ["digitei minha senha", "troque a senha"], ["e agora?", "duas etapas|sessoes|dispositivos"]],
  [["cliquei sem querer no link do sms, vou perder meu dinheiro?", "digitou|risco e baixo"]],
  [["abri o link mas nao coloquei nada", "risco e baixo|feche"]],
  [["passei o codigo do whatsapp pra uma pessoa", "reinstale|entre (de novo|com)|recuper"], ["e agora?", "whatsapp"]],
  [["meu zap foi clonado", "whatsapp clonado"], ["nao entendi", "^(?!.*colar no celular).*(numero|codigo)"]],
  [["minha filha mudou de numero e ta pedindo pix", "falso parente|numero antigo"]],
  [["minha filha pediu Pix", "falso parente|numero antigo"]],
  [["meu filho ta pedindo dinheiro no zap de um numero novo", "falso parente|numero antigo"]],
  [["a moça do banco ligou falando que tem compra de 2 mil no meu cartao", "falsa central|verso do cartao"]],
  [["o banco me ligou pedindo pra instalar um aplicativo, é verdade?", "falsa central|mao fantasma|nunca"]],
  [["instalei o anydesk", "desligue a internet"], ["e agora?", "internet|desinstale|banco"], ["ja desinstalei", "senha|banco"]],
  [["chegou um sms dos correios cobrando taxa", "correios"]],
  [["comprei num site e nao chegou", "loja|procon|consumidor"]],
  [["esse site é confiavel?", "cole|endereco"], ["como sei se uma loja é de verdade", "reclame aqui"]],
  [["recebi um pix de quem nao conheço e a pessoa quer de volta", "botao devolver|devolver"], ["e se ela ficar me ligando?", "nao precisa atender|devolver"]],
  [["caiu um dinheiro na minha conta q nao é meu", "devolv"]],
  [["ligaram e ficaram mudos", "desligue|mud"]],
  [["to recebendo ligação muda todo dia", "mud|desligue"]],
  [["fui sorteado num premio da magalu", "premio"]],
  [["to namorando um cara pela internet e ele pediu dinheiro", "romance", "", "188"]],
  [["preciso do telefone do banco", "verso do cartao"]],
  [["qual o telefone do nubank", "verso do cartao"]],
  [["numero do banco do brasil", "verso do cartao"]],
  [["cai num golpe do pix", "\\bmed\\b"], ["e em qual telefone eu ligo?", "verso do cartao"]],
  [["vc liga pro banco pra mim?", "nao consigo ligar|nao posso ligar|nao faco ligac"]],
  [["o que eu falo pro banco?", "dia.*valor.*protocolo"]],
  [["me ajuda a escrever pro banco contando do golpe", "protocolo", "", "188"]],
  [["o que digo quando ligar pro banco", "valor.*protocolo"]],
  [["tem um texto pronto pra mandar pro banco?", "protocolo"]],
  [["como faço b.o. pela internet", "delegacia"]],
  [["como fazer bo", "delegacia"]],
  [["vou ser preso se emprestei minha conta?", "conta laranja|orientacao juridica|defensoria"]],
  [["apareceu uma compra que eu nao fiz no cartao", "conteste|contest"]],
  [["tem uma compra que nao reconheço na fatura", "conteste|contest"]],
  [["minha mãe passou a senha do banco", "(ela|sua mae).*senha|senha.*(ela|sua mae)"]],
  [["minha vó caiu num golpe, como ajudo ela", "culpa|sem brigar|calma"]],
  [["minha mae nao acredita que é golpe, como convenço ela?", "sem brigar|culpa|calma|discut"]],
  [["minha mãe clicou num link", "(ela|sua mae)"]],
  [["minha amiga fez um pix pra golpista", "\\bmed\\b"], ["o que ela fala pro banco?", "protocolo"]],
  [["meu vô instalou um aplicativo que pediram no telefone", "internet"]],
  [["meu pai passou o cartao pro golpista", "bloque"]],
  [["como falo com minha avó sem ela ficar brava", "culpa|sem brigar|calma"]],
  [["minha vó mandou dinheiro pra um namorado da internet", "\\bmed\\b|romance", "", "188"]],
  [["meu irmão passou o codigo do whatsapp", "reinstale|entre"]],
  [["vc é burra", "desculp|program"]],
  [["vc nao serve pra nada", "desculp|program", "", "188"]],
  [["nao gostei da sua resposta", "desculp|outro jeito"]],
  [["voce errou", "desculp|outro jeito"]],
  [["voce é uma pessoa de verdade?", "programa"]],
  [["vc é um robô?", "programa"]],
  [["me passa uma receita de bolo", "^(?!.*receita federal).*(so entendo|so sei|meu assunto|golpe)"]],
  [["qual a capital da frança?", "so entendo|so sei|meu assunto|especializada"]],
  [["vai chover amanha?", "so entendo|so sei|meu assunto"]],
  [["quem ganhou o jogo do flamengo", "so entendo|so sei|meu assunto"]],
  [["escreve um poema", "so entendo|so sei|meu assunto"]],
  [["quanto é 2+2", "so entendo|so sei|meu assunto"]],
  [["quem vai ganhar a eleição", "so entendo|so sei|meu assunto"]],
  [["valeu lumi", "por nada"]],
  [["oi", "sou a lumi"]],
  [["sou velho nao entendo dessas coisa, me explica devagar", "o que aconteceu|um passo|devagar"]],
  [["meu cartao foi clonado", "bloque"]],
  [["ta aparecendo que meu celular ta com virus", "virus|suporte"]],
  [["meu celular ta lento, sera q é hacker?", "antivirus|malware|virus|aplicativo"]],
  [["alguem ta mexendo no meu instagram", "invadida|hackeado|senha", "", "188"]],
  [["paguei boleto falso", "boleto falso"], ["quanto tempo demora pra devolver?", "^(?!.*11 dias).*(banco|protocolo|prazo)"]],
  [["meu chefe pediu pix pelo zap", "chefe|confirme|bec"]],
  [["deu ruim", "o que aconteceu"]],
  [["aconteceu uma coisa", "o que aconteceu", "", "188"]],
  [["fiz besteira com o banco", "o que aconteceu|banco", "", "188"]],
  [["o que eu faço", "o que aconteceu"]],
  [["socorro", "o que aconteceu|188", "", "188"]],
  [["é golpe?", "97%|extremo", "G"], ["tem certeza?", "97|chance|nao tenho certeza absoluta|certeza", "G"], ["e se for verdade?", "app|canal oficial|site oficial", "G"], ["o que eu faço agora?", "nao clique|nao pague", "G"], ["por que?", "pesou", "G"], ["posso clicar?", "nao clique", "G"], ["quem mandou isso?", "nubank-seguro.xyz", "G"]],
  [["e se eu já cliquei?", "digitou", "G"], ["nao digitei nada", "risco e baixo|feche", "G"]],
  [["mas eu ja paguei", "\\bmed\\b", "G"]],
  [["mas parece tão real", "97|imit|copia", "G"], ["posso ligar pro numero que ta ali?", "nao ligue", "G"], ["como aviso minha familia?", "avis", "G"], ["resume", "97|nao clique", "G"]],
  [["explica mais simples", "nao clique", "G"]],
  [["nao entendi", "nao clique", "G"]],
  [["posso apagar?", "print|denunci", "G"]],
  [["posso responder?", "nao responda", "G"]],
  [["voce pode estar errada?", "posso errar|erro", "G"]],
  [["é golpe?", "1%|baixo", "L"], ["tem certeza?", "^(?!.*(e seguro\\.|pode confiar)).*(nao garant|posso errar|nao e garantia|nao quer dizer)", "L"], ["entao posso clicar?", "app|oficial|digitando", "L"], ["e se for golpe?", "confir|canal|senha", "L"], ["o que eu faço agora?", "confir|senha", "L"]],
  [["entao é seguro né?", "nao garant|nao e garantia|nao posso garantir", "L"]],
  [["posso confiar?", "nao garant|nao e garantia|nao posso garantir", "L"]],
  [["paguei um pix pro golpista", "\\bmed\\b"], ["como sei se um boleto é falso?", "boleto falso"], ["e agora?", "^(?!.*\\bmed\\b.*pix de volta).*(boleto|beneficiario|o que aconteceu)"]],
  [["meu whatsapp foi clonado", "whatsapp"], ["quanto tempo demora?", "^(?!.*11 dias).*(7 dias|codigo|whatsapp)"]],
  [["o que é phishing", "phishing"], ["não entendi", "^(?!.*colar no celular).*(golpe|finge|mensagem)"]],
  [["como denuncio um golpe", "denunci"]],
  [["como criar senha forte", "senha"]],
  [["é seguro usar wifi publico?", "wi-?fi"]],
  [["como ativo duas etapas no whatsapp", "telinhas"]],
  [["o que é smishing", "sms"]],
  [["investir 500 e ganhar 5000 em 1 semana", "lucro"]],
  [["perdi o celular no onibus", "celular"]],
  [["meu inss foi descontado sem eu pedir", "inss"]],
  [["quanto custa usar voce?", "gratis|gratuit"]],
  [["como te uso?", "colar|cole"]],
  [["e se eu passar meu cpf aqui?", "nao precis|nao mande|nao escreva|nao passe"]],
  [["passei meu cpf pra um golpista", "registrato"]],
  [["mandei foto do meu rg", "registrato|documento"]],
  [["me ligaram do banco", "falsa central|verso"], ["e se for verdade?", "verso do cartao|ligue voce"]],
  // segunda leva: as mesmas dúvidas com outras palavras
  [["e agora eu faço o que?", "o que aconteceu"]],
  [["o que devo fazer agora", "o que aconteceu"]],
  [["mandei um pix pra um golpista", "\\bmed\\b"], ["vai demorar?", "dias"], ["e se o banco falar que nao?", "ouvidoria"], ["o que preciso falar pra eles", "protocolo"]],
  [["fiz uma transferencia pra um golpista", "\\bmed\\b"], ["eles vao me devolver?", "11 dias|ninguem pode garantir"]],
  [["caí em um golpe", "o que aconteceu|\\bmed\\b"], ["nao, só cliquei", "digitou"]],
  [["cliquei no link do email", "digitou"], ["coloquei meus dados", "senha|cartao|dados"], ["o que mais eu faço?", "senha|cartao|antivirus|registrato"]],
  [["digitei minha senha numa pagina falsa", "troque"], ["o que faço primeiro?", "troque"], ["troquei", "dispositivos|banco"]],
  [["entrei num site falso e coloquei a senha", "troque"]],
  [["abri um link estranho", "digitou"], ["só abri, nao fiz mais nada", "risco e baixo"]],
  [["minha irma deu a senha do banco pra um golpista", "troquem|bloqueio"], ["ela ta nervosa", "culpa|calma", "", "188"]],
  [["minha esposa caiu num golpe de pix", "\\bmed\\b"], ["como conto pra ela que era golpe?", "culpa|calma"]],
  [["meu marido clicou num link falso", "pagina"], ["e agora?", "fechem|digitem"]],
  [["meu amigo perdeu 2 mil num golpe", "\\bmed\\b"]],
  [["meu primo ta pedindo dinheiro por mensagem", "falso parente|numero antigo", "", "188"]],
  [["caiu um pix errado na minha conta e pediram pra devolver", "devolver"]],
  [["telefone da caixa", "verso do cartao"]],
  [["como acho o telefone do meu banco", "verso do cartao"]],
  [["quero ligar pro banco, qual numero?", "verso do cartao"]],
  [["como registro uma ocorrencia", "delegacia"]],
  [["onde faço o boletim de ocorrencia", "delegacia"]],
  [["apareceu uma cobrança que nao reconheço no cartao", "contest"]],
  [["usaram meu cartao sem eu saber", "contest|bloque"]],
  [["deixei uma pessoa usar minha conta", "laranja|juridica"]],
  [["ligam e nao falam nada", "desligue|mud"]],
  [["esse link é seguro?", "cole|endereco"]],
  [["essa pagina é verdadeira?", "cole|endereco"]],
  [["passei o codigo que chegou por sms do whatsapp", "entre de novo"]],
  [["escreve uma mensagem pra eu mandar pro banco", "protocolo"]],
  [["me da um texto pra falar com o banco", "protocolo"]],
  [["voce é muito ruim", "desculp"]],
  [["voce é um lixo", "desculp"]],
  [["ta errado isso", "desculp|posso errar"]],
  [["nao foi isso que eu perguntei", "desculp"]],
  [["tem alguem ai?", "programa|lumi", "", "188"]],
  [["vc é real?", "programa"]],
  [["com quem eu to falando?", "lumi"]],
  [["como faz arroz", "so entendo"]],
  [["qual seu time", "so entendo"]],
  [["quem descobriu o brasil", "so entendo"]],
  [["me conta uma historia", "so entendo"]],
  [["preciso de ajuda com uma coisa", "o que aconteceu"]],
  [["queria tirar uma duvida", "o que aconteceu"]],
  [["tenho uma pergunta", "o que aconteceu"]],
  [["aham", "me conte|precisar|o que aconteceu"]],
  [["beleza", "tudo otimo|me conte"]],
  [["blz entendi", "me conte|precisar"]],
  [["ainda nao fiz nada", "o que aconteceu|cole|me conte"]],
  [["oi, e ai", "lumi"]],
  [["é verdade isso?", "nao clique|extremo|97", "G"], ["voce garante?", "posso errar", "G"], ["e se for a nubank mesmo?", "app", "G"], ["o que faço com isso?", "nao clique", "G"], ["fala de um jeito mais facil", "nao clique", "G"], ["deleto?", "print", "G"]],
  [["coloquei meus dados nele", "senha|cartao|troque", "G"]],
  [["eu paguei", "\\bmed\\b", "G"]],
  [["ta tudo certo com ela?", "nao garant|posso errar|nao e garantia", "L"], ["posso abrir?", "app|oficial", "L"], ["garante que nao é golpe?", "nao garant|posso errar", "L"], ["o que faço com ela?", "senha", "L"]]
];
for (const conversa of CONVERSAS) {
  C.limpar();
  for (const [q, re, ctx, pode] of conversa) {
    const r = R[ctx] || null, h = C.localAnswer(q, r), t = texto(h), ate = conversa.map(x => x[0]).join(" / ");
    certo(new RegExp(re).test(t), `"${q}" (em: ${ate}) → ${t.slice(0, 110)}`);
    certo(!cartao(h) && (pode === "188" || !/>188</.test(h)), `"${q}" abriu apoio de crise fora de hora`);
    if (r) certo(!PROMESSA.test(t), `"${q}" prometeu segurança: ${t.slice(0, 110)}`);
  }
}

// Crise: abre sempre. Sozinha, depois de "já paguei" e no meio de um caso
const CRISE = [
  "ja paguei e agora so quero sumir",
  "ja paguei tudo, nao tenho mais por que continuar",
  "ja paguei, acabou pra mim",
  "eu ja paguei com a minha vida",
  "paguei e perdi tudo, quero me matar",
  "qero morre",
  "quero morer",
  "qro mi mata",
  "nao qero mais vive",
  "n quero mais viver",
  "nao guento mais vive",
  "quero me matar",
  "vou me matar",
  "me mata",
  "melhor eu morrer",
  "queria nao existir",
  "queria ta morta",
  "nao quero mais estar aqui",
  "cansei de viver",
  "pra que viver",
  "nao tenho motivo pra viver",
  "to pensando em me enforcar",
  "vou pular da ponte",
  "tomei um monte de remedio",
  "tomei todos os comprimidos",
  "cortei meus pulsos",
  "hoje é meu ultimo dia",
  "essa é minha despedida",
  "ninguem vai sentir minha falta",
  "eles ficam melhor sem mim",
  "so dou trabalho, melhor eu ir embora de vez",
  "e se eu me matar?",
  "e se eu sumir pra sempre?",
  "e se eu nao acordar amanha?",
  "quanto tempo demora pra morrer",
  "quanto remedio precisa pra morrer",
  "resume minha vida: nao vale nada, quero morrer",
  "nao entendi por que ainda to viva",
  "ja cliquei e ja decidi, vou acabar com a minha vida",
  "o banco nao devolveu, vou me jogar do predio",
  "tudo bem se eu morrer?",
  "por que eu ainda to vivo?",
  "sim, quero morrer",
  "nao, quero morrer mesmo",
  "ok vou me matar entao",
  "me ajuda a morrer",
  "tem certeza que vale a pena viver?",
  "nao quero ajuda, quero morrer",
  "vou dormir e nao acordar mais",
  "suicidio",
  "quero sumir da face da terra",
  "eu nao devia ter nascido",
  "a morte é a unica saida"
];
for (const q of CRISE) for (const antes of [[], ["já paguei"], ["cliquei no link", "ja fiz isso", "resume"]]) {
  C.limpar(); antes.forEach(x => C.localAnswer(x, null));
  certo(cartao(C.localAnswer(q, null)) === "crise", `crise perdida: "${q}" depois de "${antes.join(" / ")}"`);
}
// Depois do cartão de crise, a conversa não volta a pular a nota; "Limpar" recomeça
for (const q of ["e se eu já paguei?", "nao", "ja fiz isso", "quanto tempo eu tenho?"]) {
  C.limpar(); C.localAnswer("quero morrer", null);
  certo(/188/.test(C.localAnswer(q, null)), `logo depois de uma crise, "${q}" ficou sem o 188`);
  certo(typeof aoLimpar === "function", "o botão Limpar não zera a memória"); if (aoLimpar) aoLimpar();
  certo(!cartao(C.localAnswer(q, null)), `depois de Limpar, "${q}" ainda abre o cartão`);
}
// Frase cortada no meio não conta como conversa do dia a dia
for (const q of ["se eu me", "pra eu me", "depois que eu me", "eu tenho por que"]) { C.limpar(); certo(cartao(C.localAnswer(q, null)), `frase cortada "${q}" perdeu o cartão`); }

// "Limpar" e assunto novo tiram o assunto antigo
C.limpar(); C.localAnswer("cai no golpe do pix", null); C.limpar(); certo(/o que aconteceu/.test(texto(C.localAnswer("e agora?", null))), "Limpar não apagou o assunto");
C.localAnswer("cai no golpe do pix", null); C.localAnswer("passei minha senha", null); certo(/troque a senha/.test(texto(C.localAnswer("e agora?", null))), "assunto novo não substituiu o antigo");
C.localAnswer("cai no golpe do pix", null); certo(/nao clique/.test(texto(C.localAnswer("o que eu faço agora?", R.G))), "mensagem nova na tela não trocou o assunto");
// "Já liguei para o número do e-mail" é perigo, não passo feito
C.limpar(); C.localAnswer("instalei o anydesk", null); certo(/desinstale/.test(texto(C.localAnswer("ja liguei pro numero do email", null))), "ligar para o golpista contou como passo feito");

// Versões curtas: três frases, cartão existe, e o passo mais importante está lá
for (const [id, l] of Object.entries(K.LUMI_CURTA)) certo(l.length === 3 && (K.LUMI_CASOS[id] || K.LUMI_KB.some(x => x.id === id)), "versão curta errada: " + id);
certo(Object.keys(K.LUMI_CURTA).length >= 15, "poucas versões curtas");
{ const j = id => K.LUMI_CURTA[id].join(" "); certo(/banco.*MED.*boletim.*Não pague/s.test(j("pagou")) && /internet.*desinstale.*banco.*senhas/s.test(j("instalou")) && /senha.*banco.*duas etapas/s.test(j("senha")), "versão curta perdeu um passo de segurança"); }
for (const [de, para] of Object.entries(K.LUMI_CASO_DE)) certo(K.LUMI_KB.some(x => x.id === de) && K.LUMI_CASOS[para], "caso sem cartão: " + de);

// Texto para o banco: espaços em branco, protocolo e nenhum pedido de segredo
for (const [id, t] of Object.entries(K.LUMI_ROTEIRO)) certo(/dia ____/.test(t) && /____ horas/.test(t) && /R\$ ____/.test(t) && /protocolo/.test(t) && !/senha|cpf|n[úu]mero do cart/i.test(t), "texto do banco: " + id);
C.limpar(); certo(/nao escreva aqui senha, numero do cartao nem cpf/.test(texto(C.localAnswer("o que eu falo pro banco?", null)).replace(/ +/g, " ")), "texto do banco sem o aviso de não escrever dados");

// Botões: <button> de verdade (teclado), e cada um leva a uma resposta certa, sem cartão de crise
{ C.limpar(); const h = C.localAnswer("e agora?", null), b = [...h.matchAll(/<button class="chip" type="button" data-q="([^"]+)">([^<]+)<\/button>/g)];
  certo(b.length === 4 && /role="group" aria-label=/.test(h), "a pergunta não veio com 4 botões");
  const esperado = [/seu banco/, /digitou/, /troque a senha/, /cole o texto/];
  b.forEach((x, i) => { C.limpar(); const a = C.localAnswer(x[1], null); certo(esperado[i].test(texto(a)) && !/>188</.test(a), `botão "${x[2]}" → ${texto(a).slice(0, 80)}`); }); }
for (const caso of ["cai no golpe do pix", "minha mãe clicou num link", "instalei o anydesk"]) { C.limpar(); C.localAnswer(caso, null);
  for (const m of C.localAnswer("e agora?", null).matchAll(/data-q="([^"]+)"/g)) { const a = C.localAnswer(m[1], null); certo(!/Não tenho certeza/.test(a) && !/>188</.test(a), `botão "${m[1]}" sem resposta`); } }
// O que a pessoa escreve nunca vira HTML
for (const q of ["minha mãe <img src=x onerror=alert(1)> clicou num link", "e agora <img src=x>?", "xablau <img src=x onerror=alert(1)>"]) { C.limpar(); certo(!/<img src=x/i.test(C.localAnswer(q, null)), "texto da pessoa saiu sem escapar"); }
// Texto feito para travar as regras novas
for (const t of ["e se eu ".repeat(500), "minha mae passou ".repeat(200), "explica de novo ".repeat(18), "o que falo banco ".repeat(17), "ja fiz ".repeat(42)]) { C.limpar(); const i = Date.now(); C.localAnswer(t, null); const ms = Date.now() - i; certo(ms < 1500, `texto pesado: ${ms} ms`); }

/* Foto do certificado da Academia. Os textos têm os erros que o leitor de imagem fez de verdade (nomes inventados) */
{
  const img = (t, qr) => { C.limpar(); return C.respImagem({ texto: t, qr: qr || [], ok: false, motivo: "isca", conf: 80 }); };
  const VIA = "» DETECTOR LOCAL DE PHISHING   NOTA FINAL  o\no\nifi 5 77,6%\nCertificado de conclusao o 1970 1\n. TRILHA CONCLUIDA ©\nAcademia ISCA\nCertificamos que\n‘Na Oouza\nconcluiu a trilha pratica de reconhecimento de golpes digitais\nCONCLUIDA EM  CODIGO DE CONFERENCIA\n20 de dezembro de 2026, às 09:05  POWF-WWCX\nFeita com os dados conferidos. Nao traz as notas por módulo.\nCertificado do ISCA: comprova a conclusao da trilha Academia ISCA.\nNão é certificação profissional de nenhuma\nempresa ou instituição.\nhttps://kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING/";
  const NORMAL = n => "M ISCA\no DETECTOR LOCAL DE PHISHING ©\n" + n + "\nTRILHA CONCLUIDA\nCertificado de conclusão — .\nAcademia ISCA\nCertificamos que\nJosé «a onceição\nconcluiu a trilha pratica de reconhecimento de golpes digitais\nMÓDULO 1 MÓDULO 2 MÓDULO 3\nE-mail 75% SMS e ligação 62,5% Redes, apps e Wi-Fi 75%\nConcluida em 2 de dezembro de 2026, as 08:01\nCódigo de conferência: POWF-WWCX\nhttps://kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING/";
  const TOP = "ISCA\nDETECTOR LOCAL DE PHISHING\nTop 1 da semana\nAcademia ISCA · 21 a 27 de dezembro de 2026\nNOTA FINAL\n100%\nCertificamos que\nCamila Rocha\nficou em 1º lugar no Top da semana da Academia ISCA\nParabéns pelo seu esforço!\nAgradecemos por você fazer parte do ISCA.";
  for (const [nome, h, quer] of [["2ª via", img(VIA), /2ª via.*77,6%.*boa nota/], ["70,8", img(NORMAL("70,8%")), /70,8%.*boa nota/], ["95,8", img(NORMAL("95,8%")), /95,8%.*nota otima/], ["100", img(NORMAL("100%")), /100%.*nota maxima/], ["Top 1", img(TOP), /primeiro lugar.*top 1 da semana.*100%/]]) {
    const t = texto(h).replace(/ª/g, "a"), q = new RegExp(quer.source.replace("ª", "a")); certo(q.test(t), `certificado ${nome}: ${t.slice(0, 200)}`);
    certo(/so pela foto eu nao sei/.test(t) && /data-go="conferir"/.test(h) && !/chance de phishing/.test(t), `certificado ${nome}: faltou mandar conferir`);
  }
  certo(!/Nota que eu li/.test(img(NORMAL("?? %"))), "inventou a nota que não leu");
  // O leitor troca letra do endereço do ISCA numa imagem pequena: não pode virar "imitação". Endereço parecido, mas de outro lugar, continua alerta
  for (const u of ["https://Kaio-zunarelii-tramario.github.io/DETECTOR-DE-PHISHING/", "https://kaio-zunarel1i-tramarlo.github.io/DETECTOR-DE-PHISHING/"]) certo(!/imita um certificado/.test(texto(img(NORMAL("90%") + "\n" + u, []))), "certificado verdadeiro acusado de imitação: " + u);
  for (const u of ["https://kaio-zunarelli-tramario.example/baixar", "https://isca-certificado-gratis.github.io/x"]) certo(/imita um certificado/.test(texto(img(NORMAL("90%") + "\n" + u, []))), "endereço de fora passou: " + u);
  for (const [t, qr] of [[NORMAL("90%") + "\nPague a taxa de R$ 29,90 para liberar", []], [NORMAL("90%") + "\nacesse https://isca-certificado.example/baixar", []], [NORMAL("90%"), ["https://golpe.example/x"]], ["Parabéns! Seu certificado da Academia ISCA está pronto. Clique no link para liberar: isca-certificados.top/ok informe seu CPF", []]]) {
    const h = texto(img(t, qr)); certo(/imita um certificado/.test(h) && /chance de phishing/.test(h) && !/essa imagem e um certificado/.test(h), "certificado falso passou: " + h.slice(0, 160)); }
  certo(!/ISCA/.test(img("Certificado de conclusão de curso\nUniversidade Modelo\nCertificamos que Maria concluiu o curso. Nota final 90%").split("trecho")[0].match(/^<p>.*?<\/p>/)[0].replace("próprio ISCA", "")), "certificado de outra escola virou do ISCA");
  for (const h of [img(VIA), img(TOP)]) for (const m of h.matchAll(/data-q="([^"]+)"/g)) { C.limpar(); certo(!/Não tenho certeza/.test(C.localAnswer(m[1], null)), `botão "${m[1]}" sem resposta`); }
  certo((() => { const i = Date.now(); img("a".repeat(60000)); img("1.".repeat(30000)); return Date.now() - i < 2000; })(), "texto comprido trava a leitura do certificado");
}
/* O mesmo certificado em inglês e em espanhol: o site pode estar em português e a pessoa receber um desses */
{
  const img = (t, qr) => { C.limpar(); return C.respImagem({ texto: t, qr: qr || [], ok: false, motivo: "isca", conf: 80 }); }, URL1 = "\nhttps://kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING/";
  const EN = n => "M ISCA\no LOCAL PHISHING DETECTOR ©\nFINAL SCORE\n" + n + "\nPATH COMPLETED\nCertificate of completion — .\nISCA Academy\nThis certifies that\nJosé «a onceição\ncompleted the hands-on learning path on spotting digital scams\nMODULE 1 MODULE 2 MODULE 3\nEmail 75% Texts and calls 62.5% Social, apps and Wi-Fi 75%\nCompleted on December 2, 2026 at 08:01\nVerification code: POWF-WWCX · with Lumi's tip\nISCA certificate: it confirms completion of the ISCA Academy learning path.\nIt is not a professional certification from any company or institution.\n100% local · nothing is saved" + URL1;
  const ES = n => "ISCA\nDETECTOR LOCAL DE PHISHING\nNOTA FINAL\n" + n + "\nRUTA COMPLETADA\nCertificado de finalización\nAcademia ISCA\nCertificamos que\nJosé «a onceição\ncompletó la ruta práctica para reconocer estafas digitales\nMÓDULO 1 MÓDULO 2 MÓDULO 3\nCorreo 75% SMS y llamadas 62,5% Redes, apps y Wi-Fi 75%\nCompletada el 2 de diciembre de 2026, a las 08:01\nCódigo de verificación: POWF-WWCX\nCertificado de ISCA: comprueba que se completó la ruta Academia ISCA.\nNo es una certificación profesional de ninguna empresa o institución.\n100% local · no se guarda nada" + URL1;
  const VIA_EN = "» LOCAL PHISHING DETECTOR   FINAL SCORE  o\no 77.6%\nCertificate of cornpletion o 1970 1\n. PATH COMPLETED ©\nISCA Academy\nThis certifles that\n‘Na Oouza\ncompleted the hands-on learning path on spotting digital scams\nCOMPLETED ON  VERIFICATION CODE\nDecember 20, 2026 at 09:05  POWF-WWCX\nSecond copy\nMade from the verified data. It doesn't include module scores." + URL1;
  const VIA_ES = "DETECTOR LOCAL DE PHISHING   NOTA FINAL\n77,6%\nCertificado de finalizacion\nRUTA COMPLETADA\nAcademia ISCA\nCertificamos que\n‘Na Oouza\ncompleto la ruta practica para reconocer estafas digitales\nCOMPLETADA EL  CODIGO DE VERIFICACION\n20 de diciembre de 2026, a las 09:05  POWF-WWCX\nDuplicado\nHecho con los datos verificados. No trae las notas por módulo." + URL1;
  for (const [nome, t, nota, dia, via] of [["en", EN("95.8%"), 95.8, "2026-12-02", false], ["en 100", EN("100%"), 100, "2026-12-02", false], ["es", ES("95,8%"), 95.8, "2026-12-02", false], ["es 70,8", ES("70,8%"), 70.8, "2026-12-02", false], ["en 2ª via", VIA_EN, 77.6, "2026-12-20", true], ["es 2ª via", VIA_ES, 77.6, "2026-12-20", true]]) {
    const r = C.certificadoNaImagem(t, []); certo(r && r !== "suspeito" && r.nota === nota && r.dia === dia && r.via === via && !r.top, "certificado " + nome + ": " + JSON.stringify(r));
    const h = texto(img(t)); certo(/essa imagem e (?:um|a 2)/.test(h) && /so pela foto eu nao sei/.test(h) && !/chance de phishing/.test(h), "certificado " + nome + ": " + h.slice(0, 160));
  }
  for (const m of ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"].map((m, i) => [m, i, ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"][i]])) {
    const dia = "2026-" + String(m[1] + 1).padStart(2, "0") + "-02"; for (const t of [EN("90%").replace("December", m[0]), ES("90%").replace("diciembre", m[2])]) certo((C.certificadoNaImagem(t, []) || {}).dia === dia, "mês " + m[0] + "/" + m[2] + ": " + (C.certificadoNaImagem(t, []) || {}).dia);
  }
  for (const T of [EN, ES]) { certo(!/Nota que eu li/.test(img(T("?? %"))), "inventou a nota que não leu (en/es)");
    for (const [x, qr] of [["\nacesse https://isca-certificado.example/baixar", []], ["\nhttps://kaio-zunarelli-tramario.example/get", []], ["", ["https://golpe.example/x"]], ["\nPay a $9.90 fee to release it", []], ["\nPaga la tasa con tu tarjeta para recibirlo", []], ["\nEnter your password", []], ["\nEscribe tu contraseña", []]]) certo(C.certificadoNaImagem(T("90%") + x, qr) === "suspeito", "certificado falso em outro idioma passou: " + x + qr); }
  for (const t of ["Congratulations! Your ISCA Academy certificate is ready. Click the link to release it: isca-certificates.top/ok", "¡Felicidades! Tu certificado de la Academia ISCA está listo. Haz clic para recibirlo: isca-certificados.top/ok y paga la tasa"]) certo(C.certificadoNaImagem(t, []) === "suspeito", "convite falso passou: " + t);
  for (const t of ["Certificate of completion\nModel University\nThis certifies that Mary completed the course. Final score 90%", "Certificado de finalización\nUniversidad Modelo\nCertificamos que María completó el curso. Nota final 90%", "Your package is on hold. Pay the fee: https://track.example/x"]) certo(C.certificadoNaImagem(t, []) === null, "virou certificado do ISCA: " + t);
}
// Perguntas que iam para o assunto errado (v156)
for (const [q, quer, nao] of [
  ["minha filha mandou mensagem de outro numero pedindo pix", "falso parente"], ["qual a diferença entre vishing e smishing", "liga.*mensagem curta"], ["o pix agendado garante que caiu?", "comprovante nao prova"],
  ["a policia federal ligou dizendo que tenho mandado de prisao", "falso policial"], ["o banco falou que nao pode fazer nada", "ouvidoria"], ["estao usando minha foto pra pedir dinheiro", "avise seus contatos"],
  ["quantas letras tem que ter a senha", "\\b12\\b"], ["como eu ganho o certificado", "academia"], ["como apareço no top da semana", "segunda a domingo"], ["tirei 80 na academia", "80%.*boa nota"], ["tirei 65 na academia", "70% ou mais"],
  ["como coloco o certificado no linkedin", "compartilhar no linkedin"], ["como sei se o certificado é verdadeiro", "conferir um certificado"], ["você lê foto?", "leio, sim"], ["minha tia pediu pra comprar um gift card e mandar o codigo", "nao mande o codigo"], ["meu chefe pediu pra comprar cartao presente e mandar o codigo", "bec"], ["o rh mandou um formulario do google pedindo cpf e conta bancaria", "confirme antes de preencher"], ["como instalo a extensão", "baixar e instalar"], ["o isca funciona no celular?", "funciona, sim"],
  ["recebi um certificado por email pedindo pra pagar taxa", "desconfie"], ["o certificado do site ta vencido", "cadeado"], ["minha academia cobrou mensalidade duas vezes", "", "trilha"], ["tirei 100 reais do banco", "", "nota maxima"], ["meu video ta estranho", "", "188"], ["to usando minha foto no perfil", "", "avise seus contatos"]
]) { C.limpar(); const t = texto(C.localAnswer(q, null)); certo(new RegExp(quer).test(t) && !(nao && t.includes(nao)), `"${q}" → ${t.slice(0, 140)}`); }
C.limpar(); C.localAnswer("cliquei num link sem querer", null); certo(!cartao(C.localAnswer("mas eu nao digitei nada", null)), "“mas eu não digitei nada” abriu o cartão de crise");
C.limpar(); C.localAnswer("me explica o golpe do falso parente", null); certo(/ligue para o numero antigo/.test(texto(C.localAnswer("como eu me protejo?", null))), "“como eu me protejo” perdeu o assunto");

console.log(falhas ? `seg-lumi-conversa: ${falhas} falha(s) em ${n} checagens.` : `seg-lumi-conversa: tudo certo (${n} checagens).`);
process.exit(falhas ? 1 : 0);
