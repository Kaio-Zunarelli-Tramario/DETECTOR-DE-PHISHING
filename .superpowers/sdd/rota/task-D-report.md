# Task D — "Treine o olho: você decide"

## Onde clicar
1. Abra index.html (ou o site) > menu de cima **Biblioteca de golpes**.
2. Logo abaixo do cabeçalho há dois botões: **Os golpes** (catálogo de antes) e **Treine o olho: você decide**. Clique no segundo.
3. Escolha uma das 5 respostas. Aparecem: acerto/erro gentil, resposta certa, porquê/dica/o que fazer, análise ao vivo do ISCA (%, nível, 3 sinais, gatilhos), **Ver análise completa** (vai para a aba Análise já analisada) e **Próximo**.
4. No caso 14, o botão vira "Ver minha pontuação" > "Você acertou X de 14" + **Recomeçar** (embaralha).
- Lumi (botão flutuante): digite "quero praticar" ou "como treinar" > resposta com botão **Abrir o Treine o olho**.
- Passo a passo (menu "Passo a passo"): novo passo na Biblioteca apontando para o botão da aba.

## Arquivos
- js/treino-casos.js: 14 casos (4 legítimos; golpe x7 [credenciais com "rn", HTML disfarçado de PDF, hijack com domínio sem o "s", callback com 0800, QR, OAuth, Safe Links com micr0soft]; bec x1; extorsao x1; simulacao x1). Namespace `ISCA.olho` (não `ISCA.treino`, que já existe no treino pessoal).
- js/treino-olho.js: helpers puros (cartaoHtml, botoesHtml, revelarHtml, placarHtml, resumo, fraseResultado, mensagemFinal, embaralhar) + tela. Tudo via `esc()` (E.escapeHtml).
- index.html (abas + seção + scripts), assets/personagens.css (v=56, usa variáveis dos dois temas), js/app.js (`K.carregarNoFormulario`, botão `data-go` do chat), js/lumi-kb.js (entrada `treine_olho`), js/chat.js (1 linha de roteamento para "treinar/praticar"), js/tour.js (1 passo), sw.js (v108 + 2 arquivos), CHANGELOG, README, tests/guia.js (4 testes novos).
- Motor, casos-cegos*.js e snapshot: intocados.

## Testes
`node tests/guia.js && node tests/avaliar.js && node tests/avaliar.js --dificeis && node tests/ci.js`: tudo verde.
Novos em guia.js: campos/resposta válida/porque com 2-3 frases/só .example/mistura; consistência com o motor (golpe, bec, extorsão >=50; legítimos <25; simulação com `res.simulation`); render escapa `<script>`; Lumi leva ao Treine o olho.

## Métricas (sem ajuste)
- avaliar >=50: FP 0 / perdidos 0; >=25: FP 5. dificeis >=50: 0/0; >=25: FP 4.
- cegos: 96,7% (>=50), 100% (>=25). cegos2: 98,7% / 99,3%. cegos-3: links 48/50, e-mails 18/20.

## Navegador
Testado em localhost: percorreu os 14 casos, placar, Recomeçar, "Ver análise completa", Lumi e temas escuro/claro. Sem erros de JS. Único erro de console: ERR_CONNECTION_REFUSED ao abrir o chat (sondagem do Ollama local opcional, já existia). Sem localStorage/sessionStorage.

## Lacunas do motor / observações
- **Thread hijack com domínio de uma letra só detecta com prova no cabeçalho** (In-Reply-To/References/To com o domínio verdadeiro). Só com o texto colado, mesmo citando o domínio verdadeiro no corpo e com link novo, o caso marcava 27-37% (abaixo de 50). O motor deliberadamente não confia no corpo. Mantive o caso realista, com cabeçalhos (57%). Quem cola só o corpo perde o sinal.
- Nota fiscal de fornecedor: a frase "os dados bancários são os mesmos de sempre, sem alteração" acende `personal_data` (16 pts, 44% no total). Reescrevi como "mesmos do cadastro, não houve nenhuma alteração" (12%). Falso positivo potencial no motor para essa frase.
- Mesma NF com "boleto" no assunto/corpo subia a 29% (`financial`); retirei "boleto" para ficar <25.
- OAuth só dispara com a frase "autorize o aplicativo X a acessar sua caixa de e-mail"; só a lista de permissões ("Ler e enviar e-mails em seu nome...") não basta (32%).
- Hijack sem a marca "(autenticação)" etc. não tem selo; a simulação exige X-Phish-Test + DMARC/alinhado, como o motor pede.

## Fix round 1
- Lumi: rota trocada por correspondência positiva (quero praticar, como (posso) treinar [o olho|para reconhecer|a identificar], treinar o olho, quiz, praticar identificar). "treinar" + e-mails/remetentes/exemplos/detector/isca/filtro/modelo vai ao cartão do treino pessoal. Removidos "pratica"/"simulado". Palavras-chave da entrada reduzidas (o título "Quero praticar" fazia "prática para senhas" cair nela; agora "Treine o olho: você decide"). 8 testes negativos novos, incluindo "simulado de phishing" > cartão de simulação.
- t-oauth: sem menção a prazo. t-simulacao: porque/dica/oQueFazer reescritos (pistas, não prova; TI/campanha confirma); campo `aceita: ["golpe"]` conta como acerto, com a frase "Tratar como golpe e reportar também é a atitude certa" e aviso na revelação. Testado.
- t-fornecedor-nf: pedido em aberto, NF-3310.pdf, dica com "remetente conhecido não é prova" (continua <25%). t-hijack e t-extorsao com linguagem menos categórica.
- Duplo clique: respostas ignoradas por 300 ms após Próximo/Recomeçar. "Resposta certa" vai em aria-describedby do bloco focado. Título "Dessa vez não" quando legítimo x golpe.
- sw.js v109. Extensão: nenhum arquivo compartilhado mudou. Testes e métricas iguais (0/0, FP 5 e 4).
