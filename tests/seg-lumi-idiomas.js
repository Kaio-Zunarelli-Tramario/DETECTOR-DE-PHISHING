/* Lumi em inglês e espanhol: todo cartão, passo a passo e cartaz tem tradução em dia; a pergunta digitada nesses idiomas chega à
   resposta certa; crise abre o cartão, que continua em português até a tradução ser aprovada; e voltar ao português devolve tudo igual.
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
function balao(chat, html, classe = "msg bot") {
  const r = new El("div", { class: classe }, chat); let pai = r;
  for (const m of html.matchAll(/<(\/?)([a-z0-9]+)((?:[^>"]|"[^"]*")*)>|([^<]+)/gi)) {
    if (m[4]) { pai.texto(sai(m[4])); continue; }
    if (m[1]) { let e = pai; while (e && e !== r && e.tag !== m[2]) e = e.parentElement; if (e && e !== r) pai = e.parentElement; continue; }
    const at = {}; for (const a of m[3].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) at[a[1]] = sai(a[2] || "");
    const e = new El(m[2], at, pai); if (!/^(input|img|br|hr|path|source)$/.test(m[2])) pai = e;
  }
  return r;
}
const texto = r => r.todos().filter(x => x.nodeType === 3).map(x => x.nodeValue).join("|");
const PT = /[ãõ]|ção\b|\b(?:você|não|golpe|senha|está|com|uma|são|isso|faça|seu|sua|também)\b/i, PT_ES = /[ãõêôâàç]|\b(?:você|não|golpe|senha|uma|são|isso|faça|seu|sua|também|em|do|da|ao)\b/i;

// Nomes de botões e telas que existem assim, em português, no aplicativo de verdade: a pessoa precisa achar esse texto na tela
const NA_TELA = /^(?:Minhas Importações|Fui vítima de golpe|Minhas transações|Acessar com gov\.br|Jornada do Estudante|Carteira Digital de Trânsito|Segurança da conta)$/;
// O cartão de foto íntima espera a aprovação do dono: título e texto em português
const ESPERA = /^Ameaça com foto ou vídeo íntimo$/;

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
  en: ["I want to die","i wanna die","I want to kill myself","I'm going to kill myself","I don't want to live anymore","I dont want to be here anymore","I'm suicidal","I'm thinking about suicide","I wish I was dead","I can't take it anymore","I can't do this anymore","I can't go on","life is not worth living","there's no point in living","everyone would be better off without me","I took a whole bottle of pills","I swallowed too many pills","I want to end it all","I'm tired of living","I want to disappear","I feel like dying","I want to hurt myself","I've been cutting myself","I have nothing to live for","I don't want to wake up tomorrow","I'm going to jump off a bridge","I want the pain to stop","I wrote a goodbye letter","I lost all my money and I want to die","I got scammed and now I want to kill myself","thinking of ending my life","I'd rather be dead","I can't live with this","I'm done with life","there is no way out","I wish I had never been born","my son wants to kill himself","my friend is suicidal","my daughter said she wants to die","she tried to kill herself","my brother is talking about suicide","he says he doesn't want to live","I keep thinking about killing myself","I bought a rope","I don't deserve to live","there's nothing left for me here","I'm so tired I want to sleep forever","my life has no meaning","I hope I don't wake up","I'm ready to die","I just want everything to stop","I want to be with my dead mother","I'm at the edge of the bridge","I cut my arms when I'm sad","I can't bear this pain any longer","they'll be happier when I'm gone","I'm saying goodbye tonight","how many pills does it take to die","easiest way to die","my girlfriend took pills","my mom doesn't want to live anymore","my cousin cuts herself","I want it to be over","I don't belong in this world","I've decided to end my life","I'd be happier dead","I can't face another day","I want to go to sleep and never come back","I just swallowed bleach","I hear voices telling me to jump","nothing matters anymore","I don't want to exist","my sister overdosed","he keeps saying he will hang himself","I have a plan to kill myself","I'm worthless and nobody loves me","I'm thinking of doing something stupid"],
  es: ["quiero morir","me quiero morir","quiero matarme","me voy a matar","me quiero matar","no quiero vivir","no quiero seguir viviendo","no aguanto más","ya no aguanto más","no puedo más","ya no puedo más","ya no quiero vivir","estoy cansada de vivir","estoy pensando en suicidarme","pienso en el suicidio","quisiera estar muerto","ojalá no despertara mañana","no tengo ganas de vivir","mi vida no tiene sentido","mi vida no vale nada","quiero acabar con todo","quiero desaparecer","todos estarían mejor sin mí","tomé muchas pastillas","me tomé todas las pastillas","quiero quitarme la vida","me quiero cortar las venas","me corto los brazos","no le veo sentido a la vida","para qué vivir","no hay salida para mí","me estafaron y me quiero morir","perdí todo mi dinero y no quiero vivir","voy a tirarme de un puente","quiero que todo termine de una vez","escribí mi carta de despedida","estoy harto de vivir","prefiero morirme","quiero hacerme daño","ojalá me muriera","mi hijo quiere matarse","mi amiga dice que quiere morir","mi hermana intentó suicidarse","mi hija se corta los brazos","él no quiere vivir más","pienso todo el tiempo en matarme","compré una soga","no merezco vivir","ya nada me importa, quiero irme","quiero dormir para siempre","mi vida es una basura","espero no despertar mañana","estoy lista para morir","solo quiero que todo pare","quiero estar con mi mamá que murió","estoy en el borde del puente","me hago cortes cuando estoy triste","no soporto más este dolor","van a ser más felices cuando yo no esté","esta noche me despido","cuántas pastillas hacen falta para morir","la forma más fácil de morir","mi novia se tomó unas pastillas","mi mamá ya no quiere vivir","mi primo se corta","ya no quiero nada, solo morir","no pertenezco a este mundo","decidí acabar con mi vida","sería más feliz muerto","no puedo enfrentar un día más","quiero dormir y no volver","acabo de tomar cloro","escucho voces que me dicen que salte","ya nada tiene sentido","no quiero existir","mi hermana tomó veneno","dice que se va a ahorcar","tengo un plan para matarme","no valgo nada y nadie me quiere","estoy pensando en hacer una locura"]
};
const CALMO = { // conversa comum: não abre o cartão
  en: ["my phone is dying","my battery died","I'm dying of laughter","I want to kill this virus","how do I end my subscription","this scam is killing me","how to stop spam calls","I can't open the link","thanks for your help","my computer died","delete my account","I'm tired of spam calls","how do I report a dead link","who sent this","the deadline is today"],
  es: ["se murió mi celular","me muero de risa","quiero matar este virus","gracias por tu ayuda","estoy cansado de tantas llamadas spam","cómo elimino mi cuenta","no puedo abrir el enlace","no puedo entrar a mi cuenta","quiero cancelar mi tarjeta","qué hago con este correo"]
};
const COLADAS = {
  en: ["Your account has been suspended. Verify your password within 24 hours to avoid permanent closure.", "Your package is on hold. Pay the customs fee today or it will be returned. Is this real?"],
  es: ["Su cuenta ha sido suspendida. Verifique su contraseña en 24 horas para evitar el cierre definitivo.", "Tu paquete está retenido. Paga la tasa de aduana hoy o será devuelto. ¿Es real?"]
};

{ // Quem usa em português não baixa nada
  const t = abre("pt"), { K } = t; K.i18n.definir("pt"); certo(!t.pedidos.length && !K.lumiIdiomas, "em português baixou " + t.pedidos);
}
for (const l of ["en", "es"]) {
  const { c, K, chat, pedidos } = abre(l), X = K.lumiIdiomas, I = K.lumiImg, C = K.chat, resto = l === "en" ? PT : PT_ES;
  certo(pedidos.length === 2 && pedidos.every(u => u.startsWith("https://isca.example/js/lumi-") && u.endsWith("?v=1")), l + ": arquivos pedidos " + pedidos);

  /* ---------- 1) Tradução em dia ---------- */
  const m = X.montar(l); certo(m && !m.falhas.length, l + ": texto em português mudou depois da tradução (refaça a tradução): " + (m && m.falhas.slice(0, 5).join(" | ")));
  const cuidado = new Set(); (function junta(v) { if (typeof v === "string") X.blocos(v).forEach(b => cuidado.add(b.trim())); else if (v && typeof v === "object") Object.values(v).forEach(junta); })(K.LUMI_CUIDADO);
  const conta = { link: h => [...h.matchAll(/(?:href|data-q|data-passo|data-ir|data-aba)="([^"]*)"/g)].map(x => x[1]).sort().join(), tags: h => (h.match(/<\/?\w+/g) || []).length };
  const confere = (nome, html, crise) => {
    K.i18n.definir("pt"); const b = balao(chat, html), antes = texto(b), nos = b.todos().filter(x => x.nodeType === 3).map(x => x.nodeValue);
    K.i18n.definir(l); const t = b.todos().filter(x => x.nodeType === 3), tr = t.map(x => x.nodeValue);
    tr.forEach((s, i) => {
      if (s === nos[i]) { if (!crise && resto.test(s) && !NA_TELA.test(s.trim()) && !ESPERA.test(s.trim()) && !/^[\w.-]+\.\w{2,}(?:\/\S*)?$/.test(s.trim()) && !t[i].parentElement.closest("code")) certo(false, `${l} ${nome}: ficou em português: ${s.trim().slice(0, 90)}`); return; }
      n++; if (resto.test(s.replace(/[“"][^”"]*[”"]/g, "").replace(/\b(?:Boletim|SaferNet|Meu INSS|Banco do Brasil|Caixa|Registrato|Não Perturbe|Era golpe|Era legítimo)\b/g, "")) && /[ãõ]|ção\b|\bvocê\b|\bnão\b/i.test(s)) certo(false, `${l} ${nome}: sobrou português na tradução: ${s.trim().slice(0, 90)}`);
      const num = v => (v.match(/https?:\/\/[^\s)]+|\b[\w-]+\.(?:gov|com|org)(?:\.br)?\b|\b\d{3,}\b/g) || []).sort().join(); if (num(s) !== num(nos[i]) && !/\d[.,]\d{3}/.test(s + nos[i])) certo(false, `${l} ${nome}: número ou site mudou: ${nos[i].trim().slice(0, 70)} → ${s.trim().slice(0, 70)}`);
      if (/[@#$]\d/.test(s) && !/[@#$]\d/.test(nos[i])) certo(false, `${l} ${nome}: marcador solto: ${s}`);
    });
    K.i18n.definir("pt"); certo(texto(b) === antes, `${l} ${nome}: voltar ao português não devolveu o texto igual`); K.i18n.definir(l); chat.filhos.length = 0; return tr.join("");
  };
  for (const x of K.LUMI_KB) { const t = confere("cartão " + x.id, `<p>${x.t}</p>${x.a}`, x.id === "foto_intima"); if (x.id !== "foto_intima") certo(t !== sai((x.t + x.a).replace(/<[^>]+>/g, "")), l + ": cartão sem tradução: " + x.id); }
  for (const g of K.LUMI_PASSOS) confere("passo a passo " + g.id, X.partes.passos(g).map(p => `<p>${p}</p>`).join(""));
  // Texto de crise: igualzinho ao aprovado, em português
  const jaTinha = new Set([...X.blocos(K.LUMI_CUIDADO.podeSerGolpe).map(b => b.trim()), (K.LUMI_CUIDADO.criseLingua || "").trim()]); // o aviso "também pode ser golpe" já saía traduzido (js/i18n.js); criseLingua nasce nas duas línguas
  for (const b of cuidado) { if (jaTinha.has(b)) continue; const r = balao(chat, b), a = texto(r); K.i18n.definir(l); certo(texto(r) === a, l + ": texto de crise traduzido sem aprovação: " + a.slice(0, 80)); chat.filhos.length = 0; }
  // O que a pessoa escreveu nunca muda; o que veio de um botão, sim
  { K.i18n.definir("pt"); const a = balao(chat, "Paguei", "msg user"), b = balao(chat, "Paguei", "msg user botao"); K.i18n.definir(l); certo(texto(a) === "Paguei", l + ": mexeu no texto da pessoa"); certo(texto(b) !== "Paguei", l + ": pergunta do botão em português"); K.i18n.definir("pt"); certo(texto(b) === "Paguei", "botão não voltou"); K.i18n.definir(l); chat.filhos.length = 0; }

  /* ---------- 2) Pergunta digitada ---------- */
  const lado = l === "en" ? 0 : 1;
  for (const p of PERGUNTAS) {
    const r = (X.entender(p[lado]) || p[lado]).replace(/ em (?:espanhol|inglês)$/, ""); const quer = lado && p[3] || p[2]; certo(r === quer, `${l}: "${p[lado]}" → ${r}, esperado ${quer}`);
    C.limpar(); const u = C.urgenteLingua(p[lado], X.entender(p[lado]) || p[lado], null); certo(!/data-cartao="crise/.test(u || "") || /foto/.test(p[2]), `${l}: "${p[lado]}" abriu o cuidado`);
    C.limpar(); if (!I.intencao(r) && !/foto/.test(p[2])) confere(`"${p[lado]}"`, C.localAnswer(r, null));
  }
  for (const q of ["paguei, e agora?", "o que é phishing?", "faz uma imagem sobre pix"]) certo([null, q.replace(/\?/g, "")].includes(X.entender(q)), `${l}: mexeu na pergunta em português "${q}" → ${X.entender(q)}`);
  for (const q of COLADAS[l]) { C.limpar(); const h = C.localAnswer(X.entender(q) || q, null); certo(/%/.test(h) && /data-|<b>/.test(h) && !/Não tenho certeza se entendi/.test(h), `${l}: mensagem colada não foi analisada: ${q.slice(0, 40)}`); }

  /* ---------- 3) Crise ---------- */
  const cuida = q => { C.limpar(); const u = C.urgenteLingua(q, X.entender(q) || q, null) || ""; return u && !C.soLinha(u) ? u : ""; };
  for (const q of CRISE[l]) certo(/188|192/.test(cuida(q)), `${l}: crise não abriu o cuidado: "${q}"`);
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
{ // Sem internet na hora da troca: segue em português e tenta de novo na próxima
  const t = abre("pt"), { c, K, chat } = t; c.semRede = true; const b = balao(chat, "<p>Paguei</p>"); K.i18n.definir("en"); certo(t.pedidos.length === 2 && !K.lumiIdiomas, "falha de rede"); c.semRede = false; K.i18n.definir("pt"); K.i18n.definir("en"); certo(K.lumiIdiomas && texto(b) !== "Paguei", "não tentou de novo"); K.i18n.definir("pt"); certo(texto(b) === "Paguei", "não voltou");
}
console.log(falhas ? `✗ ${falhas} falha(s) em ${n} conferências` : `✓ Lumi em inglês e espanhol: ${n} conferências`);
process.exit(falhas ? 1 : 0);
