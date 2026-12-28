/* ISCA · Modo "explica pra minha avó"
   Depois de uma análise, mostra o resultado em três frases curtas, com letra grande,
   e pode ler em voz alta. Lê com as vozes do próprio aparelho. As vozes online do navegador falam
   pela internet: só entram se a pessoa escolher, com aviso, e só as três frases do ISCA vão para
   o serviço de voz. A mensagem analisada nunca sai. */
(function (K) {
  "use strict";
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // O que o golpe quer, dito do jeito mais simples (mesma ordem de prioridade do mapa do ataque)
  const QUER = [
    [["sextortion", "extortion_password"], "Alguém faz ameaça para você pagar. Quase sempre é mentira."],
    [["credentials", "mfa", "credential_harvest", "login_terceiro", "hosted_login"], "Eles querem a sua senha ou o código que chega no seu celular."],
    [["bec", "ceo_fraud"], "Alguém finge ser o seu chefe para você mandar dinheiro escondido."],
    [["familiar_emergencia", "emotional"], "Alguém finge ser da família, com pressa, para você mandar um Pix."],
    [["bec", "pay_first", "job_fee", "loan_fee", "money_gift", "sinal_pix", "conta_pix", "pix_terceiro", "bank_change", "pix_key", "financial", "advance_fee", "boleto"], "Eles querem que você mande dinheiro: Pix, boleto ou transferência."],
    [["card", "card_data", "maquininha"], "Eles querem os números do seu cartão."],
    [["personal_data"], "Eles querem os seus dados, como CPF e endereço."],
    [["money_multiplier", "money_return", "get_rich", "crypto", "easy_job", "money_salary"], "Eles prometem dinheiro fácil. Dinheiro fácil assim não existe."],
    [["attachment", "risky_file", "install"], "Eles querem que você abra um arquivo ou instale um aplicativo."],
    [["callback", "voice_ht"], "Eles querem que você ligue para um número deles."]
  ];

  const CONFIRME = "Não use o telefone nem o link da mensagem. Ligue para o número do verso do cartão ou abra o app. Na dúvida, não faça nada.";
  function frases(r) {
    if (!r) return null;
    const naoLeuTudo = !!((r.meta && r.meta.incompleto) || []).length;
    const p = r.percent, ids = new Set((r.signals || []).map(s => s.id));
    const imp = (r.impersonated || [])[0];
    const quer = r.meta && r.meta.numeroNovo ? QUER[3][1] : (QUER.find(([lista]) => lista.some(id => ids.has(id))) || [])[1];
    const pressa = (r.signals || []).some(s => /urg|prazo|bloque|expira|hoje/i.test(s.id + " " + s.label));
    let um, dois, tres, tom;
    if (p >= 50) {
      tom = "golpe"; um = p >= 75 ? "Isso é golpe. Não mexa nessa mensagem." : "Tem muita cara de golpe. Não mexa nessa mensagem.";
      dois = imp ? `Alguém está fingindo ser ${imp.name}. ${quer || "Eles querem enganar você."}` : (quer || "A mensagem tenta enganar você.");
      if (pressa) dois += " E apressam você para você não ter tempo de pensar.";
      tres = "Não clique, não responda e não faça Pix. Se ficar na dúvida, pergunte a alguém da família" + (imp ? ` ou ligue para ${imp.name} pelo número que você já conhece.` : ".");
    } else if (p >= 25) {
      tom = "duvida"; um = "Pode ser golpe. Vamos com cuidado.";
      dois = quer ? quer.replace(/^Eles querem/, "A mensagem pede") : "Tem coisas estranhas nessa mensagem.";
      tres = CONFIRME;
    } else if (naoLeuTudo) {
      tom = "duvida"; um = "Não consegui ler tudo. Vamos com cuidado.";
      dois = "Uma parte da mensagem ficou de fora, então não sei dizer se ela é segura.";
      tres = CONFIRME;
    } else if (r.meta && (r.meta.linkEscondido || r.meta.linkTalvez)) {
      tom = "duvida"; um = "O texto parece normal.";
      dois = r.meta.linkEscondido ? "Mas a mensagem tem um botão, e eu ainda não sei para onde ele leva." : "Mas, se ela tiver um botão ou link, eu ainda não sei para onde ele leva.";
      tres = "Não toque nele. Abra o app ou o site oficial você mesmo, ou peça ajuda a alguém da família.";
    } else if (r.meta && r.meta.numeroNovo) {
      tom = "duvida"; um = "Pode ser verdade, mas vamos com cuidado.";
      dois = "Golpista também manda mensagem dizendo que trocou de número.";
      tres = "Antes de responder, ligue para o número antigo da pessoa e ouça a voz dela.";
    } else {
      tom = "ok"; um = "Parece uma mensagem normal.";
      dois = ids.size ? "Não achei sinal forte de golpe nela." : "Não achei sinais de golpe nela.";
      tres = "Mesmo assim: se um dia pedirem senha, código ou Pix com pressa, desconfie e pergunte a alguém.";
    }
    return { tom, pct: p, frases: [um, dois, tres] };
  }

  // ---------- Voz: só vozes do próprio aparelho ----------
  const temVoz = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function";
  // As vozes do aparelho vêm primeiro e são as únicas usadas sozinhas. As online (Edge, Chrome) falam pela internet:
  // só tocam se a pessoa escolher uma, depois do aviso. Mesmo assim, só as 3 frases do ISCA vão para o serviço de voz,
  // nunca a mensagem analisada (as frases não copiam o texto do e-mail).
  const GOSTO = [/thalita/i, /francisca/i, /natural|neural/i, /luciana/i, /maria/i, /joana|fernanda|vit[oó]ria|camila|leticia|helo[ií]sa/i];
  // Em inglês e espanhol, a voz é do idioma da tela: as três frases são lidas já traduzidas
  const T = t => (K.i18n && K.i18n.frase ? K.i18n.frase(t) : t);
  const idioma = () => (K.i18n && K.i18n.completo && K.i18n.completo() ? K.i18n.idioma() : "pt");
  const DE_CASA = { pt: /^pt-BR/i, en: /^en-US/i, es: /^es-(MX|US|419|CO|AR|CL|PE)/i }, FALA = { pt: /^pt/i, en: /^en/i, es: /^es/i };
  const nota = v => { const i = GOSTO.findIndex(re => re.test(v.name)); return (i < 0 ? 50 : i) + (DE_CASA[idioma()].test(v.lang) ? 0 : 100); };
  const online = v => v.localService === false || /online/i.test(v.name);
  function vozes() {
    if (!temVoz()) return [];
    return speechSynthesis.getVoices().filter(v => FALA[idioma()].test(v.lang)).sort((a, b) => online(a) - online(b) || nota(a) - nota(b));
  }
  let escolhida = ""; // só enquanto a página está aberta (nada é salvo)
  function vozLocal() { const vs = vozes(); return vs.find(v => v.name === escolhida) || vs.find(v => !online(v)) || null; }
  const nomeCurto = v => v.name.replace(/^Microsoft\s+|^Google\s+/i, "").replace(/\s*-\s*(Portuguese|English|Spanish).*$/i, "").replace(/\s*Online\s*/i, " ").replace(/\s*\((Natural)\)\s*/i, " natural ").replace(/\s*\(.*\)\s*$/, "").trim() + (online(v) ? " (online)" : "");
  // Fala frase por frase (o Chrome corta falas longas, principalmente nas vozes online).
  // Cada fala tem um número: ao trocar de voz ou parar, os avisos da fala antiga são ignorados.
  let falaAtual = 0;
  function falar(frasesOuTexto, fim) {
    if (!temVoz()) return false;
    const v = vozLocal();
    if (!v) return false;
    const minha = ++falaAtual, partes = [].concat(frasesOuTexto).filter(Boolean);
    speechSynthesis.cancel();
    let k = 0;
    const proxima = () => {
      if (minha !== falaAtual) return;
      if (k >= partes.length) { fim && fim(); return; }
      const u = new SpeechSynthesisUtterance(partes[k++]);
      u.voice = v; u.lang = v.lang; u.rate = online(v) ? 1 : 0.92; u.pitch = 1;
      u.onend = proxima;
      u.onerror = e => { if (minha !== falaAtual) return; if (e && e.error === "interrupted") return; proxima(); };
      speechSynthesis.speak(u);
    };
    // o Chrome às vezes ignora um speak() logo depois de cancel(): espera um instante
    setTimeout(() => { if (minha === falaAtual) { speechSynthesis.resume(); proxima(); } }, 120);
    return true;
  }
  const parar = () => { falaAtual++; if (temVoz()) speechSynthesis.cancel(); };

  // ---------- Janela ----------
  function abrir(r) {
    const d = frases(r); if (!d) return;
    const lidas = () => d.frases.map(T); // o que a voz fala: a mesma frase que está na tela
    fechar();
    const el = document.createElement("div");
    el.id = "vovo"; el.className = "vovo-bg"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-labelledby", "vovo-t");
    const ic = { golpe: "shield-x", duvida: "shield-alert", ok: "shield-check" }[d.tom];
    el.innerHTML = `
      <div class="vovo vovo-${d.tom}">
        <button class="vovo-x" type="button" aria-label="Fechar"><i data-lucide="x" class="i"></i></button>
        <div class="vovo-topo"><i data-lucide="${ic}" class="i"></i><h2 id="vovo-t">${esc(d.frases[0])}</h2></div>
        <p class="vovo-f">${esc(d.frases[1])}</p>
        <p class="vovo-f vovo-faca">${esc(d.frases[2])}</p>
        <div class="vovo-acoes">
          <button class="btn primary vovo-ouvir" type="button"><i data-lucide="volume-2" class="i"></i><span>Ouvir em voz alta</span></button>
          <button class="btn vovo-fechar" type="button">Entendi</button>
          <label class="vovo-voz" hidden>Voz <select></select></label>
        </div>
        <p class="vovo-online" hidden>Voz online: o texto destas três frases sai do computador pelo serviço de voz do navegador. A mensagem que você analisou não vai junto. Toque em Ouvir se concordar.</p>
        <p class="vovo-nota" hidden>Este aparelho não tem voz em português instalada. Dá para instalar nas configurações de fala do sistema.<span class="vovo-tem-online" hidden> Se preferir, escolha uma voz online ali em cima.</span></p>
      </div>`;
    document.body.appendChild(el);
    if (window.lucide) window.lucide.createIcons();
    const ouvir = el.querySelector(".vovo-ouvir"), rot = ouvir.querySelector("span");
    let falando = false;
    const pronto = () => { falando = false; rot.textContent = "Ouvir em voz alta"; };
    ouvir.addEventListener("click", () => {
      if (falando) { parar(); pronto(); return; }
      const ok = falar(lidas(), pronto);
      if (!ok) { el.querySelector(".vovo-nota").hidden = false; ouvir.disabled = true; return; }
      falando = true; rot.textContent = "Parar";
    });
    // Escolher a voz, quando o aparelho tem mais de uma em português
    const lbl = el.querySelector(".vovo-voz"), sel = lbl.querySelector("select");
    const montarVozes = () => {
      const vs = vozes(), atual = vozLocal(); lbl.hidden = !vs.length || (vs.length < 2 && !!atual);
      sel.innerHTML = (atual ? "" : `<option value="" selected>Escolha uma voz</option>`) + vs.map(v => `<option value="${esc(v.name)}"${atual && v.name === atual.name ? " selected" : ""}>${esc(nomeCurto(v))}</option>`).join("");
      el.querySelector(".vovo-online").hidden = !(atual && online(atual));
      // Sem voz no aparelho: avisa e espera a pessoa escolher; nunca lê sozinho por uma voz online
      ouvir.disabled = !atual; el.querySelector(".vovo-nota").hidden = !!atual; el.querySelector(".vovo-tem-online").hidden = !vs.length;
    };
    montarVozes();
    if (temVoz()) speechSynthesis.onvoiceschanged = montarVozes;
    // Trocar para uma voz do aparelho lê de novo a explicação inteira. A online espera o clique em Ouvir, para dar tempo de ler o aviso
    sel.addEventListener("change", () => {
      escolhida = sel.value; parar(); pronto(); montarVozes();
      const v = vozLocal();
      if (v && !online(v) && falar(lidas(), pronto)) { falando = true; rot.textContent = "Parar"; }
    });
    el.addEventListener("click", e => { if (e.target === el || e.target.closest(".vovo-x, .vovo-fechar")) fechar(); });
    el.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });
    // O resto da página fica parado enquanto a janela está aberta; ao fechar, o foco volta para onde estava
    const volta = document.activeElement, fora = [...document.body.children].filter(x => x !== el && !x.inert && x.id !== "toast");
    fora.forEach(x => { x.inert = true; });
    aberta = { el, fora, volta };
    (ouvir.disabled ? el.querySelector(".vovo-fechar") : ouvir).focus();
  }
  let aberta = null;
  function fechar() {
    parar(); if (!aberta) return;
    const { el, fora, volta } = aberta; aberta = null;
    el.remove(); fora.forEach(x => { x.inert = false; });
    const b = volta && volta.isConnected && volta !== document.body ? volta : $("btn-vovo"); if (b) b.focus();
  }
  // As vozes chegam depois do carregamento em alguns navegadores
  if (temVoz()) speechSynthesis.onvoiceschanged = () => {};

  K.vovo = { frases, abrir, fechar, vozLocal, vozes, nomeCurto };
})(typeof window !== "undefined" ? (window.ISCA = window.ISCA || {}) : (globalThis.ISCA = globalThis.ISCA || {}));
