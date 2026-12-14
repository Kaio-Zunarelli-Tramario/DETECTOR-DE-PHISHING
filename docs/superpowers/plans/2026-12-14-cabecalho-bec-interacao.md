# Cabeçalho, fraude de pagamento e "Você interagiu?" — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O ISCA detecta fraude de pagamento, conversa sequestrada, falsificação do próprio domínio e simulações; mostra a leitura do cabeçalho na análise técnica; e o plano de ação pergunta "Você interagiu?".

**Architecture:** Sinais novos entram no motor (`js/engine.js`, seção "7) Cabeçalhos técnicos" e regras `R(...)`), que passa a devolver um `res.headers` mais rico e `res.simulation`. A interface (`js/app.js`, `index.html`) só desenha o que o motor devolve. Conteúdo didático vai para `js/knowledge.js`, `js/biblioteca.js`, `js/lumi-kb.js` e `js/pdf.js`. A extensão recebe a cópia do motor por `tools/montar-extensao.py`.

**Tech Stack:** JavaScript puro no navegador (sem build), testes em Node (`vm`), Python só para montar o zip da extensão.

**Spec:** `docs/superpowers/specs/2026-12-14-cabecalho-bec-interacao-design.md`

## Global Constraints

- 100% local: nada de consulta online por análise; `node tests/ci.js` verifica que o código que lê o e-mail não usa rede.
- Nunca ajustar pesos olhando `tests/casos-cegos*.js`; eles só podem ser medidos no fim.
- Métricas de partida (≥50%): `casos-teste` 0 FP e 0 perdidos; `casos-dificeis` 0 FP e 0 perdidos. Não podem piorar. `casos-cegos` 100% em ≥25%.
- Casos novos escritos do zero, com domínios `.example`; nada copiado do guia; nenhum dado pessoal real.
- Textos da interface em português simples; termos técnicos só dentro da "Análise técnica detalhada".
- Toda mudança de produto entra em `CHANGELOG.md`, `README.md` e `extensao/LEIA-ME.md`.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Use `git -c core.longpaths=true` (caminho longo no Windows).

## Review Focus

1. E-mail legítimo de fornecedor/banco que fala de "dados bancários" para tranquilizar ("são os mesmos do cadastro", "nunca pedimos seus dados") deve ficar BAIXO → caso `leg-fornecedor-nf` (Task 1).
2. Newsletter de empresa de envio em massa (Return-Path de outro domínio, DMARC pass alinhado, `List-Unsubscribe`) não pode subir por causa dos sinais de cabeçalho novos → caso `leg-newsletter` (Task 2).
3. Cabeçalho colado incompleto ou mal formado (sem `Authentication-Results`, só `Received`, linhas dobradas) não pode quebrar a análise nem inventar "não alinhado" → teste `cabecalho-parcial-sem-erro` (Task 2).
4. Simulação de conscientização não pode baixar a porcentagem (continua sendo phishing de propósito) e não pode ser ativada por texto no corpo, só por cabeçalho → teste `simulacao-so-por-cabecalho` (Task 3).
5. "RE:" legítimo de um remetente conhecido do Treino (mesmo domínio exato) não pode virar "conversa sequestrada" → caso `leg-re-conhecido` (Task 1).

---

### Task 1: Fraude de pagamento, conversa sequestrada e alarme falso de "dados bancários"

**Files:**
- Modify: `js/engine.js` (regras `R(...)` perto da linha 735; bloco "7) Cabeçalhos técnicos")
- Create: `tests/casos-guia.js` (casos novos, formato igual a `casos-teste.js` + campo `id` e `espera`)
- Create: `tests/guia.js` (roda os casos e confere ids de sinais e faixas de %)
- Modify: `tests/ci.js` (chama `tests/guia.js`)

**Interfaces:**
- Produces: sinais `bank_change` (sev `critical`, types `["bec"]`) e `thread_hijack` (sev `high`, types `["bec","domain_spoofing"]`); formato de caso `{ id, y, sender, subject, body, headers?, espera: { min?, max?, sinais?: string[], semSinais?: string[] } }` usado pelas Tasks 2–3.

- [ ] **Step 1: Escrever os casos e o runner que falham**

