/* Trilha da Academia que sobrevive a Voltar/Recarregar, e propaganda de loja (v157).
   Uso: node tests/seg-trilha-lojas.js  (sem rede e sem navegador) */
const fs = require("fs"), path = require("path"), vm = require("vm"), raiz = path.join(__dirname, "..");
let falhas = 0, n = 0; const ok = (nome, c, x) => { n++; if (!c) { falhas++; console.log("FALHA  " + nome, x === undefined ? "" : x); } };
const nova = fs_ => { const c = { console, URL, atob, btoa, TextDecoder, TextEncoder }; c.window = c; vm.createContext(c); fs_.forEach(f => vm.runInContext(fs.readFileSync(path.join(raiz, "js", f + ".js"), "utf8"), c, { filename: f })); return c.ISCA; };

/* ---- Trilha ---- */
const A = nova(["academia", "academia-email", "academia-celular", "academia-redes", "academia-extra"]).academia, mods = A.modulos();
ok("há módulos", mods.length >= 3, mods.length);
const vai = x => JSON.parse(JSON.stringify(x)), lista = x => JSON.stringify(x);
for (let semente = 1; semente <= 40; semente++) {
  const s = A._sortear(mods, null, A._rng(semente)), res = vai(A._resumir(s)), t = A._remontar(mods, res);
  ok("remonta igual " + semente, t && lista(t.itens) === lista(s.itens));
  const certa = at => at.tipo === "grifar" ? at.trechos.filter(x => x.suspeito).map(x => x.id) : at.tipo === "ordenar" ? at.passos.map(p => p.id) : at.opcoes.find(o => o.certa).id;
  const k = semente % s.itens.length, g = { v: 1, em: Date.now(), fim: 0, i: k, rev: true, resp: null, resps: s.itens.slice(0, k + 1).map(x => certa(x.at)), notas: Array(k + 1).fill(0.123), ajudas: [true], itens: res };
  const r = A._retratoOk(vai(g), mods);
  ok("retrato aceito " + semente, r && r.i === k && r.resps.length === k + 1);
  ok("nota refeita pelas respostas, não pela guardada " + semente, r && r.notas.every(x => x === 1), r && r.notas);
  if (semente > 3) continue;
  ok("retrato não leva nome", !/nome/i.test(lista(Object.keys(g))) && !lista(res).includes("moduloNome"));
  const ruim = f => { const x = vai(g); f(x); return A._retratoOk(x, mods); };
  ok("resposta de fora", ruim(x => { x.resps[0] = x.itens[0].t ? 7 : ["nada"]; }) === null);
  ok("versão errada", ruim(x => { x.v = 2; }) === null); ok("índice fora", ruim(x => { x.i = 999; }) === null); ok("índice quebrado", ruim(x => { x.i = 1.5; }) === null);
  ok("caso inexistente", ruim(x => { x.itens[0].id = "nada"; }) === null); ok("faltam casos", ruim(x => { x.itens.pop(); }) === null);
  ok("opção trocada", ruim(x => { x.itens.find(y => y.o).o[0] = "<img src=x onerror=alert(1)>"; }) === null);
  ok("texto trocado", ruim(x => { x.itens.find(y => y.t).t[0] = "<b>oi</b>"; }) === null);
  ok("final sem todas as respostas", ruim(x => { x.fim = 1; }) === null); ok("velho demais", ruim(x => { x.em -= 7 * 36e5; }) === null); ok("vazio", A._retratoOk(null, mods) === null && A._retratoOk({}, mods) === null && A._retratoOk("x", mods) === null);
}
const H = A._html, e = x => String(x).replace(/</g, "&lt;");
if (H && H.inicio) {
  ok("começo normal", /Começar trilha/.test(H.inicio(mods, "", "", e)) && !/ac-parada/.test(H.inicio(mods, "", "", e)));
  const p = H.inicio(mods, "", "", e, { i: 6, fim: 0, itens: Array(20) });
  ok("convite para continuar", /Você parou na atividade 7 de 20\./.test(p) && /Continuar de onde parei/.test(p) && !/Começar trilha</.test(p) && /ele não fica guardado/.test(p));
  ok("com nome não pede de novo", !/ele não fica guardado/.test(H.inicio(mods, "Ana", "", e, { i: 6, fim: 0, itens: Array(20) })));
} else ok("H exportado", false);

