/* "Gravar rolagem": junta os pedaços certos e deixa de fora o que não se mexe (marcadores, menus).
   Uso: node tests/seg-rolagem.js   (saída 1 se algo falhar). As telas são desenhadas aqui, com traços no lugar das letras. */
const fs = require("fs"), path = require("path"), vm = require("vm");
const c = { console, Uint8Array, Uint16Array, Uint32Array, Float32Array, Math }; c.window = c; vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", "rolagem.js"), "utf8"), c);
const R = c.ISCA.rolagem, COL = R.COL; let falhas = 0;
const confere = (n, ok, x = "") => { console.log((ok ? "✓ " : "✗ ") + n + (ok || x === "" ? "" : ": " + x)); if (!ok) falhas++; };
const sorte = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
// Mensagem comprida: linhas de 14 pontos de altura, com "palavras" de larguras diferentes. Cada linha vale um tom próprio.
function mensagem(alt, larg, sem = 7, escuro = false) {
  const r = sorte(sem), m = new Uint8Array(alt * larg).fill(escuro ? 30 : 255);
  for (let y = 10; y + 12 < alt; y += 26) { if (r() < 0.15) continue; const fim = larg * (0.4 + 0.55 * r()); for (let x = 1; x < fim; x++) if (r() > 0.22) { const v = escuro ? 150 + r() * 90 : 40 + r() * 120; for (let k = 0; k < 12; k++) m[(y + k) * larg + x] = v; } }
  return m;
}
const H = 900, X0 = 22, X1 = 92, Y0 = 120, Y1 = 899, larg = X1 - X0 + 1;
function quadro(msg, rol, { marcador = 0, escuro = false, ruido = 0 } = {}) {
  const s = new Uint8Array(COL * H).fill(escuro ? 30 : 250), r = sorte(99);
  for (let y = 0; y < Y0; y++) for (let x = 0; x < COL; x++) s[y * COL + x] = 200 + (x * 7 + (y >> 4) * 13) % 40;
  for (let y = Y0; y < H; y++) for (let x = 0; x < 18; x++) s[y * COL + x] = (y % 30) < 14 ? 60 + (x * 11 + (y / 30 | 0) * 31) % 90 : 240;
  if (marcador) for (let y = marcador; y < marcador + 26; y++) for (let x = 0; x < 18; x++) s[y * COL + x] = 215; // mouse em cima de um marcador
  for (let y = Y0; y <= Y1; y++) { const l = y - Y0 + rol; if ((l + 1) * larg > msg.length) continue; for (let x = 0; x < larg; x++) s[y * COL + X0 + x] = msg[l * larg + x]; }
  if (ruido) { const z = sorte(rol + 3); for (let i = 0; i < s.length; i++) s[i] = Math.max(0, Math.min(255, s[i] + (z() - 0.5) * ruido)); }
  return { h: H, s };
}
// Refaz a mensagem pelas faixas e compara com a original
function refaz(p, q, msg) {
  const o = new Int16Array(p.altura * larg).fill(-1);
  for (const f of p.faixas) for (let y = 0; y < f.n; y++) for (let x = 0; x < larg; x++) o[(f.em + y) * larg + x] = q[f.i].s[(f.de + y) * COL + X0 + x];
  let ruim = 0; const desloca = p.area.y0 - Y0; for (let i = 0; i < o.length; i++) { const v = msg[i + desloca * larg]; if (o[i] < 0 || Math.abs(o[i] - v) > 14) ruim++; } return ruim / o.length;
}
(async () => {
const M = mensagem(4000, larg);
for (const [n, rols, op] of [["devagar", [0, 90, 210, 400, 620, 850, 1100, 1400]], ["até o fim, passos grandes", [0, 500, 1050, 1600, 2150, 2700, 3220]], ["com pausa e volta para cima", [300, 700, 1100, 1100, 800, 250, 0]], ["com compressão de imagem", [0, 200, 450, 700], { ruido: 8 }]]) {
  const q = rols.map(r => quadro(M, r, op)), p = await R.costura(q), ini = Math.min(...rols), fim = Math.max(...rols) + (Y1 - Y0 + 1);
  confere(n + ": área é só a mensagem, sem os marcadores", p && p.area.x0 >= 20 && p.area.x0 <= X0 + 1 && p.area.y0 >= Y0 && p.area.y0 < Y0 + 40, p && JSON.stringify(p.area));
  if (!p) continue;
  const alturaCerta = fim - ini - (p.area.y0 - Y0) - (Y1 - p.area.y1);
  confere(n + ": altura certa e nada faltando", Math.abs(p.altura - alturaCerta) <= 2 && !p.faltou, p.altura + " esperado " + alturaCerta + " faltou=" + p.faltou);
  const erro = refaz(p, q, M.subarray(ini * larg)); confere(n + ": pedaços encaixados", erro < 0.01, (erro * 100).toFixed(2) + "% errado");
}
{ const E = mensagem(3000, larg, 5, true), q = [0, 300, 640, 900].map(r => quadro(E, r, { escuro: true })), p = await R.costura(q); confere("tema escuro", p && !p.faltou && p.area.x0 >= 20 && refaz(p, q, E) < 0.01, p && JSON.stringify([p.area, p.faltou])); }
{ const q = [0, 250, 500, 800].map((r, i) => quadro(M, r, { marcador: i % 2 ? 300 : 0 })), p = await R.costura(q); confere("mouse passando nos marcadores não os traz de volta", p && p.area.x0 >= 20, p && JSON.stringify(p.area)); }
{ const q = [0, 200, 2600, 2800].map(r => quadro(M, r)), p = await R.costura(q); confere("rolou depressa demais: avisa que faltou", p && p.faltou, p && p.altura); }
// E-mail escuro no meio de fundo claro: qualquer altura parece "igual", e o pulo passava calado
{ const D = new Uint8Array(4000 * larg).fill(255), r = sorte(21), T = mensagem(4000, 40, 13, true); for (let y = 0; y < 4000; y++) for (let x = 15; x < 55; x++) D[y * larg + x] = y % 900 > 560 ? 20 + ((y / 9 | 0) * 37 + (x / 5 | 0) * 71) % 190 : T[y * 40 + x - 15];
  const M2 = (rs, op) => R.costura(rs.map(v => quadro(D, v, op))), a = await M2([0, 260, 520, 780, 1040]), b = await M2([0, 1500]), c = await M2([0, 200, 1500, 1700]);
  confere("e-mail escuro: rolagem normal não avisa", a && !a.faltou && Math.abs(a.altura - 1820) <= 4, a && [a.altura, a.faltou].join()); confere("e-mail escuro: pulo de mais de uma tela avisa", b && b.faltou && c && c.faltou, JSON.stringify([b && b.faltou, c && c.faltou]));
  const q = [0, 260, 520, 780].map(v => quadro(D, v)); q.splice(2, 0, quadro(mensagem(4000, larg, 77), 0)); const t = await R.costura(q); confere("um quadro tremido no meio não é pulo", t && !t.faltou && Math.abs(t.altura - 1560) <= 4, t && [t.altura, t.faltou].join()); }
// Assunto mais à esquerda que o corpo: anda junto, então é mensagem
{ const N = new Uint8Array(3000 * larg).fill(255), T = mensagem(3000, 40, 31); for (let y = 0; y < 3000; y++) for (let x = 30; x < 70; x++) N[y * larg + x] = T[y * 40 + x - 30]; for (let y = 20; y < 34; y++) for (let x = 2; x < 28; x++) N[y * larg + x] = x % 3 ? 60 : 200;
  const p = await R.costura([0, 180, 420, 700, 1000].map((v, i) => quadro(N, v, { marcador: i % 2 ? 300 : 0 }))); confere("o assunto à esquerda entra, os marcadores não", p && p.area.x0 >= 20 && p.area.x0 <= X0 + 3, p && JSON.stringify(p.area)); }
confere("ninguém rolou: não inventa área", await R.costura([quadro(M, 0), quadro(M, 0), quadro(M, 0)]) === null);
confere("só o mouse mexeu: não é rolagem", await R.costura([quadro(M, 0), quadro(M, 0, { marcador: 300 })]) === null);
{ const h = 5200, s = new Uint8Array(COL * h).fill(255), m = mensagem(h, COL); s.set(m); const k = R.cortes({ h, s }); let ok = k[0] === 0 && k[k.length - 1] === h; for (let i = 1; i < k.length; i++) ok = ok && k[i] - k[i - 1] <= 1610 && k[i] > k[i - 1]; for (const y of k.slice(1, -1)) for (let x = 0; x < COL; x++) ok = ok && s[y * COL + x] === 255; confere("imagem comprida é cortada em linha em branco", ok, k.join()); }
{ const t = process.cpuUsage().user, g = i => { const q = quadro(M, i * 100), s = new Uint8Array(COL * 1080); for (let y = 0; y < 1080; y++) s.set(q.s.subarray((y % H) * COL, (y % H + 1) * COL), y * COL); return { h: 1080, s }; }, a = g(0), b = g(1); for (let i = 0; i < 4; i++) R.andou(a, b, { x0: 20, x1: 95, y0: 0, y1: 1079 }); const ms = (process.cpuUsage().user - t) / 4000; confere("comparar dois quadros no tamanho máximo em até 400 ms (" + Math.round(ms) + " ms)", ms < 400); }
console.log(falhas ? `\n${falhas} falha(s).` : "\nRolagem: tudo certo."); process.exit(falhas ? 1 : 0);
})();
