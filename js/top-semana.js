/* =====================================================================
   ISCA — Top da semana (lista escrita à mão, sem servidor)

   COMO COLOCAR UMA PESSOA NO TOP
   1. Só entra quem pediu e concordou em ter o nome publicado aqui (o arquivo é público).
   2. Em "semana", escreva o período. Exemplo: "14 a 20 de dezembro".
   3. Em "pessoas", ponha uma linha por pessoa, com vírgula no fim. Vale um destes dois jeitos:
        { nome: "Nome que a pessoa escolheu", percentual: 91.7 },
        { nome: "Nome que a pessoa escolheu", acertos: 11, total: 12 },
   4. A ordem não importa: o ISCA ordena pela nota e mostra no máximo 10.
   5. Semana nova: troque "semana" e apague as linhas antigas.
   Se a pessoa pedir para sair, apague a linha dela.

   LINKEDIN DO AUTOR
   Em "linkedin", ponha o endereço completo, no formato https://www.linkedin.com/in/seu-endereco
   Vazio (ou em outro formato), a frase do rodapé aparece sem link.
   ===================================================================== */
(function (K) {
  "use strict";
  const DADOS = {
    linkedin: "",
    semana: "",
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
  T._montar = (doc, alvo, dados) => {
    const el = (tag, cls, txt) => { const x = doc.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };
    const { linhas, empate } = T._ordenar(dados.pessoas), url = T._linkedin(dados.linkedin);
    alvo.textContent = "";
    const h = el("h3", "ac-q", "Top da semana"); h.id = "top-semana-t"; alvo.appendChild(h);
    if (!linhas.length) alvo.appendChild(el("p", "top-vazio", "O top desta semana ainda está vazio. Pode ser você."));
    else {
      if (typeof dados.semana === "string" && dados.semana.trim()) alvo.appendChild(el("p", "top-periodo", dados.semana.trim()));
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
    const manda = el(url ? "a" : "span", "", "Mande seu resultado para o Kaio no LinkedIn.");
    if (url) { manda.href = url; manda.target = "_blank"; manda.rel = "noopener noreferrer"; }
    pe.appendChild(manda);
    alvo.appendChild(pe);
  };

  if (typeof document === "undefined" || !document.createElement) return;
  const iniciar = () => { const a = document.getElementById("top-semana"); if (a) T._montar(document, a, DADOS); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})(window.ISCA = window.ISCA || {});
