/* =====================================================================
   ISCA — Top da semana (lista escrita à mão, sem servidor)

   COMO COLOCAR UMA PESSOA NO TOP
   1. Só entra quem pediu e concordou em ter o nome publicado aqui (o arquivo é público).
   2. A pessoa manda o certificado para o autor. Os dados vão para um arquivo JSON FORA do projeto
      e a ferramenta do dono confere os códigos, ordena e escreve as linhas:
        node tools/top-semana.js caminho/dos/certificados.json
   3. Cole as linhas dentro de "pessoas":
        { nome: "Nome que a pessoa escolheu", percentual: 91.7, data: "2026-12-26", hora: "14:32", dica: false },
      FOTO (opcional, só se a pessoa também deixou publicar a foto): python tools/foto-top.py foto.jpg nome-curto
      e acrescente na linha dela: foto: "assets/top/nome-curto.webp". Sem foto, aparecem as iniciais.
   4. A ordem não importa: o ISCA ordena pela nota e mostra no máximo 10. "hora" e "dica" são opcionais
      e só servem para desempatar: antes quem não usou dica da Lumi, depois quem terminou primeiro.
      Se faltar o dado de alguém do empate, todos ficam na mesma posição.
   5. A semana vai de segunda a domingo e vira sozinha: linha de outra semana some da tela.
   Se a pessoa pedir para sair, apague a linha e a foto dela.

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
  /* Foto: só arquivo do próprio site, dentro de assets/top */
  T._foto = f => (typeof f === "string" && /^assets\/top\/[a-z0-9-]{1,40}\.webp$/.test(f) ? f : "");
  T._iniciais = n => { const p = n.split(" ").filter(x => /^[\p{L}\p{N}]/u.test(x) && !/^(?:d[aeo]s?|e)$/i.test(x)), l = p.length > 1 ? [p[0], p[p.length - 1]] : p; return l.map(x => Array.from(x)[0]).join("").toUpperCase(); };
  const numero = v => typeof v === "number" && Number.isFinite(v);
  const nota = p => {
    const n = numero(p.percentual) ? p.percentual : numero(p.acertos) && numero(p.total) && p.total > 0 && p.acertos >= 0 ? p.acertos / p.total * 100 : NaN;
    return n >= 0 && n <= 100 ? Math.round(n * 10) / 10 : null;
  };
  /* Semana de segunda a domingo que contém o dia (horário do aparelho) */
  T._semana = q => { const d = new Date(q.getFullYear(), q.getMonth(), q.getDate()), i = new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getDay() + 6) % 7); return { ini: i, fim: new Date(i.getFullYear(), i.getMonth(), i.getDate() + 6) }; };
  T._dia = t => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(t || "")); if (!m) return null; const d = new Date(+m[1], +m[2] - 1, +m[3]); return d.getMonth() === +m[2] - 1 ? d : null; };
  T._naSemana = (t, agora) => { const d = T._dia(t), s = T._semana(agora || new Date()); return !!d && d >= s.ini && d <= s.fim; };
  const MES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  T._periodo = q => { const { ini, fim } = T._semana(q); return ini.getDate() + (ini.getMonth() === fim.getMonth() ? "" : " de " + MES[ini.getMonth()]) + " a " + fim.getDate() + " de " + MES[fim.getMonth()]; };
  /* Momento da conclusão ("AAAA-MM-DDHH:MM"), para comparar como texto; sem data e hora válidas, "" */
  const fim = p => (T._dia(p.data) && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.hora || "") ? p.data + p.hora : "");
  /* Da maior nota para a menor. Nota igual: antes quem não usou dica da Lumi, depois quem terminou primeiro.
     Cada critério só vale se TODOS os empatados têm o dado; senão, mesma posição (1, 1, 3), em ordem alfabética.
     empate: alguém na posição do último lugar ficou fora da lista. desempate: algum empate de nota foi resolvido. */
  T._ordenar = pessoas => {
    const l = (Array.isArray(pessoas) ? pessoas : []).filter(p => p && typeof p.nome === "string" && p.nome.trim())
      .map(p => ({ nome: Array.from(p.nome.replace(/\s+/g, " ").trim()).slice(0, 60).join(""), nota: nota(p), dica: typeof p.dica === "boolean" ? p.dica : null, fim: fim(p), foto: T._foto(p.foto) })).filter(p => p.nota !== null);
    const separa = (g, chave) => [...new Set(g.map(chave))].sort((a, b) => (a < b ? -1 : 1)).map(v => g.filter(p => chave(p) === v));
    const grupos = separa(l, p => -p.nota)
      .flatMap(g => (g.every(p => p.dica !== null) ? separa(g, p => +p.dica).flatMap(h => (h.every(p => p.fim) ? separa(h, p => p.fim) : [h])) : [g]));
    let antes = 0;
    const todos = grupos.flatMap(g => { const lugar = antes + 1; antes += g.length; return g.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR")).map(p => ({ nome: p.nome, nota: p.nota, lugar, foto: p.foto })); });
    const linhas = todos.slice(0, T.MAX), fora = todos[T.MAX];
    return { linhas, empate: !!fora && fora.lugar === linhas[T.MAX - 1].lugar, desempate: linhas.some((p, i) => i && p.nota === linhas[i - 1].nota && p.lugar !== linhas[i - 1].lugar) };
  };

  /* Monta o quadro só com textContent: nome nenhum vira HTML */
  T._montar = (doc, alvo, dados, agora) => {
    agora = agora || new Date();
    const el = (tag, cls, txt) => { const x = doc.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };
    const { linhas, empate, desempate } = T._ordenar((dados.pessoas || []).filter(p => p && T._naSemana(p.data, agora))), url = T._linkedin(dados.linkedin);
    alvo.textContent = "";
    const h = el("h3", "ac-q", "Top da semana"); h.id = "top-semana-t"; alvo.appendChild(h);
    if (!linhas.length) alvo.appendChild(el("p", "top-vazio", "O top desta semana ainda está vazio. Pode ser você."));
    else {
      alvo.appendChild(el("p", "top-periodo", T._periodo(agora)));
      const ol = el("ol", "top-lista"); ol.setAttribute("role", "list");
      linhas.forEach(p => {
        const li = el("li"); li.dataset.lugar = p.lugar;
        li.appendChild(el("span", "top-lugar", p.lugar + "º"));
        const rosto = el("span", "top-foto", T._iniciais(p.nome)); rosto.setAttribute("aria-hidden", "true"); // o nome já está escrito ao lado
        if (p.foto) { const im = el("img"); im.alt = ""; im.width = im.height = 48; im.addEventListener("error", () => im.remove()); im.src = p.foto; rosto.appendChild(im); }
        li.appendChild(rosto);
        const nome = el("span", "top-nome", p.nome); if (p.lugar === 1) nome.appendChild(el("small", "", "Primeiro lugar da semana"));
        li.appendChild(nome);
        li.appendChild(el("b", "top-nota", String(p.nota).replace(".", ",") + "%"));
        ol.appendChild(li);
      });
      alvo.appendChild(ol);
      if (desempate) alvo.appendChild(el("p", "top-periodo", "Nota igual: vem antes quem não usou dica da Lumi e, depois, quem terminou primeiro."));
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
