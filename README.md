# ISCA — Detector local de phishing

Ferramenta de consulta que roda **só no seu navegador**: não tem servidor, não salva nada (sem cookies, sem localStorage) e uma política de segurança (CSP) dentro do `index.html` limita com quem a página pode falar. A mensagem analisada nunca é enviada. Só três recursos opcionais usam a internet, e cada um avisa antes: a prévia de um link, abrir um link numa caixa isolada e as vozes naturais do Edge.

## Como abrir
- **Online:** https://kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING/ (a análise continua rodando só no seu navegador)
- **Duplo clique em `index.html`**, ou
- **`Abrir ISCA.bat`** (recomendado se tiver Python): sobe um servidor só em `127.0.0.1:8765` e abre o navegador. Feche a janela preta para encerrar.

- **Configurações (⚙)** em abas: Geral (tema e IA), Treino, App (extensão e instalar) e Apoiar (estrela no GitHub e feedback). O site sempre abre no tema escuro (Mar profundo).
- **Feedback:** os botões Sugestão e Erro abrem um formulário no GitHub. As respostas aparecem na aba **Issues** do repositório, com as etiquetas `sugestão` e `erro`.
- **Instalar como app:** no site, abra ⚙ → App → “Instalar o ISCA como app” (ou o ícone de instalar na barra de endereço). Depois ele abre **sem internet**.
- **Extensão para Gmail/Outlook:** no site, Configurações (engrenagem) → App → **Baixar e instalar** baixa a extensão e mostra os 4 passos para instalar no Chrome, Edge ou Brave. Detalhes em [`extensao/LEIA-ME.md`](extensao/LEIA-ME.md). Mostra a % do e-mail aberto, sem print nem copiar e colar. Tem também a aba **Conferir link**: cole um link e veja o risco ali mesmo. No Gmail, e-mail com o **selo azul de remetente verificado** recebe uma % menor, desde que os links sejam do próprio remetente ou de sites conhecidos (conta verdadeira invadida não ganha o desconto).

Tudo (bibliotecas, fontes e o modelo de OCR) vem dentro do projeto, na pasta `vendor/`. A análise não chama nenhum site externo, e o conteúdo dos e-mails nunca é enviado. Só os três recursos opcionais citados acima usam a internet.

