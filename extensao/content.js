/* =====================================================================
   ISCA — extensão para Gmail e Outlook na web
   Lê o e-mail ABERTO na tela e roda o mesmo motor do site, aqui mesmo.
   Nada do e-mail sai do computador. A internet só é usada pelo background.js
   para baixar a lista pública de golpes (1x por dia) e, se você clicar no botão,
   para consultar a idade de um domínio (vai só o nome do domínio).
   ===================================================================== */
(function () {
  if (window.__iscaLoaded) return;
  window.__iscaLoaded = true;
  const K = window.ISCA, E = K.engine;
  const host = location.hostname;
  const isGmail = host === "mail.google.com" || (host === "localhost" && /gmail/.test(location.search));

  /* ------------------------- Leitura do e-mail ------------------------- */
  // Desembrulha links reescritos pelo provedor (Gmail /url?q=, Outlook SafeLinks)
  function realHref(href) {
    try {
      const u = new URL(href, location.href);
      // Motor do ISCA: Safe Links, Proofpoint, Barracuda, Sophos, Cisco, Google, Facebook, LinkedIn… (destinos opacos ficam como estão)
      const un = E.unwrapUrl && E.unwrapUrl(u.href);
      // Embrulhado demais (mais de 3 camadas): fica o link embrulhado, para o motor avisar que o destino não é verificável
      if (un && un.profundo) return u.href;
      if (un && un.via && !un.opaco && /^https?:/i.test(un.url)) return un.url;
      if (/(^|\.)google\.[a-z.]+$/.test(u.hostname) && u.pathname === "/url") return u.searchParams.get("q") || u.searchParams.get("url") || href;
      if (/safelinks\.protection\.outlook\.com$/.test(u.hostname)) return u.searchParams.get("url") || href;
      return u.href;
    } catch { return href; }
  }

  const visible = el => !!el && el.offsetParent !== null && el.getClientRects().length > 0;
  const lastVisible = sel => [...document.querySelectorAll(sel)].filter(visible).pop() || null;

  function readGmail() {
    const subject = lastVisible("h2.hP");
    const body = lastVisible("div.a3s");
    if (!subject || !body) return null;
    const msg = body.closest(".adn, .gs") || document;
    const from = msg.querySelector("span.gD[email]") || lastVisible("span.gD[email]");
    return {
      sender: from ? `${from.getAttribute("name") || from.textContent.trim()} <${from.getAttribute("email")}>` : "",
      subject: subject.textContent.trim(), bodyEl: body, verified: gmailVerificado(msg, body, from)
    };
  }

  // Selo azul do Gmail ("O remetente deste e-mail confirmou que é o proprietário do domínio…").
  // Só vale o selo do CABEÇALHO, desenhado pelo Gmail: nada dentro do corpo (que o golpista escreve)
  // nem o nome de exibição (que o golpista escolhe) conta.
  const SELO = /(confirmou que (?:e|é) o propriet[aá]rio do dom[ií]nio|remetente verificado|verified sender|verified that they own|owns the domain|verified the domain)/i;
  function gmailVerificado(msg, body, from) {
    if (!msg || msg === document) return false;
    for (const el of msg.querySelectorAll("img, svg, [role='img'], [aria-label], [data-tooltip], [alt]")) {
      if (body.contains(el) || (from && (from === el || from.contains(el)))) continue;
      const attrs = [el.getAttribute("aria-label"), el.getAttribute("data-tooltip"), el.getAttribute("alt"), el.getAttribute("title")].filter(Boolean).join(" ");
      if (SELO.test(attrs)) return true;
      const src = el.getAttribute("src") || "";
      if (el.tagName === "IMG" && /gstatic\.com\/.*verified/i.test(src)) return true;
    }
    return false;
  }

  // Escolhe o remetente entre os textos do cabeçalho. O nome é escrito por quem envia e pode imitar um remetente
  // ("Itaú <seguranca@itau.com.br>" ou só "seguranca@itau.com.br"): o endereço de verdade é sempre o último <…>
  function remetenteOutlook(textos) {
    const FORMAS = [/^[^<>\n]{0,200}<[^<>\s]+@[^<>\s]+>\s*<[^<>\s]+@[^<>\s]+>$/, /^[^<>\n]{0,200}<[^<>\s]+@[^<>\s]+>$/, /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i];
    for (const re of FORMAS) { const t = textos.find(x => re.test(x)); if (t) return t; }
    return "";
  }

  function readOutlook() {
    const body = lastVisible('[id^="UniqueMessageBody"], div[aria-label="Corpo da mensagem"], div[aria-label="Message body"]');
    if (!body) return null;
    const pane = body.closest('[role="main"]') || document;
    const subjEl = pane.querySelector('[role="heading"][aria-level="2"], .allowTextSelection[role="heading"]') || lastVisible('span[title][class*="subject" i]');
    // O remetente aparece como "Nome <email>" no cabeçalho da mensagem
    let sender = "";
    // (nada de dentro do corpo conta: ali quem escreve é o remetente)
    sender = remetenteOutlook([...pane.querySelectorAll('span, div, button')].filter(e => !body.contains(e)).map(e => (e.getAttribute("title") || e.textContent || "").trim()));
    return { sender, subject: subjEl ? subjEl.textContent.trim() : "", bodyEl: body };
  }

  function readSelection() {
    const sel = String(window.getSelection() || "").trim();
    return sel.length > 20 ? { sender: "", subject: "", bodyText: sel } : null;
  }

  // Cerca de 150 caracteres antes e depois do link, no bloco em que ele está
  function emVolta(a) {
    const bloco = a.closest("td, p, li, div") || a.parentElement;
    const t = ((bloco && bloco.innerText) || "").replace(/\s+/g, " "), x = (a.innerText || "").replace(/\s+/g, " ").trim();
    const i = x ? t.indexOf(x) : -1;
    return i < 0 ? t.slice(0, 300) : t.slice(Math.max(0, i - 150), i + x.length + 150);
  }
  // Link desenhado na tela, mas invisível: transparente, minúsculo ou jogado para fora.
  // (O Gmail esconde a parte citada de respostas com display:none: isso não conta, porque não é desenhado.)
  function escondido(a, raiz) {
    const r = a.getBoundingClientRect();
    if (!a.getClientRects().length) return false;
    let op = 1;
    for (let el = a; el && el !== raiz; el = el.parentElement) op *= parseFloat(getComputedStyle(el).opacity || "1");
    const cs = getComputedStyle(a);
    return op < 0.1 || parseFloat(cs.fontSize) < 3 && !a.querySelector("img") || (r.width < 2 && r.height < 2) || r.right < -500 || cs.visibility === "hidden";
  }

  function collect(useSelection) {
    const d = useSelection ? readSelection() : (isGmail ? readGmail() : readOutlook()) || readSelection();
    if (!d) return null;
    const bodyText = d.bodyText || (d.bodyEl.innerText || "").trim();
    const anchors = d.bodyEl ? [...d.bodyEl.querySelectorAll("a[href]")].slice(0, 80).map(a => ({ text: (a.innerText || "").trim().slice(0, 200), href: realHref(a.getAttribute("href")), around: emVolta(a), oculto: escondido(a, d.bodyEl) }))
      .filter(a => /^(https?|javascript|data|blob|vbscript|file):/i.test(a.href)) : [];
    // Links reais (que podem estar escondidos atrás de botões) também entram na análise
    const hrefs = [...new Set(anchors.map(a => a.href))].filter(h => /^https?:/i.test(h) && !bodyText.includes(h)).slice(0, 30);
    return {
      sender: d.sender, subject: d.subject, senderVerified: !!d.verified,
      body: bodyText + (hrefs.length ? "\n\n[Links do e-mail: " + hrefs.join(" ") + "]" : ""),
      anchors, platformChoice: isGmail ? "gmail" : "outlook", source: "extensão (" + (isGmail ? "Gmail" : "Outlook") + ")"
    };
  }

  /* ------------------------------- Interface ------------------------------ */
  const root = document.createElement("div");
  root.id = "isca-ext-root";
  const sh = root.attachShadow({ mode: "closed" });
  sh.innerHTML = `
  <style>
    :host { all: initial; }
    * { box-sizing: border-box; font-family: Inter, "Segoe UI", system-ui, sans-serif; }
    .fab { position: fixed; right: 18px; bottom: 18px; z-index: 2147483646; display: flex; align-items: center; gap: 8px; padding: 9px 14px 9px 10px; border-radius: 999px; border: 1px solid #1d3354; background: #0a1322; color: #e6eefc; font-size: 13px; font-weight: 600; cursor: pointer; box-shadow: 0 10px 30px -10px rgba(0,0,0,.6); }
    .fab:focus-visible { outline: 2px solid #4fb0ff; outline-offset: 2px; }
    .logo { width: 24px; height: 24px; display: block; flex: none; }
    .pct { font-family: ui-monospace, Consolas, monospace; padding: 2px 8px; border-radius: 999px; background: var(--c, #1d3354); color: #04121f; }
    .panel { position: fixed; right: 18px; bottom: 70px; z-index: 2147483647; width: 380px; max-height: 72vh; overflow: auto; border-radius: 16px; border: 1px solid #1d3354; background: #071021; color: #dbe6f8; box-shadow: 0 24px 60px -20px rgba(0,0,0,.7); padding: 16px; font-size: 13px; line-height: 1.45; }
    .hidden { display: none !important; }
    .sim { margin: 0 0 12px; padding: 8px 12px; border: 1px solid #1688ff; border-radius: 8px; background: rgba(22,136,255,.12); color: #8cc4ff; font-size: 12.5px; }
    .top { display: flex; align-items: center; gap: 12px; }
    .big { font-size: 34px; font-weight: 700; color: var(--c); font-family: ui-monospace, Consolas, monospace; }
    .lv { display: inline-block; padding: 3px 10px; border-radius: 999px; border: 1px solid var(--c); color: var(--c); font-weight: 700; letter-spacing: .08em; font-size: 11px; }
    .hl { margin: 12px 0; padding: 9px 12px; border-left: 3px solid var(--c); border-radius: 8px; background: rgba(255,255,255,.04); color: #fff; }
    h4 { margin: 14px 0 6px; font-size: 11px; letter-spacing: .12em; color: #7487a8; text-transform: uppercase; }
    ul { margin: 0; padding-left: 18px; } li { margin: 3px 0; }
    code { font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; background: rgba(255,255,255,.06); padding: 1px 5px; border-radius: 5px; word-break: break-all; }
    .ok { color: #22d39a; }
    .dm { margin-top: 4px; font-family: ui-monospace, Consolas, monospace; font-size: 13px; word-break: break-all; }
    mark.sw { background: #ff3d6e; color: #fff; font-weight: 700; border-radius: 3px; padding: 0 2px; }
    mark.ex { background: rgba(251,191,36,.22); color: #fbbf24; border-radius: 3px; padding: 0 2px; }
    .of { color: #7487a8; font-size: 11.5px; }
    .row { display: flex; gap: 8px; margin-top: 14px; }
    button.b { flex: 1; padding: 8px; border-radius: 10px; border: 1px solid #1d3354; background: #0d1a2e; color: #dbe6f8; cursor: pointer; font-size: 12.5px; }
    button.b:hover { border-color: #1688ff; }
    .foot { margin-top: 10px; font-size: 11px; color: #7487a8; }
    .x { margin-left: auto; background: none; border: 0; color: #7487a8; font-size: 18px; cursor: pointer; }
    .tabs { display: flex; align-items: center; gap: 4px; margin: -4px 0 12px; }
    .tab { padding: 6px 11px; border-radius: 999px; border: 1px solid #1d3354; background: #0d1a2e; color: #9fb0cc; font-size: 12px; font-weight: 600; cursor: pointer; }
    .tab[aria-selected="true"] { background: #1688ff; border-color: #1688ff; color: #fff; }
    .tab:focus-visible, .url:focus-visible, button.b:focus-visible { outline: 2px solid #4fb0ff; outline-offset: 2px; }
    .campo { position: relative; }
    .campo .url { padding-right: 34px; }
    button.limpa { position: absolute; right: 5px; top: 50%; transform: translateY(-50%); width: 24px; height: 24px; border: 0; border-radius: 50%; background: #1d3354; color: #cfe0ff; font-size: 16px; line-height: 24px; padding: 0; cursor: pointer; }
    button.limpa:hover { background: #2a4a78; }
    .url { width: 100%; padding: 9px 11px; border-radius: 10px; border: 1px solid #1d3354; background: #0a1322; color: #e6eefc; font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; }
    .url::placeholder { color: #5b6d8c; }
    button.b.pri { background: #1688ff; border-color: #1688ff; color: #fff; font-weight: 600; }
    .it { display: flex; gap: 9px; margin: 7px 0; align-items: flex-start; }
    .rota { list-style: none; margin: 6px 0 4px; padding: 0; }
    .rota li { position: relative; margin: 0; padding: 0 0 10px 18px; border-left: 2px solid rgba(125,211,252,.25); }
    .rota li:last-child { border-left-color: transparent; }
    .rota li::before { content: ""; position: absolute; left: -6px; top: 3px; width: 10px; height: 10px; border-radius: 50%; background: var(--c); }
    .rota small { display: block; color: #7487a8; font-size: 10.5px; letter-spacing: .06em; text-transform: uppercase; }
    .rota b { word-break: break-all; }
    .rota .rk { margin-left: 6px; padding: 0 6px; border-radius: 99px; font-size: 11px; font-weight: 800; color: #04121f; background: var(--c); }
    .dest { margin-top: 8px; padding: 7px 10px; border-radius: 9px; background: rgba(251,191,36,.1); border: 1px solid rgba(251,191,36,.35); color: #fde68a; font-size: 12px; }
    button.b.mini { margin-top: 6px; padding: 5px 10px; font-size: 11.5px; }
    .opt { display: flex; gap: 7px; align-items: center; margin-top: 14px; color: #9fb0cc; font-size: 11.5px; cursor: pointer; }
    .dica { position: fixed; z-index: 2147483647; width: 320px; padding: 9px 11px; border-radius: 10px; background: #0b1424; border: 1px solid var(--c); color: #e6eefc; font: 12px/1.45 system-ui, sans-serif; box-shadow: 0 8px 24px rgba(0,0,0,.35); pointer-events: none; }
    .dica b { color: var(--c); display: block; margin-bottom: 2px; }
    .lks { display: flex; flex-direction: column; gap: 5px; max-height: 190px; overflow: auto; }
    .lk { display: flex; justify-content: space-between; gap: 10px; text-align: left; padding: 7px 10px; border-radius: 9px; border: 1px solid #1d3354; background: #0d1a2e; color: #e6eefc; font-size: 12px; cursor: pointer; }
    .lk:hover { border-color: #1688ff; }
    .lk b { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .lk span { color: #7487a8; font-family: ui-monospace, Consolas, monospace; font-size: 11px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 55%; }
    .ic { flex: none; width: 18px; height: 18px; margin-top: 1px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 800; color: #04121f; }
  </style>
  <button class="fab" id="fab" title="ISCA — analisar este e-mail (Alt+Shift+I)"><img class="logo" alt="" src="data:image/png;base64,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"><span id="fab-t">Analisar e-mail</span><span class="pct hidden" id="fab-p"></span></button>
  <div class="panel hidden" id="panel" role="dialog" aria-label="Resultado do ISCA"></div>`;
  document.documentElement.appendChild(root);
  const $ = id => sh.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const COLORS = { low: "#22d39a", med: "#fbbf24", high: "#fb7a3c", extreme: "#ff3d6e" };

  let last = null, lastKey = "", lastInput = null;
  const temChrome = typeof chrome !== "undefined" && chrome.storage && chrome.storage.local;
  let lista = null, avisoHover = false;
  /* ---------------- Treino pessoal (o mesmo arquivo do site) ---------------- */
  // Fica no chrome.storage.local deste navegador. Nunca sai do computador.
  let treino = { confiaveis: [], bloqueados: [], exemplos: [] };
  function aplicarTreino(t) {
    treino = { confiaveis: (t && t.confiaveis) || [], bloqueados: (t && t.bloqueados) || [], exemplos: (t && t.exemplos) || [] };
    E.setPerfil(treino); E.retrain(treino.exemplos);
  }
  const hoje = () => new Date().toISOString().slice(0, 10);
  const anon = t => String(t || "").replace(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu, "[email]").replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[cpf]").replace(/(?:\+?55\s?)?\(?\d{2}\)?\s?9?\d{4}[\s.-]?\d{4}\b/g, "[telefone]").replace(/\b\d{5,}\b/g, "[numero]").slice(0, 4000);
  function salvarTreino() { aplicarTreino(treino); if (temChrome) chrome.storage.local.set({ treino }); }
  function ensinar(r, label) {
    const t = anon((r.sender && r.sender.display ? r.sender.display + " " : "") + r.content);
    treino.exemplos = treino.exemplos.filter(x => x[0] !== t);
    treino.exemplos.push([t, label, label ? "Marcado por você como golpe" : "Marcado por você como legítimo", null, { quando: hoje(), remetente: r.sender && r.sender.email ? E.chavePerfil(r.sender.email) : "", assunto: anon(r.subject || "").slice(0, 120), antes: r.percent }]);
    treino.exemplos = treino.exemplos.slice(-2000);
    const tira = (l, c) => l.filter(x => x.chave !== c);
    const feitos = [];
    const marcar = (alvo, motivo) => { const c = E.chavePerfil(alvo); if (!c) return;
      treino.confiaveis = tira(treino.confiaveis, c); treino.bloqueados = tira(treino.bloqueados, c);
      if (label) { if (E.podeBloquear(c)) { treino.bloqueados.unshift({ chave: c, motivo, quando: hoje(), origem: "Era golpe (extensão)" }); feitos.push(c); } }
      else { treino.confiaveis.unshift({ chave: c, nome: (r.sender && r.sender.display) || "", quando: hoje(), origem: "Era legítimo (extensão)" }); feitos.push(c); } };
    const rem = r.sender && r.sender.email;
    if (rem && !(label === 0 && r.sender.lookalike)) marcar(rem, "Remetente de um e-mail que você marcou como golpe");
    if (label) (r.urls || []).forEach(u => { if (u.host && !u.official) marcar(u.host, "Site de um link num e-mail que você marcou como golpe"); });
    salvarTreino();
    return [...new Set(feitos)];
  }
  function exportarTreino() {
    const data = { app: "ISCA", tipo: "treino-pessoal", versao: 2, exportado: hoje(), confiaveis: treino.confiaveis, bloqueados: treino.bloqueados, exemplos: treino.exemplos };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
    a.download = `isca-treino-${data.exportado}.json`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  async function importarTreino(file) {
    const d = JSON.parse(await file.text());
    if (!d || d.app !== "ISCA" || !(Array.isArray(d.exemplos) || d.confiaveis || d.bloqueados)) throw new Error("não é um treino do ISCA");
    const junta = (a, b) => { const m = new Map(a.map(x => [x.chave, x])); (b || []).forEach(x => { const c = E.chavePerfil(x && (x.chave || x)); if (c && !m.has(c)) m.set(c, Object.assign({}, typeof x === "object" ? x : {}, { chave: c })); }); return [...m.values()]; };
    treino.confiaveis = junta(treino.confiaveis, d.confiaveis);
    treino.bloqueados = junta(treino.bloqueados, d.bloqueados).filter(x => E.podeBloquear(x.chave));
    const ja = new Set(treino.exemplos.map(x => x[0]));
    (d.exemplos || []).forEach(x => { if (Array.isArray(x) && typeof x[0] === "string" && (x[1] === 0 || x[1] === 1)) { const t = anon(x[0]); if (!ja.has(t)) { ja.add(t); treino.exemplos.push([t, x[1], x[2] || "", null, x[4] || {}]); } } });
    treino.exemplos = treino.exemplos.slice(-2000);
    salvarTreino();
  }
  if (temChrome) {
    chrome.storage.local.get(["ameacas", "avisoHover", "treino"], d => {
      if (d.treino) aplicarTreino(d.treino);
      if (d.ameacas) { lista = d.ameacas; E.carregarAmeacas(d.ameacas); setTimeout(() => { lastKey = ""; schedule(); }, 0); }
      avisoHover = !!d.avisoHover;
    });
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area !== "local") return;
      if (ch.ameacas && ch.ameacas.newValue) { lista = ch.ameacas.newValue; E.carregarAmeacas(lista); setTimeout(() => { lastKey = ""; schedule(); }, 0); }
      if (ch.avisoHover) avisoHover = !!ch.avisoHover.newValue;
      if (ch.treino) { aplicarTreino(ch.treino.newValue); setTimeout(() => { lastKey = ""; cacheHover.clear(); schedule(); }, 0); }
    });
  }
  function analyze(useSelection) {
    const input = collect(useSelection);
    if (!input) return null;
    lastInput = input;
    const r = E.analyze(input);
    last = r;
    const c = COLORS[r.level.id];
    $("fab").style.setProperty("--c", c);
    $("fab-p").textContent = r.percent + "%"; $("fab-p").classList.remove("hidden");
    $("fab-t").textContent = "ISCA · " + r.level.label;
    return r;
  }

  /* ---------------------------- Aba "Link" ---------------------------- */
  let tab = "email", linkTxt = "", linkRes = null;
  const ICON = { ok: ["✓", "#22d39a"], warn: ["!", "#fbbf24"], bad: ["✕", "#ff3d6e"], unk: ["?", "#7487a8"] };
  const tabsHtml = () => `<div class="tabs" role="tablist">
      <button class="tab" role="tab" data-tab="email" aria-selected="${tab === "email"}">E-mail aberto</button>
      <button class="tab" role="tab" data-tab="link" aria-selected="${tab === "link"}">Conferir link</button>
      <button class="x" id="x" aria-label="Fechar">×</button></div>`;
  // Links do e-mail aberto (um por destino), para conferir com um clique em vez de copiar e colar
  function linksDoEmail() {
    if (!lastInput || !lastInput.anchors) return [];
    const vistos = new Set(), out = [];
    for (const a of lastInput.anchors) {
      let h = ""; try { h = new URL(a.href).hostname; } catch { continue; }
      const chave = a.href.split("?")[0];
      if (vistos.has(chave)) continue; vistos.add(chave);
      out.push({ href: a.href, host: h, text: (a.text || "").replace(/\s+/g, " ").trim().slice(0, 40) });
      if (out.length >= 8) break;
    }
    return out;
  }
  const idades = {}; // resultados da consulta de idade (só desta aba; o background guarda 24 h)
  const ctxLink = () => Object.assign({ idades }, lastInput ? { sender: lastInput.sender, verified: lastInput.senderVerified, anchors: lastInput.anchors } : {});
  function consultarIdade(dominio) {
    if (!temChrome || !chrome.runtime || !chrome.runtime.sendMessage) { idades[dominio] = { erro: "Consulta indisponível aqui." }; conferir(linkTxt); return; }
    idades[dominio] = { carregando: true }; showPanel(last);
    chrome.runtime.sendMessage({ tipo: "idade", dominio }, res => {
      idades[dominio] = res || { erro: "Sem resposta da extensão." };
      conferir(linkTxt);
    });
  }
  // Apaga o link colado e o resultado (botão × e troca de e-mail)
  function limparLink() { linkTxt = ""; linkRes = null; }
  function conferir(txt) {
    linkTxt = txt;
    linkRes = linkTxt ? (K.links ? K.links.analyzeLink(linkTxt, ctxLink()) : { error: "Detector de links indisponível." }) : { error: "Cole um link primeiro." };
    showPanel(last);
  }
  // Para onde o link leva (do clique ao destino), lido só no endereço
  function rotaHtml(r) {
    if (!r.rota || !r.rota.length) return r.destinoFinal ? `<div class="dest">Destino final: <code>${esc(r.destinoFinal)}</code></div>` : "";
    const cor = x => x == null ? "#7dd3fc" : x >= 50 ? "#f87171" : x >= 25 ? "#fbbf24" : "#4ade80";
    const nome = { inicio: "Você clica em", passa: "Passa por", escondido: "Destino escondido", fim: "Chega em" };
    return `<h4>Para onde este link leva</h4><ol class="rota">${r.rota.map((p, i) => `<li style="--c:${cor(i ? p.risco : null)}"><small>${nome[p.tipo]}</small><b>${esc(p.host)}</b>${p.dono && p.dono !== p.host ? `<span class="of"> · quem controla: ${esc(p.dono)}</span>` : ""}${p.risco != null && i ? `<span class="rk">${p.risco}%</span>` : ""}<div class="of">${esc(p.desc)}</div></li>`).join("")}</ol>`
      + (r.preview && temChrome ? `<div class="row" style="margin-top:6px"><button class="b mini" type="button" id="previa">Ver a página sem abrir (prévia online)</button></div><div class="of" style="margin-top:4px">Abre uma aba do ISCA. Lá você confirma antes de qualquer envio; só o endereço do site sai, para o serviço que tira a foto.</div>` : "");
  }
  function linkHtml() {
    const lks = linksDoEmail();
    let out = (lks.length ? `<h4 style="margin-top:0">Links deste e-mail</h4><div class="lks">${lks.map((l, i) => `<button class="lk" type="button" data-lk="${i}" title="${esc(l.href)}"><b>${esc(l.text || l.host)}</b><span>${esc(l.host)}</span></button>`).join("")}</div>
      <p class="of" style="margin:8px 0">Clique num link acima ou cole outro aqui (botão direito → <b>Copiar endereço do link</b>).</p>`
      : `<p class="of" style="margin:0 0 8px">Copie o link (botão direito → <b>Copiar endereço do link</b>) e cole aqui.</p>`) + `<p class="of" style="margin:0 0 8px">O ISCA só lê o endereço: não abre o site e não envia o link.</p>
      <form id="lf"><div class="campo"><input class="url" id="lu" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="Cole o link aqui, ex.: https://exemplo.com/login" value="${esc(linkTxt)}"><button class="limpa${linkTxt ? "" : " hidden"}" id="lx" type="button" title="Apagar o link" aria-label="Apagar o link">×</button></div>
      <div class="row" style="margin-top:8px"><button class="b pri" type="submit">Analisar link</button></div></form>`;
    const r = linkRes;
    if (r && r.error) out += `<p class="hl" style="--c:#fbbf24">${esc(r.error)}</p>`;
    else if (r) {
      const c = COLORS[r.level.id];
      const item = i => {
        const [ch, col] = ICON[i.state] || ICON.unk;
        let desc = i.desc, extra = "";
        // Idade do domínio: só é consultada se você clicar (vai apenas o nome do domínio)
        if (i.title === "Idade do domínio" && i.state === "unk" && r.idadeConsultavel) {
          const st = idades[r.icann] || {};
          desc = st.carregando ? `Consultando ${r.icann}…` : (st.erro ? st.erro + " " : "") + "Site recém-criado é típico de golpe. Descobrir a data exige perguntar ao registro do domínio.";
          extra = st.carregando ? "" : `<button class="b mini" type="button" id="idade" data-dom="${esc(r.icann)}">Consultar idade de ${esc(r.icann)}</button><div class="of" style="margin-top:4px">Envia só “${esc(r.icann)}” para ${/\.br$/.test(r.icann) ? "rdap.registro.br" : "rdap.org"}. Nada do e-mail sai do computador.</div>`;
        } else if (i.title === "Idade do domínio" && i.state === "unk" && /hospedagem/.test(i.desc || "")) desc = "Este endereço fica dentro de um serviço de hospedagem: a idade do serviço não diz nada sobre a página.";
        return `<div class="it"><span class="ic" style="background:${col}">${ch}</span><div><b>${esc(i.title)}</b>${desc ? `<div class="of">${esc(desc)}</div>` : ""}${extra}</div></div>`;
      };
      const grupo = (t, l) => l.length ? `<h4>${t} (${l.length})</h4>${l.map(item).join("")}` : "";
      const its = grupo("Alertas", r.items.filter(i => i.state === "bad" || i.state === "warn"))
        + grupo("Notas", r.items.filter(i => i.state === "unk"))
        + grupo("Verificações aprovadas", r.items.filter(i => i.state === "ok"));
      const m = r.u.marks;
      const mk = !m ? "" : `<div class="dm">${m.parts.map(x => x.k === "ok" || x.k === "plain" ? esc(x.t) : x.k === "miss" ? `<mark class="sw">‸</mark>` : `<mark class="${x.k === "swap" || x.k === "real" ? "sw" : "ex"}" title="${esc(x.hint || "")}">${esc(x.t)}</mark>`).join("")} <span class="of">≠ ${esc(m.official)}</span></div>`;
      const frase = r.score >= 75 ? "Tem cara de golpe. Não abra e não digite nada nele." : r.score >= 50 ? "Arriscado. Só abra se tiver certeza de quem mandou — melhor entrar pelo app ou digitar o site oficial." : r.score >= 25 ? "Atenção: há sinais de cuidado. Confira o domínio antes de abrir." : "Sem sinais de golpe no endereço. Mesmo assim, desconfie se pedirem senha, Pix ou dados.";
      out += `<div class="top" style="margin-top:14px;--c:${c}"><span class="big">${r.score}%</span><div><span class="lv">${esc(r.level.label)}</span><div style="color:#7487a8;font-size:12px;margin-top:4px">risco do link</div></div></div>
        <div class="hl" style="--c:${c}">${esc(frase)}</div>
        <div class="of">Domínio: <code>${esc(r.u.display || r.u.host)}</code></div>${mk}
        ${rotaHtml(r)}
        ${its}`;
    }
    const quando = lista && lista.em ? new Date(lista.em).toLocaleDateString("pt-BR") : "";
    return out + `<label class="opt"><input type="checkbox" id="hov"${avisoHover ? " checked" : ""}${temChrome ? "" : " disabled"}> Mostrar a % de cada link quando eu passar o mouse</label>
      <div class="foot">Analisado neste computador. Nada do e-mail é enviado.${quando ? ` Lista pública de golpes (${esc(lista.fonte)}): ${lista.urls.length} endereços, baixada em ${quando}.` : temChrome ? " A lista pública de golpes ainda não foi baixada." : ""}</div>`;
  }
  function bindLink() {
    const f = sh.getElementById("lf"), u = sh.getElementById("lu");
    if (!f) return;
    // O Gmail/Outlook têm atalhos de teclado: as teclas digitadas aqui não podem vazar para a página
    ["keydown", "keypress", "keyup"].forEach(ev => u.addEventListener(ev, e => e.stopPropagation()));
    const lx = sh.getElementById("lx");
    u.addEventListener("input", () => { linkTxt = u.value; lx.classList.toggle("hidden", !linkTxt); });
    lx.onclick = () => { limparLink(); showPanel(last); const nu = sh.getElementById("lu"); if (nu) nu.focus(); };
    f.addEventListener("submit", e => {
      e.preventDefault(); conferir(u.value.trim());
      const nu = sh.getElementById("lu"); if (nu) nu.focus();
    });
    const lks = linksDoEmail();
    sh.querySelectorAll("[data-lk]").forEach(b => b.onclick = () => conferir(lks[+b.dataset.lk].href));
    const bi = sh.getElementById("idade"); if (bi) bi.onclick = () => consultarIdade(bi.dataset.dom);
    const bp = sh.getElementById("previa"); if (bp && linkRes && linkRes.preview) bp.onclick = () => { try { chrome.runtime.sendMessage({ tipo: "previa", url: linkRes.preview }); } catch { /* extensão recarregada: recarregue a página */ } };
    const hv = sh.getElementById("hov"); if (hv) hv.onchange = () => { avisoHover = hv.checked; if (temChrome) chrome.storage.local.set({ avisoHover }); };
    if (!linkRes) setTimeout(() => u.focus(), 0);
  }

  function showPanel(r) {
    const p = $("panel");
    if (tab === "link") {
      p.style.setProperty("--c", "#1688ff");
      p.innerHTML = tabsHtml() + linkHtml();
    } else if (!r) {
      p.innerHTML = tabsHtml() + `<p>Abra um e-mail (ou selecione o texto dele) e clique de novo.</p><p class="of">Recebeu um link solto (WhatsApp, SMS, e-mail)? Use a aba <b>Conferir link</b>.</p>`;
    } else {
      const c = COLORS[r.level.id];
      const sigs = r.signals.slice(0, 6).map(s => `<li>${esc(s.label)}${s.matches[0] ? ` — <code>${esc(String(s.matches[0]).slice(0, 60))}</code>` : ""}</li>`).join("");
      const mk = m => !m ? "" : `<div class="dm">${m.parts.map(x => x.k === "ok" || x.k === "plain" ? esc(x.t) : x.k === "miss" ? `<mark class="sw">‸</mark>` : `<mark class="${x.k === "swap" || x.k === "real" ? "sw" : "ex"}" title="${esc(x.hint || "")}">${esc(x.t)}</mark>`).join("")} <span class="of">≠ ${esc(m.official)}</span></div>${m.notes.length ? `<div class="of">${esc(m.notes.slice(0, 2).join(" · "))}</div>` : ""}`;
      const bad = r.urls.filter(u => u.flags.length && !u.official).slice(0, 4).map(u => `<li><code>${esc(u.defanged.slice(0, 80))}</code>${mk(u.marks)}<br>${esc(u.flags.slice().sort((a, b) => b.pts - a.pts)[0].label)}</li>`).join("");
      const sMk = r.sender && r.sender.marks ? `<h4>Remetente</h4>${mk(r.sender.marks)}` : "";
      const fact = r.facts && r.facts[0] ? `<h4>Oficialmente</h4><p>${esc(r.facts[0].facts[0])}</p>` : "";
      p.style.setProperty("--c", c);
      p.innerHTML = tabsHtml() + `
        <div class="top"><span class="big">${r.percent}%</span><div><span class="lv">${esc(r.level.label)}</span><div style="color:#7487a8;font-size:12px;margin-top:4px">chance de phishing</div></div></div>
        <div class="hl">${esc(r.headline)}</div>
        ${r.simulation ? `<div class="sim" title="Encontrado o cabeçalho ${esc(r.simulation.cabecalho)}">Tem a marca de uma ferramenta de teste de conscientização. Se a sua empresa faz esses testes, provavelmente é um — mesmo assim, trate como golpe: não clique e denuncie pelo botão de phishing. A chance não muda.</div>` : ""}
        ${sigs ? `<h4>O que pesou</h4><ul>${sigs}</ul>` : `<p class="ok">Nenhum sinal suspeito nas regras.</p>`}
        ${r.trust && r.trust.length ? `<h4>A favor</h4><ul>${r.trust.map(t => `<li class="ok">${esc(t)}</li>`).join("")}</ul>` : ""}
        ${sMk}
        ${bad ? `<h4>Links perigosos (destino real)</h4><ul>${bad}</ul>` : ""}
        ${fact}
        <div class="row"><button class="b" id="again">Analisar de novo</button><button class="b" id="sel">Analisar texto selecionado</button></div>
        <h4>O ISCA errou? Ensine</h4>
        <div class="row"><button class="b" id="t1">Era golpe</button><button class="b" id="t0">Era legítimo</button></div>
        <div id="tmsg" class="of"></div>
        <div class="of">Seu treino: ${treino.confiaveis.length} de confiança · ${treino.bloqueados.length} bloqueados · ${treino.exemplos.length} exemplos.
          <a href="#" id="texp">Exportar</a> · <a href="#" id="timp">Importar</a> (o mesmo arquivo do site)</div>
        <div class="foot">Analisado neste computador. O e-mail não foi enviado a ninguém e só é guardado aqui se você usar “Era golpe / Era legítimo”. Laudo completo e chat: abra o site do ISCA.</div>`;
    }
    p.classList.remove("hidden");
    const x = sh.getElementById("x"); if (x) x.onclick = () => p.classList.add("hidden");
    const a = sh.getElementById("again"); if (a) a.onclick = () => showPanel(analyze(false));
    const s = sh.getElementById("sel"); if (s) s.onclick = () => showPanel(analyze(true));
    [0, 1].forEach(l => { const b = sh.getElementById("t" + l); if (b) b.onclick = () => {
      if (!last) return; const antes = last.percent, feitos = ensinar(last, l), nr = analyze(false) || last;
      showPanel(nr);
      const m = sh.getElementById("tmsg"); if (m) m.innerHTML = `<b>Aprendido: ${l ? "era golpe" : "era legítimo"}.</b> ${antes}% → ${nr.percent}%. ${feitos.length ? (l ? "Bloqueado: " : "De confiança: ") + feitos.map(esc).join(", ") + "." : ""}`;
    }; });
    const te = sh.getElementById("texp"); if (te) te.onclick = e => { e.preventDefault(); exportarTreino(); };
    const ti = sh.getElementById("timp"); if (ti) ti.onclick = e => { e.preventDefault();
      const inp = document.createElement("input"); inp.type = "file"; inp.accept = ".json,application/json";
      inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { await importarTreino(f); showPanel(analyze(false) || last); } catch (err) { alert("ISCA: não consegui importar (" + err.message + ")."); } };
      inp.click(); };
    p.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; showPanel(tab === "email" ? (analyze(false) || last) : last); });
    bindLink();
  }

  const dica = document.createElement("div");
  dica.className = "dica hidden"; dica.setAttribute("role", "tooltip");
  sh.appendChild(dica);
  const cacheHover = new Map();
  document.addEventListener("mouseover", e => {
    if (!avisoHover) return;
    const a = e.target.closest && e.target.closest("a[href]");
    const corpo = a && a.closest(isGmail ? "div.a3s" : '[id^="UniqueMessageBody"], div[aria-label="Corpo da mensagem"], div[aria-label="Message body"]');
    if (!corpo) return;
    const href = realHref(a.getAttribute("href"));
    if (!cacheHover.has(href)) { if (!lastInput) analyze(false); cacheHover.set(href, K.links ? K.links.analyzeLink(href, ctxLink()) : null); }
    const r = cacheHover.get(href);
    if (!r || r.error) return;
    // Mostra a % de TODO link do e-mail, em cima dele; os arriscados explicam o porquê
    const rc = a.getBoundingClientRect(), alerta = r.score >= 25 && r.items.filter(i => i.state === "bad" || i.state === "warn").sort((x, y) => (y.pts || 0) - (x.pts || 0))[0];
    const titulo = E.tituloLink(r.score, r.u && r.u.reescrito);
    dica.style.setProperty("--c", COLORS[r.level.id]);
    dica.innerHTML = `<b>ISCA ${r.score}% · ${titulo}</b><div>Leva a <code>${esc(r.destinoFinal || r.u.display || r.u.host || r.u.url.slice(0, 40))}</code>${alerta ? " — " + esc(alerta.title) : ""}</div>`;
    dica.classList.remove("hidden");
    const h = dica.offsetHeight || 60;
    dica.style.left = Math.min(innerWidth - 340, Math.max(8, rc.left)) + "px";
    dica.style.top = (rc.top - h - 8 < 4 ? rc.bottom + 8 : rc.top - h - 8) + "px";
  }, true);
  document.addEventListener("mouseout", e => { if (e.target.closest && e.target.closest("a[href]")) dica.classList.add("hidden"); }, true);

  $("fab").addEventListener("click", () => {
    const p = $("panel");
    if (!p.classList.contains("hidden")) { p.classList.add("hidden"); return; }
    showPanel(analyze(false) || analyze(true));
  });
  document.addEventListener("keydown", e => { if (e.altKey && e.shiftKey && (e.key === "I" || e.key === "i")) { e.preventDefault(); $("fab").click(); } });

  // Análise automática quando um e-mail é aberto (só mostra a % no botão)
  let t = null, ultimoEmail = "";
  const schedule = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const d = isGmail ? readGmail() : readOutlook();
      // O selo azul pode aparecer depois do cabeçalho: entra na chave para reanalisar quando surgir
      const key = d ? d.subject + "|" + d.sender + "|" + (d.bodyEl.innerText || "").length + "|" + !!d.verified : "";
      if (key === lastKey) return;
      lastKey = key;
      // Abriu outro e-mail: o link conferido no e-mail anterior sai da aba Conferir link
      const idEmail = d ? d.subject + "|" + d.sender : "";
      if (idEmail !== ultimoEmail) {
        ultimoEmail = idEmail; limparLink(); cacheHover.clear(); dica.classList.add("hidden");
        if (d && tab === "link" && !$("panel").classList.contains("hidden")) { analyze(false); showPanel(last); }
      }
      if (!d) { $("fab-p").classList.add("hidden"); $("fab-t").textContent = "Analisar e-mail"; $("panel").classList.add("hidden"); return; }
      const r = analyze(false);
      if (r && tab === "email" && !$("panel").classList.contains("hidden")) showPanel(r);
    }, 700);
  };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  schedule();
})();
