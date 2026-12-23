/* ISCA · Leitura de boleto (texto colado ou print/foto lida pelo OCR)
   Acha a linha digitável mesmo com ruído típico de foto (O no lugar de 0, l no lugar de 1,
   espaços e pontos fora do lugar), confere os dígitos verificadores e mostra
   banco emissor, valor e vencimento. Tudo local; não pontua o risco: só informa. */
(function (K) {
  "use strict";
  const BANCOS = {
    "001": "Banco do Brasil", "004": "Banco do Nordeste", "021": "Banestes", "033": "Santander", "037": "Banpará", "041": "Banrisul",
    "047": "Banese", "070": "BRB", "077": "Inter", "084": "Uniprime", "085": "Ailos", "097": "Credisis", "104": "Caixa",
    "121": "Agibank", "136": "Unicred", "197": "Stone", "208": "BTG Pactual", "212": "Banco Original", "237": "Bradesco",
    "246": "ABC Brasil", "260": "Nubank", "290": "PagBank", "318": "BMG", "323": "Mercado Pago", "336": "C6 Bank",
    "341": "Itaú", "380": "PicPay", "389": "Mercantil do Brasil", "403": "Cora", "422": "Safra", "461": "Asaas",
    "536": "Neon", "623": "Banco Pan", "633": "Rendimento", "637": "Sofisa", "655": "Votorantim", "707": "Daycoval",
    "735": "Neon", "739": "Cetelem", "745": "Citibank", "748": "Sicredi", "756": "Sicoob"
  };
  const SEGMENTOS = { 1: "Prefeitura", 2: "Água e saneamento", 3: "Energia ou gás", 4: "Telefone e internet", 5: "Órgão do governo", 6: "Carnê ou convênio", 7: "Multa de trânsito", 9: "Uso do banco" };

  // ---------- Dígitos verificadores ----------
  function dv10(num) {
    let soma = 0, peso = 2;
    for (let i = num.length - 1; i >= 0; i--) { let p = +num[i] * peso; if (p > 9) p = Math.floor(p / 10) + (p % 10); soma += p; peso = peso === 2 ? 1 : 2; }
    return (10 - (soma % 10)) % 10;
  }
  function soma11(num) { let soma = 0, peso = 2; for (let i = num.length - 1; i >= 0; i--) { soma += +num[i] * peso; peso = peso === 9 ? 2 : peso + 1; } return soma % 11; }
  const dv11Banco = num => { const d = 11 - soma11(num); return d === 0 || d >= 10 ? 1 : d; };          // código de barras bancário
  const dv11Arrec = num => { const r = soma11(num); return r === 0 || r === 1 ? 0 : 11 - r; };          // convênio (contas, tributos)

  // ---------- Datas ----------
  // Fator de vencimento: dias desde 07/10/1997; chegou a 9999 em 21/02/2025 e recomeçou em 1000 no dia 22/02/2025.
  const DIA = 86400000;
  function vencimento(fator, hoje) {
    if (!fator) return null;
    const a = Date.UTC(1997, 9, 7) + fator * DIA, b = fator >= 1000 ? Date.UTC(2025, 1, 22) + (fator - 1000) * DIA : null;
    const agora = (hoje || new Date()).getTime();
    return b !== null && Math.abs(b - agora) < Math.abs(a - agora) ? new Date(b) : new Date(a);
  }
  const fmtData = d => d ? `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}` : "";
  const fmtValor = v => v ? "R$ " + v.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "";

  // ---------- Achar a linha no meio do texto ----------
  // Troca só DENTRO de trechos que já parecem número de boleto (não mexe nas palavras)
  const OCR = { O: "0", o: "0", D: "0", Q: "0", l: "1", I: "1", i: "1", "|": "1", "!": "1", S: "5", s: "5", B: "8", Z: "2", z: "2", G: "6", b: "6", g: "9", q: "9", T: "7" };
  function candidatos(texto) {
    const t = String(texto || ""), out = [];
    // começa num dígito de verdade (assim a última letra de uma palavra, como o "z" de "luz", não vira número)
    const re = /[0-9][0-9OoDQlIi|!SsBZzGbgqT .\-\n]{40,90}/g;
    let m;
    while ((m = re.exec(t))) {
      const bruto = m[0];
      const nDig = (bruto.match(/\d/g) || []).length, nLet = (bruto.match(/[OoDQlIi|!SsBZzGbgqT]/g) || []).length;
      if (nDig < 20 || nDig + nLet < 44 || nLet > 26) continue; // precisa ser quase todo número
      const dig = bruto.replace(/[^0-9OoDQlIi|!SsBZzGbgqT]/g, "").replace(/[^0-9]/g, c => OCR[c] || "");
      out.push({ dig, bruto: bruto.trim(), trocas: (bruto.match(/[OoDQlIi|!SsBZzGbgqT]/g) || []).length });
    }
    return out;
  }

  function lerBancario(d) {
    const c1 = d.slice(0, 10), c2 = d.slice(10, 21), c3 = d.slice(21, 32), dvg = +d[32], fator = +d.slice(33, 37), valor = +d.slice(37, 47) / 100;
    const camposOk = dv10(c1.slice(0, 9)) === +c1[9] && dv10(c2.slice(0, 10)) === +c2[10] && dv10(c3.slice(0, 10)) === +c3[10];
    const barras = d.slice(0, 4) + d[32] + d.slice(33, 47) + c1.slice(4, 9) + c2.slice(0, 10) + c3.slice(0, 10);
    const geralOk = dv11Banco(barras.slice(0, 4) + barras.slice(5)) === dvg;
    const banco = d.slice(0, 3), venc = vencimento(fator);
    return { tipo: "bancario", linha: d, banco, bancoNome: BANCOS[banco] || "", valor, vencimento: venc, vencTxt: fmtData(venc), valorTxt: fmtValor(valor), ok: camposOk && geralOk, camposOk, geralOk };
  }
  function lerArrecadacao(d) {
    const tipoDv = +d[2], f = tipoDv === 6 || tipoDv === 7 ? dv10 : dv11Arrec;
    let ok = true; const barras = [];
    for (let i = 0; i < 4; i++) { const bl = d.slice(i * 12, i * 12 + 11), dv = +d[i * 12 + 11]; if (f(bl) !== dv) ok = false; barras.push(bl); }
    const cb = barras.join("");
    const geralOk = f(cb.slice(0, 3) + cb.slice(4)) === +cb[3];
    const valor = tipoDv === 6 || tipoDv === 8 ? +cb.slice(4, 15) / 100 : 0;
    return { tipo: "arrecadacao", linha: d, segmento: SEGMENTOS[+d[1]] || "Convênio", valor, valorTxt: fmtValor(valor), ok: ok && geralOk, camposOk: ok, geralOk };
  }

  // Sem dígitos conferindo, só conta como boleto se o texto falar de pagamento (evita confundir protocolo comprido)
  const CONTEXTO = /boleto|linha digit|c[oó]digo de barras|pagamento|pagar|pague|vencimento|venc\.|fatura|cobran|benefici[aá]rio|valor do documento/i;
  function ler(texto) {
    const ctx = CONTEXTO.test(String(texto || ""));
    let fraco = null;
    for (const c of candidatos(texto)) {
      const d = c.dig;
      // tenta cada ponto de partida: o OCR às vezes gruda números da linha de cima (ex.: o valor) no começo
      for (let i = 0; i + 47 <= d.length; i++) {
        const t = d.slice(i);
        let r = null;
        if (t[0] === "8" && t.length >= 48) { r = lerArrecadacao(t.slice(0, 48)); if (!r.ok) r = null; }
        if (!r) r = lerBancario(t.slice(0, 47));
        r.trocas = c.trocas;
        if (r.ok) return r;
        if (!fraco && i === 0) fraco = r;
      }
    }
    return fraco && ctx ? fraco : null;
  }

  // ---------- Cartão no resultado ----------
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  function cartao(b, r) {
    if (!b) return "";
    const imp = r && (r.impersonated || [])[0];
    const nomeBanco = b.tipo === "bancario" ? (b.bancoNome ? `${b.banco} · ${b.bancoNome}` : `${b.banco} · banco não listado`) : b.segmento;
    const linhas = [
      [b.tipo === "bancario" ? "Banco que emitiu" : "Tipo de conta", nomeBanco],
      b.valor ? ["Valor", b.valorTxt] : null,
      b.vencTxt ? ["Vencimento", b.vencTxt] : null
    ].filter(Boolean);
    const avisos = [];
    if (!b.ok) avisos.push(b.trocas ? "Os dígitos não conferem. Pode ser erro de leitura da foto: digite a linha no app do banco e veja se ele aceita." : "Os dígitos não conferem: essa linha foi digitada errado ou alterada. Não pague por ela.");
    if (imp && b.bancoNome && !new RegExp(b.bancoNome.split(" ")[0], "i").test(imp.name))
      avisos.push(`A mensagem fala em ${esc(imp.name)}, mas o boleto é do ${esc(b.bancoNome)}. Cobranças às vezes usam outro banco, mas confira o nome de quem recebe antes de pagar.`);
    return `
      <div class="boleto-card ${b.ok ? "ok" : "ruim"}">
        <div class="boleto-h"><i data-lucide="receipt" class="i"></i><b>Boleto encontrado</b><span class="boleto-dv">${b.ok ? "dígitos conferem" : "dígitos não conferem"}</span></div>
        <dl>${linhas.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        ${avisos.map(a => `<p class="boleto-aviso">${a}</p>`).join("")}
        <p class="boleto-dica">Antes de pagar, confira no app do banco o <b>nome de quem recebe</b>. Golpe de boleto troca só o beneficiário: o resto parece igual.</p>
      </div>`;
  }

  // Pix copia e cola ou QR de Pix (lido por K.engine.acharPix): mostra para quem o dinheiro vai
  function cartaoPix(x, r) {
    if (!x) return "";
    const imp = r && (r.impersonated || [])[0];
    const mask = x.tipo === "CPF" ? x.chave.replace(/\D/g, "").replace(/^\d{3}(\d{3})(\d{3})\d{2}$/, "***.$1.$2-**") : x.chave;
    const linhas = [
      ["Quem recebe", x.nome || "não informado"], x.cidade ? ["Cidade", x.cidade] : null,
      ["Valor", x.valor ? fmtValor(x.valor) : "você digita na hora"],
      x.chave ? ["Chave" + (x.tipo ? " (" + x.tipo + ")" : ""), mask] : x.endereco ? ["Cobrança gerada por", x.endereco.split("/")[0]] : null,
      x.descricao ? ["Descrição", x.descricao] : null
    ].filter(Boolean);
    const avisos = [];
    if (!x.ok) avisos.push("O código de conferência não bate: o Pix foi copiado pela metade ou alterado. Não pague por ele.");
    if (imp) avisos.push(`A mensagem fala em ${esc(imp.name)}. Se o nome acima não for o da empresa (ou de uma intermediadora que você conhece), não pague.`);
    return `
      <div class="boleto-card ${x.ok && !(r && r.percent >= 50) ? "ok" : "ruim"}">
        <div class="boleto-h"><i data-lucide="qr-code" class="i"></i><b>Este Pix vai para…</b><span class="boleto-dv">${!x.ok ? "código não confere" : r && r.percent >= 50 ? "não pague" : "código lido inteiro"}</span></div>
        <dl>${linhas.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
        ${avisos.map(a => `<p class="boleto-aviso">${a}</p>`).join("")}
        <p class="boleto-dica">É quem você esperava? O nome escrito no código pode ser inventado: o que vale é o <b>nome que o app do banco mostra</b> antes de você confirmar.</p>
      </div>`;
  }

  // Código de barras (44 dígitos, lido pela câmera) → linha digitável, para usar o mesmo leitor
  function deCodigoDeBarras(cb) {
    cb = String(cb || "").replace(/\D/g, "");
    if (cb.length !== 44) return "";
    if (cb[0] === "8") {
      const f = cb[2] === "6" || cb[2] === "7" ? dv10 : dv11Arrec;
      return [0, 1, 2, 3].map(i => { const b = cb.slice(i * 11, i * 11 + 11); return b + f(b); }).join(" ");
    }
    const livre = cb.slice(19), c1 = cb.slice(0, 4) + livre.slice(0, 5), c2 = livre.slice(5, 15), c3 = livre.slice(15, 25);
    return `${c1}${dv10(c1)} ${c2}${dv10(c2)} ${c3}${dv10(c3)} ${cb[4]} ${cb.slice(5, 19)}`;
  }

  K.boleto = { ler, cartao, cartaoPix, dv10, dv11Banco, dv11Arrec, vencimento, BANCOS, deCodigoDeBarras };
})(typeof window !== "undefined" ? (window.ISCA = window.ISCA || {}) : (globalThis.ISCA = globalThis.ISCA || {}));
