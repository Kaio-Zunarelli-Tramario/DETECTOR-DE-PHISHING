/* =====================================================================
   ISCA — Academia ISCA: certificado em imagem PNG
   A arte do certificado (assets/academia/certificado-base.webp) já traz tudo o que
   é fixo; o <canvas> (2000 × 1500, 4:3) só escreve por cima o nome, as notas, as
   barras, a data e o código. Sem a arte, cai para um desenho em vetor.

   O nome NUNCA é salvo, registrado ou posto em URL: ele é desenhado como texto
   (fillText), vai para o alt da prévia pela propriedade (não por innerHTML) e
   só entra no nome do arquivo como "slug" (sem acentos nem símbolos).
   Só imagens locais do próprio site (assets/); nada vem da rede.

   Funções puras para teste: _quebrarNome, _dataBR, _dataISO, _slug,
   _nomeArquivo, _codigoFmt, _textoLinkedIn, _textoAlt,
   _titulos, _semNome, _urlPost, _urlPerfil.

   LinkedIn: um site não consegue anexar imagem a um post por endereço. Por isso o
   botão baixa o PNG (e o copia, se o navegador deixar) e mostra os passos; só depois
   a pessoa abre o LinkedIn. A ordem importa: a cópia só termina com esta página na
   frente. Aberta a outra aba antes, a área de transferência fica como estava.
   "feed/?shareActive=true&text=" não é documentado pelo LinkedIn: se um dia o texto
   não vier preenchido, o botão Copiar texto resolve. O aplicativo de celular ignora
   esse endereço, então no celular usamos o compartilhar do próprio aparelho.
   ===================================================================== */
