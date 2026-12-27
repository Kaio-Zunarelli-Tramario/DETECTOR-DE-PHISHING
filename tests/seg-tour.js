/* Passo a passo da Concha (js/tour.js): cada alvo existe na página, falas curtas e traduzidas, e nada do que a pessoa escreveu se perde.
   Uso: node tests/seg-tour.js  (saída 1 se algo falhar; sem rede e sem navegador) */
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = process.env.ALVO || path.join(__dirname, ".."), ler = f => fs.readFileSync(path.join(root, f), "utf8");
const certo = (cond, msg) => { if (!cond) throw new Error(msg); };
const fonte = ler("js/tour.js"), html = ler("index.html");
const ctx = { document: { querySelector: () => null } }; ctx.window = ctx;
vm.runInNewContext(fonte, ctx);
const { _passos: PASSOS, _capitulos: CAPS } = ctx.ISCA.tour, todos = PASSOS.concat(...CAPS.map(c => c.passos));
// Partes que o JavaScript desenha: o alvo tem de existir no arquivo que desenha
const DESENHA = { "#ac-inicio": "js/academia.js", ".ac-form": "js/academia.js", ".ac-cert-info": "js/academia.js", "#ac-conferir-box": "js/academia.js", "#rt-ver": "js/links.js" };
const temNaPagina = s => {
  const m = s.match(/^([#.])([\w-]+)$/), f = DESENHA[s] ? ler(DESENHA[s]) : html;
  if (m) return m[1] === "#" ? f.includes(`id="${m[2]}"`) : new RegExp(`class="(?:[^"]* )?${m[2]}[ "]`).test(f);
  if (s === "button[type=submit]") return /<button[^>]*type="submit"/.test(html);
  const a = s.match(/^\[([\w-]+)="([^"]+)"\]$/); return !!a && html.includes(`${a[1]}="${a[2]}"`);
};
const testes = {
  "todo alvo existe": () => {
    for (const p of todos) for (const s of [].concat(p.sel || [], p.mostra || [])) for (const parte of s.split(/\s+/)) certo(temNaPagina(parte), `${p.title}: não achei ${parte} (${s})`);
    for (const p of todos) certo(p.sel || p.menu, "passo sem alvo: " + p.title);
  },
  "toda tela e aba existe": () => { for (const p of todos) { certo(html.includes(`data-view="${p.view}"`), "tela " + p.view); if (p.aba) certo(html.includes(`data-st="${p.aba}"`) && html.includes(`data-pane="${p.aba}"`), "aba " + p.aba); } },
  "falas curtas": () => {
    certo(PASSOS.length <= 16, "passeio principal longo demais: " + PASSOS.length);
    for (const c of CAPS) certo(c.passos.length <= 5 && c.nome.length <= 24, "assunto longo: " + c.nome);
    for (const p of todos) { certo(p.title.length <= 32, "título longo: " + p.title); for (const t of [p.text, p.toque, p.textDemo]) if (t) certo(t.length <= 135 && t.split(/[.!?](?:\s|$)/).filter(Boolean).length <= 3, `fala longa (${t.length}): ${t}`); }
  },
  "passos do resultado rodam o exemplo": () => { for (const p of todos) if ([].concat(p.sel || []).some(s => /#verdict|#btn-(vovo|jacliquei|pdf)|#feedback-bar|#link-escondido/.test(s))) certo(p.demo, p.title + " precisa de demo: true"); },
  "cobre o que o site faz": () => { const t = JSON.stringify(todos); for (const s of ["#link-escondido", "#captura-acoes", "#btn-vovo", "#btn-jacliquei", "#btn-pdf", ".lumi-acoes", "#top-semana", "#ac-conferir-box", "#ext-item", "#btn-install", "#lib-filtros", "#chat-fab"]) certo(t.includes(s), "falta explicar " + s); },
  "não apaga o que foi escrito": () => {
    // com rascunho, analisa o próprio texto; só o exemplo é limpo ao sair
    const f = fonte.match(/function mostrarResultado\(\) \{[\s\S]*?\n  \}/)[0]; certo(f.indexOf("rascunho()") > 0 && f.indexOf("rascunho()") < f.indexOf("#presets"), "o exemplo pode passar por cima do rascunho");
    certo((fonte.match(/#btn-clear"/g) || []).length === 1 && /if \(demo === "exemplo"\) \{ const b = \$\("#btn-clear"\)/.test(fonte), "o passo a passo só pode limpar o exemplo dele");
    certo(!/\.value = (?!antes\.plataforma)/.test(fonte), "o passo a passo não escreve nos campos");
  },
  "nada salvo e nenhuma rede": () => certo(!/localStorage|sessionStorage|indexedDB|document\.cookie|fetch\(|XMLHttpRequest/.test(fonte), "o passo a passo salvou ou buscou algo"),
  "tudo traduzido": () => {
    const i = ler("js/i18n.js"), faltam = new Set(), v = t => { if (t && !i.includes("[" + JSON.stringify(t) + ",")) faltam.add(t); };
    for (const p of todos) [p.title, p.text, p.toque, p.textDemo].forEach(v);
    CAPS.forEach(c => v(c.nome)); ["Já conheço. Escolher um assunto", "Mais assuntos", "Ver o vídeo", "Próximo", "Voltar", "Sair", "Concluir"].forEach(v);
    certo(!faltam.size, faltam.size + " textos sem tradução: " + [...faltam].join(" | "));
  }
};
let ruins = 0;
for (const n in testes) try { testes[n](); console.log("ok    " + n); } catch (e) { ruins++; console.log("FALHA " + n + ": " + e.message); }
console.log(`${Object.keys(testes).length - ruins}/${Object.keys(testes).length}`); process.exit(ruins ? 1 : 0);
