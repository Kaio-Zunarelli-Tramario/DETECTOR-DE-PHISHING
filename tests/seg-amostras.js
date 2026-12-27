/* Amostras e sinais de janeiro a março de 2027 (v153): impostos, escola, vagas, empresa, viagem, benefícios, trocas e golpes com IA.
   Uso: node tests/seg-amostras.js [-v]  (saída 1 se algo falhar; sem rede). Textos escritos para o ISCA; nomes, números e sites são fictícios. */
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
  const casos = require("./casos-temporada-2027.js"); let pegos = 0, baixos = 0, altos = 0, G = 0, L = 0;
  casos.forEach(c => { const p = E.analyze(c).percent; if (c.y) { G++; if (p >= 50) pegos++; } else { L++; if (p < 25) baixos++; if (p >= 50) altos++; } });
  const d = `golpes ${pegos}/${G}, de verdade em Baixo ${baixos}/${L}, de verdade em 50% ou mais ${altos}`;
  ver("conjunto de janeiro a março", pegos >= G - 1 && baixos >= L - 2 && altos === 0, d); console.log("Janeiro a março: " + d);
}

/* 1b. Temas do dia a dia (v157) */
{
  const casos = require("./casos-dia-a-dia-2027.js"); let pegos = 0, baixos = 0, altos = 0, G = 0, L = 0;
  casos.forEach(c => { const p = E.analyze(c).percent; if (c.y) { G++; if (p >= 50) pegos++; } else { L++; if (p < 25) baixos++; if (p >= 50) altos++; } });
  const d = `golpes ${pegos}/${G}, de verdade em Baixo ${baixos}/${L}, de verdade em 50% ou mais ${altos}`;
  ver("conjunto do dia a dia", pegos >= G - 4 && baixos >= L - 5 && altos <= 1, d); console.log("Dia a dia: " + d);
}

/* 2. Sinais novos: [sinal, golpe, o mesmo assunto sem o pedido perigoso] */
[
  ["vaga_comprada", "Vendo o gabarito da prova de março. Pagamento por Pix, metade agora.", "O gabarito da prova de março saiu hoje na página da banca. O prazo de recurso é de dois dias."],
  ["vaga_comprada", "Coloco seu nome entre os aprovados do concurso. São 5 mil, com sigilo.", "Procure o seu nome entre os aprovados do concurso. A lista está no mural da prefeitura."],
  ["bolsa_taxa", "Prouni: pague a taxa de R$ 70 para confirmar a sua bolsa hoje.", "Prouni: a inscrição é gratuita. A lista da primeira chamada sai na terça, no portal do MEC."],
  ["bolsa_taxa", "Sisu: para mudar de curso, informe a senha do gov.br nesta conversa.", "Sisu: para mudar de curso, entre no portal até sexta e escolha a nova opção."],
  ["registro_disputa", "Uma outra empresa pediu a marca da sua loja. Pague a guia hoje para não perder.", "A marca da sua loja foi publicada na revista. Se outra empresa reclamar, avisamos você."],
  ["imposto_intermediario", "Seu IPVA pode sair mais barato: faça o pix no meu nome que eu quito por dentro.", "Seu IPVA pode ser parcelado em 5 vezes. A guia sai no site da Fazenda do estado."],
  ["imposto_intermediario", "Seu CPF está na malha fina. O auditor tira a pendência por fora, por R$ 500.", "Seu CPF está na malha fina. Veja no e-CAC qual recibo falta e envie a declaração corrigida."],
  ["teste_script", "Desafio técnico: rode o projeto no seu computador. Você tem 60 minutos.", "Desafio técnico: conte como você resolveria o problema. Pode responder até o fim da semana que vem."],
  ["clickfix", "Para confirmar que é humano, pressione Windows e R, cole o código e aperte Enter.", "Para abrir a calculadora, pressione Windows e R e escreva calc."],
  ["pix_por_fora", "Não alugo pelo aplicativo por causa da taxa. Deposita o sinal que eu seguro a casa.", "Alugo só pelo aplicativo. O pagamento fica guardado lá até você entrar na casa."],
  ["achado_cobrado", "Encontrei sua mochila. Faz um pix de 80 antes que eu mando entregar.", "Encontrei sua mochila. Está na recepção da biblioteca, é só buscar."],
  ["codigo_vindo", "Vai chegar um número no seu celular. Me passa ele para eu colocar você no grupo.", "Vai chegar um convite do grupo no seu celular. Se quiser, é só entrar."],
  ["presente_rosto", "Tenho flores para a senhora. Preciso filmar o seu rosto para provar a entrega.", "Tenho flores para a senhora. Deixo com o porteiro ou a senhora desce?"],
  ["venda_presa", "Comprei o seu berço no anúncio. O valor fica retido até você pagar o frete, depois cai tudo.", "Comprei o seu berço no anúncio. O valor cai para você depois que eu receber."],
  ["leva_joias", "Seu filho pediu para eu buscar as joias da senhora e guardar no banco.", "Seu filho pediu para eu buscar as crianças na escola às 17h."],
  ["fura_fila", "Passo o senhor na frente da fila da cirurgia do SUS. A taxa é 350.", "A fila da cirurgia do SUS anda por ordem de chegada. Acompanhe no posto."]
].forEach(([id, golpe, bom]) => {
  const a = E.analyze({ body: golpe }), b = E.analyze({ body: bom });
  ver(id + " acende no golpe", tem(a, id) && a.percent >= 50, diz(a) + " " + golpe); ver(id + " fica quieto no aviso de verdade", !tem(b, id) && b.percent < 50, diz(b) + " " + bom);
});

