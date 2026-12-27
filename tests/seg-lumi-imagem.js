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
  const f = fs.readFileSync(path.join(raiz, "js", "lumi-imagem.js"), "utf8"); certo(/avisa\("Imagem copiada/.test(f) && f.indexOf("await navigator.clipboard.write(") < f.indexOf('avisa("Imagem copiada'), "diz que copiou antes de copiar");
  console.log(falhas ? `\n${falhas} de ${n} verificações falharam.` : `✓ ${n} verificações (${PEDIDOS.length} frases, ${I.TEMAS.length} assuntos, ${telas} imagens medidas)`);
  process.exitCode = falhas ? 1 : 0;
})();
