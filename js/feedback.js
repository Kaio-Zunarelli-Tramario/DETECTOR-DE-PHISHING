/* =====================================================================
   ISCA — Treino pessoal
   Você marca "era golpe" / "era legítimo"; a IA retreina na hora.
   Os exemplos ficam SÓ na memória desta aba. Para guardar, você mesmo
   exporta um arquivo .json (com e-mails, links e números mascarados) e
   importa de novo quando quiser. Nada é gravado no navegador.
   ===================================================================== */
(function () {
  const K = window.ISCA;
  const items = []; // [texto, rótulo, campanha, tipo]
  const MAX_ITEMS = 2000, MAX_LEN = 4000;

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

  function apply() {
    const info = K.engine.retrain(items);
    const c = document.getElementById("fb-count");
    if (c) c.textContent = `(${items.length} exemplo${items.length === 1 ? "" : "s"})`;
    const mi = document.getElementById("model-info");
    if (mi) mi.textContent = `Modelo: ${info.docs} amostras · ${info.vocab} termos${items.length ? ` · ${items.length} seus` : ""}`;
    return info;
  }

  function add(result, label) {
    const text = anonymize(((result.sender && result.sender.display) ? result.sender.display + " " : "") + result.content);
    if (!text.trim()) return false;
    const camp = label ? "Marcado por você como golpe" : "Marcado por você como legítimo";
    const type = label && result.attackTypes && result.attackTypes[0] ? result.attackTypes[0].id : null;
    const idx = items.findIndex(x => x[0] === text);
    if (idx >= 0) items.splice(idx, 1);
    items.push([text, label, camp, type]);
    if (items.length > MAX_ITEMS) items.shift();
    apply();
    return true;
  }

  function exportFile() {
    const data = { app: "ISCA", tipo: "treino-pessoal", versao: 1, exportado: new Date().toISOString().slice(0, 10), exemplos: items };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `isca-treino-pessoal-${data.exportado}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function importFile(file) {
    if (!file || file.size > 5 * 1024 * 1024) throw new Error("Arquivo grande demais (máx. 5 MB).");
    const data = JSON.parse(await file.text());
    const list = Array.isArray(data) ? data : data && data.exemplos;
    if (!Array.isArray(list)) throw new Error("Este arquivo não é um treino do ISCA.");
    let n = 0;
    list.forEach(r => {
      if (!Array.isArray(r) || typeof r[0] !== "string" || (r[1] !== 0 && r[1] !== 1)) return;
      const text = anonymize(r[0]);
      if (!text.trim() || items.some(x => x[0] === text)) return;
      const type = typeof r[3] === "string" && K.TYPE_BY_ID[r[3]] ? r[3] : null;
      items.push([text, r[1], r[1] ? "Marcado por você como golpe" : "Marcado por você como legítimo", type]);
      n++;
    });
    while (items.length > MAX_ITEMS) items.shift();
    apply();
    return n;
  }

  K.feedback = { add, exportFile, importFile, count: () => items.length, anonymize };
})();
