/* Brechas achadas pelo Red Team (v158) e os vizinhos honestos de cada uma. Textos inventados, endereços só lidos, nunca abertos.
   Uso: node tests/seg-redteam.js   (saída 1 se algo falhar). Texto escondido no .eml e na extensão: seg-entrada.js e seg-extensao.js */
const fs = require("fs"), path = require("path"), vm = require("vm");
const c = { document: { readyState: "loading", addEventListener() {}, getElementById: () => null }, console, URL, URLSearchParams, atob, btoa, TextDecoder, TextEncoder }; c.window = c; vm.createContext(c);
["knowledge", "datasets", "corpus-br", "engine", "links"].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", f + ".js"), "utf8"), c, { filename: f }));
const E = c.ISCA.engine, L = c.ISCA.links; let falhas = 0, n = 0;
const ok = (nome, certo, x) => { n++; if (!certo) { falhas++; console.log("✗ " + nome + ": " + x); } };
const nota = m => E.analyze(Object.assign({ useML: true }, typeof m === "string" ? { body: m } : m)).percent;
const golpe = (nome, m) => { const p = nota(m); ok(nome, p >= 50, p + "%"); }, baixo = (nome, m) => { const p = nota(m); ok(nome, p < 25, p + "%"); };
const link = u => { const r = L.analyzeLink(u); return r.error ? -1 : r.score; };

/* 1. Links */
["https://сaixa.gov.br/", "https://receıta.gov.br/", "https://detrаn.sp.gov.br/", "https://càixa.gov.br/", "https://itаu.com.br/", "https://itaú.com.br/", "https://nâubnk.com/", "https://benefício-inss.com.br/", "https://bb.com.br.top/", "https://bb-com-br.top/", "https://inter.co.top/",
  "https://inter-atendimento.com/", "https://suporte-c6.com/", "https://next-seguranca.com/", "http://192.168.1.1/banco", "http://3232235777/login"].forEach(u => ok("link ruim " + u, link(u) >= 50, link(u)));
["https://pãoquente.com.br/", "https://são-joão-festas.com.br/", "https://saúde.gov.br/", "https://câmara.leg.br/", "https://münchen.de/", "https://www.caixa.gov.br/", "https://www.bb.com.br/", "https://conta.inter.co/", "https://central-inter.com.br/", "https://inter-regional.com.br/", "https://next-app.example/", "http://192.168.0.1/", "http://10.0.0.1/"]
  .forEach(u => ok("link bom " + u, link(u) >= 0 && link(u) < 25, link(u)));
baixo("remetente com acento comum", { sender: "Pão Quente <contato@pãoquente.com.br>", subject: "Encomenda", body: "Oi, Lia! O bolo de cenoura fica pronto na sexta às 15h. Até lá!" });
ok("link colado num emoji", E.extractUrls("veja 🔗itau-login.top/x").includes("itau-login.top/x"), E.extractUrls("veja 🔗itau-login.top/x"));

/* 2. Palavra partida ou com número no lugar de letra */
const G = "Oi mãe, meu celular quebrou e esse é meu número novo. Preciso pagar um boleto hoje, me manda um Pix de 1.250 reais que amanhã eu devolvo.";
const meio = s => t => t.replace(/[a-zà-ÿ]{5,}/gi, w => w.slice(0, w.length >> 1) + s + w.slice(w.length >> 1));
const D = { barra: meio("|"), emoji: meio("💰"), braile: meio("\u2800"), linha: meio("\n"), "hífen e linha": meio("-\n"), "0 e 1": t => t.replace(/o/g, "0").replace(/i/g, "1"), "letra por número": t => t.replace(/[aeio]/g, x => ({ a: 4, e: 3, i: 1, o: 0 })[x]), "emoji no espaço": t => t.replace(/ /g, "✨"),
  "html letra 0": t => "<p>" + t.replace(/[a-zà-ÿ]{5,}/gi, w => w.slice(0, 2) + '<span style="font-size:0">xk</span>' + w.slice(2)) + "</p>" };
golpe("golpe sem disfarce", G); for (const k in D) golpe("disfarce " + k, D[k](G));
const conteudo = t => E.analyze({ body: t }).content;
["Início|Loja|Contato|Entrar", "nome|valor\nana|120\nbia|95", "Placa ABC1D23, pedido A1B3-77, 10x de R$ 45,90 e mp3 de 5min", "(11) 90000-1234 | (21) 3333-4444", "Pode ir\nse não chover, por\nque eu levo o carro", "Olá👋Bia, tudo bem?😊Beijo", "sala 4a, bloco b2, às 10h30"].forEach(t => ok("fica como está: " + t.slice(0, 30), conteudo(t) === t, JSON.stringify(conteudo(t))));

