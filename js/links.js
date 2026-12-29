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

  const WORDS = ["login", "signin", "logon", "secure", "seguro", "seguranca", "update", "atualiz", "verify", "verific", "valida", "bank", "banco", "account", "conta", "confirm", "senha", "password", "desbloq", "recadastr", "token", "wallet", "premio", "resgat", "regulariz", "desbloqueio", "liberac", "saque", "pix", "multa", "taxa", "rastreio", "cadastr", "estorno", "devoluc", "reembols", "cashback", "gratis", "bonus", "sorteio", "brinde", "indeniza", "boleto", "fatura", "divida", "cpf"];
  // Itens do motor que já viram checagem clássica (não repetir)
  const DUP = /^(Endereço IP|Endereço da rede|Termos de login|Sem HTTPS|URL muito longa)/;

  // Pedaços de palavra que parecem isca e não são: conta(to), pix(el), cpf(l), de(senha)r, des(cadastr)o
  const INOCUAS = /descadastr|contat[oe]s?|contabil|contador|contagem|pixel|pixar|cpfl|desenha|accounting/g;
  // Códigos que loja e rede social penduram no link para contar cliques: não dizem nada sobre o destino
  const RASTREIO = /([?&])(?:utm_[a-z]{1,20}|gclid|gbraid|wbraid|fbclid|msclkid|ttclid|srsltid|mc_[ce]id|_hsenc|_hsmi|igshid|igsh)=[^&#]*/gi;
  const PAGINA_DE_LINKS = /^(?:www\.)?(?:linktr\.ee|beacons\.ai|lnk\.bio)$/;
  // Programas do Windows que um link consegue abrir (search-ms, ms-appinstaller…)
  const ESQUEMA_WIN = /^(?:search-ms|ms-(?:appinstaller|msdt|officecmd|search))$/i;

  /* intent://…#Intent;…;end — só existe no Android: abre um aplicativo ou, se ele faltar, a página reserva escrita no fim do link */
  function linkDeApp(raw, nivel) {
    const campo = n => { const i = raw.indexOf(";" + n + "="); if (i < 0) return ""; const v = raw.slice(i + n.length + 2).split(";")[0]; try { return decodeURIComponent(v); } catch { return v; } };
    const reserva = campo("S.browser_fallback_url"), pacote = campo("package").replace(/[^\w.]/g, "").slice(0, 80);
    const r = nivel === 0 && /^https?:\/\//i.test(reserva) ? analyzeLink(reserva, null, 1) : null, dest = r && !r.error ? r : null;
    const seguro = dest && dest.score < 25 && dest.u.official, ruim = dest && dest.score >= 50;
    const items = [{ state: seguro ? "warn" : "bad", title: "Link que abre um aplicativo no celular", desc: `Não é uma página comum: no Android ele abre um aplicativo${pacote ? ` (${pacote})` : ""} sem passar pela loja. Só abra se você mesmo começou essa ação.`, pts: seguro ? 15 : 40, extra: "" }];
    if (dest) items.push({ state: ruim ? "bad" : dest.score >= 25 ? "warn" : "ok", title: "Página reserva do link", desc: `Se o aplicativo não estiver instalado, você vai parar em ${dest.u.display || dest.u.host} (risco ${dest.score}%).`, pts: ruim ? 30 : 0, extra: "" });
    const score = seguro ? 15 : Math.max(40, ruim ? Math.max(70, dest.score) : 0);
    return { raw, u: { url: raw, host: "", display: "intent:", reg: "", flags: [], defanged: E.defang(raw.slice(0, 60).replace(":", "[:]")), marks: null }, items, score, level: score >= 75 ? LV.extreme : score >= 50 ? LV.high : score >= 25 ? LV.med : LV.low };
  }

  // ctx (opcional, só na extensão): o e-mail aberto { sender, verified, anchors: [{ text, href }] }.
  // Só é usado se o link conferido estiver mesmo nesse e-mail; um link colado de outro lugar não herda o remetente.
  function analyzeLink(input, ctx, nivel = 0) {
    const oficialDeVerdade = u => u.official && !u.freeHosting && !u.nomeLink;
    const MAX_COLADO = 20000, MAX_LINK = 4000; // endereço de verdade não chega a 4.000 letras; além disso só serve para travar
    let raw = E.lerEntidades(String(input || "").trim().slice(0, MAX_COLADO), true).trim();
    // javascript:, data:, blob:, vbscript: não levam a um site: rodam código ou abrem um arquivo montado ali mesmo
    let esq = raw.replace(/[\u0000-\u001f\u007f]/g, "").match(/^\s*(javascript|data|blob|vbscript|file|search-ms|ms-(?:appinstaller|msdt|officecmd|search)):(?!\s*\d)/i);
    if (/^intent:/i.test(raw)) return linkDeApp(raw.slice(0, MAX_LINK), nivel);
    if (!esq) { const p = E.linksPerigosos(raw)[0]; if (p) { raw = p.url; esq = [p.esquema + ":", p.esquema]; } } // no meio de um texto colado
    if (esq) {
      const items = [{ state: "bad", title: `Link do tipo “${esq[1].toLowerCase()}:”`, desc: esq[1].toLowerCase() === "file" ? "Abre um arquivo do computador, não um site. Em e-mail isso não tem uso legítimo." : ESQUEMA_WIN.test(esq[1]) ? "Não é um endereço de site: ele abre um programa do Windows ou uma pasta em outro computador, e golpistas usam isso para instalar vírus." : "Não é um endereço de site: ele roda código ou abre um arquivo montado dentro do próprio link. Em e-mail isso não tem uso legítimo.", pts: 90, extra: "" }];
      return { raw, u: { url: raw, host: "", display: esq[1].toLowerCase() + ":", reg: "", flags: [], defanged: E.defang(raw.slice(0, 60).replace(":", "[:]")), marks: null }, items, score: 90, level: LV.extreme };
    }
    const found = E.extractUrls(raw);
    if (found.length) raw = found[0];
    if (!raw) return null;
    const tamanho = raw.length, cortado = tamanho > MAX_LINK;
    raw = raw.slice(0, MAX_LINK);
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
    // Link de conversa do WhatsApp (wa.me/55…): não esconde destino, ele mostra o número. Não é encurtador.
    const zap = /^(?:www\.)?(?:wa\.me|api\.whatsapp\.com)$/.test(u.host);
    if (zap) u.flags = u.flags.filter(fl => !/^Encurtador/.test(fl.label));

    // Página de links (Linktree): ela aparece antes e mostra os botões, então não é encurtador
    const pagLinks = PAGINA_DE_LINKS.test(u.host);
    if (pagLinks) u.flags = u.flags.filter(fl => !/^Encurtador/.test(fl.label));
    // LinkedIn e Baidu têm um repasse próprio que guarda o destino no servidor deles, como um encurtador
    const repasse = /(?:^|\.)linkedin\.com$/.test(u.host) && /^https?:\/\/[^/]+\/slink\?/i.test(raw) ? "link curto do LinkedIn" : /^(?:www\.)?baidu\.com$/.test(u.host) && /^https?:\/\/[^/]+\/link\?/i.test(raw) ? "repasse do Baidu" : "";
    if (repasse && !u.reescrito) u.reescrito = { via: repasse, original: raw, opaco: true };

    if (u.reescrito) add("unk", "Link reescrito: " + u.reescrito.via, E.notaReescrito(u.reescrito, u.defanged));

    // 1) Tamanho
    const limpo = raw.replace(RASTREIO, "$1"), rastros = raw.length - limpo.length;
    const len = cortado ? tamanho : limpo.length; // sem os códigos de rastreio de clique
    if (cortado) add("bad", "Endereço gigante", "Só o começo foi conferido. Endereço desse tamanho costuma esconder o destino ou travar programas.", 25);
    const conhecido = oficialDeVerdade(u) || (u.rank && !u.lookalike);
    if (len > 54 && conhecido) add("ok", "Tamanho do link", `${len} caracteres: longo, mas normal em site conhecido (links de e-mail de marca levam códigos de rastreio do clique).`);
    else if (len <= 54) add("ok", "Tamanho do link", `${len} caracteres${rastros > 0 ? ", sem contar os códigos de rastreio de clique" : ""}: curto e fácil de conferir.`);
    else if (len <= 75) add("warn", "Tamanho do link", `${len} caracteres: um pouco longo, confira o começo do endereço.`, 5);
    else add("bad", "Tamanho do link", `${len} caracteres: links muito longos costumam esconder o destino real.`, 10);

    // 2) IP no lugar do nome
    if (u.redeDeCasa) add("warn", "Endereço da sua própria rede", `${u.host} é um aparelho da rede onde você está, como o roteador. Abra só se foi você quem procurou.`, 5);
    else if (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.host) || /^[0-9a-f:]+$/i.test(u.host) && u.host.includes(":")) add("bad", "Endereço IP no lugar do nome", `O link usa ${u.host} em vez de um nome de site. Empresas sérias não fazem isso.`, 20);
    else add("ok", "Usa nome de site (não IP)", `Domínio: ${u.display || u.host}`);

    // 3) Palavras suspeitas
    const low = (E.fold(limpo) + (u.soAcento ? " " + E.fold(u.display) : "")).replace(INOCUAS, "");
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

    // 6b) Checagens próprias do ISCA (além das clássicas e das do motor)
    const conhecidoOuProprio = conhecido || proprio;
    let caminho = "", busca = "";
    try { const x = new URL(/^https?:\/\//i.test(raw) ? raw : "http://" + raw); caminho = x.pathname; busca = x.search + x.hash; } catch { /* sem caminho */ }
    let buscaDec = busca; try { buscaDec = decodeURIComponent(busca.replace(/\+/g, " ")); } catch { /* como veio */ }
    const pisos = [];
    // Marca famosa escrita só no caminho (site-qualquer.shop/itau/login): o dono do site não é a marca
    if (!conhecidoOuProprio && !u.lookalike && caminho.length > 1) {
      // Só pedaços curtos do caminho (/itau/, /nubank-login): título de notícia ou de blog ("golpe-do-pix-itau") não conta
      const pedacos = E.fold(caminho).toLowerCase().split("/").map(x => x.replace(/\.[a-z0-9]{2,5}$/, "")).filter(x => x && x.split(/[^a-z0-9]+/).filter(Boolean).length <= 3);
      const pf = " " + pedacos.join(" ").replace(/[^a-z0-9]+/g, " ") + " ";
      const marca = /golpe|fraude|noticia|blog|dica|artigo|tutorial/.test(E.fold(caminho).toLowerCase()) ? null : K.BRANDS.find(b => b.re.test(pf) && !b.domains.includes(reg));
      if (marca) { add("bad", "Marca citada só no caminho do link", `O endereço fala em ${marca.name} depois da “/”, mas o site é ${reg}. O oficial é ${marca.site}.`, 25); pisos.push(hits.length ? 60 : 50); }
    }
    // E-mail da pessoa dentro do link (texto puro ou escondido em base64): página montada para uma vítima específica
    let caminhoDec = caminho; try { caminhoDec = decodeURIComponent(caminho); } catch { /* como veio */ }
    if (!conhecidoOuProprio && (busca || caminhoDec.includes("@"))) {
      const emailRe = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+/i;
      // E-mail do mesmo site do link (login da própria empresa) não conta
      const outro = m => !!m && E.registeredDomain(m[0].split("@")[1].toLowerCase()) !== reg;
      let achou = outro(buscaDec.match(emailRe)) || caminhoDec.includes("@") && caminhoDec.split("/").some(p => p.length < 200 && outro(p.match(/^[a-z0-9._%+-]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i)));
      if (!achou) for (const t of busca.split(/[=&#?/]/)) {
        if (t.length < 16 || !/^[A-Za-z0-9+/_-]+={0,2}$/.test(t)) continue;
        try { const d = (typeof atob === "function" ? atob : x => Buffer.from(x, "base64").toString("binary"))(t.replace(/-/g, "+").replace(/_/g, "/")); if (outro(d.match(emailRe))) { achou = true; break; } } catch { /* não é base64 */ }
      }
      // Descadastro e confirmação de presença levam o e-mail da pessoa por natureza
      const rotina = !hits.length && !u.flags.some(fl => fl.sev === "critical" || fl.sev === "high") && /descadastr|unsubscribe|opt-?out|cancelar-?(?:inscricao|newsletter|email)|preferencia|rsvp|convite/i.test(E.fold(caminho));
      if (achou && rotina) add("warn", "Traz um e-mail dentro do link", "O link já carrega um endereço de e-mail. É comum em descadastro e em confirmação de presença, mas não digite senha nem dados nessa página.", 5);
      else if (achou) { add("bad", "Traz um e-mail dentro do link", "O link já carrega o endereço de e-mail de alguém. Páginas falsas fazem isso para mostrar o seu e-mail preenchido e parecer de confiança.", 20); pisos.push(55); }
    }
    // Nome de site com cara de sorteado (xk7q2-pj9w.top): golpe troca de domínio todo dia e gera nomes aleatórios
    const rotulo = (reg.split(".")[0] || "").toLowerCase();
    if (!conhecidoOuProprio && !fh && rotulo.length >= 6) {
      const letras = rotulo.replace(/[^a-z]/g, ""), digitos = rotulo.replace(/[^0-9]/g, "").length;
      const vogais = (letras.match(/[aeiou]/g) || []).length / Math.max(1, letras.length);
      const consec = Math.max(0, ...(letras.match(/[^aeiou]+/g) || [""]).map(x => x.length));
      const mistura = (rotulo.match(/[a-z][0-9]|[0-9][a-z]/g) || []).length;
      if (mistura >= 3 || (digitos >= 3 && mistura >= 2 && digitos < rotulo.length - 2) || consec >= 5 || (letras.length >= 6 && vogais < 0.2)) {
        add("warn", "Nome do site com cara de aleatório", `“${rotulo}” não parece nome de empresa: golpistas registram nomes sorteados e trocam de site todo dia.`, 15);
        if (hits.length || /\b(pix|mae|pai|premio|saque)\b/.test(E.fold(caminho).replace(/[^a-z0-9]+/gi, " "))) pisos.push(50);
      }
    }
    // "banco" no nome do site sem ser um banco oficial (inter-banco.co, banco-digital-app.com)
    if (!conhecidoOuProprio && /(?:^|-)(?:banco|bank)(?:-|$)/.test(rotulo) && (!/\.br$/.test(reg) || hits.length)) {
      add("bad", "Usa “banco” no nome sem ser banco oficial", `${reg} não está na lista de bancos e domínios oficiais do ISCA. Banco de verdade usa o próprio nome no site.`, 20); pisos.push(50);
    }
    // Nome do site que finge ser parte do endereço: https-itau.com, www-caixa.app, http-gov.online
    if (!conhecidoOuProprio && /^(?:https?|www\d?)[-.]/.test(rotulo + ".") && rotulo.replace(/^(?:https?|www\d?)-?/, "").length >= 3) {
      add("bad", "Nome do site finge ser parte do endereço", `“${rotulo}” começa com “${rotulo.match(/^(?:https?|www\d?)/)[0]}” para parecer o começo normal de um link. Site de verdade não precisa disso.`, 20); pisos.push(hits.length || K.BRANDS.some(b => b.re.test(" " + rotulo.replace(/-/g, " ") + " ")) ? 60 : 45);
    }
    // .zip e .mov: domínios que parecem nome de arquivo (fatura.zip, video.mov)
    const tld = (reg.split(".").pop() || "").toLowerCase();
    if (!conhecidoOuProprio && ["zip", "mov"].includes(tld)) {
      add("bad", `Domínio .${tld} que parece nome de arquivo`, `${reg} parece um arquivo (.${tld}), mas é um site. Golpistas usam isso para você achar que vai baixar um documento ou vídeo.`, 20); pisos.push(55);
    }
    // IPFS e gateways (ipfs.io/ipfs/…, *.ipfs.dweb.link, w3s.link): ninguém consegue tirar a página do ar, kits adoram
    if (/(?:^|\.)(?:ipfs\.io|dweb\.link|w3s\.link|nftstorage\.link|cf-ipfs\.com|cloudflare-ipfs\.com|4everland\.io|fleek\.co)$/.test(u.host) || /^[a-z0-9]{40,}\.ip[fn]s\./.test(u.host) || /^\/ip[fn]s\/[a-z0-9]{30,}/i.test(caminho)) {
      add("bad", "Página guardada no IPFS", "A página está no IPFS, uma rede onde qualquer um publica e quase ninguém consegue tirar do ar. Empresas não colocam login nem pagamento lá.", 20); pisos.push(hits.length ? 65 : 50);
    }
    // Site com data ou campanha no nome (natal2026, blackfriday-ofertas, promo-dezembro): feito para durar semanas
    if (!conhecidoOuProprio && /(?:natal|blackfriday|black-friday|cyber|promo|oferta|liquida|queima|sorteio|premio|bonus|saque|resgate)\D{0,3}(?:20[2-3]\d|\d{2})?|(?:20[2-3]\d)/.test(rotulo) && /(?:natal|black|cyber|promo|oferta|liquida|queima|sorteio|premio|bonus|saque|resgate|20[2-3]\d)/.test(rotulo) && rotulo.length >= 6 && !/\.(?:gov|jus|leg|mil)\.br$/.test(reg)) {
      add("warn", "Nome do site com data ou campanha", `“${rotulo}” parece site feito só para uma promoção ou data. Esses sites somem depois de semanas, e golpistas usam isso no Natal e na Black Friday.`, 12);
      // Em .br (que exige CPF ou CNPJ), a palavra do próprio nome não conta duas vezes
      if ((/\.br$/.test(reg) ? hits.some(w => !rotulo.includes(w)) : hits.length) || u.flags.some(fl => /Extensão de domínio comum/.test(fl.label))) pisos.push(50);
    }
    // Muitos códigos %xx no nome ou no caminho: esconde o texto de verdade do endereço
    // Só letras, números e pontuação comum: acento (%C3%A7) e espaço (%20) o navegador codifica sozinho
    const pct = ((u.host + caminho).match(/%(?:3[0-9]|[46][1-9a-f]|[57][0-9a]|2[5def])/gi) || []).length;
    if (!conhecidoOuProprio && pct >= 6) {
      let lido = caminho; try { lido = decodeURIComponent(caminho); } catch { /* como veio */ }
      const esc2 = WORDS.filter(w => E.fold(lido).toLowerCase().includes(w));
      add(esc2.length ? "bad" : "warn", "Endereço cheio de códigos (%xx)", `O endereço tem ${pct} códigos como “%2F”, que escondem o texto do link${esc2.length ? `. Traduzido, ele diz ${esc2.slice(0, 3).map(w => "“" + w + "”").join(", ")}` : ""}. Sites comuns não precisam disso.`, esc2.length ? 22 : 12);
      if (esc2.length) pisos.push(55);
    }
    // ".com-br", "gov-br", "govbr" no meio do nome sem o site terminar em .br: imita endereço brasileiro oficial
    const marcaNoNome = K.BRANDS.some(b => b.re.test(" " + E.fold(u.host).toLowerCase().replace(/[^a-z0-9]+/g, " ") + " "));
    if (!conhecidoOuProprio && !/\.br$/.test(reg) && /(?:^|[.-])(?:com|gov|org|jus|leg|net)-?br(?:[.-]|$)/.test(u.host.toLowerCase())) {
      const pedaco = u.host.toLowerCase().match(/(?:com|gov|org|jus|leg|net)-?br/)[0];
      add("bad", "Finge terminar em .br", `O nome tem “${pedaco}” para parecer um endereço brasileiro oficial (.${pedaco.replace(/-?br$/, "")}.br), mas o site de verdade é ${reg}.`, 22); pisos.push(hits.length || marcaNoNome ? 60 : 50);
    }
    // DNS dinâmico (duckdns, no-ip, ddns.net…): nome grátis que aponta para o computador de qualquer um
    const DDNS = /(?:^|\.)(?:duckdns\.org|ddns\.net|no-ip\.(?:org|biz|info)|hopto\.org|zapto\.org|sytes\.net|servehttp\.com|serveftp\.com|myftp\.(?:org|biz)|redirectme\.net|dynu\.net|freeddns\.org|ddnsfree\.com|dynv6\.net|mooo\.com|chickenkiller\.com|publicvm\.com|kozow\.com|accesscam\.org|camdvr\.org)$/;
    if (DDNS.test(u.host.toLowerCase()) && !/^(?:www\.)?[a-z0-9-]+\.[a-z]+$/.test(u.host.toLowerCase().replace(/^www\./, "www.")) && !/^www\.[^.]+\.[a-z]+$/.test(u.host.toLowerCase())) {
      add("bad", "Endereço de DNS dinâmico", "O site usa um nome grátis de DNS dinâmico, que aponta para o computador de qualquer pessoa. Banco, loja e governo não usam isso.", 18); pisos.push(hits.length || marcaNoNome ? 60 : 50);
    }
    // IP escondido dentro do nome (192.168.0.5.nip.io, 10-0-0-1.sslip.io): o "site" é o computador de alguém
    if (/(?:^|\.)(?:nip\.io|sslip\.io|xip\.io|nip\.direct|traefik\.me|localtest\.me|lvh\.me)$/.test(u.host.toLowerCase()) && /\d{1,3}[.-]\d{1,3}[.-]\d{1,3}[.-]\d{1,3}/.test(u.host)) {
      add("bad", "IP escondido dentro do nome", "O nome do site é só um número de IP disfarçado (serviços como nip.io transformam qualquer IP em nome). Quem usa isso aponta para um computador qualquer, não para uma empresa.", 22); pisos.push(hits.length || marcaNoNome ? 65 : 55);
    }
    // "pix", "pagamento", "boleto" no NOME de um site que não é banco nem órgão conhecido: página de cobrança improvisada
    const PAGA_NOME = (" " + rotulo.replace(/[^a-z0-9]+/g, " ") + " ").match(/ (pix|pagamentos?|boletos?|fatura|cobrancas?|segunda ?via|2via|quitar|acordo|taxas?|tarifa|reembolso|estorno) /);
    if (!conhecidoOuProprio && PAGA_NOME && !/\.(?:gov|jus|leg|mp|b)\.br$/.test(reg)) {
      add("bad", "Nome do site fala em pagamento", `O nome “${rotulo}” fala em “${PAGA_NOME[1]}”, mas o site não é de banco, loja ou órgão conhecido. Página de cobrança improvisada é como o golpe recebe o Pix ou o boleto.`, 18); pisos.push(hits.length || marcaNoNome || /\b(?:qr|pagar|checkout|id=)/.test(caminho + busca) ? 55 : 50);
    }
    // Formulário online (Google Forms, Jotform, Typeform…) que fala em banco, senha ou cartão: empresa não pede isso em formulário
    const FORM = /(?:^|\.)(?:forms\.gle|forms\.office\.com|forms\.microsoft\.com|jotform\.com|jotform\.co|typeform\.com|tally\.so|wufoo\.com|formstack\.com|123formbuilder\.com|zfrmz\.com|forms\.zohopublic\.com|surveymonkey\.com)$/.test(u.host.toLowerCase()) || (/(?:^|\.)docs\.google\.com$/.test(u.host.toLowerCase()) && /^\/forms\//.test(caminho));
    if (FORM && caminho.length > 3 && !/^\/(?:templates?|pricing|blog|help|features?|about|signup|login)\b/i.test(caminho)) {
      const t2 = " " + E.fold(caminho + " " + buscaDec).toLowerCase().replace(/[^a-z0-9]+/g, " ") + " ";
      const marcaF = K.BRANDS.find(b => b.re.test(t2));
      const isca = WORDS.filter(w => t2.includes(" " + w));
      if (marcaF || isca.length) { add("bad", "Formulário online pedindo login ou dados", `É um formulário comum${marcaF ? ` usando o nome ${marcaF.name}` : ""}${isca.length ? ` e fala em ${isca.slice(0, 2).map(w => "“" + w + "”").join(" e ")}` : ""}. Banco e empresa nunca pedem senha, cartão ou código em formulário.`, 20); pisos.push(55); }
      else add("warn", "É um formulário online", "Qualquer pessoa cria um formulário desses. Responda só se você sabe quem mandou, e nunca coloque senha, cartão ou código.", 0);
    }
    // "gov" escrito no nome ou na primeira pasta, num site que não termina em .gov.br
    const h0 = u.host.toLowerCase(), hBr = /\.br$/.test(reg), partes = h0.split(/[.-]/);
    if (!conhecidoOuProprio && !/(?:^|\.)(?:gov|gob|gouv)(?:\.[a-z]{2})?$/.test(h0)) {
      const noNome = partes.some(p => p === "gov" || p === "govbr"), naPasta = /^\/gov(?:[.-]?br)?(?:\/|$)/i.test(caminho) && /cidad|regular|declar|brasil|cpf|login|entrar|acess|consult|receita|benef/i.test(h0 + caminho);
      if (noNome || naPasta) { add("bad", "Fala em “gov”, mas não é site do governo", `Site do governo brasileiro termina em “.gov.br”. Este é de ${reg}: a palavra “gov” ${noNome ? "no nome" : "na pasta"} é só enfeite.`, 22); if (!hBr || naPasta || hits.length) pisos.push(55); }
    }
    // Apelido curto de banco + palavra de banco (bb-…, inter-…, c6-…): curto demais para a conferência de marcas
    const pr = rotulo.split("-");
    if (!conhecidoOuProprio && !u.lookalike && !u.nomeLink && pr.length > 1 && /^(?:bb|inter|c6|pan|iti|btg|bv|next)$/.test(pr[0]) && pr.slice(1).some(p => /^(?:pix|i?token|contas?|cartao|modulo|chave|pj|correntista|emprestimo|cliente|seguranca|atualiza(?:cao|r)?)$/.test(p))) {
      add(hBr ? "warn" : "bad", "Apelido de banco no nome do site", `“${rotulo}” junta “${pr[0]}” com palavra de banco, mas ${reg} não está na lista de sites oficiais do ISCA. Abra o banco pelo aplicativo.`, hBr ? 12 : 22); if (!hBr) pisos.push(55);
    }
    // Começo sorteado antes de um nome que pede confirmação (7f3a-91bc.office-verificar.net): um endereço para cada vítima
    const ini = partes.length > 2 ? h0.split(".")[0] : "", nDig = ini.replace(/[^0-9]/g, "").length;
    if (!conhecidoOuProprio && !fh && h0 !== reg && ini.length >= 5 && ini.length <= 24 && nDig >= 2 && (ini.match(/[a-z][0-9]|[0-9][a-z]/g) || []).length >= 2 && WORDS.some(w => rotulo.includes(w))) {
      add("bad", "Começo do endereço sorteado", `“${ini}” parece gerado na hora. Golpistas criam um endereço para cada pessoa, assim o bloqueio de um não derruba os outros.`, 20); pisos.push(55);
    }
    // Página em pasta técnica (/.well-known/, /cgi-bin/): costuma ser site invadido
    const tecnica = /^\/\.well-known\/(?!(?:acme-challenge|pki-validation|openid|oauth|apple-|assetlinks|security\.txt|change-password|webfinger|passkey|jwks|matrix|nostr|caldav|carddav|host-meta|nodeinfo|mta-sts|gpc|ai-plugin)).+/i.test(caminho) || /^\/cgi-bin\/.*\.(?:php|html?)$/i.test(caminho) && hits.length > 0;
    if (tecnica && !conhecidoOuProprio) { add("bad", "Página em pasta técnica do site", `A página está em “/${caminho.split("/")[1]}/”, uma pasta de uso interno. Quando aparece um login ali, quase sempre o site foi invadido e o dono nem sabe.`, 22); pisos.push(55); }
    // Hospedagem gratuita ou depósito de arquivos com página de entrada
    const entra = /(?:^|[/._-])(?:entrar|acessar|sign-?in|webmail|itoken)(?:[/._-]|$)/i.test(h0 + caminho);
    if (u.freeHosting && !proprio && !oficialDeVerdade(u) && entra) pisos.push(50);
    if (/(?:^|\.)(?:blob\.core\.windows\.net|s3[a-z0-9.-]{0,30}\.amazonaws\.com|digitaloceanspaces\.com)$/.test(h0) && /\.html?$/i.test(caminho)) {
      add("warn", "Página dentro de um depósito de arquivos", "Esse endereço serve para guardar arquivos, e qualquer pessoa aluga um. O nome da Microsoft ou da Amazon no fim não quer dizer que a página é delas.", 15); if (hits.length || entra) pisos.push(55);
    }
    // Login verdadeiro da Microsoft ou do Google usado como ponte
    if (/^(?:login\.microsoftonline\.com|login\.live\.com|accounts\.google\.com)$/.test(h0) && /\/(?:oauth20?_?authorize|authorize|auth|oauthchooseaccount)(?:[/.]|$)/i.test(caminho)) {
      let q = null; try { q = new URL(raw).searchParams; } catch { /* sem parâmetros */ }
      const volta = q ? q.get("redirect_uri") || "" : "", escopo = q ? q.get("scope") || "" : "";
      const amplo = /\bMail\.(?:Read|Send)|\bFiles\.Read(?:Write)?\b|\bContacts\.Read|mail\.google\.com|auth\/gmail|auth\/drive(?:\s|$)/i.test(escopo);
      if (q && !volta && /(?:^|\s)none(?:\s|$)/i.test(q.get("prompt") || "")) { add("bad", "Login verdadeiro usado como ponte", "O endereço é mesmo do serviço de login, mas pede para pular a tela e seguir para outro site, que não aparece no link. Golpistas usam isso para parecer confiável.", 20); pisos.push(50); }
      if (amplo) add("warn", "Pede acesso aos seus e-mails ou arquivos", "Se você aceitar, um aplicativo de outra pessoa passa a ler seus e-mails ou arquivos, mesmo sem a sua senha. Aceite só se você conhece o aplicativo.", 10);
      if (/^https?:\/\//i.test(volta)) {
        const v = E.inspectUrl(volta, false), ruim = v.lookalike || v.nomeLink || v.tunel || v.flags.some(fl => /Extensão de domínio comum|Endereço IP/.test(fl.label)) && !/^http:\/\/127\./.test(volta);
        if (ruim || v.freeHosting && !oficialDeVerdade(v)) { add("bad", "Depois do login, leva a um site duvidoso", `A tela de login é verdadeira, mas ao terminar você é enviado para ${v.display || v.host}, que qualquer pessoa pode ter criado.`, 20); pisos.push(ruim || amplo ? 60 : 30); }
      }
    }
    // Página onde se digita um código para conectar outro aparelho
    if (/^(?:www\.)?microsoft\.com\/(?:devicelogin|link)\b|^login\.microsoftonline\.com\/[^/]+\/oauth2\/(?:v2\.0\/)?deviceauth|^(?:www\.)?google\.com\/device\b|^github\.com\/login\/device\b/i.test(h0 + caminho)) add("warn", "Página para conectar outro aparelho", "A página é verdadeira, mas o código digitado nela dá acesso à sua conta. Só digite um código que apareceu na sua própria TV ou no seu computador, nunca um que alguém mandou.", 0);
    // Nome comprido: no celular só aparece o começo
    if (!conhecidoOuProprio && !fh && h0.length >= 45 && partes.length >= 5 && !/\.(?:gov|jus|leg|mp|edu|mil)\.br$/.test(h0)) add("warn", "Nome comprido demais para a tela do celular", `No celular aparece só o começo do endereço, e quem manda é o final: ${reg}.`, 12);
    // Porta fora do padrão (…com:8443): site comum não precisa disso
    const porta = (raw.match(/^https?:\/\/[^/?#]+:(\d{2,5})(?=[/?#]|$)/i) || [])[1];
    if (porta && !["80", "443"].includes(porta) && !conhecidoOuProprio) add("warn", "Porta fora do padrão", `O link usa a porta ${porta}. Sites comuns não precisam disso; é mais visto em servidor improvisado.`, 10);
    // Encurtador ou página de links (bit.ly, linktr.ee) cujo nome já fala em pix, prêmio, saque…
    const curto = u.flags.some(fl => /^Encurtador/.test(fl.label)) || pagLinks || !!repasse;
    if (pagLinks) add("warn", "Página de links", "É uma lista de botões que qualquer pessoa monta. Confira para onde cada botão leva antes de abrir.", 8);
    if (curto) {
      const slug = E.fold(caminho).toLowerCase(), isca = WORDS.filter(w => slug.includes(w)).concat(/natal|gratis|premio|ganhe|ganhou|saque|beneficio/.test(slug) ? [slug.match(/natal|gratis|premio|ganhe|ganhou|saque|beneficio/)[0]] : []);
      if (isca.length) { add("bad", "O link curto já fala em dinheiro", `O nome escolhido para o link (${caminho.slice(0, 40)}) tem ${[...new Set(isca)].slice(0, 3).map(w => "“" + w + "”").join(", ")}. Link curto de empresa séria não promete nada no nome.`, 15); pisos.push(55); }
    }
    // WhatsApp: mostra com quem a conversa abre e a mensagem que já vem escrita
    let zapInfo = null;
    if (zap) {
      const num = (caminho.match(/\/(\d{8,15})/) || buscaDec.match(/phone=(\d{8,15})/) || [])[1] || "";
      const texto = (buscaDec.match(/text=([^&#]*)/) || [])[1] || "";
      zapInfo = { num, texto };
      add("ok", "Link de conversa do WhatsApp", num ? `Abre uma conversa com o número ${fmtTel(num)}. Antes de pagar ou passar dados, confirme quem é por outro canal.` : "Abre o WhatsApp. Confira com quem é a conversa antes de mandar dados.");
      const tf = E.fold(texto).toLowerCase();
      if (num.length >= 10 && !num.startsWith("55")) { const isca = /\b(?:vagas?|emprego|home ?office|trabalho|renda|investi\w*|premio|pix|banco|suporte)\b/.test(tf); add("warn", "Número de fora do Brasil", "O número não começa com 55, o código do Brasil. Se quem escreveu diz ser empresa brasileira, desconfie.", isca ? 20 : 8); if (isca) pisos.push(50); }
      if (/\b(pix|premio|ganhei|ganhou|resgat\w*|saque|sorteio|desbloque\w*|codigo|senha|cpf|emprestimo|taxa)\b/.test(tf)) { add("warn", "A mensagem já vem escrita", `Ao abrir, o WhatsApp já preenche: “${texto.slice(0, 80)}”. Isso é comum em golpe de prêmio e de “atendimento”.`, 20); pisos.push(50); }
    }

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
    const crit = u.flags.filter(fl => fl.sev === "critical").length + (/^\d{1,3}(\.\d{1,3}){3}$/.test(u.host) && !u.redeDeCasa ? 1 : 0);
    if (!oficialDeVerdade(u)) { if (u.lookalike) score = Math.max(score, 80); if (crit >= 2) score = Math.max(score, 80); else if (crit === 1) score = Math.max(score, 60); }
    if (repasse || u.flags.some(fl => /^Encurtador/.test(fl.label))) score = Math.max(score, 35); // destino escondido
    // Página de login/pagamento num site gratuito ou temporário (workers.dev, ngrok, netlify…): quase sempre golpe
    if (!oficialDeVerdade(u) && !proprio && u.freeHosting && hits.length) score = Math.max(score, 50);
    // .br exige CPF/CNPJ para registrar, então pesa menos; mas tema de golpe no nome + isca no caminho já é golpe
    if (u.tema) score = Math.max(score, u.tema.br ? (hits.length ? 50 : 30) : 55);
    if (u.contaFalsa) score = Math.max(score, 60);
    // Túnel temporário (loclx.io, loca.lt, trycloudflare…): empresa séria não manda link assim para cliente
    if (u.tunel) score = Math.max(score, hits.length ? 65 : 50);
    if (ctxCrit) score = Math.max(score, 60);
    if (pisoIdade) score = Math.max(score, pisoIdade);
    pisos.forEach(p => { score = Math.max(score, p); });
    if (dentro && dentro.score >= 50) score = Math.max(score, dentro.score);
    score = Math.max(0, Math.min(100, score));
    const level = score >= 75 ? LV.extreme : score >= 50 ? LV.high : score >= 25 ? LV.med : LV.low;
    // Rota: por onde o link passa e onde ele chega, montada só lendo o endereço
    const rota = [];
    const hostDe = x => { try { return new URL(/^https?:\/\//i.test(x) ? x : "http://" + x).hostname.replace(/^www\./, ""); } catch { return x; } };
    if (reescrito) {
      rota.push({ tipo: "inicio", host: hostDe(reescrito.original), desc: "É o endereço em que você clicaria." });
      (reescrito.cadeia || [reescrito.via]).forEach(v => rota.push({ tipo: "passa", host: v, desc: "Repassa você adiante, sem mostrar página." }));
    } else rota.push({ tipo: "inicio", host: u.display || u.host, desc: "É o endereço em que você clicaria." });
    if (curto && !zap) rota.push({ tipo: "escondido", host: "?", desc: `${u.host} é um encurtador ou página de links: o destino fica guardado no servidor dele e só aparece abrindo. Use a prévia online para ver sem abrir.` });
    if (dentro) rota.push({ tipo: "passa", host: dentro.u.display || dentro.u.host, desc: "O link carrega este outro endereço e repassa você para ele." });
    if (zapInfo) rota.push({ tipo: "fim", host: "WhatsApp" + (zapInfo.num ? " · " + fmtTel(zapInfo.num) : ""), desc: "Abre uma conversa. Quem está do outro lado pode ser qualquer pessoa." });
    else if (!(curto && !dentro)) {
      const fin = dentro || { u, score }, fu = fin.u;
      const arq = (/\.(apk|exe|msi|scr|bat|cmd|js|vbs|zip|rar|7z|iso|dmg|pkg|xapk|apks)(?:[?#]|$)/i.exec(fu.url || raw) || [])[1];
      rota.push({ tipo: "fim", host: fu.display || fu.host, dono: fu.reg || fu.host, risco: fin.score, arquivo: arq ? arq.toLowerCase() : "",
        desc: arq ? `Baixa um arquivo .${arq.toLowerCase()} direto, sem página no meio.` : `Página de ${fu.reg || fu.host}.` });
    }
    const alvo = dentro && !dentro.error ? dentro.u.url : (reescrito ? raw : (u.url || raw));
    const preview = !zap ? limparPrevia(alvo) : "";
    return { raw, u, items, score, level, icann, idadeConsultavel: !fh && !conhecido && !/^[0-9a-f:.]+$/i.test(u.host), destinoFinal: dentro ? (dentro.u.display || dentro.u.host) : "", rota, preview };
  }

  // Telefone com DDI 55 no formato brasileiro
  function fmtTel(n) {
    const m = String(n).match(/^55(\d{2})(\d{4,5})(\d{4})$/);
    return m ? `+55 (${m[1]}) ${m[2]}-${m[3]}` : "+" + n;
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

  // Mesmo medidor da análise: 4 faixas separadas, número dentro do arco, marcador por fora
  function gauge(score) {
    const g = score * 1.8 - 90;
    return `<div class="gauge-arco ld-gauge" role="img" aria-label="Risco do link: ${score}%">
      <svg viewBox="0 0 240 140" aria-hidden="true">
        <g class="gp-arco" stroke-width="10" fill="none" stroke-linecap="butt"><path d="M 16.00 128.00 A 104 104 0 0 1 16.26 120.65" stroke="#18b985"/><path d="M 16.21 121.38 A 104 104 0 0 1 16.94 114.07" stroke="#1cbb82"/><path d="M 16.84 114.79 A 104 104 0 0 1 18.03 107.53" stroke="#20bd7f"/><path d="M 17.89 108.24 A 104 104 0 0 1 19.54 101.08" stroke="#23c07d"/><path d="M 19.36 101.78 A 104 104 0 0 1 21.46 94.74" stroke="#27c27a"/><path d="M 21.23 95.43 A 104 104 0 0 1 23.78 88.54" stroke="#2bc478"/><path d="M 23.51 89.21 A 104 104 0 0 1 26.49 82.49" stroke="#2fc675"/><path d="M 26.17 83.14 A 104 104 0 0 1 29.57 76.63" stroke="#33c873"/><path d="M 29.22 77.26 A 104 104 0 0 1 33.03 70.98" stroke="#36ca70"/><path d="M 32.63 71.59 A 104 104 0 0 1 36.83 65.56" stroke="#3acc6d"/><path d="M 36.40 66.14 A 104 104 0 0 1 40.98 60.39" stroke="#3ece6b"/><path d="M 40.51 60.94 A 104 104 0 0 1 44.94 56.02" stroke="#4cce67"/><path d="M 48.02 52.94 A 104 104 0 0 1 53.36 48.16" stroke="#6fcc5f"/><path d="M 52.80 48.62 A 104 104 0 0 1 58.43 44.18" stroke="#83cb5b"/><path d="M 57.85 44.62 A 104 104 0 0 1 63.74 40.53" stroke="#97ca57"/><path d="M 63.13 40.93 A 104 104 0 0 1 69.26 37.22" stroke="#abc952"/><path d="M 68.63 37.57 A 104 104 0 0 1 74.98 34.25" stroke="#bfc84e"/><path d="M 74.33 34.57 A 104 104 0 0 1 80.87 31.64" stroke="#d3c749"/><path d="M 80.20 31.92 A 104 104 0 0 1 86.91 29.40" stroke="#e7c645"/><path d="M 86.23 29.64 A 104 104 0 0 1 93.08 27.54" stroke="#f5c342"/><path d="M 92.38 27.73 A 104 104 0 0 1 99.35 26.07" stroke="#f6bb41"/><path d="M 98.64 26.22 A 104 104 0 0 1 105.71 24.99" stroke="#f6b441"/><path d="M 104.99 25.09 A 104 104 0 0 1 112.11 24.30" stroke="#f7ad40"/><path d="M 111.39 24.36 A 104 104 0 0 1 117.82 24.02" stroke="#f8a63f"/><path d="M 122.18 24.02 A 104 104 0 0 1 129.34 24.42" stroke="#f9993e"/><path d="M 128.61 24.36 A 104 104 0 0 1 135.73 25.20" stroke="#f9913e"/><path d="M 135.01 25.09 A 104 104 0 0 1 142.07 26.37" stroke="#fa8a3d"/><path d="M 141.36 26.22 A 104 104 0 0 1 148.32 27.93" stroke="#fa833d"/><path d="M 147.62 27.73 A 104 104 0 0 1 154.46 29.87" stroke="#fb7b3c"/><path d="M 153.77 29.64 A 104 104 0 0 1 160.47 32.20" stroke="#fb7640"/><path d="M 159.80 31.92 A 104 104 0 0 1 166.32 34.89" stroke="#fc7244"/><path d="M 165.67 34.57 A 104 104 0 0 1 172.00 37.93" stroke="#fc6d49"/><path d="M 171.37 37.57 A 104 104 0 0 1 177.48 41.33" stroke="#fd694d"/><path d="M 176.87 40.93 A 104 104 0 0 1 182.73 45.05" stroke="#fd6552"/><path d="M 182.15 44.62 A 104 104 0 0 1 187.75 49.09" stroke="#fd6056"/><path d="M 187.20 48.62 A 104 104 0 0 1 191.98 52.94" stroke="#fe5c5b"/><path d="M 195.06 56.02 A 104 104 0 0 1 199.96 61.50" stroke="#fe5463"/><path d="M 199.49 60.94 A 104 104 0 0 1 204.03 66.72" stroke="#ff5067"/><path d="M 203.60 66.14 A 104 104 0 0 1 207.76 72.20" stroke="#fe4b69"/><path d="M 207.37 71.59 A 104 104 0 0 1 211.14 77.90" stroke="#fc4766"/><path d="M 210.78 77.26 A 104 104 0 0 1 214.14 83.80" stroke="#f94363"/><path d="M 213.83 83.14 A 104 104 0 0 1 216.76 89.88" stroke="#f73f61"/><path d="M 216.49 89.21 A 104 104 0 0 1 218.99 96.12" stroke="#f53c5e"/><path d="M 218.77 95.43 A 104 104 0 0 1 220.82 102.49" stroke="#f2385b"/><path d="M 220.64 101.78 A 104 104 0 0 1 222.24 108.96" stroke="#f03458"/><path d="M 222.11 108.24 A 104 104 0 0 1 223.25 115.51" stroke="#ee3056"/><path d="M 223.16 114.79 A 104 104 0 0 1 223.83 122.10" stroke="#eb2c53"/><path d="M 223.79 121.38 A 104 104 0 0 1 224.00 128.00" stroke="#e92850"/></g>
        
        <g transform="rotate(${g.toFixed(1)} 120 128)"><path class="gp-marca" d="M 120 13 L 110.5 -3 Q 120 1.5 129.5 -3 Z"/></g>
      </svg>
      <div class="gauge-val"><div class="num">${score}<small>%</small></div><div class="cap gauge-cap">RISCO DO LINK</div></div>
    </div>`;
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

  // Cartão de destaque, como o da Análise: a frase que resume e os números do link em chips
  function destaque(res, c) {
    const ruins = res.items.filter(i => i.state === "bad"), atencao = res.items.filter(i => i.state === "warn"), oks = res.items.filter(i => i.state === "ok");
    const pesa = l => l.slice().sort((a, b) => (b.pts || 0) - (a.pts || 0))[0], principal = pesa(ruins) || pesa(atencao); // o motivo mais forte, não o primeiro conferido
    const golpe = res.score >= 50, ic = golpe ? "shield-x" : res.score >= 25 ? "shield-alert" : "shield-check";
    const frase = principal
      ? (golpe ? "Não abra: " : "Atenção: ") + principal.title.replace(/\.$/, "") + "."
      : "Nada de grave no endereço. Mesmo assim, prefira digitar o site oficial ou usar o app.";
    const https = /^https:/i.test(res.u.url) ? "HTTPS" : /^http:/i.test(res.u.url) ? "Sem HTTPS" : "Sem protocolo";
    const chip = (ic2, t) => `<span class="ld-chip"><i data-lucide="${ic2}" class="i"></i>${t}</span>`;
    return `<div class="ld-headline" style="--lv:${c}"><i data-lucide="${ic}" class="i"></i><span>${esc(frase)}</span></div>
      <div class="ld-chips">${chip("building-2", "Dono: <b>" + esc(res.u.reg || res.u.host) + "</b>")}${chip("lock", esc(https))}${chip("alert-triangle", (ruins.length + atencao.length) + " ponto(s) de atenção")}${chip("check-circle-2", oks.length + " ok")}</div>`;
  }

  // Para onde o link leva: cada parada, do clique ao destino
  const ROTA_IC = { inicio: "mouse-pointer-click", passa: "corner-down-right", escondido: "eye-off", fim: "flag" };
  function rotaHtml(res) {
    if (!res.rota || !res.rota.length) return "";
    const cor = r => r == null ? "" : r >= 50 ? "bad" : r >= 25 ? "warn" : "ok";
    const passos = res.rota.map((p, i) => `<li class="rt-p ${p.tipo} ${cor(p.risco)}">
        <span class="rt-ic" aria-hidden="true"><i data-lucide="${ROTA_IC[p.tipo]}" class="i"></i></span>
        <div><small>${p.tipo === "inicio" ? "Você clica em" : p.tipo === "passa" ? "Passa por" : p.tipo === "escondido" ? "Destino escondido" : "Chega em"}</small>
        <b class="mono">${esc(p.host)}</b>${p.dono && p.dono !== p.host ? ` <span class="faint">· quem controla: ${esc(p.dono)}</span>` : ""}${p.risco != null && i ? ` <span class="rt-risco ${cor(p.risco)}">${p.risco}%</span>` : ""}
        <span class="rt-d">${esc(p.desc)}</span></div></li>`).join("");
    return `<div class="ld-rota"><div class="sub-h">Para onde este link leva</div><ol class="rt-lista">${passos}</ol></div>`;
  }
  // Prévia online: um serviço de captura de tela (WordPress mShots) visita o link no servidor DELE e devolve só uma foto.
  // Nada roda no seu computador e só o endereço (sem o que vem depois do "?" e do "#") sai do navegador, e só depois do seu clique.
  const PREVIA = "https://s0.wp.com/mshots/v1/", ISOLADO = "https://www.browserling.com/browse/win10/chrome156/"; // formato atual do Browserling: endereço codificado no fim (o antigo /b/ abre em branco)
  // Computador: tela 1280×960. Celular: a página monta a versão de celular (390×844), como num telefone.
  const TELAS = { pc: { q: "?w=1280&h=960", min: 1000, nome: "Computador" }, cel: { q: "?vpw=390&vph=844&w=390&h=844", min: 380, nome: "Celular" } };
  /* Endereço que pode ir para o serviço de fora: só site público, sem usuário e senha, porta, "?" nem "#".
     Se o caminho parece ter e-mail, CPF ou código pessoal, vai só a página inicial. "" = não mandar.
     A mesma regra está em extensao/previa.js; os testes dos dois usam a mesma tabela. */
  function limparPrevia(alvo) {
    let x; try { x = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(alvo) ? alvo : "http://" + alvo); } catch { return ""; }
    const h = x.hostname.toLowerCase().replace(/\.+$/, "");
    if (!/^https?:$/.test(x.protocol) || !h.includes(".") || /[\[\]:]/.test(h) || /\.(?:local|localhost|localdomain|internal|intranet|lan|home|corp|home\.arpa)$/.test(h)) return "";
    if (/^(?:0|10|127)\.\d+\.\d+\.\d+$|^(?:169\.254|192\.168|192\.0\.0|198\.1[89])\.|^172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+$|^100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d+\.\d+$|^(?:22[4-9]|2[3-5]\d)\.\d+\.\d+\.\d+$/.test(h) && /^\d+(?:\.\d+){3}$/.test(h)) return "";
    x.username = ""; x.password = ""; x.port = ""; x.search = ""; x.hash = "";
    if (/(?:\d[-.]?){11,}/.test(h) && !/^\d+(?:\.\d+){3}$/.test(h)) return ""; // CPF, CNPJ ou telefone no nome do site: não dá para tirar só essa parte
    let c = x.pathname; try { for (let i = 0; i < 8 && /%[0-9a-f]{2}/i.test(c); i++) c = decodeURIComponent(c); } catch { c = "@"; } // não deu para ler: não arrisca
    if (/%/.test(c)) c = "@"; // codificado vezes demais ou com defeito
    // Pedaço do caminho que parece código: letras e números misturados, com ou sem hífen (mesma regra de extensao/previa.js)
    const codigo = c.split("/").some(p => { const k = p.replace(/[-_.~=]/g, ""), n = (k.match(/\d/g) || []).length; return /[a-z0-9]{20,}/i.test(p) || (k.length >= 16 && n >= 1 && /[a-z]/.test(k) && /[A-Z]/.test(k)) || (k.length >= 16 && n >= 6 && /[a-z]/i.test(k)); });
    const pessoal = /@/.test(c) || /(?<!\d)(?:\d[-._ /()+]*){10,}\d/.test(c) || /(?:^|\D)\d{2}\)?[\s._-]?\d{4}[\s._-]\d{4}(?!\d)/.test(c) || codigo || /[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/i.test(c) || /;\s*[a-z]*(?:session|token|sid)/i.test(c);
    if (pessoal) x.pathname = "/";
    return x.toString();
  }
  function urlPrevia(alvo, tela) {
    const limpo = limparPrevia(alvo), t = TELAS[tela] || TELAS.pc;
    return { limpo, img: limpo ? PREVIA + encodeURIComponent(limpo) + t.q : "", min: t.min };
  }
  // Outra página do MESMO site ("/login", "pagamento" ou um link copiado dele). Endereço de outro site é recusado.
  function outraPagina(base, txt) {
    txt = String(txt || "").trim(); if (!txt) return null;
    try {
      const b = new URL(base), x = /^https?:\/\//i.test(txt) ? new URL(txt) : new URL(txt.startsWith("/") ? txt : "/" + txt, b.origin);
      if (x.hostname !== b.hostname || !/^https?:$/.test(x.protocol)) return null;
      return limparPrevia(x.toString()) || null;
    } catch { return null; }
  }
  // Esc fecha a foto ampliada da prévia
  // Zoom da foto: janela por cima de tudo, presa ao <body> (não some atrás de painel com efeito de vidro).
  // Fecha no X, no Esc e clicando fora; "Tamanho real" mostra a foto sem reduzir, com rolagem.
  function abrirZoom(src, alt, volta) {
    const velho = document.getElementById("rt-zoom"); if (velho) velho.remove();
    const z = document.createElement("div");
    z.id = "rt-zoom"; z.className = "rt-zoom"; z.setAttribute("role", "dialog"); z.setAttribute("aria-modal", "true"); z.setAttribute("aria-label", "Foto da página ampliada");
    z.innerHTML = `<div class="rt-zoom-barra"><button type="button" class="btn sm" data-z="real">Tamanho real</button><button type="button" class="rt-zoom-x" data-z="x" aria-label="Fechar">✕</button></div><div class="rt-zoom-area"><img alt=""></div>`;
    const img = z.querySelector("img"); img.src = src; img.alt = alt || ""; img.referrerPolicy = "no-referrer";
    const area = z.querySelector(".rt-zoom-area"), bReal = z.querySelector('[data-z="real"]');
    const fechar = () => { z.remove(); document.removeEventListener("keydown", tecla, true); document.body.style.overflow = ""; if (volta && volta.focus) volta.focus(); };
    const tecla = e => { if (e.key === "Escape") { e.preventDefault(); fechar(); } };
    const alterna = () => { const real = area.classList.toggle("real"); bReal.textContent = real ? "Caber na tela" : "Tamanho real"; };
    z.querySelector('[data-z="x"]').onclick = fechar;
    bReal.onclick = alterna;
    img.onclick = e => { e.stopPropagation(); alterna(); };
    area.onclick = e => { if (e.target === area) fechar(); };
    document.addEventListener("keydown", tecla, true);
    document.body.appendChild(z); document.body.style.overflow = "hidden";
    z.querySelector('[data-z="x"]').focus();
  }
  /* Redes que só mostram a página para quem está logado: a foto quase nunca sai, e a espera é menor */
  const SO_LOGADO = ["linkedin.com", "instagram.com", "facebook.com", "x.com", "twitter.com"];
  const soLogado = u => { try { const h = new URL(u).hostname; return SO_LOGADO.some(d => h === d || h.endsWith("." + d)); } catch (e) { return false; } };
  const botaoVer = `<button type="button" class="rt-ver" id="rt-ver"><i data-lucide="scan-eye" class="i"></i><span><b>Ver a página sem abrir</b><small>Uma foto do site, tirada por um serviço de fora. Precisa de internet.</small></span></button>`;
  function previa(box, alvo) {
    const { limpo } = urlPrevia(alvo);
    box.innerHTML = `<div class="rt-aviso"><b>Antes de continuar:</b> a prévia é feita pelo WordPress mShots, um serviço de fora. Ele abre o link no servidor dele e devolve só uma foto da página. Nada é aberto no seu computador e o ISCA envia apenas este endereço:
        <code class="mono">${esc(limpo)}</code><span class="faint">Senha, código e o que vinha depois do “?” ou do “#” ficam de fora, porque podem ser dados seus.</span>
        <div class="rt-bts"><button type="button" class="btn primary sm" id="rt-sim">Mostrar a prévia</button><button type="button" class="btn ghost sm" id="rt-nao">Cancelar</button></div></div>`;
    box.querySelector("#rt-nao").onclick = () => { box.innerHTML = botaoVer; if (window.lucide) lucide.createIcons(); };
    box.querySelector("#rt-sim").onclick = () => visor(box, limpo);
  }
  // Visor da prévia: troca computador/celular, abre outra página do mesmo site e amplia a foto.
  // Para clicar de verdade nos botões, oferece um navegador isolado (Browserling), com aviso antes.
  function visor(box, inicio) {
    const st = { url: inicio, tela: "pc", hist: [] };
    box.innerHTML = `<div class="rt-visor">
        <div class="rt-barra">
          <button type="button" class="btn ghost sm" id="rt-volta" disabled title="Voltar para a página anterior da prévia"><i data-lucide="arrow-left" class="i"></i></button>
          <code class="mono rt-end" id="rt-end"></code>
          <div class="rt-telas" role="group" aria-label="Tamanho da tela">${Object.entries(TELAS).map(([k, t]) => `<button type="button" class="btn ghost sm${k === "pc" ? " on" : ""}" data-tela="${k}" aria-pressed="${k === "pc"}"><i data-lucide="${k === "pc" ? "monitor" : "smartphone"}" class="i"></i>${t.nome}</button>`).join("")}</div>
        </div>
        <div class="rt-foto" aria-live="polite"></div>
        <form class="rt-ir" id="rt-ir" novalidate><label for="rt-cam" class="faint">Ver outra página deste site (ex.: <b>/login</b>, <b>/pagamento</b>, ou um link que aparece na foto):</label>
          <div class="rt-ir-l"><input id="rt-cam" class="input mono" type="text" autocomplete="off" spellcheck="false" placeholder="/login" /><button type="submit" class="btn sm">Fotografar</button></div>
          <div class="rt-atalhos">${["/login", "/entrar", "/cadastro", "/pagamento", "/pix", "/checkout"].map(c => `<button type="button" class="chip" data-cam="${c}">${c}</button>`).join("")}</div>
        </form>
        <div class="rt-isolado" id="rt-iso"></div>
      </div>`;
    const foto = box.querySelector(".rt-foto"), end = box.querySelector("#rt-end"), volta = box.querySelector("#rt-volta");
    let pedido = 0;
    const carregar = () => {
      const { limpo, img, min } = urlPrevia(st.url, st.tela), meu = ++pedido;
      end.textContent = limpo; volta.disabled = !st.hist.length;
      foto.className = "rt-foto" + (st.tela === "cel" ? " cel" : "");
      foto.innerHTML = `<div class="rt-carrega"><span class="spin" aria-hidden="true"></span>Tirando a foto da página (${TELAS[st.tela].nome.toLowerCase()}) no servidor do serviço… pode levar alguns segundos.</div>`;
      let tent = 0;
      const tentar = () => {
        if (meu !== pedido) return; // trocou de página ou de tela no meio
        const im = new Image(); im.referrerPolicy = "no-referrer"; im.alt = "Foto da página " + limpo + ", tirada pelo serviço de prévia";
        im.onload = () => {
          if (meu !== pedido) return;
          // Enquanto a foto não fica pronta, o serviço devolve uma imagem pequena de "gerando"
          if ((im.naturalWidth < min || im.naturalWidth === 400) && ++tent < (soLogado(limpo) ? 5 : 12)) { setTimeout(tentar, 2500); return; }
          if (im.naturalWidth < min || im.naturalWidth === 400) { foto.innerHTML = soLogado(limpo) ? `<div class="alert info"><span><b>A foto não saiu.</b> <span>Esta rede social bloqueia robôs e só mostra a página para quem está logado. Isso é normal e não diz se o link é seguro: vale a análise do endereço, aqui na tela.</span></span></div>` : `<div class="alert err">O serviço não conseguiu fotografar a página (pode estar fora do ar, não existir ou bloquear robôs). Isso não diz se o link é seguro.</div>`; return; }
          im.tabIndex = 0; im.title = "Clique para ampliar";
          im.onclick = im.onkeydown = e => { if (e.type === "keydown" && e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); abrirZoom(im.src, im.alt, im); };
          foto.innerHTML = ""; foto.appendChild(im);
          foto.insertAdjacentHTML("beforeend", `<p class="faint">Foto tirada agora pelo serviço de prévia (clique para ampliar). Se ela mostra login de banco, de e-mail ou pedido de Pix num site que não é o oficial, é golpe. Não abra o link para conferir.</p>`);
        };
        im.onerror = () => { if (meu === pedido) foto.innerHTML = `<div class="alert err">Não foi possível carregar a prévia. Confira sua internet; sem ela, o ISCA continua funcionando só com a análise do endereço.</div>`; };
        im.src = img + (tent ? "&t=" + tent : "");
      };
      tentar();
    };
    box.querySelectorAll("[data-tela]").forEach(b => b.onclick = () => {
      st.tela = b.dataset.tela;
      box.querySelectorAll("[data-tela]").forEach(o => { o.classList.toggle("on", o === b); o.setAttribute("aria-pressed", o === b); });
      carregar();
    });
    const ir = txt => {
      const nova = outraPagina(st.url, txt), cam = box.querySelector("#rt-cam");
      if (!nova) { cam.setCustomValidity("Só dá para ver páginas deste mesmo site (" + new URL(st.url).hostname + ")."); cam.reportValidity(); return; }
      cam.setCustomValidity(""); if (nova === st.url) return;
      st.hist.push(st.url); st.url = nova; cam.value = ""; carregar();
    };
    box.querySelector("#rt-cam").oninput = e => e.target.setCustomValidity("");
    box.querySelector("#rt-ir").onsubmit = e => { e.preventDefault(); ir(box.querySelector("#rt-cam").value); };
    box.querySelectorAll("[data-cam]").forEach(b => b.onclick = () => ir(b.dataset.cam));
    volta.onclick = () => { if (st.hist.length) { st.url = st.hist.pop(); carregar(); } };
    const iso = box.querySelector("#rt-iso");
    const isoBotao = () => {
      iso.innerHTML = `<button type="button" class="btn sm" id="rt-iso-b"><i data-lucide="mouse-pointer-click" class="i"></i>Quero clicar nos botões (navegador isolado)</button>`;
      if (window.lucide) lucide.createIcons();
      iso.querySelector("#rt-iso-b").onclick = isoAviso;
    };
    const isoAviso = () => {
      const { limpo } = urlPrevia(st.url);
      iso.innerHTML = `<div class="rt-aviso"><b>Navegador isolado:</b> o Browserling, um serviço de fora, abre o site num navegador que roda no computador DELE e mostra a tela para você numa aba nova. Lá você pode clicar nos botões e ver para onde eles levam, sem a página rodar no seu computador. Vai só este endereço:
          <code class="mono">${esc(limpo)}</code>
          <span class="faint">Grátis: sessões de até 3 minutos e poucas por dia, contadas para cada pessoa pela conexão de internet dela. Se aparecer “Free plan limit reached” ou “Upgrade to continue”, acabou o grátis de hoje: não precisa pagar, use a foto da prévia acima e tente de novo amanhã. <b>Não digite senha, CPF, cartão ou código lá</b>, nem para “testar”: o que você digita vai para o site do golpe do mesmo jeito.</span>
          <div class="rt-bts"><a class="btn primary sm" id="rt-iso-ir" href="${esc(ISOLADO + encodeURIComponent(limpo))}" target="_blank" rel="noopener noreferrer">Abrir no navegador isolado</a><button type="button" class="btn ghost sm" id="rt-iso-nao">Cancelar</button></div></div>`;
      iso.querySelector("#rt-iso-nao").onclick = isoBotao;
    };
    isoBotao();
    if (window.lucide) lucide.createIcons();
    carregar();
  }

  let ultimo = null;
  function render(res) {
    ultimo = res && !res.error ? res : null;
    if (ultimo && K.lumiImg) K.lumiImg.usar({ tipo: "link", res: ultimo });
    const out = $("ld-out");
    siba(res && !res.error ? res : null);
    if (!res) { out.innerHTML = `<div class="ld-empty"><div class="ld-hero"><span class="mascot mascot-siba"><img src="assets/personagens/siba-feliz.webp" alt="Doutor Siba, especialista em disfarces" /></span><div class="say-bubble ok">Todo link usa uma máscara. Vamos tirá-la?</div></div><b>Cole um link para conferir.</b>
      <ul class="ld-olha"><li><i data-lucide="building-2" class="i"></i><b>De quem é</b><span>o dono de verdade do site</span></li><li><i data-lucide="venetian-mask" class="i"></i><b>Se imita alguém</b><span>banco, loja ou governo falso</span></li><li><i data-lucide="eye-off" class="i"></i><b>Se esconde algo</b><span>destino, letra trocada, encurtador</span></li></ul></div>`; if (window.lucide) window.lucide.createIcons(); return; }
    if (res.error) { out.innerHTML = `<div class="alert err">${esc(res.error)}</div>`; return; }
    const c = `var(--${res.level.id === "low" ? "low" : res.level.id === "med" ? "med" : res.level.id === "high" ? "high" : "extreme"})`;
    const group = (title, list) => !list.length ? "" : `<div class="sub-h">${title} (${list.length})</div><ul class="ld-list">${list.map(i => `
      <li class="ld-item ${i.state}"><span class="ic" aria-hidden="true">${ICON[i.state]}</span><div><b>${esc(i.title)}</b>${i.desc ? `<span>${esc(i.desc)}</span>` : ""}${i.extra ? `<div>${i.extra}</div>` : ""}</div><span class="pts">${i.pts && i.state !== "ok" ? "+" + i.pts : i.state === "ok" ? "0" : "—"}</span></li>`).join("")}</ul>`;
    out.style.setProperty("--lv", c);
    out.innerHTML = `
      <div class="foco-acoes ld-foco">
        <button class="foco-btn foco-entrada" id="ld-entrada" type="button" title="Mostrar o campo do link de novo"><i data-lucide="archive" class="i"></i>Entrada</button>
        <button class="foco-btn foco-nova" id="ld-nova" type="button" title="Limpar e conferir outro link"><i data-lucide="plus" class="i"></i>Nova</button>
      </div>
      <div class="ld-res fade-in">
        <div class="ld-top">
          <div style="text-align:center">${gauge(res.score)}</div>
          <div style="min-width:0">
            <span class="lv-badge" style="--lv:${c}"><span class="dot"></span>${esc(res.level.label)}</span>
            <div class="ld-verdict" tabindex="-1" style="--lv:${c}">${esc(E.veredictoLink(res.level.id, res.u && res.u.reescrito))}</div>
            ${fraseColado(res.colado) ? `<p class="faint" id="ld-colado">${esc(fraseColado(res.colado))}</p>` : ""}
            ${anatomia(res.u)}
            ${destaque(res, c)}
            <div class="ld-desarmado"><span class="ld-desarmado-rot">Link desarmado (seguro para colar)</span><span class="mono" id="ld-txt">${esc(res.u.defanged)}</span></div>
            <div class="ld-acoes">
              <button type="button" class="btn${res.level.id === "low" ? "" : " primary"}" id="ld-aviso" title="A Lumi faz uma imagem pronta para mandar no grupo, com o link desarmado"><i data-lucide="megaphone" class="i"></i>Aviso para o grupo</button>
              <button type="button" class="btn" id="ld-copiar" title="Copia o link desarmado (hxxp e [.]), que ninguém clica sem querer"><i data-lucide="copy" class="i"></i><span>Copiar desarmado</span></button>
              <button type="button" class="btn" id="ld-perguntar" title="Pergunte à Lumi sobre este link"><i data-lucide="message-circle-question" class="i"></i>Perguntar à Lumi</button>
            </div>
          </div>
        </div>
        ${res.preview ? `<div class="rt-prev" id="rt-prev">${botaoVer}</div>` : ""}
        ${rotaHtml(res)}
        ${group("O que preocupa", res.items.filter(i => i.state === "bad" || i.state === "warn").sort((a, b) => (b.pts || 0) - (a.pts || 0)))}
        ${group("O que está ok", res.items.filter(i => i.state === "ok"))}
        ${group("Não dá para saber sem internet", res.items.filter(i => i.state === "unk"))}
        <div class="disclaimer panel" style="padding:12px 14px">Na dúvida, não clique: digite o endereço oficial da empresa no navegador ou use o app dela.</div>
      </div>`;
    if (window.lucide) window.lucide.createIcons();
    // Igual à Análise: em tela larga, o resultado ganha a tela toda
    const largo = window.matchMedia("(min-width: 1021px)").matches; focoLink(largo);
    // No celular o resultado nasce abaixo dos exemplos: leva a pessoa até ele
    const v = out.querySelector(".ld-verdict"); if (!largo) out.scrollIntoView({ block: "start" }); if (v) v.focus({ preventScroll: true });
  }
  function focoLink(sim) { const w = document.querySelector("#view-links .links-wrap"); if (w) w.classList.toggle("recolhida", !!sim); }

  const PRESETS = [
    ["Banco falso", "https://itau-atendimento.com/login/verificar-conta"],
    ["IP + sem HTTPS", "http://185.24.66.10/banco/conta/confirmar"],
    ["Marca no subdomínio", "https://nubank.seguro-app.xyz/pix"],
    ["Letra trocada", "https://www.bradesc0.com.br/senha"],
    ["Encurtador", "https://bit.ly/3xR9aQp"],
    ["Governo falso", "https://cidadao-regular.example/gov/login"],
    ["Arroba no meio", "https://www.itau.com.br@acesso-conta.example/token"],
    ["Site oficial", "https://www.gov.br/receitafederal/pt-br"]
  ];

  // "meu banco", "12345" e um e-mail não são links: em vez de dar nota, o campo explica. Na dúvida, analisa
  function pareceLink(v) {
    const t = String(v || "").trim(); if (/^[a-z][a-z0-9+.-]*:(?!\s)/i.test(t) || E.linksPerigosos(t).length) return true;
    if (/^[^\s@/:?#]+@[^\s@/:?#]+$/.test(t)) return false;
    return E.extractUrls(t).length > 0 || /^\S+[./\\。．]\S+$/.test(t);
  }

  // Texto colado: tira de dentro dele TODOS os links, com ou sem "https://". Usado pelo site e pela extensão.
  // Nunca completa com o endereço da página aberta: texto sem link devolve lista vazia, e quem chama diz que não é um link.
  const ARQUIVO = /\.(?:pdf|docx?|xlsx?|pptx?|txt|csv|jpe?g|png|gif|webp|mp[34]|exe|apk|rar|html?)$/i;
  const MAX_COLADOS = 150;
  function linksColados(txt) {
    const t = E.lerEntidades(String(txt || "").slice(0, 20000), true).trim();
    if (!t) return [];
    if (/^intent:/i.test(t)) return [t];
    const l = E.linksPerigosos(t).map(p => p.url).concat(E.extractUrls(t));
    const limpo = t.replace(/[\u200b-\u200f\u2060\ufeff]/g, ""), tem = l.join("\n").toLowerCase(), so = !/\s/.test(limpo);
    for (let p of limpo.split(/[\s<>"'“”‘’|]+/).slice(0, 4000)) {
      p = p.replace(/^[([{*_:,;-]+/, "").replace(/[)\]}*_.,;:!?…]+$/, "");
      if (p.length < 4 || p.length > 4000 || /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(p) && !/^h(?:tt|xx)ps?:/i.test(p)) continue;
      const m = /^(?:[^\s@/?#]+@)?((?:[\p{L}\p{N}](?:[\p{L}\p{N}\u2010-\u2015\u2212-]{0,62})[.。．])+(\p{L}{2,24}|xn--[a-z0-9-]+))\.?(?::\d{1,5})?([/?#]\S*)?$/u.exec(p);
      const ip = /^\d{1,3}(?:\.\d{1,3}){3}(?::\d{1,5})?(?:[/?#]\S*)?$/.test(p) && (so || /\//.test(p) && !/^[\d.]+\/\d{1,2}$/.test(p));
      if (!m && !ip) continue;
      if (m) {
        const cam = m[3] || "";
        if (/@/.test(p.split(/[/?#]/)[0]) && !cam) continue; // e-mail, não link
        // No meio de uma frase, "loja.Depois" é ponto sem espaço: sem "/", só vale com cara de endereço
        if (!cam && (ARQUIVO.test(m[1]) || !so && (m[2] !== m[2].toLowerCase() || !/[-\d]|\..*\./.test(m[1])))) continue;
      }
      if (tem.includes(p.toLowerCase())) continue;
      l.push(p);
    }
    const dono = l.filter(u => u.includes("@")); // "itau.com.br@golpe.example" é um link só: o do golpe
    return [...new Set(l.filter(u => !dono.some(d => d !== u && d.startsWith(u + "@"))).filter(u => !(ARQUIVO.test(u) && /^[^/:?#@]+$/.test(u))).map(u => /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(u) ? u : "https://" + u))];
  }
  // Confere cada link do texto e devolve o de maior risco, com "colado" = quantos havia e quantos deu tempo de conferir
  function conferirColado(txt, ctx, nota) {
    const l = linksColados(txt);
    if (!l.length) return { error: "Isto não é um link. Cole o endereço inteiro, como https://exemplo.com", naoLink: true };
    let pior = null, erro = null, n = 0; const ini = Date.now();
    for (const u of l.slice(0, MAX_COLADOS)) {
      if (n && Date.now() - ini > 2500) break;
      const r = (nota || analyzeLink)(u, ctx); n++;
      if (!r || r.error) erro = erro || r; else if (!pior || r.score > pior.score) pior = r;
    }
    if (!pior) return erro || { error: "Não consegui ler esse endereço. Confira se copiou o link inteiro." };
    // Sobrou link sem conferir e nenhum dos lidos é arriscado: nota baixa seria palpite, porque o golpe pode estar no resto
    if (n < l.length && pior.score < 25) return { error: "O texto tem links demais e não deu para conferir todos. Cole só o link que você quer conferir." };
    pior.colado = { total: l.length, conferidos: n };
    return pior;
  }
  const fraseColado = c => !c || c.total < 2 ? "" : c.conferidos < c.total ? `O texto tem ${c.total} links. Conferi ${c.conferidos}, e este é o de maior risco entre eles.` : `O texto tem ${c.total} links. Este é o de maior risco.`;

  function init() {
    if (!$("ld-form")) return;
    $("ld-presets").innerHTML = PRESETS.map((p, i) => `<button class="chip" type="button" data-i="${i}">${esc(p[0])}</button>`).join("");
    $("ld-presets").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (!b) return; $("ld-url").value = PRESETS[+b.dataset.i][1]; render(analyzeLink($("ld-url").value)); });
    $("ld-form").addEventListener("submit", e => {
      e.preventDefault(); const v = $("ld-url").value, ruim = !!v.trim() && !pareceLink(v);
      if (!v.trim()) { render(null); $("ld-vazio").classList.remove("hidden"); $("ld-erro").classList.add("hidden"); $("ld-url").focus(); return; }
      $("ld-erro").classList.toggle("hidden", !ruim); $("ld-url").setAttribute("aria-invalid", String(ruim));
      render(ruim ? null : conferirColado(v));
    });
    $("ld-url").addEventListener("input", () => { $("ld-vazio").classList.add("hidden"); $("ld-erro").classList.add("hidden"); $("ld-url").removeAttribute("aria-invalid"); });
    $("ld-out").addEventListener("click", e => {
      const v = e.target.closest("#rt-ver");
      if (v && ultimo && ultimo.preview) { previa($("rt-prev"), ultimo.preview); return; }
      if (e.target.closest("#ld-entrada")) { focoLink(false); $("ld-url").focus(); $("ld-url").select(); return; }
      if (e.target.closest("#ld-nova")) { focoLink(false); $("ld-url").value = ""; render(null); window.scrollTo({ top: 0, behavior: "smooth" }); $("ld-url").focus({ preventScroll: true }); return; }
      const av = e.target.closest("#ld-aviso"); if (av && ultimo && K.lumiPedir) { K.lumiImg.usar({ tipo: "link", res: ultimo }); K.lumiPedir("Lumi, faz um aviso desse link para mandar no grupo"); return; }
      if (e.target.closest("#ld-perguntar") && ultimo && K.lumiPedir) { K.lumiPedir("Lumi, esse link é seguro? " + ultimo.u.defanged); return; }
      const b = e.target.closest("#ld-copiar"); if (!b) return;
      const t = $("ld-txt").textContent, rot = b.querySelector("span");
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { rot.textContent = "Copiado!"; setTimeout(() => { rot.textContent = "Copiar desarmado"; }, 1500); }, () => { rot.textContent = "Selecione e copie"; });
    });
    // Endereço novo no campo: o veredito do anterior sai na hora
    $("ld-url").addEventListener("input", () => { if (!$("ld-out").querySelector(".ld-res, .alert")) return; render(null); if (K.lumiImg && (K.lumiImg.fonteAtual() || {}).tipo === "link") K.lumiImg.usar(null); });
    // isca/#link=<endereço>: o que vem depois do # nunca sai do navegador (não vai nem para o servidor do site)
    const h = location.hash.match(/^#link=(.+)$/);
    if (h) {
      let v = h[1]; try { v = decodeURIComponent(v); } catch { /* usa como veio */ }
      history.replaceState(null, "", location.pathname + location.search);
      const bt = document.querySelector('[data-view="links"]'); if (bt) bt.click();
      $("ld-url").value = v; render(conferirColado(v));
    }
  }
  // Usado pela Análise: abre a aba do Detector de links já com o link conferido
  function abrir(url) {
    const bt = document.querySelector('[data-view="links"]'); if (bt) bt.click();
    $("ld-url").value = url; render(conferirColado(url));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  K.links = { analyzeLink, linksColados, conferirColado, fraseColado, pareceLink, limparPrevia, abrirZoom, abrir };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
