/* =====================================================================
   ISCA — Assistente local
   1) Motor próprio (offline): entende a pergunta por intenção e responde
      usando a análise atual + a base de conhecimento.
   2) Opcional: se você tiver o Ollama rodando no PC (localhost:11434),
      dá para usar um LLM local. Nada sai da sua máquina em nenhum caso.
   ===================================================================== */
(function () {
  const K = window.ISCA;
  const E = K.engine;
  const esc = E.escapeHtml;
  const ul = items => "<ul>" + items.map(i => "<li>" + i + "</li>").join("") + "</ul>";
  const src = (...ids) => `<div class="src">Fonte: ${ids.map(i => esc(K.SOURCES[i].name)).join(" · ")}</div>`;

  function needAnalysis() {
    return "<p>Ainda não analisei nenhum e-mail nesta sessão. Cole o print (<b>Ctrl+V</b>) ou o texto e clique em <b>Escanear e-mail</b> — aí consigo responder sobre ele especificamente.</p>";
  }

  function verdictLine(r) {
    return `<p>Este e-mail ficou com <b>${r.percent}% de chance de phishing</b> — nível <b>${r.level.label}</b>. ${esc(r.level.summary)}</p>`;
  }

  /* --------------------------- Intenções --------------------------- */
  const INTENTS = [
    { id: "thanks", re: [/\b(obrigad[oa]|valeu|agradeco|thanks)\b/], answer: () => "<p>Por nada! Se surgir outro e-mail estranho, é só colar aqui. 🛡️</p>" },
    { id: "greet", re: [/^(oi|ola|bom dia|boa tarde|boa noite|e ai|hello|hi)\b/], answer: (r) => "<p>Olá! Sou o assistente do ISCA e rodo 100% no seu computador.</p>" + (r ? verdictLine(r) : "") + "<p>Pode perguntar coisas como “posso clicar no link?”, “por que deu esse resultado?”, “como denuncio?” ou “o que é BEC?”.</p>" },
    { id: "privacy", re: [/(salva|guarda|armazena|envia|manda|coleta|privacidade|seguro usar|meus dados|servidor|nuvem|internet)/, /(isca|app|aplicativo|ferramenta|voce|site|programa|analise)/], all: true, answer: () => "<p><b>Nada é salvo e nada é enviado.</b></p>" + ul(["Texto, prints e .eml são processados no seu navegador.", "Sem cookies, sem localStorage, sem banco de dados — o histórico some ao fechar a aba.", "A página tem uma política de segurança (CSP) que bloqueia envio de dados para qualquer site.", "Bibliotecas, fontes e o modelo de OCR já vêm dentro do ISCA: nenhum site externo é chamado.", "O que você marca para treinar a IA fica só na memória da aba, a menos que você exporte."]) },
    { id: "how_works", re: [/(como (voce|vc|a isca|isso|o sistema) (funciona|analisa|calcula|decide))|(que ia|qual ia|modelo|algoritmo|como (e|foi) calculad)/], answer: (r) => "<p>A nota combina três motores locais:</p>" + ul([
      "<b>Heurística (55%)</b> — mais de 30 regras tiradas dos materiais da Microsoft, Fortinet e Access Security: urgência, ameaça, pedido de senha, domínio falso, link com IP, encurtador, Reply-To trocado, SPF/DKIM/DMARC etc.",
      `<b>IA local (30%)</b> — TF-IDF com uni/bigramas + Regressão Logística + Naive Bayes, treinados aqui mesmo em ${E.AI_INFO.docs} exemplos (golpes conhecidos e e-mails legítimos).`,
      "<b>Similaridade (15%)</b> — compara com campanhas reais conhecidas (Correios, Receita, Nubank, Microsoft 365, BEC…).",
      "Sinais <b>críticos</b> (ex.: domínio imitando marca) forçam um piso mínimo de risco."]) + (r ? `<p>Neste e-mail: heurística ${Math.round(r.parts.heuristic * 100)}%, IA ${Math.round(r.parts.ml * 100)}%, similaridade ${Math.round(r.parts.similarity * 100)}%.</p>` : "") },
    { id: "why", re: [/(por ?que|porque|motivo|explica|justifica|o que pesou|como chegou)/], answer: (r) => {
      if (!r) return needAnalysis();
      const top = r.signals.slice(0, 6);
      return verdictLine(r) + (top.length ? "<p>O que mais pesou:</p>" + ul(top.map(s => `<b>${esc(s.label)}</b>${s.matches.length ? " — <code>" + esc(s.matches.slice(0, 2).join(", ")) + "</code>" : ""}`)) : "<p>Não encontrei nenhum sinal específico de golpe nas regras.</p>")
        + (r.useML ? `<p>A IA local estimou <b>${Math.round(r.parts.ml * 100)}%</b>${r.aiTerms.length ? ", influenciada por termos como " + r.aiTerms.slice(0, 4).map(t => "<code>" + esc(t) + "</code>").join(", ") : ""}.</p>` : "")
        + (r.campaigns[0] && r.campaigns[0].similarity > 0.15 ? `<p>Ele lembra a campanha conhecida <b>“${esc(r.campaigns[0].campaign)}”</b> (${Math.round(r.campaigns[0].similarity * 100)}% de similaridade).</p>` : "")
        + (r.trust && r.trust.length ? "<p>Pesou <b>a favor</b> da legitimidade:</p>" + ul(r.trust.map(esc)) : "")
        + (r.facts && r.facts.length ? `<p>Fato oficial: ${esc(r.facts[0].facts[0])}${r.facts[0].source ? ` <a href="${esc(r.facts[0].source.url)}" target="_blank" rel="noopener noreferrer">(fonte)</a>` : ""}</p>` : "");
    } },
    { id: "clicked", re: [/(ja |acabei de |eu )?(cliquei|entrei no|acessei|abri o link|toquei no link)/], answer: (r) => "<p>Calma — agir rápido resolve a maioria dos casos:</p>" + ul((r ? r.recommendations.ifClicked : K.engine.analyze({ body: "x" }).recommendations.ifClicked).map(esc)) + src("microsoft") },
    { id: "gave_pass", re: [/(informei|digitei|coloquei|passei|forneci|enviei|mandei|preenchi).{0,25}(senha|login|usuario|credencia|codigo|token)/], answer: () => "<p><b>Troque a senha agora</b>, começando pela conta afetada e por qualquer outra onde você usa a mesma senha.</p>" + ul([
      "Ative a verificação em duas etapas (de preferência app autenticador ou passkey).",
      "Encerre as sessões abertas (“sair de todos os dispositivos”) nas configurações da conta.",
      "Se informou um <b>código/token</b>, avise o banco ou serviço imediatamente — com ele o golpista consegue entrar mesmo com MFA.",
      "Se for conta do trabalho, avise a TI agora (eles podem bloquear e investigar).",
      "Fique de olho em e-mails de “senha alterada” ou “novo login” nos próximos dias."]) + src("microsoft", "access") },
    { id: "gave_card", re: [/(informei|digitei|passei|forneci|preenchi|enviei).{0,25}(cartao|cvv|dados bancarios|conta|cpf|pix)|(paguei|fiz (o|um) pix|transferi|depositei|paguei o boleto)/], answer: () => "<p>Se dados financeiros foram expostos ou houve pagamento:</p>" + ul([
      "Ligue para o banco pelo número do verso do cartão e peça <b>bloqueio do cartão</b> e contestação.",
      "Se foi <b>PIX</b>: peça ao seu banco para acionar o <b>MED (Mecanismo Especial de Devolução)</b> do Banco Central o quanto antes.",
      "Registre boletim de ocorrência (há delegacia online em muitos estados) e guarde prints, comprovantes e o e-mail.",
      "Confira no <b>Registrato</b> (Banco Central) se abriram contas ou empréstimos no seu CPF.",
      "Se informou CPF e dados pessoais, desconfie de contatos “do banco” nos próximos dias — é comum o golpista ligar em seguida."]) + src("microsoft") },
    { id: "attach_open", re: [/(abri|baixei|executei|rodei|instalei).{0,20}(anexo|arquivo|pdf|zip|documento|programa|app)/], answer: () => "<p>Se abriu/baixou um anexo suspeito:</p>" + ul([
      "Se apareceu “Habilitar conteúdo/macros”, <b>não habilite</b>. Feche o arquivo.",
      "Desconecte da internet se notar algo estranho e rode uma verificação completa do antivírus (Microsoft Defender serve).",
      "Se executou um programa ou instalou algo (AnyDesk, TeamViewer…), desinstale e troque as senhas a partir de <b>outro</b> dispositivo.",
      "Computador do trabalho: avise a TI imediatamente, antes de continuar usando."]) + src("access", "microsoft") },
    { id: "can_click", re: [/(posso|devo|da pra|e seguro|tem problema|seguro).{0,25}(clicar|abrir|acessar|entrar|baixar|escanear)|clicar no link|abrir o (link|anexo)/], answer: (r) => {
      if (!r) return "<p>Regra de ouro: <b>não clique em links de e-mails inesperados</b>. Vá direto ao site/app oficial digitando o endereço.</p>" + ul(E.analyze({ body: "x" }).recommendations.safe.slice(1, 4).map(esc));
      const bad = r.urls.filter(u => u.flags.some(f => f.sev === "critical" || f.sev === "high"));
      let html = verdictLine(r);
      if (r.level.id === "low") html += "<p>Não achei sinais fortes, mas ainda é mais seguro <b>abrir pelo caminho oficial</b> (app ou digitando o site) em vez do link.</p>";
      else html += "<p><b>Não clique.</b> " + (bad.length ? "Os links têm problemas:" : "") + "</p>" + (bad.length ? ul(bad.slice(0, 3).map(u => `<code>${esc(u.host || u.url)}</code> — ${esc(u.flags.map(f => f.label).slice(0, 2).join("; "))}`)) : "");
      if (r.impersonated.length) html += `<p>Se quer conferir algo com <b>${esc(r.impersonated[0].name)}</b>, digite <code>${esc(r.impersonated[0].site)}</code> no navegador ou use o app oficial.</p>`;
      return html;
    } },
    { id: "report", re: [/(denunci|report|notific|avisar|aviso|informar a|onde (eu )?(aviso|denuncio))/], answer: (r, fq) => {
      const asked = Object.entries({ gmail: /gmail/, outlook: /(outlook|hotmail|microsoft 365|office 365|live\.com)/, yahoo: /yahoo/, apple: /(icloud|apple mail|iphone)/, proton: /proton/ }).find(([, re]) => re.test(fq || ""));
      const plat = asked ? asked[0] : (r && r.platform.id !== "unknown" ? r.platform.id : null);
      const rec = (asked || !r ? E.analyze({ body: "x", platformChoice: plat || "auto" }) : r).recommendations.report;
      return `<p>Como denunciar ${plat ? "no <b>" + esc(rec.platform) + "</b>" : "(diga sua plataforma — Gmail, Outlook, Yahoo… — ou escolha no formulário)"}:</p>` + ul(rec.steps.map(esc))
        + "<p>Canais externos:</p>" + ul(rec.channels.slice(0, 4).map(c => `<b>${esc(c.name)}</b>: ${esc(c.how)}`)) + src("microsoft");
    } },
    { id: "reply", re: [/(respond|responder|reply|retornar o e-?mail)/], answer: () => "<p><b>Não responda.</b> Responder confirma que seu e-mail está ativo e abre conversa com o golpista (comum em golpes BEC e de “CEO”). Se precisa falar com a empresa/pessoa, use um contato que você já tinha — nunca o do e-mail.</p>" + src("access") },
    { id: "unsub", re: [/(descadastr|cancelar (a )?inscricao|unsubscribe|sair da lista)/], answer: () => "<p>Em e-mail suspeito, <b>não clique em “cancelar inscrição”</b>: o link pode ser malicioso e confirma que seu endereço é válido. Use “Denunciar spam/phishing” do seu provedor.</p>" },
    { id: "sender", re: [/(remetente|quem (enviou|mandou)|de quem|endereco|dominio|e-?mail .{0,10}(e |eh )?(verdadeiro|real|oficial|legitimo))/], answer: (r) => {
      if (!r) return needAnalysis();
      const s = r.sender;
      if (!s.email) return "<p>Não consegui identificar o e-mail do remetente. No Gmail/Outlook, clique no nome do remetente para ver o endereço completo e cole no campo <b>Remetente</b>.</p>";
      const items = [`Endereço: <code>${esc(s.email)}</code>`, `Domínio real: <code>${esc(s.reg)}</code> (${esc(s.provider.name)})`];
      if (s.lookalike) items.push(`<b>Alerta:</b> ${esc(s.lookalike.reason)}. O oficial é <code>${esc(s.lookalike.official)}</code>.`);
      if (s.provider.free) items.push("É um e-mail <b>gratuito/pessoal</b> — empresas, bancos e órgãos públicos não usam Gmail/Outlook/Yahoo para falar com clientes.");
      if (r.impersonated.length) items.push(`O texto fala em nome de <b>${esc(r.impersonated.map(x => x.name).join(", "))}</b>, mas o domínio não é o oficial.`);
      if (r.headers.replyTo) items.push(`Respostas iriam para <code>${esc(r.headers.replyTo)}</code>.`);
      const auth = r.headers.auth || {};
      if (r.headers.present) items.push(`Autenticação: SPF=${esc(auth.spf || "?")}, DKIM=${esc(auth.dkim || "?")}, DMARC=${esc(auth.dmarc || "?")}.`);
      else items.push("Para mais certeza, cole os <b>cabeçalhos</b> (Gmail: botão “Mais”, os três pontinhos → Mostrar original) — assim confiro SPF/DKIM/DMARC.");
      return "<p>Sobre o remetente:</p>" + ul(items) + "<p>Lembre: o nome de exibição pode ser qualquer coisa; o que vale é o domínio depois do @ — e mesmo ele pode ser falsificado sem SPF/DKIM/DMARC.</p>";
    } },
    { id: "auth", re: [/\b(spf|dkim|dmarc|cabecalho|header|mostrar original)\b/], answer: () => "<p>São “carimbos” que provam quem enviou:</p>" + ul([
      "<b>SPF</b>: o servidor que enviou está autorizado pelo domínio?",
      "<b>DKIM</b>: a mensagem tem assinatura digital válida do domínio?",
      "<b>DMARC</b>: o domínio do remetente bate com o SPF/DKIM e qual a política se falhar?",
      "Se aparecer <code>fail</code> em algum deles para um e-mail que diz ser de banco/empresa, é forte sinal de falsificação.",
      "Para ver: Gmail → botão “Mais” (três pontinhos) → “Mostrar original”; Outlook → … → Exibir → “Exibir detalhes da mensagem”. Cole no campo “Cabeçalhos técnicos”."]) + src("fortinet") },
    { id: "verify_link", re: [/(como|onde) (verific|checar|chec|conferir|saber|testar).{0,25}(link|url|site|endereco)/], answer: () => "<p>Para verificar um link sem cair nele:</p>" + ul(E.analyze({ body: "x" }).recommendations.safe.map(esc)) + src("microsoft", "access") },
    { id: "qr", re: [/\b(qr|qrcode|qr code|codigo qr)\b/], answer: () => "<p><b>Quishing</b> é o golpe do QR Code: a imagem esconde um link que os filtros de texto não leem.</p>" + ul(["Desconfie de QR Code em e-mail — empresas raramente pedem isso.", "Se escanear, leia a URL na prévia da câmera antes de abrir.", "Nunca faça login nem pagamento a partir de um QR recebido.", "A ISCA lê QR Codes dentro dos prints e analisa o link escondido."]) + src("access") },
    { id: "mfa", re: [/(dois fatores|2fa|mfa|autenticacao|verificacao em duas|codigo (por )?sms|token|passkey)/], answer: () => "<p>Sobre códigos e verificação em duas etapas:</p>" + ul(["<b>Nunca repasse</b> um código que chegou por SMS/app — nenhum suporte legítimo pede isso.", "Se receber pedidos de aprovação que você não iniciou, <b>negue</b> e troque a senha.", "Prefira passkeys ou chaves FIDO2: elas resistem a kits que interceptam o código em tempo real (man-in-the-middle)."]) + src("access") },
    { id: "call", re: [/(ligaram|ligacao|telefonema|me ligou|ligar para|numero de telefone|0800|central de atendimento)/], answer: () => "<p>Golpes por telefone (vishing/callback) andam junto com e-mail:</p>" + ul(["Não ligue para números que vieram no e-mail — use o do site oficial ou o verso do cartão.", "Banco nunca pede senha, token ou transferência “de segurança” por telefone.", "Desligue e ligue você mesmo para o canal oficial.", "Combine uma palavra-código com família/equipe para pedidos de dinheiro."]) + src("access", "fortinet") },
    { id: "company", re: [/(trabalho|empresa|corporativ|ti\b|chefe|diretor|ceo|fornecedor)/], answer: (r) => "<p>No ambiente de trabalho:</p>" + ul(["Avise a TI/segurança e encaminhe o e-mail <b>como anexo</b> (preserva os cabeçalhos).", "Pedido de pagamento, troca de conta de fornecedor ou compra de cartão-presente: confirme por telefone conhecido e use dupla aprovação.", "Não comente só por e-mail — fale pessoalmente ou pelo canal interno oficial.", "Gere o <b>laudo PDF</b> do ISCA e anexe ao chamado."]) + src("microsoft", "access") },
    { id: "sms", re: [/(sms|whatsapp|mensagem de texto|telegram|zap)/], answer: () => "<p>A mesma lógica vale para SMS e WhatsApp (smishing):</p>" + ul(["Links encurtados + urgência = sinal clássico.", "Não clique: abra o app oficial.", "No WhatsApp, “troquei de número” pedindo PIX é golpe comum — ligue para o número antigo.", "Você pode colar o texto da mensagem aqui que o ISCA analisa do mesmo jeito."]) + src("access", "fortinet") },
    { id: "protect", re: [/(como (me |se |nos )?(proteger|protejo|evitar|evito|prevenir|previno)|dicas|boas praticas)/], answer: () => "<p>Principais proteções:</p>" + ul([
      "Não abra anexos nem links de e-mails não solicitados, mesmo de conhecidos.",
      "Nunca informe dados pessoais ou financeiros por e-mail, telefone ou site desconhecido.",
      "Na dúvida, contate a empresa por canais que você já conhece.",
      "Ative MFA (de preferência passkeys) em e-mail, banco e redes sociais.",
      "Confirme por outro canal qualquer pedido de transferência ou troca de dados bancários.",
      "Mantenha navegador, sistema e antivírus atualizados."]) + src("microsoft", "access") },
    { id: "pdf", re: [/(pdf|relatorio|laudo|exportar|baixar (a )?analise)/], answer: (r) => r ? "<p>Clique em <b>Baixar laudo PDF</b> no topo do resultado. O arquivo é gerado no seu PC com veredito, sinais, links desarmados, tipo de ataque, checklist da Microsoft e plano de ação — ideal para mandar à TI.</p>" : needAnalysis() },
    { id: "is_phish", re: [/(e|eh|sera que e|isso e|esse e-?mail e|parece) (um )?(golpe|phishing|falso|fake|fraude|seguro|confiavel|verdadeiro|legitimo|spam)/, /^(golpe|phishing|e golpe)\??$/], answer: (r) => r ? verdictLine(r) + (r.signals.length ? "<p>Principais motivos:</p>" + ul(r.signals.slice(0, 4).map(s => esc(s.label))) : "") + "<p>Pergunte “posso clicar?” ou “como denuncio?” para os próximos passos.</p>" : needAnalysis() }
  ];

  // "O que é X?" — busca na biblioteca de golpes
  const TYPE_ALIASES = { bec: ["bec", "comprometimento de e-mail", "fraude do ceo"], spear: ["spear", "direcionado"], whaling: ["whaling", "baleia", "executivo"], smishing: ["smishing", "sms"], vishing: ["vishing", "voz", "deepfake"], quishing: ["quishing"], clone: ["clone", "clonagem", "clonado"], pharming: ["pharming", "dns"], angler: ["angler", "rede social", "redes sociais"], callback: ["callback", "toad"], mitm_mfa: ["man-in-the-middle", "mitm", "homem no meio"], open_redirect: ["redirect", "redirecionamento"], watering_hole: ["watering", "buraco de rega"], evil_twin: ["evil twin", "wi-fi", "wifi"], popup: ["pop-up", "popup", "suporte tecnico"], credential_harvest: ["credenciais", "pagina de login falsa", "credential"], domain_spoofing: ["spoofing", "falsificacao de dominio", "dominio falso"], website_spoofing: ["site falso", "site falsificado"], https_phishing: ["https", "cadeado"], image_phishing: ["imagem"], search_engine: ["buscador", "loja falsa", "anuncio"], ai_generated: ["gerado por ia", "inteligencia artificial"], seasonal: ["sazonal", "black friday", "imposto de renda"], social_engineering: ["engenharia social"], attachment: ["anexo", "macro"], collab_apps: ["teams", "slack", "docusign", "onedrive"], deceptive: ["phishing enganoso", "em massa"] };
  function findType(fq) {
    for (const [id, al] of Object.entries(TYPE_ALIASES)) if (al.some(a => fq.includes(a))) return K.TYPE_BY_ID[id];
    return K.ATTACK_TYPES.find(t => fq.includes(E.fold(t.name.split(" ")[0]).toLowerCase()));
  }
  function explainType(t) {
    return `<p><b>${esc(t.name)}</b> <span class="faint">(${esc(t.channel)})</span></p><p>${esc(t.desc)}</p><p>Sinais:</p>` + ul(t.indicators.map(esc)) + "<p>Como se proteger:</p>" + ul(t.prevention.map(esc)) + src(...t.sources);
  }

  function localAnswer(q, r) {
    const fq = E.fold(q).replace(/[?!.,;]/g, " ").replace(/\s+/g, " ").trim();
    // marca citada
    const brand = K.BRANDS.find(b => b.re.test(fq));
    let brandTip = brand ? `<p>Dica: o endereço oficial de <b>${esc(brand.name)}</b> é <code>${esc(brand.site)}</code>. Digite no navegador ou use o app — não use links de e-mail.</p>` : "";
    if (/^(o que e|o que sao|oq e|que e|explique|explica o que|significa|define)\b/.test(fq) || /\bo que (e|significa)\b/.test(fq)) {
      if (/\bphishing\b/.test(fq) && !findType(fq.replace("phishing", ""))) return "<p><b>Phishing</b> é um golpe em que alguém se passa por empresa, órgão ou pessoa de confiança — por e-mail, SMS, site ou telefone — para roubar senhas, dados bancários ou instalar malware. Ele explora a pressa e a distração (engenharia social).</p><p>Veja a aba <b>Biblioteca de golpes</b> para os 27 tipos. Pergunte, por exemplo, “o que é BEC?”.</p>" + src("microsoft", "fortinet");
      const t = findType(fq);
      if (t) return explainType(t);
    }
    let best = null, bestScore = 0;
    INTENTS.forEach(it => {
      const hits = it.re.filter(re => re.test(fq)).length;
      const score = it.all ? (hits === it.re.length ? hits + 0.5 : 0) : hits;
      if (score > bestScore) { best = it; bestScore = score; }
    });
    if (best) return best.answer(r, fq) + brandTip;
    const t = findType(fq);
    if (t) return explainType(t);
    if (brandTip) return brandTip + (r ? verdictLine(r) : "");
    return "<p>Não entendi bem — sou um assistente local com respostas sobre phishing. Tente uma destas:</p>" + ul(["Posso clicar no link?", "Por que deu esse resultado?", "Como denuncio?", "Já cliquei, e agora?", "O que é BEC?", "O remetente é confiável?"]);
  }

  /* --------------------------- Ollama (opcional) --------------------------- */
  const OLLAMA = ["http://127.0.0.1:11434", "http://localhost:11434"];
  let ollamaBase = null;
  async function probeOllama() {
    for (const base of OLLAMA) {
      try {
        const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1200);
        const r = await fetch(base + "/api/tags", { signal: ctl.signal }); clearTimeout(t);
        if (r.ok) { const j = await r.json(); ollamaBase = base; return (j.models || []).map(m => m.name); }
      } catch { /* sem Ollama — tudo bem */ }
    }
    return [];
  }

  function contextForLLM(r) {
    if (!r) return "Nenhum e-mail foi analisado ainda.";
    return [
      `Resultado: ${r.percent}% de chance de phishing, nível ${r.level.label}.`,
      `Remetente: ${r.sender.raw || "(não informado)"} | domínio ${r.sender.reg || "-"} | ${r.sender.provider.name}.`,
      `Assunto: ${r.subject || "-"}.`,
      `Plataforma detectada: ${r.platform.name}.`,
      `Tipos de ataque prováveis: ${r.attackTypes.map(t => t.name).join(", ") || "nenhum"}.`,
      `Sinais: ${r.signals.map(s => s.label + (s.matches.length ? " [" + s.matches.slice(0, 2).join(", ") + "]" : "")).join("; ") || "nenhum"}.`,
      `Links (desarmados): ${r.urls.map(u => u.defanged + (u.flags.length ? " (" + u.flags.map(f => f.label).join(", ") + ")" : "")).join(" ; ") || "nenhum"}.`,
      `Campanha mais parecida: ${r.campaigns[0] ? r.campaigns[0].campaign + " (" + Math.round(r.campaigns[0].similarity * 100) + "%)" : "-"}.`,
      `Corpo (trecho): ${(r.body || "").slice(0, 1200)}`
    ].join("\n");
  }

  async function ollamaAnswer(model, history, r, onToken) {
    const system = "Você é o assistente de segurança do ISCA, um detector local de phishing. Responda em português do Brasil, de forma curta, prática e calma, em tópicos quando ajudar. Baseie-se nas boas práticas da Microsoft (não clicar em links inesperados, nunca informar senhas/dados, confirmar por canal oficial, denunciar como phishing, trocar senhas se cair) e na análise abaixo. Nunca recomende clicar em links do e-mail. Se não souber, diga. Não invente números de telefone nem endereços.\n\nANÁLISE ATUAL:\n" + contextForLLM(r);
    const res = await fetch(ollamaBase + "/api/chat", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, stream: true, messages: [{ role: "system", content: system }].concat(history.slice(-8)) })
    });
    if (!res.ok || !res.body) throw new Error("Ollama " + res.status);
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "", full = "";
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let nl;
      while ((nl = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
        if (!line) continue;
        try { const j = JSON.parse(line); if (j.message && j.message.content) { full += j.message.content; onToken(full); } } catch { /* linha parcial */ }
      }
    }
    return full;
  }
  function mdLite(t) {
    return esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/^\s*[-*•]\s+(.+)$/gm, "<li>$1</li>").replace(/(<li>.*<\/li>\n?)+/g, m => "<ul>" + m.replace(/\n/g, "") + "</ul>")
      .replace(/\n{2,}/g, "</p><p>").replace(/\n/g, "<br>");
  }

  K.chat = { localAnswer, probeOllama, ollamaAnswer, mdLite };
})();
