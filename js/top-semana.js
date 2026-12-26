/* =====================================================================
   ISCA — Top da semana (lista escrita à mão, sem servidor)

   COMO COLOCAR UMA PESSOA NO TOP
   1. Só entra quem pediu e concordou em ter o nome publicado aqui (o arquivo é público).
   2. No site: Academia > Conferir um certificado. Se ele for desta semana, aparece "Sou o Kaio":
      copie a linha pronta e abra a lista no GitHub.
   3. Cole a linha dentro de "pessoas" e salve (Commit changes). Em poucos minutos ela aparece no site:
        { nome: "Nome que a pessoa escolheu", percentual: 91.7, data: "2026-12-26" },
   4. A ordem não importa: o ISCA ordena pela nota e mostra no máximo 10.
   5. A semana vai de segunda a domingo e vira sozinha: linha de outra semana some da tela.
   Se a pessoa pedir para sair, apague a linha dela.

   LINKEDIN DO AUTOR
   Em "linkedin", ponha o endereço completo, no formato https://www.linkedin.com/in/seu-endereco
   Vazio (ou em outro formato), a frase do rodapé aparece sem link.
   ===================================================================== */
(function (K) {
  "use strict";
  const DADOS = {
    linkedin: "https://www.linkedin.com/in/kaio-zunarelli-tramario/",
    pessoas: [
    ]
  };

  const T = (K.topSemana = { DADOS, MAX: 10 });
  /* Só aceita um perfil do LinkedIn; qualquer outro endereço vira "" (sem link) */
  T._linkedin = u => (typeof u === "string" && /^https:\/\/www\.linkedin\.com\/in\/[A-Za-z0-9%_-]{3,150}\/?$/.test(u) ? u : "");
  const numero = v => typeof v === "number" && Number.isFinite(v);
  const nota = p => {
    const n = numero(p.percentual) ? p.percentual : numero(p.acertos) && numero(p.total) && p.total > 0 && p.acertos >= 0 ? p.acertos / p.total * 100 : NaN;
    return n >= 0 && n <= 100 ? Math.round(n * 10) / 10 : null;
  };
  /* Semana de segunda a domingo que contém o dia (horário do aparelho) */
  T._semana = q => { const d = new Date(q.getFullYear(), q.getMonth(), q.getDate()), i = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return { ini: i, fim: new Date(i.getFullYear(), i.getMonth(), i.getDate() + 6) }; };
  T._dia = t => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || "")); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 ? d : null; };
  T._naSemana = (t, agora) => { const d = T._dia(t), s = T._semana(agora || new Date()); return !!d && d >= s.ini && d <= s.fim; };
  T._linha = o => `{ nome: ${JSON.stringify(String(o.nome).replace(/\s+/g, " ").trim())}, percentual: ${o.percentual}, data: "${o.data}" },`;
  const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  T._periodo = q => { const { ini, fim } = T._semana(q); return ini.getDate() + (ini.getMonth() === fim.getMonth() ? "" : " de " + MES[ini.getMonth()]) + " a " + fim.getDate() + " de " + MES[fim.getMonth()]; };
  /* Da maior nota para a menor. Nota igual = mesma posição (1, 1, 3), em ordem alfabética.
     empate: a nota do último lugar continua fora da lista (mais de 10 pessoas). */
  T._ordenar = pessoas => {
    const l = (Array.isArray(pessoas) ? pessoas : []).filter(p => p && typeof p.nome === "string" && p.nome.trim())
      .map(p => ({ nome: Array.from(p.nome.replace(/\s+/g, " ").trim()).slice(0, 60).join(""), nota: nota(p) })).filter(p => p.nota !== null)
      .sort((a, b) => b.nota - a.nota || a.nome.localeCompare(b.nome, "pt-BR"));
    l.forEach((p, i) => { p.lugar = i && l[i - 1].nota === p.nota ? l[i - 1].lugar : i + 1; });
    const linhas = l.slice(0, T.MAX), fora = l[T.MAX];
    return { linhas, empate: !!fora && fora.nota === linhas[T.MAX - 1].nota };
  };

  /* Monta o quadro só com textContent: nome nenhum vira HTML */
  T._montar = (doc, alvo, dados, agora) => {
    agora = agora || new Date();
    const el = (tag, cls, txt) => { const x = doc.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };
    const { linhas, empate } = T._ordenar((dados.pessoas || []).filter(p => p && T._naSemana(p.data, agora))), url = T._linkedin(dados.linkedin);
    alvo.textContent = "";
    const h = el("h3", "ac-q", "Top da semana"); h.id = "top-semana-t"; alvo.appendChild(h);
    if (!linhas.length) alvo.appendChild(el("p", "top-vazio", "O top desta semana ainda está vazio. Pode ser você."));
    else {
      alvo.appendChild(el("p", "top-periodo", T._periodo(agora)));
      const ol = el("ol", "top-lista"); ol.setAttribute("role", "list");
      linhas.forEach(p => {
        const li = el("li");
        li.appendChild(el("span", "top-lugar", p.lugar + "º"));
        li.appendChild(el("span", "top-nome", p.nome));
        li.appendChild(el("b", "top-nota", String(p.nota).replace(".", ",") + "%"));
        ol.appendChild(li);
      });
      alvo.appendChild(ol);
      if (empate) alvo.appendChild(el("p", "top-periodo", "Mais gente empatou com a nota do último lugar."));
    }
    const pe = el("p", "top-rodape");
    pe.appendChild(el("span", "", "Quer aparecer no top da semana?"));
    pe.appendChild(doc.createTextNode(" "));
    const manda = el(url ? "a" : "span", "", "Mande seu certificado para Kaio Zunarelli Tramario no LinkedIn.");
    if (url) { manda.href = url; manda.target = "_blank"; manda.rel = "noopener noreferrer"; }
    pe.appendChild(manda);
    if (url) pe.appendChild(el("small", "", "No perfil, clique em Mensagem. Se esse botão não aparecer, clique em Conectar primeiro."));
    alvo.appendChild(pe);
  };

  if (typeof document === "undefined" || !document.createElement) return;
  const iniciar = () => { const a = document.getElementById("top-semana"); if (a) T._montar(document, a, DADOS); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})(window.ISCA = window.ISCA || {});