/* ---- Propaganda de loja ---- */
const E = nova(["knowledge", "datasets", "corpus-br", "engine"]).engine;
const S=(d,s,b,y,l)=>({y,sender:`Loja <novidades@${d}>`,subject:s,body:b+(l===0?"":` https://${l||d}/ofertas`)});
const LOJAS = [
S("floricultura-ipe.example","Flores com 20% de desconto","Encomende seu arranjo na nossa loja com 20% de desconto. Aceitamos cartão, Pix e boleto. Não quer mais receber? Descadastre-se.",0),
S("modaazul.example","Coleção de verão","A coleção de verão chegou na loja. Frete grátis para todo o Brasil e parcelamento em até 10x no cartão. Cancelar inscrição.",0),
S("jogosdamesa.example","Novidades da semana","Novos jogos de tabuleiro na loja. Compras acima de R$ 200 têm frete grátis. Pague com Pix, cartão ou boleto. Para não receber mais, clique em sair da lista.",0),
S("hortaboa.example","Sua cesta da semana","Monte sua cesta com frutas da estação. Compras no Pix têm 5% de desconto. Descadastrar.",0),
S("ferragensouro.example","Ofertas em ferramentas","Furadeiras e serras com até 25% de desconto. Cartão, boleto ou Pix. Se não quiser mais receber nossos e-mails, cancele sua inscrição.",0),
S("sebocentral.example","Livros usados","Mais de 300 livros novos no acervo da loja. Frete grátis acima de R$ 80. Aceitamos Pix e cartão. Cancelar inscrição",0),
// golpes: loja falsa com rodapé e tudo no próprio domínio
S("megaofertas-br.example","iPhone 15 por R$ 899","iPhone 15 por R$ 899 na nossa loja! Frete grátis. Pague com Pix, cartão ou boleto. Cancelar inscrição",1),
S("outlet-total.example","Só hoje","Liquidação total só hoje: 80% de desconto em toda a loja. Pague no Pix. Descadastrar",1),
S("magalu-promo.example","Ofertas Magazine Luiza","Ofertas Magazine Luiza com frete grátis. Pague com Pix ou boleto. Cancelar inscrição",1),
S("lojapremiada.example","Você ganhou","Você ganhou um vale-compras de R$ 500 na loja. Resgate com Pix da taxa de envio. Descadastrar",1),
S("ofertalegal.example","TV 55 por R$ 499","TV 55 por R$ 499, frete grátis, pagamento somente no Pix. Cancelar inscrição",1),
S("casaevoce.example","Sua compra","Sua compra na loja está pendente. Pague o boleto em aberto para liberar o envio. Descadastre-se",1),
S("lojabonita.example","Ofertas","Ofertas da loja com frete grátis. Pague com Pix ou cartão. Cancelar inscrição",1,"pagamento-seguro-br.example"),
S("lojabonita.example","Confirme seu cadastro","Ofertas da loja: confirme seu CPF e os dados do cartão para receber o desconto. Cancelar inscrição",1),
S("lojabonita.example","Ofertas","Ofertas da loja. Fale no WhatsApp 11 99999-0000 e pague com Pix. Cancelar inscrição",1)];
LOJAS.push(S("lojacerta.example","Seu pedido","Loja Certa: seu pedido está retido. Pague agora por Pix ou cartão. Cancelar inscrição",1),S("lojacerta.example","Cobrança","Loja Certa: débito não pago nas suas compras. Regularize com boleto ou Pix. Descadastrar",1),S("lojacerta.example","Emprego na loja","Trabalhe na nossa loja e receba por Pix todo dia. Vagas com frete grátis no uniforme. Descadastrar",1));