Em `tests/casos-guia.js`, ao menos:
- `golpe-troca-conta`: "RE: NF …" de `faturamento@fornecedorpecas.example`, corpo "nossa conta foi alterada… pague na conta abaixo… sigilo e urgência… Banco/Ag/Conta". `espera: { min: 85, sinais: ["bank_change"] }`.
- `golpe-desvio-salario`: funcionário pedindo ao RH para trocar a conta do salário antes da folha. `espera: { min: 75, sinais: ["bank_change"] }`.
- `golpe-hijack`: "RE: pedido 88" de `contato@lojaparceira-sa.example`, com `Cc:`/corpo citando `lojaparceira.example`. `espera: { min: 75, sinais: ["thread_hijack"] }`.
- `leg-fornecedor-nf`: "Segue a NF… os dados bancários são os mesmos do cadastro". `espera: { max: 24, semSinais: ["personal_data","bank_change"] }`.
- `leg-re-conhecido`: "RE: orçamento" de um domínio exato já citado no corpo. `espera: { max: 24, semSinais: ["thread_hijack"] }`.

`tests/guia.js` carrega o motor como `tests/avaliar.js` faz, roda cada caso e falha (exit 1) listando `id`, `%` e sinais quando `min`/`max`/`sinais`/`semSinais` não batem.

- [ ] **Step 2: Rodar e ver falhar**

Run: `node tests/guia.js`
Expected: FAIL em `golpe-troca-conta` (sem `bank_change`, ~75%) e `leg-fornecedor-nf` (34%, `personal_data`).

- [ ] **Step 3: Implementar no motor**

- Regra `bank_change`: mudança de conta/dados bancários/favorecido/chave Pix ("conta foi alterada", "nova conta", "desconsiderar a anterior", "trocar a conta do salário"). ~26 pts, `ms` do item de pedido incomum.
- `thread_hijack`: assunto começa com `RE:|ENC:|FW:|RES:` e o domínio registrado do remetente é `lookalike` (função existente) de um domínio que aparece em `Cc`, `In-Reply-To`, `References` ou no corpo, ou de um remetente em `PERFIL.confiaveis`; nunca quando é o mesmo domínio registrado.
- `personal_data`: ignorar a ocorrência quando a frase ao redor é tranquilizadora (`mesmos do cadastro`, `nao (?:pedimos|solicitamos)`, `nunca (?:pedimos|solicitamos)`).

- [ ] **Step 4: Rodar tudo**

Run: `node tests/guia.js && node tests/avaliar.js && node tests/avaliar.js --dificeis`
Expected: guia passa; as duas métricas ≥50% continuam 0 FP / 0 perdidos.

- [ ] **Step 5: Commit** — `git -c core.longpaths=true add js/engine.js tests/casos-guia.js tests/guia.js tests/ci.js && git commit -m "Fraude de pagamento e conversa sequestrada"`

### Task 2: Leitura do cabeçalho (motor) e sinais de autenticação

**Files:**
- Modify: `js/engine.js` (bloco "7) Cabeçalhos técnicos", objeto `headerInfo`; regra de URL com `@`)
- Modify: `tests/casos-guia.js`, `tests/guia.js`

**Interfaces:**
- Consumes: formato de caso da Task 1.
- Produces: `res.headers = { present, from, returnPath, replyTo, messageId, recipients, received: [{ de: string, ip: string|null, por: string }] /* ordem: mais antiga primeiro */, entregou: { de, ip }|null, auth: { spf, dkim, dmarc }, authDom: { spf: string|null, dkim: string|null, dmarc: string|null }, alinhado: boolean|null, listUnsub: boolean }` — `auth` mantém o formato atual (string do resultado). Sinais `dmarc_unaligned`, `self_spoof`, `authority_name`, `victim_in_url`; `reply_to` passa a ter `pts: 24` quando o Reply-To é provedor gratuito (`K.FREE_PROVIDERS`).

- [ ] **Step 1: Casos que falham**

- `golpe-proprio-dominio`: From `@empresa.example`, To `@empresa.example`, `spf=fail`, `dmarc=fail`, Received de `vps….example`. `espera: { min: 85, sinais: ["self_spoof"] }`.
- `golpe-nao-alinhado`: From `@banco.example`, `spf=pass smtp.mailfrom=envios-rapidos.example`, `dkim=pass header.d=envios-rapidos.example`, sem `dmarc`. `espera: { min: 50, sinais: ["dmarc_unaligned"] }`.
- `golpe-email-no-link`: link `https://portal-docs.example/entrar?e=ana.lima%40empresa.example`. `espera: { sinais: ["victim_in_url"] }`.
- `golpe-arroba-url`: link `https://empresa.example@portal-falso.example/doc`. `espera: { min: 75 }`.
- `golpe-cargo-externo`: `"Diretor Financeiro" <diretor.fin@webmail-livre.example>`. `espera: { sinais: ["authority_name"] }`.
- `leg-newsletter`: Return-Path de serviço de envio, `dmarc=pass header.from=` igual ao From, `List-Unsubscribe`. `espera: { max: 24, semSinais: ["dmarc_unaligned"] }`.
- Teste `cabecalho-parcial-sem-erro` em `tests/guia.js`: `headers` só com duas linhas `Received:` dobradas → `analyze` não lança erro, `res.headers.alinhado === null`, `res.headers.received.length === 2`.