## O que faz
- **Abertura:** ao abrir o site, ele se monta sozinho: bolhas formam um anel que vira o painel de Entrada, o Tico e o Doutor Siba entram nadando e o topo desce (cerca de 2,8 s). Um clique ou tecla pula, e quem pede menos movimento no sistema não vê a abertura. No celular, o anel nasce no centro da tela e o painel aparece com um desfoque mais leve, para não engasgar em aparelhos simples.
- **Tela inicial:** a entrada ocupa a tela em faixas horizontais (envio, remetente e assunto, corpo, exemplos, escanear), com o Tico no alto à esquerda e o Doutor Siba na lateral direita. Ao abrir, o Tico e depois o Doutor Siba se apresentam sozinhos; ao passar o mouse (ou tocar), cada um dá uma dica num balão de fala. Tudo cabe na janela, sem rolar.
- **Resultado em tela cheia:** depois de analisar, a entrada recolhe (em tela larga) e o resultado ganha a largura toda. Os botões "Entrada" e "Nova", no topo do resultado, reabrem a entrada ou começam outra análise.
- **Links reescritos por filtro de e-mail:** o e-mail de empresa costuma trocar cada link por um embrulho (Microsoft Safe Links, Proofpoint, Barracuda, Sophos, Cisco) e há redirecionadores do Google, Bing, Facebook e LinkedIn. O ISCA abre o embrulho no computador, confere o destino real como se fosse o link e avisa na lista de links: "Link reescrito pelo filtro de segurança da empresa… O ISCA conferiu o destino real". O embrulho em si não conta como golpe, e um destino falso por trás dele é pego. O Mimecast esconde o destino de verdade e vira uma nota discreta. Já `t.co` e `lnkd.in` qualquer pessoa cria: continuam pesando como encurtador (o mesmo peso do bit.ly). Link embrulhado mais de 3 vezes, um dentro do outro, nunca aparece como "parece seguro": o ISCA diz "destino não verificável". Só vale o nome exato do filtro (`safelinks.protection.outlook.com.golpe.example` não é aceito). Funciona também no detector de links e na extensão.
- **Gatilhos de engenharia social:** logo abaixo do veredito, o cartão "Que gatilhos este e-mail usa?" mostra seis chips (urgência, autoridade, medo, sigilo, rotina de trabalho, curiosidade ou recompensa). Os acesos trazem o trecho do e-mail e uma frase simples sobre como aquilo pressiona você. É só explicação: não muda a porcentagem, e em e-mail de risco baixo os chips ficam neutros. O laudo PDF traz a linha "Gatilhos usados" e a Lumi responde "por que golpe dá pressa?".
- **Plano de ação "Você interagiu?":** escolha o que fez (só abriu, clicou, digitou senha, abriu anexo, pagou, ligou/instalou app) e veja os passos por urgência.
- **Lendo o cabeçalho:** com o cabeçalho colado, a Análise técnica explica em português simples o remetente, o Reply-To e se SPF, DKIM e DMARC passaram e estão alinhados. Pega falsificação do próprio domínio, domínio não alinhado, nome de autoridade com endereço de outra pessoa e e-mail da vítima dentro do link.
- **Fraude de pagamento e conversa sequestrada:** reconhece "mudamos de conta", "RE:" de quem não é o contato de sempre, ZIP com senha, pedido de "permitir acesso" (OAuth) e extorsão com senha. Também pega a conversa sequestrada colada só pelo corpo: se a citação ("Em … escreveu:", "De: … Enviado:") mostra um domínio que difere em 1 ou 2 letras do remetente atual. E-mail legítimo que só tranquiliza ("nunca pedimos seus dados", "os dados bancários são os mesmos de sempre") continua em Baixo.
- **Golpe por telefone (callback):** avisa quando o e-mail manda você ligar ou chamar no WhatsApp num número dele, com um pretexto (cobrança, compra não reconhecida, bloqueio, mensagem de voz). Telefone que só aparece na assinatura ou no rodapé (SAC) não conta.
- **Marca de teste de conscientização:** o cabeçalho de uma ferramenta de teste mostra o selo "Marca de teste de conscientização" só se o remetente passou na autenticação (nunca por texto do corpo). Se a sua empresa faz esses testes, provavelmente é um; mesmo assim, trate como golpe: não clique e denuncie pelo botão de phishing. A porcentagem não baixa.
- **Entrada:** print com `Ctrl+V`, arrastar imagem, arquivo `.eml`, texto colado (no celular, a área de envio diz "toque para escolher", já que lá não há arrastar nem Ctrl+V) (se colar o e-mail completo com cabeçalhos, os campos são preenchidos sozinhos).
- **OCR local** (Tesseract, modelo “best” de português) com tratamento automático do print: amplia imagens pequenas, inverte tema escuro, aumenta o contraste e corrige erros típicos (`@` lido como `Q`, ponto lido como espaço em links). Também lê **QR Code** dentro do print (quishing).
- **Plataforma:** detecta Gmail, Outlook/Microsoft 365, Yahoo, Apple/iCloud, Proton, UOL/BOL/Terra (ou escolha manual).
- **Análise:** 30+ regras baseadas na Microsoft, Fortinet e Access Security; golpe do adiantamento (promessa de milhões em herança, doação ou prêmio), domínios que imitam marcas (paypa1, itau-seguranca…), links com IP/encurtador/redirect, texto do link ≠ destino (sem contar o rastreador de cliques da própria empresa, como `empresa.plataforma.io` → `email.plataforma.com.br`), SPF/DKIM/DMARC, Reply-To trocado, BEC, callback, anexos/macros, arquivo com dupla extensão (`fatura.pdf.html`), aviso do próprio Gmail/Outlook no print, IP de rede interna em alerta de login falso, link de outro país em nome de empresa brasileira (letra miúda de promoção, como "limitado aos estoques", "3 meses grátis" ou "processo seletivo encerrado", não conta como ameaça ou prêmio), "PDF" citado no texto que na verdade é link para outro site, nome da marca na frente de outro domínio (`marca.qualquer.rest`), pedido de login com a conta institucional/da universidade etc. Em newsletter longa, marca citada de passagem ("full steam ahead") não conta como imitação: ela precisa estar no remetente, no assunto, no começo/fim do texto ou se repetir. Com selo de verificado, o domínio curto da própria marca (`letterboxd.com` → `boxd.it`) conta como link da marca. Base de conhecimento dos vídeos analisados: [`BASE_CONHECIMENTO_ISCA.md`](BASE_CONHECIMENTO_ISCA.md).
- **IA local:** TF-IDF + Regressão Logística + Naive Bayes (palavras e pedaços de palavras) treinados no próprio navegador com mais de 2.700 exemplos (3.028 em 26/12/2026): golpes reais parafraseados (a maioria registrada no Catálogo de Fraudes da RNP entre jun e out/2026: Correios/Receita, pedágio, CNH, DAS, Desenrola, pontos BB/Livelo, Claro, Netflix…) e e-mails legítimos "difíceis" (fatura, extrato, alerta de login real, NF-e, guia do contador). Em 06/12/2026 a base ganhou 290 exemplos escritos à mão por tipo de golpe (bancos, governo, entregas, BEC, vagas falsas, falso parente, cripto, SMS curtos) e de mensagens legítimas parecidas com golpe (promoções reais, códigos de verificação, contas de consumo, recados de trabalho). A IA compara palavras, então nunca decide sozinha: se nenhuma regra disparou, o remetente usa domínio próprio e todos os links ficam na organização dele, o e-mail fica em Baixo mesmo que o texto lembre um golpe.
- **Listas embutidas (offline):** Public Suffix List (domínio real de qualquer endereço), Tranco top 10 mil (reputação do domínio e imitações de sites populares) e caracteres confundíveis do Unicode (detecta `аpple.com` com “а” cirílico, `itaú-…` etc.).
- **Fatos oficiais com fonte:** quando a mensagem cita Receita, Correios, Nubank, Santander, Itaú ou Febraban, o resultado mostra o que a instituição diz que **nunca** faz, e acusa quando o e-mail pede justamente isso.
- **Resultado:** % de chance de phishing — Baixo (0–24), Médio (25–49), Alto (50–74), Extremo (75–100) — com tipo de ataque provável, checklist dos 10 sinais da Microsoft e plano de ação (agora / denunciar na sua plataforma / acessar com segurança / se já clicou).
- **Resumo de uma linha** no topo do resultado: o que é e o que fazer.
- **Resultado enxuto:** aparecem direto o veredito, os sinais e o plano de ação; remetente, links, tipo de ataque, golpes parecidos, checklist Microsoft, motor de decisão e texto ficam no bloco "Análise técnica detalhada", fechado por padrão.
- **Treino pessoal:** quando o ISCA errar, clique em “Era golpe” ou “Era legítimo”. *Era legítimo* põe o remetente na lista de confiança (e-mails dele sem sinal crítico ficam em Baixo). *Era golpe* bloqueia o remetente e os sites dos links (nunca sites oficiais; na extensão, só os sites com sinal forte). A IA também aprende com o texto (e-mails, telefones, CPF e números são mascarados). Aparece a % antes e depois, com Desfazer. Tudo fica em ⚙ → Treino → **Meu treino**. O arquivo exportado serve no site e na extensão.
- **Biblioteca de golpes:** 60 tipos de ataque (8 deles feitos com IA), com busca e filtros por canal (e-mail, sites, WhatsApp, SMS e ligação, redes e Wi-Fi). Ao clicar em um, abre uma janela com a foto do fundo do mar (luz da superfície no topo, corais embaixo) e um exemplo fictício (e-mail, SMS, site, ligação…), os trechos suspeitos destacados, o personagem que mais combina com o golpe explicando o que aconteceu (Siba nos disfarces, Tico nos golpes do dia a dia, Concha nos que caçam dados e códigos, Lumi nos de conversa e IA), os sinais e como se proteger.
- **Botão dentro de um print:** a imagem não mostra para onde o botão leva. O resultado ensina a copiar o link dele e tem um campo para colar e conferir junto, sem abrir a página.
- **Academia ISCA:** trilha prática com certificado em imagem (veja a seção [Academia ISCA](#academia-isca)).
- **Só analisa o que parece mensagem:** um print que não é e-mail, SMS, conversa ou anúncio (por exemplo, um print do próprio ISCA) não ganha porcentagem. O ISCA avisa, e dá para analisar assim mesmo se for uma mensagem.
- **Treine o olho:** quiz rápido na Academia, com 5 mensagens por rodada, sorteadas entre 134 (`js/quiz-casos.js`). Enquanto a página está aberta, nenhuma se repete até o banco acabar. Você decide se é golpe ou legítimo e vê na hora o detalhe que resolvia o caso.
- **Vídeo do ISCA:** em Configurações → Vídeo, um passeio de 9 minutos com narração, legenda e atalhos para cada parte. O último passo do Passo a passo também leva até lá. O arquivo (`assets/video/isca-tour.mp4`, 32 MB) fica no próprio site, só carrega depois do clique e não funciona sem internet.
- **Laudo PDF** estilo “threat report”, com a turma explicando cada seção em balões, e **Lumi**, a assistente de chat local: responde sobre 124 assuntos de golpes e segurança digital (`js/lumi-kb.js`, busca TF-IDF), monta uma imagem de alerta quando você pede (“gere uma imagem pra minha avó sobre phishing”; são cartazes prontos, não uma IA que desenha qualquer coisa), confere um link colado sem abrir e analisa o texto de um e-mail colado. Ela entende o jeito de escrever do WhatsApp: gíria e abreviação (“vc”, “pq”, “zap”, “agr”, “kkk”), letra repetida e erro de digitação (“golpi”, “phising”, “denunsio”), corrigindo só palavras que ela não conhece para a mais parecida dos assuntos dela. Quem chega com medo ou vergonha (“tô desesperada”, “me sinto burro”) recebe primeiro uma frase de acolhimento. Mensagem de WhatsApp ou SMS colada no chat (“recebi isso: …”, “é golpe? …”, ou só o texto) é analisada na hora. **A Lumi também lê imagem:** mande um print pelo botão de imagem, cole com Ctrl+V ou arraste para o chat; o mesmo leitor da tela Análise (OCR e QR Code) roda no seu computador, e ela dá a porcentagem se for mensagem, ou diz o que leu se não for. **Passo a passo com telinhas:** peça “me mostra como ativar duas etapas no zap”, “como peço a devolução do pix” ou “celular roubado, o que faço na ordem” e ela mostra cada tela desenhada com o item a tocar destacado (15 guias em `js/lumi-passos.js`: duas etapas no WhatsApp, no Google, no Telegram e no gov.br, dois fatores no Instagram, denunciar no WhatsApp, recuperar WhatsApp clonado, devolução do Pix, conferir link no celular, celular roubado, bloquear o cartão, Registrato, “Mostrar original” no Gmail, denunciar SMS e denunciar perfil falso no Instagram). Os cartões ligados a um guia ganham o botão “Com telinhas”. **Faz a conta do investimento:** “invisto 100 e recebo 1.000 em uma semana, é possível?” ou “rende 2% ao dia” viram lucro e taxa ao mês, comparados com o ~1% ao mês de um investimento sério. **Print que só mostra um link** (barra do navegador, link de conversa): ela acha o endereço no texto lido e passa pelo detector de links. A Lumi lembra o assunto enquanto o chat está aberto, pergunta quando não tem certeza e prepara o que falar para o banco.

## Idiomas

Nas Configurações dá para escolher **Português, English ou Español**. A interface (menus, botões, resultado, janelas e passo a passo) muda na hora, pelo dicionário em `js/i18n.js`, sem gravar nada no aparelho: a escolha vale para aquela aba, mesmo se você recarregar a página. A Lumi, a Academia, o certificado e o laudo em PDF também falam os três idiomas. Os textos deles ficam em arquivos separados (`js/lumi-en.js`, `js/lumi-es.js`, `js/idiomas-academia.js`, `js/idiomas-laudo.js`), que só carregam quando o site está em inglês ou espanhol. As fontes das falas da Lumi ficam em `tools/lumi-idiomas/`. O texto que você cola nunca é traduzido, e as mensagens de exemplo da Biblioteca continuam em português.

## Academia ISCA

Uma trilha prática para aprender a reconhecer golpes digitais, para quem quer aprender e não só conferir um e-mail. Para chegar: clique em **Academia**, no topo do site (ou pergunte à Lumi "Academia ISCA"), digite seu nome e comece.
- **3 módulos com 4 atividades cada:** E-mail; SMS e ligação; Redes, apps e Wi-Fi. Você grifa trechos suspeitos, inspeciona links, decide o que fazer e põe os passos de reação na ordem, sempre em casos inventados.
- **Cada tentativa sorteia casos diferentes**, entre 66, e não repete os que você já viu enquanto houver casos novos naquela etapa, então não dá para decorar as respostas.
- **Com 70% ou mais**, fazendo os 3 módulos na mesma tentativa, você baixa o **certificado do ISCA em PNG** (nome, nota de cada módulo, data e código de conferência) e pode **compartilhar no LinkedIn**: escolha o título, e o ISCA baixa a imagem na cor escolhida e mostra na tela os passos do post, com um botão que abre o LinkedIn já com o texto e o link. Ele comprova a conclusão da trilha; não é certificação profissional de nenhuma empresa ou instituição. São cinco cores para escolher; a dourada é reservada para quem fica em primeiro no Top da semana.
- **Dica da Lumi:** se você passar 2 minutos numa atividade sem conferir, a Lumi oferece uma dica que mostra o caminho sem dar a resposta. Aceitar é opcional; quem aceita tem “com dica da Lumi” escrito no certificado, ao lado do código.
- **Nada é salvo no aparelho:** seu nome não é guardado. As respostas ficam só naquela aba, por até 6 horas, para você poder continuar se recarregar a página.

**Conferir um certificado:** na tela inicial da Academia, em "Conferir um certificado", digite o nome, a data, a hora, a nota e o código como estão na imagem. Se a imagem diz “com dica da Lumi”, marque essa opção também. Se baterem, a imagem não foi editada depois de gerada. É uma conferência local, não uma certificação oficial. Se os dados baterem, dá para baixar a imagem de novo (2ª via): ela não traz as notas por módulo, porque o ISCA não guarda nada.

## Detector de links

Aba para conferir um link solto (SMS, WhatsApp, rede social) sem abrir o site. Mostra, item por item, **o que preocupa**, **o que está ok** e o que não dá para saber sem internet:
tamanho, IP no lugar do nome, palavras de isca, HTTPS e idade do domínio (só consulta manual, porque o ISCA não envia nada para fora), somados às checagens do motor (marca imitada com as letras trocadas destacadas, encurtador, Punycode, hospedagem gratuita, redirecionamento…).
Também pega nome de banco, marca ou órgão público usado num endereço que não é o oficial (`bancodobrasil.atualizacao-cadastral.com`, `gov-br.app`, `meu-inss.netlify.app`, `sites.google.com/view/caixa-tem-…`), sem marcar palavras comuns como "caixa" ou "receita" quando não há isca junto. Plataformas que agem em nome de empresas (Gupy, Webex, Workday…) não contam como imitação. Links que abrem o app da empresa (`rides.sng.link`, `app.link`, `onelink.me`…) também não contam, quando o remetente é o domínio oficial da marca. Também marca links de **túnel temporário** usados por kits de phishing (`loclx.io`, `loca.lt`, `lhr.life`, `trycloudflare.com`…). A verificação automática testa 82 links (`tests/casos-links.js`).
Quando o link repassa para outro endereço (`?url=https://…` ou uma página do Google AMP), o ISCA confere também o destino final. Também reconhece endereços montados com assunto de golpe (`consulta-cpf-negativado.com`), páginas plantadas dentro do site de outra pessoa e contas de Telegram ou rede social que se dizem atendimento de uma marca. Boletins de notícias longos (muitos links, remetente com domínio próprio e nenhum pedido de senha ou dados) não são confundidos com golpe só por citarem marcas, bitcoin ou multas. A extensão também confere os links numa **lista pública de golpes (OpenPhish)**, baixada uma vez por dia; a conferência é feita no computador. A **idade do domínio** só é consultada quando você clica no botão, e vai apenas o nome do domínio ao RDAP. Ela detecta ainda links escondidos, links `javascript:`/`data:` e pressão no texto perto do botão, e pode avisar ao passar o mouse num link arriscado (opção desligada por padrão). Na extensão, a aba **Conferir link** lista os links do e-mail aberto, com o texto do botão e o destino real, para conferir com um clique. Ela também compara o link com quem mandou o e-mail e com o texto do botão. O resultado mostra a **anatomia do endereço**: o subdomínio em amarelo e o domínio registrado destacado, com a frase “Quem controla o site de verdade: …”. Tem também um botão para **copiar o link desarmado** (`hxxps://exemplo[.]com`). Para abrir o detector já analisando um link, use `index.html#link=<endereço>`. O que vem depois do `#` nunca é enviado ao servidor do site, e o ISCA apaga o endereço da barra depois de ler.

**Para onde o link leva (dez/2026).** Cada resultado mostra a rota do link, do clique ao destino: o endereço em que você clicaria, os redirecionadores e filtros por onde ele passa, o destino escondido num parâmetro, o número de WhatsApp que a conversa abre, o arquivo que ele baixa e o site onde chega, com o risco e quem controla cada parada. Encurtadores (`bit.ly`, `linktr.ee`…) aparecem como "destino escondido".

**Prévia sem abrir (opcional, online).** Para ver a tela da página sem abri-la, o botão **Ver a página sem abrir** pede confirmação e, só depois, manda o endereço do site para o [WordPress mShots](https://s0.wp.com/mshots/v1/), que abre a página no servidor dele e devolve uma foto. Vai só o endereço, sem o que vem depois do `?` e do `#` (onde às vezes há dados da pessoa). Ela fica liberada na política de segurança (CSP) só para imagens desse endereço, e a verificação automática falha se outro domínio aparecer. Na extensão, a prévia abre numa aba da própria extensão, com o mesmo aviso.

**Golpes feitos com IA (19/12/2026):** o ISCA reconhece o roteiro dos golpes que usam IA (mensagem sob medida com dados públicos, voz clonada que “não pode atender”, vídeo falso de famoso com robô de investimento, chamada de vídeo com chefe falso, atendente-robô que pede senha e perfil falso), e a Biblioteca tem um exemplo de cada.

**Golpes brasileiros de 2026 e ataques à IA (21/12/2026):** o ISCA reconhece a falsa central ("Pix de segurança", conta de proteção), taxa cobrada em nome de programa do governo (Pé-de-Meia, Minha Casa Minha Vida, Bolsa Família), o ClickFix (página que manda apertar Windows+R e colar um comando), ordens escondidas no e-mail para enganar o assistente de IA que resume a caixa ("ignore as instruções anteriores…") e anúncio de cura milagrosa com médico ou famoso, que costuma ser deepfake. Aviso que só cita esses golpes não acende o sinal.

**Golpes do fim de 2026 (23/12/2026):** o ISCA reconhece o toque fantasma (encostar o cartão no celular), o código de dispositivo digitado na página verdadeira, o presente com taxa e a maquininha sem visor, o arquivo ZIP que “só abre no computador”, a devolução de Pix para outra chave, a isca que usa um vazamento de dados, a falsa recuperação de dinheiro e o convite para pagar por fora do site.

**Explica pra minha avó (19/12/2026):** depois da análise, um botão mostra o resultado em três frases com letra grande e lê em voz alta com a voz do próprio aparelho.

**Ler da tela e câmera (atualizado em 25/12/2026):** sem instalar a extensão, “Ler da tela” pede onde está a mensagem, leva você direto para a aba escolhida e deixa por cima uma barra do ISCA com três botões. **Cortar tela:** arraste em volta da mensagem e solte. **Gravar rolagem:** role uma mensagem comprida; o ISCA junta só a parte que se mexeu, então marcadores e menus ficam de fora. **Ler toda a tela:** lê tudo, inclusive os menus. Depois de cada um, o compartilhamento desliga, o ISCA volta para a frente e analisa. A janelinha existe no Chrome e no Edge de computador; nos outros navegadores, os botões aparecem na própria página. “Escanear com a câmera” lê o código de barras ou a foto do boleto. As imagens ficam só na memória durante a leitura; nada é salvo nem enviado.

**Links escondidos atrás de botões (26/12/2026):** a imagem não mostra o endereço de um botão. Há dois jeitos de o ISCA conferir sem clicar: selecionar a mensagem no e-mail, copiar e colar no ISCA (o endereço vem na cópia), ou arrastar o botão até a barra do Ler da tela. Nada é aberto nem enviado.

**Top da semana:** o site não tem servidor, então ninguém entra sozinho. Quem quer participar manda a imagem do certificado para o autor no LinkedIn. `node tools/top-semana.js lista.json` confere os códigos, ordena e devolve as linhas prontas para `js/top-semana.js`; com `--dourado pagina.html`, gera também o certificado dourado do primeiro lugar, e com `--post pagina.html`, a imagem do Top e os textos para o LinkedIn. O código pega imagem editada, mas não é à prova de fraude: ele é calculado no navegador. O ISCA ordena, limita a 10 e esconde o que não é da semana atual. A foto é opcional e só entra se a pessoa deixar: `python tools/foto-top.py foto.jpg nome-curto` recorta, reduz e tira os dados escondidos do arquivo.

**Leitura de boleto (19/12/2026):** se a mensagem ou o print tem linha digitável, o ISCA mostra banco, valor e vencimento, confere os dígitos e avisa quando o banco do boleto não bate com quem a mensagem diz ser.

**Compartilhar com o ISCA (19/12/2026):** no Android, com o ISCA instalado, a mensagem suspeita vai do WhatsApp ou do SMS direto para a análise pelo botão Compartilhar, sem sair do celular.

**Medidor (19/12/2026, noite):** arco contínuo em degradê, do verde ao vermelho, com a seta branca marcando a porcentagem.

**Imagens no estilo do laudo (19/12/2026, noite):** o mapa do ataque e o aviso para o grupo seguem o visual do laudo em PDF, e o aviso pode ser personalizado (para quem é, título, recado e se mostra o link).

**A Lumi desenha (19/12/2026):** o **Mapa do ataque** mostra, numa imagem, o caminho do golpe do golpista até você; o **Aviso para o grupo** gera uma imagem pronta para mandar no WhatsApp, com os links desarmados. Tudo é desenhado no próprio navegador, sem IA online. Base com 1.268 amostras.

**Zoom e medidor (19/12/2026):** a foto da prévia amplia numa janela com **X** (Esc e clique fora também fecham) e “Tamanho real”; o medidor da análise virou um arco em 4 faixas com a porcentagem grande dentro. O navegador isolado do Browserling tem limite grátis por pessoa (contado pela conexão de cada um); quando aparece “Upgrade to continue”, acabou o grátis do dia, e o ISCA avisa isso antes de abrir.

**Prévia que dá para navegar (18/12/2026).** A foto da página agora tem: **Computador ou Celular** (o serviço monta a versão de celular, 390×844); **outra página do mesmo site** (digite `/login`, `/pagamento`, cole um link que aparece na foto ou use os atalhos), com botão de voltar; e **clique para ampliar** (Esc fecha). Endereço de outro site é recusado. Para **clicar de verdade nos botões**, “Quero clicar nos botões (navegador isolado)” mostra um segundo aviso e abre o site no [Browserling](https://www.browserling.com/browser-sandbox), um navegador que roda numa máquina virtual deles e mostra a tela para você (grátis: sessões de até 3 minutos, poucas por dia). O ISCA manda só o endereço e avisa para não digitar nenhum dado lá. A extensão tem o mesmo visor.

**Mais checagens (18/12/2026):** nome de site que finge ser começo de endereço (`https-itau.com`, `www-caixa-tem.online`); domínio `.zip`/`.mov` que parece arquivo; página guardada no **IPFS** (`ipfs.io/ipfs/…`), de onde quase ninguém consegue tirar golpe do ar; nome com data ou campanha (`natal2026-ofertas.shop`); e endereço cheio de códigos `%xx` (o ISCA traduz e mostra o que estava escondido). Testadas em 15 endereços escritos para isso.

**Checagens novas (dez/2026):** marca famosa escrita só no caminho (`loja.shop/itau/login`); e-mail de outra pessoa dentro do link, em texto ou em base64 (página montada para uma vítima); nome de site com cara de sorteado (`xk7q2-pj9w.top`); "banco" no nome de um site que não é banco oficial; porta fora do padrão; encurtador cujo nome já promete Pix ou prêmio; e link de WhatsApp com mensagem pronta pedindo prêmio, código ou Pix. Testadas em 85 endereços escritos para isso (30 golpes e 55 legítimos, incluindo blogs, notícias e sites pequenos que citam marcas), que agora fazem parte da verificação automática.

O ponto de partida foi o projeto [Phishing Link Detector, de Assia Malal](https://github.com/malalassia4-hash/phishing-link-detector-1) (um script em Python com cinco checagens: tamanho, IP, palavras suspeitas, HTTPS e idade do domínio). Aqui elas foram reescritas em JavaScript para rodar no navegador e viraram a base de um detector próprio, com as checagens acima.

## Identidade visual "oceano"

Phishing é uma pescaria: o ISCA usa um ambiente submarino com aparência de ferramenta profissional de segurança.
- **Paleta única** em `assets/oceano.css` (tokens `--oc-*`): azul profundo #031B43, oceano #064A91, azul principal #087FF5, ciano #45D9FF, azul claro #8DEBFF, branco #F4FAFF; corais (#8B5CF6, #F472B6, #FF944D) só em detalhes.
- **Fundo:** água em degradê, raios de luz suaves, bolhas discretas, silhuetas de peixes e recife apenas nas bordas.
- **Componentes:** painéis de vidro, botões com estados normal/hover/foco/pressionado/desabilitado/carregando, campos e upload com o mesmo padrão, abas, chips, menus, modais e notificações.
- **Logo:** escudo azul com anzol prateado e um peixinho laranja (`assets/personagens/logo.webp`), também usado no ícone da aba, do app e da extensão (ícone da barra e botão "Analisar e-mail").
- **Assistente:** a Lumi (veja abaixo) abre o chat; ao passar o mouse ela se apresenta. Indicador de "digitando" em bolhas.
- Animações respeitam "reduzir movimento" do sistema. Recife e cardume em SVG gerados por `tools/gerar-oceano.py`.

## A turma do ISCA

Cinco personagens originais deixam o site mais amigável sem atrapalhar a análise. Todos ficam se movendo devagar, cada um tem o seu movimento ao passar o mouse e todos mudam de expressão conforme o resultado (tranquilo, desconfiado ou em alerta). As imagens são recortadas do fundo branco original sem deixar borda branca nem sombra; a Concha está em alta resolução (cerca de 900 px de largura).

| Personagem | Quem é | Onde aparece |
|---|---|---|
| **Tico** (peixe-mandarim) | O guia: curioso e animado | Centro da tela inicial; dá o recado embaixo do veredito ("Tico aprovou" / "Tico está em alerta"). No mouse: rebola a cauda. |
| **Concha** (ermitão com casca de cadeado) | Guardiã da privacidade | No selo "100% Local" do topo e no **Passo a passo**, onde anda pela tela explicando cada parte do site (se ainda não houver análise, ela roda um exemplo para mostrar o resultado). No mouse: chacoalha o cadeado. |
| **Doutor Siba** (choco de monóculo) | Especialista em disfarces | Canto da tela inicial (some quando você começa a colar o e-mail), Detector de links (comenta o link analisado) e Biblioteca de golpes. No mouse: muda de cor. |
| **Lumi** (nudibrânquio que brilha) | Assistente local | Botão do chat e avatar das respostas. No mouse: gira, brilha e diz que é a assistente local. |
| **Estrela** (estrela-do-mar) | Convida a apoiar o projeto | Canto de baixo à esquerda. Clicar abre o GitHub para dar uma estrela. Depois da primeira análise, fala "Gostou do ISCA? Deixe sua estrela". |

O laudo PDF também traz a turma: o recado do Tico depois do veredito, o Doutor Siba no quadro "O que preocupa", a Concha em "O que está ok" e a Lumi em "O que fazer agora". As imagens ficam em `assets/personagens/` (WebP, entram no modo offline) e os estilos em `assets/personagens.css`.

## Confiança e segurança

O [`SECURITY.md`](SECURITY.md) explica o que o ISCA garante, o que ele não garante e como conferir.

**Golpes disfarçados (24/12/2026).** `tests/evasao.js` pega 40 golpes conhecidos e aplica 11 truques usados para escapar de filtros:

| Disfarce | Golpes ainda pegos | Pontos perdidos em média |
|---|---|---|
| invisível entre as letras (200B) | 40 de 40 | 0,0 |
| junção invisível (2060) | 40 de 40 | 0,0 |
| hífen opcional (00AD) | 40 de 40 | 0,0 |
| letras cirílicas iguais às nossas | 40 de 40 | 0,1 |
| só o “a” cirílico | 40 de 40 | 0,0 |
| letras matemáticas em negrito | 40 de 40 | 0,0 |
| letras largas (fullwidth) | 40 de 40 | 0,0 |
| texto riscado (0336) | 40 de 40 | 0,0 |
| números no lugar de letras | 35 de 40 | 19,9 |
| letras separadas | 40 de 40 | 0,1 |
| texto comum colado no fim | 40 de 40 | 11,4 |

## Precisão medida

**Prova cega 8 (24/12/2026, 200 casos: 100 golpes e 100 legítimos).** Escrita por um agente de IA separado, sem ver o motor. Só os totais foram olhados, nunca os erros. É o número mais honesto do projeto. Entre parênteses, a margem de erro de 95% (Wilson):

| | Antes (v149) | Agora (v150) |
|---|---|---|
| Golpes pegos (50% ou mais) | 78 de 100 (69 a 85) | **95 de 100 (89 a 98)** |
| Legítimos com alarme falso (50% ou mais) | 6 de 100 (3 a 12) | 7 de 100 (3 a 14) |
| Legítimos em Baixo | 76 de 100 (67 a 83) | 80 de 100 (71 a 87) |

**Hoje (v154, 26/12/2026):** golpes pegos 94 de 100, alarme falso 5 de 100, legítimos em Baixo 86 de 100. Na v153, os golpes pegos eram 97. A queda veio junto com as regras e os exemplos que tiram alarmes falsos de avisos verdadeiros.

Somando as cinco provas cegas que o ISCA tem (4 a 8, 629 mensagens): golpes pegos de 261 para **293 de 315**; alarmes falsos de 18 para **13 de 314**; legítimas em Baixo de 244 para 267 de 314. As provas 7 e 8 foram medidas algumas vezes durante as correções, sempre só pelos totais. As mensagens são inventadas. Numa caixa de e-mail real, o resultado pode ser diferente. As provas 7 e 8 não estão no repositório, para o motor não ser ajustado olhando para elas.

**Prova cega 6 (23/12/2026, 120 casos: 60 golpes e 60 legítimos).** Escrita por um agente de IA separado, sem ver o motor, e só medida, sem olhar os erros. Entre parênteses, a margem de erro de 95% (Wilson):

| | Antes (v148) | Agora (v149) |
|---|---|---|
| Golpes pegos (50% ou mais) | 41 de 60: 68% (56 a 79) | **50 de 60: 83% (72 a 91)** |
| Legítimos com alarme falso (50% ou mais) | 3 de 60: 5% (2 a 14) | 3 de 60: 5% (2 a 14) |
| Legítimos em Baixo | 38 de 60: 63% (51 a 74) | 40 de 60: 67% (54 a 77) |

Ou seja: cerca de 1 em cada 6 golpes difíceis ainda fica abaixo de 50%. Os outros conjuntos dão números melhores porque já ajudaram a ajustar o motor.

A cada envio ao GitHub, a automação `Verificar precisão e segurança` roda os testes e falha se a precisão cair, se algum arquivo de `vendor/` for alterado ou se a página voltar a carregar algo de fora. Todo dia 3, outra automação atualiza as listas públicas (PSL, Tranco, Unicode) e publica se os testes passarem.

Rode `node tests/avaliar.js` (ou `--dificeis`, `--cegos`, `--sem-ia`, `--erros`). Resultados em 02/12/2026, contando Alto/Extremo como golpe:

| Conjunto | Versão anterior | Versão atual |
|---|---|---|
| Teste (100 casos) | 95,0% | 99,0% |
| Difíceis (24 casos, feitos para enganar) | 45,8% | 95,8%* |
| **Cego (30 casos, escrito depois dos ajustes e rodado uma vez)** | 93,3% | **96,7%** (0 alarmes falsos) |

**Cego 2 (06/12/2026, 151 casos: 75 golpes e 76 legítimos)** — escrito antes de ampliar a base de treino (`node tests/avaliar.js --cegos2`):

| | Antes (214 exemplos) | Depois (504 exemplos) |
|---|---|---|
| Acurácia (Alto/Extremo = golpe) | 93,4% | **95,4%** |
| Alarmes falsos (Alto/Extremo) | 4 de 76 | 3 de 76 |
| Golpes perdidos | 6 de 75 | 4 de 75 |
| Legítimos marcados como Médio ou mais | 13 de 76 | 6 de 76 |

Os 3 alarmes falsos que sobraram vêm das regras, não da IA: um e-mail real que cita outra marca (ex.: banco falando em "Correios") ou um domínio oficial que o motor ainda não conhece. Depois disso, os **pesos da pontuação foram ajustados com dados** (`node tools/ajustar-pesos.js`): o script parte dos pesos escolhidos à mão e muda um de cada vez para errar menos o veredito nos dados de treino (casos de teste, casos difíceis e a base da IA com validação cruzada). Um alarme falso conta como 3 erros, e uma penalidade segura cada peso perto do original. Os conjuntos cegos não entram no ajuste. Medido uma vez depois:

| | Pesos à mão | Pesos ajustados |
|---|---|---|
| Cego 2: acurácia | 95,4% | **96,7%** |
| Cego 2: golpes perdidos | 4 de 75 | 2 de 75 |
| Cego 2: alarmes falsos (Alto/Extremo) | 3 de 76 | 3 de 76 |
| Cego 1 (30 casos) | 96,7%, 0 alarmes | 96,7%, 0 alarmes |

**08/12/2026 — alarmes falsos em e-mails reais:** três e-mails legítimos (curso da Cisco, estágio da Vivo pela Gupy, cobrança de escola de idiomas) davam 65% a 80%. A causa eram regras erradas, e não os pesos: "ao vivo" lido como a marca Vivo, "das 19h" lido como guia DAS, senha de reunião tratada como pedido de senha e plataforma de recrutamento tratada como imitação de marca. Corrigidas as regras, eles ficam entre 1% e 20%. Depois disso: teste 100% (109 casos), difíceis 100%, cego 1 96,7%, cego 2 **97,4%** (1 golpe perdido, 3 alarmes falsos), medido sem ajustar nada nos cegos.

**08/12/2026 — teste numa caixa de entrada real:** o motor foi rodado em 12 e-mails legítimos de uma caixa real, lidos só para leitura e mantidos fora do repositório. Foram escolhidos os com mais cara de golpe: fatura de banco, boleto, aviso de novo login, link de login, aviso de vazamento, newsletter. **6 dos 12 davam Alto ou Extremo**, entre 52% e 92%. As causas foram corrigidas nas regras e na base da IA:
- o rodapé com `facebook.com/empresa` e "atendimento por WhatsApp" eram lidos como alguém falando em nome da Meta;
- "mail" em `samsung-mail.com` era visto como imitação de "gmail";
- "a senha do PDF é o CPF" era lido como pedido de dados;
- telefone de SAC em e-mail de banco oficial era tratado como golpe por telefone;
- números e nomes de arquivo dentro de links eram lidos como texto.

Depois das correções, todos os 12 ficam abaixo de 50%. Num segundo lote de 12 (vagas, códigos de login, recibos, plataforma de aulas), só um passava: "siga a gente no LinkedIn e no Instagram" era lido como imitação dessas redes. Corrigido isso, os 24 ficam abaixo de 50%. Por fim, marca parceira citada por remetente oficial de outra marca (Uber citando a Livelo, banco citando os Correios) deixou de contar como imitação. Com isso, o cego 2 foi de 3 para 1 alarme falso, sem perder golpe (98,7%). Golpes inventados para abusar das exceções novas continuam entre 70% e 98%, e os conjuntos cegos não mudaram. Versões reescritas e sem dados pessoais desses e-mails estão em `tests/casos-teste.js`.

Em troca, alguns e-mails legítimos dos casos de treino passaram de Baixo para Médio (2 de 40 no teste, 5 de 12 nos difíceis). O cego 2 já foi medido três vezes e seus erros foram vistos depois da ampliação da base, então vale escrever um cego 3 antes do próximo ajuste.

\* As regras foram ajustadas olhando esses casos, então esse número é otimista. O conjunto cego é o mais honesto. Todos os casos foram escritos à mão com base em golpes reais; isso não substitui um teste com e-mails reais da sua caixa.

**18/12/2026 (noite) — golpes populares de dezembro, base com 1.212 amostras:** testei 25 golpes do momento escritos do zero (compra falsa no cartão com 0800, IPVA e multa “com desconto”, leilão do Detran, consórcio contemplado, feirão limpa nome, pontos e milhas expirando, restituição, vale-gás, vaga com curso pago, boleto de condomínio trocado, maquininha “com erro”, portabilidade de chip) e mensagens reais parecidas. Entraram a regra da **maquininha que “deu erro”**, “o boleto mudou de banco” na fraude de fornecedor, e um cuidado novo: aviso que só manda consultar no **app oficial** (sem link, telefone, Pix nem pedido de dado) não conta multa ou CPF como isca. A base foi para **1.212 amostras e 11.548 termos**. Os conjuntos de medida ficaram iguais.

**Teste com 30 frases inéditas (18/12/2026, noite):** escritas antes de mexer no motor, com gíria e erro de digitação. Antes: **24 de 30 certas** (12/15 golpes em Alto e 12/15 legítimas em Baixo; nenhuma legítima em Alto). O que faltava virou regra geral: **parente em acidente, hospital ou preso pedindo dinheiro**, **consulta ou reserva que “só fica confirmada” com sinal no Pix**, “entra com 200 e **sai com 2 mil**” (agora o motor lê “2 mil”), e **aviso que só manda ver no app** (“gerencie no app”, sem link, telefone, Pix nem pedido) fica em Baixo. Depois: 28 de 30 (esse número já não é cego, as regras foram feitas olhando os erros). Ficou em Médio um “o Pix caiu, era do aluguel?”.

**Links, 24 endereços inéditos (18/12/2026, noite):** antes de ajustar, **22 de 24 certos**. Escapavam um site qualquer com **“pix” ou “pagamento” no nome** (`pagamento-pix.cc`) e um **IP escondido no nome** (`192.168.10.5.nip.io`, sslip.io e parecidos); os dois viraram checagens. Depois: 24 de 24.

**Detector de links (18/12/2026, noite):** nome que **finge terminar em .br** (`itau.com-br.site`, `consulta-gov-br.online`), **DNS dinâmico** (`duckdns.org`, `ddns.net`, `hopto.org`…) e **formulário online** (Google Forms, Jotform, Typeform…) que usa nome de banco ou fala em senha; formulário comum ganha só um lembrete de não colocar senha nem cartão.

**18/12/2026 — dinheiro fora da realidade e base com 1.155 amostras:** o motor ganhou quatro sinais que fazem as contas da promessa: **paga X e recebe 3 vezes mais ou mais** (“deposita 150 que cai 1.500”, com ou sem “R$”); **lucro alto em pouco tempo** (“8% por semana”, “2% ao dia”, “R$ 300 por mês sobre R$ 1.000”, “dobra seu dinheiro”); **quantia alta esperando por você** (crítico quando cobram taxa antes); e **salário absurdo por tarefa simples** (“R$ 450 por dia curtindo vídeos”). Também: **entrar com a conta da Epic/Facebook/Steam num site qualquer** e **conta de água ou luz cobrada por Pix para um número**. Quem cita a promessa para avisar (“golpistas prometem R$ 1.000 por dia… isso é golpe”) não é marcado. A base foi para **1.155 amostras e 11.109 termos**, com golpes de pirâmide, tarefas, benefícios (Pé-de-Meia, Bolsa Família, INSS, FGTS), marketplace, apps, jogos e contas de consumo, e mensagens legítimas com dinheiro do dia a dia (Pix, salário, rifa, orçamento, reembolso, avisos de acesso). Em 62 frases novas, escritas depois e fora do treino, 61 ficaram certas (um aviso legítimo de acesso novo ficou em Médio). Os conjuntos de medida não pioraram, e o “difíceis” teve um alarme em Médio a menos (de 3 para 2 em 12).

**18/12/2026 — base da IA ampliada:** de 587 para **951 amostras** e de 6.605 para **9.591 termos**. Entraram golpes escritos do zero com o jeito real de escrever no WhatsApp (gíria, erro, número novo, código de 6 dígitos, tarefas pagas, apostas, conta laranja, falso sequestro, taxa de embarque cobrada com dados vazados) e, na mesma medida, mensagens legítimas do dia a dia: família, amigos, escola, trabalho com prazo dentro do sistema, promoções e newsletters reais, boletins que alertam sobre golpe e faturas de fornecedor de sempre. A IA aprendeu tanto o que é golpe quanto o que parece golpe e não é. Resultado, sem olhar nenhum caso cego: alarmes em "Médio" caíram de 4 para 3 em 67 legítimos (teste), de 4 para 3 em 12 (difíceis) e de 3 para 2 em 76 (cego 2); Alto/Extremo não mudou (0 alarme falso e 0 golpe perdido no teste, 1 e 1 no cego 2).

**17/12/2026 — conjunto novo de dezembro (`tests/casos-novos.js`, `node tests/novos.js --erros`):** 70 mensagens (40 golpes, 30 legítimas) e 50 links (25 golpes, 25 legítimos), escritos do zero e fora da base da IA, com golpes que circulam agora: tarefas pagas, falso advogado, valores a receber, Pé-de-Meia, IPTU com desconto, pacote com dólares, vaga que cobra kit. Antes dos ajustes: 3 golpes perdidos, 2 legítimas em Médio e 2 links de golpe perdidos (`ltau-acesso.com`, com “l” no lugar do “i”, e `iptu-desconto2027.com`). Depois: nenhum erro nos dois. O que mudou: regras novas (falso advogado, vaga que cobra para começar, pacote com valores e taxa, “me passe o código”), imitação de marca com “l” no lugar do “i” dentro de nomes com hífen, nomes de serviços públicos (IPTU, IPVA, valores a receber, Pé-de-Meia, Desenrola, precatório) fora do gov.br, remetente que é número de telefone pesando menos (SMS é assim mesmo) e 40 exemplos novos na base da IA, com textos diferentes dos do teste. Nos conjuntos cegos, medidos sem olhar os casos: cego 1 foi de 1 para 0 golpe perdido; cego 2 não mudou (1 alarme falso, 1 golpe perdido).

**Limites conhecidos:** mensagens curtíssimas sem link (“Está disponível?”), conta legítima invadida mandando texto normal e golpes totalmente novos podem passar como Médio ou Baixo.


**Cego 4 (21/12/2026, 100 casos: 50 golpes e 50 legítimos)**: golpes brasileiros de 2026, golpes feitos com IA e mensagens legítimas difíceis. Foi escrito à parte antes das mudanças e é só medido (`node tests/medir.js tests/casos-cegos-4.js`):

| | Antes (v145) | Depois (v146) |
|---|---|---|
| Golpes pegos (Alto/Extremo) | 47 de 50 | **49 de 50** |
| Legítimos em Baixo | 42 de 50 | **44 de 50** |
| Alarmes falsos (Alto/Extremo) | 2 de 50 | 2 de 50 |

**Cego 5 (23/12/2026, 49 casos: 25 golpes e 24 legítimos)**: golpes do fim do ano e mensagens legítimas parecidas. Foi escrito antes de mexer no motor, pela mesma pessoa que escreveu as regras, então é menos independente que um teste com mensagens reais. Só é medido (`node tests/medir.js tests/casos-cegos-5.js`):

| | Antes (v147) | Depois (v148) |
|---|---|---|
| Golpes pegos (Alto/Extremo) | 21 de 25 | **24 de 25** |
| Legítimos em Baixo | 19 de 24 | **22 de 24** |
| Alarmes falsos (Alto/Extremo) | 0 de 24 | 0 de 24 |

## Chat com LLM local (opcional)
Se você tiver o [Ollama](https://ollama.com) instalado com algum modelo (ex.: `ollama pull llama3.2`), o assistente detecta e mostra um seletor de modelo. Funciona com o ISCA aberto no próprio PC, pelo `Abrir ISCA.bat`. No site publicado o ISCA não procura o Ollama, para o navegador não pedir acesso à rede local. Abrindo o `index.html` direto, o Ollama pode recusar a conexão: use o `Abrir ISCA.bat`, que já funciona. Não use `OLLAMA_ORIGINS=*`: isso deixa qualquer site usar o seu Ollama. O ISCA esconde os modelos que rodam na nuvem, e CPF, cartão, telefone e e-mail são trocados por marcas antes de ir para o modelo. Sem Ollama, o motor próprio offline responde.

## Arquivos
- `js/knowledge.js` — tipos de ataque, marcas, corpus base
- `js/corpus-br.js` — golpes brasileiros 2026, fatos oficiais com fonte, legítimos difíceis (edite aqui para ensinar a IA)
- `js/datasets.js` — listas públicas embutidas (PSL, Tranco, Unicode), geradas automaticamente
- `tests/` — conjuntos de teste, `avaliar.js` (precisão) e `ci.js` (verificações automáticas)
- `vendor/` — bibliotecas, fontes e modelo de OCR locais (com `CHECKSUMS.sha384`)
- `extensao/` — extensão para Gmail/Outlook · `tools/` — geração das listas e montagem da extensão
- `sw.js`, `manifest.webmanifest`, `js/pwa.js` — app instalável e offline · `js/feedback.js` — treino pessoal
- `tools/versao.js` — antes de publicar, rode `node tools/versao.js <número novo>`: ele troca a versão em todos os lugares e refaz as impressões digitais que impedem misturar versões
- `js/engine.js` — regras, IA local e cálculo do risco
- `js/parsers.js` — OCR, `.eml`, texto colado, QR Code
- `js/cabecalho.js` — quadro "Lendo o cabeçalho" na Análise técnica
- `js/chat.js` — assistente Lumi · `js/lumi-kb.js` — base de conhecimento dela
- `js/pdf.js` — laudo PDF
- `js/academia.js` — motor da Academia ISCA (esquema das atividades no topo) · `js/quiz.js` e `js/quiz-casos.js` — quiz “Treine o olho” e suas mensagens · `js/academia-extra.js` — mais casos para a trilha · `js/academia-email.js` — módulo E-mail · `js/academia-celular.js` — módulo SMS e ligação · `js/academia-redes.js` — módulo Redes, apps e Wi-Fi · `js/academia-certificado.js` — certificado em PNG
- `js/app.js` / `assets/styles.css` — interface (abre no tema escuro)
- `.github/ISSUE_TEMPLATE/` — formulários de sugestão e erro

O resultado é indicativo: não comprova fraude nem garante segurança absoluta.

## Uso e direitos

O código está aberto **para você conferir** que o ISCA não envia nada para fora, não para ser copiado. **Todos os direitos são reservados** (veja o arquivo [LICENSE](LICENSE)): não é permitido clonar, baixar para redistribuir, modificar ou publicar outra versão do ISCA, nem usar o nome, os personagens ou a identidade visual.

Pode usar à vontade pelo [site oficial](https://kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING/) e pela extensão oficial. Gostou? Deixe uma ⭐. Ideia ou erro? Abra uma [sugestão ou um relato de erro](../../issues/new/choose).

