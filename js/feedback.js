/* =====================================================================
   ISCA — Treino pessoal
   O que você ensina vale na hora e de três jeitos:
   1) Remetentes de confiança: "Era legítimo" põe o remetente aqui. E-mails
      dele, sem sinal grave, ficam em Baixo.
   2) Bloqueados: "Era golpe" põe o remetente e os sites dos links aqui
      (nunca um site oficial ou muito acessado). Vira alerta crítico.
   3) Exemplos: o texto (com e-mails, CPFs e números mascarados) retreina a IA.
   Tudo fica SÓ na memória desta aba. Para guardar, exporte o arquivo
   isca-treino.json; o mesmo arquivo é aceito pelo site e pela extensão.
   ===================================================================== */
(function () {
  const K = window.ISCA, E = K.engine;
  const T = { exemplos: [], confiaveis: [], bloqueados: [] }; // exemplos: [texto, rótulo, campanha, tipo, {quando, remetente, assunto, antes}]
  const MAX_ITEMS = 2000, MAX_LEN = 4000;
  const hoje = () => new Date().toISOString().slice(0, 10);

  // Mascara dados pessoais antes de guardar o exemplo
  function anonymize(text) {
    return String(text || "")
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
  function confiar(chave, nome, origem) {
    chave = E.chavePerfil(chave); if (!chave) return false;
    semDuplicar(T.confiaveis, chave); semDuplicar(T.bloqueados, chave);
    T.confiaveis.unshift({ chave, nome: nome || "", quando: hoje(), origem: origem || "manual" }); return true;
  }
  function bloquear(chave, motivo, origem) {
    chave = E.chavePerfil(chave); if (!chave || !E.podeBloquear(chave)) return false;
    semDuplicar(T.bloqueados, chave); semDuplicar(T.confiaveis, chave);
    T.bloqueados.unshift({ chave, motivo: motivo || "", quando: hoje(), origem: origem || "manual" }); return true;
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
    const mudou = { label, confiavel: "", bloqueados: [] };
    const rem = result.sender && result.sender.email;
    if (label === 0 && rem && !(result.sender.lookalike)) { if (confiar(rem, result.sender.display, "Era legítimo")) mudou.confiavel = E.chavePerfil(rem); }
    if (label === 1) {
      if (rem && bloquear(rem, "Remetente de um e-mail que você marcou como golpe", "Era golpe")) mudou.bloqueados.push(E.chavePerfil(rem));
      (result.urls || []).forEach(u => { if (u.host && !u.official && bloquear(u.host, "Site de um link num e-mail que você marcou como golpe", "Era golpe")) mudou.bloqueados.push(E.chavePerfil(u.host)); });
      mudou.bloqueados = [...new Set(mudou.bloqueados)];
    }
    mudou.desfazer = () => { const o = JSON.parse(antes); T.exemplos = o.exemplos; T.confiaveis = o.confiaveis; T.bloqueados = o.bloqueados; apply(); };
    apply();
    return mudou;
  }

  // Ensinar sem analisar antes (tela Meu treino): texto colado + rótulo
  function ensinarTexto(texto, label, remetente) {
    const t = anonymize(texto); if (t.trim().length < 15) return false;
    T.exemplos.push([t, label, label ? "Marcado por você como golpe" : "Marcado por você como legítimo", null, { quando: hoje(), remetente: remetente ? E.chavePerfil(remetente) : "", assunto: "", antes: null }]);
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

  // Aceita o arquivo do site e o da extensão (versão 1: só exemplos; versão 2: com as listas)
  function importData(data) {
    const list = Array.isArray(data) ? data : data && data.exemplos;
    if (!Array.isArray(list) && !(data && (data.confiaveis || data.bloqueados))) throw new Error("Este arquivo não é um treino do ISCA.");
    let n = 0;
    (list || []).forEach(r => {
      if (!Array.isArray(r) || typeof r[0] !== "string" || (r[1] !== 0 && r[1] !== 1)) return;
      const text = anonymize(r[0]);
      if (!text.trim() || T.exemplos.some(x => x[0] === text)) return;
      const type = typeof r[3] === "string" && K.TYPE_BY_ID[r[3]] ? r[3] : null;
      const meta = r[4] && typeof r[4] === "object" ? { quando: String(r[4].quando || "").slice(0, 10), remetente: String(r[4].remetente || "").slice(0, 120), assunto: String(r[4].assunto || "").slice(0, 120), antes: typeof r[4].antes === "number" ? r[4].antes : null } : { quando: "", remetente: "", assunto: "", antes: null };
      T.exemplos.push([text, r[1], r[1] ? "Marcado por você como golpe" : "Marcado por você como legítimo", type, meta]);
      n++;
    });
    let nl = 0;
    ((data && data.confiaveis) || []).forEach(x => { const c = E.chavePerfil(x && (x.chave || x)); if (c && !T.confiaveis.some(y => y.chave === c) && confiar(c, x.nome, x.origem)) nl++; });
    ((data && data.bloqueados) || []).forEach(x => { const c = E.chavePerfil(x && (x.chave || x)); if (c && !T.bloqueados.some(y => y.chave === c) && bloquear(c, x.motivo, x.origem)) nl++; });
    while (T.exemplos.length > MAX_ITEMS) T.exemplos.shift();
    apply();
    return { exemplos: n, listas: nl };
  }
  async function importFile(file) {
    if (!file || file.size > 5 * 1024 * 1024) throw new Error("Arquivo grande demais (máx. 5 MB).");
    return importData(JSON.parse(await file.text()));
  }

  K.feedback = {
    add, ensinarTexto, confiar: (c, n) => { const ok = confiar(c, n, "manual"); apply(); return ok; }, bloquear: (c, m) => { const ok = bloquear(c, m, "manual"); apply(); return ok; },
    remover, limpar, exportFile, importFile, importData, dados, anonymize,
    estado: () => T, count: () => T.exemplos.length + T.confiaveis.length + T.bloqueados.length,
    onChange: f => ouvintes.push(f)
  };
})();