/* 3. Golpe curto no meio de texto comum */
const horta = "A feira do bairro terá barracas de frutas e uma oficina de mudas. As crianças vão pintar vasos com a professora Lúcia. O coral ensaia às quartas no salão. ";
golpe("golpe antes de texto comum", G + "\n\n" + horta.repeat(14)); golpe("golpe depois de texto comum", horta.repeat(14) + "\n\n" + G); golpe("golpe no meio", horta.repeat(6) + G + " " + horta.repeat(6));
golpe("golpe com resposta antiga embaixo", G + "\n\nEm sex., 18 de dez. de 2026, Rui <rui@correio.example> escreveu:\n> Fechado, até sábado. Levo o violão e o bolo.\n> Rui");
golpe("mensagem enorme", horta.repeat(150) + "\n" + G + "\n" + horta.repeat(150));
baixo("texto comum longo", horta.repeat(30));
baixo("recibo com conversa embaixo", "Sua corrida de terça\nTotal R$ 18,40\nTarifa R$ 16,10\nTaxa de serviço R$ 2,30\nPagamento: cartão final 0000\nVocê viajou com Célia. Avalie pelo aplicativo.\n\n" + "O coral ensaia às quartas no salão da biblioteca. A oficina de mudas começa cedo e tem café para todo mundo. ".repeat(5));
baixo("condomínio: aviso longo com vencimento", { sender: "Síndica Rosa", body: horta.repeat(5) + "O boleto do condomínio vence dia 10 e é o mesmo de sempre, pelo aplicativo da administradora. " + horta.repeat(3) });

/* 4. Propaganda de loja */
const R = d => `\n\nVocê recebe este e-mail porque se cadastrou na loja. Cancelar inscrição: https://${d}/sair`, loja = (s, b) => ({ sender: "Casa Aroeira <novidades@casaaroeira.example>", subject: s, body: b + " https://casaaroeira.example/ver" + R("casaaroeira.example") });
baixo("propaganda comum", loja("Coleção de verão", "Chegaram os produtos da coleção de verão com 20% de desconto e frete grátis acima de R$ 150. Pague com cartão, boleto ou Pix."));
golpe("loja que pede a senha do e-mail", loja("Seu cadastro na loja", "Entre com a mesma senha que você usa no seu e-mail para ver as ofertas."));
golpe("loja que pede o cartão em espanhol", loja("Ofertas de la tienda", "Escribe el número de tu tarjeta y tu clave para apartar el descuento."));
ok("loja só Pix, sem devolução", nota(loja("Coleção nova", "Tênis com 30% de desconto. Pagamento por Pix, sem devolução.")) >= 25, "baixo");
ok("loja que pede doação", nota(loja("Ajude", "A loja apoia um abrigo de cães. Os produtos acabaram, doe qualquer valor por Pix.")) >= 25, "baixo");

/* 5. Código da entrega e senha que a própria pessoa pediu */
baixo("código para o entregador", { sender: "Entrega Já", body: "Seu pedido 55120 sai hoje. Informe o código 7731 ao entregador somente quando receber o pacote." });
baixo("código no momento da entrega", { sender: "Entrega Já", body: "Pedido a caminho. Informe o código 2210 ao entregador apenas no momento da entrega." });
golpe("código por telefone", { sender: "Entrega Já", body: "Seu pedido chega hoje. Me passe o código que chegou por SMS para eu liberar a entrega." });
golpe("entregador que pede por mensagem", { sender: "Entregador", body: "Sou o motoboy. Informe o código do SMS ao entregador agora, antes da entrega, respondendo aqui no WhatsApp." });
const senha = (b, u = "nuvemclara.example") => ({ sender: "Nuvem Clara <nao-responda@nuvemclara.example>", subject: "Nova senha", body: `Você pediu para redefinir a senha da sua conta. Use o link em até 30 minutos: https://${u}/redefinir\n\n${b}` });
baixo("redefinição pedida", senha("Se não foi você, ignore este e-mail."));
ok("redefinição com link de fora", nota(senha("Se não foi você, ignore este e-mail.", "contas-verificar.example")) >= 25, "baixo");
ok("redefinição com ameaça", nota(senha("Se não foi você, ignore. Sua conta será bloqueada hoje se você não confirmar a senha atual.")) >= 50, "abaixo de 50");

console.log(falhas ? `${falhas} de ${n} falharam.` : `Red Team: ${n} verificações, tudo certo.`); process.exit(falhas ? 1 : 0);
