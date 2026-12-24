/* ISCA — prévia do link (aba da extensão).
   O link chega pelo "#" do endereço desta página (não passa pela rede). Só depois do clique em "Mostrar a prévia",
   o endereço (sem "?" e "#") vai para o WordPress mShots, que abre o site no servidor DELE e devolve uma foto.
   Daqui dá para trocar computador/celular, fotografar outra página do MESMO site e, com outro aviso,
   abrir o site num navegador isolado (Browserling) para clicar nos botões sem a página rodar neste computador. */
(function () {
  const caixa = document.getElementById("caixa");
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Só "https://site/caminho" sai daqui: sem usuário e senha, porta, "?" nem "#". Se o caminho tiver e-mail, CPF ou um
  // código longo, vai só o site. Endereço da rede da casa ou da empresa é recusado. (Mesma regra e mesmo teste do site.)
  const redeInterna = h => {
    if (/^\[/.test(h) || !h.includes(".") || /\.(?:local|localhost|localdomain|internal|intranet|lan|home|corp|arpa)$/.test(h)) return true;
    const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h); if (!m) return false;
    const a = +m[1], b = +m[2];
    return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19));
  };
  const limpar = u => {
    try {
      const x = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u : "http://" + u), h = x.hostname.replace(/\.$/, "").toLowerCase();
      if (!/^https?:$/.test(x.protocol) || !h || redeInterna(h)) return "";
      // Nome do site com CPF, CNPJ ou telefone dentro: não dá para tirar só essa parte, então não sai
      if (/(?:\d[-.]?){11,}/.test(h) && !/^\d+(?:\.\d+){3}$/.test(h)) return "";
      let cam = x.pathname; try { for (let i = 0; i < 8 && /%[0-9a-f]{2}/i.test(cam); i++) cam = decodeURIComponent(cam); } catch { cam = "@"; }
      if (/%/.test(cam)) cam = "@"; // codificado vezes demais ou com defeito: não arrisca
      // Pedaço do caminho que parece código: letras e números misturados, com ou sem hífen
      const codigo = cam.split("/").some(p => { const c = p.replace(/[-_.~=]/g, ""), n = (c.match(/\d/g) || []).length; return /[a-z0-9]{20,}/i.test(p) || (c.length >= 16 && n >= 1 && /[a-z]/.test(c) && /[A-Z]/.test(c)) || (c.length >= 16 && n >= 6 && /[a-z]/i.test(c)); });
      const pessoal = /@/.test(cam) || /(?<!\d)(?:\d[-._ /()+]*){10,}\d/.test(cam) || /(?:^|\D)\d{2}\)?[\s._-]?\d{4}[\s._-]\d{4}(?!\d)/.test(cam) || codigo || /[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}/i.test(cam) || /;\s*[a-z]*(?:session|token|sid)/i.test(cam);
      return x.protocol + "//" + h + (pessoal ? "/" : x.pathname);
    } catch { return ""; }
  };
  const TELAS = { pc: { q: "?w=1280&h=960", min: 1000, nome: "Computador" }, cel: { q: "?vpw=390&vph=844&w=390&h=844", min: 380, nome: "Celular" } };
  let alvo = ""; try { alvo = decodeURIComponent(location.hash.slice(1)); } catch { alvo = ""; }
  const inicio = limpar(alvo);
  if (!inicio) { caixa.innerHTML = `<div class="erro">Não dá para mostrar este endereço: ele não é válido, é da rede da sua casa ou empresa, ou tem um dado pessoal no nome.</div>`; return; }
  caixa.innerHTML = `<div class="aviso"><b>Antes de continuar:</b> a prévia é feita pelo WordPress mShots, um serviço de fora. Ele abre o link no servidor dele e devolve só uma foto da página. Nada é aberto no seu computador e o ISCA envia apenas este endereço:
    <code>${esc(inicio)}</code><span class="faint">O que vinha depois do “?” ou do “#” fica de fora, e também o caminho quando parece ter um dado seu.</span>
    <p style="margin-top:12px"><button id="sim">Mostrar a prévia</button><button class="ghost" id="nao">Fechar</button></p></div>`;
  document.getElementById("nao").onclick = () => window.close();
  document.getElementById("sim").onclick = () => visor();

  function visor() {
    const st = { url: inicio, tela: "pc", hist: [] };
    caixa.innerHTML = `<div class="barra"><button class="ghost" id="volta" disabled title="Voltar">←</button><code id="end"></code>
        <span class="telas">${Object.entries(TELAS).map(([k, t]) => `<button class="ghost${k === "pc" ? " on" : ""}" data-tela="${k}">${t.nome}</button>`).join("")}</span></div>
      <div id="foto"></div>
      <form id="ir" class="ir" novalidate><label for="cam" class="faint">Ver outra página deste site (ex.: /login, /pagamento, ou um link que aparece na foto):</label>
        <div class="linha"><input id="cam" type="text" autocomplete="off" spellcheck="false" placeholder="/login"><button type="submit">Fotografar</button></div>
        <div class="atalhos">${["/login", "/entrar", "/cadastro", "/pagamento", "/pix", "/checkout"].map(c => `<button type="button" class="chip" data-cam="${c}">${c}</button>`).join("")}</div>
        <div id="msg" class="faint" role="status"></div></form>
      <div id="iso" class="iso"></div>`;
    const foto = document.getElementById("foto"), end = document.getElementById("end"), volta = document.getElementById("volta"), iso = document.getElementById("iso"), msg = document.getElementById("msg");
    let pedido = 0;
    const carregar = () => {
      const t = TELAS[st.tela], meu = ++pedido, base = "https://s0.wp.com/mshots/v1/" + encodeURIComponent(st.url) + t.q;
      end.textContent = st.url; volta.disabled = !st.hist.length;
      foto.className = st.tela === "cel" ? "cel" : "";
      foto.innerHTML = `<div class="carrega" aria-live="polite">Tirando a foto da página (${t.nome.toLowerCase()}) no servidor do serviço… pode levar alguns segundos.</div>`;
      let tent = 0;
      const tentar = () => {
        if (meu !== pedido) return;
        const im = new Image(); im.referrerPolicy = "no-referrer"; im.alt = "Foto da página " + st.url;
        im.onload = () => {
          if (meu !== pedido) return;
          const pronta = im.naturalWidth >= t.min && im.naturalWidth !== 400;
          if (!pronta && ++tent < 12) { setTimeout(tentar, 2500); return; }
          if (!pronta) { foto.innerHTML = `<div class="erro">O serviço não conseguiu fotografar a página (pode estar fora do ar, não existir ou bloquear robôs). Isso não diz se o link é seguro.</div>`; return; }
          im.title = "Clique para ampliar"; im.onclick = () => abrirZoom(im.src);
          foto.innerHTML = ""; foto.appendChild(im);
          foto.insertAdjacentHTML("beforeend", `<p class="faint">Foto tirada agora pelo serviço de prévia (clique para ampliar). Se ela mostra login de banco, de e-mail ou pedido de Pix num site que não é o oficial, é golpe. Não abra o link para conferir.</p>`);
        };
        im.onerror = () => { if (meu === pedido) foto.innerHTML = `<div class="erro">Não foi possível carregar a prévia. Confira sua internet.</div>`; };
        im.src = base + (tent ? "&t=" + tent : "");
      };
      tentar();
    };
    document.querySelectorAll("[data-tela]").forEach(b => b.onclick = () => {
      st.tela = b.dataset.tela; document.querySelectorAll("[data-tela]").forEach(o => o.classList.toggle("on", o === b)); carregar();
    });
    const ir = txt => {
      txt = String(txt || "").trim(); if (!txt) return;
      let nova = "";
      try { const b = new URL(st.url), x = /^https?:\/\//i.test(txt) ? new URL(txt) : new URL(txt.startsWith("/") ? txt : "/" + txt, b.origin); if (x.hostname === b.hostname) nova = limpar(x.toString()); } catch { nova = ""; }
      if (!nova) { msg.textContent = "Só dá para ver páginas deste mesmo site (" + new URL(st.url).hostname + ")."; return; }
      msg.textContent = ""; if (nova === st.url) return;
      st.hist.push(st.url); st.url = nova; document.getElementById("cam").value = ""; carregar();
    };
    document.getElementById("ir").onsubmit = e => { e.preventDefault(); ir(document.getElementById("cam").value); };
    document.querySelectorAll("[data-cam]").forEach(b => b.onclick = () => ir(b.dataset.cam));
    volta.onclick = () => { if (st.hist.length) { st.url = st.hist.pop(); carregar(); } };
    const isoBotao = () => { iso.innerHTML = `<button class="ghost" id="iso-b">Quero clicar nos botões (navegador isolado)</button>`; document.getElementById("iso-b").onclick = isoAviso; };
    const isoAviso = () => {
      iso.innerHTML = `<div class="aviso"><b>Navegador isolado:</b> o Browserling, um serviço de fora, abre o site num navegador que roda no computador DELE e mostra a tela para você numa aba nova. Lá você pode clicar nos botões e ver para onde eles levam, sem a página rodar no seu computador. Vai só este endereço:
        <code>${esc(st.url)}</code><span class="faint">Grátis: sessões de até 3 minutos e poucas por dia, contadas para cada pessoa pela conexão de internet dela. Se aparecer “Free plan limit reached” ou “Upgrade to continue”, acabou o grátis de hoje: não precisa pagar, use a foto da prévia acima e tente de novo amanhã. <b>Não digite senha, CPF, cartão ou código lá</b>, nem para “testar”: o que você digita vai para o site do golpe do mesmo jeito.</span>
        <p style="margin-top:12px"><a class="btn" href="${esc("https://www.browserling.com/browse/win10/chrome156/" + encodeURIComponent(st.url))}" target="_blank" rel="noopener noreferrer">Abrir no navegador isolado</a><button class="ghost" id="iso-nao">Cancelar</button></p></div>`;
      document.getElementById("iso-nao").onclick = isoBotao;
    };
    isoBotao(); carregar();
  }
})();

