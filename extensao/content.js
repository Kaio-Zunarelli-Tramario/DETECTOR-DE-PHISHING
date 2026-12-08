/* =====================================================================
   ISCA — extensão para Gmail e Outlook na web
   Lê o e-mail ABERTO na tela e roda o mesmo motor do site, aqui mesmo.
   Não faz nenhuma requisição de rede e não guarda nada.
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
      subject: subject.textContent.trim(), bodyEl: body
    };
  }

  function readOutlook() {
    const body = lastVisible('[id^="UniqueMessageBody"], div[aria-label="Corpo da mensagem"], div[aria-label="Message body"]');
    if (!body) return null;
    const pane = body.closest('[role="main"]') || document;
    const subjEl = pane.querySelector('[role="heading"][aria-level="2"], .allowTextSelection[role="heading"]') || lastVisible('span[title][class*="subject" i]');
    // O remetente aparece como "Nome <email>" no cabeçalho da mensagem
    let sender = "";
    const cand = [...pane.querySelectorAll('span, div, button')].map(e => (e.getAttribute("title") || e.textContent || "").trim())
      .find(t => /^[^<>\n]{0,80}<[^<>\s]+@[^<>\s]+>$/.test(t) || /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(t));
    if (cand) sender = cand;
    return { sender, subject: subjEl ? subjEl.textContent.trim() : "", bodyEl: body };
  }

  function readSelection() {
    const sel = String(window.getSelection() || "").trim();
    return sel.length > 20 ? { sender: "", subject: "", bodyText: sel } : null;
  }

  function collect(useSelection) {
    const d = useSelection ? readSelection() : (isGmail ? readGmail() : readOutlook()) || readSelection();
    if (!d) return null;
    const bodyText = d.bodyText || (d.bodyEl.innerText || "").trim();
    const anchors = d.bodyEl ? [...d.bodyEl.querySelectorAll("a[href]")].slice(0, 80).map(a => ({ text: (a.innerText || "").trim().slice(0, 200), href: realHref(a.getAttribute("href")) }))
      .filter(a => /^https?:/i.test(a.href)) : [];
    // Links reais (que podem estar escondidos atrás de botões) também entram na análise
    const hrefs = [...new Set(anchors.map(a => a.href))].filter(h => !bodyText.includes(h)).slice(0, 30);
    return {
      sender: d.sender, subject: d.subject,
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
    .logo { width: 24px; height: 24px; border-radius: 7px; background: #1688ff; display: grid; place-items: center; }
    .pct { font-family: ui-monospace, Consolas, monospace; padding: 2px 8px; border-radius: 999px; background: var(--c, #1d3354); color: #04121f; }
    .panel { position: fixed; right: 18px; bottom: 70px; z-index: 2147483647; width: 380px; max-height: 72vh; overflow: auto; border-radius: 16px; border: 1px solid #1d3354; background: #071021; color: #dbe6f8; box-shadow: 0 24px 60px -20px rgba(0,0,0,.7); padding: 16px; font-size: 13px; line-height: 1.45; }
    .hidden { display: none !important; }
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
    .url { width: 100%; padding: 9px 11px; border-radius: 10px; border: 1px solid #1d3354; background: #0a1322; color: #e6eefc; font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; }
    .url::placeholder { color: #5b6d8c; }
    button.b.pri { background: #1688ff; border-color: #1688ff; color: #fff; font-weight: 600; }
    .it { display: flex; gap: 9px; margin: 7px 0; align-items: flex-start; }
    .ic { flex: none; width: 18px; height: 18px; margin-top: 1px; border-radius: 50%; display: grid; place-items: center; font-size: 11px; font-weight: 800; color: #04121f; }
  </style>
  <button class="fab" id="fab" title="ISCA — analisar este e-mail (Alt+Shift+I)"><span class="logo"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"><path d="M14 3v10.5a4.5 4.5 0 1 1-9 0V12"/><path d="M5 12l-2.5 2.5"/></svg></span><span id="fab-t">Analisar e-mail</span><span class="pct hidden" id="fab-p"></span></button>
  <div class="panel hidden" id="panel" role="dialog" aria-label="Resultado do ISCA"></div>`;
  document.documentElement.appendChild(root);
  const $ = id => sh.getElementById(id);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const COLORS = { low: "#22d39a", med: "#fbbf24", high: "#fb7a3c", extreme: "#ff3d6e" };

  let last = null, lastKey = "";
  function analyze(useSelection) {
    const input = collect(useSelection);
    if (!input) return null;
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
  function linkHtml() {
    let out = `<p class="of" style="margin:0 0 8px">Copie o link (botão direito → <b>Copiar endereço do link</b>) e cole aqui. O ISCA só lê o endereço: não abre o site e não envia nada.</p>
      <form id="lf"><input class="url" id="lu" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="Cole o link aqui, ex.: https://exemplo.com/login" value="${esc(linkTxt)}">
      <div class="row" style="margin-top:8px"><button class="b pri" type="submit">Analisar link</button></div></form>`;
    const r = linkRes;
    if (r && r.error) out += `<p class="hl" style="--c:#fbbf24">${esc(r.error)}</p>`;
    else if (r) {
      const c = COLORS[r.level.id];
      const ord = { bad: 0, warn: 1, unk: 2, ok: 3 };
      const its = r.items.slice().sort((a, b) => ord[a.state] - ord[b.state]).map(i => {
        const [ch, col] = ICON[i.state] || ICON.unk;
        // a explicação da idade do domínio é longa e aponta para site externo: no painel fica só o resumo
        const desc = /^Idade do domínio/.test(i.title) ? "Domínio recém-criado é típico de golpe. Para ver a data, use o detector de links no site do ISCA." : i.desc;
        return `<div class="it"><span class="ic" style="background:${col}">${ch}</span><div><b>${esc(i.title)}</b>${desc ? `<div class="of">${esc(desc)}</div>` : ""}</div></div>`;
      }).join("");
      const m = r.u.marks;
      const mk = !m ? "" : `<div class="dm">${m.parts.map(x => x.k === "ok" || x.k === "plain" ? esc(x.t) : x.k === "miss" ? `<mark class="sw">‸</mark>` : `<mark class="${x.k === "swap" || x.k === "real" ? "sw" : "ex"}" title="${esc(x.hint || "")}">${esc(x.t)}</mark>`).join("")} <span class="of">≠ ${esc(m.official)}</span></div>`;
      const frase = r.score >= 75 ? "Tem cara de golpe. Não abra e não digite nada nele." : r.score >= 50 ? "Arriscado. Só abra se tiver certeza de quem mandou — melhor entrar pelo app ou digitar o site oficial." : r.score >= 25 ? "Atenção: há sinais de cuidado. Confira o domínio antes de abrir." : "Sem sinais de golpe no endereço. Mesmo assim, desconfie se pedirem senha, Pix ou dados.";
      out += `<div class="top" style="margin-top:14px;--c:${c}"><span class="big">${r.score}%</span><div><span class="lv">${esc(r.level.label)}</span><div style="color:#7487a8;font-size:12px;margin-top:4px">risco do link</div></div></div>
        <div class="hl" style="--c:${c}">${esc(frase)}</div>
        <div class="of">Domínio: <code>${esc(r.u.display || r.u.host)}</code></div>${mk}
        <h4>Item por item</h4>${its}`;
    }
    return out + `<div class="foot">Analisado neste computador. Nada foi enviado nem salvo.</div>`;
  }
  function bindLink() {
    const f = sh.getElementById("lf"), u = sh.getElementById("lu");
    if (!f) return;
    // O Gmail/Outlook têm atalhos de teclado: as teclas digitadas aqui não podem vazar para a página
    ["keydown", "keypress", "keyup"].forEach(ev => u.addEventListener(ev, e => e.stopPropagation()));
    u.addEventListener("input", () => { linkTxt = u.value; });
    f.addEventListener("submit", e => {
      e.preventDefault(); linkTxt = u.value.trim();
      linkRes = linkTxt ? (K.links ? K.links.analyzeLink(linkTxt) : { error: "Detector de links indisponível." }) : { error: "Cole um link primeiro." };
      showPanel(last);
      const nu = sh.getElementById("lu"); if (nu) nu.focus();
    });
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
        ${sigs ? `<h4>O que pesou</h4><ul>${sigs}</ul>` : `<p class="ok">Nenhum sinal suspeito nas regras.</p>`}
        ${r.trust && r.trust.length ? `<h4>A favor</h4><ul>${r.trust.map(t => `<li class="ok">${esc(t)}</li>`).join("")}</ul>` : ""}
        ${sMk}
        ${bad ? `<h4>Links perigosos (destino real)</h4><ul>${bad}</ul>` : ""}
        ${fact}
        <div class="row"><button class="b" id="again">Analisar de novo</button><button class="b" id="sel">Analisar texto selecionado</button></div>
        <div class="foot">Analisado neste computador. Nada foi enviado nem salvo. Laudo completo e chat: abra o site do ISCA.</div>`;
    }
    p.classList.remove("hidden");
    const x = sh.getElementById("x"); if (x) x.onclick = () => p.classList.add("hidden");
    const a = sh.getElementById("again"); if (a) a.onclick = () => showPanel(analyze(false));
    const s = sh.getElementById("sel"); if (s) s.onclick = () => showPanel(analyze(true));
    p.querySelectorAll("[data-tab]").forEach(b => b.onclick = () => { tab = b.dataset.tab; showPanel(tab === "email" ? (analyze(false) || last) : last); });
    bindLink();
  }

  $("fab").addEventListener("click", () => {
    const p = $("panel");
    if (!p.classList.contains("hidden")) { p.classList.add("hidden"); return; }
    showPanel(analyze(false) || analyze(true));
  });
  document.addEventListener("keydown", e => { if (e.altKey && e.shiftKey && (e.key === "I" || e.key === "i")) { e.preventDefault(); $("fab").click(); } });

  // Análise automática quando um e-mail é aberto (só mostra a % no botão)
  let t = null;
  const schedule = () => {
    clearTimeout(t);
    t = setTimeout(() => {
      const d = isGmail ? readGmail() : readOutlook();
      const key = d ? d.subject + "|" + d.sender + "|" + (d.bodyEl.innerText || "").length : "";
      if (key === lastKey) return;
      lastKey = key;
      if (!d) { $("fab-p").classList.add("hidden"); $("fab-t").textContent = "Analisar e-mail"; $("panel").classList.add("hidden"); return; }
      const r = analyze(false);
      if (r && tab === "email" && !$("panel").classList.contains("hidden")) showPanel(r);
    }, 700);
  };
  new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  schedule();
})();