(function () {
  const G = typeof window !== "undefined" ? window : globalThis;
  const K = G.ISCA = G.ISCA || {};
  const A = K.academia = K.academia || {};
  const C = A.certificado = {};

  C.W = 2000; C.H = 1500; // tamanho da arte base; as posições abaixo estão em 1152 × 864 e escalam
  C.SITE = "https://kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING/";
  C.AVISO = "Certificado do ISCA: comprova a conclusão da trilha Academia ISCA. Não é certificação profissional de nenhuma empresa ou instituição.";
  C.TRILHA = "concluiu a trilha prática de reconhecimento de golpes digitais";

  const pad = n => String(n).padStart(2, "0");
  const fmt = p => (typeof A._fmt === "function" ? A._fmt(p) : String(p).replace(".", ","));

  /* "16 de dezembro de 2026, às 14:32" no horário local */
  C._dataBR = d => A._dataBR(d); // a mesma do código de conferência (js/academia.js)
  /* AAAA-MM-DD no horário local (para o nome do arquivo) */
  C._dataISO = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  /* Slug do nome: sem acentos, só a-z, 0-9 e hífen, até 40 caracteres */
  C._slug = nome => {
    const s = String(nome == null ? "" : nome).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
    return s || "participante";
  };
  C._nomeArquivo = (nome, d, via, cor) => `certificado-academia-isca-${C._slug(nome)}-${C._dataISO(d)}${via ? "-2a-via" : ""}${cor ? "-" + cor : ""}.png`; // com a cor, dois arquivos baixados não se confundem
  /* "ABCD1234" -> "ABCD-1234" */
  C._codigoFmt = c => { const s = String(c == null ? "" : c).toUpperCase().replace(/[^0-9A-Z]/g, ""); return s.length === 8 ? s.slice(0, 4) + "-" + s.slice(4) : s; };

  /* Cabe o nome em até 2 linhas. medir(texto, tamanhoPx) devolve a largura.
     1 linha de o.max até o.min1; senão 2 linhas (quebra entre palavras, a mais
     equilibrada) de o.max2 até o.min2; senão (palavra enorme) corta por letras.
     Devolve { linhas: [..1 ou 2..], tamanho } */
  C._quebrarNome = (nome, larguraMax, medir, o) => {
    o = Object.assign({ max: 112, min1: 84, max2: 92, min2: 56, passo: 2 }, o);
    const t = String(nome == null ? "" : nome).replace(/\s+/g, " ").trim();
    for (let s = o.max; s >= o.min1; s -= o.passo) if (medir(t, s) <= larguraMax) return { linhas: [t], tamanho: s };
    const pal = t.split(" ");
    const duas = s => {
      let best = null;
      for (let i = 1; i < pal.length; i++) {
        const a = pal.slice(0, i).join(" "), b = pal.slice(i).join(" "), w = Math.max(medir(a, s), medir(b, s));
        if (!best || w < best.w) best = { linhas: [a, b], w };
      }
      return best;
    };
    for (let s = o.max2; s >= o.min2; s -= o.passo) { const b = duas(s); if (b && b.w <= larguraMax) return { linhas: b.linhas, tamanho: s }; }
    const cps = Array.from(t); // por "code point": nunca corta um emoji ao meio
    for (let s = o.min2; s >= 12; s -= o.passo) {
      let i = cps.length; while (i > 1 && medir(cps.slice(0, i).join(""), s) > larguraMax) i--;
      const a = cps.slice(0, i).join("").trim(), b = cps.slice(i).join("").trim();
      if (medir(b, s) <= larguraMax) return { linhas: b ? [a, b] : [a], tamanho: s };
    }
    return { linhas: [t], tamanho: 12 };
  };

  const listaMods = d => (d.modulos || []).map(m => `${F(d, m.nome)} (${num(d, m.percent)}%)`).join(" · ");
  /* Texto do post no idioma da interface; {n} é a nota */
  const tr = t => (K.i18n && K.i18n.traduz ? K.i18n.traduz(t) : t);
  const nota = p => (K.i18n && K.i18n.idioma && K.i18n.idioma() === "en" ? fmt(p).replace(",", ".") : fmt(p));
  C._titulos = d => [
    "Concluí a Academia ISCA com {n}% de aproveitamento.",
    "Treinei para reconhecer golpes digitais antes de cair neles.",
    "Você reconheceria um golpe digital? Eu treinei para isso."
  ].map(t => tr(t).replace("{n}", nota(d.percent)));
  /* O nome da pessoa já está na imagem e não pode ir num endereço: sai do título que ela escrever.
     Nome completo em qualquer caixa; cada parte (3 letras ou mais) só como foi escrita no certificado. */
  C._semNome = (titulo, nome) => {
    const limpa = s => String(s == null ? "" : s).normalize("NFC").replace(/\s+/g, " ").trim();
    const re = (s, f) => new RegExp("(^|[^\\p{L}\\p{N}])" + s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?![\\p{L}\\p{N}])", f);
    const n = limpa(nome); let t = limpa(titulo);
    if (n) { t = t.replace(re(n, "giu"), "$1"); n.split(" ").filter(p => Array.from(p).length >= 3 && !/^(das|dos)$/i.test(p)).forEach(p => { t = t.replace(re(p, "gu"), "$1"); }); }
    return t.replace(/\s+/g, " ").replace(/ ([,.!?:;])/g, "$1").replace(/^[\s,.:;-]+/, "").trim().replace(/^\p{Ll}/u, c => c.toUpperCase());
  };
  C.AUTOR = "@Kaio Zunarelli Tramario"; // o LinkedIn só transforma em marcação quando a pessoa escolhe o nome na lista dele
  /* Post pronto: texto puro, sem nome, sem promessa de certificação oficial */
  C._textoLinkedIn = (d, titulo) => [
    C._semNome(titulo, d.nome) || C._titulos(d)[0],
    tr("Nota final: {n}%.").replace("{n}", nota(d.percent)) + " " + (d.modulos || []).map(m => `${tr(m.nome)} (${nota(m.percent)}%)`).join(" · "),
    tr("Graças ao ISCA, treinei com casos fictícios de e-mail, SMS, ligação e Wi-Fi e hoje reconheço um golpe mais rápido."),
    tr("Quer testar? O detector de golpes e a Academia rodam no navegador, e nada é salvo:") + " " + C.SITE,
    tr("Projeto criado por") + " " + C.AUTOR,
    tr("#SegurançaDigital #Phishing #ISCA #DetectorDePhishing")
  ].join("\n\n").replace(/[<>]/g, "");
  C._urlPost = texto => "https://www.linkedin.com/feed/?shareActive=true&text=" + encodeURIComponent(texto);
  /* O LinkedIn avisa que esses campos podem não vir mais preenchidos: a tela diz o que escrever */
  C._urlPerfil = d => "https://www.linkedin.com/profile/add?" + new URLSearchParams({ startTask: "CERTIFICATION_NAME", name: "Academia ISCA", organizationName: "ISCA", issueYear: d.concluidoEm.getFullYear(), issueMonth: d.concluidoEm.getMonth() + 1, certUrl: C.SITE });
  /* Certificado em inglês e espanhol: só muda o texto. Nome, nota, data, hora e código são os mesmos, e o código
     confere em qualquer idioma. O certificado do Top da semana (ferramenta do dono) sai sempre em português */
  const lingua = d => (!(d && d.topSemana) && K.i18n && K.i18n.completo && K.i18n.completo() ? K.i18n.idioma() : "pt");
  const F = (d, t) => (lingua(d) === "pt" ? t : K.i18n.frase(t));
  const num = (d, p) => (lingua(d) === "en" ? fmt(p).replace(",", ".") : fmt(p));
  /* Data por extenso no idioma; a hora fica em 24 h, como no formulário de conferir */
  C._quando = (d, q) => {
    const l = lingua(d); if (l === "pt") return C._dataBR(q);
    return q.toLocaleDateString(l === "en" ? "en-US" : "es-419", { day: "numeric", month: "long", year: "numeric" }) + (l === "en" ? " at " : ", a las ") + pad(q.getHours()) + ":" + pad(q.getMinutes());
  };
  /* Texto completo do certificado, para o alt da prévia */
  C._textoAlt = d => `${F(d, "Certificado de conclusão")}, ${F(d, "Academia ISCA")}. ${F(d, "Certificamos que")} ${d.nome} ${F(d, C.TRILHA)}, ${F(d, "com nota final de")} ${num(d, d.percent)}%.${(d.modulos || []).length ? ` ${F(d, "Módulos:")} ${listaMods(d)}.` : " " + F(d, "2ª via, sem as notas por módulo.")} ${F(d, "Concluída em")} ${C._quando(d, d.concluidoEm)}. ${F(d, "Código de conferência:")} ${C._codigoFmt(d.codigo)}${d.ajudaIA ? ", " + F(d, "com dica da Lumi") : ""}. ${F(d, C.AVISO)} ${C.SITE} · ${F(d, "100% local · nada é salvo")}.`;

  /* ----------------------------- Cores ----------------------------- */
  /* Cada tema é uma escada de tons, do escuro ao claro. A arte é uma só (azul): os pixels azuis trocam de
     matiz e guardam a MESMA luminância, então o contraste dos textos é igual em todos os temas. */
  C.TEMAS = [
    { id: "oceano", nome: "Azul oceano", tons: ["#052a73", "#0a46a0", "#1f8fd0", "#6fdcff", "#ecf8ff"] },
    { id: "verde", nome: "Verde-mar", tons: ["#022b2a", "#0a6158", "#1fa38c", "#8fe0c8", "#e9fbf4"] },
    { id: "coral", nome: "Roxo coral", tons: ["#24104a", "#5b2c98", "#c45a9a", "#ffb3a0", "#fff1ec"] },
    { id: "sol", nome: "Pôr do sol", tons: ["#3d1030", "#9c2f2a", "#e8702e", "#ffc27a", "#fff4e6"] },
    { id: "grafite", nome: "Grafite", tons: ["#10171f", "#3a4653", "#7d8b99", "#c9d3dc", "#f5f7f9"] },
    { id: "dourado", nome: "Dourado claro", tons: ["#33230a", "#7d5a14", "#c99a2e", "#f0d68c", "#fdf8e8"], reservado: true } // só o Top 1 da semana (tools/top-semana.js)
  ];
  C._publicos = () => C.TEMAS.filter(t => !t.reservado); // os que a tela oferece
  C._tema = id => C.TEMAS.find(t => t.id === id) || C.TEMAS[0];
  const LIN = Array.from({ length: 256 }, (_, v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  const semGama = v => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = (r, g, b) => 0.2126 * LIN[r] + 0.7152 * LIN[g] + 0.0722 * LIN[b];
  C._lum = h => lum(...hex(h));
  C._contraste = (a, b) => { const x = C._lum(a), y = C._lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  /* 1024 degraus: posição = luminância com gama; valor = cor do tema com essa mesma luminância */
  const tabelas = {}, N = 1023, GAMA = Float32Array.from({ length: 4097 }, (_, i) => semGama((i / 4096) ** 2)); // índice em raiz: preciso no escuro
  const gama = y => GAMA[Math.round(Math.sqrt(y < 0 ? 0 : y > 1 ? 1 : y) * 4096)];
  C._tabela = id => {
    const tema = C._tema(id); if (tabelas[tema.id]) return tabelas[tema.id];
    const pts = [[0, [0, 0, 0]], ...tema.tons.map(h => [semGama(C._lum(h)), hex(h)]), [1, [255, 255, 255]]], tab = new Uint8ClampedArray((N + 1) * 3);
    for (let i = 0; i <= N; i++) {
      const p = i / N; let k = 1; while (k < pts.length - 1 && pts[k][0] < p) k++;
      const [a, ca] = pts[k - 1], [b, cb] = pts[k], f = (p - a) / (b - a), alvo = p <= 0.04045 ? p / 12.92 : ((p + 0.055) / 1.055) ** 2.4;
      let c = ca.map((v, j) => { const x = (v + (cb[j] - v) * f) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
      const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; if (y > 0) c = c.map(v => v * alvo / y);
      const mx = Math.max(...c); // passou do máximo: mistura com branco até caber, sem mudar a luminância
      if (mx > 1) { const q = (1 - alvo) / (mx - alvo); c = c.map(v => alvo + (v - alvo) * q); }
      c.forEach((v, j) => { tab[i * 3 + j] = Math.round(semGama(Math.max(0, v)) * 255); });
    }
    return (tabelas[tema.id] = tab);
  };
  const suave = v => { v = v < 0 ? 0 : v > 1 ? 1 : v; return v * v * (3 - 2 * v); };
  /* Cinza continua quase cinza: um texto de apoio não pode virar um texto colorido */
  const sai = [0, 0, 0]; // reaproveitado: são 3 milhões de pixels
  const daTabela = (tab, r, g, b, y, cheia) => {
    const L = y == null ? lum(r, g, b) : y, e = gama(L), k = Math.round(e * N) * 3, mx = Math.max(r, g, b), sat = mx ? (mx - Math.min(r, g, b)) / mx : 0;
    const m = !cheia && sat < 0.45 && L < 0.35 ? 0.7 * suave((0.45 - sat) / 0.2) * suave((0.35 - L) / 0.1) : 0, c = e * 255 * m, f = 1 - m;
    for (let j = 0; j < 3; j++) sai[j] = Math.round(tab[k + j] * f + c);
    return sai;
  };
  /* Tinta de um tema: recebe "#rrggbb" ou "rgba(r, g, b, a)" da paleta azul e devolve a cor equivalente */
  C._tinta = id => {
    if (C._tema(id).id === "oceano") return c => c;
    const tab = C._tabela(id);
    return c => {
      if (c[0] === "#") return "#" + daTabela(tab, ...hex(c)).map(v => v.toString(16).padStart(2, "0")).join("");
      const m = /^rgba\((\d+), ?(\d+), ?(\d+), ?([\d.]+)\)$/.exec(c);
      return m ? `rgba(${daTabela(tab, +m[1], +m[2], +m[3]).join(", ")}, ${m[4]})` : c;
    };
  };
  /* Onde a arte tem texto claro sobre raios de luz (título e selo): 0 = não mexe, 1 = escurece o fundo */
  C._zona = (x, y) => {
    if (y > 470) return 0;
    const pe = Math.min(430 + x * 0.09, 462 - (x - 700) * 0.16); // acompanha a onda branca
    const t = suave((x + 60) / 150) * suave((1480 - x) / 230) * suave((y + 30) / 120) * suave((pe - y) / 34);
    const d = Math.hypot(x - 1684, y - 285), s = suave((172 - d) / 22) * suave((342 - y) / 10);
    return t > s ? t : s;
  };
  /* Escurece o fundo sem apagar os raios; nas caixas de texto as letras claras voltam a ser claras */
  C._tom = (y, texto) => { const f = y / (1 + 5 * y); return !texto || y <= 0.36 ? f : f + (Math.min(1, y * 1.15) - f) * suave((y - 0.36) / 0.26); };
  const CAIXAS = [[228, 88, 390, 152], [228, 156, 692, 192], [104, 240, 1246, 346], [104, 346, 414, 416], [1586, 168, 1784, 208]];
  /* Só o que é azul troca de cor: corais, algas e personagens ficam como são */
  const matiz = (r, g, b) => { const mx = Math.max(r, g, b), c = mx - Math.min(r, g, b); return c ? 60 * (mx === r ? ((g - b) / c + 6) % 6 : mx === g ? (b - r) / c + 2 : (r - g) / c + 4) : 0; };
  C._azul = (r, g, b) => {
    const mx = Math.max(r, g, b), c = mx - Math.min(r, g, b); if (c < 12) return 1;
    const h = matiz(r, g, b);
    return Math.max(suave((h - 158) / 14) * suave((256 - h) / 16), suave((24 - c) / 12));
  };
  /* Contorno do escudo e dos personagens na arte (2000 × 1500): lá dentro nada muda */
  const GUARDA = [
    [113, 94, 135, 87, 159, 76, 180, 86, 207, 97, 210, 120, 208, 142, 199, 162, 184, 178, 170, 188, 156, 193, 142, 189, 128, 179, 116, 163, 110, 142, 109, 118],
    [168, 1118, 190, 1121, 212, 1129, 230, 1144, 243, 1163, 250, 1183, 254, 1200, 264, 1211, 290, 1218, 294, 1240, 325, 1250, 330, 1270, 318, 1284, 300, 1288, 284, 1295, 265, 1294, 246, 1286, 232, 1277, 206, 1277, 200, 1288, 182, 1295, 160, 1298, 138, 1295, 118, 1286, 100, 1270, 88, 1250, 81, 1226, 80, 1203, 84, 1180, 95, 1158, 111, 1139, 131, 1126, 150, 1120],
    [249, 1147, 252, 1137, 261, 1128, 280, 1124, 296, 1128, 312, 1138, 311, 1155, 306, 1164, 297, 1169, 287, 1166, 280, 1155, 276, 1163, 268, 1168, 258, 1165, 251, 1156],
    [493, 1181, 500, 1182, 499, 1200, 503, 1221, 518, 1220, 527, 1221, 534, 1203, 548, 1184, 554, 1188, 543, 1202, 536, 1225, 546, 1238, 553, 1254, 556, 1272, 555, 1290, 552, 1302, 556, 1316, 550, 1332, 538, 1343, 512, 1347, 490, 1352, 450, 1353, 425, 1345, 404, 1336, 372, 1335, 352, 1324, 347, 1312, 352, 1304, 363, 1297, 376, 1281, 388, 1268, 407, 1257, 420, 1248, 440, 1245, 467, 1250, 478, 1235, 491, 1225, 490, 1204],
    [491, 1165, 509, 1165, 509, 1183, 491, 1183],
    [1492, 1212, 1498, 1197, 1509, 1184, 1522, 1181, 1536, 1186, 1550, 1200, 1564, 1223, 1582, 1240, 1602, 1263, 1614, 1261, 1630, 1249, 1648, 1241, 1655, 1246, 1646, 1262, 1642, 1282, 1644, 1300, 1653, 1313, 1643, 1317, 1628, 1313, 1604, 1296, 1594, 1303, 1595, 1315, 1588, 1332, 1572, 1342, 1556, 1341, 1545, 1335, 1525, 1340, 1536, 1350, 1537, 1361, 1530, 1368, 1520, 1366, 1506, 1355, 1498, 1361, 1491, 1358, 1485, 1337, 1460, 1325, 1440, 1310, 1431, 1290, 1434, 1258, 1446, 1234, 1465, 1221],
    [1704, 1183, 1706, 1168, 1716, 1158, 1724, 1155, 1727, 1147, 1738, 1141, 1764, 1145, 1782, 1140, 1802, 1140, 1828, 1147, 1850, 1159, 1872, 1177, 1888, 1197, 1900, 1220, 1907, 1237, 1920, 1237, 1926, 1252, 1923, 1269, 1932, 1277, 1924, 1291, 1914, 1297, 1906, 1287, 1905, 1281, 1890, 1291, 1880, 1297, 1860, 1301, 1838, 1303, 1815, 1300, 1800, 1295, 1791, 1304, 1803, 1312, 1799, 1324, 1786, 1325, 1772, 1308, 1766, 1303, 1767, 1318, 1773, 1328, 1765, 1331, 1752, 1322, 1749, 1312, 1738, 1325, 1723, 1324, 1722, 1316, 1731, 1310, 1722, 1300, 1722, 1272, 1705, 1274, 1690, 1271, 1678, 1255, 1676, 1235, 1678, 1222, 1690, 1240, 1700, 1254, 1710, 1250, 1720, 1238, 1714, 1222, 1713, 1205, 1706, 1196]
  ];
  const bolha = (x, y, r) => [0, 1, 2, 3, 4, 5, 6, 7].flatMap(k => [x + r * Math.cos(k * Math.PI / 4), y + r * Math.sin(k * Math.PI / 4)]);
  GUARDA.push(bolha(105, 148, 5), bolha(113, 161, 6), bolha(197, 175, 7), bolha(192, 82, 5));
  let guardado = null; // 1 byte por pixel, calculado uma vez
  function mascara(W, H) {
    if (guardado) return guardado;
    const m = document.createElement("canvas"); m.width = W; m.height = H;
    const q = m.getContext("2d", { willReadFrequently: true }); q.fillStyle = "#fff";
    GUARDA.forEach(p => { q.beginPath(); for (let i = 0; i < p.length; i += 2) q.lineTo(p[i], p[i + 1]); q.closePath(); q.fill(); });
    const a = q.getImageData(0, 0, W, H).data, r = new Uint8Array(W * H);
    for (let i = 0; i < r.length; i++) r[i] = a[i * 4 + 3];
    return (guardado = r);
  }
  /* Repinta a arte base já desenhada em g (2000 × 1500). Lança erro se o navegador não deixar ler os pixels. */
  function repintarArte(g, id) {
    const W = C.W, H = C.H, guarda = mascara(W, H), im = g.getImageData(0, 0, W, H), a = im.data, azul = C._tema(id).id === "oceano", tab = C._tabela(id);
    for (let y = 0, i = 0; y < H; y++) {
      const caixas = CAIXAS.filter(q => y >= q[1] && y < q[3]), topo2 = y < 470, rot = y > 955 && y < 988; // rot: "MÓDULO 1, 2, 3", um pouco mais escuro
      if (azul && !topo2 && !rot) { i += W * 4; continue; }
      for (let x = 0; x < W; x++, i += 4) {
        const livre = 1 - guarda[i >> 2] / 255; if (!livre) continue;
        let r = a[i], v = a[i + 1], b = a[i + 2], L = lum(r, v, b);
        const z = topo2 ? C._zona(x, y) : 0;
        if (azul && !z && !rot) continue;
        let alvo = z ? L + (C._tom(L, caixas.some(q => x >= q[0] && x < q[2])) - L) * z : L;
        if (rot && x > 300 && x < 1440 && L < 0.5) alvo = L * 0.75;
        if (alvo !== L && L > 0) {
          const k = (alvo / L) ** (1 / 2.3);
          r = Math.min(255, r * k); v = Math.min(255, v * k); b = Math.min(255, b * k);
        }
        let w = (azul ? z : Math.max(z, C._azul(a[i], a[i + 1], a[i + 2]))) * livre;
        if (w && !azul && x > 1760 && y > 540 && y < 1160 && L < 0.2) w *= 1 - suave((1160 - y) / 50) * suave((206 - matiz(a[i], a[i + 1], a[i + 2])) / 14) * suave((0.2 - L) / 0.06); // sombra das algas
        if (w) { const c = daTabela(tab, a[i], a[i + 1], a[i + 2], alvo, z > 0); r += (c[0] - r) * w; v += (c[1] - v) * w; b += (c[2] - b) * w; }
        a[i] = r; a[i + 1] = v; a[i + 2] = b;
      }
    }
    g.putImageData(im, 0, 0);
  }

  /* ----------------------------- Desenho ----------------------------- */
  const FONTE = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  const MONO = '"JetBrains Mono", ui-monospace, "Cascadia Code", Consolas, monospace';
  const AZUIS = { ink: "#052a73", panel: "#0a46a0", neon: "#6fdcff", cyan: "#0a86da", rotulo: "#0b6cb4", text: "#082846", muted: "#466482", line: "#c8e4f5" };

  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function fonte(g, peso, px, fam) { g.font = `${peso} ${px}px ${fam || FONTE}`; }
  function espaco(g, px) { if ("letterSpacing" in g) g.letterSpacing = px + "px"; }
  function onda(g, x0, x1, y, amp, cor, ate) {
    g.fillStyle = cor; g.beginPath(); g.moveTo(x0, ate);
    for (let x = x0; x <= x1; x += 6) g.lineTo(x, y + Math.sin(x / 86) * amp);
    g.lineTo(x1, ate); g.closePath(); g.fill();
  }
  function bolhas(g, lista) {
    lista.forEach(([x, y, r]) => {
      g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.35, Math.max(2, r * 0.22), 0, Math.PI * 2); g.fill();
    });
  }
  /* Marca desenhada (se a imagem do logo não carregar): escudo ciano com o anzol */
  function marcaVetor(g, x, y, h) {
    const w = h * 0.86;
    const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, AZUIS.neon); gr.addColorStop(1, AZUIS.cyan);
    g.fillStyle = gr; g.beginPath();
    g.moveTo(x + w / 2, y); g.lineTo(x + w, y + h * 0.16); g.lineTo(x + w, y + h * 0.5);
    g.quadraticCurveTo(x + w, y + h * 0.85, x + w / 2, y + h); g.quadraticCurveTo(x, y + h * 0.85, x, y + h * 0.5);
    g.lineTo(x, y + h * 0.16); g.closePath(); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = h * 0.07; g.lineCap = "round"; g.beginPath();
    g.moveTo(x + w * 0.58, y + h * 0.22); g.lineTo(x + w * 0.58, y + h * 0.62);
    g.arc(x + w * 0.45, y + h * 0.62, w * 0.13, 0, Math.PI * 0.95); g.stroke();
    g.beginPath(); g.arc(x + w * 0.58, y + h * 0.18, h * 0.05, 0, Math.PI * 2); g.stroke();
  }
  function centro(g, s, y, cx) { g.textAlign = "center"; g.fillText(s, cx == null ? C.W / 2 : cx, y); }
  function quebra(g, s, larg) {
    const out = []; let l = "";
    s.split(" ").forEach(p => { const t = l ? l + " " + p : p; if (g.measureText(t).width > larg && l) { out.push(l); l = p; } else l = t; });
    if (l) out.push(l);
    return out;
  }

  /* Desenha o certificado inteiro em canvas (2000 × 1500, 4:3).
     img = { base, logo, tico, concha, lumi, siba, coralE, coralD } (cada um opcional) */
  const proporcional = (im, h) => h * (im.naturalWidth || im.width) / (im.naturalHeight || im.height);
  function cobrir(g, im, x, y, w, h, fy) {
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, r = w / h;
    let sw = iw, sh = iw / r; if (sh > ih) { sh = ih; sw = ih * r; }
    g.drawImage(im, (iw - sw) / 2, (ih - sh) * (fy == null ? 0.5 : fy), sw, sh, x, y, w, h);
  }
  function personagem(g, im, x, base, h) { if (!im) return; const w = proporcional(im, h); g.drawImage(im, x, base - h, w, h); return w; }
  /* Selo recortado (como um selo de medalha), centro (x, y), raio r */
  function selo(g, x, y, r) {
    g.beginPath();
    for (let i = 0; i <= 720; i++) { const a = i / 720 * Math.PI * 2, rr2 = r + Math.cos(a * 30) * r * 0.035; const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.closePath();
  }
  /* Data e código em duas linhas centradas (coordenadas de 2000 × 1500) */
  function dataCodigo(g, d, T, y1, px1, y2, px2) {
    g.fillStyle = T("#0b2237"); fonte(g, 700, px1); centro(g, F(d, "Concluída em") + " " + C._quando(d, d.concluidoEm), y1);
    const partes = [[F(d, "Código de conferência:") + " ", 500, "#56656d"], [C._codigoFmt(d.codigo), 700, "#0a1c2e"]];
    if (d.ajudaIA) partes.push(["  ·  " + F(d, "com dica da Lumi"), 600, "#1a639f"]);
    const larg = partes.map(([t, p]) => { fonte(g, p, px2); return g.measureText(t).width; });
    let x = (C.W - larg.reduce((a, b) => a + b, 0)) / 2; g.textAlign = "left";
    partes.forEach(([t, p, cor], i) => { fonte(g, p, px2); g.fillStyle = T(cor); g.fillText(t, x, y2); x += larg[i]; });
  }
  /* Apaga um texto que vem na arte: cada coluna vai da cor logo acima para a cor logo abaixo dele, sem emenda à vista */
  function apagarTexto(g, x, y, w, h) {
    const im = g.getImageData(x, y, w, h), a = im.data, R = 14;
    const linha = y0 => Array.from({ length: w }, (_, c) => { const s = [0, 0, 0]; let n = 0; for (let k = Math.max(0, c - R); k <= Math.min(w - 1, c + R); k++) for (let l = 0; l < 3; l++) { const i = ((y0 + l) * w + k) * 4; s[0] += a[i]; s[1] += a[i + 1]; s[2] += a[i + 2]; n++; } return s.map(v => v / n); });
    const cima = linha(0), baixo = linha(h - 3);
    for (let l = 0; l < h; l++) for (let c = 0; c < w; c++) {
      const i = (l * w + c) * 4, t = l / (h - 1), borda = Math.min(1, Math.min(c, w - 1 - c) / R);
      for (let k = 0; k < 3; k++) a[i + k] += (cima[c][k] + (baixo[c][k] - cima[c][k]) * t - a[i + k]) * borda;
    }
    g.putImageData(im, x, y);
  }
  /* Certificado do 1º lugar (só pela ferramenta do dono): o título da arte dá lugar ao "Top 1 da semana" */
  function tituloTop1(g, d, T) {
    apagarTexto(g, 96, 236, 1160, 112); apagarTexto(g, 440, 842, 1120, 62);
    g.textAlign = "left"; g.fillStyle = "#fff"; fonte(g, 700, 92); g.fillText("Top 1 da semana", 108, 319);
    fonte(g, 600, 38); g.fillStyle = T("#8fe0ff"); g.fillText("· " + d.topSemana, 424, 404);
    g.fillStyle = T("#0b2237"); fonte(g, 600, 37); centro(g, "ficou em 1º lugar no Top da semana da Academia ISCA", 883);
  }
  /* 2ª via: as notas dos módulos não são conhecidas. Um cartão largo cobre os três da arte e leva data e código. */
  function painelSegundaVia(g, d, T) {
    const x = 270, y = 928, w = 1460, h = 164, meio = 1036;
    g.save(); g.shadowColor = T("rgba(0, 40, 90, 0.22)"); g.shadowBlur = 24; g.shadowOffsetY = 6;
    g.fillStyle = T("#f6fbfe"); rr(g, x, y, w, h, 26); g.fill(); g.restore();
    g.strokeStyle = "#fff"; g.lineWidth = 4; rr(g, x, y, w, h, 26); g.stroke();
    g.strokeStyle = T("#c8e4f5"); g.lineWidth = 2; g.beginPath(); g.moveTo(meio, y + 32); g.lineTo(meio, y + h - 32); g.stroke();
    const col = (rot, val, cx, px) => {
      g.fillStyle = T(AZUIS.rotulo); fonte(g, 500, 25); centro(g, rot, y + 60, cx);
      g.fillStyle = T("#0b2237"); fonte(g, 700, px); centro(g, val, y + 114, cx);
    };
    col(F(d, "Concluída em").toUpperCase(), C._quando(d, d.concluidoEm), (x + meio) / 2, 36);
    col((F(d, "Código de conferência:").replace(":", "") + (d.ajudaIA ? " · " + F(d, "com dica da Lumi") : "")).toUpperCase(), C._codigoFmt(d.codigo), (meio + x + w) / 2, 42);
    if (d.topSemana) { // só pela ferramenta do dono: d.topSemana = "21 a 27 de dezembro de 2026"
      g.fillStyle = T("#0b2237"); fonte(g, 700, 40); centro(g, "Parabéns pelo seu esforço!", 1158);
      g.fillStyle = T("#44545e"); fonte(g, 600, 28); centro(g, "Agradecemos por você fazer parte do ISCA.", 1203);
      return;
    }
    g.fillStyle = T("#0b2237"); fonte(g, 700, 28); centro(g, F(d, "2ª via"), 1152);
    g.fillStyle = T("#44545e"); fonte(g, 500, 24); centro(g, F(d, "Feita com os dados conferidos. Não traz as notas por módulo."), 1188);
  }
  /* Reserva: se a arte base não carregar, desenha tudo em vetor (2000 × 1500) */
  const desenharVetor = (canvas, d, img, tema) => {
    img = img || {};
    const W = 2000, H = 1500, g = canvas.getContext("2d");
    canvas.width = W; canvas.height = H;
    g.textBaseline = "alphabetic"; espaco(g, 0);
    const T = C._tinta(tema), COR = {}; Object.keys(AZUIS).forEach(k => { COR[k] = T(AZUIS[k]); });
    const veuCor = a => T(`rgba(3, 27, 67, ${a})`);

    // Fundo do mar, com véu escuro no topo para o título
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, T("#0f6fc0")); gr.addColorStop(0.55, COR.panel); gr.addColorStop(1, COR.ink); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const veu = g.createLinearGradient(0, 0, 0, 560); veu.addColorStop(0, veuCor(0.55)); veu.addColorStop(1, veuCor(0.05));
    g.fillStyle = veu; g.fillRect(0, 0, W, 560);
    const veuL = g.createLinearGradient(0, 0, W * 0.6, 0); veuL.addColorStop(0, veuCor(0.45)); veuL.addColorStop(1, veuCor(0));
    g.fillStyle = veuL; g.fillRect(0, 0, W, H);
    bolhas(g, [[1420, 150, 18], [1450, 210, 10], [1900, 110, 16], [1915, 360, 10], [110, 640, 16], [140, 690, 9], [1880, 900, 12]]);

    // Marca e nome do ISCA
    const LX = 108;
    if (img.logo) g.drawImage(img.logo, LX - 4, 62, proporcional(img.logo, 100), 100); else marcaVetor(g, LX, 66, 92);
    g.textAlign = "left"; g.fillStyle = "#fff"; fonte(g, 800, 56); g.fillText("ISCA", LX + 112, 128);
    g.fillStyle = COR.neon; fonte(g, 700, 21); espaco(g, 4); g.fillText(F(d, "DETECTOR LOCAL DE PHISHING"), LX + 114, 162); espaco(g, 0);

    // Título e subtítulo
    g.save(); g.shadowColor = T("rgba(0,20,60,0.45)"); g.shadowBlur = 18; g.shadowOffsetY = 4;
    g.fillStyle = "#fff"; fonte(g, 800, 98); g.fillText(F(d, "Certificado de conclusão"), LX, 330);
    g.restore();
    g.fillStyle = COR.neon; fonte(g, 600, 42); g.fillText(F(d, "Academia ISCA"), LX, 404);

    // Selo da nota final
    const sx = 1672, sy = 238, sr = 196;
    g.save(); g.shadowColor = T("rgba(111,220,255,0.55)"); g.shadowBlur = 40;
    const sg = g.createRadialGradient(sx - 50, sy - 60, 20, sx, sy, sr); sg.addColorStop(0, T("#1668bd")); sg.addColorStop(0.65, T("#0d5fc0")); sg.addColorStop(1, T("#073e93"));
    g.fillStyle = sg; selo(g, sx, sy, sr); g.fill(); g.restore();
    g.strokeStyle = COR.neon; g.lineWidth = 5; selo(g, sx, sy, sr); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 2.5; g.beginPath(); g.arc(sx, sy, sr - 30, 0, Math.PI * 2); g.stroke();
    g.fillStyle = T("#d8f4ff"); fonte(g, 700, 30); espaco(g, 4); centro(g, F(d, "Nota final").toUpperCase(), sy - 62, sx); espaco(g, 0);
    g.fillStyle = "#fff"; const pc = num(d, d.percent) + "%";
    let ps = 118; fonte(g, 800, ps); while (g.measureText(pc).width > sr * 1.62 && ps > 60) { ps -= 4; fonte(g, 800, ps); }
    centro(g, pc, sy + 46, sx);
    const fw = 340, fh = 62, fy = sy + 92;
    const fg = g.createLinearGradient(0, fy, 0, fy + fh); fg.addColorStop(0, T("#9ae9ff")); fg.addColorStop(1, T("#3cbcf0"));
    g.save(); g.shadowColor = T("rgba(0,20,60,0.35)"); g.shadowBlur = 14; g.shadowOffsetY = 4;
    g.fillStyle = fg; rr(g, sx - fw / 2, fy, fw, fh, fh / 2); g.fill(); g.restore();
    g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2; rr(g, sx - fw / 2, fy, fw, fh, fh / 2); g.stroke();
    g.fillStyle = COR.ink; fonte(g, 800, 25); espaco(g, 2); centro(g, F(d, "TRILHA CONCLUÍDA"), fy + 41, sx); espaco(g, 0);

    // Cartão claro do documento, com a borda de cima em onda
    const KX = 160, KW = W - 2 * KX, KT = 478, KB = 1372;
    const cartao = () => { g.beginPath(); g.moveTo(KX, KB - 24); g.lineTo(KX, KT + 30);
      for (let x = KX; x <= KX + KW; x += 8) g.lineTo(x, KT + Math.sin((x - KX) / KW * Math.PI * 2.2) * 22);
      g.lineTo(KX + KW, KB - 24); g.arcTo(KX + KW, KB, KX + KW - 24, KB, 24); g.lineTo(KX + 24, KB); g.arcTo(KX, KB, KX, KB - 24, 24); g.closePath(); };
    g.save(); g.shadowColor = T("rgba(0,20,60,0.35)"); g.shadowBlur = 40; g.shadowOffsetY = 10;
    g.fillStyle = T("rgba(244,251,255,0.93)"); cartao(); g.fill(); g.restore();
    g.strokeStyle = T("rgba(111,220,255,0.9)"); g.lineWidth = 4; cartao(); g.stroke();

    // Corais nos cantos de baixo (atrás dos personagens)
    if (img.coralE) g.drawImage(img.coralE, -20, H - 80 - 250, proporcional(img.coralE, 250), 250);
    if (img.coralD) { const w = proporcional(img.coralD, 250); g.drawImage(img.coralD, W - w + 20, H - 80 - 250, w, 250); }

    // "Certificamos que" + NOME
    g.fillStyle = COR.text; fonte(g, 500, 38); centro(g, F(d, "Certificamos que"), 590);
    const q = C._quebrarNome(d.nome, 1480, (t, s) => { fonte(g, 800, s); return g.measureText(t).width; }, { max: 104, min1: 80, max2: 84, min2: 52 });
    g.fillStyle = COR.ink; fonte(g, 800, q.tamanho);
    if (q.linhas.length === 1) centro(g, q.linhas[0], 712 + (q.tamanho - 104) * 0.2);
    else { const lh = q.tamanho * 1.1; centro(g, q.linhas[0], 712 - lh / 2 + q.tamanho * 0.16); centro(g, q.linhas[1], 712 + lh / 2 + q.tamanho * 0.16); }
    // Ornamento de ondas sob o nome
    [[COR.cyan, 0, 4], [T("rgba(111,220,255,0.9)"), 16, 3]].forEach(([cor, dy, lw]) => {
      g.strokeStyle = cor; g.lineWidth = lw; g.lineCap = "round"; g.beginPath();
      for (let x = -170; x <= 170; x += 4) { const y = 796 + dy + Math.sin(x / 34) * 7 * (1 - Math.abs(x) / 200); if (x === -170) g.moveTo(W / 2 + x, y); else g.lineTo(W / 2 + x, y); }
      g.stroke();
    });
    g.fillStyle = COR.text; fonte(g, 500, 36); centro(g, F(d, C.TRILHA), 884);

    // Os 3 módulos (cartões brancos com barra de progresso)
    const mods = d.modulos || [], gap = 26, mw = 468, mh = 150, my = 936, mx0 = (W - (mods.length * mw + (mods.length - 1) * gap)) / 2;
    mods.forEach((m, i) => {
      const x = mx0 + i * (mw + gap);
      g.save(); g.shadowColor = T("rgba(0,40,90,0.18)"); g.shadowBlur = 18; g.shadowOffsetY = 5;
      g.fillStyle = "#fff"; rr(g, x, my, mw, mh, 20); g.fill(); g.restore();
      g.strokeStyle = COR.line; g.lineWidth = 2; rr(g, x, my, mw, mh, 20); g.stroke();
      g.textAlign = "left"; g.fillStyle = COR.rotulo; fonte(g, 700, 22); espaco(g, 3); g.fillText(F(d, "MÓDULO") + " " + (i + 1), x + 30, my + 46); espaco(g, 0);
      const pt = num(d, m.percent) + "%", nm = F(d, m.nome).replace("Social media,", "Social,"); fonte(g, 800, 42); const pw = g.measureText(pt).width;
      g.textAlign = "right"; g.fillStyle = COR.ink; g.fillText(pt, x + mw - 30, my + 98);
      let ns = 30; fonte(g, 600, ns); while (g.measureText(nm).width > mw - 84 - pw && ns > 18) { ns -= 2; fonte(g, 600, ns); }
      g.textAlign = "left"; g.fillStyle = COR.text; g.fillText(nm, x + 30, my + 96);
      g.fillStyle = T("#dcebf5"); rr(g, x + 30, my + 116, mw - 60, 12, 6); g.fill();
      const f = Math.max(0, Math.min(100, m.percent)) / 100;
      if (f > 0) { const bg = g.createLinearGradient(x + 30, 0, x + mw - 30, 0); bg.addColorStop(0, COR.cyan); bg.addColorStop(1, COR.neon); g.fillStyle = bg; rr(g, x + 30, my + 116, Math.max(12, (mw - 60) * f), 12, 6); g.fill(); }
    });

    // Data, código e aviso
    if (mods.length) dataCodigo(g, d, T, 1166, 34, 1214, 29); else painelSegundaVia(g, d, T);
    g.fillStyle = COR.muted; fonte(g, 400, 23);
    quebra(g, F(d, C.AVISO), 820).forEach((l, i) => centro(g, l, 1262 + i * 31));

    // A turma do ISCA embaixo: Concha e Lumi à esquerda, Tico e Siba à direita
    personagem(g, img.concha, 36, 1394, 222);
    personagem(g, img.lumi, 318, 1384, 160);
    personagem(g, img.tico, 1410, 1388, 175);
    if (img.siba) personagem(g, img.siba, W - proporcional(img.siba, 250) - 30, 1398, 250);

    // Rodapé: faixa azul-marinho com a pílula ISCA e o endereço
    const RY = 1424;
    g.fillStyle = veuCor(0.92); g.fillRect(0, RY, W, H - RY);
    g.fillStyle = T("rgba(111,220,255,0.6)"); g.fillRect(0, RY, W, 3);
    g.fillStyle = COR.neon; rr(g, 74, RY + 18, 124, 40, 20); g.fill();
    g.fillStyle = COR.ink; fonte(g, 800, 22); centro(g, "ISCA", RY + 46, 136);
    g.textAlign = "left"; g.fillStyle = T("#d7eeff"); fonte(g, 500, 25); g.fillText(C.SITE, 226, RY + 47);
    g.textAlign = "right"; g.fillStyle = COR.neon; fonte(g, 700, 24); g.fillText(F(d, "100% local · nada é salvo"), W - 74, RY + 47);
    return canvas;
  };


  /* Certificado sobre a arte do ISCA (assets/academia/certificado-base.webp, 1152 × 864).
     A arte já traz tudo o que é fixo; aqui só entram nome, notas, barras, data e código,
     nas mesmas posições, cores e tamanhos da arte original. Coordenadas em pixels da arte. */
  const ARTE = {
    nome: { cx: 576, base: 412, max: 64, larg: 860, cor: "#163f7f" },
    selo: { cx: 968, base: 173, max: 52, larg: 162 },
    mods: [{ x0: 176, x1: 409 }, { x0: 459, x1: 692 }, { x0: 743, x1: 976 }],
    pct: { base: 590, px: 22, cor: "#173a63" },
    barra: { y: 601, h: 9, trilho: "#cfe1ea", de: "#3c97d1", ate: "#5ad5e3" }
  };
  /* A arte usa um peso mais forte que o Inter 700 local: um contorno fino da mesma cor engrossa a letra */
  function cheio(g, t, x, y, cor, lw) { g.textAlign = "center"; g.fillStyle = cor; g.fillText(t, x, y); g.save(); g.strokeStyle = cor; g.lineWidth = lw; g.lineJoin = "round"; g.strokeText(t, x, y); g.restore(); }
  /* A arte traz os textos fixos em português: em inglês e espanhol eles são apagados e escritos de novo no mesmo lugar */
  function traduzirArte(g, d, T) {
    const cabe = (t, peso, px, larg) => { fonte(g, peso, px); while (g.measureText(t).width > larg && px > 12) fonte(g, peso, --px); };
    // [texto, caixa a apagar, alinhamento, x, linha de base, peso, tamanho, largura, cor, espaço entre letras]
    [["DETECTOR LOCAL DE PHISHING", [220, 156, 478, 36], "left", 235, 183, 700, 25, 460, T("#83e8fa"), 2.6],
     ["Certificado de conclusão", [96, 236, 1160, 112], "left", 108, 319, 700, 92, 1130, "#fff", 0],
     ["Academia ISCA", [94, 364, 334, 54], "left", 108, 404, 600, 38, 420, T("#7addff"), 0],
     ["NOTA FINAL", [1574, 168, 222, 42], "center", 1684, 200, 700, 30, 190, T("#d8f4ff"), 0],
     ["TRILHA CONCLUÍDA", [1524, 354, 322, 44], "center", 1684, 387, 700, 27, 290, T("#054a7c"), 0],
     ["Certificamos que", [826, 526, 348, 62], "center", 1000, 570, 500, 37, 420, T("#0b2237"), 0],
     [C.TRILHA, [440, 842, 1120, 62], "center", 1000, 883, 500, 37, 1090, T("#0b2237"), 0]
    ].concat((d.modulos || []).length ? [305, 797, 1290].flatMap((x, i) => [
      ["MÓDULO " + (i + 1), [x - 16, 954, 180, 32], "left", x, 980, 500, 26, 300, T("#0d5f9c"), 0],
      [["E-mail", "SMS e ligação", "Redes, apps e Wi-Fi"][i], [x - 16, 990, 306, 44], "left", x, 1023, 700, 29, 272, T("#0b2237"), 0]]) : [])
      .forEach(([pt, q, lado, x, y, peso, px, larg, cor, esp]) => {
        const t = F(d, pt).replace("Social media,", "Social,"); if (t === pt) return; // cabe ao lado da nota
        apagarTexto(g, ...q); cabe(t, peso, px, larg - esp * t.length); espaco(g, esp);
        g.textAlign = lado; g.fillStyle = cor; g.fillText(t, x, y); espaco(g, 0);
      });
    apagarTexto(g, 634, 1232, 732, 106);
    g.fillStyle = T("#44545e"); fonte(g, 400, 23); quebra(g, F(d, C.AVISO), 700).forEach((l, i) => centro(g, l, 1261 + i * 31));
  }
  /* tema: id de C.TEMAS (padrão: azul oceano). Sem d.modulos sai a 2ª via. */
  C.desenhar = (canvas, d, img, tema) => {
    img = img || {};
    if (!img.base) return desenharVetor(canvas, d, img, tema);
    const g = canvas.getContext("2d", { willReadFrequently: true }), A2 = ARTE, T = C._tinta(tema);
    canvas.width = C.W; canvas.height = C.H;
    g.imageSmoothingEnabled = true; if ("imageSmoothingQuality" in g) g.imageSmoothingQuality = "high";
    g.drawImage(img.base, 0, 0, C.W, C.H);
    repintarArte(g, tema);
    if (lingua(d) !== "pt") { g.textBaseline = "alphabetic"; traduzirArte(g, d, T); }
    g.save(); g.scale(C.W / 1152, C.H / 864); g.textBaseline = "alphabetic"; espaco(g, 0);

    // Nota final no selo
    const pc = num(d, d.percent) + "%";
    let ps = A2.selo.max; fonte(g, 700, ps); while (g.measureText(pc).width > A2.selo.larg && ps > 30) { ps -= 1; fonte(g, 700, ps); }
    cheio(g, pc, A2.selo.cx, A2.selo.base, "#fff", 1.1);

    // Nome (encolhe e, se precisar, quebra em 2 linhas)
    const N = A2.nome;
    const q = C._quebrarNome(d.nome, N.larg, (t, s2) => { fonte(g, 700, s2); return g.measureText(t).width; }, { max: N.max, min1: 46, max2: 46, min2: 26, passo: 1 });
    fonte(g, 700, q.tamanho);
    const lin = q.linhas.length === 1 ? [[q.linhas[0], N.base]] : (() => { const c = N.base - 23, lh = q.tamanho * 1.12; return [[q.linhas[0], c - lh / 2 + q.tamanho * 0.36], [q.linhas[1], c + lh / 2 + q.tamanho * 0.36]]; })();
    lin.forEach(([t, y]) => cheio(g, t, N.cx, y, T(N.cor), q.tamanho / 55));

    // Notas e barras dos módulos
    (d.modulos || []).slice(0, 3).forEach((m, i) => {
      const M = A2.mods[i], B = A2.barra;
      g.textAlign = "right"; g.fillStyle = T(A2.pct.cor); fonte(g, 700, A2.pct.px); g.fillText(num(d, m.percent) + "%", M.x1 - 1, A2.pct.base);
      g.fillStyle = T(B.trilho); rr(g, M.x0, B.y, M.x1 - M.x0, B.h, B.h / 2); g.fill();
      const f = Math.max(0, Math.min(100, m.percent)) / 100;
      if (f > 0) { const gr = g.createLinearGradient(M.x0, 0, M.x0 + (M.x1 - M.x0) * 0.78, 0); gr.addColorStop(0, T(B.de)); gr.addColorStop(1, T(B.ate)); g.fillStyle = gr; rr(g, M.x0, B.y, Math.max(B.h, (M.x1 - M.x0) * f), B.h, B.h / 2); g.fill(); }
    });

    g.restore();
    if ((d.modulos || []).length) dataCodigo(g, d, T, 1165, 31.25, 1210, 27); else painelSegundaVia(g, d, T);
    if (d.topSemana) tituloTop1(g, d, T);
    return canvas;
  };

  /* ----------------------------- Tela (só no navegador) ----------------------------- */
  if (typeof document === "undefined") return;
  const carregar = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  let imgs = null;
  const ARQ = { base: "academia/certificado-base", logo: "personagens/logo", tico: "personagens/tico-feliz", concha: "personagens/concha-feliz", lumi: "personagens/lumi-feliz", siba: "personagens/siba-feliz", coralE: "oceano/coral-esq", coralD: "oceano/coral-dir" };
  const imagens = () => imgs || (imgs = Promise.all(Object.keys(ARQ).map(k => carregar("assets/" + ARQ[k] + ".webp").then(im => [k, im]))).then(par => { const o = {}; par.forEach(([k, im]) => { if (im) o[k] = im; }); return o; }));
  const fontes = () => (document.fonts && document.fonts.load
    ? Promise.all(["800 92px Inter", "700 22px Inter", "600 32px Inter", "500 28px Inter", "400 23px Inter", '700 30px "JetBrains Mono"'].map(f => document.fonts.load(f).catch(() => null)))
    : Promise.resolve());
  /* PNG: toBlob; sem ele (ou se a tela ficou "suja"), cai para toDataURL */
  const exportar = cv => new Promise((ok, falha) => {
    try {
      if (cv.toBlob) cv.toBlob(b => { if (b) ok({ blob: b, url: URL.createObjectURL(b) }); else { try { ok({ blob: null, url: cv.toDataURL("image/png") }); } catch (e) { falha(e); } } }, "image/png");
      else ok({ blob: null, url: cv.toDataURL("image/png") });
    } catch (e) { falha(e); }
  });
  let atual = null, vez = 0; // { url, blob, cor, baixada } da última imagem (só na memória desta página); vez: descarta desenho atrasado
  let copiado = ""; // o que o ISCA pôs por último na área de transferência: "imagem", "texto" ou nada
  /* Solta a imagem anterior (recomeçar, nova tentativa) */
  A.limparCertificado = () => { vez++; if (atual && atual.blob) URL.revokeObjectURL(atual.url); atual = null; };

  async function gerar(d, tema, valeAinda) {
    await fontes();
    const im = await imagens(), cv = document.createElement("canvas");
    if (!valeAinda()) return null;
    try { C.desenhar(cv, d, im, tema); return await exportar(cv); }
    catch (e) { const c2 = document.createElement("canvas"); C.desenhar(c2, d, {}, tema); return exportar(c2); } // página aberta como arquivo: sem imagens, com a marca desenhada
  }
  function aviso(el, t) { const m = el.querySelector("#ac-cert-msg"); if (m) { m.textContent = ""; setTimeout(() => { m.textContent = t; }, 30); } }
  const arquivo = d => C._nomeArquivo(d.nome, d.concluidoEm, d.segundaVia, atual.cor);
  function baixar(el, d) {
    if (!atual) return;
    const a = document.createElement("a");
    a.href = atual.url; a.download = arquivo(d); a.rel = "noopener";
    document.body.appendChild(a); a.click(); a.remove();
    atual.baixada = true;
    aviso(el, "Pronto: o certificado foi baixado como imagem PNG.");
  }
  /* Copia a imagem da cor escolhida. Só devolve true se o navegador confirmou. */
  function copiarImagem() {
    const nav = G.navigator || {}, img = atual; let p;
    copiado = ""; // se o navegador recusar, o que estiver lá pode ser de outra cor
    try { p = img && img.blob && nav.clipboard && nav.clipboard.write && G.ClipboardItem ? nav.clipboard.write([new G.ClipboardItem({ "image/png": img.blob })]) : Promise.reject(); } catch (e) { p = Promise.reject(e); }
    const fim = p.then(() => { copiado = "imagem"; return img === atual; }, () => false);
    return Promise.race([fim, new Promise(r => setTimeout(() => r(false), 4000))]); // navegador que nem confirma nem recusa
  }
  /* O aviso da caixa acompanha o que está copiado agora */
  function pintarCopia(el) { const p = el.querySelector("#ac-passos-cola"); if (p) p.hidden = copiado !== "imagem" || noCelular(); }
  function copiar(el) {
    const ta = el.querySelector("#ac-linkedin"); if (!ta) return;
    const deu = () => {
      const perdeu = copiado === "imagem"; copiado = "texto"; pintarCopia(el);
      aviso(el, perdeu ? "Texto copiado. Ele ficou no lugar da imagem: no post, use o arquivo baixado." : "Texto copiado. Agora é só colar no post.");
    };
    const manual = () => { ta.focus(); ta.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) { ok = false; } if (ok) deu(); else aviso(el, "Não deu para copiar sozinho: o texto está selecionado, use Ctrl+C (ou toque e segure)."); };
    if (G.navigator && navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(deu, manual); else manual();
  }

  const noCelular = () => !!(G.matchMedia && G.matchMedia("(hover: none) and (pointer: coarse)").matches);
  let preparando = false;
  function compartilhar(el, d) {
    if (preparando) return;
    const texto = el.querySelector("#ac-linkedin").value, blob = atual && atual.blob, nav = G.navigator || {};
    if (blob && noCelular() && nav.share && nav.canShare) {
      const files = [new File([blob], "certificado-academia-isca.png", { type: "image/png" })];
      if (nav.canShare({ files })) {
        // alguns aplicativos ficam só com a imagem: o texto vai também para a área de transferência
        let temTexto = false;
        if (nav.clipboard && nav.clipboard.writeText) nav.clipboard.writeText(texto).then(() => { temTexto = true; copiado = "texto"; }, () => {});
        nav.share({ files, text: texto }).then(
          () => aviso(el, temTexto ? "Se o texto não aparecer no post, é só colar: ele já está copiado." : "Se o texto não aparecer no post, volte aqui e use Copiar texto."),
          e => { if (!e || e.name !== "AbortError") aviso(el, "O celular não abriu o compartilhar. Baixe o certificado e copie o texto."); });
        return;
      }
    }
    // Tudo fica pronto ANTES de abrir o LinkedIn, e quem abre é o botão da caixa de passos
    const caixa = el.querySelector("#ac-passos"), minha = vez;
    preparando = true;
    copiarImagem().then(() => {
      preparando = false;
      if (minha !== vez || !el.isConnected) return; // trocou a cor ou saiu da tela no meio
      const tem = !!atual;
      if (tem && !atual.baixada) baixar(el, d);
      el.querySelector("#ac-passos-foto").hidden = !tem;
      if (tem) el.querySelector("#ac-passos-arq").textContent = arquivo(d);
      pintarCopia(el);
      caixa.hidden = false;
      aviso(el, tem ? "A imagem foi baixada. Siga os passos abaixo." : "A imagem não ficou pronta neste navegador: o post vai só com o texto.");
      el.querySelector("#ac-passos-t").focus();
      caixa.scrollIntoView({ block: "nearest" });
    });
  }
  let refazer = null; // desenha a imagem de novo no idioma escolhido
  if (K.i18n && K.i18n.aoMudar) K.i18n.aoMudar(() => { if (refazer) refazer(); });
  let repintar = null; // refaz títulos e texto quando o idioma muda
  function ligarPost(el, d) {
    const q = s => el.querySelector(s), meu = q("#ac-titulo-meu"), ta = q("#ac-linkedin"), sem = q("#ac-semnome");
    if (!meu || !ta) return;
    const pintar = () => {
      const tit = C._titulos(d), r = q('[name="ac-titulo"]:checked'), eMeu = !!r && r.value === "meu";
      el.querySelectorAll("[data-titulo]").forEach(s => { s.textContent = tit[+s.dataset.titulo]; });
      meu.hidden = !eMeu;
      const tirou = eMeu && C._semNome(meu.value, d.nome) !== C._semNome(meu.value, "");
      const msg = tirou ? "Tirei seu nome do texto: ele já está na imagem." : "";
      if (sem.dataset.m !== msg) { sem.dataset.m = msg; sem.textContent = msg; }
      ta.value = C._textoLinkedIn(d, eMeu ? meu.value : tit[r ? +r.value : 0]);
      q("#ac-passos-abrir").href = C._urlPost(ta.value);
    };
    el.querySelectorAll('[name="ac-titulo"]').forEach(r => { r.onchange = () => { pintar(); if (r.value === "meu") meu.focus(); }; });
    meu.oninput = pintar;
    repintar = () => { if (el.isConnected) pintar(); else repintar = null; };
    pintar();
    q("#ac-passos").hidden = true;
    const cel = noCelular();
    q("#ac-post-marca").hidden = !cel; // no computador, esse passo está na caixa
    if (cel) q("#ac-post-dica").textContent = "Escolha o LinkedIn na lista do celular: a imagem vai junto e o texto fica copiado. Nada é publicado sem você confirmar lá.";
    q('[data-cert="compartilhar"]').onclick = () => compartilhar(el, d);
    q('[data-cert="copiar"]').onclick = () => copiar(el);
    const p = q('[data-cert="perfil"]'); p.href = C._urlPerfil(d);
    p.onclick = () => aviso(el, "Se o formulário abrir vazio, escreva Academia ISCA no nome e ISCA na organização.");
  }
  if (typeof MutationObserver !== "undefined") new MutationObserver(() => { if (repintar) repintar(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

  /* Prévia, cores e botões: o mesmo caminho para o certificado novo e para a 2ª via */
  function mostrar(d, el) {
    const prev = el.querySelector("#ac-cert-prev"), bt = el.querySelector('[data-cert="baixar"]'), bs = el.querySelector('[data-cert="compartilhar"]');
    const cores = el.querySelectorAll('[name="ac-cor"]');
    ligarPost(el, d);
    if (bt) bt.onclick = () => baixar(el, d);
    const pintar = (tema, idioma) => {
      if (C._tema(tema).reservado) tema = C.TEMAS[0].id;
      const passos = el.querySelector("#ac-passos"), refaz = !!passos && !passos.hidden; // os passos falam da imagem da cor antiga
      if (refaz) passos.hidden = true;
      A.limparCertificado();
      const minha = vez, vale = () => minha === vez && el.isConnected;
      if (bs) bs.disabled = true; // só até a imagem ficar pronta
      if (bt) bt.disabled = true;
      const msg = el.querySelector("#ac-cert-msg"); if (msg) msg.textContent = "";
      gerar(d, tema, vale).then(r => {
        if (!r) return;
        if (!vale()) { if (r.blob) URL.revokeObjectURL(r.url); return; }
        atual = r; r.cor = C._tema(tema).id;
        if (refaz) aviso(el, idioma ? "A imagem mudou. Clique em Compartilhar no LinkedIn de novo para levar a nova." : "Você trocou a cor. Clique em Compartilhar no LinkedIn de novo para levar a imagem nova.");
        if (prev) {
          const im = new Image();
          im.className = "ac-cert-img"; im.width = C.W; im.height = C.H; im.alt = C._textoAlt(d); im.src = r.url;
          prev.textContent = ""; prev.appendChild(im);
        }
        if (bt) bt.disabled = false;
        if (bs) bs.disabled = false;
      }).catch(() => { if (!vale()) return; if (bs) bs.disabled = false; if (prev) prev.textContent = "Não foi possível desenhar o certificado neste navegador."; });
    };
    cores.forEach(r => { r.onchange = () => { if (r.checked) pintar(r.value); }; });
    const daVez = idioma => { const c = Array.from(cores).find(r => r.checked); pintar(c ? c.value : C.TEMAS[0].id, idioma); };
    refazer = () => { if (el.isConnected) daVez(true); else refazer = null; };
    daVez();
  }
  /* Chamado pelo motor na tela de resultado, quando a trilha libera o certificado */
  A.onCertificado = (d, el) => { if (el && d && typeof A._libera === "function" && A._libera(d)) mostrar(d, el); };
  /* Chamado por "Conferir um certificado" quando o código bate: d = _conferir(...).dados */
  A.onSegundaVia = (d, el) => { if (el && d && d.segundaVia) mostrar(d, el); };
})();
