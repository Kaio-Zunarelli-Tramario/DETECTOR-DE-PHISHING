/* =====================================================================
   ISCA — service worker da extensão (Manifest V3)
   O que sai deste computador pela extensão, para onde e quando (lista completa):
   1) raw.githubusercontent.com (lista pública de golpes, OpenPhish): SOZINHO, ao instalar, ao abrir o navegador
      se a lista tiver mais de 24 h, e uma vez por dia. É só um download: não vai nenhum link nem dado do e-mail.
   2) rdap.registro.br (.br) ou rdap.org (os demais): SÓ quando você clica em "Consultar idade do domínio".
      Vai só o nome do domínio (ex.: golpe.xyz). O rdap.org repassa a pergunta ao registro responsável por ele.
   3) s0.wp.com (WordPress mShots, foto da página): SÓ depois que você confirma na aba da prévia (previa.js).
      Vai só "https://site/caminho", sem senha, porta, "?" nem "#"; caminho com dado pessoal fica de fora.
   4) browserling.com (navegador isolado): SÓ se você clicar no botão dele, na aba da prévia, depois de um aviso.
      Vai o mesmo endereço do item 3.
   Como em qualquer acesso à internet, esses serviços veem o endereço IP da sua conexão. Não vão cookies nos itens 1 e 2.
   O texto, o assunto e o remetente do e-mail nunca saem.
   ===================================================================== */
const LISTA_URL = "https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt";
const DIA = 24 * 60 * 60 * 1000;
// Guardado há menos de 24 h. Data no futuro (relógio que estava adiantado) não vale: senão o registro nunca venceria
const recente = em => Number.isFinite(em) && em <= Date.now() && Date.now() - em < DIA;
const LISTA = { bytes: 5 * 1024 * 1024, max: 50000, min: 100, letras: 2000 };

