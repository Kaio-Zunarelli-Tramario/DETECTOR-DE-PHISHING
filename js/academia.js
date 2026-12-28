/* =====================================================================
   ISCA — Academia ISCA: motor da trilha
   Uma trilha interativa (estilo laboratório): módulos com 4 atividades cada.
   A pessoa digita o nome, faz as atividades e, com 70% ou mais, gera o
   certificado do ISCA. NADA é salvo: nome, respostas e nota só existem na
   memória desta página: nenhum armazenamento do navegador, nada vai para a rede.

   O conteúdo fica em arquivos separados, um por módulo (js/academia-email.js,
   js/academia-celular.js, js/academia-redes.js). Cada arquivo chama:

     ISCA.academia.registrarModulo({
       id: "email",            // um dos PLANEJADOS (abaixo) ou um id novo
       nome: "E-mail",         // nome curto que aparece na tela e no certificado
       icone: "mail",          // ícone do Lucide; precisa estar em ICONES (abaixo), que o teste confere no vendor
       resumo: "…",            // opcional: uma frase para a tela de início
       posicoes: [             // EXATAMENTE 4 posições (= 4 atividades por tentativa)
         [variante, variante, variante],   // ≥3 variantes por posição, todas do MESMO tipo
         …
       ]
     });

   e, se o módulo precisa de um "simulacro" próprio (caixa de entrada, celular,
   lista de Wi-Fi…), registra o desenho dele:

     ISCA.academia.registrarCena("email", (cena, ctx) => "<html…>");

   registrarCena ANTES de registrarModulo: a validação recusa cena.tipo desconhecido.
   O desenho recebe a cena (dados da variante) e um ctx:
     ctx.texto(str)   escapa str, troca "\n" por <br> e {{id}} pelo trecho (grifar,
                      <span role="button" aria-pressed>) ou pelo link (inspecionar, <button>).
                      Use em todo texto em que possa haver {{id}}. Não ponha o resultado
                      dentro de <button> ou <a> (trecho e link já são controles).
     ctx.plano(str)   o mesmo texto SEM controles: {{id}} vira o texto sorteado, escapado
                      à parte (use e(ctx.plano(x))). Serve para cabeçalho, listas, títulos.
     ctx.status(rotulo?, ajuda?)  a barra onde aparece o destino de um link (ou o
                      detalhe do item inspecionado). Rótulo padrão "Destino real".
                      Sem links na variante, devolve "" (pode chamar sempre).
                      Se a variante tem links e a cena não chamar status(), o motor põe
                      a barra no fim da cena sozinho. Ela tem id="ac-status" (uma por tela).
     ctx.esc(str)     escape de HTML. TODO texto vindo da variante passa por ele ou por texto().
     ctx.at           a variante já sorteada (trechos com o texto escolhido, opções embaralhadas).
     ctx.revelado     true depois de "Conferir" (trechos mostram ✓/✗; links continuam inspecionáveis).

   ----------------------------------------------------------------------
   ESQUEMA DE UMA VARIANTE (todos os textos em português simples, fictícios,
   domínios .example, marcas genéricas como "Banco Aurora")
   ----------------------------------------------------------------------
   Campos comuns a todos os tipos:
     id        string única no módulo (ex.: "email-grifar-banco")
     tipo      "grifar" | "inspecionar" | "decidir" | "ordenar"
     titulo    título curto da atividade (ex.: "Grife o que é suspeito")
     enunciado o que a pessoa deve fazer, em uma ou duas frases
     porque    explicação da resposta certa (o Doutor Siba fala isto)
     dica      a dica para a vida real (aparece como "Na vida real:")
     cena      o simulacro: { tipo: "<nome registrado em registrarCena>", …campos da cena }
               Opcional em "decidir" e "ordenar"; obrigatório em "grifar" e "inspecionar".
               Nos textos da cena, {{id}} marca onde entra um trecho (grifar) ou um link
               (inspecionar). O motor troca {{id}} pelo botão certo e escapa todo o resto.
               "\n" vira quebra de linha. A cena "texto" { tipo: "texto", corpo } já existe.
               cena.contexto (opcional, qualquer cena): uma linha de situação que o motor mostra
               acima do simulacro ("Você comprou na Loja Vitrine e espera a entrega").
               Use para dar o fato que torna um trecho justo, sem mexer no enunciado.

   grifar — clicar nos trechos suspeitos
     trechos: [{ id, texto, suspeito: true|false, porque }]
       texto: string, ou array de strings (o sorteio escolhe uma por tentativa)
       porque: por que o trecho é suspeito (ou por que é inocente)
       Cada trecho precisa aparecer como {{id}} em algum texto da cena.
       Um e-mail legítimo pode ter 0 trechos suspeitos: aí acerta quem não marca nada.
       Use o MESMO enunciado em todas as variantes de grifar (para não entregar a legítima)
       e inclua trechos inocentes com "iscas" (domínio oficial, "hoje" numa data, a palavra
       senha num conselho), para que marcar por palavra-chave não funcione.
     resposta esperada do motor: array com os ids marcados

   inspecionar — passar o mouse / focar / tocar no link e responder o que viu
     links:  [{ id, texto, href }]  (href = destino real; aparece na barra de status)
       Cada link precisa aparecer como {{id}} na cena.
     pergunta: string
     opcoes: [{ id, texto, certa?: true, parcial?: número entre 0 e 1 (exclusive), porque }]
       ≥3 opções, pelo menos 1 certa (o retorno mostra a PRIMEIRA certa como "melhor resposta").
       texto e porque são texto puro (sem HTML). Escreva as erradas tão completas e
       plausíveis quanto a certa: o teste recusa módulo em que a certa é quase sempre a
       mais longa, e simula "chutar a mais longa" para garantir que não passa.
     revelar: opcional, texto extra no retorno (ex.: o link "desembrulhado")
     resposta: id da opção escolhida

   decidir — escolher a melhor ação no cenário
     pergunta, opcoes (igual a inspecionar), revelar opcional
     resposta: id da opção escolhida

   ordenar — pôr os passos na ordem certa (botões subir/descer, sem arrastar)
     passos: [{ id, texto, porque? }]  NA ORDEM CERTA, ≥4. O sorteio embaralha.
     resposta: array de ids na ordem que a pessoa deixou

   ----------------------------------------------------------------------
   NOTA (cada atividade vale de 0 a 1)
   ----------------------------------------------------------------------
   grifar:      (suspeitos marcados − inocentes marcados) / total de suspeitos, entre 0 e 1.
                Sem nenhum suspeito (e-mail legítimo): 1 se não marcou nada;
                cada trecho inocente marcado tira 0,5.
   ordenar:     pares na ordem certa / total de pares (Kendall). Ordem certa = 1,
                ordem inversa = 0, trocar dois vizinhos de 5 passos = 0,9.
   inspecionar
   e decidir:   opção certa = 1; opção com "parcial" = esse valor; outra = 0.
   Módulo = média das suas atividades; total = média de todas as atividades.
   O certificado sai com 70% ou mais (sobre o total arredondado a 1 casa) E com todos
   os módulos de PLANEJADOS feitos na mesma tentativa (_completa).

   _codigo é só um "código de conferência": resumo curto dos campos IMPRESSOS no
   certificado (nome|data e hora como aparecem, até o minuto|nota como aparece, "91,7"),
   para qualquer um recalculá-lo a partir da imagem. Não é assinatura nem prova de segurança.

   Funções puras para teste: _sortear, _pontuar, _percent, _passou, _completa, _libera, _codigo,
   _nome, _validar, _validarModulo, _rng, _html (desenho em texto, sem tela).
   ===================================================================== */
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const K = G.ISCA = G.ISCA || {};
  const A = K.academia = K.academia || {};

  A.LIMIAR = 70;
  A.TIPOS = ["grifar", "inspecionar", "decidir", "ordenar"];
  /* A trilha completa. Módulo ainda não registrado aparece como "em breve". */
  A.PLANEJADOS = [
    { id: "email", nome: "E-mail", icone: "mail" },
    { id: "celular", nome: "SMS e ligação", icone: "smartphone" },
    { id: "redes", nome: "Redes, apps e Wi-Fi", icone: "wifi" }
  ];
  /* Ícones aceitos para módulos (todos existem em vendor/lucide.min.js; o teste confere) */
  A.ICONES = ["mail", "smartphone", "message-square", "phone", "wifi", "share-2", "users", "app-window", "globe", "shield-check", "school"];
  const registrados = [], cenas = {};

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  A._esc = esc;
  const clone = o => JSON.parse(JSON.stringify(o));
  const str = s => typeof s === "string" && s.trim().length > 0;

  /* ----------------------------- Validação do esquema ----------------------------- */
  const PH = /\{\{([A-Za-z0-9_-]+)\}\}/g;
  const textosDe = (o, out) => { if (typeof o === "string") out.push(o); else if (o && typeof o === "object") Object.values(o).forEach(v => textosDe(v, out)); return out; };
  const marcadores = cena => { const ids = new Set(); textosDe(cena, []).forEach(t => { let m; PH.lastIndex = 0; while ((m = PH.exec(t))) ids.add(m[1]); }); return ids; };
  function validarOpcoes(v, e) {
    if (!str(v.pergunta)) e.push("falta pergunta");
    if (!Array.isArray(v.opcoes) || v.opcoes.length < 3) { e.push("precisa de ≥3 opcoes"); return; }
    const ids = new Set();
    v.opcoes.forEach((o, i) => {
      if (!o || !str(o.id) || !str(o.texto) || !str(o.porque)) e.push(`opcao ${i} sem id/texto/porque`);
      else if (ids.has(o.id)) e.push("opcao repetida " + o.id); else ids.add(o.id);
      if (o && o.parcial != null && !(typeof o.parcial === "number" && o.parcial > 0 && o.parcial < 1)) e.push("parcial fora de (0,1) em " + o.id);
      if (o && o.certa && o.parcial != null) e.push("opção certa não tem parcial: " + o.id);
    });
    if (!v.opcoes.some(o => o && o.certa === true)) e.push("nenhuma opcao certa");
  }
  /* Devolve a lista de problemas da variante ([] = está tudo certo) */
  A._validar = v => {
    const e = [];
    if (!v || typeof v !== "object") return ["variante vazia"];
    ["id", "titulo", "enunciado", "porque", "dica"].forEach(k => { if (!str(v[k])) e.push("falta " + k); });
    if (!A.TIPOS.includes(v.tipo)) { e.push("tipo inválido: " + v.tipo); return e; }
    if (v.cena != null && (typeof v.cena !== "object" || !str(v.cena.tipo))) e.push("cena sem tipo");
    else if (v.cena && !cenas[v.cena.tipo]) e.push(`cena "${v.cena.tipo}" não registrada (chame registrarCena antes)`);
    if ((v.tipo === "grifar" || v.tipo === "inspecionar") && !v.cena) e.push("falta cena");
    const ph = v.cena ? marcadores(v.cena) : new Set();
    if (v.tipo === "grifar") {
      if (!Array.isArray(v.trechos) || !v.trechos.length) e.push("falta trechos");
      else {
        const ids = new Set();
        v.trechos.forEach((t, i) => {
          const tx = Array.isArray(t && t.texto) ? t.texto : [t && t.texto];
          if (!t || !str(t.id) || !tx.length || !tx.every(str) || typeof t.suspeito !== "boolean" || !str(t.porque)) e.push(`trecho ${i} incompleto`);
          else if (ids.has(t.id)) e.push("trecho repetido " + t.id);
          else { ids.add(t.id); if (!ph.has(t.id)) e.push(`trecho ${t.id} não aparece na cena como {{${t.id}}}`); }
        });
      }
    } else if (v.tipo === "inspecionar") {
      if (!Array.isArray(v.links) || !v.links.length) e.push("falta links");
      else v.links.forEach((l, i) => {
        if (!l || !str(l.id) || !str(l.texto) || !str(l.href)) e.push(`link ${i} incompleto`);
        else if (!ph.has(l.id)) e.push(`link ${l.id} não aparece na cena`);
      });
      validarOpcoes(v, e);
    } else if (v.tipo === "decidir") validarOpcoes(v, e);
    else if (v.tipo === "ordenar") {
      if (!Array.isArray(v.passos) || v.passos.length < 4) e.push("precisa de ≥4 passos");
      else { const ids = new Set(); v.passos.forEach((p, i) => { if (!p || !str(p.id) || !str(p.texto)) e.push(`passo ${i} incompleto`); else if (ids.has(p.id)) e.push("passo repetido " + p.id); else ids.add(p.id); }); }
    }
    return e;
  };
  A._validarModulo = m => {
    const e = [];
    if (!m || !str(m.id) || !str(m.nome) || !str(m.icone)) return ["módulo sem id/nome/icone"];
    if (!A.ICONES.includes(m.icone)) e.push("ícone fora da lista A.ICONES: " + m.icone);
    if (!Array.isArray(m.posicoes) || m.posicoes.length !== 4) return ["módulo precisa de exatamente 4 posições"];
    const ids = new Set();
    m.posicoes.forEach((p, i) => {
      if (!Array.isArray(p) || p.length < 3) { e.push(`posição ${i + 1} precisa de ≥3 variantes`); return; }
      const tipos = new Set(p.map(v => v && v.tipo));
      if (tipos.size !== 1) e.push(`posição ${i + 1} mistura tipos`);
      p.forEach(v => {
        A._validar(v).forEach(x => e.push(`${(v && v.id) || "?"}: ${x}`));
        if (v && v.id) { if (ids.has(v.id)) e.push("variante repetida " + v.id); ids.add(v.id); }
      });
    });
    return e;
  };

  /* ----------------------------- Registro ----------------------------- */
  const ordemPlan = id => { const i = A.PLANEJADOS.findIndex(p => p.id === id); return i < 0 ? 99 : i; };
  A.registrarModulo = m => {
    const e = A._validarModulo(m);
    if (e.length) throw new Error("Academia: módulo " + (m && m.id) + " inválido — " + e.slice(0, 5).join("; "));
    const i = registrados.findIndex(x => x.id === m.id);
    if (i >= 0) registrados[i] = m; else registrados.push(m);
    registrados.sort((a, b) => ordemPlan(a.id) - ordemPlan(b.id));
    if (typeof A._aoRegistrar === "function") A._aoRegistrar();
    return m;
  };
  A.modulos = () => registrados.slice();
  A.registrarCena = (tipo, fn) => { cenas[tipo] = fn; };
  /* Cena genérica: só um texto (serve de reserva para qualquer módulo) */
  A.registrarCena("texto", (c, ctx) => `<div class="ac-cena-texto">${c.titulo ? `<p class="ac-cena-tit">${ctx.esc(c.titulo)}</p>` : ""}<p>${ctx.texto(c.corpo || "")}</p>${ctx.status()}</div>`);

  /* ----------------------------- Sorteio ----------------------------- */
  /* RNG com semente (mulberry32), para testes determinísticos */
  A._rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const embaralhar = (lista, r) => { const a = lista.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  A._embaralhar = embaralhar;
  /* Prepara uma variante para esta tentativa: escolhe o texto dos trechos, embaralha opções e passos */
  function preparar(v, r) {
    const at = clone(v);
    if (at.tipo === "grifar") at.trechos.forEach(t => { if (Array.isArray(t.texto)) t.texto = t.texto[Math.floor(r() * t.texto.length)]; });
    if (at.opcoes) at.opcoes = embaralhar(at.opcoes, r);
    if (at.tipo === "ordenar") {
      const certa = at.passos.map(p => p.id);
      let ini = embaralhar(certa, r);
      if (ini.join("|") === certa.join("|")) ini = ini.slice(1).concat(ini[0]); // nunca começa já na ordem certa
      at.inicial = ini;
    }
    return at;
  }
  /* modulos: lista de módulos; anterior: sorteio anterior (ou array de ids de variantes); rng: () => [0,1).
     Devolve { itens: [{ moduloId, moduloNome, moduloIdx, pos, at }], ids: [...] } sem mexer nos módulos. */
  A._sortear = (modulos, anterior, rng) => {
    const r = rng || Math.random;
    const usados = new Set(Array.isArray(anterior) ? anterior : anterior && anterior.ids ? anterior.ids : []);
    const itens = [];
    (modulos || []).forEach((m, mi) => m.posicoes.forEach((vars, pi) => {
      const novas = vars.filter(v => !usados.has(v.id)), base = novas.length ? novas : vars;
      const v = base[Math.floor(r() * base.length)];
      itens.push({ moduloId: m.id, moduloNome: m.nome, moduloIdx: mi, pos: pi, at: preparar(v, r) });
    }));
    return { itens, ids: itens.map(x => x.at.id) };
  };

  /* Resumo do sorteio (só ids, na ordem mostrada) e o caminho de volta. Módulo ou caso que não existe mais: null */
  A._resumir = s => s.itens.map(x => { const r = { m: x.moduloId, p: x.pos, id: x.at.id }; if (x.at.opcoes) r.o = x.at.opcoes.map(o => o.id); if (x.at.inicial) r.ini = x.at.inicial.slice(); if (x.at.tipo === "grifar") r.t = x.at.trechos.map(t => t.texto); return r; });
  A._remontar = (modulos, resumo) => {
    const itens = [], mesmos = (a, b) => Array.isArray(a) && a.length === b.length && new Set(a).size === a.length && b.every(k => a.includes(k));
    if (!Array.isArray(resumo) || resumo.length !== (modulos || []).reduce((n, m) => n + m.posicoes.length, 0)) return null;
    for (const m of modulos) for (let pi = 0; pi < m.posicoes.length; pi++) {
      const r = resumo[itens.length], v = r && r.m === m.id && r.p === pi && m.posicoes[pi].find(x => x.id === r.id); if (!v) return null;
      const at = clone(v);
      if (at.opcoes) { if (!mesmos(r.o, at.opcoes.map(o => o.id))) return null; at.opcoes = r.o.map(id => at.opcoes.find(o => o.id === id)); }
      if (at.tipo === "ordenar") { if (!mesmos(r.ini, at.passos.map(p => p.id))) return null; at.inicial = r.ini.slice(); }
      if (at.tipo === "grifar") { if (!Array.isArray(r.t) || r.t.length !== at.trechos.length) return null; for (let k = 0; k < r.t.length; k++) { const t = at.trechos[k], op = Array.isArray(t.texto) ? t.texto : [t.texto]; if (!op.includes(r.t[k])) return null; t.texto = r.t[k]; } }
      itens.push({ moduloId: m.id, moduloNome: m.nome, moduloIdx: modulos.indexOf(m), pos: pi, at });
    }
    return { itens, ids: itens.map(x => x.at.id) };
  };
  /* Confere o retrato guardado na aba e refaz as notas pelas respostas (o número guardado não vale sozinho) */
  A._retratoOk = (g, modulos) => {
    if (!g || g.v !== 1 || !Array.isArray(g.resps) || !Array.isArray(g.ajudas) || !(g.i >= 0)) return null;
    if (!(Date.now() - g.em < 6 * 36e5 && g.em - Date.now() < 6e4)) return null; // aba reaberta muito depois: começa do zero
    const s = A._remontar(modulos, g.itens); if (!s || !Number.isInteger(g.i) || g.i >= s.itens.length) return null;
    const feitas = g.fim ? s.itens.length : g.i + (g.rev ? 1 : 0); if (g.resps.length < feitas) return null;
    const resps = g.resps.slice(0, feitas), serve = (at, x) => at.tipo === "ordenar" ? Array.isArray(x) && x.length === at.passos.length && at.passos.every(p => x.includes(p.id)) : at.tipo === "grifar" ? Array.isArray(x) && x.every(id => at.trechos.some(t => t.id === id)) : at.opcoes.some(o => o.id === x);
    if (!resps.every((x, k) => serve(s.itens[k].at, x))) return null;
    const fim = g.fim ? +g.fim : 0; if (g.fim && !(fim > 0 && fim <= Date.now() + 6e4)) return null;
    return { v: 1, em: g.em, fim, i: g.i, rev: !!g.rev, resp: g.rev ? resps[g.i] : null, resps, notas: resps.map((x, k) => A._pontuar(s.itens[k].at, x)), ajudas: g.ajudas.slice(0, s.itens.length).map(Boolean), itens: g.itens };
  };

  /* Ids já usados nesta página. Quando os casos de uma posição acabam, ela recomeça só com o da última vez marcado. */
  A._vistos = (modulos, antes, s) => {
    const v = new Set(Array.isArray(antes) ? antes : []); s.ids.forEach(id => v.add(id));
    (modulos || []).forEach(m => m.posicoes.forEach(vars => { if (vars.every(x => v.has(x.id))) vars.forEach(x => { if (!s.ids.includes(x.id)) v.delete(x.id); }); }));
    return [...v];
  };

  /* ----------------------------- Nota ----------------------------- */
  const limita = x => Math.max(0, Math.min(1, x));
  A._pontuar = (at, resposta) => {
    if (!at) return 0;
    if (at.tipo === "grifar") {
      const marc = new Set(Array.isArray(resposta) ? resposta : []), sus = at.trechos.filter(t => t.suspeito);
      const certos = sus.filter(t => marc.has(t.id)).length, errados = at.trechos.filter(t => !t.suspeito && marc.has(t.id)).length;
      if (!sus.length) return limita(1 - 0.5 * errados);
      return limita((certos - errados) / sus.length);
    }
    if (at.tipo === "ordenar") {
      const pos = {}; (Array.isArray(resposta) ? resposta : []).forEach((id, i) => { pos[id] = i; });
      const ids = at.passos.map(p => p.id);
      if (!ids.every(id => id in pos)) return 0;
      let bons = 0, total = 0;
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { total++; if (pos[ids[i]] < pos[ids[j]]) bons++; }
      return total ? bons / total : 0;
    }
    const o = (at.opcoes || []).find(x => x.id === resposta);
    if (!o) return 0;
    return o.certa ? 1 : typeof o.parcial === "number" ? limita(o.parcial) : 0;
  };
  /* Média das notas (0..1) em %, com 1 casa */
  A._percent = notas => { const n = (notas || []).filter(x => typeof x === "number"); return n.length ? Math.round(n.reduce((a, b) => a + b, 0) / n.length * 1000) / 10 : 0; };
  A._passou = p => typeof p === "number" && p >= A.LIMIAR;
  /* O certificado pede a trilha inteira: todos os módulos PLANEJADOS nesta tentativa e
     todas as atividades respondidas (uma nota numérica para cada uma) */
  A._completa = d => !!d && d.respondidas === true && A.PLANEJADOS.every(p => (d.modulos || []).some(m => m.id === p.id));
  /* Libera o certificado: trilha completa e média ≥ 70% */
  A._libera = d => A._completa(d) && A._passou(d.percent);
  A._fmt = p => (Number.isInteger(p) ? String(p) : p.toFixed(1).replace(".", ","));

  /* Código de conferência: 8 caracteres base32 (Crockford) de um hash de "nome|data ISO|percent" */
  const B32 = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  /* "16 de dezembro de 2026, às 14:32" (horário local): a data como sai no certificado */
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const p2 = n => String(n).padStart(2, "0");
  A._dataBR = d => `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}, às ${p2(d.getHours())}:${p2(d.getMinutes())}`;
  /* nome, data e nota como estão impressos (A._codigo(nome, A._dataBR(d), A._fmt(p))) */
  A._codigo = (nome, data, nota, ajuda) => {
    const s = String(nome) + "|" + String(data) + "|" + String(nota) + (ajuda ? "|IA" : "");
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    let n = (h1 >>> 0) * 256 + ((h2 >>> 0) & 255), out = "";
    for (let i = 0; i < 8; i++) { out = B32[n % 32] + out; n = Math.floor(n / 32); }
    return out;
  };

  /* Conferir um certificado: recalcula o código a partir do que está impresso.
     o = { nome, data: "AAAA-MM-DD", hora: "HH:MM", nota: "77,6" (ou 77.6, 77,6%), codigo: "ABCD-1234" }
     Devolve { ok, erro, dados } — ok: true quando o código bate com nome, data, hora e nota.
     dados: só o que o código confirma, para baixar a 2ª via (as notas por módulo não estão no código).
     Vem null se não bate ou se a nota não daria certificado. */
  A._conferir = o => {
    o = o || {};
    const nome = String(o.nome == null ? "" : o.nome).replace(/\s+/g, " ").trim();
    const md = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(o.data || "").trim()), mh = /^(\d{1,2}):(\d{2})/.exec(String(o.hora || "").trim());
    const nt = String(o.nota == null ? "" : o.nota).replace(/[%\s]/g, "").replace(",", "."), num = Number(nt);
    const cod = String(o.codigo == null ? "" : o.codigo).toUpperCase().replace(/[^0-9A-Z]/g, "");
    if (nome.length < 2) return { ok: false, erro: "Digite o nome como está no certificado." };
    if (!md || !mh) return { ok: false, erro: "Preencha a data e a hora da conclusão." };
    if (!nt || !isFinite(num) || num < 0 || num > 100) return { ok: false, erro: "Digite a nota final, por exemplo 77,6." };
    if (cod.length !== 8) return { ok: false, erro: "O código tem 8 letras e números, como ABCD-1234." };
    const d = new Date(+md[1], +md[2] - 1, +md[3], +mh[1], +mh[2]);
    const nota = A._fmt(Math.round(num * 10) / 10);
    const ok = A._codigo(nome, A._dataBR(d), nota, !!o.ajuda) === cod, percent = Math.round(num * 10) / 10;
    return { ok, erro: "", dados: ok && A._passou(percent) && A._nome(nome).ok ? { nome, concluidoEm: d, percent, ajudaIA: !!o.ajuda, codigo: cod, modulos: [], segundaVia: true } : null };
  };

  /* Nome: obrigatório, 2 a 60 caracteres depois de tirar espaços das pontas (espaços repetidos viram um) */
  A._nome = s => {
    const nome = String(s == null ? "" : s).replace(/\s+/g, " ").trim();
    if (nome.length < 2) return { ok: false, nome, erro: "Digite seu nome (pelo menos 2 letras). Ele só aparece no certificado." };
    if (nome.length > 60) return { ok: false, nome, erro: "O nome pode ter até 60 caracteres." };
    return { ok: true, nome, erro: "" };
  };

  /* Dados que vão para o certificado (js/academia-certificado.js desenha o PNG a partir deles) */
  A._dados = (nome, quando, sorteio, notas, ajudas) => {
    const ajudaIA = Array.isArray(ajudas) && ajudas.some(Boolean);
    const percent = A._percent(notas), mods = [];
    sorteio.itens.forEach((it, i) => {
      let m = mods.find(x => x.id === it.moduloId);
      if (!m) { m = { id: it.moduloId, nome: it.moduloNome, notas: [] }; mods.push(m); }
      m.notas.push(notas[i]);
    });
    const respondidas = Array.isArray(notas) && notas.length === sorteio.itens.length && notas.every(n => typeof n === "number" && isFinite(n));
    return { nome, concluidoEm: quando, percent, respondidas, modulos: mods.map(m => ({ id: m.id, nome: m.nome, percent: A._percent(m.notas) })), ajudaIA, dicas: ajudaIA ? ajudas.filter(Boolean).length : 0, codigo: A._codigo(nome, A._dataBR(quando), A._fmt(percent), ajudaIA) };
  };
  /* A.onCertificado(dados, el) vem de js/academia-certificado.js: desenha o PNG dentro do bloco #ac-cert */

  /* Dica da Lumi: aparece depois de A.DICA_MS numa atividade sem resposta. Mostra o caminho, sem entregar tudo. */
  A.DICA_MS = 120000;
  A._dica = at => {
    if (!at) return "";
    const erradas = (at.opcoes || []).filter(o => !o.certa && o.parcial == null);
    const descarta = erradas.length ? ` Uma opção você já pode descartar: <b>“${esc(erradas[0].texto)}”</b>.` : "";
    if (at.tipo === "grifar") {
      const sus = (at.trechos || []).filter(t => t.suspeito);
      if (!sus.length) return "Leia com calma: nem toda mensagem é golpe. Confira quem enviou, o endereço dos links e se o pedido combina com o que você esperava antes de marcar qualquer coisa.";
      return `Aqui há <b>${sus.length} trecho${sus.length > 1 ? "s" : ""} suspeito${sus.length > 1 ? "s" : ""}</b>. Para começar, procure algo assim: ${esc(sus[0].porque)}`;
    }
    if (at.tipo === "inspecionar") return "Passe o mouse (ou toque) no link e leia o endereço que aparece na barra de destino. Compare com o nome da empresa: o que vale é o que vem logo antes do .com ou do .com.br." + descarta;
    if (at.tipo === "decidir") return "Pense em quem está pedindo o quê e por qual canal. O caminho seguro quase sempre é confirmar por um canal que você já conhece, sem usar o link ou o telefone da mensagem." + descarta;
    if (at.tipo === "ordenar") return `Comece pelo que <b>corta o prejuízo</b> agora. O primeiro passo é: <b>“${esc((at.passos[0] || {}).texto || "")}”</b>.`;
    return "";
  };

  /* Inglês e espanhol: a tela desenha uma cópia traduzida (js/idiomas-academia.js). O sorteio, as respostas,
     a nota e o andamento guardado na aba continuam no original em português. comModulo: traduz o nome do módulo também */
  A._naLingua = (s, comModulo) => {
    const L = K.i18n; if (!s || !L || !L.copia || !L.completo()) return s;
    return { itens: s.itens.map(x => Object.assign({}, x, { at: L.copia(x.at) }, comModulo ? { moduloNome: L.traduz(x.moduloNome) } : null)), ids: s.ids };
  };

  /* ----------------------------- Desenho (texto HTML, sem tela) ----------------------------- */
  const H = A._html = {};
  const IMG = { tico: ["tico-feliz", "tico-alerta"], siba: ["siba-feliz", "siba-alerta"], lumi: ["lumi-feliz", "lumi-alerta"], concha: ["concha-feliz", "concha-alerta"] };
  const NOMES = { tico: "Tico", siba: "Doutor Siba", lumi: "Lumi", concha: "Concha" };
  H.fala = (quem, rotulo, html, alerta) => `<div class="ac-fala ac-fala-${quem}"><span class="ac-fala-img" aria-hidden="true"><img src="assets/personagens/${IMG[quem][alerta ? 1 : 0]}.webp" alt="" /></span><p><small>${esc(rotulo || NOMES[quem])}</small>${html}</p></div>`;

  /* Contexto que a cena recebe: texto() troca {{id}} por trecho/link e escapa o resto */
  function ctxCena(at, st, e) {
    const trechos = {}, links = {};
    (at.trechos || []).forEach(t => { trechos[t.id] = t; });
    (at.links || []).forEach(l => { links[l.id] = l; });
    const marc = new Set(Array.isArray(st.resp) ? st.resp : []);
    const trecho = t => {
      const m = marc.has(t.id);
      if (!st.revelado) return `<span role="button" tabindex="0" class="ac-trecho" data-trecho="${e(t.id)}" aria-pressed="${m}">${e(t.texto)}</span>`;
      const cls = t.suspeito ? (m ? "acerto" : "faltou") : (m ? "erro" : "ok");
      const tag = { acerto: "✓ suspeito", faltou: "! suspeito (não marcado)", erro: "✗ era ok", ok: "ok" }[cls];
      return `<span class="ac-trecho rev ${cls}">${e(t.texto)} <span class="ac-tag">${tag}</span></span>`;
    };
    const link = l => `<button type="button" class="ac-link" data-link="${e(l.id)}" data-href="${e(l.href)}" aria-describedby="ac-status">${e(l.texto)}</button>`;
    const texto = s => String(s == null ? "" : s).split(/(\{\{[A-Za-z0-9_-]+\}\})/).map(p => {
      const m = p.match(/^\{\{([A-Za-z0-9_-]+)\}\}$/);
      if (m && trechos[m[1]]) return trecho(trechos[m[1]]);
      if (m && links[m[1]]) return link(links[m[1]]);
      return e(p).replace(/\n/g, "<br>");
    }).join("");
    const plano = s => String(s == null ? "" : s).replace(/\{\{([A-Za-z0-9_-]+)\}\}/g, (x, id) => trechos[id] ? trechos[id].texto : links[id] ? links[id].texto : x);
    let temStatus = false;
    const status = (rotulo, ajuda) => { if (temStatus || !(at.links && at.links.length)) return ""; temStatus = true; const r = rotulo || "Destino real"; return `<div class="ac-status" id="ac-status" aria-live="polite" data-rotulo="${e(r)}"><span class="ac-status-rot">${e(r)}:</span> <span class="ac-status-url">${e(ajuda || "passe o mouse, toque ou use Tab num link")}</span></div>`; };
    return { esc: e, texto, plano, status, at, revelado: !!st.revelado, _temStatus: () => temStatus };
  }
  H.cena = (at, st, e) => {
    if (!at.cena) return "";
    const fn = cenas[at.cena.tipo];
    if (!fn) throw new Error("Academia: cena não registrada: " + at.cena.tipo);
    const ctx = ctxCena(at, st, e || esc), html = fn(at.cena, ctx);
    return (at.cena.contexto ? `<p class="ac-contexto"><b>Situação:</b> ${ctx.esc(at.cena.contexto)}</p>` : "") + html + (at.links && at.links.length && !ctx._temStatus() ? ctx.status() : "");
  };
  H.opcoes = (at, st, e) => `<fieldset class="ac-ops"><legend class="ac-perg">${e(at.pergunta)}</legend>${at.opcoes.map((o, i) => {
    const marc = st.resp === o.id, rev = st.revelado;
    const cls = "ac-op" + (rev && o.certa ? " certa" : "") + (rev && marc && !o.certa ? (o.parcial ? " quase" : " errada") : "");
    const nota = rev ? (o.certa ? '<span class="ac-tag">✓ melhor resposta</span>' : marc ? `<span class="ac-tag">${o.parcial ? "~ quase" : "✗ sua resposta"}</span>` : "") : "";
    return `<button type="button" class="${cls}" data-op="${i}" aria-pressed="${marc}"${rev ? " disabled" : ""}><span class="ac-op-letra" aria-hidden="true">${"ABCDEFGH"[i]}</span><span class="ac-op-tx">${e(o.texto)}</span>${nota}</button>`;
  }).join("")}</fieldset>`;
  H.passos = (at, st, e) => {
    const por = {}; at.passos.forEach((p, i) => { por[p.id] = Object.assign({ certo: i }, p); });
    const ordem = Array.isArray(st.resp) ? st.resp : at.inicial;
    return `<ol class="ac-passos" role="list" aria-label="Passos na ordem que você escolheu">${ordem.map((id, i) => {
      const p = por[id], ult = i === ordem.length - 1;
      if (st.revelado) {
        const ok = p.certo === i;
        return `<li class="ac-passo rev ${ok ? "ok" : "fora"}"><span class="ac-passo-n">${i + 1}</span><span class="ac-passo-tx">${e(p.texto)}</span><span class="ac-tag">${ok ? "✓ no lugar" : "posição certa: " + (p.certo + 1)}</span></li>`;
      }
      return `<li class="ac-passo"><span class="ac-passo-n" aria-hidden="true">${i + 1}</span><span class="ac-passo-tx">${e(p.texto)}</span><span class="ac-passo-bts">
        <button type="button" class="btn sm" data-mover="sobe:${i}" aria-label="Subir: ${e(p.texto)}"${i === 0 ? " disabled" : ""}>↑ Subir</button>
        <button type="button" class="btn sm" data-mover="desce:${i}" aria-label="Descer: ${e(p.texto)}"${ult ? " disabled" : ""}>↓ Descer</button></span></li>`;
    }).join("")}</ol>`;
  };
  const TICO = {
    cheio: ["Boa! Você pegou essa.", "Mandou bem! O golpista ia ficar no prejuízo.", "Isso aí! Olho de lince.", "Perfeito, nem piscou."],
    meio: ["Quase lá! Faltou um detalhe.", "Foi por pouco, viu? Olha o que escapou.", "Bom caminho! Vamos ver o que faltou."],
    zero: ["Eita, essa enganou! Acontece: golpe é feito para isso.", "Opa, dessa vez passou. Bora entender o truque?", "Tudo bem errar aqui. É melhor errar no treino do que no e-mail de verdade."]
  };
  H.titulo = n => n >= 1 ? "Acertou!" : n >= 0.5 ? "Quase!" : "Dessa vez não";
  H.detalhe = (at, st, e) => {
    if (at.tipo === "grifar") {
      const marc = new Set(st.resp || []), sus = at.trechos.filter(t => t.suspeito), ruins = at.trechos.filter(t => !t.suspeito && marc.has(t.id));
      const li = t => `<li><b>${e(t.texto)}</b> <span class="ac-tag">${t.suspeito ? (marc.has(t.id) ? "✓ suspeito, você marcou" : "! suspeito, não marcado") : "✗ era ok, você marcou"}</span><br>${e(t.porque)}</li>`;
      const lista = sus.length ? `<p class="ac-sub">Os trechos suspeitos:</p><ul class="ac-lista-rev">${sus.map(li).join("")}</ul>` : `<p class="ac-sub">Neste e-mail não havia nada suspeito. ${marc.size ? "" : "Você não marcou nada: certinho."}</p>`;
      return lista + (ruins.length ? `<p class="ac-sub">Marcados, mas eram normais:</p><ul class="ac-lista-rev">${ruins.map(li).join("")}</ul>` : "");
    }
    if (at.tipo === "ordenar") return `<p class="ac-sub">A ordem certa:</p><ol class="ac-lista-rev">${at.passos.map(p => `<li><b>${e(p.texto)}</b>${p.porque ? "<br>" + e(p.porque) : ""}</li>`).join("")}</ol>`;
    const certa = at.opcoes.find(o => o.certa), minha = at.opcoes.find(o => o.id === st.resp);
    return `<p class="ac-sub">Melhor resposta: <b>${e(certa.texto)}</b></p>` + (minha && !minha.certa ? `<p class="ac-sub">Sobre a sua escolha: ${e(minha.porque)}</p>` : `<p class="ac-sub">${e(certa.porque)}</p>`) + (at.revelar ? `<p class="ac-revelar">${e(at.revelar)}</p>` : "");
  };
  H.feedback = (item, st, nota, e, ultimo, idx) => {
    const at = item.at, k = nota >= 1 ? "cheio" : nota >= 0.5 ? "meio" : "zero", frases = TICO[k];
    return `<section class="ac-fb ${k}" aria-labelledby="ac-fb-t">
      <h3 id="ac-fb-t" class="ac-fb-t" tabindex="-1">${H.titulo(nota)} <span class="ac-fb-nota">Nota: ${A._fmt(Math.round(nota * 1000) / 10)}%</span></h3>
      ${H.fala("tico", "Tico reage", " " + e(frases[(idx || 0) % frases.length]), k === "zero")}
      ${H.detalhe(at, st, e)}
      ${H.fala("siba", "Doutor Siba explica", " " + e(at.porque))}
      ${H.fala("lumi", "Lumi: na vida real", " " + e(at.dica))}
      <div class="ac-acoes"><button type="button" class="btn primary" data-ac="proxima">${ultimo ? "Ver meu resultado" : "Próxima atividade"}</button></div>
    </section>`;
  };
  /* Uma atividade inteira. st = { resp, revelado, nota, aviso } */
  H.atividade = (s, i, st, e) => {
    e = e || esc;
    const item = s.itens[i], at = item.at, total = s.itens.length;
    const noMod = s.itens.filter(x => x.moduloId === item.moduloId), j = noMod.indexOf(item);
    const corpo = at.tipo === "ordenar" ? H.passos(at, st, e) : at.tipo === "grifar" ? "" : H.opcoes(at, st, e);
    return `<div class="panel ac-ativ"><div class="ac-topo">
        <p class="ac-prog" id="ac-prog">Módulo ${item.moduloIdx + 1} · ${e(item.moduloNome)} · Atividade ${j + 1} de ${noMod.length}</p>
        <button type="button" class="btn ghost sm" data-ac="recomecar">Recomeçar</button>
      </div>
      <progress class="ac-barra" max="${total}" value="${i + (st.revelado ? 1 : 0)}" aria-label="Progresso na trilha: atividade ${i + 1} de ${total}"></progress>
      <div id="ac-confirma"></div>
      <div id="ac-dica" aria-live="polite">${H.dica(st, at)}</div>
      <h3 class="ac-q" id="ac-q" tabindex="-1" aria-describedby="ac-prog">${e(at.titulo)}</h3>
      <p class="ac-enun">${e(at.enunciado)}</p>
      ${at.tipo === "grifar" && !st.revelado ? `<p class="ac-ajuda">Clique (ou use Tab e Enter) nos trechos sublinhados que você acha suspeitos. Clique de novo para desmarcar. Se nada for suspeito, não marque nada.</p>` : ""}
      ${H.cena(at, st, e)}
      ${corpo}
      ${st.revelado ? "" : `<p class="ac-aviso" id="ac-aviso" role="alert">${e(st.aviso || "")}</p><div class="ac-acoes"><button type="button" class="btn primary" data-ac="conferir">Conferir</button></div>`}
      <div id="ac-fb-box">${st.revelado ? H.feedback(item, st, st.nota, e, i === total - 1, i) : ""}</div></div>`;
  };
  H.dica = (st, at) => {
    if (!st || st.revelado || !st.dica || st.dica === "recusada") return "";
    if (st.dica === "oferta") return `<div class="ac-dica oferta" role="group" aria-labelledby="ac-dica-t"><img src="assets/personagens/lumi-feliz.webp" alt="" aria-hidden="true" /><div><p id="ac-dica-t"><b>Está difícil? A Lumi tem uma dica.</b> Ela mostra o caminho, sem dar a resposta. Se você aceitar, o certificado diz que você usou dica da Lumi.</p><div class="ac-acoes"><button type="button" class="btn primary sm" data-ac="dica-sim">Ver a dica</button><button type="button" class="btn ghost sm" data-ac="dica-nao">Não, obrigado</button></div></div></div>`;
    return `<div class="ac-dica aceita"><img src="assets/personagens/lumi-feliz.webp" alt="" aria-hidden="true" /><p><small>Dica da Lumi</small>${A._dica(at)}</p></div>`;
  };
  H.confirma = () => `<div class="ac-confirma" role="group" aria-labelledby="ac-conf-t"><p id="ac-conf-t">Recomeçar apaga as respostas desta tentativa. Tem certeza?</p><div class="ac-acoes"><button type="button" class="btn" data-ac="recomecar-nao">Não, continuar</button><button type="button" class="btn primary" data-ac="recomecar-sim">Sim, recomeçar</button></div></div>`;
  /* Lista do que errou: atividade, módulo, o certo e o porquê */
  H.erros = (s, notas, resps, e) => {
    const lst = s.itens.map((it, i) => ({ it, n: notas[i], r: resps[i] })).filter(x => x.n < 1);
    if (!lst.length) return `<p class="ac-sub">Nenhum erro. Você acertou tudo!</p>`;
    return `<ol class="ac-erros">${lst.map(({ it, n, r }) => {
      const at = it.at;
      let certo = "";
      if (at.tipo === "grifar") { const sus = at.trechos.filter(t => t.suspeito); certo = e(sus.length ? "Suspeitos: " + sus.map(t => "“" + t.texto + "”").join(", ") : "Nada era suspeito: o certo era não marcar nada."); }
      else if (at.tipo === "ordenar") certo = "Ordem certa:" + `<ol class="ac-lista-rev">${at.passos.map(p => `<li>${e(p.texto)}</li>`).join("")}</ol>`;
      else certo = e("Melhor resposta: " + at.opcoes.find(o => o.certa).texto);
      return `<li><b>${e(it.moduloNome)} · ${e(at.titulo)}</b> <span class="ac-tag">nota ${A._fmt(Math.round(n * 1000) / 10)}%</span><br>${certo}${at.tipo === "ordenar" ? "" : "<br>"}<span class="ac-porque">${e(at.porque)}</span></li>`;
    }).join("")}</ol>`;
  };
  /* Prévia do certificado com a escolha de cor ao lado */
  H.previa = () => `<div class="ac-cert-lado">
        <div class="ac-cert-prev" id="ac-cert-prev"><p class="ac-cert-esp">Preparando a imagem do certificado…</p></div>
        <fieldset class="ac-cores"><legend>Cor do certificado</legend>
          ${((A.certificado && A.certificado._publicos()) || []).map((t, n) => `<label><input type="radio" name="ac-cor" value="${t.id}"${n ? "" : " checked"} /><i class="ac-cor-am" style="background:linear-gradient(135deg,${t.tons[1]} 25%,${t.tons[2]} 60%,${t.tons[3]})" aria-hidden="true"></i><span>${t.nome}</span></label>`).join("")}
        </fieldset>
      </div>`;
  /* 2ª via, em "Conferir um certificado": só aparece quando o código bate */
  H.via = () => `<h4 class="ac-sub-t" id="ac-via-t">Perdeu a imagem? Baixe de novo</h4>
      ${H.previa()}
      <p class="ac-via-nota" id="ac-via-nota">Esta é uma 2ª via: traz o nome, a data, a hora, a nota final e o código que você acabou de conferir. As notas de cada módulo ficam de fora, porque o ISCA não guarda nada.</p>
      <div class="ac-acoes"><button type="button" class="btn primary" data-cert="baixar" aria-describedby="ac-via-nota">Baixar certificado (PNG)</button></div>
      <p class="ac-cert-msg" id="ac-cert-msg" role="status"></p>`;
  /* Bloco do certificado (prévia + baixar + post no LinkedIn). O PNG, os títulos e o texto entram depois, por onCertificado */
  H.cert = () => `<section class="ac-cert" id="ac-cert" aria-labelledby="ac-cert-t">
      <h4 class="ac-sub-t" id="ac-cert-t">Seu certificado do ISCA</h4>
      ${H.previa()}
      <div class="ac-acoes"><button type="button" class="btn" data-cert="baixar">Baixar certificado (PNG)</button></div>
      <div class="ac-post">
        <h4 class="ac-sub-t">Mostre no LinkedIn</h4>
        <fieldset class="ac-post-tit"><legend>Escolha o título do post</legend>
          ${[0, 1, 2].map(n => `<label><input type="radio" name="ac-titulo" value="${n}"${n ? "" : " checked"} /><span data-titulo="${n}"></span></label>`).join("")}
          <label><input type="radio" name="ac-titulo" value="meu" /><span>Escrever o meu</span></label>
          <input class="input" id="ac-titulo-meu" type="text" maxlength="150" autocomplete="off" aria-label="Seu título para o post" placeholder="Seu título para o post" hidden />
        </fieldset>
        <p class="ac-form-ajuda" id="ac-semnome" role="status"></p>
        <label class="ac-cert-rot" for="ac-linkedin">Como o post vai ficar</label>
        <textarea class="textarea ac-linkedin" id="ac-linkedin" rows="8" readonly spellcheck="false"></textarea>
        <div class="ac-acoes">
          <button type="button" class="btn primary" data-cert="compartilhar" aria-describedby="ac-post-dica">Compartilhar no LinkedIn</button>
          <a class="btn" data-cert="perfil" target="_blank" rel="noopener noreferrer">Adicionar ao perfil</a>
          <button type="button" class="btn ghost" data-cert="copiar">Copiar texto</button>
        </div>
        <p class="ac-form-ajuda ac-post-dica" id="ac-post-dica">O ISCA baixa a imagem na cor escolhida e mostra os passos do post. Nada é publicado sem você confirmar lá.</p>
        <p class="ac-form-ajuda ac-post-dica" id="ac-post-marca" hidden>Para marcar o autor de verdade: no post, apague a última letra do nome, digite de novo e escolha Kaio Zunarelli Tramario na lista que o LinkedIn mostra.</p>
        <p class="ac-cert-msg" id="ac-cert-msg" role="status"></p>
        <section class="ac-passos" id="ac-passos" aria-labelledby="ac-passos-t" hidden>
          <h5 id="ac-passos-t" tabindex="-1">Como postar no LinkedIn</h5>
          <ol>
            <li><p>Abra o LinkedIn. O texto já vai escrito; se não aparecer, volte aqui e use Copiar texto.</p>
              <a class="btn primary" id="ac-passos-abrir" target="_blank" rel="noopener noreferrer">Abrir o LinkedIn</a></li>
            <li id="ac-passos-foto"><p>No post, clique no ícone de foto e escolha o arquivo que o ISCA baixou. Ele costuma ficar na pasta Downloads:</p>
              <b class="ac-passos-arq" id="ac-passos-arq" translate="no"></b>
              <p class="ac-passos-cola" id="ac-passos-cola">A imagem também está copiada: você pode tentar Ctrl+V no post. Se não colar, use o arquivo.</p></li>
            <li><p>Para marcar o autor de verdade: no post, apague a última letra do nome, digite de novo e escolha Kaio Zunarelli Tramario na lista que o LinkedIn mostra.</p></li>
            <li><p>Confira tudo e publique.</p></li>
          </ol>
        </section>
      </div>
    </section>`;
  H.resultado = (nome, s, notas, resps, e, quando, naTela) => { // naTela: o mesmo sorteio, com os textos no idioma escolhido
    e = e || esc;
    const d = A._dados(nome, quando || new Date(), s, notas, H._ajudas), passou = A._passou(d.percent), libera = A._libera(d);
    return `<section class="panel ac-res ${passou ? "ok" : "ops"}" aria-labelledby="ac-res-t">
      <h3 id="ac-res-t" class="ac-res-t" tabindex="-1">${e(nome)}, você fez ${A._fmt(d.percent)}%</h3>
      ${libera
        ? H.fala("tico", "Tico comemora", " Você passou! Com " + A._fmt(d.percent) + "% você ganhou o certificado do ISCA: ele está logo abaixo, pronto para baixar.")
        : passou ? H.fala("siba", "Doutor Siba avisa", " Boa nota! O certificado pede os " + A.PLANEJADOS.length + " módulos da trilha na mesma tentativa.")
        : H.fala("siba", "Doutor Siba incentiva", (d.percent >= 50 ? " Faltou pouco para os " + A.LIMIAR + "%." : " Ainda não deu os " + A.LIMIAR + "%, e tudo bem: é assim que se aprende.") + " Leia o que escapou abaixo e tente de novo: os casos mudam a cada tentativa.", false)}
      ${d.ajudaIA ? `<p class="ac-dica-res">Você usou a dica da Lumi em ${d.dicas} atividade${d.dicas > 1 ? "s" : ""}.${libera ? " O certificado mostra isso ao lado do código." : ""}</p>` : ""}
      <ul class="ac-mods" role="list">${d.modulos.map(m => `<li><span>${e(m.nome)}</span><b>${A._fmt(m.percent)}%</b><progress max="100" value="${m.percent}" aria-label="${e(m.nome)}: ${A._fmt(m.percent)}%"></progress></li>`).join("")}</ul>
      ${libera ? H.cert() : ""}
      <h4 class="ac-sub-t">O que vale revisar</h4>
      ${H.erros(naTela || s, notas, resps, e)}
      <div class="ac-acoes">
        <button type="button" class="btn${libera ? "" : " primary"}" data-ac="tentar">Tentar de novo (casos novos)</button>
        <button type="button" class="btn ghost" data-ac="recomecar">Recomeçar</button>
      </div>
      <div id="ac-confirma"></div>
      <p class="ac-nada">Nada disso é salvo. Ao fechar a página, nome e nota somem.</p>
    </section>`;
  };
  /* O que cada módulo cobre (texto da tela inicial) */
  const TEMAS = {
    email: "Remetente parecido com o verdadeiro, link que leva a outro lugar, anexo disfarçado, troca de conta bancária, pedido de permissão de app e o que fazer se você já digitou a senha.",
    celular: "SMS de entrega e de banco falsos, falso parente no WhatsApp, pedido de código de verificação, ligação de falsa central e Pix por QR Code.",
    redes: "Wi-Fi gêmea e portal que pede senha, app que pede permissão demais, perfil falso de suporte, anúncio de investimento milagroso e vendedor que quer pagamento por fora."
  };
  H.inicio = (mods, nome, erro, e, parada) => {
    e = e || esc;
    const prontos = A.PLANEJADOS.filter(p => mods.some(m => m.id === p.id)).length + mods.filter(m => ordemPlan(m.id) === 99).length;
    const todos = A.PLANEJADOS.map(p => mods.find(m => m.id === p.id) ? Object.assign({ pronto: true }, mods.find(m => m.id === p.id)) : p).concat(mods.filter(m => ordemPlan(m.id) === 99).map(m => Object.assign({ pronto: true }, m)));
    const nAt = todos.length * 4, nVar = mods.reduce((t, m) => t + (m.posicoes || []).reduce((u, p) => u + p.length, 0), 0);
    return `<div class="ac-inicio" id="ac-inicio">
      <div class="ac-inicio-topo">
        <div class="panel ac-como">
          <h3 class="ac-q" id="ac-inicio-t" tabindex="-1">Como funciona a trilha</h3>
          <p class="ac-intro">Você vira o investigador: recebe e-mails, mensagens, ligações, redes Wi-Fi e pedidos de apps na tela, examina cada um como num laboratório e decide o que fazer. Depois de cada resposta, a turma explica o que estava certo, por quê, e a dica para levar para a vida real.${prontos < A.PLANEJADOS.length ? ` Por enquanto, ${prontos === 1 ? "1 módulo está pronto" : prontos + " módulos estão prontos"}; os outros chegam em breve.` : ""}</p>
          <div class="ac-numeros" role="list" aria-label="A trilha em números">
            <div role="listitem"><b>${todos.length}</b><span>módulos</span></div>
            <div role="listitem"><b>${nAt}</b><span>atividades</span></div>
            <div role="listitem"><b>${nVar}</b><span>casos sorteados</span></div>
            <div role="listitem"><b>70%</b><span>para o certificado</span></div>
          </div>
          <h4 class="ac-sub">Os 4 tipos de atividade</h4>
          <ul class="ac-tipos" role="list">
            <li><i data-lucide="highlighter" class="i" aria-hidden="true"></i><span><b>Grifar</b>Clique nos trechos que fazem você desconfiar. Marcar o que é inocente tira pontos.</span></li>
            <li><i data-lucide="scan-search" class="i" aria-hidden="true"></i><span><b>Inspecionar</b>Passe o mouse (ou toque) no link, na rede ou no pedido do app e veja o que ele esconde.</span></li>
            <li><i data-lucide="split" class="i" aria-hidden="true"></i><span><b>Decidir</b>Escolha o que você faria agora, dentro da situação.</span></li>
            <li><i data-lucide="list-ordered" class="i" aria-hidden="true"></i><span><b>Ordenar</b>Coloque os passos de reação na ordem certa, para quando alguém já caiu.</span></li>
          </ul>
          <h4 class="ac-sub">Regras</h4>
          <ul class="ac-regras">
            <li>A nota final é a média das ${nAt} atividades. Com <b>70% ou mais</b>, fazendo os ${todos.length} módulos na mesma tentativa, você libera o <b>certificado do ISCA</b> em imagem (PNG).</li>
            <li>Nem todo caso é golpe: alguns são legítimos, e o certo é perceber isso.</li>
            <li>Cada tentativa sorteia casos diferentes e embaralha as opções. Depois de conferir, não dá para voltar e mudar a resposta.</li>
            <li>Se ficar abaixo de 70%, você vê o que errou e pode tentar de novo com casos novos.</li>
          </ul>
        </div>
        <div class="panel ac-comece">
          <h3 class="ac-q">Comece aqui</h3>
          <form class="ac-form" id="ac-form" novalidate>
            <label for="ac-nome">Seu nome</label>
            <p class="ac-form-ajuda" id="ac-nome-ajuda">Ele aparece só no certificado, do jeito que você escrever.</p>
            <input class="input" id="ac-nome" name="ac-nome" type="text" maxlength="60" autocomplete="off" spellcheck="false" value="${e(nome || "")}" aria-describedby="ac-nome-ajuda ac-nome-erro" aria-invalid="${erro ? "true" : "false"}" required />
            <p class="ac-erro" id="ac-nome-erro" role="alert">${e(erro || "")}</p>
            ${parada ? `<div class="ac-parada" role="group" aria-labelledby="ac-parada-t"><p id="ac-parada-t"><b>Você tem uma trilha parada.</b> <span>${parada.fim ? "Ela já está completa." : `Você parou na atividade ${parada.i + 1} de ${parada.itens.length}.`}</span>${nome ? "" : " <span>Escreva seu nome de novo: ele não fica guardado.</span>"}</p>
              <button type="submit" class="btn primary ac-comecar"><i data-lucide="play" class="i" aria-hidden="true"></i>${parada.fim ? "Ver meu resultado" : "Continuar de onde parei"}</button>
              <button type="button" class="btn ghost sm" data-ac="recomecar">Começar outra trilha</button><div id="ac-confirma"></div></div>` : `<button type="submit" class="btn primary ac-comecar"><i data-lucide="play" class="i" aria-hidden="true"></i>Começar trilha</button>`}
          </form>
          <div class="ac-cert-info">
            <h4 class="ac-sub">O certificado traz</h4>
            <ul role="list">
              <li>Seu nome, a data e a hora em que você concluiu</li>
              <li>A nota final e a nota de cada módulo</li>
              <li>Um código de conferência</li>
            </ul>
            <p class="ac-cert-aviso">É um certificado do ISCA: comprova que você concluiu a trilha. Não é certificação profissional de nenhuma empresa ou instituição.</p>
          </div>
          <p class="ac-nada-mini"><i data-lucide="shield-check" class="i" aria-hidden="true"></i><span><b>Seu nome não é guardado.</b> As respostas ficam só nesta aba, para você poder continuar. Nada é enviado.</span></p>
        </div>
      </div>
      <h3 class="ac-sub ac-mods-tit">Os módulos</h3>
      <ol class="ac-modlista" role="list" aria-label="Módulos da trilha">${todos.map((m, i) => `<li class="ac-mod ${m.pronto ? "pronto" : "breve"}"><div class="ac-mod-cab"><i data-lucide="${e(m.icone)}" class="i" aria-hidden="true"></i><span><b>Módulo ${i + 1} · ${e(m.nome)}</b><small>${m.pronto ? e(m.resumo || "4 atividades") : "em breve"}</small></span><span class="ac-tag">${m.pronto ? "pronto" : "em breve"}</span></div>${TEMAS[m.id] ? `<p class="ac-mod-temas">${e(TEMAS[m.id])}</p>` : ""}</li>`).join("")}</ol>
      <details class="panel ac-conferir" id="ac-conferir-box">
        <summary><i data-lucide="badge-check" class="i" aria-hidden="true"></i><span><b>Conferir um certificado</b><small>Recebeu um certificado da Academia? Veja se nome, data e nota batem com o código.</small></span></summary>
        <form class="ac-conferir-form" id="ac-conferir" novalidate>
          <label>Nome, como está no certificado<input class="input" name="nome" type="text" maxlength="60" autocomplete="off" spellcheck="false" /></label>
          <label>Data da conclusão<input class="input" name="data" type="date" /></label>
          <label>Hora<input class="input" name="hora" type="time" /></label>
          <label>Nota final<input class="input" name="nota" type="text" inputmode="decimal" placeholder="77,6" autocomplete="off" /></label>
          <label>Código de conferência<input class="input mono" name="codigo" type="text" maxlength="9" placeholder="ABCD-1234" autocapitalize="characters" autocomplete="off" spellcheck="false" /></label>
          <label class="ac-conferir-chk"><input type="checkbox" name="ajuda" /> O certificado diz “com dica da Lumi”</label>
          <button type="submit" class="btn">Conferir</button>
        </form>
        <p class="ac-conferir-res" id="ac-conferir-res" role="status"></p>
        <section class="ac-cert ac-via" id="ac-via" aria-labelledby="ac-via-t" hidden></section>
        <p class="ac-top" id="ac-top" hidden><span>Este certificado é desta semana e pode entrar no Top da semana.</span> <a id="ac-top-link" target="_blank" rel="noopener noreferrer">Mande a imagem para Kaio Zunarelli Tramario no LinkedIn.</a></p>
        <p class="ac-conferir-nota">O código é um resumo do nome, da data e da nota: se alguém editar qualquer um deles na imagem, ele deixa de bater. Como tudo roda no seu navegador e nada fica guardado em servidor, a conferência mostra que a imagem não foi alterada, mas não substitui uma certificação oficial.</p>
      </details>
    </div>`;
  };

  /* ----------------------------- Tela (só no navegador) ----------------------------- */
  if (typeof document === "undefined") return;
  const $ = id => document.getElementById(id);
  let ajudas = [], timerDica = null;
  let fim = null, fase = "inicio", nome = "", erroNome = "", sorteio = null, ultimo = null, i = 0, st = null, notas = [], resps = [], bloqueio = { ate: 0, x: -99, y: -99 }, clique = { x: -99, y: -99 };
  /* Clique duplo: logo depois de trocar de tela, um 2º clique de mouse no MESMO lugar (≤250 ms) é ignorado.
     Teclado e cliques em outro ponto passam. */
  const travar = () => { bloqueio = { ate: Date.now() + 250, x: clique.x, y: clique.y }; };
  const travado = e => e.detail > 0 && Date.now() < bloqueio.ate && Math.abs(e.clientX - bloqueio.x) < 40 && Math.abs(e.clientY - bloqueio.y) < 40;
  const icones = () => { if (G.lucide) G.lucide.createIcons(); };
  const palco = () => $("academia-palco");
  const placar = t => { const p = $("ac-placar"); if (p) { p.textContent = ""; setTimeout(() => { p.textContent = t; }, 30); } };
  const topo = () => { const v = $("view-academia"); if (v && v.getBoundingClientRect().top < 0) G.scrollTo({ top: 0, left: 0, behavior: "instant" }); };
  /* Próxima atividade: encosta o começo dela logo abaixo da barra, em vez de voltar ao topo da página */
  const naAtividade = () => {
    const p = palco(), a = p && p.firstElementChild; if (!a || !a.getBoundingClientRect) return;
    const b = document.querySelector(".topbar"), fixa = b && G.getComputedStyle(b).position === "sticky" ? b.offsetHeight : 0, y = a.getBoundingClientRect().top - fixa - 12;
    if (Math.abs(y) > 8) G.scrollBy({ top: y, left: 0, behavior: "instant" });
  };

  /* Voltar ou recarregar no meio da trilha: o andamento fica na própria aba (history.state), sem o nome, e some com ela.
     Guarda só ids e notas; ao voltar, os casos são remontados e tudo o que não bater é descartado. */
  let guardado = null;
  const mostrarParada = () => { const c = document.querySelector(".ac-parada"); if (c) c.scrollIntoView({ block: "center", behavior: "instant" }); };
  const retrato = () => sorteio && fase !== "inicio" ? { v: 1, em: Date.now(), fim: fase === "resultado" && fim ? fim.getTime() : 0, i, resp: st && st.resp, rev: !!(st && st.revelado), notas: notas.slice(), resps: resps.slice(), ajudas: Array.from(ajudas, x => !!x), itens: A._resumir(sorteio) } : null;
  const comEstado = (metodo, r) => { try { const s = Object.assign({}, G.history.state); if (r) s.academia = r; else delete s.academia; G.history[metodo](s, ""); } catch { /* sem histórico: a trilha segue só na memória */ } };
  const guardar = () => { if (fase !== "inicio") comEstado("replaceState", retrato()); };
  function continuar() {
    const g = guardado, s = g && A._remontar(A.modulos(), g.itens); if (!s) { guardado = null; return false; }
    sorteio = s; ultimo = A._vistos(A.modulos(), ultimo, s); notas = g.notas.slice(); resps = g.resps.slice(); ajudas = g.ajudas.slice(); i = g.i;
    if (g.fim) { fase = "resultado"; fim = new Date(g.fim); st = null; }
    else { fase = "atividade"; novoEstado(); if (g.resp != null) st.resp = Array.isArray(g.resp) ? g.resp.slice() : g.resp; if (g.rev) { st.revelado = true; st.nota = notas[i]; clearTimeout(timerDica); } }
    guardado = null; return true;
  }
  // Botão Voltar do navegador: sai da trilha para o começo da Academia, com o convite para continuar; Avançar volta para ela
  if (G.addEventListener) G.addEventListener("popstate", e => {
    const r = A._retratoOk(e.state && e.state.academia, A.modulos());
    if (r) { guardado = r; if (nome) continuar(); else { fase = "inicio"; clearTimeout(timerDica); } }
    else if (fase !== "inicio") { guardado = retrato(); clearTimeout(timerDica); if (typeof A.limparCertificado === "function") A.limparCertificado(); fase = "inicio"; }
    else return;
    desenhar(false); if (K.abrirAcademia && document.body.dataset.view !== "academia") K.abrirAcademia();
    if (fase === "inicio") setTimeout(mostrarParada, 0); else naAtividade();
  });

  function desenhar(foco) {
    const p = palco(); if (!p) return;
    if (fase === "inicio") { p.innerHTML = H.inicio(A.modulos(), nome, erroNome, esc, guardado); icones(); if (foco) (foco === "nome" ? $("ac-nome") : $("ac-inicio-t")).focus(); return; }
    if (fase === "resultado") {
      H._ajudas = ajudas; p.innerHTML = H.resultado(nome, sorteio, notas, resps, esc, fim, A._naLingua(sorteio, true)); icones(); if (foco) $("ac-res-t").focus();
      const d = A._dados(nome, fim, sorteio, notas, ajudas);
      if ($("ac-cert") && A._libera(d) && typeof A.onCertificado === "function") A.onCertificado(d, $("ac-cert"));
      return;
    }
    p.innerHTML = H.atividade(A._naLingua(sorteio), i, st, esc); icones();
    if (foco === "fb") { const h = $("ac-fb-t"); if (h) h.focus(); }
    else if (foco) $("ac-q").focus();
  }
  function comecar() {
    if (!A.modulos().length) return;
    if (typeof A.limparCertificado === "function") A.limparCertificado();
    sorteio = A._sortear(A.modulos(), ultimo, Math.random); ultimo = A._vistos(A.modulos(), ultimo, sorteio);
    const jaTem = !!(G.history && G.history.state && G.history.state.academia); guardado = null;
    i = 0; notas = []; resps = []; ajudas = []; novoEstado(); fase = "atividade"; travar(); comEstado(jaTem ? "replaceState" : "pushState", retrato());
    desenhar(true); topo();
  }
  function novoEstado() { const at = sorteio.itens[i].at; st = { resp: at.tipo === "grifar" ? [] : at.tipo === "ordenar" ? at.inicial.slice() : null, revelado: false, nota: 0, aviso: "", dica: null }; agendarDica(); }
  // Depois de A.DICA_MS sem conferir, a Lumi oferece uma dica (só uma vez por atividade)
  function agendarDica() {
    clearTimeout(timerDica);
    const alvo = i, este = st;
    timerDica = setTimeout(() => {
      if (fase !== "atividade" || st !== este || i !== alvo || st.revelado || st.dica) return;
      st.dica = "oferta"; pintarDica();
      placar("A Lumi tem uma dica para esta atividade. Use o botão Ver a dica, se quiser.");
    }, A.DICA_MS);
  }
  function pintarDica() { const b = $("ac-dica"); if (b && st) b.innerHTML = H.dica(st, A._naLingua(sorteio).itens[i].at); }
  // Trocou o idioma no meio da trilha: só o texto muda. Resposta marcada, cabeçalho aberto e foco continuam
  function trocouIdioma() {
    const p = palco(); if (!p || !p.dataset.pronto || !sorteio) return;
    if (fase === "resultado") { const l = p.querySelector(".ac-erros"); if (l) l.outerHTML = H.erros(A._naLingua(sorteio, true), notas, resps, esc); return; }
    if (fase !== "atividade") return;
    const quais = () => Array.from(p.querySelectorAll("button,[tabindex]")), k = quais().indexOf(document.activeElement);
    const conf = $("ac-confirma") ? $("ac-confirma").innerHTML : "", aberto = !!p.querySelector('.ac-cab-bt[aria-expanded="true"]');
    desenhar(false);
    if (conf) $("ac-confirma").innerHTML = conf;
    if (aberto) { const b = p.querySelector(".ac-cab-bt"); if (b) alternar(b); }
    const f = quais()[k]; if (f) f.focus({ preventScroll: true });
  }
  if (K.i18n && K.i18n.aoMudar) K.i18n.aoMudar(trocouIdioma);
  function alternar(t) { const alvo = $(t.dataset.alterna); if (alvo) { const abre = alvo.hidden; alvo.hidden = !abre; t.setAttribute("aria-expanded", String(abre)); t.textContent = abre ? "Esconder cabeçalho" : "Ver cabeçalho"; } }
  function conferir() {
    if (st.revelado) return;
    const at = sorteio.itens[i].at;
    if ((at.tipo === "decidir" || at.tipo === "inspecionar") && !st.resp) { st.aviso = "Escolha uma opção antes de conferir."; const a = $("ac-aviso"); if (a) a.textContent = st.aviso; return; }
    clearTimeout(timerDica);
    st.nota = A._pontuar(at, st.resp); st.revelado = true; notas[i] = st.nota; resps[i] = Array.isArray(st.resp) ? st.resp.slice() : st.resp;
    travar(); guardar();
    desenhar("fb");
    if (G.innerWidth <= 760) { const h = $("ac-fb-t"); if (h && h.getBoundingClientRect) G.scrollBy({ top: h.getBoundingClientRect().top - 200, left: 0, behavior: "instant" }); } // celular: a explicação aparece sem procurar
    placar(`${H.titulo(st.nota)} Nota desta atividade: ${A._fmt(Math.round(st.nota * 1000) / 10)}%. Média até agora: ${A._fmt(A._percent(notas))}%.`);
  }
  function proxima() {
    if (!st.revelado) return;
    travar();
    if (i >= sorteio.itens.length - 1) { fase = "resultado"; fim = new Date(); desenhar(true); const d = A._dados(nome, fim, sorteio, notas, ajudas), pc = d.percent; placar(`Trilha concluída: ${A._fmt(pc)}%. ${A._libera(d) ? "Certificado liberado." : !A._passou(pc) ? "Abaixo de " + A.LIMIAR + "%: dá para tentar de novo." : "O certificado pede os " + A.PLANEJADOS.length + " módulos na mesma tentativa."}`); }
    else { i++; novoEstado(); desenhar(true); }
    guardar(); naAtividade();
  }
  function aoClicar(e) {
    clique = e.detail > 0 ? { x: e.clientX, y: e.clientY } : { x: -99, y: -99 };
    const t = e.target.closest("[data-trecho],[data-op],[data-mover],[data-ac],[data-link],[data-alterna]");
    if (!t || !palco().contains(t)) return;
    if (t.dataset.link != null) { mostrarLink(t); return; }
    if (t.dataset.alterna != null) { alternar(t); return; }
    if (travado(e)) return; // clique duplo logo depois de trocar de tela
    if (t.dataset.trecho != null && st && !st.revelado) {
      const id = t.dataset.trecho, k = st.resp.indexOf(id);
      if (k >= 0) st.resp.splice(k, 1); else st.resp.push(id);
      t.setAttribute("aria-pressed", String(k < 0));
    } else if (t.dataset.op != null && st && !st.revelado) {
      const o = sorteio.itens[i].at.opcoes[+t.dataset.op]; if (!o) return;
      st.resp = o.id; st.aviso = "";
      palco().querySelectorAll("[data-op]").forEach(b => b.setAttribute("aria-pressed", String(b === t)));
      const a = $("ac-aviso"); if (a) a.textContent = "";
    } else if (t.dataset.mover != null && st && !st.revelado) {
      const [dir, n] = t.dataset.mover.split(":"), k = +n, alvo = dir === "sobe" ? k - 1 : k + 1;
      if (!(k >= 0) || alvo < 0 || alvo >= st.resp.length) return;
      [st.resp[k], st.resp[alvo]] = [st.resp[alvo], st.resp[k]];
      const conf = $("ac-confirma") ? $("ac-confirma").innerHTML : ""; // não fecha um "Recomeçar?" aberto
      desenhar(false);
      if (conf && $("ac-confirma")) $("ac-confirma").innerHTML = conf;
      let b = palco().querySelector(`[data-mover="${dir}:${alvo}"]`);
      if (!b || b.disabled) b = palco().querySelector(`[data-mover="${dir === "sobe" ? "desce" : "sobe"}:${alvo}"]`);
      if (b) b.focus();
      placar(`Passo movido para a posição ${alvo + 1} de ${st.resp.length}.`);
    } else if (t.dataset.ac) acao(t.dataset.ac);
  }
  function acao(a) {
    if (a === "conferir") conferir();
    else if (a === "proxima") proxima();
    else if (a === "recomecar") { const c = $("ac-confirma"); if (c) { c.innerHTML = H.confirma(); c.querySelector('[data-ac="recomecar-nao"]').focus(); } }
    else if (a === "recomecar-nao") { const c = $("ac-confirma"); if (c) c.innerHTML = ""; const h = $("ac-q") || $("ac-res-t") || $("ac-nome"); if (h) h.focus(); }
    else if (a === "continuar") { const r = A._nome($("ac-nome").value); if (!r.ok) { nome = $("ac-nome").value; erroNome = r.erro; desenhar("nome"); return; } nome = r.nome; erroNome = ""; if (!continuar()) { desenhar(true); return; } travar(); if (G.history.state && G.history.state.academia) guardar(); else comEstado("pushState", retrato()); desenhar(true); naAtividade(); }
    else if (a === "recomecar-sim") { guardado = null; comEstado("replaceState", null); clearTimeout(timerDica); if (typeof A.limparCertificado === "function") A.limparCertificado(); fase = "inicio"; sorteio = null; st = null; erroNome = ""; travar(); desenhar("nome"); topo(); }
    else if (a === "tentar") comecar();
    else if (a === "dica-sim" && st && !st.revelado) { st.dica = "aceita"; ajudas[i] = true; pintarDica(); const b = $("ac-dica"); if (b) { b.setAttribute("tabindex", "-1"); b.focus(); } }
    else if (a === "dica-nao" && st) { st.dica = "recusada"; pintarDica(); const h = $("ac-q"); if (h) h.focus(); }
  }
  function mostrarLink(b) {
    const s = $("ac-status"); if (!s) return;
    s.classList.add("ativo");
    s.innerHTML = `<span class="ac-status-rot">${esc(s.dataset.rotulo || "Destino real")} de “${esc(b.textContent)}”:</span> <span class="ac-status-url">${esc(b.dataset.href)}</span>`;
  }
  /* 2ª via: d null esconde e solta a imagem */
  function segundaVia(d) {
    const v = $("ac-via"), pode = !!d && typeof A.onSegundaVia === "function";
    if (!v || (!pode && v.hidden)) return;
    if (typeof A.limparCertificado === "function") A.limparCertificado();
    v.hidden = !pode; v.innerHTML = pode ? H.via() : "";
    if (pode) A.onSegundaVia(d, v);
  }
  /* Código do certificado: maiúsculas e o tracinho entram sozinhos, sem tirar o cursor do lugar */
  A._mascara = t => { const c = String(t).toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 8); return c.length > 4 ? c.slice(0, 4) + "-" + c.slice(4) : c; };
  function aoDigitar(e) {
    const f = e.target.form; if (!f || f.id !== "ac-conferir") return;
    $("ac-top").hidden = true; $("ac-conferir-res").textContent = ""; // mudou um dado: o resultado anterior não vale
    segundaVia(null);
    if (e.target.name !== "codigo") return;
    const x = e.target, antes = x.value.slice(0, x.selectionStart).replace(/[^0-9a-z]/gi, "").length;
    x.value = A._mascara(x.value); const p = Math.min(antes, 8); x.setSelectionRange(p > 4 ? p + 1 : p, p > 4 ? p + 1 : p);
  }
  function aoEnviar(e) {
    if (e.target.id === "ac-conferir") {
      e.preventDefault();
      const f = e.target, v = k => f.elements[k].value, r = A._conferir({ nome: v("nome"), data: v("data"), hora: v("hora"), nota: v("nota"), codigo: v("codigo"), ajuda: f.elements.ajuda.checked }), out = $("ac-conferir-res");
      out.className = "ac-conferir-res " + (r.erro ? "erro" : r.ok ? "ok" : "nao");
      out.textContent = r.erro || (r.ok ? "✓ Confere: o código bate com este nome, esta data e esta nota." : "✗ Não confere: o código não bate com estes dados. Confira se digitou tudo como está na imagem (nome com acentos e maiúsculas, hora e nota). Se estiver tudo certo, a imagem pode ter sido alterada.");
      segundaVia(r.dados);
      const T = K.topSemana, url = T ? T._linkedin(T.DADOS.linkedin) : "";
      $("ac-top").hidden = !(r.dados && url && T._naSemana(v("data")));
      if (url) $("ac-top-link").href = url;
      return;
    }
    if (e.target.id !== "ac-form") return;
    e.preventDefault();
    if (guardado) { acao("continuar"); return; } // Enter no nome: com trilha parada, o botão principal é Continuar
    const r = A._nome($("ac-nome").value);
    if (!r.ok) { nome = $("ac-nome").value; erroNome = r.erro; desenhar("nome"); return; }
    nome = r.nome; erroNome = ""; comecar();
  }
  function montar() {
    const p = palco(); if (!p || p.dataset.pronto) return;
    p.dataset.pronto = "1";
    guardado = A._retratoOk(G.history && G.history.state && G.history.state.academia, A.modulos());
    if (guardado) setTimeout(() => { if (guardado && fase === "inicio" && K.abrirAcademia) { K.abrirAcademia(); mostrarParada(); addEventListener("load", () => setTimeout(() => { if (guardado && fase === "inicio") mostrarParada(); }, 60)); } }, 0);
    p.addEventListener("click", aoClicar);
    p.addEventListener("submit", aoEnviar); p.addEventListener("input", aoDigitar);
    // trechos são <span role="button"> (para quebrar a linha como texto): Enter e Espaço também marcam
    p.addEventListener("keydown", e => { const t = e.target.closest && e.target.closest("span[data-trecho]"); if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); t.click(); } });
    ["mouseover", "focusin"].forEach(ev => p.addEventListener(ev, e => { const l = e.target.closest && e.target.closest("[data-link]"); if (l) mostrarLink(l); }));
    desenhar(false);
  }
  A._aoRegistrar = () => { if (fase === "inicio" && palco() && palco().dataset.pronto) { const v = $("ac-nome"); if (v) nome = v.value; desenhar(false); } };
  /* Abre a aba (usado pela Lumi e pelo passo a passo) */
  K.abrirAcademia = () => {
    const b = document.querySelector('#nav [data-view="academia"]'); if (b && !b.classList.contains("active")) b.click();
    const h = $("academia-titulo"); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();
})();
