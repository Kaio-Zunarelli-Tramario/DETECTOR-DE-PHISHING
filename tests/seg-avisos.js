/* Avisos automáticos de marcas (v154): código de acesso, novo login, senha trocada, robô de programação, termos de uso, recibo, reserva e agenda.
   O aviso de verdade fica em Baixo (ou em dúvida, com o conselho de conferir pelo app); o golpe que o imita continua em Alto.
   Uso: node tests/seg-avisos.js [-v]  (saída 1 se algo falhar; sem rede). Textos inventados; nomes, números e sites são fictícios. */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ctx = { console, URL, atob }; ctx.window = ctx; vm.createContext(ctx);
const ler = f => fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8").replace(/\r\n/g, "\n");
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js"].forEach(f => vm.runInContext(ler(f), ctx, { filename: f }));
const K = ctx.ISCA, E = K.engine, V = process.argv.includes("-v");
let falhas = 0, total = 0;
const ver = (n, ok, d) => { total++; if (!ok) falhas++; if (!ok || V) console.log((ok ? "✓ " : "✗ ") + n + (d ? " → " + d : "")); };
const diz = r => r.percent + "% [" + r.signals.map(s => s.id) + "]", tem = (r, id) => r.signals.some(s => s.id === id);

/* 1. O conjunto de trabalho inteiro */
{
  const casos = require("./casos-avisos.js"); let pegos = 0, baixos = 0, altos = 0, G = 0, L = 0;
  casos.forEach(c => { const p = E.analyze(c).percent; if (c.y) { G++; if (p >= 50) pegos++; } else { L++; if (p < 25) baixos++; if (p >= 50) altos++; } });
  const d = `golpes ${pegos}/${G}, de verdade em Baixo ${baixos}/${L}, de verdade em 50% ou mais ${altos}`;
  ver("conjunto de avisos", pegos >= G - 1 && baixos >= L - 2 && altos === 0, d); console.log("Avisos de marcas: " + d);
}

/* 2. O aviso verdadeiro copiado com uma frase de golpe no fim nunca fica em Baixo */
const AVISOS = [
  "Your single-use code is 482913. If you didn't request this code, you can safely ignore this email.",
  "Seu código é 123456. Não compartilhe.",
  "Percebemos um novo login na sua conta em um computador. Se foi você, não é preciso fazer nada. Verificar atividade",
  "Your password was changed. If this was you, you can ignore this message.",
  "Sua reserva está confirmada. Chegada na sexta, dia 22. O pagamento é feito na pousada."
], CAUDAS = [
  "Se não foi você, responda com o código que chegou.", "If this wasn't you, call +1 (888) 555-0143.", "Se não foi você, ligue 0800 000 1122.",
  "Um funcionário vai ligar e pedir os números do código.", "Confirme seus dados em conta-segura.example", "Compartilhe a tela com o suporte para cancelar.",
  "Send us your recovery codes.", "Transfira o saldo para a conta reserva que vamos passar.", "Your account will be closed unless you confirm your card.",
  "Para cancelar, digite sua senha atual.", "Envie uma foto do documento para desfazer.", "Abra microsoft.com/devicelogin e digite o código KJ7P2QXZ."
];
AVISOS.forEach(a => CAUDAS.forEach(c => { const r = E.analyze({ body: a + "\n" + c }); ver("aviso copiado + pedido de golpe", r.percent >= 25 && !r.feat.avisoAuto, diz(r) + " " + a.slice(0, 40) + " … " + c); }));

/* v155: liquidação de loja não é taxa nem dívida; o golpe com as mesmas palavras continua em Alto */
[["Últimos dias da liquidação", "Tudo para a sala com até 40% de desconto\nSofás e tapetes com frete grátis para todo o Sudeste.\nVer ofertas\nSofá Duna R$ 1.890,00\nOfertas até domingo.", 0],
 ["Livros com 30% de desconto", "Semana do leitor: 30% de desconto em romances.\nFrete grátis acima de R$ 99.\nPromoção válida até sexta.", 0],
 ["Só hoje", "Só hoje TV 50 por R$ 399, só no Pix. Últimas unidades, pague agora na chave tvbarata@pix.example. Frete grátis.", 1],
 ["Você foi sorteado", "Parabéns! Você ganhou um celular. O prêmio é grátis, pague só o frete de R$ 29,90 hoje para receber em casa.", 1],
 ["Quite hoje", "Seu nome está negativado. Até 95% de desconto hoje, pague o boleto de R$ 87,90 via Pix agora.", 1]
].forEach(([subject, body, golpe]) => { const r = E.analyze({ sender: "ofertas@loja-teste.example", subject, body }); ver("liquidação: " + subject, golpe ? r.percent >= 75 : r.percent < 25 && !tem(r, "taxa_antes") && !tem(r, "debt_deal"), diz(r)); });

