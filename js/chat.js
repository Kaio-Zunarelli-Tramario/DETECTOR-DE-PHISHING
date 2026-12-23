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
    return "<p>Ainda não analisei nenhum e-mail nesta sessão. Cole o print (<b>Ctrl+V</b>) ou o texto e clique em <b>Escanear mensagem</b> — aí consigo responder sobre ele especificamente.</p>";
  }

  function verdictLine(r) {
    return `<p>Este e-mail ficou com <b>${r.percent}% de chance de phishing</b> — nível <b>${r.level.label}</b>. ${esc(r.level.summary)}</p>`;
  }

  /* --------------------------- Intenções --------------------------- */
  const INTENTS = [
    { id: "thanks", re: [/\b(obrigad[oa]|valeu|agradeco|thanks)\b/], answer: () => "<p>Por nada! Se surgir outro e-mail estranho, é só colar aqui. 🛡️</p>" },
    { id: "greet", re: [/^(oi|ola|bom dia|boa tarde|boa noite|e ai|hello|hi)\b/], answer: (r) => "<p>Olá! Sou a <b>Lumi</b>, a IA do ISCA. Rodo 100% no seu computador e entendo de golpes e segurança digital.</p>" + (r ? verdictLine(r) : "") + "<ul><li>Pergunte o que quiser sobre golpes: Pix, WhatsApp clonado, falsa central, senhas, 2FA…</li><li><b>Cole um link</b> e eu confiro sem abrir.</li><li><b>Cole o texto de um e-mail</b> e eu analiso.</li>" + (r ? "<li>Ou pergunte sobre o e-mail analisado: “por que deu esse resultado?”</li>" : "") + "</ul>" },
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
  Object.assign(TYPE_ALIASES, { thread_hijack: ["sequestro de conversa", "conversa sequestrada", "thread hijack"], oauth_consent: ["oauth", "consentimento"], troca_conta: ["fornecedor mudou", "troca de conta"], desvio_salario: ["desvio de salario", "conta do salario"],
    ai_spear: ["spear por ia", "phishing personalizado", "golpe personalizado", "llm", "chatgpt"], ai_voice: ["voz clonada", "clonaram a voz", "audio falso"], ai_video_famoso: ["video de famoso", "deepfake de famoso"], ai_reuniao: ["reuniao falsa", "chamada de video falsa", "chefe falso no video"], ai_chatbot: ["chatbot", "assistente virtual", "atendente virtual"], ai_perfil: ["perfil falso", "recrutador falso", "golpe do amor", "romance"] });
  // Palavra inteira: "cabecalho" não pode cair em "bec"
  const temPalavra = (fq, a) => new RegExp("(?:^|[^a-z0-9])" + a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![a-z0-9])").test(fq);
  function findType(fq) {
    for (const [id, al] of Object.entries(TYPE_ALIASES)) if (al.some(a => temPalavra(fq, a))) return K.TYPE_BY_ID[id];
    return K.ATTACK_TYPES.find(t => temPalavra(fq, E.fold(t.name.split(" ")[0]).toLowerCase()));
  }
  function explainType(t) {
    return `<p><b>${esc(t.name)}</b> <span class="faint">(${esc(t.channel)})</span></p><p>${esc(t.desc)}</p><p>Sinais:</p>` + ul(t.indicators.map(esc)) + "<p>Como se proteger:</p>" + ul(t.prevention.map(esc)) + src(...t.sources);
  }

  /* ------------------- Base de conhecimento (TF-IDF) ------------------- */
  const STOP = new Set("a o as os um uma uns umas de do da dos das no na nos nas em por para pra pro com sem e ou que se eu me meu minha voce vc ele ela isso isto esse essa este esta foi ser ter tem ja nao sim mais muito como qual quais quando onde porque por que o que e ai la aqui so tambem mas ao aos sua seu suas seus fazer faco fiz posso pode podem quero queria devo tenho consigo algum alguma coisa ta ne entao sobre ajuda ajudar".split(" "));
  const stem = w => w.length > 5 ? w.slice(0, 5) : w;
  const toks = t => E.fold(String(t)).toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1 && !STOP.has(w)).map(stem);
  // tb (opcional): título usado só na busca, quando o título mostrado tem palavra comum demais ("pediu")
  const KB = (K.LUMI_KB || []).map(x => ({ x, set: new Set(toks((x.tb || x.t) + " " + (x.tb || x.t) + " " + x.k)) }));
  const DF = new Map(); KB.forEach(d => d.set.forEach(w => DF.set(w, (DF.get(w) || 0) + 1)));
  const idf = w => Math.log((KB.length + 1) / ((DF.get(w) || 0) + 0.5));
  function buscar(q) {
    const qs = [...new Set(toks(q))];
    if (!qs.length) return [];
    const tot = qs.reduce((a, w) => a + (DF.has(w) ? idf(w) : 0), 0) || 1;
    return KB.map(d => { const raw = qs.reduce((a, w) => a + (d.set.has(w) ? idf(w) : 0), 0); return { x: d.x, raw, cov: raw / tot }; })
      .filter(m => m.raw > 0).sort((a, b) => b.raw - a.raw);
  }
  const KBI = new Map((K.LUMI_KB || []).map(x => [x.id, x]));
  const chips = ids => { const l = ids.map(id => KBI.get(id)).filter(Boolean); return l.length ? `<div class="lumi-rel"><span class="faint">Saiba também:</span>${l.map(x => `<button class="chip" type="button" data-q="${esc(x.t)}">${esc(x.t)}</button>`).join("")}</div>` : ""; };
  const kbAnswer = x => {
    memo.topico = x;
    const gs = (K.LUMI_PASSOS || []).filter(g => g.card === x.id);
    const passo = gs.length ? `<div class="lumi-rel"><span class="faint">Com telinhas:</span>${gs.map(g => `<button class="chip lp-chip" type="button" data-q="${esc("Passo a passo: " + g.t)}">👆 ${esc(g.t)}</button>`).join("")}</div>` : "";
    return `<p class="lumi-tit"><b>${esc(x.t)}</b></p>` + x.a + passo + chips(x.rel);
  };
  const memo = { topico: null };

  // Link colado no chat: confere sem abrir (mesmo motor do Detector de links)
  function respLink(url) {
    if (!K.links) return "";
    const lr = K.links.analyzeLink(url);
    if (!lr || lr.error) return `<p>Não consegui ler esse endereço como link.</p>`;
    const ruins = lr.items.filter(i => i.state === "bad" || i.state === "warn").sort((a, b) => (b.pts || 0) - (a.pts || 0)).slice(0, 4);
    const frase = lr.score >= 75 ? "Tem cara de golpe. Não abra e não digite nada nele." : lr.score >= 50 ? "Arriscado. Só abra se tiver certeza de quem mandou; melhor entrar pelo app ou digitando o site oficial." : lr.score >= 25 ? "Atenção: há sinais de cuidado. Confira o domínio antes de abrir." : "Não vi sinais de golpe nesse endereço. Mesmo assim, não digite senha em site que chegou por mensagem.";
    return `<p>Conferi o link <b>sem abrir</b>: <b>${lr.score}%</b> de risco (${esc(lr.level.label)}).</p><p>${frase}</p>
      <p>Site de verdade: <code>${esc(lr.u.host ? E.registeredDomain(lr.u.host) : (lr.u.display || ""))}</code>${lr.destinoFinal ? ` · destino final: <code>${esc(lr.destinoFinal)}</code>` : ""}</p>`
      + (ruins.length ? "<p>O que pesou:</p>" + ul(ruins.map(i => `<b>${esc(i.title)}</b>${i.desc ? " — " + esc(i.desc) : ""}`)) : "")
      + `<p class="faint">Para a idade do domínio, use o botão <b>Consultar idade</b> no Detector de links.</p>` + chips(["link_seguro", "subdominio", "dominio_novo"]);
  }
  // Texto de e-mail colado no chat: analisa aqui mesmo
  function respEmail(q, curta) {
    const r2 = E.analyze({ body: q, useML: true });
    const top = r2.signals.slice(0, 5);
    return `<p>Analisei ${curta ? "a mensagem" : "o texto"} que você colou: <b>${r2.percent}%</b> de chance de phishing (${esc(r2.level.label)}).</p><p>${esc(r2.headline || r2.level.summary)}</p>`
      + (top.length ? "<p>O que pesou:</p>" + ul(top.map(s => `<b>${esc(s.label)}</b>${s.matches.length ? " — <code>" + esc(String(s.matches[0]).slice(0, 60)) + "</code>" : ""}`)) : "")
      + `<p class="faint">Para um laudo completo (remetente, cabeçalhos, links), cole na tela <b>Análise</b>.</p>` + chips(["sinais", "remetente", "link_seguro"]);
  }
  const CONTEXTUAIS = new Set(["why", "can_click", "sender", "verify_link", "is_phish", "pdf", "auth", "how_works", "greet", "thanks"]);

  /* --------------------------- Conversa do dia a dia --------------------------- */
  // A Lumi responde cumprimentos, hora, data e despedidas pelo relógio do próprio computador (nada vai para a internet)
  const DIAS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const agora = () => (K.chat && K.chat._agora ? K.chat._agora() : new Date());
  const periodo = d => { const h = d.getHours(); return h >= 5 && h < 12 ? "Bom dia" : h >= 12 && h < 18 ? "Boa tarde" : "Boa noite"; };
  const horaTxt = d => `${d.getHours()}h${String(d.getMinutes()).padStart(2, "0")}`;
  const dataTxt = d => `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
  const SAUDA = /^(?:oi+|ola|ole|opa|eai|e ai|ei|hey|salve|bom dia|boa tarde|boa noite|boa madrugada|hello|hi|alo)(?:\s+(?:lumi|isca|tudo bem|td bem|tudo bom|como vai))*\b/;
  function cumprimento(fq) {
    const d = agora(), certo = periodo(d), m = fq.match(/^(bom dia|boa tarde|boa noite)/);
    if (m && E.fold(m[1]) !== E.fold(certo).toLowerCase()) return `<p>${m[1][0].toUpperCase() + m[1].slice(1)}! Aqui no seu computador já são <b>${horaTxt(d)}</b>, então: ${certo.toLowerCase()}! 😊</p>`;
    return `<p>${certo}! 😊</p>`;
  }
  function conversa(fq) {
    const d = agora();
    if (/\b(que horas? (?:sao|e|e agora)|qual (?:e )?a hora|hora (?:atual|certa|agora)|horario agora|que horario e)\b/.test(fq))
      return `<p>Agora são <b>${horaTxt(d)}</b> (pelo relógio do seu computador).</p><p class="faint">Dica: golpistas adoram mensagens de madrugada ou no fim do expediente, quando a gente confere menos.</p>`;
    if (/\b(que dia (?:e|eh) hoje|qual (?:e )?a data|data de hoje|hoje e que dia|que dia da semana|dia da semana)\b/.test(fq))
      return `<p>Hoje é <b>${dataTxt(d)}</b>.</p><p class="faint">Datas como Black Friday, Natal e Imposto de Renda trazem golpes da época: desconfie de prêmio e desconto que você não pediu.</p>`;
    if (/^(?:tudo (?:bem|bom|certo|joia|tranquilo)|td bem|como (?:voce )?(?:esta|vai)|como vc (?:esta|ta)|beleza|blz|suave)\b/.test(fq))
      return "<p>Tudo ótimo por aqui, de olho nos golpes! 🐟 E com você? Se recebeu alguma mensagem estranha, cola aqui que eu confiro.</p>";
    if (/^(?:tchau|ate mais|ate logo|ate amanha|falou|flw|bye|adeus|vou nessa|boa noite e obrigad\w*)\b/.test(fq))
      return "<p>Até mais! Lembre: na dúvida, não clique, e confira pelo app ou site oficial. 👋</p>";
    if (/\b(quem (?:te )?(?:criou|fez|desenvolveu|programou)|quem e (?:seu|o seu) (?:criador|dono))\b/.test(fq))
      return "<p>Fui feita para o <b>ISCA</b>, um projeto de detector de phishing que roda 100% no seu computador. Não uso internet nem guardo o que você escreve.</p>";
    if (/\b(conta uma piada|me conta uma piada|piada)\b/.test(fq))
      return "<p>Por que o peixe não cai em golpe? Porque ele sempre desconfia de <b>isca</b>! 🎣</p><p class=\"faint\">Desculpa. Mas a lição vale: oferta boa demais costuma ter anzol.</p>";
    if (/\b(te amo|voce e (?:legal|incrivel|demais|top|otima)|gostei de voce|muito bom)\b/.test(fq) && fq.split(" ").length <= 6)
      return "<p>Que bom! 💙 Fico feliz em ajudar. Se quiser treinar, a <b>Academia ISCA</b> tem atividades com certificado.</p>";
    return null;
  }

  /* ------------- Entender como a gente escreve (gíria, abreviação, erro de digitação) ------------- */
  const GIRIA = { vc: "voce", vcs: "voces", voc: "voce", pq: "por que", pk: "por que", q: "que", oq: "o que", tb: "tambem", tbm: "tambem",
    n: "nao", nn: "nao", naum: "nao", blz: "beleza", mt: "muito", mto: "muito", mta: "muita", msg: "mensagem", msgs: "mensagens", zap: "whatsapp",
    zapzap: "whatsapp", wpp: "whatsapp", whats: "whatsapp", wats: "whatsapp", zapp: "whatsapp", cel: "celular", pfv: "por favor", pf: "por favor",
    hj: "hoje", qnd: "quando", qdo: "quando", qto: "quanto", ngm: "ninguem", nd: "nada", vlw: "valeu", obg: "obrigado", obgd: "obrigado",
    td: "tudo", tds: "todos", cmg: "comigo", ctz: "certeza", dps: "depois", agr: "agora", tava: "estava", ta: "esta", to: "estou", tou: "estou",
    pra: "para", pro: "para o", kd: "cade", fds: "fim de semana", insta: "instagram", face: "facebook", sla: "sei la", mlk: "", mano: "", mana: "",
    vey: "", slk: "", pprt: "", krl: "", caraca: "", aff: "", afe: "", eita: "", poxa: "", tlgd: "", tlg: "",
    app: "aplicativo", apps: "aplicativos", add: "adicionar", ce: "voce", cê: "voce", oce: "voce", num: "em um", numa: "em uma", ql: "qual", tua: "sua", teu: "seu", tuas: "suas", teus: "seus",
    qual: "qual", vdd: "verdade", sdds: "saudade", dnv: "de novo", net: "internet", emprestimo: "emprestimo", senhaa: "senha", golpi: "golpe" };
  const fold1 = w => E.fold(w).toLowerCase();
  function normalizar(q) {
    return String(q || "").split(/\s+/).map(t => {
      if (/[./@]/.test(t.replace(/[.,!?;:]+$/, ""))) return t; // link, e-mail, domínio: fica como está
      let w = fold1(t).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "");
      const fim = (w.match(/[?!.,;:]+$/) || [""])[0]; w = w.replace(/[?!.,;:"'()]+/g, "");
      if (/^(?:k{2,}|(?:ha){2,}h?|(?:he){2,}|(?:rs)+|hu(?:a|e){2,}|kk\w*)$/.test(w)) return fim.trim();
      w = w.replace(/([a-z])\1{2,}/g, "$1"); // "siiiim", "socorrooo"
      if (Object.prototype.hasOwnProperty.call(GIRIA, w)) w = GIRIA[w];
      return w + fim;
    }).filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  }
  // Palavras que a Lumi conhece: a base de conhecimento, os nomes dos golpes e os exemplos que a IA estudou
  // CONHECIDAS: não são corrigidas. ALVOS: palavras para onde um erro de digitação pode ser corrigido (assuntos da Lumi)
  const CONHECIDAS = new Map(), ALVOS = new Map();
  const conta = (txt, peso) => fold1(String(txt)).split(/[^a-z0-9]+/).forEach(w => { if (w.length >= 3) { CONHECIDAS.set(w, (CONHECIDAS.get(w) || 0) + peso); if (peso >= 2) ALVOS.set(w, (ALVOS.get(w) || 0) + peso); } });
  (K.LUMI_KB || []).forEach(x => conta((x.t || "") + " " + (x.k || ""), 5));
  (K.ATTACK_TYPES || []).forEach(t => conta(t.name + " " + (t.desc || ""), 2));
  (K.CORPUS || []).forEach(c => conta(c[0], 1));
  "golpe golpes golpista phishing senha senhas link links cliquei clicar pix boleto whatsapp codigo cartao banco email remetente anexo denunciar denuncia extorsao chantagem sextorsao ameaca hackearam hackeado invadiram invadida clonaram clonado roubaram mensagem celular dinheiro seguro seguranca verificar conferir"
    .split(" ").forEach(w => { CONHECIDAS.set(w, (CONHECIDAS.get(w) || 0) + 20); ALVOS.set(w, (ALVOS.get(w) || 0) + 20); });
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let menor = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev[j - 2] + 1); // letras trocadas
        if (cur[j] < menor) menor = cur[j];
      }
      if (menor > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  // Corrige só palavras que a Lumi nunca viu ("golpi", "senhs", "phising"), para a mais parecida que ela conhece
  const corrCache = new Map();
  function corrigir(fq) {
    return fq.split(" ").map(w => {
      if (w.length < 5 || /\d/.test(w) || CONHECIDAS.has(w)) return w;
      if (corrCache.has(w)) return corrCache.get(w);
      // Verbo conjugado ou plural de palavra conhecida ("transferi", "clonaram") não é erro de digitação
      if (w.length >= 6 && /(?:ei|ou|aram|eram|iram|amos|emos|imos|ando|endo|indo|ada|ado|ida|ido|as|os|es)$/.test(w)) { corrCache.set(w, w); return w; }
      for (const c of CONHECIDAS.keys()) if ((c.length > w.length && c.startsWith(w)) || (w.length > c.length && c.length >= 5 && w.startsWith(c))) { corrCache.set(w, w); return w; }
      const max = w.length >= 9 ? 2 : 1; let melhor = w, md = max + 1, mf = 0;
      for (const [c, f] of ALVOS) {
        if (c[0] !== w[0] && !(w.length >= 6 && c[1] === w[1])) continue;
        const d = lev(w, c, max);
        if (d < md || (d === md && f > mf)) { melhor = c; md = d; mf = f; }
      }
      const r = md <= max ? melhor : w; corrCache.set(w, r); return r;
    }).join(" ");
  }
  // Sentimento: quem caiu num golpe chega com medo ou vergonha; a Lumi acolhe antes de orientar
  const AFLITO = /\b(medo|desesperad\w*|nervos\w*|apavorad\w*|chorando|choro|burr[oa]|vergonha|idiota|ansios\w*|preocupad\w*|socorro|me ajuda|ajuda pelo amor|pelo amor de deus|to perdid\w*|estou perdid\w*)\b/;
  const ACOLHE = "<p class=\"lumi-acolhe\">Calma, você não está sozinho(a). Golpe pega muita gente, inclusive quem entende de tecnologia, e quase sempre dá para diminuir o estrago. Vamos por partes. 💙</p>";
  // Mensagem colada no chat (curta, de WhatsApp ou SMS): analisa em vez de procurar assunto
  const PREFIXO_COLA = /^\s*(?:(?:eu )?(?:recebi|recebo|chegou|chegaram|me mandaram|mandaram|me enviaram|olha|veja|ve|confere|analisa|analise)\b[^:\n]{0,60}[:\n]|(?:essa|esta|esse|este) (?:mensagem|sms|e-?mail|texto)\b[^:\n]{0,40}[:\n])\s*/i;
  const PERGUNTA_GOLPE = /\s*(?:ser[aá] que )?(?:isso |isto |essa mensagem |esse (?:sms|e-?mail|texto) )?(?:[eé]|eh) (?:um |uma )?(?:golpe|phishing|fake|falso|confi[aá]vel|verdadeiro)\s*\?+\s*/i;
  function mensagemColada(orig) {
    const t = String(orig || "").trim();
    const m = t.match(PREFIXO_COLA);
    if (m && t.length - m[0].length >= 20) return t.slice(m[0].length).replace(/^["“'«]+|["”'»]+$/g, "");
    const semPerg = t.replace(PERGUNTA_GOLPE, " ").trim();
    // Quem conta o que aconteceu ("o médico ligou e pediu Pix, é golpe?") está perguntando, não colando a mensagem
    const relato = /\b(?:ligou|ligaram|pediu|pediram|mandou|mandaram|falou que|falaram que|disse que|disseram|esta pedindo|estao pedindo)\b/.test(fold1(semPerg)) && !/\b(?:voce|vc|seu|sua|clique|acesse)\b/.test(fold1(semPerg));
    if (semPerg !== t && !relato && semPerg.split(/\s+/).length >= 8) return semPerg;
    const f = fold1(t);
    if (/\?/.test(t) || t.split(/\s+/).length < 7) return null;
    if (/\b(cliquei|recebi|passei|paguei|abri|instalei|cai|fui|perdi|fiz|mandei|transferi|depositei|enviei|liguei|baixei|respondi|entrei|acessei|digitei|informei|ligaram|pediram|mandaram|enviaram|chegou|apareceu|disseram|falaram|hackearam|clonaram|roubaram|invadiram|estou|tenho|minha|meu|quero|queria|gostaria|preciso saber|como|onde|quando|porque|por que)\b/.test(f)) return null;
    return /\b(voce|seu|sua|clique|clica|acesse|pix|link|r\$|urgente|bloquead\w*|cpf|codigo|parabens|premio|sorteado|mae|pai|numero novo|troquei de numero|taxa|pague|regularize|confirme|atualize)\b/.test(f) ? t : null;
  }

  /* --------------------------- Passo a passo com telinhas --------------------------- */
  const PASSOS = () => K.LUMI_PASSOS || [];
  const PEDE_PASSO = /\b(?:passo a passo|passo-a-passo|tutorial|com (?:imagens?|fotos?|figuras?|telinhas?|desenho)|me (?:mostra|mostre|ensina|ensine)|mostra (?:como|pra mim)|como (?:eu )?(?:ativo|ativar|ativa|faco pra|faco para|fazer para|fazer pra|denuncio|denunciar|bloqueio|bloquear|configuro|configurar|recupero|recuperar|peco|pedir|confiro|conferir|protejo|proteger|coloco|colocar|ligo|ligar|habilito|habilitar|contesto|contestar|devolvo|reporto|reportar)|o que (?:eu )?(?:faco|fazer) (?:na ordem|primeiro))\b/;
  function acharGuia(fq) {
    const t = PASSOS().find(g => fq.includes(E.fold(g.t).toLowerCase()));
    if (t) return t;
    if (!PEDE_PASSO.test(fq)) return null;
    return PASSOS().find(g => g.quando.every(re => re.test(fq))) || null;
  }
  function guiaHtml(g) {
    const tel = (p, i) => `<div class="lp-tel" role="img" aria-label="Tela ${i + 1}, ${esc(p.app)}, ${esc(p.tela)}: tocar em ${esc(p.itens[p.toque])}">
        <div class="lp-app">${esc(p.app)}</div><div class="lp-tit">${esc(p.tela)}</div>
        ${p.itens.map((it, j) => `<div class="lp-it${j === p.toque ? " on" : ""}">${esc(it)}${j === p.toque ? `<span class="lp-dedo" aria-hidden="true">👆</span>` : ""}</div>`).join("")}</div>`;
    return `<p class="lumi-tit"><b>${esc(g.t)}</b></p><p class="faint">Telinhas desenhadas pelo ISCA, não são prints do app. Os nomes dos menus podem mudar um pouco entre versões e entre Android e iPhone.</p>
      <div class="lp-guia" role="group" aria-label="Passo a passo em telinhas"><ol class="lumi-passos">${g.passos.map((p, i) => `<li class="lp${i ? "" : " ativo"}">${tel(p, i)}<div class="lp-txt"><b>${i + 1}.</b> ${p.txt}</div></li>`).join("")}</ol>
      <div class="lp-nav"><button type="button" class="btn ghost sm" data-lp="-1" disabled>Voltar</button><span class="lp-n" aria-live="polite">1 de ${g.passos.length}</span><button type="button" class="btn primary sm" data-lp="1">Avançar</button></div>
      <p class="lp-fim hidden">${g.fim}</p></div>` + (g.card && KBI.get(g.card) ? chips([g.card]) : "");
  }
  // Cartão da base com guia ilustrado: oferece o passo a passo logo abaixo

  /* --------------------------- Imagem enviada no chat --------------------------- */
  // A imagem é lida no próprio computador (o mesmo OCR do print da tela Análise); aqui chega só o texto lido.
  // info = { texto, qr: [links de QR Code], ok (parece mensagem), motivo, conf (confiança do OCR, 0–100) }
  // Endereços num texto lido de imagem: com http/www, ou nome.tld/caminho (o OCR às vezes come o "https://")
  function linksNoTexto(t) {
    const achados = String(t || "").match(/\b(?:https?:\/\/|www\.)[^\s<>"']+|\b[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|net|org|br|xyz|top|site|online|shop|store|app|io|me|info|live|link|click|ly|gl|ee|cc|co|us|sbs|icu|cfd|vip|zip|mov)(?:\.br)?(?:\/[^\s<>"']*)?/gi) || [];
    return [...new Set(achados.map(u => u.replace(/[.,;:!?)\]]+$/, "")))].filter(u => u.length >= 6 && !/^\d+(?:\.\d+)+$/.test(u)).slice(0, 3);
  }

  function respImagem(info) {
    const texto = String(info && info.texto || "").trim(), qr = (info && info.qr) || [];
    const trecho = t => `<details class="lumi-lido"><summary>Ver o texto que eu li</summary><pre>${esc(t.slice(0, 1500))}${t.length > 1500 ? "…" : ""}</pre></details>`;
    if (!texto && !qr.length) return "<p>Não consegui ler nenhum texto nessa imagem. Tente um print mais nítido (sem cortar as bordas) ou cole o texto da mensagem aqui.</p>";
    if (info.motivo === "isca") return "<p>Essa imagem é um print do próprio ISCA. Mande o print da <b>mensagem</b> que você recebeu (e-mail, SMS ou conversa) que eu confiro.</p>";
    let html = "";
    if (qr.length) html += `<p>Achei <b>${qr.length} QR Code${qr.length > 1 ? "s" : ""}</b> na imagem.</p>` + qr.slice(0, 3).map(u => respLink(u)).join("");
    if (info.ok) {
      const base = respEmail(texto + (qr.length ? "\n" + qr.join("\n") : ""), true).replace("Analisei a mensagem que você colou", "Li a imagem aqui no seu computador e analisei a mensagem");
      html += base + (info.conf != null && info.conf < 60 ? `<p class="faint">A leitura ficou com pouca confiança (${info.conf}%). Se algo parecer estranho, cole o texto.</p>` : "") + trecho(texto);
      return html;
    }
    if (qr.length) return html + trecho(texto);
    // Print que mostra só um endereço (barra do navegador, link de conversa): confere o link
    const links = linksNoTexto(texto);
    if (links.length) return `<p>Li a imagem aqui no seu computador. Ela não traz uma mensagem, mas mostra ${links.length > 1 ? "estes endereços" : "este endereço"}, que eu conferi:</p>` + links.map(u => respLink(u)).join("") + trecho(texto);
    // Não é mensagem: talvez seja uma tela de app ou um documento. Mostra o que leu e sugere assuntos parecidos.
    const hits = buscar(E.fold(texto).toLowerCase()).slice(0, 3);
    return `<p>Li a imagem, mas ela não parece uma mensagem (e-mail, SMS ou conversa), então não dou porcentagem.</p>`
      + (hits.length && hits[0].raw >= 2 ? `<p>Pelo texto, ela fala de assuntos que eu conheço:</p>` + chips(hits.map(h => h.x.id)) : "")
      + `<p class="faint">Se for mesmo uma mensagem, mande um print mais completo ou cole o texto aqui.</p>` + trecho(texto);
  }

  function localAnswer(q, r) {
    const original = String(q || "").trim();
    // Mensagem de WhatsApp/SMS colada ("recebi isso: ...", "isso é golpe? mãe troquei de número...")
    const colada = original.length <= 1500 && !/\b(?:https?:\/\/|www\.)\S+$/i.test(original) ? mensagemColada(original) : null;
    if (colada && !(original.length > 220 && original.split(/\s+/).length > 35 && colada === original)) return respEmail(colada, true);
    const aflito = AFLITO.test(fold1(original));
    const resp = responder(original, r);
    return aflito && !/lumi-acolhe/.test(resp) ? ACOLHE + resp : resp;
  }
  // "Coloco/invisto X e recebo/volta Y em N dias/semanas/meses" ou "rende 2% ao dia": compara com ~1% ao mês
  const NUM_PT = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, quinze: 15, trinta: 30 };
  function valorPt(n, mult) {
    let v = parseFloat(String(n).replace(/\.(?=\d{3}\b)/g, "").replace(",", "."));
    if (/^mil$/.test(mult || "")) v *= 1000; else if (/^(?:milhao|milhoes|mi)$/.test(mult || "")) v *= 1e6; else if (/^k$/.test(mult || "")) v *= 1000;
    return v;
  }
  function contaRendimento(f) {
    const P = { hora: 1 / 720, horas: 1 / 720, dia: 1 / 30, dias: 1 / 30, semana: 7 / 30, semanas: 7 / 30, mes: 1, meses: 1, ano: 12, anos: 12 };
    const fmt = x => x >= 1000 ? Math.round(x).toLocaleString("pt-BR") : (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10).toLocaleString("pt-BR");
    const din = "(?:r\\$ ?)?(\\d[\\d.]*(?:,\\d+)?)(?: ?(mil|milhao|milhoes|mi|k)\\b)?(?: ?reais)?";
    const per = "(?:em|por|a cada|depois de|apos)? ?(\\d+|um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|quinze|trinta)? ?(horas?|dias?|semanas?|mes|meses|anos?)";
    let m = f.match(new RegExp("\\b(?:invist\\w*|invest\\w*|aplic\\w*|coloc\\w*|deposit\\w*|bot\\w*|ponho|poe|pago|pagar|mando|mandar)\\b[^0-9]{0,25}" + din + "[^0-9]{0,40}?\\b(?:receb\\w*|ganh\\w*|volt\\w*|vira\\w*|tir\\w*|sac\\w*|retorn\\w*|rend\\w*|cai\\w*|lucr\\w*)\\b[^0-9]{0,15}" + din + "[^0-9]{0,15}?" + per + "\\b"));
    let mensal, txt;
    if (m) {
      const x = valorPt(m[1], m[2]), y = valorPt(m[3], m[4]);
      const n = m[5] ? (NUM_PT[m[5]] || parseInt(m[5], 10)) : 1, meses = n * P[m[6]];
      if (!(x > 0 && y > x && meses > 0)) return null;
      mensal = (Math.pow(y / x, 1 / meses) - 1) * 100;
      txt = `Fazendo a conta: sair de R$ ${fmt(x)} para R$ ${fmt(y)} em ${m[5] || "1"} ${m[6]} é <b>${fmt((y / x - 1) * 100)}% de lucro</b>`;
    } else {
      m = f.match(/\b(\d+(?:,\d+)?) ?(?:%|por ?cento)(?: de (?:lucro|rendimento|retorno))? (?:ao|por|a cada|em (?:um|uma|1)) ?(dia|semana|mes|ano)\b/);
      if (!m || !/\b(?:rend\w*|lucr\w*|retorno|invest\w*|aplic\w*|ganh\w*|paga|possivel|golpe|verdade|real)\b/.test(f)) return null;
      const taxa = parseFloat(m[1].replace(",", ".")) / 100, meses = P[m[2]];
      mensal = (Math.pow(1 + taxa, 1 / meses) - 1) * 100;
      txt = `Fazendo a conta: ${m[1]}% ${m[2] === "mes" ? "ao mês" : "por " + m[2]}`;
      if (m[2] === "mes") { const a1 = (Math.pow(1 + taxa, 12) - 1) * 100; return mensal < 2 ? `<p>${txt} dá cerca de <b>${fmt(a1)}% ao ano</b>. É um número possível para investimento, mas confira se a empresa é autorizada pelo Banco Central ou pela CVM antes de colocar dinheiro.</p>` : `<p>${txt} dá cerca de <b>${fmt(a1)}% ao ano</b>.</p><p>Para comparar: investimento sério no Brasil rende perto de <b>1% ao mês</b>, sem garantia. ${mensal >= 15 ? "Isso é impossível de forma honesta: é pirâmide ou golpe" : "Isso é muito acima do mercado: desconfie, ainda mais se for garantido"}.</p>` + chips(["dinheiro_facil", "investimento"]); }
    }
    const ano = mensal >= 100 ? null : (Math.pow(1 + mensal / 100, 12) - 1) * 100;
    const equiv = mensal > 1000 ? "dá <b>mais de 1.000% ao mês</b>" : `dá cerca de <b>${fmt(mensal)}% ao mês</b>${ano != null ? ` (${fmt(ano)}% ao ano)` : ""}`;
    if (mensal < 2) return `<p>${txt}, que ${equiv}. É um número possível para investimento, mas confira se a empresa é autorizada pelo Banco Central ou pela CVM antes de colocar dinheiro.</p>`;
    return `<p>${txt}, que ${equiv}.</p><p>Para comparar: investimento sério no Brasil rende perto de <b>1% ao mês</b>, sem garantia. Prometer ${mensal > 1000 ? "isso" : fmt(mensal) + "% ao mês"}${mensal >= 15 ? " é impossível de forma honesta: é pirâmide ou golpe" : " é muito acima do mercado: desconfie, ainda mais se for garantido"}.</p>` + chips(["dinheiro_facil", "investimento"]);
  }

  function responder(q, r) {
    const q0 = String(q || "").trim(); // como a pessoa escreveu (números com vírgula intactos)
    // Gíria e abreviação viram português "de dicionário"; palavra escrita errado vira a mais parecida que a Lumi conhece
    if (!/\b(?:https?:\/\/|www\.)/i.test(q) && q.length <= 400) { const n = corrigir(normalizar(q)); if (n) q = n; }
    const qTrim = String(q || "").trim();
    // Conversa do dia a dia (hora, data, tudo bem, tchau); um cumprimento no começo vira saudação + resposta ao resto
    {
      const fq0 = E.fold(qTrim).toLowerCase().replace(/[?!.,;]/g, " ").replace(/\s+/g, " ").trim();
      const papo = conversa(fq0);
      if (papo) return papo;
      const m = fq0.match(SAUDA);
      if (m && q !== "oi") {
        const resto = qTrim.slice(Math.min(qTrim.length, m[0].length)).replace(/^[\s,!.?-]+/, "");
        const restoF = fq0.slice(m[0].length).trim();
        if (restoF.split(" ").filter(Boolean).length >= 2) return cumprimento(fq0) + responder(resto, r);
        if (!restoF && /\b(tudo bem|td bem|tudo bom|como vai)\b/.test(m[0])) return cumprimento(fq0) + conversa("tudo bem");
        if (!restoF) return cumprimento(fq0) + INTENTS.find(i => i.id === "greet").answer(r).replace(/^<p>Olá! /, "<p>");
        const p2 = conversa(restoF); if (p2) return cumprimento(fq0) + p2;
      }
    }
    // 1) Link colado
    const mUrl = qTrim.match(/\b(?:https?:\/\/|www\.)[^\s<>"']+/i) || (qTrim.split(/\s+/).length <= 8 && qTrim.match(/\b(?:[a-z0-9-]+\.)+(?:com|net|org|br|xyz|top|info|online|site|app|io|me|ly|co|shop|store|live|click|link|cc|ru|cn|tk)(?:\.[a-z]{2})?(?:\/[^\s]*)?/i));
    if (mUrl && !/^(o que e|o que sao)\b/i.test(E.fold(qTrim))) return respLink(mUrl[0]);
    // 2) E-mail colado (texto longo que não é pergunta)
    if (qTrim.length > 220 && qTrim.split(/\s+/).length > 35) return respEmail(qTrim);
    const fq = E.fold(q).replace(/[?!.,;]/g, " ").replace(/\s+/g, " ").trim();
    // Conta de investimento ("invisto 100 e recebo 1000 em uma semana, é possível?"): faz a conta
    { const c = contaRendimento(E.fold(q0).toLowerCase().replace(/[?!;]/g, " ").replace(/,(?!\d)/g, " ").replace(/\.(?!\d)/g, " ")); if (c) return c; }
    // Pedido de passo a passo ("me mostra como ativar duas etapas no zap", "como peço a devolução do pix"): guia com telinhas
    const guia = acharGuia(fq.toLowerCase());
    if (guia) { memo.topico = KBI.get(guia.card) || null; return guiaHtml(guia); }
    // marca citada
    const brand = K.BRANDS.find(b => b.re.test(fq));
    let brandTip = brand ? `<p>Dica: o endereço oficial de <b>${esc(brand.name)}</b> é <code>${esc(brand.site)}</code>. Digite no navegador ou use o app — não use links de e-mail.</p>` : "";
    // Gatilhos / pressa: vale mesmo com e-mail analisado (senão cai na resposta "por que deu X%")
    if ((/\bgatilhos?\b/.test(fq) || /\b(por ?que|porque|pq)\b.*\b(pressa|urgencia|segredo|sigilo)\b/.test(fq) || /\b(da|dar|mete|metem|faz|fazem|passa) pressa\b/.test(fq)) && KBI.get("gatilhos")) return kbAnswer(KBI.get("gatilhos"));
    // Link reescrito por filtro (Safe Links, urldefense), SPF softfail / Received-SPF e conversa sequestrada têm cards curtos próprios
    if (/\b(?:safe ?links?|urldefense|proofpoint|links? reescritos?|reescrev\w* (?:o |os )?links?)\b/.test(fq) && !/\b(?:seguro|segura|posso clicar)\b/.test(fq) && KBI.get("link_reescrito")) return kbAnswer(KBI.get("link_reescrito"));
    if (/\bsoft ?fail\b|\breceived[- ]?spf\b/.test(fq) && KBI.get("spf_softfail")) return kbAnswer(KBI.get("spf_softfail"));
    if ((/\bthread hijack\w*|\bsequestr\w* (?:de |da )?conversa\b|\bconversa\b.*\bsequestrad\w*|\bentrou (?:numa|na|em uma) conversa\b/.test(fq)) && KBI.get("thread_hijack")) return kbAnswer(KBI.get("thread_hijack"));
    // Dicas para idosos (ou para os pais/avós): o card geral de como reconhecer golpe, não o de senhas
    if (/\bidos[oa]s?\b|\bterceira idade\b|\b(?:meus|para os|pros?) (?:pais|avos)\b/.test(fq) && /\b(?:dicas?|seguranca|proteger|golpes?|cuidados?|ensinar)\b/.test(fq) && KBI.get("sinais")) return kbAnswer(KBI.get("sinais"));
    // "Melhor prática para senhas", "boa prática de segurança": card de boas práticas (o de sextorsão fala de "sua senha" e pegava essas perguntas).
    // Só quando a pergunta não tem outro assunto: golpe, boleto, Pix, phishing, e-mail, trabalho, WhatsApp, banco, "sabem minha senha",
    // ativar 2FA, SMS ou extorsão têm cartões próprios e seguem para eles.
    const OUTRO_ASSUNTO = /\b(?:golpes?|golpistas?|boletos?|pix|phishing|e-?mails?|emails?|trabalho|corporativ\w*|empresa|whatsapp|zap|banco|bancari[ao]|cartao|sabe|sabem|sei|tem|tenho|descobri\w*|pedi(?:ram|u)|extors\w*|chantag\w*|bitcoin|webcam|sms|ativar|habilitar|configurar|links?|sites?|compras?)\b/;
    if (/\b(?:boas?|melhor(?:es)?) praticas?\b|\bdicas? de seguranca\b|\bcomo (?:proteger|deixar segur[ao]s?) (?:as |a |os |o )?(?:minhas? |meus? )?(?:contas?|senhas?)\b/.test(fq) && !OUTRO_ASSUNTO.test(fq) && KBI.get("boas_praticas")) return kbAnswer(KBI.get("boas_praticas"));
    // "O que é 2FA?" e "como ativar 2FA" continuam no card próprio (o de boas práticas também cita 2FA no título)
    if ((/^(?:o que e|o que sao|oq e|que e|explique|explica|significa|define)\b/.test(fq) || /\b(?:ativar|ativo|habilitar|ligar|configurar)\b/.test(fq)) && /\b(?:2fa|mfa|duas etapas|dois fatores)\b/.test(fq) && KBI.get("mfa")) return kbAnswer(KBI.get("mfa"));
    // Política do DMARC (p=none/quarantine/reject) antes do card geral; "o que é dmarc" vai para o card de DMARC e alinhamento
    const fqPol = E.fold(String(q || "")).toLowerCase();
    // "quarentena" sozinha é outra coisa (antivírus, filtro de e-mail): só com "dmarc" ou na forma p=…
    if ((/\bp\s*=\s*(none|quarantine|reject)\b/.test(fqPol) || (/\bdmarc\b/.test(fq) && /\b(quarantine|reject|rejeit\w*|quarentena|politica|none)\b/.test(fq))) && KBI.get("dmarc_politica")) return kbAnswer(KBI.get("dmarc_politica"));
    if (/\bdmarc\b/.test(fq) && /^(o que e|o que sao|oq e|que e|explique|explica|significa|define)\b|\bo que (e|significa)\b/.test(fq) && !/\b(spf|dkim)\b/.test(fq) && !/\b(passou|pass|seguro)\b/.test(fq) && KBI.get("dmarc_alinhamento")) return kbAnswer(KBI.get("dmarc_alinhamento"));
    // "Paguei" / "fiz Pix" para golpista: o que fazer agora (boleto tem card próprio)
    // Só quando a pergunta tem cara de golpe ("golpe", "caí", "pix para"…) ou é só "o que faço se paguei?"; "paguei uma conta e agora?" segue o caminho normal
    const soPaguei = /^(?:e )?(?:o que (?:eu )?(?:faco|fazer) (?:se|que|quando|agora que) )?(?:eu )?(?:ja )?paguei(?: e agora)?$/.test(fq);
    // Pagar o chantagista ou quem fingiu ser o chefe/parente também é golpe pago
    if (/\b(paguei|fiz (o |um )?pix|transferi|depositei)\b/.test(fq) && (soPaguei || /\b(golpe|golpes|golpista|golpistas|pix para|cai|enganad\w*|fraude|fraudador\w*|falso|falsa|socorro|chantag\w*|bitcoin|extors\w*|achando q(?:ue)? era|fingiu|se passou)\b/.test(fq)) && !/\b(boleto|errado|por engano)\b/.test(fq)) {
      const id = /\bpix\b/.test(fq) ? "pix_med" : "paguei_golpe";
      if (KBI.get(id)) return kbAnswer(KBI.get(id));
    }
    // "Liguei para o número do e-mail" ou "instalei o app que mandaram": o que fazer agora (quem passou dados vai ao card de dados)
    if ((/\b(?:instalei|baixei)\b.*\b(?:app|aplicativo|programa|anydesk|teamviewer)\b/.test(fq) || (/\bliguei\b/.test(fq) && /\b(?:numero|telefone|0800|central)\b/.test(fq) && !/\bpassei\b/.test(fq))) && KBI.get("liguei_instalei")) return kbAnswer(KBI.get("liguei_instalei"));
    // Golpista que diz saber/ter a sua senha e ameaça: é a chantagem por e-mail (sextorsão)
    if (((/\b(?:golpistas?|chantagistas?|hacker|ameac\w*|chantag\w*|extors\w*|bitcoin)\b/.test(fq) && /\b(?:sabe|sabem|tem|descobri\w*)\b.*\bsenhas?\b/.test(fq)) || (/\b(?:chantag\w*|extors\w*)\b/.test(fq) && /\bsenhas?\b/.test(fq))) && KBI.get("sextorsao")) return kbAnswer(KBI.get("sextorsao"));
    // Troca de conta bancária: é o golpe do fornecedor/salário, não o do falso parente ("troquei de número")
    if (/\bconta (bancaria|do salario|de pagamento|para pagamento)\b|\bdados bancarios\b/.test(fq) && /\b(troc|troq|mud|alter|nova|novo|atualiz)/.test(fq) && KBI.get("fornecedor_conta")) {
      const eu = /\b(troquei|mudei|alterei|atualizei)\b/.test(fq);
      return (eu ? "<p>Se foi <b>você</b> quem trocou de conta, avise quem te paga por um canal que essa pessoa já conhece (telefone, pessoalmente) e peça que ela confirme com você antes de pagar na conta nova. Golpistas mandam esse mesmo aviso fingindo ser você. Se você <b>recebeu</b> um pedido de troca de conta, veja abaixo:</p>" : "") + kbAnswer(KBI.get("fornecedor_conta"));
    }
    // Academia ISCA (trilha com certificado): só com o ISCA no assunto ("academia isca", "certificado do isca",
    // "certificado da academia", "trilha da academia",
    // "fazer a trilha do isca"). "Certificado do banco", "minha academia", "fiz um curso" não são a Academia.
    const querAcademia = /\bacademia (do |da )?isca\b|\bisca academia\b|\b(certificado|trilha) da academia\b/.test(fq)
      || (/\bisca\b/.test(fq) && /\b(certificado|curso|trilha)\b/.test(fq) && !/\b(ssl|tls|https?|cadeado|digital)\b/.test(fq));
    if (querAcademia && KBI.get("academia")) return kbAnswer(KBI.get("academia"));
    // Quero praticar / como treinar o olho: leva à Academia ISCA (o treino pessoal da IA é outro assunto e tem a sua resposta)
    const querOlho = /\bquero praticar\b|\btreinar o olho\b|\bquiz\b|\bpraticar (a )?identificar\b|\bcomo (posso )?treinar( o olho| para reconhecer( golpes)?| a identificar( golpes)?| a reconhecer( golpes)?)?$/.test(fq);
    if (querOlho && KBI.get("academia")) return kbAnswer(KBI.get("academia"));
    // "treinar" junto de e-mails, remetentes, detector, ISCA, filtro ou modelo é o treino pessoal da IA
    if (/\btreinar\b/.test(fq) && /\b(e-?mails?|remetentes?|exemplos?|detector|isca|filtro|modelo)\b/.test(fq) && KBI.get("treino")) return kbAnswer(KBI.get("treino"));
    if (/\bsimula(cao|coes|do|dos)\b/.test(fq) && /(phishing|teste|conscientiza|empresa|treinamento|selo)/.test(fq) && KBI.get("simulacao_phishing")) return kbAnswer(KBI.get("simulacao_phishing"));
    if (/^(o que e|o que sao|oq e|que e|explique|explica o que|significa|define)\b/.test(fq) || /\bo que (e|significa)\b/.test(fq)) {
      if (/\bphishing\b/.test(fq) && !findType(fq.replace("phishing", ""))) return "<p><b>Phishing</b> é um golpe em que alguém se passa por empresa, órgão ou pessoa de confiança — por e-mail, SMS, site ou telefone — para roubar senhas, dados bancários ou instalar malware. Ele explora a pressa e a distração (engenharia social).</p><p>Veja a aba <b>Biblioteca de golpes</b> para os 32 tipos. Pergunte, por exemplo, “o que é BEC?”.</p>" + src("microsoft", "fortinet");
      const t = findType(fq);
      if (t) return explainType(t);
    }
    let best = null, bestScore = 0;
    INTENTS.forEach(it => {
      const hits = it.re.filter(re => re.test(fq)).length;
      const score = it.all ? (hits === it.re.length ? hits + 0.5 : 0) : hits;
      if (score > bestScore) { best = it; bestScore = score; }
    });
    if (/\b(quem (e|es) (voce|vc|tu)|o que voce (faz|sabe)|voce e (uma )?(ia|robo|chatgpt)|seu nome)\b/.test(fq) && KBI.get("isca_lumi")) return kbAnswer(KBI.get("isca_lumi"));
    // Base de conhecimento; pergunta curta de continuação ("e se...", "e como evito?") herda o assunto anterior
    // O cartão da política do DMARC só vale quando a pergunta fala de DMARC ("política de privacidade" é outra coisa)
    const falaDmarc = /\bdmarc\b/.test(fq) || /\bp\s*=\s*(none|quarantine|reject)\b/.test(fqPol);
    // O de boas práticas também só vale sem outro assunto (golpe, Pix, phishing, trabalho…), senão rouba a pergunta pelo título
    // O cartão da Academia só sai pela regra própria (querAcademia), nunca pela busca por palavras
    const okKb = h => h.x.id !== "academia" && (h.x.id !== "dmarc_politica" || falaDmarc) && (h.x.id !== "boas_praticas" || !OUTRO_ASSUNTO.test(fq));
    let hits = buscar(fq).filter(okKb);
    const forte0 = hits[0] && hits[0].raw >= 2.2 && hits[0].cov >= 0.3;
    // Perguntas sobre o e-mail analisado ficam com as respostas que usam a análise
    if (best && CONTEXTUAIS.has(best.id) && (r || ["greet", "thanks", "how_works", "pdf"].includes(best.id) || !forte0)) { memo.topico = null; return best.answer(r, fq) + brandTip; }
    const continua = memo.topico && fq.split(" ").length <= 7 && /^(e |e$|mas |entao |isso|nesse|neste|nisso|e se|e como|e o que|e quando|e onde|e agora|e depois|e no |e na )/.test(fq + " ");
    if (continua && (!hits[0] || hits[0].cov < 0.5)) { const h2 = buscar(fq + " " + memo.topico.t + " " + memo.topico.k).filter(okKb); if (h2[0] && h2[0].x !== memo.topico) hits = h2; else if (h2[0]) hits = h2; }
    const forte = hits[0] && hits[0].raw >= 2.2 && hits[0].cov >= 0.3;
    if (forte && (!best || hits[0].cov >= 0.45)) return kbAnswer(hits[0].x) + brandTip;
    if (best) { memo.topico = null; return best.answer(r, fq) + brandTip; }
    if (hits[0] && hits[0].raw >= 1.5) return kbAnswer(hits[0].x) + brandTip;
    const t = findType(fq);
    if (t) return explainType(t);
    if (brandTip) return brandTip + (r ? verdictLine(r) : "");
    if (hits[0]) return "<p>Não tenho certeza do que você quis dizer. Talvez seja um destes assuntos:</p>" + chips(hits.slice(0, 4).map(h => h.x.id));
    return "<p>Não entendi bem. Sou a Lumi, uma IA local especializada em golpes e segurança digital (não converso sobre outros assuntos). Você também pode <b>colar um link</b> ou <b>o texto de um e-mail</b> aqui. Tente uma destas:</p>" + ul(["Posso clicar no link?", "Por que deu esse resultado?", "Como denuncio?", "Já cliquei, e agora?", "O que é BEC?", "O remetente é confiável?"]);
  }

  /* --------------------------- Ollama (opcional) --------------------------- */
  const OLLAMA = ["http://127.0.0.1:11434", "http://localhost:11434"];
  let ollamaBase = null;
  // Só procura o Ollama quando o ISCA está aberto no próprio PC (Abrir ISCA.bat, arquivo local).
  // No site publicado, o Chrome pediria permissão de "acessar apps e dispositivos da rede local" a cada visita.
  const loc = typeof location !== "undefined" ? location : { protocol: "", hostname: "" };
  const localOrigem = loc.protocol === "file:" || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(loc.hostname);
  async function probeOllama() {
    if (!localOrigem) return [];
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

  K.chat = { localAnswer, respImagem, probeOllama, ollamaAnswer, mdLite, _agora: null, _normalizar: q => corrigir(normalizar(q)) };
})();
