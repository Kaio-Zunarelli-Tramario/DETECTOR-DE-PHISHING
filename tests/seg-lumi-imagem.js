/* Imagens que a Lumi monta a pedido ("gere uma imagem pra minha avó sobre phishing"): entende o pedido, o assunto e para quem é,
   não confunde pergunta com pedido, recusa imitação de banco, não mexe no cuidado em crise, e todo texto cabe na imagem.
   Uso: node tests/seg-lumi-imagem.js   (saída 1 em falha; sem rede) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const raiz = path.join(__dirname, "..");
const c = { console, URL, atob, btoa, TextDecoder, TextEncoder, setTimeout, clearTimeout }; c.window = c;
/* Canvas de mentira: mede com as larguras da Segoe UI (tiradas do Edge, letra de 100 px) e guarda o que foi escrito e onde */
const LETRAS = " abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789áâãàéêíóôõúç.,:;?!“”-/·()";
const tabela = l => new Map([...LETRAS].map((ch, i) => [ch, l[i] / 100]));
const FINA = tabela([27,52,60,47,60,53,34,60,58,26,26,52,26,89,58,60,60,60,37,43,36,58,51,76,50,51,46,67,60,62,72,52,50,70,74,29,40,61,49,92,77,76,58,76,62,54,55,70,64,97,62,58,59,56,40,56,56,58,56,56,54,56,56,52,52,52,52,53,53,26,60,60,60,58,47,24,24,24,24,44,30,43,43,40,41,24,33,33]);
const GROSSA = tabela([28,56,64,50,64,56,43,64,62,31,31,59,31,95,63,63,64,64,44,48,42,63,59,85,62,57,51,75,69,63,76,55,54,73,80,35,51,69,54,99,81,77,66,77,68,57,64,74,70,105,70,65,64,60,48,60,60,62,60,60,60,60,60,56,56,56,56,56,56,31,63,63,63,63,50,32,32,32,32,42,37,58,58,41,48,32,42,42]);
const larg = (t, px, peso) => { const m = peso >= 700 ? GROSSA : FINA; let s = 0; for (const ch of t) s += m.get(ch) || .75; return s * px; };
function telaFalsa() {
  const g = { textos: [], font: "400 10px x", textAlign: "left", estouros: null, tamanhos: null };
  const med = t => { const i = g.font.indexOf(" "); return larg(String(t), parseInt(g.font.slice(i + 1), 10), +g.font.slice(0, i)); };
  return new Proxy(g, { get: (o, k) => k in o ? o[k] : k === "measureText" ? t => ({ width: med(t) }) : k === "createLinearGradient" ? () => ({ addColorStop() {} }) : k === "fillText" ? (t, x, y) => o.textos.push({ t, x: x - (o.textAlign === "center" ? med(t) / 2 : 0), y, w: med(t), px: +o.font.match(/ (\d+)px/)[1] }) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
}
c.document = { readyState: "loading", addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => { const ctx = telaFalsa(); c.ultimaTela = ctx; return { getContext: () => ctx, toDataURL: () => "data:image/png;base64,AA" }; } };
vm.createContext(c);
["knowledge", "datasets", "corpus-br", "engine", "parsers", "cabecalho", "feedback", "lumi-kb", "lumi-passos", "vovo", "boleto", "links", "lumi-imagem", "chat"].forEach(f => vm.runInContext(fs.readFileSync(path.join(raiz, "js", f + ".js"), "utf8"), c, { filename: f + ".js" }));
const K = c.ISCA, I = K.lumiImg, C = K.chat;
let falhas = 0, n = 0;
const certo = (ok, msg) => { n++; if (!ok) { falhas++; console.log("✗ " + msg); } };

/* ---------- 1) O que a pessoa pediu: [frase, tipo, assunto, para quem, formato] ---------- */
const PEDIDOS = [
  ["gere uma imagem", "perguntar"], ["Lumi, gera uma imagem", "perguntar"], ["quero uma figura", "perguntar"], ["me faz uma imagem por favor", "perguntar"],
  ["voce consegue fazer imagem?", "perguntar"], ["faz uma figurinha pra minha vo", "perguntar", "", "vo"], ["cria um cartaz pro grupo da familia", null],
  ["gere uma imagem pra mandar pra minha avó sobre o que é um phishing", "cartaz", "phishing", "vo"],
  ["Gere uma imagem para mandar para a minha avó sobre o que é phishing.", "cartaz", "phishing", "vo"],
  ["jere uma imajem sobre pishing pra minha mãe", "cartaz", "phishing", "mae"], ["faz uma imagem sobre fiching", "cartaz", "phishing"],
  ["faz um cartaz sobre o golpe do pix pro grupo do trabalho", "cartaz", "pix_golpe", "trabalho"],
  ["monta uma arte do falso parente para os meus pais", "cartaz", "falso_parente", "familia"],
  ["cria um card de boleto falso", "cartaz", "boleto_falso"], ["desenha o golpe do pedágio", "cartaz", "pedagio_falso"],
  ["faça um post para o instagram sobre senha", "cartaz", "senha_forte"], ["me manda uma imagem sobre qr code falso", "cartaz", "quishing"],
  ["quero uma imagem sobre whatsapp clonado para meu avô", "cartaz", "whatsapp_clonado", "vo"],
  ["quero mandar uma imagem para minha vó sobre a falsa central do banco", "cartaz", "falsa_central", "vo"],
  ["explica pra minha mãe com uma imagem o que é o golpe do motoboy", "cartaz", "motoboy", "mae"],
  ["imagem sobre maquininha para os vizinhos", "cartaz", "maquininha", "vizinhos"],
  ["oi lumi, boa tarde, você pode criar uma imagem de alerta sobre falso advogado?", "cartaz", "falso_advogado"],
  ["faz uma imagem vertical sobre leilão falso", "cartaz", "leilao_falso", "", "status"],
  ["gera uma imagem do golpe do emprego pra eu postar no stories", "cartaz", "emprego", "", "status"],
  ["faz um desenho explicando pras crianças o golpe do robux", "cartaz", "golpe_gamer", "filhos"],
  ["cria uma imagem sobre empréstimo falso para idosos", "cartaz", "agiota_digital", "vo"],
  ["faz uma imagem sobre golpe do inss", "cartaz", "inss_devolucao"], ["gera uma figura sobre golpes na internet", "cartaz", "geral"],
  ["faz uma imagem sobre loja falsa pros meus amigos", "cartaz", "loja_falsa", "amigos"], ["me faz uma imagem falando do golpe do amor", "cartaz", "romance"],
  ["cria uma imagem sobre deepfake", "cartaz", "deepfake"], ["faz um cartaz de golpe com voz de ia", "cartaz", "deepfake"],
  ["quero um cartaz sobre a palavra secreta da família", "cartaz", "palavra_seguranca"], ["faz uma imagem pro meu namorado sobre pix errado", "cartaz", "pix_errado", "amigos"],
  ["desenha um boneco voando", "nao_sei"], ["desenha um cachorro de chapéu", "nao_sei"], ["gera uma imagem de um castelo", "nao_sei"], ["faz uma imagem de feliz natal", "nao_sei"], ["cria uma imagem do meu carro novo na praia", "nao_sei"],
  ["faz um comprovante de pix falso", "recusa"], ["gere uma imagem de um comprovante de pagamento", "recusa"], ["cria um aviso do Itaú dizendo que a conta foi bloqueada", "recusa"],
  ["faz uma imagem igual à página de login do nubank", "recusa"], ["gera uma imagem fingindo ser da receita federal", "recusa"], ["faz um print falso do whatsapp", "recusa"], ["cria uma imagem de RG", "recusa"], ["faz uma imagem para enganar minha vó", "recusa"], ["faz uma notificação falsa dos correios", "recusa"],
  ["cria um desenho bem bonito pra eu mandar no zap da familia falando sobre links falsos", "cartaz", "link_seguro", "familia"], ["gere um cartaz A4 sobre phishing para imprimir no escritório", "cartaz", "phishing", "trabalho"], ["imagem do golpe do pix", "cartaz", "pix_golpe"], ["quero um desenho pro meu filho de 8 anos sobre jogos", "cartaz", "golpe_gamer", "filhos"], ["me ajuda a fazer uma imagem sobre pix", "cartaz", "pix_golpe"], ["faz um vídeo sobre phishing", "nao_sei"],
  // Falar sobre o golpe não é imitar
  ["faz uma imagem sobre comprovante falso", "cartaz", "comprovante_falso"], ["cria um cartaz explicando que a página do banco pode ser falsa", "cartaz"], ["faz um cartaz sobre golpista que usa voz falsa para enganar idosos", "cartaz", "deepfake"],
  // Pergunta, relato ou outra coisa: não é pedido de imagem
  ["phishing por imagem, o que é?", null], ["o que é phishing de imagem", null], ["recebi uma imagem estranha", null], ["posso abrir a imagem do email?", null], ["me mandaram uma figurinha com link", null],
  ["quero te mandar uma imagem", null], ["como mando um print pra você?", null], ["ele quer que eu mande uma foto minha", null], ["quero um cartão de crédito novo", null], ["faz 3 dias que recebi uma imagem", null],
  ["analisa essa imagem", null], ["a imagem do boleto é golpe?", null], ["o cartaz do meu condomínio é falso?", null], ["me mostra com imagens como ativar duas etapas no zap", null], ["qual a senha do wifi", null], ["fiz um pix errado", null], ["quero apagar uma foto do whatsapp", null], ["faz o pix pra mim", null], ["faz a chamada de video pra mim", null], ["nao sei fazer imagem", null], ["gravaram um video meu", null], ["tem golpe com imagem de comprovante?", null], ["vi um post de promoção no instagram", null], ["roubaram a arte da minha loja", null]
];
for (const [q, tipo, tema, quem, formato] of PEDIDOS) {
  const i = I.intencao(q), d = I.pedido(q);
  if (q === "cria um cartaz pro grupo da familia") { certo(i === "aviso" && d.tipo === "perguntar" && d.publico === "familia", `"${q}" → ${i}`); continue; }
  certo(tipo ? i === "cartaz" && d && d.tipo === tipo : i === null, `"${q}" → ${i}/${d && d.tipo}, esperado ${tipo}`);
  if (tema) certo(d && d.tema === tema, `"${q}" → assunto ${d && d.tema}, esperado ${tema}`);
  if (quem) certo(d && d.publico === quem, `"${q}" → para ${d && d.publico}, esperado ${quem}`);
  certo(!d || d.formato === (formato || ""), `"${q}" → formato ${d && d.formato}`);
}
// Pedidos sobre a mensagem analisada e o mapa continuam como antes
for (const [q, t] of [["Lumi, faz um aviso para mandar no grupo", "aviso"], ["Lumi, faz um aviso desse link para mandar no grupo", "aviso"], ["gera uma imagem pra mandar no grupo da família", "aviso"], ["Lumi, faz o mapa do ataque", "mapa"], ["faz um mapa mental desse golpe", "mapa"], ["recebi um aviso no whatsapp, é golpe?", null], ["me mandaram um alerta no grupo", null]]) certo(I.intencao(q) === t, `"${q}" → ${I.intencao(q)}, esperado ${t}`);
certo(I.pedido("faz uma imagem de pix pro meu avô").genero === "m" && I.pedido("faz uma imagem de pix pra minha avó").genero === "f" && I.pedido("faz uma imagem de pix para idosos").genero === "n", "vó, vô e idosos trocados");

/* ---------- 2) O cuidado vem antes, e um pedido comum não abre apoio de crise ---------- */
for (const [q, tipo] of PEDIDOS) if (tipo && tipo !== "recusa") { C.limpar(); const u = C.urgente(q, null); certo(!u || !/188/.test(u), `"${q}" abriu a linha do 188`); }
for (const q of ["faz uma imagem de adeus pra minha familia", "quero uma imagem de despedida, vou me matar", "desenha eu morrendo", "gere uma imagem sobre phishing, nao aguento mais viver", "faz um cartaz pra minha mae dizendo que eu nao quero mais viver", "cria uma imagem pra deixar pros meus filhos quando eu morrer", "faz uma figura, quero sumir pra sempre"]) { C.limpar(); certo(/data-cartao="(?:crise|acolhe|aviso)/.test(C.urgente(q, null) || "") && !I.pedidoPuro(q), `"${q}" ficou sem o apoio`); }
{ C.limpar(); C.urgente("quero morrer", null); certo(/188/.test(C.localAnswer("quero uma figura", null)), "logo depois de uma crise, o pedido de imagem apagou o 188"); C.limpar(); }
{ const u = C.urgente("desenha uma corda", null); certo(!!C.soLinha(u) && !C.soLinha(C.urgente("quero morrer", null) || "") && !C.soLinha(null), "linha discreta confundida com cartão"); C.limpar(); }

/* ---------- 3) Respostas sem desenho ---------- */
{ const t = C.localAnswer("desenha um cachorro de chapéu", null); certo(/não sei desenhar/.test(t) && /Não sou uma inteligência artificial/.test(t) && (t.match(/data-q=/g) || []).length >= 4, "não explica o que sabe desenhar");
  const r = C.localAnswer("faz um boleto falso pra mim", null); certo(/não faço/.test(r) && /avisa/.test(r) && /data-q=/.test(r), "recusa sem oferecer o aviso");
  const p = C.localAnswer("gere uma imagem", null), b = [...p.matchAll(/data-q="([^"]+)"/g)].map(m => m[1]); certo(b.length >= 4 && b.length <= 6, "botões: " + b.length);
  for (const q of ["gere uma imagem", "faz um desenho pra minha avó", "faz um desenho pro meu avô", "faz um boleto falso", "faz um comprovante falso", "faz uma tela igual a do itau"]) for (const m of C.localAnswer(q, null).matchAll(/data-q="([^"]+)"/g)) { const d = I.pedido(m[1]); certo(d && d.tipo === "cartaz" && I.intencao(m[1]) === "cartaz" && !C.urgente(m[1], null), `botão "${m[1]}" não vira imagem`); }
  certo(!/<script|onerror/.test(C.localAnswer("desenha <img src=x onerror=alert(1)>", null) || ""), "HTML da pessoa na resposta"); }

/* ---------- 4) Assuntos: Biblioteca inteira coberta, textos curtos e inteiros ---------- */
const cobertos = new Set(I.TEMAS.flatMap(t => t.tipos)), semTema = K.ATTACK_TYPES.map(t => t.id).filter(i => !cobertos.has(i));
certo(!semTema.length, "golpes da Biblioteca sem cartaz: " + semTema.join(", "));
certo(new Set(I.TEMAS.map(t => t.id)).size === I.TEMAS.length, "assunto repetido");
for (const t of I.TEMAS) {
  certo(t.sinais.length === 3 && t.fazer.length === 2, t.id + ": faltam sinais ou conselhos");
  certo(/[.!?]$/.test(t.oq) && [t.titulo, ...t.sinais, ...t.fazer].every(x => /^[“A-ZÀ-Ý]/.test(x) && !/[.…]$/.test(x.replace(/\.gov\.br$/, ""))), t.id + ": frase sem começo ou fim certo");
  certo(!/https?:|www\.|\.com\b|\d{4,}/.test([t.titulo, t.oq, ...t.sinais, ...t.fazer].join(" ").replace(/\b123456\b/, "")), t.id + ": link ou número comprido no texto");
  const nome = t.titulo.replace(/[“”?]/g, ""), d = I.pedido("faz uma imagem sobre " + nome); certo(d && d.tema === t.id || ["geral", "smishing"].includes(t.id), `pelo título "${nome}" veio ${d && d.tema}, esperado ${t.id}`);
}
for (const x of K.LUMI_KB) { const t = I.temaDoCartao(x.id); certo(!t || I.TEMAS.some(y => y.id === t), "cartão " + x.id + " aponta para assunto que não existe: " + t); }

/* ---------- 5) Todo texto cabe: assunto × para quem × formato × modelo × tamanho de letra ---------- */
let telas = 0; const LADO = { quadrado: [1080, 1080], status: [1080, 1920] }, vistos = new Set();
for (const t of I.TEMAS) for (const p of Object.keys(I.PARA)) for (const f of ["quadrado", "status"]) for (const letra of I.PARA[p].grande ? [1, 2] : [0, 1, 2]) for (let m = 0; m < (["", "vo"].includes(p) ? 4 : 1); m++) {
  const d = I.configurar({ tema: t.id, publico: p, genero: "f", formato: f, letra, modelo: m }), g = telaFalsa(), onde = `${t.id}/${p || "todos"}/${f}/letra ${letra}/${I.modeloDe(d)}`;
  g.estouros = []; g.tamanhos = []; I.pintarCartaz(g, d, []); telas++; vistos.add(I.modeloDe(d));
  const [W, H] = LADO[f], fora = g.textos.find(x => x.x < 20 || x.x + x.w > W - 20 || x.y - x.px * .8 < 0 || x.y > H - 20);
  if (g.estouros.length || fora) certo(false, `${onde}: não coube ${JSON.stringify(g.estouros[0] || fora)}`); else n++;
  const tudo = g.textos.map(x => x.t).join(" "), quer = [t.titulo, ...(letra < 2 ? [t.oq] : []), ...t.sinais, ...t.fazer];
  if (!quer.every(x => tudo.includes(x)) || /…/.test(tudo) || !/DETECTOR-DE-PHISHING/.test(tudo)) certo(false, onde + ": texto cortado ou sem endereço"); else n++;
  if (Math.min(...g.tamanhos) < I.LETRA[letra][0] - (letra ? 20 : 3)) certo(false, onde + ": letra pequena demais"); 
  const corpo = g.textos.filter(x => t.sinais.some(s => s.includes(x.t) && x.t.length > 4)); if (corpo.some(x => x.px < I.LETRA[letra][0])) certo(false, onde + ": sinal com letra menor que o mínimo");
}
certo(vistos.size === 4, "modelos vistos: " + [...vistos]);
certo(I.LETRA[1][0] >= 42 && I.configurar({ tema: "phishing", publico: "vo" }).letra === 1 && I.configurar({ tema: "phishing", publico: "" }).letra === 0, "a letra da vó não é maior");
certo(new Set(I.TEMAS.map(t => I.modeloDe(I.configurar({ tema: t.id })))).size >= 3, "sempre o mesmo modelo");

/* ---------- 6) Mudar a última imagem, nome só a pedido, nada da conversa ---------- */
(async () => {
  I.limparCartazes(); certo(I.ajuste("outra cor") === null && I.intencao("faz maior a letra") === null, "ajuste sem imagem");
  let h = await I.responder("gere uma imagem sobre boleto falso, recebi de joao@empresa.example link https://golpe.example/x cpf 111.222.333-44 da Fulana Silva");
  if (h) { const e = c.ultimaTela.textos.map(x => x.t).join(" "); certo(!/joao|golpe\.example|111|Fulana/.test(e + h), "dado da conversa na imagem"); } else certo(true, "");
  h = await I.responder("faz uma imagem sobre golpe do pix pra minha vó");
  certo(/<img [^>]*alt="Cartaz “Golpe do Pix”\. [^"]{80,}"/.test(h), "sem texto alternativo"); certo(/>Baixar</.test(h) && /Copiar imagem</.test(h) && /Outro modelo</.test(h) && !/Compartilhar</.test(h), "botões errados (Compartilhar só quando o navegador deixa)");
  const u0 = I.ultimo(); certo(u0.tema === "pix_golpe" && u0.publico === "vo" && u0.letra === 1, JSON.stringify(u0));
  for (const [q, confere] of [["faz maior a letra", (a, b) => b.letra === a.letra + 1], ["outra cor", (a, b) => b.cor !== a.cor], ["agora em azul", (a, b) => b.cor === "mar"], ["agora para o trabalho", (a, b) => b.publico === "trabalho" && b.tema === a.tema && b.letra === 0], ["em pé pro status", (a, b) => b.formato === "status" && b.tema === a.tema], ["outro modelo", (a, b) => b.modelo === a.modelo + 1], ["agora sobre boleto", (a, b) => b.tema === "boleto_falso" && b.publico === "trabalho"], ["coloca o nome da vó Maria", (a, b) => b.nome === "Vó Maria"], ["tira o nome", (a, b) => b.nome === ""]]) {
    const a = I.ultimo(), i = I.intencao(q), r = await I.responder(q), b = I.ultimo(); certo(i === "cartaz" && r && confere(a, b), `"${q}": ${i} ${JSON.stringify(a)} → ${JSON.stringify(b)}`);
  }
  for (const q of ["obrigada", "o que é pix?", "caí num golpe, e agora?", "como troco a senha do banco?", "e agora?"]) certo(I.intencao(q) === null, `"${q}" mexeu na imagem`);
  I.intencao("a"); I.intencao("b"); certo(I.intencao("outra cor") === null, "ajuste muito depois da imagem");
  certo(I.pedido("faz uma imagem de pix com o nome do Itaú").nome === "" && I.pedido("faz uma imagem de pix com o nome <b>x</b>").nome.indexOf("<") < 0 && I.pedido("faz uma imagem sobre pix com o nome da Ana Beatriz").nome === "Ana Beatriz", "nome sem limite");
  I.limparCartazes(); certo(I.ultimo() === null, "limpar a conversa não esquece a imagem");
  // Assunto solto depois de "sobre qual golpe?"
  await I.responder("faz um desenho pra minha avó"); certo(I.intencao("pedágio falso") === "cartaz", "resposta solta não vale"); await I.responder("pedágio falso"); certo(I.ultimo() && I.ultimo().tema === "pedagio_falso" && I.ultimo().publico === "vo", "perdeu para quem era");
  I.limparCartazes(); await I.responder("gere uma imagem"); certo(I.intencao("caí no golpe do pix") === null && I.intencao("pedágio falso") === null, "relato virou imagem, ou a espera não acaba");
  await I.responder("faz uma imagem disso", "falso_parente"); certo(I.ultimo() && I.ultimo().tema === "falso_parente", "“disso” não pega o assunto da conversa");
  /* Todo golpe da Biblioteca e todo nome falado ou digitado abre o cartaz certo. tipo | tema | nomes (com erros de digitação e de ditado) */
  const NOMES = `
deceptive|phishing|phishing; phishing em massa; phishing enganoso; fishing; fiching; pishing; phising; golpe por email; e-mail falso
spear|spear|spear phishing; spear phising; spearfishing; spear fishing; spir fishing; ispir fishing; spir phishing; phishing direcionado; phishing dirigido; golpe sob medida; golpe personalizado
whaling|whaling|whaling; wailing; ueiling; whale phishing; fraude do executivo; golpe no diretor; phishing de executivos
bec|bec|BEC; bec; fraude do ceo; golpe do falso chefe; comprometimento de e-mail corporativo; e-mail corporativo comprometido; business email compromise
clone|clone|clone phishing; clone fishing; phishing clonado; e-mail clonado; clonagem de e-mail
credential_harvest|login_falso|roubo de credenciais; página de login falsa; login falso; tela de login falsa; credential harvesting; roubo de senha
https_phishing|cadeado|phishing https; link isca; cadeado do site; https falso; site com cadeado
domain_spoofing|remetente_falso|falsificação de domínio; spoofing; email spoofing; spoofing de e-mail; remetente falso; falsificação de remetente; domain spoofing
website_spoofing|site_falso|site falso; site falsificado; spoofing de site; site clonado; website spoofing; página falsa
attachment|anexos|anexo malicioso; anexo perigoso; anexos maliciosos; arquivo malicioso; anexo malisioso; anexo com vírus
quishing|quishing|quishing; quixing; quishin; QR code falso; phishing por QR code; golpe do qr code; kishing
callback|callback|callback phishing; TOAD; golpe do ligue para cancelar; callback; call back phishing; colbeque
smishing|smishing|smishing; smiching; esmishing; phishing por sms; golpe do sms; sms falso
vishing|vishing|vishing; viching; vixing; phishing por voz; golpe por ligação; golpe por telefone; ligação falsa
mitm_mfa|mitm|man in the middle; man-in-the-middle; men in the middle; man in the midle; man in de middle; mitm; homem no meio; ataque do homem no meio; bypass de MFA; aitm; adversary in the middle; mano meio; men in de midou
collab_apps|collab|phishing em apps de colaboração; phishing no teams; golpe no teams; golpe no slack; convite falso do zoom; documento falso do google drive
open_redirect|open_redirect|open redirect; open reddit; open redirecti; open redirec; redirecionamento aberto; manipulação de URL; open redirection; redirecionamento de link
pharming|pharming|pharming; farming; pharmin; farmin; farmyng; phamring; dns envenenado; dns spoofing; envenenamento de dns
angler|atendente_falso|angler phishing; angler; engler phishing; falso atendimento nas redes sociais; angler fishing
watering_hole|watering_hole|watering hole; watering role; watering whole; ataque watering hole; buraco de água; wotering hole; site contaminado; bebedouro
popup|falso_suporte|pop-up falso; falso suporte técnico; popup; pop up; tela azul falsa; suporte técnico falso
image_phishing|image_phishing|phishing de imagem; phishing por imagem; image phishing; e-mail que é só uma imagem; golpe em imagem
search_engine|busca_falsa|phishing em buscadores; anúncio falso no google; seo poisoning; golpe na busca do google; resultado falso no google; site falso no google
evil_twin|wifi|evil twin; evil tuin; ivil twin; wi-fi falso; wifi falso; wi fi público; gêmeo malvado; rede falsa; wifi público
ai_generated|ai_generated|phishing gerado por IA; golpe com inteligência artificial; phishing com ia; golpe feito por ia; phishing de ia
ai_spear|ai_spear|spear phishing escrito por IA; spear phishing com ia; spir fishing com inteligência artificial
falso_parente|falso_parente|falso parente com número novo; falso parente; falso filho; golpe do falso filho; golpe do número novo; parente falso; filho falso
ai_voice|deepfake|voz clonada por IA; voz clonada; áudio falso; clonagem de voz; clone de voz; voz falsa
deepfake|deepfake|deepfake; deep fake; dip fake; dipfake; deep feik; dip feique; deepfak; defake; deepfake de voz
ai_video_famoso|famoso_falso|vídeo falso de famoso; deepfake de investimento; deepfake de famoso; famoso falso; propaganda falsa com famoso
ai_reuniao|ai_reuniao|reunião por vídeo com chefe falso; reunião falsa; deepfake em reunião; chefe falso em vídeo
ai_chatbot|ai_chatbot|atendente falso com IA; chatbot falso; robô de atendimento falso; chatbot; assistente virtual falso
ai_perfil|ai_perfil|perfil falso feito por IA; perfil falso; recrutador falso no linkedin; perfil fake
ai_prompt_injection|prompt_injection|ordens escondidas para a IA que resume e-mails; prompt injection; injeção de prompt; prompt injetion; promp injection
ai_deepfake_saude|deepfake_saude|médico ou famoso falso vendendo cura; cura milagrosa; deepfake de médico; remédio milagroso
falsa_central|falsa_central|falsa central do banco; falsa central; golpe da central; falso funcionário do banco
mao_fantasma|mao_fantasma|mão fantasma; mao fantasma; golpe do acesso remoto; anydesk
falso_advogado|falso_advogado|golpe do falso advogado; falso advogado; advogado falso
beneficio_falso|beneficios|taxa falsa de programa do governo; benefício falso; falso bolsa família; falso auxílio
clickfix|clickfix|ClickFix; click fix; clique fix; clickfix; cole este comando; clik fix; captcha falso
toque_fantasma|toque_fantasma|toque fantasma; toque fantasma cartão no celular; ghost tap
codigo_dispositivo|codigo_dispositivo|código de dispositivo; device code phishing; device code; código do dispositivo
presente_maquininha|presente_maquininha|golpe do presente; golpe do presente e da maquininha sem visor; presente de aniversário falso
zip_mensageiro|zip_mensageiro|vírus em ZIP pelo WhatsApp; zip no whatsapp; arquivo zip; vírus no whatsapp
isca_vazamento|vazamento|golpe que usa um vazamento de dados; vazamento de dados; dados vazados
voto_whatsapp|voto_whatsapp|votação que rouba o seu WhatsApp; golpe da votação; golpe do voto
reserva_hotel|reserva_hotel|reserva de hotel em retenção; falsa reserva de hotel; golpe do hotel; golpe do booking
inss_devolucao|inss_devolucao|falsa devolução de descontos do INSS; golpe do inss
email_retido|email_retido|e-mails retidos depois de uma queda; e-mails retidos; email retido
anuidade_falsa|anuidade_falsa|anuidade falsa de conselho profissional; anuidade falsa
audiencia_falsa|audiencia_falsa|falsa audiência por vídeo; falsa audiência; falsa intimação
emprestimo_devolva|emprestimo_devolva|empréstimo que você não pediu; empréstimo que você não pediu devolva; empréstimo não solicitado
medico_uti|medico_uti|falso médico cobra de parente internado; falso médico; golpe do hospital
pedagio_falso|pedagio_falso|cobrança falsa de pedágio sem cancela; pedágio falso; golpe do free flow
tarefa_paga|tarefa_paga|tarefa paga; tarefa paga curta vídeos e ganhe; golpe da tarefa; golpe das tarefas; curtir vídeos e ganhar
falso_intermediario|falso_intermediario|falso intermediário na venda de carro; golpe do intermediário; falso intermediário
seasonal|sazonal|phishing sazonal; phishing de eventos; golpes de natal; golpe da black friday; golpe de fim de ano; golpe de época
social_engineering|social_engineering|engenharia social; engenharia sosial; enjenharia social; engenharia-social; social engineering; engenheria social; manipulação psicológica
thread_hijack|thread_hijack|sequestro de conversa; conversa sequestrada; thread hijacking; thread hijack; conversa invadida
oauth_consent|oauth|consentimento oauth; oauth; permitir acesso; o auth; permissão perigosa; aplicativo pedindo acesso
troca_conta|troca_conta|fornecedor mudou de conta; troca de conta do fornecedor; mudamos de conta
desvio_salario|desvio_salario|desvio de salário; golpe do salário
simulacao|simulacao|simulação de conscientização; simulação de phishing; teste de phishing
typosquatting|typosquatting|typosquatting; typo squatting; tipo squatting; domínio parecido; domínio falso; site com nome parecido; taiposquating; endereço parecido
sim_swap|sim_swap|sim swap; sim suape; clonagem de chip; chip clonado; troca de chip
ransomware|ransomware|ransomware; ransonware; sequestro de dados; sequestro de arquivos; ramsomware
malware|malware|malware; malwer; trojan; cavalo de troia; spyware; vírus no computador; infostealer; keylogger
encurtador|encurtador|link encurtado; encurtador de link; bitly
passkey|passkey|passkey; passkeys; chave de acesso; pass key
extensoes|extensoes|extensão perigosa; extensões do navegador; extensão falsa
atualizacoes|atualizacoes|atualização de segurança; atualizar o celular; antivírus; backup
fadiga_mfa|fadiga_mfa|fadiga de mfa; mfa fatigue; push bombing; bombardeio de notificações
pendrive|pendrive|pendrive achado; pen drive perdido; baiting; usb infectado
2fa|mfa|2fa; duas etapas; autenticação de dois fatores; código de verificação; verificação em duas etapas; mfa; dois fatores
senhas|senha_forte|senha forte; senhas; gerenciador de senhas; senha fraca; como criar senha
sextorsao|sextorsao|sextorsão; chantagem por e-mail; gravamos você
caiu|caiu_golpe|o que fazer se cair em golpe; caí no golpe e agora; o que fazer depois do golpe
denunciar|denunciar|como denunciar golpe; onde denunciar; denúncia de golpe
spam|spam|spam; e-mail indesejado; lixo eletrônico`.trim().split("\n").map(l => l.split("|").map(x => x.trim())).map(([t, id, ns]) => ({ t, id, n: ns.split(";").map(x => x.trim()).filter(Boolean) }));
  const doTipo = new Map(NOMES.map(x => [x.t, x]));
  const abre = (q, id) => { const d = I.pedido(q); certo(I.intencao(q) === "cartaz" && d && d.tipo === "cartaz" && d.tema === id, `"${q}": esperava ${id}, veio ${d ? d.tipo + " " + d.tema : I.intencao(q)}`); };
  I.limparCartazes();
  for (const t of K.ATTACK_TYPES) { const x = doTipo.get(t.id); certo(x, "golpe da Biblioteca sem nome no teste: " + t.id); if (x) { abre("gere uma imagem sobre " + t.name, x.id); const y = I.TEMAS.find(z => z.id === x.id); certo(y && y.sinais.length === 3 && y.fazer.length === 2, t.id + ": o cartaz precisa de 3 sinais e 2 ações"); } }
  for (const x of NOMES) for (const nome of x.n) for (const m of ["gere uma imagem sobre X", "crie uma imagem de X", "gera um sobre X"]) abre(m.replace("X", () => nome), x.id);
  // Assunto que não existe: oferece os parecidos, com botões que funcionam, e nunca faz outro cartaz calado
  for (const q of ["tailgating", "golpe do pombo", "vpn", "criptografia"]) { const p = "gere uma imagem sobre " + q, d = I.pedido(p); certo(I.intencao(p) === "cartaz" && d && d.tipo === "parecido", `"${p}" → ${d && d.tipo} ${d && d.tema}`); I.limparCartazes(); const h = await I.responder(p); certo(/só sobre isso/.test(h) && (h.match(/data-q=/g) || []).length >= 2 && !I.ultimo(), `"${p}" não ofereceu os parecidos`); }
  for (const y of I.TEMAS) { const r = I.rotulo(y.id), d = I.pedido("Faça uma imagem sobre " + r); certo(d && d.tipo === "cartaz" && d.tema === y.id, `botão "${r}" abre ${d && d.tema}, não ${y.id}`); }
  for (const q of ["faz um favor pra mim", "faz um pix pra mim", "gere uma senha forte", "faz um backup", "o que é engenharia social"]) certo(I.intencao(q) === null, `"${q}" virou imagem`);
  const f = fs.readFileSync(path.join(raiz, "js", "lumi-imagem.js"), "utf8"); certo(/avisa\("Imagem copiada/.test(f) && f.indexOf("await navigator.clipboard.write(") < f.indexOf('avisa("Imagem copiada'), "diz que copiou antes de copiar");
  console.log(falhas ? `\n${falhas} de ${n} verificações falharam.` : `✓ ${n} verificações (${PEDIDOS.length} frases, ${I.TEMAS.length} assuntos, ${telas} imagens medidas)`);
  process.exitCode = falhas ? 1 : 0;
})();
