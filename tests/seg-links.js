/* Detector de links: links de desenvolvimento (um a um), links guardados à parte (só o total), itens novos e tempo.
   Uso: node tests/seg-links.js [-v] */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const nada = () => {}, ctx = { console, URL, atob, document: { readyState: "loading", addEventListener: nada, getElementById: () => null } }; ctx.window = ctx; vm.createContext(ctx);
["knowledge.js", "datasets.js", "corpus-br.js", "engine.js", "links.js"].forEach(f => vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8"), ctx, { filename: f }));
const L = ctx.ISCA.links, V = process.argv.includes("-v");
let falhas = 0;
const ver = (n, ok, d) => { if (!ok) falhas++; if (!ok || V) console.log((ok ? "✓ " : "✗ ") + n + (d ? " → " + d : "")); };
const conf = u => { const r = L.analyzeLink(u); return r && !r.error ? r : { score: -1, items: [], level: {} }; };
const diz = r => r.score + "% [" + r.items.filter(i => i.state === "bad" || i.state === "warn").map(i => i.title.slice(0, 40)).join("; ") + "]";

/* 1. Desenvolvimento: golpe a partir de 50%, legítimo abaixo de 25% */
const dev = require("./links-dev.js");
// Aqui o destino não está escrito no link, ou só o formato é estranho: o certo é "duvidoso" (25% a 49%)
const SO_DUVIDOSO = /linkedin\.com\/slink|baidu\.com\/link|acesso\.cliente\.atendimento\.verificacao/;
dev.golpes.forEach(u => { const r = conf(u); ver("golpe: " + u, SO_DUVIDOSO.test(u) ? r.score >= 25 && r.score < 50 : r.score >= 50, diz(r)); });
dev.legitimos.forEach(u => { const r = conf(u); ver("legítimo: " + u, r.score >= 0 && r.score < 25, diz(r)); });

/* 2. Guardados à parte: só o total, para não ajustar o detector por eles */
{
  const s = require("./links-separados.js"), g = s.golpes.filter(u => conf(u).score >= 50).length, l = s.legitimos.filter(u => { const n = conf(u).score; return n >= 0 && n < 25; }).length;
  const msg = `golpes ${g}/${s.golpes.length}, legítimos ${l}/${s.legitimos.length}`;
  ver("links guardados à parte", g / s.golpes.length >= 0.88 && l >= s.legitimos.length - 1, msg); console.log("Links guardados à parte: " + msg);
}

/* 3. Cada item novo aparece com explicação, e não aparece no parecido de verdade */
[
  ["Fala em “gov”", "https://cidadao-regular.example/gov/login", "https://www.gov.br/pt-br/servicos"],
  ["Fala em “gov”", "https://acesso-gov.org/entrar", "https://www.gov.uk/browse/benefits"],
  ["Apelido de banco", "https://inter-pj-atualizacao.com/token", "https://inter.co/empresas/"],
  ["Começo do endereço sorteado", "https://7f3a-91bc.office-verificar.net/", "https://a1b2-c3d4.lojadabia.com.br/"],
  ["Página em pasta técnica", "https://pousada.example/.well-known/netflix/login.php", "https://pousada.example/.well-known/security.txt"],
  ["Página dentro de um depósito", "https://webmail-x.blob.core.windows.net/$web/index.html", "https://fotos.blob.core.windows.net/natal/arvore.jpg"],
  ["Login verdadeiro usado como ponte", "https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=1&scope=openid&prompt=none", "https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=1&redirect_uri=https%3A%2F%2Fteams.microsoft.com%2Fgo&prompt=none"],
  ["Depois do login, leva", "https://accounts.google.com/o/oauth2/v2/auth?client_id=1&redirect_uri=https%3A%2F%2Fleitor-pdf.top%2Fcb&scope=openid", "https://accounts.google.com/o/oauth2/v2/auth?client_id=1&redirect_uri=https%3A%2F%2Fwww.canva.com%2Fcb&scope=openid"],
  ["Pede acesso aos seus e-mails", "https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=1&redirect_uri=https%3A%2F%2Fwww.canva.com%2F&scope=Mail.Read", "https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=1&redirect_uri=https%3A%2F%2Fwww.canva.com%2F&scope=User.Read"],
  ["Página para conectar outro aparelho", "https://microsoft.com/devicelogin", "https://www.microsoft.com/pt-br/"],
  ["Nome comprido demais", "https://acesso.cliente.atendimento.verificacao.documentos-online.example/", "https://agendamento.hospital.campus.universidadeexemplo.edu.br/"],
  ["Número de fora do Brasil", "https://wa.me/447700900123?text=vaga", "https://wa.me/5511988887777?text=vaga"],
  ["Página de links", "https://linktr.ee/bandaexemplo", "https://www.bandaexemplo.com.br/links"],
  ["Link que abre um aplicativo", "intent://x.example/a#Intent;scheme=https;package=com.exemplo;S.browser_fallback_url=https%3A%2F%2Fcaixa-app.top%2Fa.apk;end", "https://play.google.com/store/apps/details?id=com.exemplo"],
  ["Link do tipo “search-ms:”", "search-ms:query=boleto", "https://www.google.com/search?q=boleto"]
].forEach(([t, sim, nao]) => {
  const tem = r => r.items.find(i => i.title.startsWith(t) && i.state !== "ok"), a = tem(conf(sim));
  ver("item “" + t + "” aparece e explica", !!a && a.desc.length > 40, sim); ver("item “" + t + "” não acusa o parecido", !tem(conf(nao)), nao);
});
{ const r = conf("https://www.linkedin.com/slink?code=aBcD123"); ver("repasse do LinkedIn: destino não verificável", !!(r.u.reescrito && r.u.reescrito.opaco) && r.rota.some(x => x.tipo === "escondido")); }
{ const r = conf("intent://scan/#Intent;scheme=zxing;package=com.exemplo.leitor;S.browser_fallback_url=https%3A%2F%2Fplay.google.com%2Fstore;end"); ver("aplicativo com reserva na loja oficial", r.score < 25, diz(r)); }

/* 4. Tempo: endereço gigante não trava */
["utm_a=1&", "%41", "/.well-known/", "a@b.c/", "gov-", "/cgi-bin/", ";package=", "a1-", "contato", "intent:", "1a.", "&redirect_uri=https://a.top"].forEach(p => {
  ["https://a.example/?", "https://", "intent://a#Intent", "https://login.microsoftonline.com/common/oauth2/v2.0/authorize?"].forEach(ini => {
    const u = ini + p.repeat(Math.ceil(2e5 / p.length)); let m = Infinity;
    for (let i = 0; i < 3 && m > 800; i++) { const t = Date.now(); L.analyzeLink(u); m = Math.min(m, Date.now() - t); }
    ver("200 mil letras: " + ini.slice(0, 22) + p, m <= 800, m + " ms");
  });
});
for (const v of ["meu banco", "12345", "mãe", "oi, tudo bem?", "itau", "clara@empresa.example", "ligue 11 3003-7704 hoje"]) ver("não é link, o campo explica: " + v, !L.pareceLink(v), "aceitou");
for (const v of ["nubank.com.br", "http://10.0.0.1/a", "10.0.0.1/a", "veja https://entrega.example/x agora", "câmara.leg.br", "javascript:alert(1)", "intent://x#Intent;end", "www.site.example", "hxxps://golpe[.]example/x", "data:text/html,oi", "https://itau.com.br@golpe.example", "clara@empresa.example/pagina", "itau-token.top"]) ver("é link: " + v, L.pareceLink(v), "recusou");
/* 5. Texto colado: todos os links dele são conferidos e vale o de maior risco */
for (const [v, site] of [["Olha isso https://itau-seguranca.example/login", "itau-seguranca.example"], ["Seu pacote foi retido, pague em correios-taxa.example/pagar", "correios-taxa.example"], ["acesse correios-taxa.example.", "correios-taxa.example"], ["veja https://loja.com.br e depois https://itau-seguranca.example/x", "itau-seguranca.example"], ["itau.com.br@golpe.example/login", "golpe.example"], ["hxxps://itau-seguranca[.]example/x", "itau-seguranca.example"]]) {
  const r = L.conferirColado(v); ver("texto colado: " + v, !r.error && r.u.host === site && r.score >= 50, r.error || r.u.host + " " + r.score);
}
ver("texto colado com dois links: diz que são dois", /tem 2 links/.test(L.fraseColado(L.conferirColado("a https://loja.com.br b https://itau-seguranca.example/x").colado)));
for (const v of ["oi, tudo bem?", "compre na loja.Depois volte", "clara@empresa.example", "arquivo.pdf", "R$ 1.234,56 e 10.30", "meu banco", ""]) ver("texto sem link: diz que não é um link: " + v, L.conferirColado(v).naoLink === true);
for (const p of ["a.b/", "a-1.example ", "@.", "a.", "https://a.example/x ", "a@a."]) { const t = Date.now(); L.conferirColado(p.repeat(Math.ceil(2e5 / p.length))); ver("200 mil letras coladas: " + p, Date.now() - t <= 3500, Date.now() - t + " ms"); }
console.log(falhas ? `\n${falhas} falha(s) nos links.` : "Links: tudo certo.");
process.exit(falhas ? 1 : 0);