- [ ] **Step 2: Rodar e ver falhar** — `node tests/guia.js` → FAIL nos casos acima.

- [ ] **Step 3: Implementar**

- Extrair domínios de `smtp.mailfrom=`, `header.d=`, `header.from=` do texto de autenticação.
- `alinhado`: `null` sem dados de autenticação; senão `true` se o domínio registrado do From é igual ao de algum `pass` em SPF/DKIM.
- `dmarc_unaligned` (~14, `high`) quando `alinhado === false` e o DMARC não é `pass`.
- `self_spoof` (~28, `critical`) quando o domínio do From = domínio do To e há falha forte de SPF/DMARC.
- `received`: parsear `from X (ip) by Y`; `entregou` = a linha mais recente cujo `por` não é interno (não `.local`/IP privado) — a que o gateway registrou.
- `authority_name` (~8, `med`): nome de exibição com cargo/área (`diretor|ceo|presidente|financeiro|rh|suporte|ti|seguran[çc]a`) e remetente de provedor gratuito ou de domínio diferente do destinatário.
- `victim_in_url` (~12, `high`): parâmetro da URL com e-mail (`%40` ou `@`) ou `nome.sobrenome` igual ao destinatário.
- URL com `@` antes do host: subir para ~22 / `critical`.
- `List-Unsubscribe` + `alinhado === true` entra em `trust`.

- [ ] **Step 4: Rodar tudo** — `node tests/guia.js && node tests/avaliar.js && node tests/avaliar.js --dificeis && node tests/ci.js` → tudo passa, métricas iguais.

- [ ] **Step 5: Commit** — "Leitura do cabeçalho: alinhamento, falsificação do próprio domínio e e-mail no link"

### Task 3: Simulação, anexos e golpes que faltam

**Files:**
- Modify: `js/engine.js` (regras `R(...)`, objeto `res`, `buildHeadline`)
- Modify: `tests/casos-guia.js`, `tests/guia.js`

**Interfaces:**
- Produces: `res.simulation: { cabecalho: string } | null`; sinais `zip_password`, `oauth_consent`, `extortion_password`.

- [ ] **Step 1: Casos que falham**
- `simulacao`: cabeçalho `X-Simulacao-Phishing: campanha` (também `X-PHISHTEST`, `X-Phish-Sim`, `X-KnowBe4-*`, `X-Gophish-*`). `espera: { min: 50 }` + teste `simulacao-so-por-cabecalho`: com cabeçalho → `res.simulation.cabecalho` preenchido e `%` igual ao do mesmo e-mail sem o cabeçalho; com "simulação" só no corpo → `res.simulation === null`.
- `golpe-zip-senha`: "segue o arquivo compactado, a senha é 4471". `sinais: ["zip_password"]`.
- `golpe-oauth`: "autorize o aplicativo DocsViewer a acessar sua caixa". `sinais: ["oauth_consent"]`, `min: 50`.
- `golpe-extorsao`: "eu sei sua senha: ****, pague em bitcoin". `sinais: ["extortion_password"]`.
- `golpe-voz-htm`: "nova mensagem de voz" + `Mensagem_voz.htm`. `min: 75`.

- [ ] **Step 2: Rodar e ver falhar** — `node tests/guia.js`.
- [ ] **Step 3: Implementar** — `res.simulation` só por nome de cabeçalho; `buildHeadline` acrescenta "Parece um teste de conscientização da sua empresa" quando há simulação. Regras novas com pesos validados só em `casos-teste`/`casos-dificeis`/`casos-guia`.
- [ ] **Step 4: Rodar tudo** — mesmos comandos da Task 2; tudo passa.
- [ ] **Step 5: Commit** — "Simulação de conscientização, ZIP com senha, consentimento OAuth e extorsão"