[["livrariamare.example", "Semana de ofertas: 30% em romances até domingo", "Oi, Ana! Separamos os romances mais lidos com 30% de desconto. A oferta vale até domingo, ou enquanto durarem os estoques. Ver as ofertas. Frete grátis acima de R$ 99. Pague com cartão, boleto ou Pix na loja. Cancelar inscrição"],
["petlagoa.example", "Ração com desconto essa semana", "Olá! A ração do seu pet está com 15% de desconto. Frete grátis nas compras acima de R$ 150. Parcele em até 6x no cartão ou pague no Pix. Para não receber mais, cancele a inscrição."],
["casaverde.example", "Seu carrinho está esperando", "Você deixou itens no carrinho. Finalize a compra com frete grátis. Aceitamos Pix, boleto e cartão. Sair da lista."]].forEach(([d, s, b]) => LOJAS.push(S(d, s, b, 0)));
LOJAS.forEach(c => { const r = E.analyze(Object.assign({ useML: true }, c)); ok((c.y ? "loja falsa não vira propaganda: " : "propaganda comum em Baixo: ") + c.subject, c.y ? !r.feat.loja : r.percent < 25, r.percent); });
const boa = LOJAS[0];
[["anexo", { attachments: [{ name: "oferta.pdf" }] }], ["sem remetente", { sender: "" }], ["remetente gmail", { sender: "Loja <loja@gmail.com>" }], ["só no Pix", { body: boa.body + " Pagamento só no Pix." }], ["chave", { body: boa.body + " Chave Pix: loja@pix.example" }], ["CPF", { body: boa.body + " Informe seu CPF." }]]
  .forEach(([q, x]) => ok("proteção cai com " + q, !E.analyze(Object.assign({ useML: true }, boa, x)).feat.loja));
// Pressa comum de loja ("só hoje", "última chance") não faz da propaganda um golpe; pedido de dado, só Pix e preço de isca continuam contando
const pressa = (assunto, texto) => E.analyze({ useML: true, sender: "Loja Maré <ofertas@mare.example>", subject: assunto, body: texto + " https://mare.example/ofertas Cancelar inscrição" });
[["Só hoje: 40% OFF", "Só hoje, toda a loja com 40% OFF. Compre agora:"], ["Última chance!", "Última chance de aproveitar o frete grátis. Termina hoje."], ["Pague com Pix e ganhe 5%", "Pague com Pix e ganhe 5% de desconto em toda a loja."], ["Leve 3 pague 2", "Só hoje: leve 3 pague 2 em toda a loja. Pague com Pix e ganhe 5% de desconto. Descadastre-se: https://mare.example/sair"], ["Feliz aniversário!", "Você ganhou frete grátis na sua próxima compra. Aproveite as novidades da loja."], ["Seu cupom expira amanhã", "Seu cupom de R$ 20 de desconto expira amanhã. Use na loja."]]
  .forEach(([a, t]) => { const r = pressa(a, t); ok("propaganda com pressa em Baixo: " + a, r.percent < 25, r.percent); });
[["Só hoje: 90% OFF", "Só hoje, toda a loja com 90% OFF."], ["Só hoje, só no Pix", "Só hoje, ofertas da loja somente no Pix."], ["Última chance: confirme o cartão", "Última chance do desconto na loja: confirme os dados do seu cartão e o CVV."], ["Só hoje: iPhone", "Só hoje na loja, iPhone com desconto especial."]]
  .forEach(([a, t]) => ok("pressa não vira propaganda comum: " + a, !pressa(a, t).feat.loja));
console.log(falhas ? falhas + " falhas de " + n : n + " verificações: tudo certo"); process.exit(falhas ? 1 : 0);