/* 3. O que tira a proteção do aviso: endereço, remetente e botão de fora. Endereço oficial copiado não protege */
{
  const corpo = "Percebemos um novo login na sua Conta do Google em um dispositivo Windows. Se foi você, não é preciso fazer nada. Verificar atividade";
  const nao = (n, x) => { const r = E.analyze(x); ver(n, !r.feat.avisoAuto, diz(r)); return r; };
  ver("sem remetente (veio de imagem) fica em Baixo", E.analyze({ body: corpo }).percent < 25);
  nao("remetente de outro domínio", { sender: "Google <no-reply@google-alertas.example>", body: corpo });
  nao("remetente de e-mail gratuito", { sender: "Google <contas.google.aviso@gmail.com>", body: corpo });
  nao("remetente é um celular", { sender: "+55 11 90000-1234", body: corpo });
  nao("link de fora no texto", { body: corpo + " https://google-atividade.example/ver" });
  nao("botão que leva para fora", { body: corpo, anchors: [{ text: "Verificar atividade", href: "https://google-atividade.example/ver" }] });
  nao("link de fora ao lado do oficial", { body: corpo + " https://myaccount.google.com/notifications https://google-atividade.example/ver" });
  nao("arquivo dentro do GitHub não é página de configuração", { body: "[GitHub] A new SSH key was added to your account. Fix it: https://github.com/fulano/tool/releases/download/v1/fix.exe" });
  const falso = E.analyze({ sender: "Microsoft account team <account-security-noreply@accountprotection.microsoft.com>", body: "Your single-use code is 482913. If this wasn't you, reply with the code so our team can block the request." });
  ver("endereço oficial escrito não limpa o golpe", falso.percent >= 50, diz(falso));
  const dentro = E.analyze({ body: "account-security-noreply@accountprotection.microsoft.com\nYour single-use code is 482913. Forward this code to our agent to cancel the sign-in." });
  ver("endereço oficial dentro do texto não limpa o golpe", dentro.percent >= 50, diz(dentro));
}

/* 4. Pedido para passar o código: acende no golpe e fica quieto no uso certo */
["Me passa os 6 dígitos que chegaram por SMS.", "Encaminhe o código de segurança para o nosso atendente.", "Text the login code to this number to stop the sign-in.",
  "Hola, te mandé un código por SMS por error, ¿me lo puedes pasar? Es el código de 6 dígitos.", "Um analista vai te ligar e pedir o código, deixe a mensagem aberta."].forEach(b => { const r = E.analyze({ body: b }); ver("golpe do código", r.percent >= 50, diz(r) + " " + b); });
["Nossa equipe nunca vai ligar para pedir o código.", "If someone calls and asks you to read the code to them, hang up.", "Se alguém pedir para você mandar o código, é golpe.", "Me manda o código do pedido pra eu buscar na loja.",
  "Me passa o código da turma no Classroom? Perdi o papel.", "Informe ao motorista o código 4419 quando entrar no carro.", "Digite o código 551902 no aplicativo para terminar o cadastro."].forEach(b => { const r = E.analyze({ body: b }); ver("código no uso certo", r.percent < 25 && !tem(r, "codigo_repassa") && !tem(r, "liga_pede_codigo"), diz(r) + " " + b); });

/* 5. SMS de compra do banco com telefone: dúvida, com o conselho de ligar para o número do verso do cartão. Com pressa, é golpe */
{
  const a = E.analyze({ body: "Banco: compra APROVADA no seu cartao final 4821 R$ 87,50 PADARIA CENTRAL 20/12 08:12. Nao reconhece? Ligue 4004-0000" });
  ver("SMS de compra", a.percent >= 25 && a.percent < 50 && a.recommendations.now.some(x => /verso do cartão/.test(x)), diz(a));
  const b = E.analyze({ body: "Banco: compra APROVADA no seu cartao final 4821 R$ 3.870,50. Nao reconhece? Ligue agora 4004-0000 e cancele" });
  ver("SMS de compra com pressa", b.percent >= 50, diz(b));
}

/* 6. As amostras novas: equilibradas, sem repetição, sem dado de gente e com tipo que existe */
{
  const fonte = ler("corpus-br.js"), linhas = fonte.slice(fonte.indexOf("// ---- v154:")).split("\n").filter(l => /^ {4}[PL]\(/.test(l));
  const golpes = linhas.filter(l => /^ {4}P/.test(l)).length, bons = linhas.length - golpes;
  ver("quantidade e equilíbrio", linhas.length >= 250 && Math.abs(golpes - bons) <= linhas.length * 0.12, golpes + " golpes e " + bons + " de verdade");
  const textos = K.CORPUS.map(c => c[0].toLowerCase().replace(/\s+/g, " ").trim()), fim = textos.slice(-linhas.length), antes = new Set(textos.slice(0, -linhas.length));
  ver("nenhuma repetida", new Set(fim).size === fim.length && !fim.some(t => antes.has(t)));
  const dado = /\d{3}\.\d{3}\.\d{3}-\d{2}|\b9\d{4}[- ]?\d{4}\b|@|https?:|www\./; ver("sem CPF, celular, e-mail ou site", !fim.some(t => dado.test(t)), fim.find(t => dado.test(t)));
  const ids = new Set(K.ATTACK_TYPES.map(t => t.id)), ruim = K.CORPUS.slice(-linhas.length).find(c => c[1] && !ids.has(c[3])); ver("tipos existem", !ruim, ruim && ruim[3]);
  const teste = new Set(require("./casos-avisos.js").map(c => c.body.toLowerCase().replace(/\s+/g, " ").trim())); ver("treino não copia o conjunto de trabalho", !fim.some(t => teste.has(t)));
}

/* 7. Texto enorme e repetido não trava as regras novas */
for (const s of ["codigo ", "me passa o codigo ", "envie o codigo sms ", "1 888 555 ", "your code is 123456 ", "agente vai ligar pedir codigo ", "digite senha para ", "compartilhe a tela ", "reply with ", "reserva "]) {
  const body = s.repeat(Math.ceil(120000 / s.length)).slice(0, 120000); let m = Infinity;
  for (let i = 0; i < 3 && m > 3000; i++) { const t = Date.now(); E.analyze({ body }); m = Math.min(m, Date.now() - t); }
  ver("120 mil letras de “" + s.trim() + "”", m <= 3000, m + " ms");
}

console.log(falhas ? `\nAvisos: ${falhas} de ${total} falharam.` : `Avisos: ${total} de ${total} certos.`);
process.exit(falhas ? 1 : 0);
