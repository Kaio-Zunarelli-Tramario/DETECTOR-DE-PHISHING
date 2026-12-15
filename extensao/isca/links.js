/* =====================================================================
   ISCA — Detector de links
   Confere um link solto, item por item, sem abrir nem enviar nada.
   Checagens clássicas (tamanho, IP, palavras suspeitas, HTTPS, idade do
   domínio) inspiradas no "Phishing Link Detector" de Assia Malal
   (github.com/malalassia4-hash/phishing-link-detector-1), reescritas aqui
   em JavaScript e somadas às checagens do motor do ISCA.
   ===================================================================== */
(function () {
  const K = window.ISCA, E = K.engine;
  const $ = id => document.getElementById(id);
  const esc = E.escapeHtml;
  const LV = E.LEVELS;

  const WORDS = ["login", "signin", "logon", "secure", "seguro", "seguranca", "update", "atualiz", "verify", "verific", "valida", "bank", "banco", "account", "conta", "confirm", "senha", "password", "desbloq", "recadastr", "token", "wallet", "premio", "resgat", "regulariz", "desbloqueio", "liberac", "saque", "pix", "multa", "taxa", "rastreio", "cadastr"];
  // Itens do motor que já viram checagem clássica (não repetir)
  const DUP = /^(Endereço IP|Termos de login|Sem HTTPS|URL muito longa)/;

  // ctx (opcional, só na extensão): o e-mail aberto { sender, verified, anchors: [{ text, href }] }.
  // Só é usado se o link conferido estiver mesmo nesse e-mail; um link colado de outro lugar não herda o remetente.
  function analyzeLink(input, ctx, nivel = 0) {
    const oficialDeVerdade = u => u.official && !u.freeHosting && !u.nomeLink;
    let raw = String(input || "").trim();
    // javascript:, data:, blob:, vbscript: não levam a um site: rodam código ou abrem um arquivo montado ali mesmo
    const esq = raw.match(/^\s*(javascript|data|blob|vbscript|file):/i);
    if (esq) {
      const items = [{ state: "bad", title: `Link do tipo “${esq[1].toLowerCase()}:”`, desc: esq[1].toLowerCase() === "file" ? "Abre um arquivo do computador, não um site. Em e-mail isso não tem uso legítimo." : "Não é um endereço de site: ele roda código ou abre um arquivo montado dentro do próprio link. Em e-mail isso não tem uso legítimo.", pts: 90, extra: "" }];
      return { raw, u: { url: raw, host: "", display: esq[1].toLowerCase() + ":", reg: "", flags: [], defanged: raw.slice(0, 60), marks: null }, items, score: 90, level: LV.extreme };
    }
    const found = E.extractUrls(raw);
    if (found.length) raw = found[0];
    if (!raw) return null;
    // Link reescrito por filtro de e-mail ou redirecionador: confere o destino real, não o link embrulhado
    const un = E.unwrapUrl(raw);
    let reescrito = null;
    // profundo: passou de 3 camadas. O inspectUrl abaixo recebe o link já sem 3 camadas e não saberia disso sozinho.
    if (un.via && un.url !== raw) { reescrito = { via: un.via, original: raw, cadeia: un.cadeia, opaco: !!un.opaco, profundo: !!un.profundo }; raw = un.url; }
    const u = E.inspectUrl(raw, false);
    if (reescrito) u.reescrito = u.reescrito && u.reescrito.opaco ? Object.assign({}, u.reescrito, { original: reescrito.original }) : reescrito;
    // Embrulhado demais (mais de 3 camadas): o destino não é confiável, mesmo que o site de fora seja conhecido
    const fundo = u.flags.some(fl => /embrulhado muitas vezes/.test(fl.label)) || !!(reescrito && reescrito.profundo);
    if (fundo && !u.flags.some(fl => /embrulhado muitas vezes/.test(fl.label))) { u.flags = u.flags.concat({ label: "Link embrulhado muitas vezes — esconde o destino", sev: "med", pts: 10, type: "open_redirect" }); u.score += 10; }
    if (fundo) u.reescrito = Object.assign({}, u.reescrito || reescrito || { via: "link embrulhado", original: raw }, { profundo: true });
    if (!u.host) return { error: "Não consegui ler esse endereço. Confira se copiou o link inteiro." };
    const items = [];
    const add = (state, title, desc, pts = 0, extra = "") => items.push({ state, title, desc, pts, extra });

    if (u.reescrito) add("unk", "Link reescrito: " + u.reescrito.via, E.notaReescrito(u.reescrito, u.defanged));

    // 1) Tamanho
    const len = (reescrito ? reescrito.original : raw).length; // o que a pessoa colou
    const conhecido = oficialDeVerdade(u) || (u.rank && !u.lookalike);
    if (len > 54 && conhecido) add("ok", "Tamanho do link", `${len} caracteres: longo, mas normal em site conhecido (links de e-mail de marca levam códigos de rastreio do clique).`);
    else if (len <= 54) add("ok", "Tamanho do link", `${len} caracteres: curto e fácil de conferir.`);
    else if (len <= 75) add("warn", "Tamanho do link", `${len} caracteres: um pouco longo, confira o começo do endereço.`, 5);
    else add("bad", "Tamanho do link", `${len} caracteres: links muito longos costumam esconder o destino real.`, 10);

    // 2) IP no lugar do nome
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.host) || /^[0-9a-f:]+$/i.test(u.host) && u.host.includes(":")) add("bad", "Endereço IP no lugar do nome", `O link usa ${u.host} em vez de um nome de site. Empresas sérias não fazem isso.`, 20);
    else add("ok", "Usa nome de site (não IP)", `Domínio: ${u.display || u.host}`);

    // 3) Palavras suspeitas
    const low = raw.toLowerCase();
    const hits = [...new Set(WORDS.filter(w => low.includes(w)))];
    if (!hits.length) add("ok", "Sem palavras de isca", "Nada de “login”, “verificar”, “senha”, “conta”… no endereço.");
    else if (oficialDeVerdade(u)) add("ok", "Palavras de login em site oficial", `Tem ${hits.map(w => "“" + w + "”").join(", ")}, mas o domínio é oficial: normal para páginas de acesso.`);
    else add("bad", "Palavras de isca no endereço", `Encontrei ${hits.map(w => "“" + w + "”").join(", ")}. Golpistas usam essas palavras para parecer oficial.`, Math.min(20, hits.length * 5));

    // 4) HTTPS
    if (/^https:\/\//i.test(raw)) add("ok", "Conexão HTTPS", "Tem o cadeado. Atenção: golpes também usam HTTPS, então isso sozinho não garante nada.");
    else if (/^http:\/\//i.test(raw)) add("bad", "Sem HTTPS", "A conexão não é cifrada. Nunca digite senha ou dados nesse tipo de página.", 10);
    else add("unk", "Protocolo não informado", "O link foi colado sem http/https. Não dá para saber se a página usa cadeado.");

    // 5) Idade do domínio (exige consulta online — o ISCA não faz)
    const reg = u.reg || u.host;
    // Página dentro de hospedagem (github.io, netlify.app…): o registro (whois) só existe para o domínio do serviço
    const fh = u.freeHosting && !u.freeHosting.includes("/") ? u.freeHosting : "";
    const icann = fh ? icannDomain(fh) : reg;
    const br = /\.br$/.test(icann);
    const whois = br ? `https://registro.br/tecnologia/ferramentas/whois/?search=${encodeURIComponent(icann)}` : "https://lookup.icann.org/en";
    const onde = br ? " (a consulta do registro.br já abre com o domínio preenchido)." : `: na página da ICANN, digite só ${icann} (sem “https://” e sem o resto do link) e veja a data de criação (“Created”).`;
    // Endereço IP não tem registro de domínio: o item não se aplica (o alerta de IP já aparece)
    const ipHost = /^[0-9.]+$/.test(u.host || "") || /^[0-9a-f:.]+$/i.test(u.host || "") && (u.host || "").includes(":");
    if (ipHost) { /* sem item de idade */ }
    else if (!fh && conhecido) add("ok", "Idade do domínio", oficialDeVerdade(u) ? `${reg} é um domínio oficial conhecido: não é um site recém-criado.` : `${reg} está entre os sites mais acessados do mundo: não é um site recém-criado.`);
    else if (fh) add("unk", "Idade do domínio", `Este endereço é uma página dentro de ${fh}, um serviço de hospedagem. Só o domínio do serviço (${icann}) tem registro, então a consulta mostra a idade do serviço, não a da página: quem a criou pode ter feito isso ontem. Se quiser conferir mesmo assim`
      + onde, 0, `<a href="${esc(whois)}" target="_blank" rel="noopener noreferrer">consultar ${esc(icann)} em ${br ? "registro.br" : "lookup.icann.org"} (abre site externo)</a>`);
    else add("unk", "Idade do domínio", "Domínios criados há poucos dias são típicos de golpe, mas descobrir a data exige consultar a internet, e o ISCA não envia nada para fora. Se quiser, confira você mesmo"
      + onde + " Se a consulta disser que o domínio não existe, ele não está registrado: é um exemplo inventado ou um site de golpe que já saiu do ar.",
      0, `<a href="${esc(whois)}" target="_blank" rel="noopener noreferrer">consultar ${esc(icann)} em ${br ? "registro.br" : "lookup.icann.org"} (abre site externo)</a>`);

    let pisoIdade = 0;
    const id = ctx && ctx.idades ? ctx.idades[icann] : null;
    if (id && !id.erro) {
      const it = items.find(i => i.title === "Idade do domínio");
      const set = (state, desc, pts = 0) => Object.assign(it, { state, desc, pts, extra: "", consultado: true });
      if (id.naoExiste) { set("warn", `O registro (${id.fonte}) diz que ${icann} não está registrado: o site não existe mais ou nunca existiu.`, 10); }
      else {
        const dias = Math.floor((Date.now() - Date.parse(id.criado)) / 864e5), data = new Date(id.criado).toLocaleDateString("pt-BR");
        const quando = dias < 1 ? "hoje" : dias === 1 ? "ontem" : `há ${dias} dias`;
        if (dias < 15) { set("bad", `${icann} foi criado ${quando} (${data}). Site com poucos dias de vida é típico de golpe.`, 30); pisoIdade = hits.length || u.lookalike || u.nomeLink ? 75 : 60; }
        else if (dias < 90) set("warn", `${icann} foi criado há ${dias} dias (${data}). Ainda é recente: desconfie se pedir senha, Pix ou dados.`, 12);
        else if (dias < 365) set("unk", `${icann} foi criado em ${data} (menos de 1 ano). Não é recém-criado, mas também não é antigo.`);
        else set("ok", `${icann} existe desde ${data} (${Math.floor(dias / 365)} ano${dias >= 730 ? "s" : ""}). Golpes costumam usar sites recém-criados.`);
      }
      it.title = "Idade do domínio (consultada)";
    }

    // 6) Checagens do motor do ISCA
    u.flags.filter(fl => !DUP.test(fl.label)).forEach(fl => add(fl.sev === "low" || fl.sev === "med" ? "warn" : "bad", fl.label, "", fl.pts));
    if (u.lookalike) items.find(i => /^Domínio imitando/.test(i.title)).extra = marksHtml(u.marks);
    if (!u.lookalike) add("ok", "Não imita marca conhecida", "O nome do site não parece cópia de banco, loja ou serviço famoso.");
    const proprio = isOwnSite(u.host, raw);
    if (proprio) add("ok", "É o site do próprio ISCA", "Este é o endereço oficial em que o ISCA é publicado. Ele fica no github.io, como muitos projetos abertos, por isso os alertas de hospedagem gratuita e de hífens pesam pouco aqui.");
    if (oficialDeVerdade(u)) add("ok", "Domínio oficial conhecido", `${reg} está na lista de domínios oficiais do ISCA.`);
    else if (u.rank) add("ok", "Site popular", `${reg} está entre os sites mais acessados do mundo (Tranco #${u.rank.toLocaleString("pt-BR")}).`);

    // 7) Destino final escondido num parâmetro (…?url=https://outro-site…): confere também o destino
    let dentro = null;
    if (nivel === 0) {
      try {
        const q = new URL(/^https?:\/\//i.test(raw) ? raw : "http://" + raw).searchParams;
        // Google AMP (google.com/amp/s/site) e ampproject.org/c/s/site: o site real vem depois do /s/
        const amp = raw.match(/^https?:\/\/(?:www\.)?(?:google\.[a-z.]+\/amp|[a-z0-9-]+\.ampproject\.org\/[a-z])\/s\/([a-z0-9.-]+\.[a-z]{2,}.*)$/i);
        if (amp) dentro = analyzeLink("https://" + amp[1], null, 1);
        else for (const [, v] of q) { let d = v; try { d = decodeURIComponent(v); } catch { /* já decodificado */ } if (/^https?:\/\/[^/\s]+\.[^/\s]+/i.test(d)) { dentro = analyzeLink(d, null, 1); break; } }
      } catch { /* sem parâmetros */ }
      if (dentro && !dentro.error && dentro.u.reg !== u.reg) {
        const st = dentro.score >= 50 ? "bad" : dentro.score >= 25 ? "warn" : "ok";
        add(st, "Destino final escondido no link", `Este link repassa você para ${dentro.u.display || dentro.u.host} (risco ${dentro.score}%). É lá que você vai parar.`, st === "ok" ? 0 : 10);
      } else dentro = null;
    }

    // 8) Contexto do e-mail aberto (extensão): quem mandou e o que o botão dizia
    const norm = h => String(h || "").trim().replace(/[#/]+$/, "");
    const ancora = ctx && ctx.anchors ? ctx.anchors.find(a => norm(a.href) === norm(raw)) : null;
    let ctxCrit = false;
    if (ancora) {
      const sEmail = (String(ctx.sender || "").match(/<([^<>\s]+@[^<>\s]+)>/) || String(ctx.sender || "").match(/([^\s<>]+@[^\s<>]+)/) || [])[1] || "";
      const sDom = sEmail.split("@")[1] ? sEmail.split("@")[1].toLowerCase() : "", sReg = sDom ? E.registeredDomain(sDom) : "";
      const sLab = sReg.split(".")[0], lLab = reg.split(".")[0];
      const gratis = !!(K.FREE_PROVIDERS && sReg && K.FREE_PROVIDERS[sReg]);
      const curto = lLab.length <= sLab.length ? lLab : sLab, longo = curto === lLab ? sLab : lLab;
      const sLook = sDom ? E.lookalike(sDom) : null;
      const mesma = !!sReg && !gratis && !sLook && (sReg === reg || (curto.length >= 5 && (longo.startsWith(curto) || longo.split("-").includes(curto))) || (ctx.verified && lLab.length >= 4 && sLab.includes(lLab)));
      // Bater com o remetente só tranquiliza se o próprio domínio não for suspeito (golpista também linka para o próprio site falso)
      const suspeito = !!(u.lookalike || u.flags.some(fl => fl.sev === "critical" || fl.sev === "high"));
      if (mesma && !suspeito) add("ok", "Combina com quem mandou o e-mail", `O link é de ${reg}, a mesma organização do remetente (${sDom}).`);
      else if (mesma) add("unk", "Mesmo site de quem mandou, mas suspeito", `O link e o remetente são de ${reg}, mas esse domínio tem sinais de golpe: isso não conta a favor.`);
      else if (sLook && sLook.brand && !conhecido) add("unk", "Mesmo site de quem mandou, mas suspeito", `O remetente (${sDom}) imita ${sLook.brand.name}: o link ir para lá não conta a favor.`);
      else if (sReg && conhecido) add("ok", "Leva a um site conhecido", `O remetente é ${sDom}, e o link vai para ${reg}, um site conhecido.`);
      else if (sReg) add("warn", "Leva a outro site, diferente de quem mandou", `O e-mail veio de ${sDom}, mas o link vai para ${reg}. Empresas costumam usar o próprio site.`, 18);
      // Texto ao redor do botão (cerca de 150 caracteres de cada lado), lido no próprio e-mail
      const perto = E.fold(String(ancora.around || ""));
      const press = [...new Set((perto.match(/\b(bloque\w*|suspens\w*|cancelad[ao]|encerrad[ao]|24 ?h(?:oras)?|ultim[ao] (?:dia|chance|aviso)|vence\w* hoje|fatura vencida|pague|pagamento pendente|taxa|pix|senha|codigo de (?:verificacao|seguranca)|confirm\w* (?:seus )?dados|atualiz\w* (?:seus )?dados|cpf|multa)\b/g) || []))];
      if (press.length >= 2) add("warn", "Texto perto do botão pressiona ou pede dados", `Perto do link aparece ${press.slice(0, 4).map(w => "“" + w + "”").join(", ")}.`, 10);
      if (ancora.oculto) add("bad", "Link escondido no e-mail", "Este link está invisível (transparente, minúsculo ou fora da tela). Golpistas escondem links para burlar filtros.", 20);
      const txt = (ancora.text || "").replace(/\s+/g, " ").trim();
      const mostra = (txt.match(/(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})/i) || [])[1];
      if (mostra && E.registeredDomain(mostra.toLowerCase()) !== reg && !(dentro && E.registeredDomain(mostra.toLowerCase()) === dentro.u.reg)) {
        add("bad", "O texto do link mostra outro site", `No e-mail aparece “${txt.slice(0, 60)}”, mas o destino real é ${reg}.`, 24); ctxCrit = true;
      } else if (txt) add("ok", "Encontrado no e-mail aberto", `Aparece como “${txt.slice(0, 60)}”${mostra ? " e o endereço mostrado bate com o destino" : ""}.`);
    }

    let score = items.reduce((s, i) => s + (i.state === "bad" || i.state === "warn" ? i.pts : 0), 0);
    if (fundo) { /* o desconto de site conhecido não vale para o embrulho */ }
    else if (oficialDeVerdade(u) || proprio) score = Math.round(score * 0.3);
    else if (u.rank && !u.lookalike) score = Math.round(score * 0.6);
    if (fundo) score = Math.max(score, 30);
    // Sinais críticos (marca imitada, IP, Punycode, arquivo perigoso…) puxam o risco para cima
    const crit = u.flags.filter(fl => fl.sev === "critical").length + (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.host) ? 1 : 0);
    if (!oficialDeVerdade(u)) { if (u.lookalike) score = Math.max(score, 80); if (crit >= 2) score = Math.max(score, 80); else if (crit === 1) score = Math.max(score, 60); }
    if (u.flags.some(fl => /^Encurtador/.test(fl.label))) score = Math.max(score, 35); // destino escondido
    // Página de login/pagamento num site gratuito ou temporário (workers.dev, ngrok, netlify…): quase sempre golpe
    if (!oficialDeVerdade(u) && !proprio && u.freeHosting && hits.length) score = Math.max(score, 50);
    if (u.tema) score = Math.max(score, u.tema.br ? 30 : 55);
    if (u.contaFalsa) score = Math.max(score, 60);
    // Túnel temporário (loclx.io, loca.lt, trycloudflare…): empresa séria não manda link assim para cliente
    if (u.tunel) score = Math.max(score, hits.length ? 65 : 50);
    if (ctxCrit) score = Math.max(score, 60);
    if (pisoIdade) score = Math.max(score, pisoIdade);
    if (dentro && dentro.score >= 50) score = Math.max(score, dentro.score);
    score = Math.max(0, Math.min(100, score));
    const level = score >= 75 ? LV.extreme : score >= 50 ? LV.high : score >= 25 ? LV.med : LV.low;
    return { raw, u, items, score, level, icann, idadeConsultavel: !fh && !conhecido && !/^[0-9a-f:.]+$/i.test(u.host), destinoFinal: dentro ? (dentro.u.display || dentro.u.host) : "" };
  }

  // Domínio registrável na ICANN (ignora as "suffixes" privadas da PSL, como github.io)
  function icannDomain(host) {
    const p = host.toLowerCase().split("."), two = p.slice(-2).join(".");
    return p.length > 2 && K.TWO_LEVEL_SUFFIXES && K.TWO_LEVEL_SUFFIXES.has(two) ? p.slice(-3).join(".") : two;
  }
  // O endereço publicado do próprio ISCA (GitHub Pages do projeto)
  function isOwnSite(host, raw) {
    // só a pasta do projeto: outras páginas no mesmo github.io não contam
    return host === "kaio-zunarelli-tramario.github.io" && /^(https?:\/\/)?[^/]+\/detector-de-phishing(\/|$|\?|#)/i.test(raw);
  }

  function marksHtml(mk) {
    if (!mk) return "";
    return `<div class="dmarks"><div class="dm-line mono">${mk.parts.map(p => p.k === "miss" ? `<mark class="dm miss" title="${esc(p.hint)}">‸</mark>` : p.k === "ok" || p.k === "plain" ? esc(p.t) : `<mark class="dm ${p.k}" title="${esc(p.hint || "")}">${esc(p.t)}</mark>`).join("")}</div>
      <div class="dm-ref">oficial: <span class="mono">${esc(mk.official)}</span></div>${mk.notes.length ? `<ul class="dm-notes">${mk.notes.slice(0, 4).map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}</div>`;
  }

  const ICON = { ok: "✓", bad: "✗", warn: "!", unk: "?" };

  function gauge(score, color) {
    const a = Math.PI * (1 - score / 100), x = 120 + 86 * Math.cos(a), y = 120 - 86 * Math.sin(a);
    return `<svg viewBox="0 0 240 140" style="width:100%;max-width:220px" role="img" aria-label="Risco ${score}%">
      <path d="M20 120A100 100 0 0 1 49.3 49.3" stroke="var(--low)" stroke-width="14" fill="none"/>
      <path d="M51.2 47.6A100 100 0 0 1 118 20" stroke="var(--med)" stroke-width="14" fill="none"/>
      <path d="M122 20A100 100 0 0 1 188.8 47.6" stroke="var(--high)" stroke-width="14" fill="none"/>
      <path d="M190.7 49.3A100 100 0 0 1 220 120" stroke="var(--extreme)" stroke-width="14" fill="none"/>
      <line x1="120" y1="120" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--text-strong)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="120" cy="120" r="8" fill="${color}" stroke="var(--text-strong)" stroke-width="3"/>
      <text x="120" y="102" text-anchor="middle" font-size="30" font-weight="800" fill="var(--text-strong)" font-family="JetBrains Mono, monospace">${score}%</text>
    </svg>`;
  }

  // Doutor Siba, o especialista em disfarces, comenta o resultado ao lado do formulário
  const SIBA = {
    ok: ["Doutor Siba conferiu", "Sem máscara: não achei nenhum disfarce nesse endereço."],
    warn: ["Doutor Siba desconfiou", "Tem algo estranho nesse endereço. Na dúvida, digite o site oficial."],
    bad: ["Doutor Siba desmascarou", "Disfarce detectado! Esse endereço finge ser quem não é."]
  };
  function siba(res) {
    const box = $("siba-react"); if (!box) return;
    if (!res) { box.classList.add("hidden"); return; }
    const m = res.level.id === "low" ? "ok" : res.level.id === "med" ? "warn" : "bad";
    box.className = "panel card-oceano mascot-react " + m;
    $("siba-react-img").src = "assets/personagens/" + (m === "ok" ? "siba-feliz" : "siba-alerta") + ".webp";
    $("siba-react-title").textContent = SIBA[m][0]; $("siba-react-msg").textContent = SIBA[m][1];
  }

  // Anatomia do endereço: o domínio registrado é quem manda; o que vem antes é só rótulo
  function anatomia(u) {
    const host = u.display || u.host, regN = (u.reg || u.host).split(".").length;
    const lab = host.split("."), sub = lab.slice(0, Math.max(0, lab.length - regN)).join(".");
    const dono = lab.slice(lab.length - regN).join(".");
    let resto = ""; try { const x = new URL(/^https?:\/\//i.test(u.url) ? u.url : "http://" + u.url); resto = x.pathname === "/" && !x.search ? "" : x.pathname + x.search; } catch { /* sem caminho */ }
    const prot = /^https?:\/\//i.test(u.url) ? u.url.match(/^https?:\/\//i)[0].toLowerCase() : "";
    return `<div class="ld-host ld-anat" aria-label="Partes do endereço">${prot ? `<span class="a-prot">${esc(prot)}</span>` : ""}${sub ? `<span class="a-sub" title="Subdomínio: só um rótulo, qualquer um pode escrever o que quiser aqui">${esc(sub)}.</span>` : ""}<span class="a-dono" title="Domínio registrado: quem controla o site de verdade">${esc(dono)}</span>${resto ? `<span class="a-resto">${esc(resto.length > 70 ? resto.slice(0, 70) + "…" : resto)}</span>` : ""}</div>
      <div class="ld-dono">Quem controla o site de verdade: <b>${esc(dono)}</b>${sub && sub !== "www" ? ` <span class="faint">(o “${esc(sub)}” antes dele é só um rótulo)</span>` : ""}</div>`;
  }

  function render(res) {
    const out = $("ld-out");
    siba(res && !res.error ? res : null);
    if (!res) { out.innerHTML = `<div class="ld-empty"><div class="ld-hero"><span class="mascot mascot-siba"><img src="assets/personagens/siba-feliz.webp" alt="Doutor Siba, especialista em disfarces" /></span><div class="say-bubble ok">Todo link usa uma máscara. Vamos tirá-la?</div></div><b>Cole um link para conferir.</b><br>Nada é aberto, nada é enviado.</div>`; return; }
    if (res.error) { out.innerHTML = `<div class="alert err">${esc(res.error)}</div>`; return; }
    const c = `var(--${res.level.id === "low" ? "low" : res.level.id === "med" ? "med" : res.level.id === "high" ? "high" : "extreme"})`;
    const group = (title, list) => !list.length ? "" : `<div class="sub-h">${title} (${list.length})</div><ul class="ld-list">${list.map(i => `
      <li class="ld-item ${i.state}"><span class="ic" aria-hidden="true">${ICON[i.state]}</span><div><b>${esc(i.title)}</b>${i.desc ? `<span>${esc(i.desc)}</span>` : ""}${i.extra ? `<div>${i.extra}</div>` : ""}</div><span class="pts">${i.pts && i.state !== "ok" ? "+" + i.pts : i.state === "ok" ? "0" : "—"}</span></li>`).join("")}</ul>`;
    out.style.setProperty("--lv", c);
    out.innerHTML = `
      <div class="ld-res fade-in">
        <div class="ld-top">
          <div style="text-align:center">${gauge(res.score, c)}<div class="faint" style="letter-spacing:.14em;font-size:10.5px">RISCO DO LINK</div></div>
          <div style="min-width:0">
            <span class="lv-badge" style="--lv:${c}"><span class="dot"></span>${esc(res.level.label)}</span>
            <div class="ld-verdict" style="--lv:${c}">${esc(E.veredictoLink(res.level.id, res.u && res.u.reescrito))}</div>
            ${anatomia(res.u)}
            <div class="ld-defang"><span class="faint mono">${esc(res.u.defanged)}</span><button type="button" class="chip" id="ld-copiar" title="Copia o link desarmado (hxxp e [.]), que ninguém clica sem querer">Copiar desarmado</button></div>
          </div>
        </div>
        ${group("O que preocupa", res.items.filter(i => i.state === "bad" || i.state === "warn"))}
        ${group("O que está ok", res.items.filter(i => i.state === "ok"))}
        ${group("Não dá para saber sem internet", res.items.filter(i => i.state === "unk"))}
        <div class="disclaimer panel" style="padding:12px 14px">Na dúvida, não clique: digite o endereço oficial da empresa no navegador ou use o app dela.</div>
      </div>`;
  }

  const PRESETS = [
    ["Banco falso", "https://itau-atendimento.com/login/verificar-conta"],
    ["IP + sem HTTPS", "http://185.24.66.10/banco/conta/confirmar"],
    ["Marca no subdomínio", "https://nubank.seguro-app.xyz/pix"],
    ["Letra trocada", "https://www.bradesc0.com.br/senha"],
    ["Encurtador", "https://bit.ly/3xR9aQp"],
    ["Site oficial", "https://www.gov.br/receitafederal/pt-br"]
  ];

  function init() {
    if (!$("ld-form")) return;
    $("ld-presets").innerHTML = PRESETS.map((p, i) => `<button class="chip" type="button" data-i="${i}">${esc(p[0])}</button>`).join("");
    $("ld-presets").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (!b) return; $("ld-url").value = PRESETS[+b.dataset.i][1]; render(analyzeLink($("ld-url").value)); });
    $("ld-form").addEventListener("submit", e => { e.preventDefault(); render(analyzeLink($("ld-url").value)); });
    $("ld-out").addEventListener("click", e => {
      const b = e.target.closest("#ld-copiar"); if (!b) return;
      const t = b.previousElementSibling.textContent;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = "Copiado!"; setTimeout(() => { b.textContent = "Copiar desarmado"; }, 1500); }, () => { b.textContent = "Selecione e copie"; });
    });
    // isca/#link=<endereço>: o que vem depois do # nunca sai do navegador (não vai nem para o servidor do site)
    const h = location.hash.match(/^#link=(.+)$/);
    if (h) {
      let v = h[1]; try { v = decodeURIComponent(v); } catch { /* usa como veio */ }
      history.replaceState(null, "", location.pathname + location.search);
      const bt = document.querySelector('[data-view="links"]'); if (bt) bt.click();
      $("ld-url").value = v; render(analyzeLink(v));
    }
  }
  K.links = { analyzeLink };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