// Zoom da foto: janela por cima de tudo, com X; fecha no X, no Esc e clicando fora
function abrirZoom(src) {
  const velho = document.getElementById("zoom"); if (velho) velho.remove();
  const z = document.createElement("div"); z.id = "zoom"; z.setAttribute("role", "dialog"); z.setAttribute("aria-modal", "true");
  z.innerHTML = '<div class="zbarra"><button type="button" class="ghost" data-z="real">Tamanho real</button><button type="button" class="zx" data-z="x" aria-label="Fechar">✕</button></div><div class="zarea"><img alt="Foto da página ampliada"></div>';
  const img = z.querySelector("img"), area = z.querySelector(".zarea"), bReal = z.querySelector('[data-z="real"]');
  img.src = src; img.referrerPolicy = "no-referrer";
  const fechar = () => { z.remove(); document.removeEventListener("keydown", tecla, true); };
  const tecla = e => { if (e.key === "Escape") { e.preventDefault(); fechar(); } };
  const alterna = () => { const real = area.classList.toggle("real"); bReal.textContent = real ? "Caber na tela" : "Tamanho real"; };
  z.querySelector('[data-z="x"]').onclick = fechar; bReal.onclick = alterna;
  img.onclick = e => { e.stopPropagation(); alterna(); };
  area.onclick = e => { if (e.target === area) fechar(); };
  document.addEventListener("keydown", tecla, true);
  document.body.appendChild(z); z.querySelector('[data-z="x"]').focus();
}