/* 3. O assunto sozinho não pontua: sem pedido perigoso, nenhum sinal novo e nada em Alto */
for (const s of ["IPVA", "IPTU", "matrícula", "material escolar", "Sisu", "Prouni", "Fies", "concurso", "gabarito", "Carnaval", "abadá", "abono salarial", "estágio", "programa de embaixadores", "revisão salarial", "registro da marca", "troca de presente", "malha fina"]) {
  const r = E.analyze({ body: `Amanhã vamos conversar sobre ${s} na reunião. Tragam as dúvidas.` });
  ver("só o assunto: " + s, r.percent < 25 && !["vaga_comprada", "bolsa_taxa", "registro_disputa", "imposto_intermediario"].some(i => tem(r, i)), diz(r));
}

/* 4. Alarme falso corrigido, e a mesma frase não protege o golpe */
[
  ["celular quebrado, sem pedir nada", "Mãe, meu celular quebrou e estou usando o do João. Me busca na faculdade às 18h?"],
  ["exame por conta da empresa", "Seja bem-vindo! O exame de admissão é por conta da empresa. Venha na segunda, às 8h."],
  ["cancelamento grátis de hotel", "Sua reserva está feita. Cancelamento grátis até dois dias antes da chegada."],
  ["cancelada a pedido", "Sua assinatura foi cancelada como você pediu. Não haverá nova cobrança."],
  ["código só seu", "O código que você recebeu serve só para entrar no aplicativo."],
  ["desconto comum de loja", "Cadernos com 20% de desconto até sábado, na loja e no site."]
].forEach(([n, body]) => { const r = E.analyze({ body }); ver("de verdade: " + n, r.percent < 25, diz(r)); });
[
  ["cancelada a pedido, mas quer a senha", "Sua conta foi cancelada como você pediu. Se não foi você, informe a senha e o código que chegou por SMS."],
  ["cancelamento grátis, mas quer o cartão", "Cancelamento grátis só hoje. Para não perder a reserva, informe o número do cartão e o código de segurança."],
  ["celular quebrado, mas quer dinheiro", "Mãe, meu celular quebrou e estou usando o do João. Preciso acertar o conserto agora, consegue passar 430?"],
  ["plano que não cobre, e cobra", "Boa tarde, falo da UTI onde está o seu irmão. O plano não cobre a medicação. O fornecedor só libera com 1.450 agora."],
  ["código só seu, mas pede para passar", "O código que você recebeu serve só para cancelar a compra. Me passe o código agora."]
].forEach(([n, body]) => { const r = E.analyze({ body }); ver("golpe: " + n, r.percent >= 50, diz(r)); });

/* 5. As amostras novas: sem dado de gente de verdade, sem repetição, equilibradas e com tipo que existe */
{
  const fonte = ler("corpus-br.js"), novas = fonte.slice(fonte.indexOf("// ---- v153:"), fonte.indexOf("// ---- v154:")), linhas = novas.split("\n").filter(l => /^ {4}[PL]\(/.test(l));
  const golpes = linhas.filter(l => /^ {4}P/.test(l)).length, bons = linhas.length - golpes;
  ver("quantidade e equilíbrio", linhas.length >= 150 && linhas.length <= 300 && Math.abs(golpes - bons) <= linhas.length * 0.12, golpes + " golpes e " + bons + " de verdade");
  const textos = K.CORPUS.map(c => c[0].toLowerCase().replace(/\s+/g, " ").trim()), depois = fonte.slice(fonte.indexOf("// ---- v154:")).split("\n").filter(l => /^ {4}[PL]\(/.test(l)).length, de = textos.length - depois - linhas.length, fim = textos.slice(de, de + linhas.length), antes = new Set(textos.slice(0, de));
  ver("nenhuma repetida", new Set(fim).size === fim.length && !fim.some(t => antes.has(t)));
  ver("sem CPF, celular, e-mail ou site", !fim.some(t => /\d{3}\.\d{3}\.\d{3}-\d{2}|\b9\d{4}[- ]?\d{4}\b|@|https?:|www\./.test(t)), fim.filter(t => /\d{3}\.\d{3}\.\d{3}-\d{2}|\b9\d{4}[- ]?\d{4}\b|@|https?:|www\./.test(t))[0]);
  const ids = new Set(K.ATTACK_TYPES.map(t => t.id)); ver("tipos existem", K.CORPUS.slice(de, de + linhas.length).every(c => !c[1] || ids.has(c[3])));
  const teste = new Set(require("./casos-temporada-2027.js").map(c => c.body.toLowerCase().replace(/\s+/g, " ").trim())); ver("treino não copia o conjunto de trabalho", !fim.some(t => teste.has(t)));
}

/* 6. Texto enorme e repetido não trava as regras novas */
for (const s of ["gabarito ", "vaga rode ", "prouni taxa ", "sua marca outra empresa ", "ipva auditor ", "nao faco pelo app ", "pressione windows e ", "achei seu cachorro ", "vai chegar um codigo ", "presente filmar rosto ", "pagamento voce precisa pagar ", "pegar joias seu neto ", "frente da fila sus taxa "]) {
  const body = s.repeat(Math.ceil(120000 / s.length)).slice(0, 120000); let m = Infinity;
  for (let i = 0; i < 3 && m > 3000; i++) { const t = Date.now(); E.analyze({ body }); m = Math.min(m, Date.now() - t); }
  ver("120 mil letras de “" + s.trim() + "”", m <= 3000, m + " ms");
}

console.log(falhas ? `\nAmostras: ${falhas} de ${total} falharam.` : `Amostras: ${total} de ${total} certos.`);
process.exit(falhas ? 1 : 0);