### Task 4: "Lendo o cabeçalho" na análise técnica e no laudo PDF

**Files:**
- Modify: `index.html` (dentro do bloco "Análise técnica detalhada", ~linha 357), `js/app.js`, `css` do projeto, `js/pdf.js`

**Interfaces:**
- Consumes: `res.headers` (Task 2), `res.simulation` (Task 3).

- [ ] **Step 1:** Com cabeçalho colado, a análise técnica mostra: tabela De / Return-Path / Reply-To / Message-ID com ✓ (mesmo domínio do De) ou ⚠ (diferente) e uma frase curta do porquê; "Caminho da mensagem" com `received` de baixo para cima e destaque em `entregou`; SPF/DKIM/DMARC com o domínio avaliado, "alinhado/não alinhado" e a linha fixa: "Passar prova que o e-mail veio mesmo desse domínio — não que o domínio é confiável." Sem cabeçalho: um aviso de como copiar ("Mostrar original" no Gmail, "Exibir origem" no Outlook).
- [ ] **Step 2:** `res.simulation` mostra um selo "Parece simulação da sua empresa" ao lado do nível.
- [ ] **Step 3:** O laudo PDF ganha a mesma tabela e o caminho quando há cabeçalho.
- [ ] **Step 4: Verificar no navegador** — preview do site; colar um caso de `casos-guia.js` com cabeçalho; conferir tabela, caminho, selo e PDF baixado; nenhum erro no console; tema claro e escuro.
- [ ] **Step 5: Commit** — "Análise técnica: lendo o cabeçalho"

### Task 5: "Você interagiu?" no plano de ação

**Files:**
- Modify: `js/engine.js` (`buildRecommendations`), `js/app.js` (`renderPlan`, aba `clicked`), `index.html` (rótulo da aba)

**Interfaces:**
- Produces: `rec.interacao = { abri: string[], cliquei: string[], senha: string[], anexo: string[], paguei: string[], liguei: string[] }`; `rec.ifClicked` continua existindo (Lumi e PDF usam).

- [ ] **Step 1: Teste** em `tests/guia.js`: para `golpe-troca-conta`, `rec.interacao.paguei[0]` menciona ligar para o banco no número que já tinha; para qualquer caso, as seis chaves existem e não estão vazias.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** — aba "Já cliquei" vira "Você interagiu?": seis botões; ao escolher, mostra os passos daquela opção (reaproveitando os textos de `ifClicked` onde servem). "Paguei" inclui contestar no banco imediatamente e, se for empresa, avisar o Financeiro antes de qualquer outra análise; "Liguei" inclui desinstalar acesso remoto.
- [ ] **Step 4:** `node tests/guia.js` passa; no navegador, cada botão troca os passos, sem erro no console.
- [ ] **Step 5: Commit** — "Plano de ação: Você interagiu?"

### Task 6: Biblioteca, Lumi, extensão e documentação

**Files:**
- Modify: `js/knowledge.js` (tipos), `js/biblioteca.js` (exemplos), `js/lumi-kb.js`, `extensao/content.js`, `extensao/isca/*` (via script), `extensao/isca-extensao.zip`, `CHANGELOG.md`, `README.md`, `extensao/LEIA-ME.md`

- [ ] **Step 1:** Biblioteca: tipos novos com exemplo fictício destacado e explicação da turma — sequestro de conversa, consentimento OAuth, troca de conta de fornecedor, desvio de salário, simulação de conscientização; cartões "O que SPF/DKIM/DMARC provam", "Leia o link da direita para a esquerda", "Falsos positivos comuns".
- [ ] **Step 2:** Lumi responde (base local) sobre: o que é DMARC/alinhamento, Reply-To, "passou no DMARC então é seguro?", simulação, "o fornecedor mudou de conta", "como ver o cabeçalho".
- [ ] **Step 3:** Extensão: painel mostra o selo de simulação quando houver; `python tools/montar-extensao.py`.
- [ ] **Step 4: Verificação final** — `node tests/ci.js` ("Tudo certo."), `node tests/guia.js`, métricas de teste/difíceis iguais às de partida; só agora medir `--cegos`, `--cegos2` e `cegos-3` e registrar no CHANGELOG sem ajustar nada por eles.
- [ ] **Step 5:** CHANGELOG, README e LEIA-ME descrevem as mudanças. Commit — "Biblioteca, Lumi e extensão com os golpes novos".
