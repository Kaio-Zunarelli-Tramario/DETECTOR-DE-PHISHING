/* ISCA — prévia do link (aba da extensão).
   O link chega pelo "#" do endereço desta página (não passa pela rede). Só depois do clique em "Mostrar a prévia",
   o endereço (sem "?" e "#") vai para o WordPress mShots, que abre o site no servidor DELE e devolve uma foto. */
(function () {
  const caixa = document.getElementById("caixa");
  let alvo = ""; try { alvo = decodeURIComponent(location.hash.slice(1)); } catch { alvo = ""; }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let limpo = "";
  try { const x = new URL(/^https?:\/\//i.test(alvo) ? alvo : "http://" + alvo); if (!/^https?:$/.test(x.protocol)) throw 0; x.search = ""; x.hash = ""; limpo = x.toString(); } catch { limpo = ""; }
  if (!limpo) { caixa.innerHTML = `<div class="erro">Não recebi um link válido para mostrar.</div>`; return; }
  caixa.innerHTML = `<div class="aviso"><b>Antes de continuar:</b> a prévia é feita pelo WordPress mShots, um serviço de fora. Ele abre o link no servidor dele e devolve só uma foto da página. Nada é aberto no seu computador e o ISCA envia apenas este endereço:
    <code>${esc(limpo)}</code><span class="faint">O que vinha depois do “?” ou do “#” fica de fora, porque às vezes leva dados seus.</span>
    <p style="margin-top:12px"><button id="sim">Mostrar a prévia</button><button class="ghost" id="nao">Fechar</button></p></div>`;
  document.getElementById("nao").onclick = () => window.close();
  document.getElementById("sim").onclick = () => {
    caixa.innerHTML = `<p>Endereço: <code>${esc(limpo)}</code></p><div class="carrega" aria-live="polite">Tirando a foto da página no servidor do serviço… pode levar alguns segundos.</div>`;
    const base = "https://s0.wp.com/mshots/v1/" + encodeURIComponent(limpo) + "?w=1280&h=960";
    let tent = 0;
    const tentar = () => {
      const im = new Image(); im.referrerPolicy = "no-referrer"; im.alt = "Foto da página " + limpo;
      im.onload = () => {
        if (im.naturalWidth < 1000 && ++tent < 12) { setTimeout(tentar, 2500); return; }
        const c = caixa.querySelector(".carrega");
        if (im.naturalWidth < 1000) { c.outerHTML = `<div class="erro">O serviço não conseguiu fotografar a página (pode estar fora do ar ou bloqueando robôs). Isso não diz se o link é seguro.</div>`; return; }
        c.outerHTML = `<p class="faint">Foto tirada agora pelo serviço de prévia. Se ela mostra login de banco, de e-mail ou pedido de Pix num site que não é o oficial, é golpe. Não abra o link para conferir.</p>`;
        caixa.appendChild(im);
      };
      im.onerror = () => { const c = caixa.querySelector(".carrega"); if (c) c.outerHTML = `<div class="erro">Não foi possível carregar a prévia. Confira sua internet.</div>`; };
      im.src = base + (tent ? "&t=" + tent : "");
    };
    tentar();
  };
})();
