/* =====================================================================
   ISCA — service worker da extensão (Manifest V3)
   Só duas coisas usam a internet, e nenhuma envia dado seu:
   1) Lista pública de golpes (OpenPhish): BAIXADA a cada 24 h e guardada aqui.
      A conferência dos links acontece no seu computador; nenhum link sai daqui.
   2) Idade do domínio (RDAP): SÓ quando você clica em "Consultar idade do domínio".
      Vai apenas o nome do domínio (ex.: golpe.xyz), sem cookies (credentials: "omit").
   3) Prévia de um link: SÓ quando você pede, numa aba da extensão, e só depois de confirmar lá.
   Nada do e-mail (texto, remetente, links) é enviado por conta própria.
   ===================================================================== */
const LISTA_URL = "https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt";
const DIA = 24 * 60 * 60 * 1000;

async function buscar(url, ms) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
  try { return await fetch(url, { credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", signal: ctl.signal }); }
  finally { clearTimeout(t); }
}

/* ------------------------- 1) Lista pública de golpes ------------------------- */
async function atualizarLista() {
  try {
    const r = await buscar(LISTA_URL, 15000);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const urls = (await r.text()).split(/\r?\n/).map(s => s.trim()).filter(s => /^https?:\/\/\S+$/i.test(s)).slice(0, 20000);
    if (!urls.length) throw new Error("lista vazia");
    await chrome.storage.local.set({ ameacas: { urls, fonte: "OpenPhish", em: Date.now() } });
  } catch (e) {
    // Sem internet ou fonte fora do ar: fica a última lista baixada; tenta de novo no próximo alarme
    await chrome.storage.local.set({ ameacasErro: { msg: String(e && e.message || e), em: Date.now() } });
  }
}
chrome.runtime.onInstalled.addListener(() => { chrome.alarms.create("lista", { periodInMinutes: 24 * 60 }); atualizarLista(); });
chrome.runtime.onStartup.addListener(async () => {
  const { ameacas } = await chrome.storage.local.get("ameacas");
  if (!ameacas || Date.now() - ameacas.em > DIA) atualizarLista();
});
chrome.alarms.onAlarm.addListener(a => { if (a.name === "lista") atualizarLista(); });

/* ------------------------- 2) Idade do domínio (RDAP, só com clique) ------------------------- */
const DOMINIO_OK = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;
// Apaga as consultas vencidas: não fica histórico dos domínios que você conferiu
async function limparIdades() {
  const tudo = await chrome.storage.local.get(null);
  const velhas = Object.keys(tudo).filter(k => k.startsWith("rdap:") && !(tudo[k] && Date.now() - tudo[k].em < DIA));
  if (velhas.length) await chrome.storage.local.remove(velhas);
}
async function idadeDominio(dominio) {
  limparIdades().catch(() => {});
  dominio = String(dominio || "").toLowerCase().trim();
  if (!DOMINIO_OK.test(dominio)) return { erro: "Domínio inválido." };
  const chave = "rdap:" + dominio;
  const salvo = (await chrome.storage.local.get(chave))[chave];
  if (salvo && Date.now() - salvo.em < DIA) return Object.assign({ cache: true }, salvo);
  const url = /\.br$/.test(dominio) ? "https://rdap.registro.br/domain/" + dominio : "https://rdap.org/domain/" + dominio;
  try {
    const r = await buscar(url, 3000);
    if (r.status === 404) { const res = { naoExiste: true, em: Date.now(), fonte: new URL(r.url || url).hostname }; await chrome.storage.local.set({ [chave]: res }); return res; }
    if (!r.ok) return { erro: "O serviço de registro não respondeu (HTTP " + r.status + ")." };
    const d = await r.json();
    const ev = (d.events || []).find(e => e.eventAction === "registration");
    if (!ev || !ev.eventDate) return { erro: "O registro não informa a data de criação deste domínio." };
    const res = { criado: ev.eventDate, em: Date.now(), fonte: new URL(r.url || url).hostname };
    await chrome.storage.local.set({ [chave]: res });
    return res;
  } catch (e) {
    return { erro: e && e.name === "AbortError" ? "Sem resposta em 3 segundos (sem internet?)." : "Não foi possível consultar agora (sem internet?)." };
  }
}
chrome.runtime.onMessage.addListener((msg, _sender, responder) => {
  if (msg && msg.tipo === "idade") { idadeDominio(msg.dominio).then(responder); return true; }
  // 3) Prévia do link: abre uma aba da própria extensão (previa.html). O link vai no "#", que não sai do computador;
  //    a página só chama o serviço de prévia depois que você clica em "Mostrar a prévia" lá.
  if (msg && msg.tipo === "previa" && /^https?:\/\//i.test(String(msg.url || ""))) { chrome.tabs.create({ url: chrome.runtime.getURL("previa.html") + "#" + encodeURIComponent(msg.url) }); return false; }
  return false;
});
