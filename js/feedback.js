/* =====================================================================
   ISCA — Treino pessoal
   O que você ensina vale na hora e de três jeitos:
   1) Remetentes de confiança: "Era legítimo" põe o remetente aqui. E-mails
      dele, sem sinal grave, ficam em Baixo.
   2) Bloqueados: "Era golpe" põe aqui o remetente e os links que o ISCA já
      achou suspeitos (nunca um site oficial, muito acessado, ou um site comum
      só citado na mensagem). Vira alerta crítico.
   3) Exemplos: o texto (com e-mails, CPFs e números mascarados) retreina a IA.
   Tudo fica SÓ na memória desta aba. Para guardar, exporte o arquivo
   isca-treino.json; o mesmo arquivo é aceito pelo site e pela extensão.
   ===================================================================== */
(function () {
  const K = window.ISCA, E = K.engine;
  const T = { exemplos: [], confiaveis: [], bloqueados: [] }; // exemplos: [texto, rótulo, campanha, tipo, {quando, remetente, assunto, antes}]
  // Mesmos tetos da extensão: 500 exemplos já custam uns 2 segundos para treinar
  const MAX_ITEMS = 500, MAX_LEN = 1500, MAX_LISTA = 500, MAX_ARQUIVO = 1024 * 1024;
  const MAX_ANTIGO = 4000; // treinos exportados antes guardavam até 4.000 letras por exemplo: ainda entram, encurtados
  const hoje = () => { const d = new Date(), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

  // Mascara dados pessoais antes de guardar o exemplo
  function anonymize(text) {
    text = String(text || "");
    // Corta antes de procurar (texto gigante travava) e numa palavra inteira, para não sobrar meio CPF sem máscara
    if (text.length > MAX_LEN) { const c = text.slice(0, MAX_LEN), i = c.search(/\s\S*$/); text = i > 0 ? c.slice(0, i) : c; }
    return text
      .replace(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu, "[email]")
      .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[cpf]")
      .replace(/\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, "[cnpj]")
      .replace(/(?:\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[\s.-]?\d{4}\b/g, "[telefone]")
      .replace(/\b\d{5,}\b/g, "[numero]")
      .slice(0, MAX_LEN);
  }

  const ouvintes = [];
  function apply() {
    const info = E.retrain(T.exemplos);
    E.setPerfil(T);
    ouvintes.forEach(f => { try { f(info); } catch { /* tela fechada */ } });
    return info;
  }

  function semDuplicar(lista, chave) { const i = lista.findIndex(x => x.chave === chave); if (i >= 0) lista.splice(i, 1); }
  const curto = (v, n) => typeof v === "string" ? v.slice(0, n) : "";
  const porNaLista = (lista, item) => { lista.unshift(item); if (lista.length > MAX_LISTA) lista.length = MAX_LISTA; };
  function confiar(chave, nome, origem) {
    chave = E.chavePerfil(chave); if (!chave) return false;
    semDuplicar(T.confiaveis, chave); semDuplicar(T.bloqueados, chave);
    porNaLista(T.confiaveis, { chave, nome: curto(nome, 120), quando: hoje(), origem: curto(origem, 60) || "manual" }); return true;
  }
  function bloquear(chave, motivo, origem) {
    chave = E.chavePerfil(chave); if (!chave || !E.podeBloquear(chave)) return false;
    semDuplicar(T.bloqueados, chave); semDuplicar(T.confiaveis, chave);
    porNaLista(T.bloqueados, { chave, motivo: curto(motivo, 160), quando: hoje(), origem: curto(origem, 60) || "manual" }); return true;
  }

  // Link com sinal próprio. "Sem HTTPS", "longo" ou "muitos hífens" existem em site honesto: sozinhos não bloqueiam
  const linkSuspeito = u => !!(u.lookalike || (u.flags || []).some(f => f.sev === "critical" || f.sev === "high" || /assunto de golpe/.test(f.label)));
  // O que "Era golpe" vai bloquear neste e-mail, e o que fica de fora por não ter sinal (pode ser um site honesto só citado)
  function previaBloqueio(result) {
    const vai = new Set(), fica = new Set(), rem = result.sender && result.sender.email && E.chavePerfil(result.sender.email);
    if (rem && E.podeBloquear(rem)) vai.add(rem);
    (result.urls || []).forEach(u => { const c = u.host && !u.official ? E.chavePerfil(u.host) : ""; if (c && E.podeBloquear(c)) (linkSuspeito(u) ? vai : fica).add(c); });
    vai.forEach(c => fica.delete(c));
    return { bloquear: [...vai], deixar: [...fica] };
  }

  // Marca o e-mail analisado. Devolve o que mudou, para a tela mostrar e poder desfazer.
  function add(result, label) {
    const text = anonymize(((result.sender && result.sender.display) ? result.sender.display + " " : "") + result.content);
    if (!text.trim()) return null;
    const antes = JSON.stringify(T);
    const camp = label ? "Marcado por você como golpe" : "Marcado por você como legítimo";
    const type = label && result.attackTypes && result.attackTypes[0] ? result.attackTypes[0].id : null;
    const idx = T.exemplos.findIndex(x => x[0] === text);
    if (idx >= 0) T.exemplos.splice(idx, 1);
    T.exemplos.push([text, label, camp, type, { quando: hoje(), remetente: result.sender && result.sender.email ? E.chavePerfil(result.sender.email) : "", assunto: anonymize(result.subject || "").slice(0, 120), antes: result.percent }]);
    if (T.exemplos.length > MAX_ITEMS) T.exemplos.shift();
    const mudou = { label, confiavel: "", bloqueados: [], naoBloqueados: [] };
    const rem = result.sender && result.sender.email;
    if (label === 0 && rem && !(result.sender.lookalike)) { if (confiar(rem, result.sender.display, "Era legítimo")) mudou.confiavel = E.chavePerfil(rem); }
    if (label === 1) {
      const pv = previaBloqueio(result), chaveRem = rem ? E.chavePerfil(rem) : "";
      mudou.bloqueados = pv.bloquear.filter(c => bloquear(c, c === chaveRem ? "Remetente de um e-mail que você marcou como golpe" : "Site de um link num e-mail que você marcou como golpe", "Era golpe"));
      mudou.naoBloqueados = pv.deixar;
    }
    mudou.desfazer = () => { const o = JSON.parse(antes); T.exemplos = o.exemplos; T.confiaveis = o.confiaveis; T.bloqueados = o.bloqueados; apply(); };
    apply();
    return mudou;
  }

  // Ensinar sem analisar antes (tela Meu treino): texto colado + rótulo
  function ensinarTexto(texto, label, remetente) {
    const t = anonymize(texto); if (t.trim().length < 15) return false;
    T.exemplos.push([t, label, label ? "Marcado por você como golpe" : "Marcado por você como legítimo", null, { quando: hoje(), remetente: remetente ? E.chavePerfil(remetente) : "", assunto: "", antes: null }]);
    if (T.exemplos.length > MAX_ITEMS) T.exemplos.shift();
    if (remetente) label ? bloquear(remetente, "Ensinado por você", "manual") : confiar(remetente, "", "manual");
    apply(); return true;
  }
  function remover(tipo, i) { if (T[tipo] && T[tipo][i]) { T[tipo].splice(i, 1); apply(); } }
  function limpar() { T.exemplos = []; T.confiaveis = []; T.bloqueados = []; apply(); }

  function dados() { return { app: "ISCA", tipo: "treino-pessoal", versao: 2, exportado: hoje(), confiaveis: T.confiaveis, bloqueados: T.bloqueados, exemplos: T.exemplos }; }
  function exportFile() {
    const data = dados();
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `isca-treino-${data.exportado}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // Aceita o arquivo do site e o da extensão (versão 1: só exemplos; versão 2: com as listas).
  // Duas etapas: confere tudo e só então aplica. Arquivo com defeito não entra pela metade.
  const erro = (porque) => new Error("Este arquivo não é um treino do ISCA" + (porque ? ": " + porque : "") + ".");
  const grande = (porque) => new Error("Este treino é grande demais: " + porque + ". Nada foi importado.");
  function importData(data) {
    const soLista = Array.isArray(data);
    if (!data || typeof data !== "object") throw erro();
    const campo = k => { const v = soLista ? (k === "exemplos" ? data : null) : data[k]; if (v === undefined || v === null) return []; if (!Array.isArray(v)) throw erro("a parte “" + k + "” está com defeito"); return v; };
    const exemplos = campo("exemplos"), listas = { confiaveis: campo("confiaveis"), bloqueados: campo("bloqueados") };
    if (!soLista && !["exemplos", "confiaveis", "bloqueados"].some(k => Array.isArray(data[k]))) throw erro();
    if (exemplos.length > MAX_ITEMS) throw grande(`tem ${exemplos.length} exemplos e o máximo é ${MAX_ITEMS}`);
    Object.values(listas).forEach(l => { if (l.length > MAX_LISTA) throw grande(`tem ${l.length} endereços numa lista e o máximo é ${MAX_LISTA}`); });

    // 1ª etapa: conferir
    const vistos = new Set(T.exemplos.map(x => x[0])), novos = [];
    exemplos.forEach((r, i) => {
      if (!Array.isArray(r) || typeof r[0] !== "string" || (r[1] !== 0 && r[1] !== 1)) throw erro(`o exemplo ${i + 1} está com defeito`);
      if (r[0].length > MAX_ANTIGO) throw grande(`o exemplo ${i + 1} tem mais de ${MAX_ANTIGO} letras`);
      const text = anonymize(r[0]); if (!text.trim() || vistos.has(text)) return;
      vistos.add(text);
      const type = typeof r[3] === "string" && Object.prototype.hasOwnProperty.call(K.TYPE_BY_ID, r[3]) ? r[3] : null;
      const m = r[4] && typeof r[4] === "object" ? r[4] : {};
      novos.push([text, r[1], r[1] ? "Marcado por você como golpe" : "Marcado por você como legítimo", type, { quando: curto(m.quando, 10), remetente: curto(m.remetente, 120), assunto: curto(m.assunto, 120), antes: typeof m.antes === "number" && isFinite(m.antes) ? m.antes : null }]);
    });
    if (T.exemplos.length + novos.length > MAX_ITEMS) throw grande(`com os que você já tem, passa de ${MAX_ITEMS} exemplos`);
    const entram = {};
    Object.keys(listas).forEach(k => {
      const tem = new Set(T[k].map(x => x.chave)); entram[k] = [];
      listas[k].forEach((x, i) => {
        const bruto = typeof x === "string" ? x : x && typeof x === "object" ? x.chave : null;
        if (typeof bruto !== "string" || bruto.length > 320) throw erro(`o endereço ${i + 1} de “${k}” está com defeito`);
        const chave = E.chavePerfil(bruto); if (!chave || tem.has(chave) || (k === "bloqueados" && !E.podeBloquear(chave))) return;
        tem.add(chave); entram[k].push({ chave, x: typeof x === "string" ? {} : x });
      });
      if (tem.size > MAX_LISTA) throw grande(`com os que você já tem, passa de ${MAX_LISTA} endereços numa lista`);
    });

    // 2ª etapa: aplicar
    T.exemplos = T.exemplos.concat(novos);
    entram.confiaveis.forEach(({ chave, x }) => confiar(chave, x.nome, x.origem));
    entram.bloqueados.forEach(({ chave, x }) => bloquear(chave, x.motivo, x.origem));
    apply();
    return { exemplos: novos.length, listas: entram.confiaveis.length + entram.bloqueados.length };
  }
  async function importFile(file) {
    if (!file) throw erro();
    if (file.size > MAX_ARQUIVO) throw new Error("Arquivo grande demais (máx. 1 MB). Nada foi importado.");
    let data; try { data = JSON.parse(await file.text()); } catch { throw erro(); }
    return importData(data);
  }

  K.feedback = {
    add, ensinarTexto, confiar: (c, n) => { const ok = confiar(c, n, "manual"); apply(); return ok; }, bloquear: (c, m) => { const ok = bloquear(c, m, "manual"); apply(); return ok; },
    remover, limpar, exportFile, importFile, importData, dados, anonymize, previaBloqueio,
    estado: () => T, count: () => T.exemplos.length + T.confiaveis.length + T.bloqueados.length,
    onChange: f => ouvintes.push(f)
  };
})();