// Baixa um texto. O limite de tempo vale até o fim do corpo (não só do cabeçalho) e a leitura para no máximo de bytes.
async function baixar(url, ms, maxBytes) {
  const ctl = new AbortController(); let t, leitor = null;
  const prazo = new Promise((_, nao) => { t = setTimeout(() => { ctl.abort(); nao(Object.assign(new Error("tempo esgotado"), { name: "AbortError" })); }, ms); });
  const ler = async () => {
    const r = await fetch(url, { credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", signal: ctl.signal });
    let texto = "", total = 0;
    if (r.ok && r.body) {
      leitor = r.body.getReader(); const dec = new TextDecoder();
      for (;;) {
        const { done, value } = await leitor.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) throw new Error("resposta grande demais");
        texto += dec.decode(value, { stream: true });
      }
      texto += dec.decode();
    }
    return { ok: r.ok, status: r.status, url: r.url || url, texto };
  };
  const tarefa = ler(); tarefa.catch(() => {}); // se o prazo vencer antes, este erro já foi tratado
  try { return await Promise.race([tarefa, prazo]); }
  catch (e) { ctl.abort(); if (leitor) leitor.cancel().catch(() => {}); throw e; }
  finally { clearTimeout(t); }
}

/* ------------------------- 1) Lista pública de golpes ------------------------- */
async function atualizarLista() {
  try {
    const r = await baixar(LISTA_URL, 15000, LISTA.bytes);
    if (!r.ok) throw new Error("HTTP " + r.status);
    const urls = [...new Set(r.texto.split(/\r?\n/).map(s => s.trim()).filter(s => s.length <= LISTA.letras && /^https?:\/\/\S+$/i.test(s)))].slice(0, LISTA.max);
    // Lista curta demais é sinal de defeito ou de troca maldosa: fica a anterior
    if (urls.length < LISTA.min) throw new Error("lista com só " + urls.length + " endereços");
    // Queda grande de um dia para o outro também: só vale se a anterior já for velha (7 dias)
    const { ameacas: antes } = await chrome.storage.local.get("ameacas"), idade = Date.now() - ((antes && antes.em) || 0);
    if (antes && Array.isArray(antes.urls) && urls.length < antes.urls.length / 2 && idade >= 0 && idade < 7 * DIA) throw new Error("a lista encolheu demais");
    await chrome.storage.local.set({ ameacas: { urls, fonte: "OpenPhish", em: Date.now() } });
  } catch (e) {
    // Sem internet, fonte fora do ar ou lista estranha: fica a última lista baixada; tenta de novo no próximo alarme
    await chrome.storage.local.set({ ameacasErro: { msg: String(e && e.message || e), em: Date.now() } }).catch(() => {}); // disco cheio
  }
}
chrome.runtime.onInstalled.addListener(() => { chrome.alarms.create("lista", { periodInMinutes: 24 * 60 }); atualizarLista(); });
chrome.runtime.onStartup.addListener(async () => {
  limparIdades().catch(() => {});
  const { ameacas } = await chrome.storage.local.get("ameacas");
  if (!(await chrome.alarms.get("lista"))) chrome.alarms.create("lista", { periodInMinutes: 24 * 60 }); // o navegador pode perder o alarme
  if (!ameacas || !recente(ameacas.em)) atualizarLista();
});
chrome.alarms.onAlarm.addListener(a => { if (a.name === "lista") { limparIdades().catch(() => {}); atualizarLista(); } });

/* ------------------------- 2) Idade do domínio (RDAP, só com clique) ------------------------- */
const DOMINIO_OK = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{2,59})$/;
// Apaga as consultas com mais de 24 h: não fica histórico dos domínios que você conferiu.
// Roda no alarme diário, ao abrir o navegador e a cada consulta; por isso nada passa de 48 h com o navegador aberto.
async function limparIdades() {
  const tudo = await chrome.storage.local.get(null);
  const velhas = Object.keys(tudo).filter(k => k.startsWith("rdap:") && !(tudo[k] && recente(tudo[k].em)));
  if (velhas.length) await chrome.storage.local.remove(velhas);
}
async function idadeDominio(dominio) {
  limparIdades().catch(() => {});
  dominio = String(dominio || "").toLowerCase().trim();
  if (!DOMINIO_OK.test(dominio)) return { erro: "Domínio inválido." };
  const chave = "rdap:" + dominio;
  const salvo = (await chrome.storage.local.get(chave))[chave];
  if (salvo && recente(salvo.em)) return Object.assign({ cache: true }, salvo);
  const url = /\.br$/.test(dominio) ? "https://rdap.registro.br/domain/" + dominio : "https://rdap.org/domain/" + dominio;
  try {
    const r = await baixar(url, 3000, 1024 * 1024);
    if (r.status === 404) { const res = { naoExiste: true, em: Date.now(), fonte: new URL(r.url).hostname }; await chrome.storage.local.set({ [chave]: res }); return res; }
    if (!r.ok) return { erro: "O serviço de registro não respondeu (HTTP " + r.status + ")." };
    const d = JSON.parse(r.texto);
    // A resposta tem de ser do domínio perguntado: a data de outro site faria um domínio de ontem parecer antigo
    if (String(d && d.ldhName || "").toLowerCase().replace(/\.$/, "") !== dominio) return { erro: "Não consegui conferir: a resposta não é sobre este domínio." };
    const ev = (Array.isArray(d && d.events) ? d.events : []).find(e => e && e.eventAction === "registration");
    // Data impossível (texto solto, ano 1, futuro) não pode virar "existe desde…"
    const criado = ev && typeof ev.eventDate === "string" && /^\d{4}-\d\d-\d\d(?:T[\d:.]{4,20}(?:Z|[+-]\d\d:?\d\d)?)?$/.test(ev.eventDate) ? Date.parse(ev.eventDate) : NaN;
    if (!(criado >= Date.UTC(1985, 0, 1) && criado <= Date.now() + DIA)) return { erro: "O registro não informa a data de criação deste domínio." };
    const res = { criado: ev.eventDate, em: Date.now(), fonte: new URL(r.url).hostname };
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
