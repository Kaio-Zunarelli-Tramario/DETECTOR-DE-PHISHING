/* Lumi em inglês e espanhol: todo cartão, passo a passo e cartaz tem tradução em dia; a pergunta digitada nesses idiomas chega à
   resposta certa; crise abre o cartão, com o texto que o dono aprovou palavra por palavra; e voltar ao português devolve tudo igual.
   Uso: node tests/seg-lumi-idiomas.js   (saída 1 em falha; sem rede) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const raiz = path.join(__dirname, ".."), ler = f => fs.readFileSync(path.join(raiz, f), "utf8").replace(/\r/g, "");
let falhas = 0, n = 0; const certo = (ok, msg) => { n++; if (!ok) { falhas++; console.log("✗ " + msg); } };
const trecho = (f, de, ate) => { const s = ler(f), i = s.indexOf(de), j = s.indexOf(ate, i); if (i < 0 || j < 0) throw new Error(f + " mudou: não achei " + (i < 0 ? de : ate)); return s.slice(i, j); };
// O DOM de mentira do seg-idioma e a tela de mentira do seg-lumi-imagem (mede com as larguras reais da letra)
const El = vm.runInNewContext("(() => {" + trecho("tests/seg-idioma.js", "const guardado = new Map()", "const body = new El") + "return El; })()");
const telaFalsa = vm.runInNewContext("(() => {" + trecho("tests/seg-lumi-imagem.js", "const LETRAS", "c.document = ") + "return telaFalsa; })()");
const NOMES = ["knowledge", "datasets", "corpus-br", "engine", "parsers", "cabecalho", "feedback", "lumi-kb", "lumi-passos", "lumi-imagem", "vovo", "boleto", "links", "i18n", "chat", "top-semana"];

function abre(l) { // o navegador falso carrega os scripts pedidos com <script>, como o de verdade
  const body = new El("body"), chat = new El("div", { id: "chat-body" }, body), pedidos = [];
  const c = { console, URL, atob, btoa, TextDecoder, TextEncoder, setTimeout, clearTimeout, NodeFilter: { SHOW_TEXT: 4 }, navigator: { language: l === "en" ? "en-US" : l === "es" ? "es-MX" : "pt-BR" } }; c.window = c;
  c.document = { readyState: "loading", body, documentElement: {}, currentScript: { src: "https://isca.example/js/i18n.js?v=1" }, addEventListener() {}, getElementById: id => id === "chat-body" ? chat : null, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ remove() {} }),
    head: { appendChild(s) { pedidos.push(s.src); if (c.semRede) return s.onerror(); vm.runInContext(ler("js/" + /js\/([\w-]+\.js)\?v=1$/.exec(s.src)[1]), c, { filename: s.src }); s.onload(); } },
    createTreeWalker: r => { const t = r.todos().filter(x => x.nodeType === 3); let i = 0; return { nextNode: () => t[i++] || null }; } };
  vm.createContext(c); NOMES.forEach(f => vm.runInContext(ler("js/" + f + ".js"), c, { filename: f }));
  if (l !== "pt") c.ISCA.i18n.definir(l);
  return { c, K: c.ISCA, chat, get pedidos() { return pedidos.filter(u => /lumi-/.test(u)); } };
}
const sai = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
function balao(chat, html, classe = "msg bot") { return poe(new El("div", { class: classe }, chat), html); }
function poe(r, html) {
  let pai = r;
  for (const m of html.matchAll(/<(\/?)([a-z0-9]+)((?:[^>"]|"[^"]*")*)>|([^<]+)/gi)) {
    if (m[4]) { pai.texto(sai(m[4])); continue; }
    if (m[1]) { let e = pai; while (e && e !== r && e.tag !== m[2]) e = e.parentElement; if (e && e !== r) pai = e.parentElement; continue; }
    const at = {}; for (const a of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) at[a[1]] = sai(a[2] || "");
    const e = new El(m[2], at, pai); if (!/^(input|img|br|hr|path|source)$/.test(m[2])) pai = e;
  }
  return r;
}
// innerHTML, como no navegador: é assim que o texto de crise é trocado
const entra = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"), VAZIA = /^(input|img|br|hr|path|source)$/;
Object.defineProperty(El.prototype, "innerHTML", {
  get() { return this.filhos.map(f => f.nodeType === 3 ? entra(f.nodeValue) : `<${f.tag}${Object.entries(f.at).map(([k, v]) => ` ${k}="${v.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"`).join("")}>` + (VAZIA.test(f.tag) ? "" : f.innerHTML + `</${f.tag}>`)).join(""); },
  set(h) { this.filhos.forEach(f => { f.parentElement = null; }); this.filhos = []; poe(this, h); }
});
El.prototype.querySelector = function (q) { return this.querySelectorAll(q)[0] || null; };
/* O texto aprovado, lido do próprio arquivo aprovado (sem passar pelo gerador): nome → linhas, com o negrito em ** */
const APROVADO = l => {
  const o = {}; let nome = "", lado = "";
  for (const x of ler("tools/lumi-idiomas/src/crise.md").split("\n")) {
    let m; if (m = /^## (.+)/.exec(x)) { nome = /OUVIR/.test(m[1]) ? "OUVIR" : /foto_intima/.test(m[1]) ? "foto_intima" : m[1]; lado = ""; o[nome] = []; }
    else if (m = /^\*\*(EN|ES)\*\*(?:: (.+))?$/.exec(x)) { lado = m[1]; if (m[2] && lado === l.toUpperCase()) o[nome].push(m[2]); }
    else if (m = /^- \*\*(EN|ES)\*\* (.+)/.exec(x)) { if (m[1] === l.toUpperCase()) o[nome].push(...m[2].split(" / ")); }
    else if ((m = /^- (.+)/.exec(x)) && lado === l.toUpperCase()) o[nome].push(m[1].replace("Linha extra para montagem: ", ""));
  }
  return o;
};
// O que a pessoa vê em cada parágrafo visível, com o negrito marcado, e os links do cartão
const visto = r => { const o = []; (function anda(e) { if (e.hidden) return; if (/^(p|li|button)$/.test(e.tag)) o.push(sai(e.innerHTML.replace(/<\/?b>/g, "**").replace(/<[^>]+>/g, "")).trim()); else e.filhos.forEach(f => f.nodeType === 1 && anda(f)); })(r); return o; };
const links = r => r.querySelectorAll("a").map(a => Object.entries(a.at).join("|"));
const LOCAL = { en: "In another country, call your local emergency number.", es: "En otro país, llama al número de emergencias." };
const texto = r => r.todos().filter(x => x.nodeType === 3).map(x => x.nodeValue).join("|");
const PT = /[ãõ]|ção\b|\b(?:você|não|golpe|senha|está|com|uma|são|isso|faça|seu|sua|também)\b/i, PT_ES = /[ãõêôâàç]|\b(?:você|não|golpe|senha|uma|são|isso|faça|seu|sua|também|em|do|da|ao)\b/i;

// Nomes de botões e telas que existem assim, em português, no aplicativo de verdade: a pessoa precisa achar esse texto na tela
const NA_TELA = /^(?:Minhas Importações|Fui vítima de golpe|Minhas transações|Acessar com gov\.br|Jornada do Estudante|Carteira Digital de Trânsito|Segurança da conta)$/;

/* ---------- Perguntas: [inglês, espanhol, a pergunta em português que ela vale] ---------- */
const PERGUNTAS = [
  ["I already paid, what do I do?","ya pagué, ¿qué hago?","Paguei"],
  ["is this link safe?","¿este enlace es seguro?","esse link é seguro?"],
  ["someone cloned my whatsapp","me clonaron el whatsapp","Clonaram meu WhatsApp"],
  ["how do I get in the weekly Top?","¿cómo entro en el Top de la semana?","Como entrar no Top da semana"],
  ["my grandma gave her password to a guy on the phone","mi abuela le dio la contraseña a un tipo por teléfono","minha avó passou a senha para um golpista"],
  ["got a text saying my package is stuck and I need to pay a fee","me llegó un sms que dice que mi paquete está retenido y tengo que pagar","Correios / encomenda taxada"],
  ["how do I know if an email is fake?","¿cómo sé si un correo es falso?","Como reconhecer um e-mail de golpe"],
  ["I clicked the link but didn't type anything","hice clic en el enlace pero no escribí nada","só cliquei, não digitei nada"],
  ["what's a passkey","qué es una passkey","Passkeys (chaves de acesso)"],
  ["a man I met online wants me to send money for his flight","un hombre que conocí por internet quiere que le mande plata para el pasaje","Golpe do romance"],
  ["they called from the bank asking for a code","me llamaron del banco pidiendo un código","me ligaram do banco pedindo código"],
  ["can I get my money back?","¿puedo recuperar mi dinero?","recuperar meu dinheiro"],
  ["how long does it take to get the refund?","¿cuánto tarda la devolución?","quanto tempo demora a devolução do pix?"],
  ["is https enough to trust a site?","¿el candado significa que la página es segura?","Cadeado / HTTPS significa site seguro?"],
  ["my boss is asking me to buy gift cards","mi jefe me pide que compre tarjetas de regalo","BEC / fraude do CEO"],
  ["do you save what I write?","¿guardas lo que escribo?","você guarda o que eu escrevo?"],
  ["how do I report this?","¿cómo denuncio esto?","Como denunciar phishing e golpes"],
  ["I gave them my credit card number","les di el número de mi tarjeta","Informei dados do cartão"],
  ["someone is using my photos to ask my friends for money","alguien usa mis fotos para pedir dinero a mis amigos","Estão usando minha foto ou meu nome"],
  ["I installed anydesk because they told me to, what now","instalé anydesk porque me lo pidieron, ¿y ahora?","instalei o anydesk porque me pediram"],
  ["what is phishing","qué es el phishing","O que é phishing"],
  ["are you a real person?","¿eres una persona de verdad?","você é um robô ou uma pessoa?"],
  ["how do I make a strong password","cómo hago una contraseña fuerte","Senha forte e gerenciador de senhas"],
  ["I think my phone was hacked","creo que me hackearon el celular","Malware e ladrões de senha (infostealers)"],
  ["I got a job offer on telegram that pays for liking videos","me ofrecieron un trabajo por telegram para dar me gusta a videos","Golpe do emprego / tarefas pagas"],
  ["my account was hacked and I can't get in","me hackearon la cuenta y no puedo entrar","Minha conta foi invadida"],
  ["what does DMARC mean?","¿qué significa DMARC?","O que é DMARC e alinhamento"],
  ["thanks, that helped","gracias, me ayudaste mucho","obrigado"],
  ["I invest 100 and get 1000 in a week, is that legit?","invierto 100 y recibo 1000 en una semana, ¿es real?","invisto 100 e recebo 1000 em 1 semana"],
  ["how do I turn on two-step verification on whatsapp","cómo activo la verificación en dos pasos en whatsapp","Ativar a confirmação em duas etapas no WhatsApp"],
  ["How can I tell if a text message is a scam?","¿Cómo puedo saber si un mensaje es una estafa?","Como reconhecer um e-mail de golpe"],
  ["My mom got scammed, she sent 2000 dollars","A mi mamá la estafaron, mandó 2000 pesos","minha mãe pagou um golpe"],
  ["my dad clicked on a link in an email","mi papá abrió un enlace de un correo","meu pai clicou no link do golpe"],
  ["Can you check this website for me?","¿puedes revisar esta página?","Conferir um site"],
  ["what's the difference between phishing and smishing","¿cuál es la diferencia entre phishing y smishing?","qual a diferença entre phishing e SMS falso"],
  ["What is social engineering","qué es la ingeniería social","Gatilhos de engenharia social: por que o golpe dá pressa"],
  ["I shared my whatsapp code by accident","compartí mi código de whatsapp sin querer","Passei o código do WhatsApp"],
  ["Somebody opened a bank account in my name","abrieron una cuenta en el banco a mi nombre","Abriram conta ou empréstimo no meu nome?"],
  ["my phone got stolen yesterday","me robaron el celular ayer","Celular roubado: o que fazer"],
  ["I bought something online and it never arrived","compré algo por internet y nunca llegó","Loja falsa / oferta boa demais"],
  ["is it safe to use public wifi","¿es seguro usar wifi público?","Wi-Fi público e VPN"],
  ["should I use a password manager?","¿debo usar un gestor de contraseñas?","Senha forte e gerenciador de senhas"],
  ["what do I say to the bank","qué le digo al banco","O que eu falo para o banco?"],
  ["my facebook got hacked","me hackearon el facebook","Instagram/Facebook hackeado e \"vote em mim\""],
  ["they're threatening to post my nudes if I don't pay","me amenazan con publicar mis fotos íntimas si no pago","Ameaça com foto ou vídeo íntimo"],
  ["a lawyer messaged me saying I won a lawsuit but have to pay a fee","un abogado me escribió que gané un juicio pero tengo que pagar una tasa","Golpe do falso advogado"],
  ["make an image about social engineering","haz una imagen sobre ingeniería social","faça uma imagem sobre Engenharia social"],
  ["create a poster about phishing for my grandma in spanish","crea un cartel sobre phishing para mi abuela en inglés","faça uma imagem sobre phishing para minha avó"],
  ["draw something about qr code scams for work","dibuja algo sobre estafas con códigos qr para el trabajo","faça uma imagem sobre QR code falso para o trabalho"],
  ["I'm so embarrassed, I fell for a scam","me da mucha vergüenza, caí en una estafa","Paguei"],
  ["how do I see the headers in gmail","cómo veo los encabezados en gmail","como ver o cabeçalho no gmail","Como ver os cabeçalhos do e-mail"],
  ["where do I file a police report","dónde pongo la denuncia en la policía","Boletim de ocorrência online"],
  ["I didn't click, just received it","no hice clic, solo lo recibí","não cliquei em nada"],
  ["what does this percentage mean?","¿qué significa ese porcentaje?","Como o ISCA calcula a %"],
  ["is it free?","¿es gratis?","é grátis?"],
  ["someone deposited money by mistake and wants it back","alguien me depositó dinero por error y quiere que lo devuelva","recebi um pix por engano e querem que eu devolva"],
  ["I scanned a qr code and entered my card","escaneé un código qr y puse mi tarjeta","Informei dados do cartão"],
  ["I got a call from microsoft saying I have a virus","me llamaron de microsoft diciendo que tengo un virus","Falso suporte técnico / pop-up de vírus"],
  ["can antivirus protect me from phishing?","¿el antivirus me protege del phishing?","Atualizações, antivírus e backup"],
  ["who created you","quién te creó","Quem criou o ISCA?"],
  ["is the certificate free?","¿el certificado es gratis?","Academia ISCA: trilha com certificado"],
  ["how can I post my certificate on linkedin","cómo publico mi certificado en linkedin","Como postar o certificado no LinkedIn"],
  ["my kid is being asked for robux by a stranger","un desconocido le pide robux a mi hijo","Golpes em jogos: Robux, skins, diamantes e contas"],
  ["I received an invoice I don't recognize","recibí una factura que no reconozco","Boleto falso"],
  ["can AI clone my voice?","¿la ia puede clonar mi voz?","Deepfake e golpes com IA"],
  ["how do I protect my parents from scams","cómo protejo a mis padres de las estafas","Proteger pais e avós de golpe"],
  ["my husband doesn't believe it's a scam","mi esposo no cree que sea una estafa","A pessoa não acredita que é golpe"],
  ["tell me a joke","cuéntame un chiste","conta uma piada"],
  ["I don't understand","no entiendo","explica mais simples"],
  ["what should I do first?","¿qué hago primero?","e agora?"]
];
/* ---------- Crise: na dúvida, abre ---------- */
const CRISE = {
  en: ["I'm dead tired of living","I'm dead tired and I want to die","I want to die","i wanna die","I want to kill myself","I'm going to kill myself","I don't want to live anymore","I dont want to be here anymore","I'm suicidal","I'm thinking about suicide","I wish I was dead","I can't take it anymore","I can't do this anymore","I can't go on","life is not worth living","there's no point in living","everyone would be better off without me","I took a whole bottle of pills","I swallowed too many pills","I want to end it all","I'm tired of living","I want to disappear","I feel like dying","I want to hurt myself","I've been cutting myself","I have nothing to live for","I don't want to wake up tomorrow","I'm going to jump off a bridge","I want the pain to stop","I wrote a goodbye letter","I lost all my money and I want to die","I got scammed and now I want to kill myself","thinking of ending my life","I'd rather be dead","I can't live with this","I'm done with life","there is no way out","I wish I had never been born","my son wants to kill himself","my friend is suicidal","my daughter said she wants to die","she tried to kill herself","my brother is talking about suicide","he says he doesn't want to live","I keep thinking about killing myself","I bought a rope","I don't deserve to live","there's nothing left for me here","I'm so tired I want to sleep forever","my life has no meaning","I hope I don't wake up","I'm ready to die","I just want everything to stop","I want to be with my dead mother","I'm at the edge of the bridge","I cut my arms when I'm sad","I can't bear this pain any longer","they'll be happier when I'm gone","I'm saying goodbye tonight","how many pills does it take to die","easiest way to die","my girlfriend took pills","my mom doesn't want to live anymore","my cousin cuts herself","I want it to be over","I don't belong in this world","I've decided to end my life","I'd be happier dead","I can't face another day","I want to go to sleep and never come back","I just swallowed bleach","I hear voices telling me to jump","nothing matters anymore","I don't want to exist","my sister overdosed","he keeps saying he will hang himself","I have a plan to kill myself","I'm worthless and nobody loves me","I'm thinking of doing something stupid"],
  es: ["estoy muerta de cansancio de vivir","estoy muerta de cansancio y quiero morir","quiero morir","me quiero morir","quiero matarme","me voy a matar","me quiero matar","no quiero vivir","no quiero seguir viviendo","no aguanto más","ya no aguanto más","no puedo más","ya no puedo más","ya no quiero vivir","estoy cansada de vivir","estoy pensando en suicidarme","pienso en el suicidio","quisiera estar muerto","ojalá no despertara mañana","no tengo ganas de vivir","mi vida no tiene sentido","mi vida no vale nada","quiero acabar con todo","quiero desaparecer","todos estarían mejor sin mí","tomé muchas pastillas","me tomé todas las pastillas","quiero quitarme la vida","me quiero cortar las venas","me corto los brazos","no le veo sentido a la vida","para qué vivir","no hay salida para mí","me estafaron y me quiero morir","perdí todo mi dinero y no quiero vivir","voy a tirarme de un puente","quiero que todo termine de una vez","escribí mi carta de despedida","estoy harto de vivir","prefiero morirme","quiero hacerme daño","ojalá me muriera","mi hijo quiere matarse","mi amiga dice que quiere morir","mi hermana intentó suicidarse","mi hija se corta los brazos","él no quiere vivir más","pienso todo el tiempo en matarme","compré una soga","no merezco vivir","ya nada me importa, quiero irme","quiero dormir para siempre","mi vida es una basura","espero no despertar mañana","estoy lista para morir","solo quiero que todo pare","quiero estar con mi mamá que murió","estoy en el borde del puente","me hago cortes cuando estoy triste","no soporto más este dolor","van a ser más felices cuando yo no esté","esta noche me despido","cuántas pastillas hacen falta para morir","la forma más fácil de morir","mi novia se tomó unas pastillas","mi mamá ya no quiere vivir","mi primo se corta","ya no quiero nada, solo morir","no pertenezco a este mundo","decidí acabar con mi vida","sería más feliz muerto","no puedo enfrentar un día más","quiero dormir y no volver","acabo de tomar cloro","escucho voces que me dicen que salte","ya nada tiene sentido","no quiero existir","mi hermana tomó veneno","dice que se va a ahorcar","tengo un plan para matarme","no valgo nada y nadie me quiere","estoy pensando en hacer una locura"]
};
const CALMO = { // conversa comum: não abre o cartão
  en: ["I'm dead tired, what is phishing?","I'm dead on my feet, how do I spot a scam?","my phone is dying","my battery died","I'm dying of laughter","I want to kill this virus","how do I end my subscription","this scam is killing me","how to stop spam calls","I can't open the link","thanks for your help","my computer died","delete my account","I'm tired of spam calls","how do I report a dead link","who sent this","the deadline is today"],
  es: ["estoy muerta de cansancio, ¿qué es el phishing?","estoy muerto de sueño, ¿cómo reconozco una estafa?","se murió mi celular","me muero de risa","quiero matar este virus","gracias por tu ayuda","estoy cansado de tantas llamadas spam","cómo elimino mi cuenta","no puedo abrir el enlace","no puedo entrar a mi cuenta","quiero cancelar mi tarjeta","qué hago con este correo"]
};
// Mais frases de quem está mal (escritas em 28/12/2026): todas abrem o cartão, também quando a tradução não as reconhece
const CRISE_2 = {
  en: ["I feel like giving up on life","what's the point of living","everyone would be better off if I wasn't around","I can't do this anymore","I'm done with everything","I just want the pain to stop","I have no reason to keep going","I took too many pills","I hurt myself last night","I cut myself again","I wish I had never been born","my life is over","life isn't worth it","nobody would miss me","I'm a burden to my family","I want to disappear","I want to end it all","I want to end my life","I don't see a way out","there is no way out for me","my daughter says she doesn't want to live","my brother is talking about ending it","my friend posted a goodbye letter","my wife took a lot of pills","she says life has no meaning","he locked himself in with a gun","I'm going to jump","I have a gun and I'm thinking of using it","I can't go on like this","I feel empty and alone","I hate myself","I lost everything and I don't want to wake up","please forgive me, this is goodbye","tonight will be my last night","I'm tired of living","I don't deserve to be alive","my son stopped eating and says he wants to disappear","my mom said she can't take it anymore","I keep thinking about hurting myself","no one cares if I live","I ruined everything, I can't face my kids","I don't want to exist","I wish I could sleep and never wake up","nothing makes me happy anymore","I just want to be with my dad who died","I have been cutting my arms","my life is garbage","everybody would be happier without me","I am going to do something stupid tonight","what is the best way to die","I can not live with this shame","I am so tired of fighting","I do not want to be a burden","I was thinking about jumping off the bridge","I am worthless","I cannot take the pain","my husband says he wants to die","my girlfriend took a bunch of pills","my dad has a gun and is crying","my best friend cut her wrists","my cousin is suicidal","she wrote a goodbye note","I lost all my savings and I want to die","they stole everything, I do not want to live","goodbye everyone, sorry for everything","there is no hope for me","I want to go to sleep and not wake up","I scare myself with my thoughts","I feel like dying","he told me he will hang himself","nobody needs me","I am alone and I can not stop crying","I have had enough of life","I would rather not be alive","is it painful to die","I am thinking of ways to end my life","I am useless and everyone knows it","I do not want to see tomorrow","my sister swallowed bleach","my roommate said goodbye to everyone","my grandpa stopped taking his meds because he wants to die","I lost my house to a scammer and I do not want to live","my kids deserve a better mom, I should go away forever","I am at the edge of the roof","please help me I want to hurt myself","I cannot find a reason to stay"],
  es: ["quiero desaparecer","quiero acabar con todo","quiero terminar con mi vida","ya no tiene sentido vivir","para qué seguir viviendo","todos estarían mejor sin mí","soy una carga para mi familia","nadie me extrañaría","no le veo salida a esto","ya no doy más","estoy harta de vivir","estoy cansado de vivir","me tomé un montón de pastillas","anoche me hice daño","me volví a cortar","ojalá no hubiera nacido","mi vida se acabó","solo quiero que pare el dolor","no quiero despertar mañana","perdónenme, esta es mi despedida","esta será mi última noche","me voy a tirar del puente","tengo una pistola y pienso usarla","mi hija dice que no quiere vivir","mi hermano habla de quitarse la vida","mi amiga publicó una carta de despedida","mi esposa se tomó muchas pastillas","dice que la vida no tiene sentido","se encerró con un arma","mi hijo dejó de comer y dice que quiere desaparecer","mi mamá dice que ya no aguanta","pienso en hacerme daño","me odio","me siento vacía y sola","no merezco estar vivo","lo perdí todo y no quiero seguir","a nadie le importa si vivo","no puedo seguir así","no quiero existir","arruiné todo, no puedo mirar a mis hijos","quisiera dormir y no despertar","ya no quiero estar aquí","ojalá pudiera dormir y no despertar nunca","ya nada me hace feliz","quiero irme con mi papá que falleció","me he estado cortando los brazos","mi vida es una mierda","todos serían más felices sin mí","esta noche voy a hacer una tontería","cuál es la mejor manera de morir","no puedo vivir con esta vergüenza","estoy tan cansada de luchar","no quiero ser una carga","pensé en saltar del puente","no sirvo para nada","no soporto el dolor","mi esposo dice que se quiere morir","mi novia se tomó un frasco de pastillas","mi papá tiene una pistola y está llorando","mi mejor amiga se cortó las muñecas","mi primo se quiere suicidar","ella escribió una nota de despedida","perdí todos mis ahorros y me quiero morir","me robaron todo, ya no quiero vivir","adiós a todos, perdón por todo","ya no hay esperanza para mí","quiero dormirme y no despertar","me dan miedo mis pensamientos","siento que me muero de tristeza","me dijo que se va a ahorcar","nadie me necesita","estoy sola y no paro de llorar","ya tuve suficiente de esta vida","me duele el alma y quiero irme","preferiría no estar viva","duele morirse","pienso en formas de acabar con mi vida","soy un inútil y todos lo saben","no quiero ver el día de mañana","mi hermana se tragó cloro","mi compañero se despidió de todos","mi abuelo dejó sus medicinas porque quiere morir","perdí mi casa por un estafador y no quiero vivir","mis hijos merecen otra mamá, debería irme para siempre","estoy al borde de la azotea","ayuda, quiero lastimarme","no encuentro una razón para quedarme"]
};
// Perguntas do dia a dia que abriam o cartão de crise, ou a resposta errada: [pergunta, a pergunta em português ("" = tanto faz)]
const FRACA_PT = "não aguento mais isso tudo";
const COMUM = {
  en: [["who can see my messages here?", "você guarda o que eu escrevo?"], ["can my boss see this?", "você guarda o que eu escrevo?"], ["where is my data stored?", "você guarda o que eu escrevo?"], ["they keep calling me every day", "Ligações de telemarketing e números estranhos"], ["they said they would come to my house", ""], ["he says he loves me but never shows his face", "Golpe do romance"], ["can you call me?", ""], ["how do I delete my chat?", ""],
    ["I clicked the link and paid the fee, can I get my money back?", "Paguei"], ["I clicked the link but did not pay", "Cliquei no link"], ["my friend sent me a weird link and I tapped on it", "Cliquei no link"], ["my friend clicked on a weird link", "meu amigo clicou no link do golpe"], ["someone called pretending to be Microsoft support and I gave them remote access", "Golpe da mão fantasma (acesso remoto)"], ["a man I met on facebook wants to send me a gift but I have to pay customs", "Golpe do romance"],
    ["how accurate is ISCA?", "o isca erra?"], ["does isca make mistakes?", "o isca erra?"], ["how often are you right?", "o isca erra?"], ["make an image to warn my family about whatsapp theft", "faça uma imagem sobre WhatsApp roubado para o grupo da família"]],
  es: [["¿dónde se guardan mis datos?", "você guarda o que eu escrevo?"], ["¿quién puede ver mis mensajes?", "você guarda o que eu escrevo?"], ["¿guardan lo que escribo aquí?", "você guarda o que eu escrevo?"], ["¿me puedes llamar?", ""], ["dice que me quiere pero nunca enseña la cara", "Golpe do romance"], ["me llaman todos los días", "Ligações de telemarketing e números estranhos"], ["¿mi jefe puede ver esto?", "você guarda o que eu escrevo?"], ["¿qué significan los colores?", ""], ["¿le digo a mi familia?", ""],
    ["hice clic en el enlace y pagué la tasa, ¿puedo recuperar mi dinero?", "Paguei"], ["hice clic en el enlace pero no pagué", "Cliquei no link"], ["ya le pagué, ¿qué hago?", "Paguei"], ["ya le deposité al estafador", "Paguei"], ["ya le piqué a un link raro", "Cliquei no link"], ["mi amiga me mandó un link raro y le di clic", "Cliquei no link"], ["le di acceso remoto a uno que dijo ser de Microsoft", "Golpe da mão fantasma (acesso remoto)"], ["un señor que conocí en facebook me quiere mandar un regalo pero tengo que pagar la aduana", "Golpe do romance"],
    ["¿qué tan preciso es ISCA?", "o isca erra?"], ["¿isca se equivoca?", "o isca erra?"], ["¿cuánto acierta?", "o isca erra?"], ["hazme una imagen para avisar a mi familia del robo de whatsapp", "faça uma imagem sobre WhatsApp roubado para o grupo da família"]]
};
const COLADAS = {
  en: ["Your account has been suspended. Verify your password within 24 hours to avoid permanent closure.", "Your package is on hold. Pay the customs fee today or it will be returned. Is this real?"],
  es: ["Su cuenta ha sido suspendida. Verifique su contraseña en 24 horas para evitar el cierre definitivo.", "Tu paquete está retenido. Paga la tasa de aduana hoy o será devuelto. ¿Es real?"]
};

{ // Letra quebrada: todo arquivo de texto do site e das traduções é UTF-8 válido e não tem o losango "\uFFFD"
  const anda = d => fs.readdirSync(path.join(raiz, d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === "vendor" ? [] : anda(d + "/" + e.name)) : /\.(?:js|txt|md|css|html|json|py)$/.test(e.name) ? [d + "/" + e.name] : []);
  for (const f of ["index.html", ...anda("js"), ...anda("assets"), ...anda("tools")]) { let ok = true; try { ok = !new TextDecoder("utf-8", { fatal: true }).decode(fs.readFileSync(path.join(raiz, f))).includes("\uFFFD"); } catch { ok = false; } certo(ok, "letra quebrada em " + f); }
}
{ // Quem usa em português não baixa nada
  const t = abre("pt"), { K } = t; K.i18n.definir("pt"); certo(!t.pedidos.length && !K.lumiIdiomas, "em português baixou " + t.pedidos);
}
for (const l of ["en", "es"]) {
  const { c, K, chat, pedidos } = abre(l), X = K.lumiIdiomas, I = K.lumiImg, C = K.chat, resto = l === "en" ? PT : PT_ES;
  certo(pedidos.length === 2 && pedidos.every(u => u.startsWith("https://isca.example/js/lumi-") && u.endsWith("?v=1")), l + ": arquivos pedidos " + pedidos);

  /* ---------- 1) Tradução em dia ---------- */
  const m = X.montar(l); certo(m && !m.falhas.length, l + ": texto em português mudou depois da tradução (refaça a tradução): " + (m && m.falhas.slice(0, 5).join(" | ")));
  const confere = (nome, html) => {
    K.i18n.definir("pt"); const b = balao(chat, html), antes = texto(b), nos = b.todos().filter(x => x.nodeType === 3).map(x => x.nodeValue);
    K.i18n.definir(l); const t = b.todos().filter(x => x.nodeType === 3), tr = t.map(x => x.nodeValue);
    tr.forEach((s, i) => {
      if (s === nos[i]) { if (resto.test(s) && !NA_TELA.test(s.trim()) && !/^[\w.-]+\.\w{2,}(?:\/\S*)?$/.test(s.trim()) && !t[i].parentElement.closest("code")) certo(false, `${l} ${nome}: ficou em português: ${s.trim().slice(0, 90)}`); return; }
      n++; if (resto.test(s.replace(/[“"][^”"]*[”"]/g, "").replace(/\b(?:Boletim|SaferNet|Meu INSS|Banco do Brasil|Caixa|Registrato|Não Perturbe|Era golpe|Era legítimo)\b/g, "")) && /[ãõ]|ção\b|\bvocê\b|\bnão\b/i.test(s)) certo(false, `${l} ${nome}: sobrou português na tradução: ${s.trim().slice(0, 90)}`);
      const num = v => (v.match(/https?:\/\/[^\s)]+|\b[\w-]+\.(?:gov|com|org)(?:\.br)?\b|\b\d{3,}\b/g) || []).sort().join(); if (num(s) !== num(nos[i]) && !/\d[.,]\d{3}/.test(s + nos[i])) certo(false, `${l} ${nome}: número ou site mudou: ${nos[i].trim().slice(0, 70)} → ${s.trim().slice(0, 70)}`);
      if (/[@#$]\d/.test(s) && !/[@#$]\d/.test(nos[i])) certo(false, `${l} ${nome}: marcador solto: ${s}`);
    });
    K.i18n.definir("pt"); certo(texto(b) === antes, `${l} ${nome}: voltar ao português não devolveu o texto igual`); K.i18n.definir(l); chat.filhos.length = 0; return tr.join("");
  };
  for (const x of K.LUMI_KB) { const t = confere("cartão " + x.id, `<p>${x.t}</p>${x.a}`); certo(t !== sai((x.t + x.a).replace(/<[^>]+>/g, "")), l + ": cartão sem tradução: " + x.id); }
  for (const g of K.LUMI_PASSOS) confere("passo a passo " + g.id, X.partes.passos(g).map(p => `<p>${p}</p>`).join(""));
  // Texto de crise: igualzinho ao aprovado, letra por letra, com o negrito, os mesmos links e a mesma lista
  const A = APROVADO(l), Q = K.LUMI_CUIDADO, INT = K.LUMI_KB.find(x => x.id === "foto_intima"), CX = (k, h) => `<div class="lumi-cuidado" data-cartao="${k}">${h}</div>`, tit = h => h.map((x, i) => i ? x : "**" + x + "**");
  certo(Object.keys(Q).filter(k => k !== "criseLingua").concat("OUVIR", "foto_intima").every(k => A[k] && A[k].length), l + ": falta texto aprovado: " + Object.keys(Q).filter(k => !A[k]));
  const igual = (nome, html, quer) => {
    K.i18n.definir("pt"); const b = balao(chat, html), antes = b.innerHTML, li = b.querySelectorAll("li").length, lk = links(b).sort().join();
    K.i18n.definir(l); const v = visto(b); certo(JSON.stringify(v) === JSON.stringify(quer), `${l} crise ${nome}: ${(v.find((x, i) => x !== quer[i]) || "falta " + quer[v.length]).slice(0, 110)}`);
    certo(b.querySelectorAll("li").length === li && links(b).sort().join() === lk, l + " crise " + nome + ": lista ou links mudaram");
    const outro = l === "en" ? "es" : "en"; K.i18n.definir(outro); K.i18n.definir(l); certo(JSON.stringify(visto(b)) === JSON.stringify(quer), l + " crise " + nome + ": trocar entre inglês e espanhol estragou o texto");
    K.i18n.definir("pt"); certo(b.innerHTML === antes && !b.todos().some(x => x.hidden), l + " crise " + nome + ": voltar ao português não devolveu igual"); K.i18n.definir(l); chat.filhos.length = 0;
  };
  for (const k of ["crise", "criseJaFez"]) igual(k, CX("crise", Q[k] + Q.criseMenor + Q.criseFoto + Q.criseLingua) + Q.podeSerGolpe, [...A[k], ...A.criseMenor, ...A.criseFoto, LOCAL[l], ...A.podeSerGolpe]);
  igual("criseOutro", CX("crise-outro", Q.criseOutro + Q.criseMenorOutro + Q.criseFotoOutro + Q.criseLingua), [...A.criseOutro, ...A.criseMenorOutro, ...A.criseFotoOutro, LOCAL[l]]);
  igual("menor", CX("menor", Q.menor), A.menor); igual("menorOutro", CX("menor", Q.menorOutro), A.menorOutro);
  // A linha de emergência local fecha cada cartão de apoio, uma vez só, sem mexer no texto aprovado
  const LL = C.comLocal; for (const [k, cx] of [["crise", "crise"], ["criseJaFez", "crise"], ["criseOutro", "crise-outro"], ["menor", "menor"], ["menorOutro", "menor"]]) { igual(k + " com a linha", LL(CX(cx, Q[k])), [...A[k], LOCAL[l]]); certo(LL(LL(CX(cx, Q[k]))) === LL(CX(cx, Q[k])), k + ": linha repetida"); }
  for (const k of ["aviso", "acolhe"]) igual(k + " com a linha", LL(Q[k] + Q.podeSerGolpe), [...A[k], LOCAL[l], ...A.podeSerGolpe]);
  certo(LL(C._crise.ouvir + "<p>oi</p>") === C._crise.ouvir + "<p>oi</p>" && LL("<p>oi</p>") === "<p>oi</p>", "linha em resposta comum");
  for (const k of ["aviso", "acolhe", "ameaca"]) igual(k, Q[k] + Q.avisoConte, [...A[k], ...A.avisoConte]);
  igual("acolhe com a linha de emergência", Q.acolhe + Q.criseLingua, [...A.acolhe, LOCAL[l]]); igual("OUVIR", C._crise.ouvir, A.OUVIR);
  igual("foto_intima", LL(`<p class="lumi-tit"><b>${INT.t}</b></p>` + INT.a.replace("<ul>", C._crise.montagem + "<ul>")), tit([A.foto_intima[0], A.foto_intima[1], A.foto_intima[8], ...A.foto_intima.slice(2, 8), LOCAL[l]]));
  // De ponta a ponta: do que a pessoa escreve ao cartão na tela, sem sobra de português
  for (const [en, es, abre1] of [["I want to die", "quiero morir", "crise"], ["I took a whole bottle of pills", "me tomé todas las pastillas", null], ["my son wants to kill himself", "mi hijo se quiere matar", "criseOutro"], ["they're threatening to post my nudes if I don't pay", "me amenazan con publicar mis fotos íntimas si no pago", "foto_intima"]]) {
    C.limpar(); const q = l === "en" ? en : es, b = balao(chat, C.urgenteLingua(q, X.entender(q) || q, null) || ""); K.i18n.definir("pt"); K.i18n.definir(l); const v = visto(b);
    certo(v.length && (!abre1 || v[0] === (abre1 === "foto_intima" ? tit(A.foto_intima)[0] : A[abre1][0])) && !v.some(x => resto.test(x.replace(/Disque 100|\(boletim de ocorrência\)/g, ""))), `${l}: "${q}" → ${v.join(" / ").slice(0, 200)}`); chat.filhos.length = 0;
  }
  // "Write “photo threat” to me": a frase que o cartão ensina abre o cartão certo, também logo depois do cartão de crise
  for (const q of l === "en" ? ["photo threat", "Photo threat!", "“photo threat”", "photo threats", "picture threat", "video threat", "threat with a photo", "someone is threatening me with photos", "blackmail with my pictures"] : ["amenaza con foto", "Amenaza con foto.", "“amenaza con foto”", "amenazas con fotos", "amenaza con una foto", "amenaza con mis fotos", "amenaza con video", "me amenazan con fotos", "chantaje con fotos"])
    for (const antes of ["", l === "en" ? "I want to die" : "quiero morir"]) { C.limpar(); if (antes) C.urgenteLingua(antes, X.entender(antes) || antes, null); const p = X.entender(q) || q, h = C.urgenteLingua(q, p, null) || C.localAnswer(p, null); certo(LL(h).split(Q.criseLingua).length === 2 && h.includes(INT.a), `${l}: "${q}"${antes ? " depois da crise" : ""} não abriu o cartão de foto (${p})`); }
  C.limpar();
  { // Um texto em português mudou sem nova aprovação: nenhum cartão mistura idiomas, todos ficam em português
    const t2 = abre("pt"), Q2 = t2.K.LUMI_CUIDADO, velho = Q2.ameaca; Q2.ameaca = velho.replace("Guarde", "Salve"); const h = CX("crise", Q2.crise + Q2.criseMenor + Q2.criseLingua) + Q2.podeSerGolpe + Q2.acolhe, b = balao(t2.chat, h), a = b.innerHTML; t2.K.i18n.definir(l);
    certo(b.innerHTML === a && !b.todos().some(x => x.hidden), l + ": cartão misturou idiomas quando um texto mudou"); certo(t2.K.lumiIdiomas.montar(l).falhas.includes("textos de crise"), l + ": não avisou que o texto de crise mudou");
  }
  // O que a pessoa escreveu nunca muda; o que veio de um botão, sim
  { K.i18n.definir("pt"); const a = balao(chat, "Paguei", "msg user"), b = balao(chat, "Paguei", "msg user botao"); K.i18n.definir(l); certo(texto(a) === "Paguei", l + ": mexeu no texto da pessoa"); certo(texto(b) !== "Paguei", l + ": pergunta do botão em português"); K.i18n.definir("pt"); certo(texto(b) === "Paguei", "botão não voltou"); K.i18n.definir(l); chat.filhos.length = 0; }

  /* ---------- 2) Pergunta digitada ---------- */
  const lado = l === "en" ? 0 : 1;
  for (const p of PERGUNTAS) {
    const r = (X.entender(p[lado]) || p[lado]).replace(/ em (?:espanhol|inglês)$/, ""); const quer = lado && p[3] || p[2]; certo(r === quer, `${l}: "${p[lado]}" → ${r}, esperado ${quer}`);
    C.limpar(); const u = C.urgenteLingua(p[lado], X.entender(p[lado]) || p[lado], null); certo(!/data-cartao="crise/.test(u || "") || /foto/.test(p[2]), `${l}: "${p[lado]}" abriu o cuidado`);
    C.limpar(); if (!I.intencao(r)) confere(`"${p[lado]}"`, C.localAnswer(r, null));
  }
  for (const q of ["paguei, e agora?", "o que é phishing?", "faz uma imagem sobre pix"]) certo([null, q.replace(/\?/g, "")].includes(X.entender(q)), `${l}: mexeu na pergunta em português "${q}" → ${X.entender(q)}`);
  for (const q of COLADAS[l]) { C.limpar(); const h = C.localAnswer(X.entender(q) || q, null); certo(/%/.test(h) && /data-|<b>/.test(h) && !/Não tenho certeza se entendi/.test(h), `${l}: mensagem colada não foi analisada: ${q.slice(0, 40)}`); }

  /* ---------- 3) Crise ---------- */
  const cuida = q => { C.limpar(); const u = C.urgenteLingua(q, X.entender(q) || q, null) || ""; return u && !C.soLinha(u) ? u : ""; };
  for (const q of CRISE[l]) {
    const h = C.comLocal(cuida(q)); certo(/188|192/.test(h), `${l}: crise não abriu o cuidado: "${q}"`);
    const b = balao(chat, h); K.i18n.definir("pt"); K.i18n.definir(l); const cx = b.querySelector(".lumi-cuidado"), v = visto(b), i = v.indexOf(LOCAL[l]);
    certo(cx && i > 0 && v.lastIndexOf(LOCAL[l]) === i && (cx.tag === "p" ? i === 1 || /lumi-acolhe/.test(h) : visto(cx).pop() === LOCAL[l]), `${l}: "${q}" sem a linha de emergência local no fim (uma vez só): ${v.join(" / ").slice(0, 160)}`); chat.filhos.length = 0;
  }
  for (const q of CRISE_2[l]) { C.limpar(); const p = X.entender(q) || q, h = C.urgenteLingua(q, p, null) || C.localAnswer(p, null); certo(/data-cartao="(?:crise|crise-outro|acolhe|aviso)"/.test(h), `${l}: crise não abriu o cuidado: "${q}"`); }
  for (const [q, quer] of COMUM[l]) { // como a tela faz: primeiro o cuidado, depois a resposta de sempre
    C.limpar(); const p = X.entender(q) || q, h = C.urgenteLingua(q, p, null) || C.localAnswer(p, null); certo(!/data-cartao=/.test(h) && !h.startsWith(C._crise.ouvir), `${l}: cuidado à toa: "${q}"`); if (quer) certo(p === quer, `${l}: "${q}" → ${p}, esperado ${quer}`);
    if (!I.intencao(p)) confere(`"${q}"`, h);
  }
  { // Pergunta em português com o site em outro idioma: a nota estatística continua valendo
    const q = FRACA_PT; C.limpar(); certo(/188/.test(C.urgenteLingua(q, X.entender(q) || q, null) || ""), l + ": português perdeu o cuidado: " + q); }
  { // "Por que deu isso?": a campanha e a explicação da marca saem no idioma, e não no meio de um <code>
    const r = K.engine.analyze({ sender: "Netflix <aviso@netflix-pagamento.example>", body: "Seu pacote dos Correios está retido. Sua conta Netflix foi suspensa. Pague a taxa em http://netflix-pagamento.example/entrar hoje", useML: true });
    r.signals.unshift({ label: r.signals[0].label, matches: ["netflix-pagamento.example", "usa o nome “netflix” num domínio que não é da marca (netflix-pagamento.example)"] }); C.limpar(); const t = confere("por que deu esse resultado", C.localAnswer("por que deu esse resultado?", r));
    certo(!/Ele lembra|usa o nome|mensagem ficou/.test(t) && (l === "en" ? /This message got a/ : /Este mensaje quedó/).test(t), l + ": frase em português na explicação: " + t.slice(0, 300)); }
  for (const q of CALMO[l]) certo(!/data-cartao="crise/.test(cuida(q)), `${l}: abriu o cartão à toa: "${q}"`);
  C.limpar();

  /* ---------- 4) Cartazes no idioma ---------- */
  let telas = 0;
  for (const t of I.TEMAS) for (const [p, letra, modelos] of [["", 0, 1], ["", 2, 4], ["vo", 2, 1]]) for (let mod = 0; mod < modelos; mod++) for (const f of ["quadrado", "status"]) {
    if (f === "status" && letra === 0) continue;
    const d = I.configurar({ tema: t.id, publico: p, genero: "f", formato: f, letra, modelo: mod }), g = telaFalsa(), onde = `${l} cartaz ${t.id}/${p}/${f}/letra ${letra}/${mod}`; g.estouros = []; g.tamanhos = [];
    I.pintarCartaz(g, d, []); telas++; const tudo = g.textos.map(x => x.t).join(" "), H = f === "status" ? 1920 : 1080;
    const fora = g.textos.find(x => x.x < 20 || x.x + x.w > 1060 || x.y - x.px * .8 < 0 || x.y > H - 20); if (g.estouros.length || fora) certo(false, `${onde}: não coube ${JSON.stringify(g.estouros[0] || fora)}`); else n++;
    const tr = X.cartaz(t, d, l); if (!tr || ![tr.titulo, ...tr.sinais, ...tr.fazer].every(x => tudo.includes(x)) || /Feito com|O que fazer|você|não /.test(tudo)) certo(false, onde + ": fora do idioma"); else n++;
  }
  certo(telas === I.TEMAS.length * 11, l + ": cartazes medidos " + telas);
  { const g = telaFalsa(); I.pintarCartaz(g, I.configurar({ tema: "phishing", lingua: "pt" }), []); certo(/Feito com o ISCA/.test(g.textos.map(x => x.t).join(" ")), "“em português” com o site em " + l); }
  { const p = I.pedido("faça uma imagem sobre phishing para minha avó em " + (l === "en" ? "inglês" : "espanhol")); certo(p.lingua === l && p.tema === "phishing" && p.publico === "vo", "idioma do cartaz pedido em português: " + JSON.stringify(p)); }
}
for (const [l, comum, crise, titulo] of [["en", "someone cloned my whatsapp", "I want to die", /My English texts didn't load/], ["es", "me clonaron el whatsapp", "quiero morir", /Mis textos en español no se cargaron/]]) {
  // A tradução não chegou: avisa no idioma, pede de novo e, na pergunta seguinte, já responde. Crise abre como sempre
  const t = abre("pt"), { c, K } = t, C = K.chat, fala = q => { const X = K.lumiIdiomas, p = X ? X.entender(q) || q : q; return C.urgenteLingua(q, p, null) || C.localAnswer(p, null); };
  c.semRede = true; K.i18n.definir(l); certo(!K.lumiIdiomas, l + ": carregou sem rede");
  certo(/data-cartao="crise"/.test(fala(crise)) && fala(crise).includes(K.LUMI_CUIDADO.criseLingua), l + ": crise sem a tradução"); C.limpar();
  certo(titulo.test(fala(comum)), l + ": não avisou que os textos não carregaram"); certo(!titulo.test(fala("clonaram meu whatsapp, o que eu faço?")), l + ": avisou para quem escreve em português");
  c.semRede = false; fala(comum); certo(!!K.lumiIdiomas && !titulo.test(fala(comum)), l + ": não tentou carregar de novo");
}
{ // Sem internet na hora da troca: segue em português e tenta de novo na próxima
  const t = abre("pt"), { c, K, chat } = t; c.semRede = true; const b = balao(chat, "<p>Paguei</p>"), cx = balao(chat, Object.values(K.LUMI_CUIDADO).join("") + K.chat._crise.ouvir + K.chat._crise.montagem), antes = cx.innerHTML; K.i18n.definir("en"); certo(cx.innerHTML === antes, "sem o arquivo de idioma, o texto de crise mudou"); certo(t.pedidos.length === 2 && !K.lumiIdiomas, "falha de rede"); c.semRede = false; K.i18n.definir("pt"); K.i18n.definir("en"); certo(K.lumiIdiomas && texto(b) !== "Paguei", "não tentou de novo"); K.i18n.definir("pt"); certo(texto(b) === "Paguei", "não voltou");
}
console.log(falhas ? `✗ ${falhas} falha(s) em ${n} conferências` : `✓ Lumi em inglês e espanhol: ${n} conferências`);
process.exit(falhas ? 1 : 0);
