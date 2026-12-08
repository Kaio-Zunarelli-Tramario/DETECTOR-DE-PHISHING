# BASE_CONHECIMENTO_ISCA.md

Conhecimento extraído de vídeos sobre phishing e cruzado com o motor do ISCA.

- Cada item diz em qual vídeo apareceu, como em [V8].
- A classificação mostra a situação do ISCA:
  - **[JÁ COBERTO]**: o motor já detecta.
  - **[LACUNA]**: o motor ainda não detecta.
  - **[INVIÁVEL OFFLINE]**: precisaria de internet para checar.
  - **[FORA DO ESCOPO]**: não é sobre e-mail ou link.
- As lacunas foram testadas no motor atual com e-mails de exemplo antes de serem classificadas, em vez de deduzidas.

## Lote 1 — 08/12/2026

| # | Vídeo | Transcrição |
|---|---|---|
| V1 | [O que é Phishing? (2 min)](https://youtu.be/SwAqZP6xTPo) | lida |
| V2 | [Pyphisher/Zphisher na prática](https://youtu.be/V3VOsESaOa0) | lida |
| V3 | [Phishing (aula para concurso)](https://youtu.be/wQe7nYyMBFM) | lida |
| V4 | [Todos os ataques hackers em 8 minutos](https://youtu.be/STYZMENZ9mQ) | lida |
| V5 | [Phishing e Pharming](https://youtu.be/6OHKRA8T18I) | lida |
| V6 | [Os 5 tipos de phishing mais comuns](https://youtu.be/SLKUk8RbjaQ) | lida |
| V7 | [What is phishing (5 tipos)](https://youtu.be/XIe27xh_N0A) | lida |
| V8 | [Como funciona um phishing por dentro — análise de cabeçalhos](https://youtu.be/kyLkmPsEAbU) | lida (espanhol) |
| V9 | [O pior e-mail de phishing que já vi](https://youtu.be/QRN3t1_paTY) | lida (inglês) |
| V10 | [Phishing: tudo o que você precisa saber](https://youtu.be/eqhd8HTFrdA) | lida |
| V11 | [Pyphisher: desmascarando ataques](https://youtu.be/K6PwnqSWoSk) | lida |
| V12 | [Como invadem Instagram e TikTok](https://youtu.be/s7z5Lo30lOM) | lida |
| V13 | [Como fazer uma campanha de phishing](https://youtu.be/Loz0_UH2lQI) | **NÃO LIDA**: o vídeo não tem legenda nem transcrição no YouTube. A descrição só diz que usa o Gophish. Falta colar a transcrição. |
| V14 | [Como reconhecer e-mails de phishing](https://youtu.be/zVwbHe1ATjA) | lida (73 s, espanhol) |

---

## 1. Vetores de phishing de e-mail

| Técnica / sinal | Fonte | ISCA |
|---|---|---|
| Urgência + autoridade ("conta suspensa em 24 h", "pontos expiram hoje", "CNH será suspensa") | V1, V7, V8, V10, V12 | [JÁ COBERTO] `urgency`, `threat`, `account_alert`, `br_baits` |
| Fatura ou documento falso como isca | V1, V8 | [JÁ COBERTO] `financial`, `risky_file` |
| Taxa de encomenda dos Correios (boleto de R$ 10–20) | V10 | [JÁ COBERTO] `fact_correios` / `fact_receita` |
| Pontos do banco "expirando" (590 mil pontos) | V10 | [JÁ COBERTO] `br_baits` |
| CNH em suspensão em nome do Detran | V10 | [JÁ COBERTO] marca Detran/gov.br + `threat` |
| Alerta de "login suspeito" com dispositivo e cidade | V10, V12 | [JÁ COBERTO] `account_alert` |
| **"IP do acesso" de rede interna** (192.168.x.x) no alerta falso | V10 | **[LACUNA L3]** (testado: nenhum sinal) |
| Remetente com números ou domínio esquisito (`mercadopago019329@…`) | V10 | [JÁ COBERTO] `sender_digits`, `sender_lookalike` |
| Homóglifo no domínio (`contos0` com zero) | V8 | [JÁ COBERTO] `lookalike` (deHomoglyph) |
| Remetente falsificado (spoofing do From, enviado com SET) | V10, V12 | [JÁ COBERTO] pelos cabeçalhos (`auth_fail`). Sem cabeçalho, só pelo conteúdo |
| **Anexo com dupla extensão** (`fatura.pdf.html`) e Content-Type diferente | V8 | **[LACUNA L2]** (hoje só `risky_file`, por ser .html) |
| Anexo HTML que é uma página de login (HTML smuggling) | V8, V9 | **[LACUNA L8]**: o parser lista o nome do anexo, mas não lê o conteúdo |
| **Notificação verdadeira da plataforma usada como isca** (o golpista põe "Your account will be locked in 24 hours" + o site dele no *nome da empresa* de um convite real do Facebook Business) | V9 | **[LACUNA L5]**: hoje pega pela ameaça (72%), mas não explica o truque, e o desconto de "remetente oficial" pode esconder outros casos |
| Pedido de troca de dados bancários (fornecedor/MITM) | V4 | [JÁ COBERTO] `bank_change` |
| CEO pedindo algo urgente (whaling/BEC) | V6, V10 | [JÁ COBERTO] `bec` |
| Spear phishing (recrutador no LinkedIn com contrato) | V7 | [JÁ COBERTO] em parte (vaga + taxa, `install`) |
| Clone phishing (cópia de um e-mail real com outro link ou anexo) | V6 | [INVIÁVEL OFFLINE]: sem histórico da caixa. Contorno: o usuário colar o e-mail antigo para comparar (futuro) |
| Herança, princesa, loteria em que você nunca jogou | V7, V14 | [JÁ COBERTO] `advance_fee`, `prize` |
| Empresa pedindo dados que ela já tem | V14 | [JÁ COBERTO] `personal_data` |
| E-mail sem logo, só texto, fonte estranha, "São paulo" minúsculo | V10 | [JÁ COBERTO] em parte (`format`). Fonte e logo só existem no print, não no texto |
| E-mail na caixa de spam ou com aviso do provedor | V10 | **[LACUNA L4]** (testado: "Tenha cuidado com esta mensagem" não gera sinal) |

## 2. Vetores de URLs / links maliciosos

| Técnica / sinal | Fonte | ISCA |
|---|---|---|
| Texto do link mostra um site, o `href` leva a outro (texto "gov.br" → `…us-central1.run.app`) | V8, V10 | [JÁ COBERTO] com .eml, HTML ou extensão (`anchors`). No print não dá para ver o `href` |
| Hospedagem em nuvem (Cloud Run, Vercel, Cloudflare Pages) | V9, V10 | [JÁ COBERTO] `FREE_HOSTING` (run.app, vercel.app, pages.dev) |
| Túnel temporário do kit (Cloudflare Tunnel) | V2, V11 | [JÁ COBERTO] `trycloudflare.com` |
| **Outros túneis dos kits**: LocalXpose (`loclx.io`), localtunnel (`loca.lt`), localhost.run (`lhr.life`), serveo, pinggy, devtunnels | V2, V11 | **[LACUNA L1]** (testado: 68% só por "login" na URL, sem sinal de túnel) |
| URL mascarada com `@` (`https://facebook-login@xxxx.lhr.life`) | V11 | [JÁ COBERTO] "Caractere @ antes do domínio" |
| Typosquatting (`gooogle`, `arnazon`) | V4 | [JÁ COBERTO] Levenshtein + Tranco |
| Subdomínios numerados da mesma campanha (`support58.`, `support93.`) | V9 | [JÁ COBERTO] em parte (`sender_digits` / hífens e números) |
| **Link para ccTLD estrangeiro com marca brasileira** (`….in.ua` para o Mercado Pago) | V10 | **[LACUNA L6]** (testado: nenhum sinal na URL) |
| Página `.php?id=` | V8 | [JÁ COBERTO] em parte (palavras de isca, open redirect) |
| QR Code com o link do kit | V2 | [JÁ COBERTO] OCR + leitura de QR |
| Mesmo link estranho em todos os botões | V10 | [LACUNA L7] (baixa prioridade) |
| Só abrir o link já entrega IP, cidade, sistema e navegador | V2, V11, V9 | [UX L10]: não é sinal, é orientação |
| Depois da senha, a vítima é jogada no site verdadeiro (recuperação de senha) | V2, V11 | [UX L10] |
| Página falsa pede a senha duas vezes, depois o 2FA, depois "espere 30 s" | V9 | [INVIÁVEL OFFLINE]: o ISCA não abre o site. Vai para a Biblioteca como explicação |
| Dados mandados para o Telegram, geolocalização por IP (ipapi), cifra CryptoJS (`Salted__`) | V9 | [INVIÁVEL OFFLINE] para links. **Viável** dentro de anexo HTML (L8) |
| Idade do domínio | — | [INVIÁVEL OFFLINE]: já existe o botão de consulta manual (registro.br / ICANN) |
| Pharming / envenenamento de DNS (digita o site certo e cai no falso) | V3, V4, V5 | [INVIÁVEL OFFLINE] e fora do e-mail. Contorno: orientar a usar o app oficial, desconfiar se o certificado der erro e não confiar só no cadeado |

## 3. Análise de cabeçalhos & autenticação

| Técnica / sinal | Fonte | ISCA |
|---|---|---|
| SPF fail (o IP de origem não está autorizado no DNS do domínio) | V8 | [JÁ COBERTO] `auth_fail` (crítico) |
| DKIM ausente (`dkim=none`): empresa real que manda alerta em massa assina | V8 | [JÁ COBERTO] `auth_fail`, mas `none` sozinho pesa só 8. **Refinar:** subir para alto quando o e-mail fala em nome de marca ou é alerta de conta |
| DMARC fail (From não alinhado com SPF/DKIM) | V8 | [JÁ COBERTO] |
| SPF, DKIM e DMARC passando **não** provam que é seguro: o golpista pode configurar o domínio falso dele | V8 | [JÁ COBERTO]: o `trust` só soma DMARC=pass como fator a favor, e o domínio falso continua sendo checado. Vale deixar isso claro na explicação |
| HELO é só uma afirmação. O IP de origem registrado pelo servidor é o único fato | V8 | [LACUNA L9] em parte: o domínio do HELO/Received e o do Return-Path não passam pelo detector de imitação |
| Return-Path de outro domínio | V8 | [JÁ COBERTO] `return_path` (baixo, 4). **Refinar** em L9: crítico quando o domínio imita uma marca |
| Reply-To diferente do remetente | V8 | [JÁ COBERTO] `reply_to` (alto) |
| Content-Type real ≠ extensão do anexo | V8 | **[LACUNA L2]** |
| Reputação do IP de origem | V8 | [INVIÁVEL OFFLINE]. Contorno: IP privado/reservado ou de documentação (203.0.113.x) no `Received` mais externo é sinal local |

## 4. Engenharia social & gatilhos psicológicos

- **Urgência e medo:** conta bloqueada, CNH suspensa, "agir imediatamente" [V1, V7, V10]. **[JÁ COBERTO]**
- **Confiança e autoridade:** fingir ser banco, governo, chefe ou parente [V1, V6, V10]. **[JÁ COBERTO]**
- **Ganância:** pontos, prêmio, herança, "dinheiro de graça" [V10, V11, V14]. **[JÁ COBERTO]**
- **Curiosidade:** pendrive "bônus salarial" no estacionamento [V4]. **[FORA DO ESCOPO]**, mas vale uma dica na Biblioteca.
- **Golpe em massa x direcionado:** em massa (scam), direcionado (spear), executivos (whaling), cópia de um e-mail real (clone) e por voz (vishing, já com voz clonada por IA) [V6, V7].
  - Vishing: **[FORA DO ESCOPO]** do e-mail. A dica é desligar e ligar de volta pelo número oficial (o ISCA já tem `callback`).
- **Prender a vítima no processo:** pedir a senha de novo, depois o 2FA e depois "aguarde 30 s", para ela insistir [V9]. Vai para a Biblioteca.
- **Spam e avisos do provedor:** se o Gmail ou o Outlook já avisaram, a mensagem tem motivo para estar ali [V10]. **[LACUNA L4]**
- **Fora do escopo do ISCA** [V4]: clickjacking, DDoS, força bruta, SQLi, XSS, IoT, zero-day, cadeia de suprimentos, ameaça interna. A Biblioteca pode citar credential stuffing (senha repetida) e SIM swap como motivo para 2FA por app [V4, V12].

---

## 5. Especificação das lacunas (100% no navegador)

### L1 — Túneis temporários dos kits de phishing
- **Lógica:** a lista `K.TUNNELS` reúne:
  - os domínios já listados: `trycloudflare.com`, `ngrok.io`, `ngrok.app`, `ngrok-free.app`;
  - `loclx.io`, `loca.lt`, `localtunnel.me`, `lhr.life`, `localhost.run`, `serveo.net`, `serveousercontent.com`;
  - `pinggy.link`, `pinggy.online`, `a.pinggy.io`, `devtunnels.ms`, `tunnelmole.net`, `bore.pub`, `telebit.io`.

  No `inspectUrl`, quando `host` termina em um deles, adiciona a flag "Link por túnel temporário (sai do ar em horas; usado por kits de phishing)".
- **Peso:** **Grave** (alto, 18). No detector de links, piso de 60% quando houver palavra de login. Empresa séria nunca manda link de túnel de desenvolvedor para cliente.
- **UX (Doutor Siba):** "Esse endereço é um túnel improvisado, daqueles que o golpista liga no próprio computador e desliga depois. Banco nenhum usa isso."
- **Biblioteca:** "Link de túnel (kit de phishing)": `https://conta-segura.loclx.io/login`.

### L2 — Anexo com dupla extensão / tipo trocado
- **Lógica:**
  - Regra de texto: `/\b[\w-]+\.(pdf|docx?|xlsx?|jpe?g|png|txt|csv)\.(html?|shtml|svg|exe|scr|js|vbs|hta|lnk|iso|img|zip|rar|bat|cmd|msi)\b/i`.
  - No `parsers.js`, ao ler o .eml, guardar `{nome, contentType}` de cada anexo. Se a extensão aparente for documento e o tipo for `text/html`, `application/x-msdownload`, `application/javascript` etc., gerar o sinal.
- **Peso:** **Grave** (crítico, 24). Não há motivo legítimo para um "PDF" ser HTML.
- **UX:** "O anexo finge ser PDF, mas o nome termina em .html: abre uma página (quase sempre de login falso), não um documento."
- **Biblioteca:** "Fatura.pdf.html".

### L3 — "IP do acesso" de rede interna em alerta de login
- **Lógica:** quando houver `account_alert` ou `credentials`, procurar no texto IPs privados, reservados ou de documentação:
  ```
  /\b(?:10\.\d{1,3}|192\.168|172\.(?:1[6-9]|2\d|3[01])|127\.0|0\.0|169\.254|203\.0\.113|198\.51\.100|192\.0\.2)\.\d{1,3}\.\d{1,3}\b/
  ```
- **Peso:** **Atenção** (médio, 10). É prova de alerta inventado, mas sozinho não basta.
- **UX:** "O 'IP do acesso' citado (192.168…) é de dentro de uma casa ou empresa: nenhum banco mostraria esse número. O alerta é inventado."

### L4 — Aviso do próprio Gmail/Outlook no print
- **Lógica:** procurar no `uiText` ou no texto do OCR:
  - "tenha cuidado com esta mensagem";
  - "esta mensagem parece perigosa";
  - "não foi possível verificar (se )?este e-mail";
  - "remetente não (pode ser )?verificado";
  - "por que esta mensagem está (no|na caixa de) spam";
  - "lixo eletrônico";
  - os equivalentes em inglês ("be careful with this message", "this message seems dangerous", "unverified sender").
- **Peso:** "perigosa/dangerous" = **Grave** (crítico, 22). Os demais = **Atenção** alta (16). O provedor tem dados que o ISCA não tem.
- **UX:** "O próprio Gmail já desconfiou desta mensagem. Quando o provedor avisa, leve a sério."

### L5 — Notificação verdadeira usada como isca (abuso de plataforma)
- **Lógica:** o remetente é oficial e é de uma plataforma onde terceiros escolhem nomes, títulos ou mensagens:
  - `facebookmail.com`, `linkedin.com`, `docs.google.com`/`drive-shares`;
  - `paypal.com` (fatura ou pedido), `docusign.net`, `dropbox.com`.

  Se o texto também tiver **ameaça ou urgência** e **um domínio citado em texto** que não é oficial, gerar o sinal "Notificação real com isca do golpista" e **não** aplicar o desconto `confOficial`.
- **Peso:** **Grave** (alto, 18).
- **UX:** "O e-mail é mesmo do Facebook, mas o golpista escreveu a ameaça e o site dele no nome da empresa que fez o convite. O aviso real nunca vem dentro do nome de alguém."
- **Biblioteca:** "Convite do Gerenciador de Negócios com ameaça no nome".

### L6 — Marca brasileira + link em domínio de outro país
- **Lógica:** a marca citada é brasileira (Itaú, Mercado Pago, Correios, gov.br…), o link termina em ccTLD fora do Brasil (`.ua`, `.ru`, `.cn`, `.in`, `.vn`, `.ng`, `.pk`, `.id`, `.ir`, `.kz`…) e o host não é oficial.
- **Peso:** **Atenção** (médio, 10).
- **UX:** "O e-mail fala do Mercado Pago, mas o link termina em .ua (Ucrânia)."

### L7 — Todos os links vão para o mesmo destino estranho
- **Lógica:** 3 ou mais anchors, todos com o mesmo `href` fora do domínio do remetente, incluindo "suporte" e "descadastrar".
- **Peso:** **Baixo** (4).

### L8 — Página de login dentro de anexo HTML (HTML smuggling)
- **Lógica:**
  1. No `parsers.js`, decodificar o anexo `text/html` ou `.htm`/`.html`/`.shtml`/`.svg` (base64 ou quoted-printable), limitado a ~300 KB.
  2. Procurar `<input type="password">`, `<form action="http…">` para domínio externo, `api.telegram.org`, `ipapi`/`ip-api`/`ipinfo`, `CryptoJS`, `Salted__`, `atob(` + `document.write`, `eval(unescape(`, `window.location=` para domínio externo e `data:` com HTML.
  3. Nunca renderizar. Só ler como texto.
- **Peso:** **Grave** (crítico, 28) com senha e envio externo; alto (18) só com ofuscação.
- **UX:** "Este anexo é uma página de login escondida. Se abrisse, mandaria o que você digitar para o Telegram do golpista."

### L9 — Imitação no Return-Path e no HELO/Received
- **Lógica:** rodar `lookalike()` e `nomeNoLink()` nos domínios do `Return-Path` e do primeiro `Received: from … (HELO …)`. Também marcar quando o IP do `Received` mais externo for privado ou de documentação.
- **Peso:** **Grave** (crítico, 22) se imita marca. **Baixo** para o resto.

### L10 — Orientação (sem peso)
- **Plano de ação, quando houver link perigoso:**
  - "Só abrir o link já mostra ao golpista seu IP, sua cidade aproximada, o sistema e o navegador."
  - "Se você digitou a senha e foi parar no site verdadeiro, **não** significa que deu certo: troque a senha agora e ative 2FA por aplicativo."
- **Refino encontrado no teste:** `www.detran.sp.gov.br` recebe "Muitos subdomínios encadeados". Não deveria contar para domínio oficial ou `.gov.br`.

---

## 6. Backlog priorizado (do mais fácil e impactante ao mais complexo)

**Status em 08/12/2026:** os itens 1 a 6 foram implementados (sinais `url_…túnel`, `double_ext`, `provider_warning`, `fake_ip`, `foreign_cctld`, textos do plano de ação). Faltam os itens 7 a 12.

| Prioridade | Item | Esforço | Impacto |
|---|---|---|---|
| 1 ✅ | L1 túneis temporários (lista + flag + piso no detector de links) | baixo | alto: é o que todos os kits mostrados usam |
| 2 ✅ | L2 dupla extensão (regex no texto + nome do anexo) | baixo | alto |
| 3 ✅ | L4 avisos do Gmail/Outlook no print | baixo | alto para prints |
| 4 ✅ | L10 textos do plano de ação + correção "muitos subdomínios" em gov.br | baixo | médio |
| 5 ✅ | L3 IP privado em alerta de login | baixo | médio |
| 6 ✅ | L6 marca BR + ccTLD estrangeiro | baixo | médio |
| 7 | L5 notificação real com isca (sem desconto de remetente oficial) | médio | alto, mas raro |
| 8 | Refino: `dkim=none` pesa mais com marca/alerta | baixo | médio |
| 9 | L9 imitação no Return-Path/HELO | médio | médio (só com .eml) |
| 10 | L2 Content-Type ≠ extensão (parser do .eml) | médio | médio |
| 11 | L8 varredura de anexo HTML (smuggling) | alto | alto (só com .eml) |
| 12 | L7 todos os links para o mesmo destino | médio | baixo |

Cada item, ao ser implementado, deve:
- ganhar casos em `tests/casos-teste.js` ou `tests/casos-links.js` (golpe **e** legítimo parecido);
- manter os conjuntos cegos só para medir;
- ser registrado no CHANGELOG.
