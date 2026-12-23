/* ISCA · Modo "explica pra minha avó"
   Depois de uma análise, mostra o resultado em três frases curtas, com letra grande,
   e pode ler em voz alta. Lê com as vozes do aparelho; no Edge também aparecem as vozes
   naturais da Microsoft (Thalita, Francisca), que falam pela internet: nesse caso só as três
   frases do ISCA vão para o serviço de voz, e a janela avisa. A mensagem analisada nunca sai. */
(function (K) {
  "use strict";
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // O que o golpe quer, dito do jeito mais simples (mesma ordem de prioridade do mapa do ataque)
  const QUER = [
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

  function frases(r) {
    if (!r) return null;
    const p = r.percent, ids = new Set((r.signals || []).map(s => s.id));
    const imp = (r.impersonated || [])[0];
    const quer = (QUER.find(([lista]) => lista.some(id => ids.has(id))) || [])[1];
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
      tres = "Antes de fazer qualquer coisa, confirme com quem mandou por outro caminho, como uma ligação. Na dúvida, não faça nada.";
    } else {
      tom = "ok"; um = "Parece uma mensagem normal.";
      dois = "Não achei sinais de golpe nela.";
      tres = "Mesmo assim: se um dia pedirem senha, código ou Pix com pressa, desconfie e pergunte a alguém.";
    }
    return { tom, pct: p, frases: [um, dois, tres] };
  }

  // ---------- Voz: só vozes do próprio aparelho ----------
  const temVoz = () => typeof window !== "undefined" && "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function";
  // Preferência: Thalita e as outras vozes "Natural" da Microsoft (soam humanas), depois Francisca, Maria e as demais.
  // As vozes "Online (Natural)" existem no Edge e falam pela internet: só as 3 frases do ISCA vão para o serviço de voz,
  // nunca a mensagem analisada (as frases não copiam o texto do e-mail). As vozes locais continuam disponíveis.
  const GOSTO = [/thalita/i, /francisca/i, /natural|neural/i, /luciana/i, /maria/i, /joana|fernanda|vit[oó]ria|camila|leticia|helo[ií]sa/i];
  const nota = v => { const i = GOSTO.findIndex(re => re.test(v.name)); return (i < 0 ? 50 : i) + (/^pt-BR/i.test(v.lang) ? 0 : 100); };
  const online = v => v.localService === false || /online/i.test(v.name);
  function vozes() {
    if (!temVoz()) return [];
    return speechSynthesis.getVoices().filter(v => /^pt/i.test(v.lang)).sort((a, b) => nota(a) - nota(b));
  }
  let escolhida = ""; // só enquanto a página está aberta (nada é salvo)
  function vozLocal() { const vs = vozes(); return vs.find(v => v.name === escolhida) || vs[0] || null; }
  const nomeCurto = v => v.name.replace(/^Microsoft\s+|^Google\s+/i, "").replace(/\s*-\s*Portuguese.*$/i, "").replace(/\s*Online\s*/i, " ").replace(/\s*\((Natural)\)\s*/i, " natural ").replace(/\s*\(.*\)\s*$/, "").trim() + (online(v) ? " (online)" : "");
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
        <p class="vovo-online" hidden>Voz natural da Microsoft: só estas três frases vão para o serviço de voz; a sua mensagem não sai do computador.</p>
        <p class="vovo-nota" hidden>Este aparelho não tem voz em português instalada. Dá para instalar nas configurações de fala do sistema.</p>
      </div>`;
    document.body.appendChild(el);
    if (window.lucide) window.lucide.createIcons();
    const ouvir = el.querySelector(".vovo-ouvir"), rot = ouvir.querySelector("span");
    let falando = false;
    const pronto = () => { falando = false; rot.textContent = "Ouvir em voz alta"; };
    ouvir.addEventListener("click", () => {
      if (falando) { parar(); pronto(); return; }
      const ok = falar(d.frases, pronto);
      if (!ok) { el.querySelector(".vovo-nota").hidden = false; ouvir.disabled = true; return; }
      falando = true; rot.textContent = "Parar";
    });
    if (!temVoz()) { ouvir.disabled = true; el.querySelector(".vovo-nota").hidden = false; }
    // Escolher a voz, quando o aparelho tem mais de uma em português
    const lbl = el.querySelector(".vovo-voz"), sel = lbl.querySelector("select");
    const montarVozes = () => {
      const vs = vozes(); lbl.hidden = vs.length < 2; const atual = vozLocal();
      sel.innerHTML = vs.map(v => `<option value="${esc(v.name)}"${atual && v.name === atual.name ? " selected" : ""}>${esc(nomeCurto(v))}</option>`).join("");
      el.querySelector(".vovo-online").hidden = !(atual && online(atual));
    };
    montarVozes();
    if (temVoz()) speechSynthesis.onvoiceschanged = montarVozes;
    // Trocar a voz lê de novo a explicação inteira, já com a voz nova
    sel.addEventListener("change", () => {
      escolhida = sel.value; parar();
      const v = vozLocal(); el.querySelector(".vovo-online").hidden = !(v && online(v));
      if (falar(d.frases, pronto)) { falando = true; rot.textContent = "Parar"; }
    });
    el.addEventListener("click", e => { if (e.target === el || e.target.closest(".vovo-x, .vovo-fechar")) fechar(); });
    el.addEventListener("keydown", e => { if (e.key === "Escape") fechar(); });
    el.querySelector(".vovo-ouvir").focus();
  }
  function fechar() { parar(); const el = $("vovo"); if (el) { el.remove(); const b = $("btn-vovo"); if (b) b.focus(); } }
  // As vozes chegam depois do carregamento em alguns navegadores
  if (temVoz()) speechSynthesis.onvoiceschanged = () => {};

  K.vovo = { frases, abrir, fechar, vozLocal, vozes, nomeCurto };
})(typeof window !== "undefined" ? (window.ISCA = window.ISCA || {}) : (globalThis.ISCA = globalThis.ISCA || {}));
