# Mudanças do ISCA

## 29/12/2026 — Extensão: menos alarme falso, anúncios do Gmail e painel mais limpo

**Notas (extensão e site)**

- E-mail comum de empresa, como pedido enviado, propaganda, aviso de conta e novidade de rede social, costuma ficar em risco baixo quando nada é pedido e os links são de quem enviou, do serviço que ele usa para mandar e-mail, de rede social ou de site oficial.
- O selo azul do Gmail baixa mais a nota quando o e-mail não pede nada. Se pedir senha, código ou pagamento, ou levar para site desconhecido, o selo ajuda bem menos.
- “Limited” só é ameaça quando fala da conta ou do acesso. Link quebrado, sem site nenhum, não conta mais como perigoso.
- Endereços curtos oficiais, como `c.gle`, são reconhecidos.
- Desconto em curso não é mais lido como taxa adiantada.
- O endereço de clique que a própria empresa usa para contar visitas não é mais lido como destino trocado, e o convite para o aplicativo oficial não conta como pedido de instalar programa.
- Sobem mais: mensagem que manda responder com o código ou passá-lo para um atendente, propaganda com nome de marca que pede login em outro site, e pedido para instalar AnyDesk ou TeamViewer.
- Mais golpes percebidos: cópia de “novo login” com link de fora, “nossa conta de Pix mudou” e, em espanhol, taxa de entrega, bolsa e cartão-presente.

**Extensão**

- Anúncio aberto na aba Promoções do Gmail agora é conferido, com o nome do anunciante.
- O botão mostra “Lendo” enquanto o e-mail carrega, e a nota sai também em janela separada, conversa e troca rápida.
- Painel reorganizado: resposta primeiro, três motivos à vista, links por site e “Ensinar o ISCA” separado. O resto fica em “Mais opções”.
- Novo: “Para onde os links levam” e “Não fala em senha, código nem pagamento”.
- “Conferir link” começa pelos links de maior risco e avisa quantos ficaram de fora. Ao abrir um deles, “Voltar aos links” volta para a lista.
- Corrigido (extensão e site): ao colar uma mensagem inteira em “Conferir link”, o ISCA agora acha todos os links e mostra o de maior risco. Antes podia dar nota baixa para uma mensagem com link de golpe. Texto sem link avisa “Isto não é um link”.
- “Desfazer” depois de “Era golpe” ou “Era legítimo”: o treino volta a ser o que era.
- E-mail que não carregou aparece como não conferido, sem porcentagem.

## 28/12/2026 — Lumi e Academia em inglês e espanhol, propaganda de loja, trilha que não se perde

**Resultado**

- Corrigido: risco baixo aparecia em amarelo quando o ISCA não lia a imagem inteira. Agora a porcentagem e o nível ficam verdes, e só o quadro do aviso fica amarelo.
- “A mensagem tem botão ou link?” também aparece em print de e-mail que já traz um endereço escrito e em imagem lida pela metade.
- “Mãe, esse é meu número novo” não recebe mais “Parece seguro”: a nota é a mesma, mas o conselho é ligar para o número antigo.
- Propaganda comum de loja, mesmo com “só hoje” ou “última chance”, fica em risco baixo, com o conselho de pesquisar a loja se você não a conhece. Vale quando ela tem “cancelar inscrição” e os links são do próprio site. Desconto de 70% ou mais e pedido de dados continuam pesando.
- “Explica pra minha avó” explica o golpe do número novo como alguém fingindo ser da família.
- O Tico diz o que fazer logo na chegada: colar a mensagem estranha.
- As opções de “O que você fez com essa mensagem?” têm cara de botão.
- Clique duplo em “Escanear mensagem” não aperta mais “Era golpe” sem querer.
- A frase dos gatilhos não fala mais de remetente e links que não existem. “Copiar resumo” mostra a gravidade em português.
- O nome e a data do laudo em PDF usam a hora do aparelho.

**Celular e tablet**

- “Já paguei ou cliquei” mostra os passos logo depois do toque, e a conversa com a Lumi ganhou espaço.
- No tablet, a página não passa mais da largura da tela. A estrela do GitHub não cobre mais o resultado.

**Academia**

- Recarregar a página ou apertar Voltar não perde mais a trilha: aparece “Continuar de onde parei”. O andamento fica só naquela aba, sem o nome, e vale por 6 horas.
- Cada nova atividade já aparece no topo da tela.
- A estrela do GitHub não cobre mais o botão “Conferir”.

**Biblioteca**

- Ficha nova: “Falso parente com número novo”. A busca aceita as palavras em qualquer ordem e mostra os golpes mais próximos.
- Pelo teclado, o Tab não sai mais da janela aberta.

**Detector de links**

- Texto que não é link, como “meu banco” ou “12345”, recebe uma explicação em vez de uma nota.

**Idiomas**

- Inglês e espanhol agora cobrem a Lumi (respostas, passo a passo, imagens e textos de apoio), a Academia com as mensagens de treino, o certificado, o laudo em PDF, a Biblioteca e o Detector de links.
- A Lumi entende perguntas digitadas em inglês e espanhol e reconhece o texto do certificado nos três idiomas.
- Continuam em português: as mensagens de exemplo da Biblioteca, o nome de golpes conhecidos e o texto do mapa do ataque e do aviso para o grupo.
- Recarregar a página mantém o idioma escolhido. Se a tradução não carregar, a tela avisa.
- Quem usa em português não baixa os textos dos outros idiomas.
- Voltar para o português devolve todos os textos exatamente como eram.

**Top da semana**

- `tools/top-semana.js` com `--post pagina.html` cria a imagem do Top para o LinkedIn e dois textos: o anúncio do autor e uma sugestão para quem ficou em primeiro.
- O texto do certificado para o LinkedIn conta o que a pessoa treinou com o ISCA.

**Lumi**

- Faz imagem de todos os golpes da Biblioteca e de assuntos como engenharia social e man in the middle, mesmo com o nome escrito errado.
- Mande a imagem do seu certificado: a Lumi lê e comenta a nota e explica como entrar no Top da semana, postar no LinkedIn e conferir o código.
- Imagem que imita o certificado do ISCA e pede dinheiro, dados ou clique recebe alerta.
- Respostas novas: falso policial, foto usada por outra pessoa, comprovante de Pix, cartão-presente, mensagem do RH e tamanho da senha.

**Detecção**

- Reconhece mais golpes do dia a dia: cobrança para devolver bicho ou objeto perdido, código que “vai chegar”, rosto filmado para entregar presente, venda com pagamento “preso”, busca de joias e fila pública furada.
- Lê melhor golpe disfarçado: palavra partida por sinal, emoji ou quebra de linha, número no lugar de letra, letra de outro alfabeto e texto quase invisível no .eml e na extensão.
- Golpe curto escondido no meio de um texto comum aparece com mais frequência.
- Propaganda de loja que pede senha, cartão ou doação não é tratada como propaganda comum.
- Menos alarme falso em código de entrega que já vem escrito, troca de senha que você pediu, site com acento comum e no roteador de casa.
- Menos alarme falso em lista de documentos para levar e em recado de celular quebrado.
- Novas fontes oficiais: INSS, Valores a Receber e Anatel.

**Extensão 1.8.7**

- Fecha com Esc, funciona melhor pelo teclado, cabe em tela estreita e tem links mais legíveis.
- Esc também fecha quando ela foi aberta com o mouse, e a parte recolhida do e-mail é lida quando você abre.
- Avisa quando foi atualizada e a página precisa ser recarregada.

## 26/12/2026 — Top da semana com foto, Entrada mais equilibrada

**Top da semana**

- Cada pessoa aparece com a foto que ela deixou publicar, e o número da posição fica ao lado. Sem foto, aparecem as iniciais.
- Primeiro lugar em dourado, segundo e terceiro com medalha.
- O certificado do primeiro lugar diz “Top 1 da semana”, com parabéns e agradecimento.
- `tools/foto-top.py` recorta, reduz e tira os dados escondidos da foto.

**Entrada**

- O painel fica no meio da altura, “Escanear mensagem” ficou mais longo, e Tico e Doutor Siba ficaram mais baixos.

**Lumi**

- Peça uma imagem com as suas palavras: “gere uma imagem pra minha avó sobre phishing”. São 75 assuntos, 4 modelos, letra grande para os mais velhos e formato para o status. Tudo é montado no aparelho.
- Dá para mudar a imagem conversando: letra maior, outra cor, outro público.
- Recusa imitar banco, comprovante ou aviso oficial e oferece uma imagem de alerta.
- Corrigido: pedir uma imagem mostrava a linha do CVV e a resposta errada sobre phishing de imagem.

**Resultado**

- Conferir o botão de uma imagem agora é uma faixa baixa, logo abaixo do veredito. “Como copiar?” abre os três passos lado a lado.
- Numa tela comum, o veredito, a faixa e os botões aparecem sem rolar.
- “Explica pra minha avó” avisa quando ainda falta conferir o botão. No celular, a escolha de voz não passa mais da borda.

**Passo a passo**

- Mais curto e atualizado: mostra como conferir o link de um botão e o que fazer se você já clicou ou pagou.
- No fim, dá para escolher um assunto: resultado e laudo, links e Biblioteca, certificado e Top da semana, app e ajustes.
- Não apaga mais o texto que você já tinha escrito e, ao sair, a tela volta para onde estava.

**Configurações**

- Botão “Seguir no LinkedIn” em destaque, na cor coral. Botões maiores, mais fáceis de tocar no celular.

## 26/12/2026 — Atualização sem tela quebrada, link da imagem sempre explicado e 60 golpes

**Atualização do site**

- Quem já usa o ISCA abre sempre uma versão inteira. Antes, logo depois de publicar, a página antiga podia abrir com o visual novo.
- A versão nova entra sozinha se você ainda não mexeu em nada. Se já escreveu algo, o ISCA só avisa.
- Atualizar baixa só o que mudou: o leitor de imagens não é baixado de novo.

**Entrada e Sobre**

- Painel e cartões maiores, “Escanear mensagem” maior e no centro, Tico e Doutor Siba mais longe do painel.

**Leitura de imagens**

- Leu uma imagem e não deu para ver o link? O ISCA sempre mostra como copiar o link do botão e conferir junto.
- O resultado de uma imagem não diz que está tudo certo enquanto o botão não foi conferido. O laudo em PDF também avisa.
- Reconhece muito mais botões em português, inglês e espanhol.
- Gravar rolagem: foto e capa de disco geram bem menos avisos falsos de “não consegui ler”; se a rolagem pular um pedaço, o ISCA percebe. Assunto e remetente não ficam mais de fora.
- Quando falta uma parte, o aviso diz o quê: texto borrado, rolagem rápida demais ou mensagem comprida.

**Análise e Biblioteca**

- Biblioteca com 60 golpes: entram a cobrança falsa de pedágio sem cancela, a tarefa paga e o falso intermediário na venda de carro. A última fila não termina mais com um cartão sozinho.
- 98 amostras novas sobre esses três golpes, metade golpe e metade mensagem de verdade parecida.
- Promoção de loja com “frete grátis” não conta mais como cobrança de taxa, nem “40% de desconto” como quitação de dívida.

**Academia**

- Compartilhar no LinkedIn: o ISCA baixa e copia a imagem na cor escolhida antes de abrir o LinkedIn e mostra os passos numa caixa que fica na tela.
- O certificado dourado é reservado para o primeiro lugar do Top da semana.
- Conferir um certificado: saiu a parte que era só do autor. O Top desempata por quem não usou dica e por quem terminou primeiro.

## 26/12/2026 — Entrada mais leve, Lumi que conversa e certificado em cores

**Entrada**

- Os três cartões ficam no topo. Remetente, assunto e texto ficam num retângulo só, com os exemplos embaixo e o “Escanear mensagem” maior.

**Leitura de prints**

- O ISCA lê letra clara em faixa preta, botão colorido e tema escuro na mesma imagem.
- Avisos comuns, em português ou inglês (atualização de termos, falha de sistema, código de acesso), deixaram de ser recusados como “não é mensagem”.
- Se uma parte do print não puder ser lida, o ISCA analisa o que leu e avisa que falta o resto.
- **Botão na imagem:** o resultado ensina a copiar o link do botão e tem um campo para colar e conferir junto, sem abrir a página.

**Análise**

- Avisos de verdade de marcas (código de acesso, novo login, recibo, reserva, termos, GitHub) não aparecem mais como risco alto, mesmo lidos de um print.
- O ISCA avisa quando alguém pede para você repassar um código, mostrar a tela ou mandar os códigos de reserva.
- SMS de compra do banco com telefone vira dúvida, com o conselho de ligar para o número do verso do cartão.
- Mais **283 exemplos** (129 golpes e 154 mensagens verdadeiras), em português, inglês e espanhol. A IA local agora aprende com 3.028 exemplos, com o mesmo tempo de abertura.
- **Medido em 120 casos guardados à parte:** golpes pegos, de 51 para **56** em 60; mensagens verdadeiras em risco baixo, de 50 para **60** em 60. **Piorou na prova cega 8:** golpes pegos, de 97 para 94 em 100; alarmes falsos iguais (5 em 100).
- Mais 6 fontes no Sobre.

**Lumi**

- Lembra o assunto enquanto o chat está aberto: “e agora?”, “quanto tempo demora?” e “já fiz” continuam no mesmo caso. “Limpar” apaga.
- Quando não tem certeza, pergunta o que aconteceu, com botões, em vez de adivinhar.
- Conversa sobre a mensagem analisada e nunca promete que é segura.
- “Explica mais simples” resume em três frases, e há um texto pronto para falar com o banco (MED e protocolo).
- Ajuda para quem cuida de pais, avós e amigos que caíram em golpe.
- O cartão de apoio (CVV) aparece menos em perguntas do dia a dia e reconhece mais frases de quem está em risco.
- **Medido em 61 perguntas guardadas à parte:** respostas certas, de 22 para **48**.

**Certificado e Top da semana**

- Seis cores para escolher. A prévia, o download e o LinkedIn usam a cor escolhida.
- Em Conferir um certificado, se o código bater, dá para baixar a imagem de novo (2ª via, sem as notas por módulo).
- Título e selo mais fáceis de ler.
- O Top da semana leva ao LinkedIn do autor, e o texto do post cita o autor.

**Detector de links**

- Os dois quadros têm a mesma altura, os exemplos ficam alinhados e o texto explica melhor o que é conferido.
- Quando a foto de uma rede social não sai, a tela explica o motivo.

**Sobre**

- Quem fez o ISCA, com o botão Seguir no LinkedIn.

## 26/12/2026 — Links escondidos, Entrada nova e Top da semana

**Link atrás do botão**

- **Copie e cole:** ao colar uma mensagem copiada do e-mail, o endereço escondido em cada botão vem junto e entra na análise.
- **Arraste:** no Ler da tela, arraste o botão do e-mail até a barra do ISCA. Ela pega o endereço sem abrir a página.
- A imagem sozinha não mostra o endereço de um botão, e uma página não pode mexer o mouse em outra aba. Por isso são estes dois caminhos.

**Entrada**

- “Cole ou arraste”, “Ler da tela” e “Escanear com a câmera” viraram os maiores cartões da tela. O texto da mensagem ficou menor.
- Em Mais opções, os dois campos têm a mesma altura.
- O balão do Tico sai do lado dele.

**Análise**

- Mais **221 exemplos** (107 golpes e 114 mensagens verdadeiras) e 4 sinais novos para os golpes de janeiro a março: IPVA, matrícula, Prouni e Sisu, vagas, falso fornecedor, Carnaval, trocas e golpes com IA. A IA local agora aprende com 2.745 exemplos.
- Menos alarme falso em “cancelamento grátis”, assinatura cancelada a pedido e desconto comum de loja.
- **Medido em 112 casos guardados à parte:** golpes pegos, de 50 para **52** em 56. As mensagens verdadeiras ficaram iguais: 51 de 56 em risco baixo e 3 com alarme falso.
- **Prova cega 8** (200 casos, só medida): golpes pegos, de 95 para **97** em 100; alarmes falsos, de 4 para 5 em 100.
- Mais 8 fontes no Sobre.

**Laudo PDF**

- A lista de fontes continua na página seguinte, em vez de passar por baixo do rodapé.
- A turma do ISCA fecha todos os laudos.

**Academia**

- **Top da semana** subiu na página e vira sozinho toda segunda-feira. Ao conferir um certificado da semana, aparece a linha pronta para o dono do projeto publicar.
- O código do certificado entra em maiúsculas e com o tracinho automático.
- Novo texto para o LinkedIn, com #ISCA e #DetectorDePhishing.

**Detector de links**

- “Ver a página sem abrir” virou um botão grande, logo abaixo do resultado.
- O motivo mais forte aparece primeiro, no destaque e na lista.
- **Conferências novas:** “gov” em site que não é do governo, apelido de banco no nome, endereço sorteado para cada vítima, página em pasta técnica, login verdadeiro usado como ponte, pedido de acesso a e-mails, código para conectar outro aparelho, link que abre aplicativo e WhatsApp de fora do Brasil.
- **Menos alarme falso** em descadastro, endereço com acento, códigos de rastreio, Canva, Notion, Google Maps e Linktree.
- **Medido em links guardados à parte:** golpes com 50% ou mais, de 39 para **43** em 47; os 47 legítimos continuam em risco baixo.
- O crédito ao Phishing Link Detector, de Assia Malal, foi para a aba Sobre.

## 26/12/2026 — Avisos brasileiros, Ler da tela mais direto e LinkedIn

**Menos alarme falso em aviso brasileiro**

- O ISCA conhece melhor os avisos de verdade do gov.br, Jusbrasil, Serasa, bancos, contas de consumo, lojas e entregas, inclusive quando lidos da tela.
- **Prova com 78 avisos que o motor nunca viu:** em risco baixo, de 59 para **68**; em risco alto, de 7 para **3**.
- **Prova cega 8** (200 casos, só medida): golpes pegos continuam em 95 de 100; alarmes falsos de 7 para **4** em 100.
- Palavras como “processo”, “boleto” ou “código” não sobem mais a nota sozinhas: precisa haver um pedido perigoso. “Baixe o app” no rodapé não conta como pedido para instalar.
- Copiar o endereço oficial no remetente não salva o golpe: quem pede Pix ou senha continua com nota alta.
- A IA local ganhou 148 exemplos.
- **Limite conhecido:** print curto, só com um botão, ainda pode receber de 50% a 70%.

**Links no print**

- Endereço quebrado em duas linhas agora é lido inteiro, e frase comum (“mercado. Com isso”) não vira mais link.
- Quando o link está escondido atrás de um botão, o ISCA avisa e ensina a conferir.

**Ler da tela**

- Ao escolher a aba, o navegador já vai para ela, com a janelinha por cima. Antes o ISCA continuava na frente.
- A janelinha virou uma barra pequena, com três botões e ícones.

**Tela de entrada mais limpa**

- “Cole ou arraste”, “Ler da tela” e “Escanear com a câmera” têm o mesmo tamanho.
- “Onde você recebeu?” e “Cabeçalhos técnicos” foram para **Mais opções**. O arquivo `.eml` já traz os cabeçalhos sozinho.
- “Já paguei ou cliquei” virou um link discreto embaixo do botão de escanear.
- No resultado, todos os botões têm a mesma cor. O painel “100% Local” trocou o verde pelo azul do resto do site.

**Academia**

- **Compartilhar no LinkedIn:** escolha um dos três títulos ou escreva o seu. O LinkedIn abre com o texto e o link, e a imagem do certificado fica copiada para colar com Ctrl+V. No celular, usa o compartilhar do aparelho.
- **Top da semana:** só com quem pediu para aparecer.

**Sobre:** mais 22 fontes, quase todas dos próprios serviços, explicando como falam com o cliente.

## 25/12/2026 — Ler da tela: só a mensagem

Lendo a tela inteira, o ISCA também lia marcadores e menus. Um marcador chamado “Boleto” podia deixar um e-mail comum com nota alta.

- **Janelinha por cima do e-mail** (Chrome e Edge de computador): os botões do ISCA acompanham você na aba da mensagem. Nos outros navegadores, eles aparecem na própria página.
- **Cortar tela:** arraste em volta da mensagem. Ao soltar, o ISCA volta para a frente e analisa.
- **Gravar rolagem:** para mensagem comprida. Role até o fim e o ISCA junta os pedaços. Só entra o que se mexeu, então marcadores e menus ficam de fora. Vai até cerca de 1 minuto.
- **Ler toda a tela:** continua existindo e avisa que lê os menus também.
- Se você rolar depressa demais e faltar um pedaço, o resultado diz “Não li tudo”.
- No teste no Edge, com um e-mail comum e marcadores como “Boleto vencido urgente” ao lado, a nota foi 73% lendo tudo e 17% cortando ou gravando.

## 24/12/2026 — Teste de invasão, correções e mais acertos

Uma equipe de agentes de IA tentou enganar, travar e invadir o ISCA em três ondas. Outra corrigiu as falhas, numa ordem decidida por um agente juiz. Na primeira onda, 58 falhas foram confirmadas (1 crítica e 15 altas). Nenhum ataque executou código nem fez a página enviar dados.

**Mais difícil de enganar**

- **Confiança só com prova:** nome, aviso ou texto escritos pelo golpista não baixam mais a nota.
- **Golpe escondido** em comentário, formatação, meio de texto gigante, redirecionador ou parte estranha do `.eml` agora é lido.
- **Frase que tranquiliza não desliga o alerta:** “já paguei metade” ou “pelo aplicativo do banco” só valem para aquele trecho.
- **Golpes por história:** o ISCA reconhece combinações de pretexto, pressa, sigilo e pedido. A IA local aprendeu com mais de 500 exemplos novos (2.374 no total).
- **Prova cega 8** (200 casos, só medida): golpes pegos de 78 para **95 de 100**; alarmes falsos de 6 para 7 em 100. Nas cinco provas cegas somadas, os alarmes falsos caíram de 18 para 13 em 314.

**Mais difícil de travar**

- Textos, links, cabeçalhos e imagens feitos para congelar a página têm limite. Um texto que levava até 25 segundos agora leva 0,1.
- A leitura de print tem limite de tempo e botão **Cancelar**.

**Mais honesto**

- **"Não li tudo":** mensagem só com imagem, protegida por senha, vazia, só com anexo ou grande demais recebe um aviso. O ISCA não diz mais que parece segura.
- **A nota é sempre da última mensagem:** digitar, colar ou abrir outro arquivo tira a nota anterior na hora.
- Se a análise falha, a tela diz que falhou e que isso não quer dizer que a mensagem é segura.

**Lumi**

- Reconhece quando a pessoa está em sofrimento, é menor de idade ou sofre ameaça com foto íntima. Mostra primeiro onde buscar ajuda (CVV 188, SAMU 192, 190). O 188 fica sempre no rodapé.
- **Chantagem emocional:** quando a mensagem usa suicídio ou UTI para pedir dinheiro, a Lumi mostra o apoio primeiro e o alerta de golpe logo abaixo.
- Esse reconhecimento é automático e pode falhar. Ele não substitui ajuda profissional.
- **Ollama:** modelo que roda na nuvem é recusado, e dados pessoais são cobertos antes do envio ao modelo local.

**Privacidade e projeto**

- **Modo avó:** a voz do computador é a padrão. A voz online só fala se você a escolher.
- **Prévia de link:** tira usuário, senha, código e dados pessoais do endereço antes do envio.
- **Extensão 1.8.2:** reconhece link que finge ser do Google, lê melhor o remetente no Outlook, marca com "?" o que não conseguiu ler e apaga as consultas de idade em até 48 horas.
- jsPDF 4.2.1, ações do GitHub fixadas por versão exata e seis testes de segurança novos (`tests/seg-*.js`).

**O que ainda escapa:** alguns golpes em espanhol e inglês, cobrança pequena com pretexto banal e site próprio sem marca conhecida. Número no lugar de letra ainda derruba a nota: 35 de 40 golpes pegos, contra 37 na versão anterior.

## 23/12/2026 (noite) — Auditoria de segurança, golpes disfarçados e IA nova

- **Falhas corrigidas.** Uma auditoria tentou enganar e travar o ISCA. Foram corrigidos:
  - um link de 1 KB que travava a página;
  - um "dmarc=pass" escrito dentro do endereço do remetente, que era lido como aprovação;
  - um `.eml` com uma parte inocente na frente, que escondia o golpe;
  - um caractere estranho no meio do texto codificado, que impedia a leitura.
- **Disfarces desfeitos:** letras invisíveis, letras de outro alfabeto, negrito matemático, texto riscado, letras separadas e números no lugar de letras. O disfarce vira um sinal. O teste novo `tests/evasao.js` confere 11 truques em 40 golpes.
- **Página mais fechada:** a política de segurança não aceita mais script solto nem `eval`.
- **IA local nova:** além de palavras, compara pedaços de palavras, então aguenta gíria e erro de digitação. Aprendeu 328 exemplos novos (1.815 no total).
- **"Roteiro de golpe":** quando a história parece golpe **e** a mensagem pede dinheiro, código, acesso ou dados, o ISCA avisa e diz o que ela quer.
- **Sinais novos** para golpes de 2026: votação que rouba o WhatsApp, reserva de hotel, UTI, falsa audiência, empréstimo "por engano", anuidade de conselho, e-mails retidos, conta alugada e outros.
- **Pix copia e cola:** o ISCA lê o código e mostra para quem o dinheiro vai. Avisa quando a cobrança fala em nome de empresa e a chave é de uma pessoa.
- **Arquivo `.eml`:** examina anexos, formulários, convites de agenda (`.ics`) e texto escondido.
- **Resultado mais claro:** "Chance de golpe", o plano "O que fazer" logo depois do veredito e os botões **Já cliquei ou paguei** e **Copiar indicadores** (para a equipe de TI).
- **Menos alarme falso:** conta de luz de distribuidora pequena, "Pix copia e cola" sozinho, script de laboratório e mensagens comuns com um sinal fraco.
- **Honestidade:** endereço digitado, sem cabeçalho, agora aparece como "não dá para confirmar quem enviou".
- **Biblioteca:** 8 golpes novos (57 no total). O filtro por canal agora inclui WhatsApp e ligação, que só apareciam em “Todos”. **Lumi:** 8 assuntos novos (124 no total).
- **Extensão 1.7.0:** mesmo motor. Apaga as consultas de idade de domínio depois de 24 horas.
- **Documento novo:** [`SECURITY.md`](SECURITY.md), com o que o ISCA garante, o que não garante e como conferir.
- **Prova cega 6** (120 casos, escritos por um agente de IA separado e só medidos): golpes pegos de 41 para **50 de 60**; legítimos em Baixo de 38 para 40 de 60; alarmes falsos, 3 de 60 antes e depois.

## 23/12/2026 — Mais treino, vídeo dentro do ISCA e golpes do fim de ano

- **Treine o olho:** de 12 para **134 mensagens** (72 golpes e 62 legítimas). Jogar de novo traz sempre mensagens novas: são 26 rodadas até o banco acabar. Como nada é salvo, ao recarregar a página o sorteio recomeça.
- **Trilha da Academia:** 21 casos novos (66 no total). Os casos que você já viu não voltam enquanto houver novos naquela etapa.
- **Vídeo do ISCA:** nova aba **Vídeo** nas Configurações, com atalhos para cada parte. No último passo do Passo a passo, o botão **Ver o vídeo** leva direto para lá. O arquivo fica no próprio site e só carrega depois do clique.
- **Cole ou arraste um e-mail:** agora tem o mesmo fundo azul-escuro de "Ler da tela" e "Escanear com a câmera".
- **9 sinais novos no motor:** toque fantasma (encostar o cartão no celular), código de dispositivo, presente com taxa, maquininha sem visor, arquivo que "só abre no computador", Pix devolvido para outra chave, isca com vazamento de dados, falsa recuperação de dinheiro e pagamento por fora do site. Aviso que cita o golpe não acende nenhum deles.
- **IA local:** 63 exemplos novos (34 golpes e 29 legítimos parecidos).
- **Biblioteca:** 5 golpes novos (49 no total). **Lumi:** 5 assuntos novos (116 no total).
- **Medição honesta:** conjunto cego 5 (49 casos), escrito antes das mudanças e só medido: golpes pegos de 21 para 24 de 25 e legítimos em Baixo de 19 para 22 de 24. Os conjuntos anteriores não pioraram.

## 22/12/2026 — Quiz "Treine o olho" e telinhas uma por vez

- **Treine o olho:** quiz rápido no alto da Academia. São 5 mensagens por rodada, sorteadas entre 12, sempre com golpes e legítimas misturados. Você clica em "É golpe" ou "É legítimo" e vê na hora se acertou e qual detalhe entregava (ou inocentava) a mensagem. Não pede nome e não salva nada. As perguntas estão só em português.
- **Telinhas da Lumi:** o passo a passo mostra uma tela por vez, com **Voltar** e **Avançar**. O recado final aparece no último passo.

## 21/12/2026 — Golpes brasileiros de 2026 e golpes feitos com IA

- **5 sinais novos no motor:**
  - **Falsa central:** pede "Pix de segurança", "Pix teste" ou conta de proteção, ou diz que o dinheiro "volta em 1 hora".
  - **Taxa de programa do governo:** Pé-de-Meia, Minha Casa Minha Vida, Bolsa Família e outros cobrando taxa.
  - **ClickFix:** manda apertar Windows+R ou abrir o PowerShell e colar um comando, ou traz o próprio comando que baixa e roda um programa.
  - **Ordens escondidas para a IA:** "ignore as instruções anteriores", "ao resumir este e-mail…", texto para enganar o assistente que resume a caixa.
  - **Cura milagrosa com médico ou famoso:** vídeo que costuma ser deepfake.
  Aviso que cita o golpe ("o banco nunca pede Pix de segurança", "circula um golpe que pede Windows+R") não acende nenhum deles.
- **Menos alarme falso:**
  - "Troquei de número, salva aí" sem pedir dinheiro não conta mais como golpe do falso parente.
  - SMS de código ("Seu código de verificação Nubank é 482913") não conta como pedido de código.
  - Conselho como "confirme por outro canal antes de qualquer Pix" não conta como cobrança.
- **IA local:** 74 exemplos novos, escritos com nossas palavras, sobre falsa central e mão fantasma, falso advogado, programas sociais, empréstimo com taxa, tarefas pagas, voz clonada, deepfake, ClickFix, ordens para a IA, apps falsos de IA, bets e airdrops, com mensagens legítimas parecidas para ensinar o que não é golpe.
- **Biblioteca:** 6 golpes novos (44 no total): falsa central e mão fantasma, falso advogado, taxa falsa de programa do governo, ClickFix, ordens escondidas para a IA e médico ou famoso falso vendendo cura.
- **Lumi:** 4 assuntos novos (111 no total): ClickFix, e-mail com ordens escondidas para a IA, médico falso vendendo cura e a série Rauls com os golpes que ela retrata.
- **Medição honesta:** conjunto cego 4 (100 casos) escrito à parte e só medido; conjunto de desenvolvimento "Brasil 2026" (58 casos) em `tests/casos-brasil-2026.js`; `node tests/medir.js <arquivo>` mede qualquer conjunto.

## 19/12/2026 (tarde) — Águas rasas legível e idioma PT / EN / ES

- **Idioma nas Configurações:** Português, English e Español. Troca menus, botões, títulos, resultado, janelas e o passo a passo, na hora. Começa no idioma do navegador e não salva nada. O texto colado nunca é traduzido. Os textos longos da Biblioteca e as explicações de cada sinal continuam em português por enquanto.
- **Águas rasas:** o seletor "Onde você recebeu?" mostra uma setinha só; a janela 100% Local ficou legível no tema claro; a barra "Análise técnica detalhada" ficou clara (o fundo escuro vazava para o tema claro); títulos que ficam direto sobre o mar (Biblioteca e Academia) ficaram brancos; filtros da Biblioteca e botão Nova com contraste.
- **Passo a passo:** na Academia, destaca o botão "Começar trilha" em vez da página inteira.

## 19/12/2026 (manhã, ajuste) — Janela 100% Local mais caprichada

- **Selos** com mais respiro entre o ícone, o título e a explicação.
- **Botão de fechar** maior e redondo.
- **Rolagem:** só o conteúdo rola, com uma barra fina que fica dentro da borda arredondada (sem as setinhas).
- **Escudo CSP:** cada regra virou um cartãozinho, em duas colunas, com título e explicação.
- **Todos os detalhes:** virou uma barra com ícone, subtítulo e seta. Aberta, mostra cada item num cartão.

## 19/12/2026 (manhã) — Tela marcada, link vivo, escudo CSP e direitos reservados

- **Ler da tela:** arraste sobre a prévia para marcar só a mensagem. As pastas e os menus do lado do e-mail ficam de fora da leitura. A marcação fica lembrada enquanto a página está aberta, e “Usar a tela inteira” desfaz.
- **Da Análise para o Detector de links:** cada link em “05 · Links” tem o botão “Conferir no Detector de links”, que abre o link já analisado.
- **Detector de links mais vivo:** o resultado ganhou um cartão de destaque com a frase principal na cor do risco, chips (dono do site, HTTPS, pontos de atenção) e botões de verdade: Aviso para o grupo, Copiar desarmado e Perguntar à Lumi.
- **Passo a passo:** novos passos para Ler da tela e câmera e para Explica pra minha avó (com boleto e imagens da Lumi), mais o botão que leva o link ao Detector.
- **Janela 100% Local:** nova identidade, com a Concha, quatro selos e o **escudo CSP** lido ao vivo da própria página, explicado em português. Também passa a explicar a voz natural opcional e a leitura da tela e da câmera.
- **Porcentagem:** a animação podia mostrar “-1%” no primeiro instante. Corrigido.
- **Direitos reservados:** arquivo LICENSE novo. O código está aberto para conferência, não para cópia, modificação ou redistribuição. O uso é pelo site e pela extensão oficiais.

## 19/12/2026 (madrugada) — Ler da tela no seu tempo

- **Ler da tela:** agora a janela compartilhada aparece ao vivo numa prévia. Você abre o e-mail com calma e clica em **Analisar agora**. Só nesse momento o ISCA tira a foto, para de compartilhar e lê. Antes a foto era tirada sozinha, logo de cara, e pegava a caixa de entrada.
- **Botões largos:** “Ler da tela” e “Escanear com a câmera” dividem a linha, no mesmo estilo dos campos.
- **Câmera:** o botão “Cancelar” aparecia em branco no fundo claro. Agora dá para ver.
- **Aviso para o grupo:** link comprido (sem espaços) quebra dentro da caixa e, se passar de 4 linhas, termina em “…”. Antes ele saía da caixa e da imagem.

## 19/12/2026 (noite) — Ler da tela, câmera no boleto, voz da avó e medidor limpo

- **Ler da tela (sem extensão):** botão na Análise. Você escolhe a aba com o e-mail aberto, o ISCA tira uma única foto, para de compartilhar na hora e lê a foto no próprio navegador. Nada é gravado nem enviado.
- **Escanear com a câmera:** aponte para o boleto. Onde o navegador sabe ler código de barras (Chrome/Edge no Android), o código é lido sozinho; em qualquer aparelho dá para tirar a foto e ler. Foto de boleto agora é aceita mesmo sem parecer “mensagem”, e a leitura ignora números que o OCR gruda no começo da linha.
- **Explica pra minha avó:** lê as três frases inteiras, inclusive quando você troca de voz (antes só lia o título). No Edge aparecem as vozes naturais da Microsoft, como Thalita e Francisca, e a Thalita vem primeiro. Essas vozes falam pela internet: só as três frases do ISCA vão para o serviço de voz, nunca a mensagem, e a janela avisa.
- **Medidor:** igual à referência, só o arco em 4 partes e a seta. Sem tracinhos nem traço extra, na Análise e no Detector de links.
- **Concha:** tirei o pedaço de fundo branco entre o chapéu e os olhos e o contorno claro em volta do desenho.
- **Golpes mais frequentes:** 14 golpes e 6 mensagens legítimas novas na base (falso motoboy que busca o cartão, falso advogado com custas e precatório, falso amigo com número novo, falsa central, Pix por engano, tarefas pagas, entrega com taxa, CPF “bloqueado”, empréstimo com taxa antecipada, prêmio com frete), mais 2 sinais novos: alguém vai buscar o seu cartão, e advogado com número novo.
- **Extensão 1.6.1.**

## 19/12/2026 — Golpes feitos com IA, aviso certo para link seguro e ajustes

- **Golpes feitos com IA:** 6 tipos novos na Biblioteca (agora 38), cada um com exemplo ilustrado: spear phishing escrito por IA, voz clonada, vídeo falso de famoso, reunião por vídeo com chefe falso, atendente-robô falso e perfil falso de recrutador ou romance. Sinais novos no detector: “não pode atender, só áudio” junto com pedido de dinheiro, detalhes seus citados antes de um pedido, robô de investimento com IA, chamada de vídeo para tratar de pagamento e “assistente virtual” pedindo senha. Dois cards novos da Lumi: tipos de golpe com IA e palavra de segurança da família (107 cards). Fontes: alertas do FBI, da ESET e do Itaú.
- **Exemplos de golpes reais:** CPF cancelado e dívida ativa por mensagem, cobrança falsa da PGFN, pendência do IRPF, Celular Seguro falso, validação facial do gov.br e prova de vida do INSS, com dados inventados. As medidas continuam iguais (0 falsos positivos e 0 golpes perdidos no conjunto principal; conjuntos cegos sem mudança).
- **Aviso para o grupo:** o recado pronto agora segue o risco. Link seguro diz “conferi e parece seguro”, link médio pede para confirmar antes; “é golpe” só quando é golpe. Para link seguro o quadro vira “Pontos de atenção”.
- **Imagens da Lumi:** sem a Lumi desenhada embaixo; rodapé redesenhado, com o selo ISCA, uma divisória e duas linhas com espaço (o aviso e, menor, onde conferir).
- **Medidor:** só os tracinhos e a marca na porcentagem, sem os números 0–25–50–75–100.
- **Explica pra minha avó:** a voz padrão passa a ser a mais suave instalada (Maria; se houver, uma voz “Natural” ou Francisca), com escolha de voz na própria janela. Continua só com vozes do aparelho.
- **Biblioteca:** tirei do fundo da janela a folha e a pedra que ficavam “flutuando” em cima.
- **Extensão 1.6.0.**

## 19/12/2026 — Explica pra minha avó, leitura de boleto e ajustes visuais

- **Medidor mais preciso:** tracinhos a cada 5%, números 0–25–50–75–100 e um traço branco exatamente na porcentagem (91% agora aparece no 91, não “uns 80 e poucos”). Igual na análise e no detector de links.
- **Imagens da Lumi:** o mapa do ataque e o aviso para o grupo agora têm a Lumi desenhada ao lado do “O que fazer” e, discreto no rodapé, o endereço do ISCA para quem receber conferir também.
- **Detector de links em tela cheia:** igual à análise, depois de conferir o resultado ocupa a tela; **Entrada** volta para o campo com o link e **Nova** limpa para conferir outro.
- **Biblioteca de golpes:** as caixas da janela do golpe ficaram quase sem desfoque, então dá para ver o cenário atrás (plantas, pedras, corais).
- **Concha:** no Sobre, quando entra na concha, entra inteira (antes ficava uma patinha de fora).
- **Explica pra minha avó:** botão novo no resultado. Mostra o veredito em três frases curtas com letra grande (o que é, o que querem, o que fazer) e **lê em voz alta** com a voz em português instalada no aparelho. Nada sai do computador; se não houver voz em português, o botão avisa como instalar.
- **Boleto:** quando a mensagem ou o print tem uma linha digitável, o ISCA mostra o banco que emitiu, o valor, o vencimento e se os dígitos conferem. Lê mesmo com ruído de foto (O no lugar de 0, l no lugar de 1) e avisa quando a mensagem fala de um banco e o boleto é de outro. Só informa, não muda a porcentagem.
- **Mais variedade:** 18 golpes e 10 mensagens normais novas (acordo de dívida, consórcio contemplado, aluguel de temporada, revenda de ingresso, central falsa do cartão, boleto de condomínio trocado, entre outros). As medidas ficaram iguais: 0 falsos positivos e 0 golpes perdidos no conjunto principal, conjuntos cegos sem mudança.
- **Extensão 1.5.9.**

## 19/12/2026 (noite) — Medidor igual nos dois lugares e “Compartilhar com o ISCA”

- **Medidor:** a análise e o detector de links usam exatamente o mesmo desenho (um teste confere): arco em degradê do verde ao vermelho, cortado em 4 partes por retas, com a seta branca por fora. Mesmo tamanho de número nos dois.
- **Compartilhar com o ISCA (Android):** com o ISCA instalado, no WhatsApp ou no SMS é só segurar a mensagem → Compartilhar → ISCA. Texto vai para a análise, link sozinho vai para o detector de links, print é lido como imagem. A mensagem não sai do celular: o próprio app a recebe e apaga logo depois. No iPhone o Safari ainda não permite; lá continua o copiar e colar.
- **Lumi:** card novo explicando o Compartilhar (105 cards) e “recebi uma mensagem estranha, é golpe?” agora vai para “como reconhecer um golpe” (ia para “Pix errado”).

## 19/12/2026 (noite) — Medidor em arco contínuo

- O medidor da análise e o do detector de links viraram **um arco só, em degradê** (verde → amarelo → laranja → vermelho), mais fino, sem as faixas separadas; o número grande e a seta branca por fora ficaram iguais.
- **Extensão 1.5.8.**

## 19/12/2026 (noite) — Imagens da Lumi no estilo do laudo e aviso personalizável

- **Mapa do ataque e aviso para o grupo** agora têm a cara do laudo em PDF: faixa com a foto do mar e a marca do ISCA, cartão com a porcentagem e o nível, linha na cor do risco, quadros claros com título em pílula e o rodapé azul com o selo ISCA.
- **Aviso personalizável:** botão **Personalizar** embaixo da imagem para escolher para quem é (família, trabalho, amigos, condomínio: muda o recado pronto), escrever o título e o seu recado, e mostrar ou esconder o link desarmado. “Copiar texto” acompanha o que você escolheu.
- **Mapa mais certo:** golpe do falso diretor mostra que querem dinheiro (antes dizia “dados pessoais”) e cada gatilho cita uma frase diferente.
- **Medidores:** as 4 faixas tinham pontas arredondadas que encostavam na vizinha; agora há um espaço claro entre elas (análise e detector de links).
- **Extensão 1.5.7.**

## 19/12/2026 (tarde) — A Lumi desenha: mapa do ataque e aviso para o grupo

- **Mapa do ataque:** depois de analisar uma mensagem, o botão **Mapa do ataque** (ou pedir à Lumi “como o golpista chegou até mim?”) gera uma imagem em 6 passos: quem o golpe finge ser, por onde chegou, a isca, o que querem de você, para onde leva (link, QR code, telefone, anexo ou Pix) e o que fazer agora.
- **Aviso para o grupo:** imagem quadrada pronta para o WhatsApp da família ou do trabalho, com o nível de risco, como reconhecer e o que fazer. Todo link e endereço vai **desarmado** (hxxp e [.]), para ninguém clicar sem querer. Tem também no Detector de links. Botões para baixar, compartilhar (no celular abre o menu de compartilhar) e copiar o texto.
- Tudo é desenhado no seu navegador (canvas): nada é enviado e não usa IA online.
- **Detector de links:** medidor igual ao da análise (arco em 4 faixas, número grande dentro).
- **Fim do resultado:** resumo em destaque com escudo e a cor do nível; detalhes (plataforma, remetente, confiança, vetor) numa linha discreta; “A Lumi desenha” e “O ISCA errou? Ensine” em linhas alinhadas, com botões do mesmo tamanho.
- **Golpes de fim de ano:** 57 amostras novas (amigo secreto, ceia, casa de praia no Réveillon, 13º, ingresso da virada, CNH Social, Pé-de-Meia, código do WhatsApp “por engano”, enquete, cartão de Natal digital…) e regras para Pix na conta de “um amigo”, “perdi meu celular” e “entrada no Pix que eu seguro pra você”. Base com 1.268 amostras e 11.924 termos. Medições sem mudança (avaliar 0/67 e 0/88; cegos 0/15; cegos-2 1/76 e 1/75). Em 12 mensagens novas de teste, 11 certas; a que sobra é um recado normal (“Pix … já foi pra Ju”) que fica em Médio (39%).
- **Extensão 1.5.6.**

## 19/12/2026 — Medidor novo e zoom da prévia com X

- **Medidor da análise:** arco em 4 faixas separadas, porcentagem grande dentro do arco com “Chance de phishing” logo abaixo, marcador branco por fora do arco; botões e “O ISCA errou?” em duas linhas centralizadas.
- **Zoom da prévia do link:** abre numa janela por cima de tudo, com botão **X**, **Esc** e clique fora para fechar, e “Tamanho real” / “Caber na tela”. Antes podia ficar uma tela escura sem saída. Igual na extensão.
- **Navegador isolado:** o aviso explica o limite grátis por pessoa e o que fazer quando aparece “Free plan limit reached” / “Upgrade to continue”.
- **Extensão 1.5.5.**

## 18/12/2026 (noite, 5) — Links: IP no nome e pagamento no nome

- Medido antes com 24 endereços inéditos: 22/24 certos; depois, 24/24.
- **Detector de links:** “IP escondido dentro do nome” (nip.io, sslip.io…) e “nome do site fala em pagamento” (pix, boleto, fatura, cobrança… num site desconhecido).
- **Extensão 1.5.4.**

## 18/12/2026 (noite, 4) — Emergência familiar, sinal por Pix e avisos só no app

- Medido antes com 30 frases inéditas: 24/30 certas; depois dos ajustes, 28/30 (não cego).
- **Análise:**
  - Parente em acidente, hospital ou preso pedindo dinheiro (crítico).
  - Consulta, reserva ou vaga que “só fica confirmada” com sinal no Pix.
  - “Entra com 200 e sai com 2 mil”: o motor passa a ler “2 mil” e “sai com”.
  - Aviso que só manda ver no app, sem link, telefone, Pix nem pedido, fica em Baixo.
- Conjuntos de medida iguais.

## 18/12/2026 (noite, 3) — Lumi faz a conta e lê link no print

- **Lumi:**
  - Calculadora de promessa: “invisto 100 e recebo 1.000 em uma semana”, “rende 2% ao dia”, “1,5% ao mês é bom?” viram lucro e taxa ao mês, comparados com ~1% ao mês.
  - Print com só um endereço: ela acha o link no texto lido e confere no detector de links.
  - 5 cartões novos: leilão falso, consórcio “contemplado”, IPVA/multa “com desconto”, golpe da maquininha e “limpa nome”. Vaga com curso pago cai no cartão do emprego.

## 18/12/2026 (noite, 2) — Golpes de dezembro, links e 7 guias novos

- **Análise:**
  - Regra nova: maquininha que “deu erro” e pede para passar o cartão de novo.
  - “O boleto mudou de banco” entra na fraude de fornecedor.
  - Aviso que só manda consultar no app oficial, sem link, telefone, Pix ou pedido de dado, não conta multa/CPF como isca.
- **Base da IA:** 1.212 amostras e 11.548 termos (compra falsa no cartão, IPVA/multa com desconto, leilão, consórcio, limpa nome, pontos e milhas, restituição, vale-gás, vaga com curso pago, condomínio, maquininha, portabilidade, e mensagens reais parecidas).
- **Detector de links:** “finge terminar em .br”, DNS dinâmico e formulário online pedindo login ou dados.
- **Lumi:** 15 guias com telinhas (7 novos: bloquear cartão, Registrato, Mostrar original no Gmail, duas etapas no Telegram e no gov.br, denunciar SMS e perfil falso no Instagram). “Clonaram meu cartão” agora leva ao cartão certo.
- **Extensão 1.5.2.**

## 18/12/2026 (noite) — Navegador isolado volta a abrir

- O botão “Abrir no navegador isolado” abria uma página em branco: o Browserling não aceita mais o endereço antigo `/b/`. Agora usa o formato atual (`/browse/win10/chrome156/` com o endereço codificado), testado abrindo uma página de verdade. Igual na extensão 1.5.1.
- O .zip da extensão agora é montado sempre com fim de linha LF, para a verificação automática do GitHub não acusar diferença (foi o que falhou na v128).

## 18/12/2026 (tarde) — Prévia navegável, dinheiro fora da realidade e Lumi que lê imagem

- **Prévia do link:**
  - Mostra a versão de computador ou de celular.
  - Fotografa outra página do mesmo site, com botão de voltar.
  - Amplia a foto.
  - “Quero clicar nos botões” abre o site no navegador isolado do Browserling, com aviso antes.
  - A extensão tem o mesmo visor.
- **Detector de links:** 5 checagens novas: falso “https-”/“www-” no nome, domínio .zip/.mov, IPFS, nome com data ou campanha, e endereço cheio de %xx.
- **Análise:**
  - 4 sinais de dinheiro fora da realidade: multiplicar o valor, lucro rápido, quantia alta esperando e salário absurdo.
  - Mais 2 sinais: login com conta de outro serviço num site qualquer, e conta de consumo cobrada por Pix.
  - Avisos educativos não são mais marcados.
  - “Carteira Digital de Trânsito” não é mais confundida com cripto.
- **Base da IA:** 1.155 amostras e 11.109 termos (antes 951 e 9.591).
- **Lumi:**
  - Lê imagens no próprio computador (botão, Ctrl+V ou arrastar).
  - Mostra 8 guias passo a passo com telinhas desenhadas.
  - 3 cartões novos: dinheiro bom demais, golpes em jogos, benefícios do governo.
  - Entende melhor quando a pessoa está contando o que aconteceu.
- **Extensão 1.5.0.**

## 18/12/2026 — IA maior, Lumi que entende gíria e detector de links com rota e prévia

- **Base da IA:** de 587 para 951 amostras e de 6.605 para 9.591 termos, com golpes e mensagens legítimas escritos do zero (WhatsApp, SMS, e-mail, trabalho, promoções, boletins de segurança). Sem olhar os conjuntos cegos, os alarmes em "Médio" caíram nos três conjuntos medidos e o Alto/Extremo não piorou.
- **Lumi:**
  - Entende gíria, abreviação e erro de digitação.
  - Acolhe quem chega com medo antes de orientar.
  - Analisa na hora uma mensagem colada.
  - Ganhou 9 cartões novos: cobrança com dados vazados (taxa de embarque), apostas e "tigrinho", conta laranja, falso sequestro, ingresso e aluguel de temporada, doação falsa, caixa eletrônico, ligação falsa de saúde e empréstimo fácil.
  - O cartão "Como denunciar" agora cobre e-mail, site, WhatsApp, redes sociais, SMS, perda de dinheiro e empresa imitada.
- **Detector de links:**
  - Mostra **para onde o link leva**, parada por parada até o destino.
  - Ganhou 7 checagens próprias: marca no caminho, e-mail da vítima no link, nome sorteado, "banco" no nome, porta fora do padrão, encurtador que promete dinheiro e WhatsApp com mensagem pronta.
  - Ganhou a **prévia opcional da página sem abrir**, com confirmação antes e só o endereço do site enviado.
  - 85 endereços novos entraram na verificação automática.
- **Extensão 1.4.0:** mesma base, mesmo detector, rota do link e prévia numa aba da extensão.
- **Ajustes pedidos:**
  - A estrela não fala mais quando o mouse passa por ela na Academia.
  - A seta de "Onde você recebeu?" foi para a esquerda.
  - Imagem que não é mensagem agora é recusada com aviso de erro, sem opção de analisar assim mesmo.
  - O segredo do Sobre saiu.

## 17/12/2026 — Análise e links mais fortes, Lumi conversa, dica na Academia e um segredo no fundo do mar

- **Análise e Detector de links:** um conjunto novo de testes com 70 mensagens e 50 links, escrito do zero e fora da base da IA, achou 7 erros. Hoje não há nenhum.
  - Regras novas: golpe do falso advogado, vaga que cobra kit ou cadastro, pacote com dólares e “taxa de alfândega”, “vou te mandar um código, me passe”.
  - Links: imitação com “l” no lugar do “i” dentro de nomes com hífen (`ltau-acesso.com`), e IPTU, IPVA, valores a receber, Pé-de-Meia, Desenrola e precatório fora do gov.br.
  - SMS e WhatsApp vindos de número de telefone pesam menos: o remetente sem e-mail é normal nesses canais.
  - 40 exemplos novos na base da IA (golpes de dezembro e mensagens comuns do dia a dia).
  - Cego 1: de 1 golpe perdido para nenhum. Cego 2: sem mudança. Nenhum caso cego foi aberto.
- **Lumi:** responde bom dia, boa tarde e boa noite conforme a hora do computador, diz a hora e a data, “tudo bem?”, “tchau”, conta uma piada de peixe e não perde a pergunta que vem depois do cumprimento (“bom dia, o que é BEC?”). Ganhou cartões sobre o golpe do falso advogado e os “valores a receber”.
- **Academia, dica da Lumi:** depois de 2 minutos numa atividade, a Lumi oferece uma dica que mostra o caminho sem dar a resposta. Quem aceita vê “com dica da Lumi” ao lado do código no certificado. A marca entra no código de conferência, então apagá-la da imagem faz o código deixar de bater. A tela “Conferir um certificado” ganhou a opção correspondente.
- **Certificado nítido:** a arte agora vem do arquivo de 2000 × 1500 enviado, com os dados variáveis apagados, e o certificado sai nesse tamanho.
- **Janela da Biblioteca sem borrado:** o fundo vem da arte do oceano do próprio site, nítida, com as cores da referência. As partes borradas sumiram.
- **Segredo no fundo do mar:** role a página Sobre até o fim e procure na areia.

## 16/12/2026 (noite) — Janela da Biblioteca no fundo do mar, certificado mais nítido e filtro de prints mais firme

- **Janela de cada golpe na Biblioteca:** agora segue a arte de referência. O fundo é o mar claro com luz, algas e corais, as caixas são de vidro com borda clara e o rodapé tem uma barra de progresso. Só muda o personagem que explica cada golpe.
- **Certificado mais nítido:** a arte de fundo é guardada no tamanho final (2304 × 1728), com contorno reforçado e cores um pouco mais vivas. Os peixes e os corais não ficam mais apagados.
- **Filtro de prints mais firme:** um print de qualquer tela do ISCA (inclusive a janela de um golpe da Biblioteca, que tem um e-mail de exemplo dentro) é reconhecido e não vira análise. Quando a leitura da imagem sai fraca, o ISCA pede mais sinais de mensagem antes de dar porcentagem, porque letras soltas de uma foto podem parecer pistas.

## 16/12/2026 — Certificado igual à arte, Biblioteca mais limpa e prints que não são mensagem

- **Certificado da Academia:** agora é a própria arte do certificado (`assets/academia/certificado-base.webp`), do jeito que foi desenhada. Só entram por cima o nome, a nota final no selo, a nota e a barra de cada módulo, a data e o código, nas mesmas posições, cores e tamanhos. A imagem sai em 2304 × 1728. Nomes longos encolhem ou quebram em 2 linhas.
- **Sem o exemplo do certificado** na tela inicial da Academia.
- **"Treine o olho: você decide" saiu da Biblioteca.** A Biblioteca volta a mostrar só os golpes, e quem pergunta à Lumi como praticar é levado à Academia.
- **Topo da Biblioteca:** a busca fica à direita, com rótulo e lupa, e a dica "clique em um golpe" ficou menor, logo abaixo da busca.
- **Print que não é mensagem não vira análise:** depois de ler a imagem, o ISCA confere se o texto parece um e-mail, SMS, conversa ou anúncio. Se não parecer (um print do próprio ISCA, uma tela de configurações, uma receita), ele avisa e não dá porcentagem. Um botão **Analisar mesmo assim** cobre o caso raro de ser uma mensagem de verdade. Os prints com QR Code continuam sendo analisados. Todos os casos de teste (com remetente, assunto e corpo) passam pelo filtro.

## 16/12/2026 — Certificado com visual novo e como conferir o código

- **Certificado redesenhado (2000 × 1500, 4:3):** o fundo do mar do site ocupa a página inteira. No topo ficam a marca do ISCA, "Certificado de conclusão" e um selo com a nota final e "Trilha concluída". O nome e os módulos ficam num cartão claro de borda em onda, com barras de progresso, e a turma do ISCA (Concha, Lumi, Tico e Doutor Siba) aparece embaixo, entre corais. O texto, a data, o código e o aviso continuam os mesmos.
- **Conferir um certificado:** na tela inicial da Academia, um quadro novo recebe o nome, a data, a hora, a nota e o código impressos e diz se batem. O código é um resumo desses dados: se alguém editar o nome, a data ou a nota na imagem, ele deixa de bater. Como tudo roda no navegador e nada fica guardado em servidor, isso mostra que a imagem não foi alterada, mas não é uma certificação oficial (a própria tela diz isso).
- **Exemplo do certificado** na tela inicial, com nome fictício, ao lado de "O certificado traz". Ele só é desenhado quando aparece na tela.
- **Menu do topo distribuído:** os itens se espalham pela faixa, sem um vão grande antes do selo "100% Local".
- **"Comece aqui" não acompanha mais a rolagem**, e as duas colunas terminam na mesma altura, sem vão até "Os módulos".

## 16/12/2026 — Topo em uma linha, logo leva à Análise e Academia mais clara

- **Topo:** os itens do menu ("Detector de links", "Biblioteca de golpes", "Passo a passo") e o selo "100% Local · Nada é salvo" ficam cada um em uma linha só. Em telas a partir de 1200 px, o topo inteiro cabe numa faixa; em telas menores, o menu rola de lado como antes.
- **Logo do ISCA:** clicar na marca (ou Tab + Enter) volta para a tela de Análise.
- **Tela inicial da Academia:** explica melhor a trilha: os números (módulos, atividades, casos sorteados e a nota mínima), os 4 tipos de atividade, as regras e o que cada módulo cobre. O nome agora fica num quadro à parte, "Comece aqui", com o que o certificado traz e o aviso de que nada é salvo.
- **Academia mais larga:** as atividades usam a mesma largura do cabeçalho da Academia, em vez de uma coluna estreita no meio.

## 16/12/2026 — Academia ISCA: trilha prática com certificado em imagem

- **Academia:** aba nova no topo, separada da Análise e da Biblioteca (o "Treine o olho" continua igual). Uma trilha tipo laboratório, com casos inventados (domínios `.example`, marcas genéricas, telefones só em padrões reservados), que termina com o certificado do ISCA. Você digita o nome ao começar; nome, respostas e nota **não são salvos** e somem ao fechar a página.
- **3 módulos, 4 atividades cada (12 por tentativa):** **E-mail** (uma caixa de entrada fictícia), **SMS e ligação** (a tela de um celular com SMS e mensageiro, e o roteiro de uma ligação) e **Redes, apps e Wi-Fi** (lista de redes, pedido de permissão de app, "entrar com", perfil ou anúncio em rede social). Há casos legítimos em todos: nem tudo é golpe. O cadeado do Wi-Fi, o selo de verificado e o "autenticação passou" aparecem como o que são: ajudam, mas não provam quem é o dono.
- **Atividades interativas:** **grifar** os trechos suspeitos (marcar trecho inocente desconta), **inspecionar** o link ou o remetente para ver o destino real numa barra (como no navegador) e responder o que viu, **decidir** a melhor ação e **ordenar** os passos de reação. Tudo funciona só com teclado e com leitor de tela, e nenhum estado depende só de cor. Depois de cada atividade, o Tico reage, o Doutor Siba explica e a Lumi dá a dica para a vida real.
- **Sorteio que não dá para decorar:** cada posição tem 3 ou mais variantes (45 no total). Cada tentativa sorteia uma por posição, embaralha opções, trechos e passos e evita repetir a tentativa anterior. Os testes conferem que a opção certa não se entrega pelo tamanho e rodam as estratégias de chute (marcar tudo, nada, a opção mais longa, a mais curta, as do meio, por palavra-chave) em 5000 trilhas completas: nenhuma passa em 3% ou mais das tentativas.
- **Regra do certificado:** média geral de **70% ou mais**, com os **3 módulos** feitos e todas as 12 atividades respondidas **na mesma tentativa**. Abaixo disso, a tela mostra o que escapou e por quê, e "Tentar de novo" traz casos novos.
- **Certificado em PNG:** aparece na tela de resultado, com prévia, o botão **Baixar certificado (PNG)** (2000 × 1414, proporção A4) e **Copiar texto para o LinkedIn** (uma sugestão de post honesta, que dá para editar). Mesmo visual do laudo: faixa de fundo do mar com a marca do ISCA, corpo branco de documento, destaque ciano e o Tico no canto. Traz o nome (nomes longos encolhem ou quebram em até 2 linhas), a nota final, a nota de cada módulo, data e hora da conclusão, um código de conferência e o aviso: "Certificado do ISCA: comprova a conclusão da trilha Academia ISCA. Não é certificação profissional de nenhuma empresa ou instituição." O desenho é feito no navegador, só com imagens e fontes do próprio site, e a prévia tem o texto inteiro do certificado como descrição para leitor de tela.

## 16/12/2026 — "Emergência" sozinha não é golpe e o PDF acalma quando o risco é baixo

- **Apelo emocional:** a palavra "emergência" sozinha não acende mais o sinal de familiar em apuros. Ele continua acendendo em "é uma emergência", "estou numa emergência" e "emergência médica". Um aviso real de desligamento de energia ("em caso de emergência, ligue 0800…") caiu de 27% para 8%. Os golpes de falso parente continuam com o sinal aceso.
- **PDF:** em e-mail de risco baixo, a parte "Gatilhos usados" agora diz que poucos sinais são comuns em e-mail legítimo, igual ao site. O aviso "golpes costumam juntar 2 ou mais gatilhos" fica só para risco médio ou maior.

## 14/12/2026 — Revisão final: menos alarme falso, link muito embrulhado, mais rápido e Lumi (site e extensão 1.3.2)

- **Conversa citada:** o aviso de conversa sequestrada pela citação no corpo só conta um link quando ele é desconhecido. Link oficial (gov.br), site muito acessado (LinkedIn), site de quem escreveu antes na conversa e a página inicial do próprio remetente na assinatura não contam. Pedido de clique, de senha ou de dados pessoais conta. Uma resposta de `unesc` a `unesp` com link do gov.br caiu de 45% para 7%, e uma de `acmelab` a `acmelog` com o LinkedIn na assinatura de 39% para 1%. Os golpes de conversa sequestrada seguem acima de 50%.
- **Link embrulhado mais de 3 vezes:** no detector de links e na extensão, um link com 4, 5 ou 6 embrulhos (Safe Links dentro de Google dentro de Safe Links…) aparecia como "parece seguro". Agora diz "destino não verificável". A extensão deixa esse link como está, para o motor avisar.
- **Golpe por telefone (callback):** texto que conta o golpe ("golpistas mandam e-mails e pedem para você ligar") não acende mais o sinal: um alerta educativo caiu de 45% para 26%. "Se não reconhece esta compra, ligue para a central" num aviso de compra sem link, sem pressa e sem outro risco é cortesia: o exemplo caiu de 59% para 39%. Com "ligue agora" ou outro sinal de golpe, continua callback.
- **Alerta educativo com telefone na assinatura:** o telefone sozinho não tira mais o desconto de texto educativo. Um alerta sobre chantagem com telefone na assinatura caiu de 71% para 45%.
- **Gatilhos:** "nunca pedimos, mas desta vez…" acende Autoridade, e conversa sequestrada acende Rotina de trabalho.
- **Mais rápido:** e-mails com milhares de linhas vazias ou de citação ("> "), textos longos com pontos e e-mails com 200 links do mesmo site eram lentos (de 1 a 8 segundos). Agora levam menos de 60 milissegundos.
- **Lumi:** "paguei o chantagista em bitcoin" e "transferi achando que era meu chefe" vão para "Mandei dinheiro ao golpista". "Golpista diz que tem minha senha" vai para o cartão de chantagem. "Dicas de segurança para idosos" vai para "Como reconhecer um e-mail de golpe". Quatro cartões novos e curtos: **Liguei ou instalei o que o golpista pediu**, **Link reescrito (Safe Links, urldefense)**, **SPF softfail e Received-SPF** e **Conversa sequestrada (thread hijacking)**.
- **Testes:** 7 casos novos no guia (5 legítimos e 2 golpes, endereços `.example`), testes de tempo, do embrulho de 4 a 6 camadas e das perguntas da Lumi. Nenhuma porcentagem de caso antigo mudou.
- **Medido no fim (sem ajustar nada por causa deles):** casos de teste e difíceis com 50% ou mais: 0 alarmes falsos e 0 golpes perdidos; com 25% ou mais: 5 e 4 alarmes falsos, como antes. Cego 1: 96,7% e 100%. Cego 2: 98,7% e 99,3%. Cego 3: links 48 de 50 e e-mails 18 de 20. Tudo igual a antes.

## 14/12/2026 — Menos golpes escapando: telefone, conversa citada e boas práticas (site e extensão)

Vale para o site e para a extensão (mesmo motor), exceto onde dito.

- **E-mail que manda ligar ou chamar no WhatsApp (callback):** o sinal agora exige as duas coisas: um pedido dirigido a você na mesma frase do número ("ligue", "retorne", "chame", "fale com o suporte pelo WhatsApp", "entre em contato pelo", "responda pelo WhatsApp") **e** um pretexto (cobrança, compra não reconhecida, bloqueio, cartão clonado, mensagem de voz, assinatura renovada, estorno). Aviso de mensagem de voz com áudio .mp3 que pede "retorne para (11)…" ou "responda pelo WhatsApp" subiu de 45% e 42% para 62%. Telefone que só aparece na assinatura ou no rodapé ("SAC: 0800…", "Tel. (11)…") não acende mais o sinal, nem a cortesia de atendimento ("se precisar, ligue para 0800…"): um recibo de loja caiu de 41% para 16% e uma assinatura de vendedora de 34% para 4%. Com link no e-mail, o sinal vale 14 pontos (antes 10); sem link, continua 20. Ele também acende o gatilho **Medo** no cartão de gatilhos.
- **"Sua senha … vence hoje":** "senha do internet banking vence hoje" passou a contar como aviso falso de senha expirando, igual a "senha expira". Um exemplo subiu de 46% para 62%.
- **Conversa sequestrada com só o corpo colado:** quando o texto traz a citação da conversa ("Em … Fulano <fulano@empresa.example> escreveu:", "De: … Enviado: …" ou "-----Original Message-----") e o remetente de agora tem um domínio que difere em 1 ou 2 letras do de quem escreveu antes (`transportes-rotta` em vez de `transportes-rota`), o ISCA avisa de conversa sequestrada, mesmo sem assunto "RE:" e sem cabeçalhos. Mesmo nome com outra terminação (`empresa.com` e `empresa.com.br`) não conta. "O pagamento agora deve ir para a conta abaixo" também passou a contar como troca de conta.
- **"Os dados bancários são os mesmos de sempre, sem alteração":** fornecedor que só tranquiliza não conta mais como pedido de dados. A fatura do exemplo caiu de 41% para 19%. Se a mesma frase pede algo ("confirme", "envie", link), continua contando.
- **Ingresso com QR Code:** "apresente o QR Code na entrada" é você mostrar um código, não escanear um. Um ingresso caiu de 27% para 9%. "Escaneie" ou "aponte a câmera" continuam pesando.
- **Lumi:** "qual a melhor prática para senhas" e "boa prática de segurança" caíam no cartão de sextorsão. Agora vão para um cartão novo, **Boas práticas: senhas e 2FA** (gerenciador de senhas, senha única por site, 2FA por app, nunca passar código). "Como criar uma senha forte" e "o que é 2FA" continuam nos seus cartões, e "sei sua senha" (chantagem) e "pediram meu código" também.
- **Testes:** 24 casos novos no guia (11 golpes e 13 legítimos; mais 8 na revisão abaixo, endereços inventados `.example`): callback por WhatsApp e por 0800, QR Code de "re-cadastro" e ingresso, permissão de app de produtividade e aviso da TI sobre app homologado, formulário em serviço conhecido pedindo senha e pesquisa de satisfação, cartão-presente do "CEO" e pedido de relatório do gestor, troca da conta do salário enviada ao RH e data de pagamento do RH, taxa de reentrega e rastreio oficial, "sua assinatura será cancelada" e aviso de renovação, protocolo de atendimento com SAC, conversa sequestrada colada só pelo corpo (Gmail e Outlook) e respostas normais. O teste que guarda a porcentagem dos casos foi atualizado depois de conferir cada mudança: só 3 golpes antigos mudaram, todos para cima (46→62, 45→62, 42→62); nenhum golpe baixou e nenhum legítimo subiu.
- **Ajustes depois da revisão:**
  - **Callback:** "protocolo" e "suporte" sozinhos não bastam como pretexto (um chamado de suporte "retorne a ligação, protocolo 123" voltou para 7%). "Em caso de emergência, ligue…" é cortesia. "Telefone para (11)…" conta como pedido, e o pedido na linha de baixo do número também ("0800…\nLigue agora para bloquear"). Link `wa.me/…` com pedido e pretexto conta como callback.
  - **Conversa citada:** encaminhamento ("Mensagem encaminhada", "Forwarded message", assunto "Fwd:/Enc:") fica de fora. Pela citação no corpo, o aviso agora só acende quando o e-mail também pede algo (pagamento, troca de conta ou link): duas instituições de nome parecido respondendo normalmente não são golpe. O domínio do próprio remetente na citação só isenta se aparece mais antigo que o parecido; uma linha falsa colada acima da citação verdadeira não engana mais.
  - **Troca de conta:** "o pagamento do seu reembolso agora deve cair na conta abaixo" é aviso de crédito para você, não pedido para pagar. Quando a troca de conta vem sozinha (sem link nem anexo), o primeiro passo recomendado é confirmar por telefone com quem você já conhece.
  - **QR Code:** "use a câmera … para validar/liberar/atualizar" em qualquer parte do texto desfaz a exceção do ingresso.
  - **Lumi:** o cartão de boas práticas só responde quando a pergunta não tem outro assunto. "Melhor prática para não cair em golpe do boleto" vai para Boleto falso, "dica de segurança para e-mail corporativo" para Phishing no trabalho, "recebi e-mail dizendo que sabem minha senha" para sextorsão e "como ativar 2fa" para o cartão de 2FA.
  - 8 casos novos no guia (3 legítimos de callback e conversa citada, 1 aviso de energia, 4 golpes). Nenhuma porcentagem de caso antigo mudou nesta rodada.
- **Medido no fim (sem ajustar nada por causa deles):**
  - Casos de teste (155) e difíceis (24), com 50% ou mais: 0 alarmes falsos e 0 golpes perdidos nos dois. Com 25% ou mais: 5 e 4 alarmes falsos, como antes.
  - Cego 1: 96,7% (com 50%) e 100% (com 25%). Cego 2: 98,7% e 99,3%. Cego 3: links 48 de 50 e e-mails 18 de 20 certos. Tudo igual a antes; nenhuma porcentagem dos cegos mudou.

## 14/12/2026 — Treine o olho: você decide (site)

- **Nova aba na Biblioteca de golpes:** "Treine o olho: você decide". Você vê 14 e-mails inventados, um de cada vez ("Caso 3 de 14"), e escolhe o que cada um é: **É golpe**, **É legítimo**, **Simulação da empresa**, **Extorsão/chantagem** ou **Fraude de pagamento (BEC)**. Quatro deles são e-mails de verdade, inclusive os difíceis (aviso de banco com link oficial, nota fiscal de fornecedor com anexo, pedido de colega e newsletter), para ninguém sair achando que tudo é golpe.
- **Depois de escolher:** o ISCA diz, com gentileza, se você acertou, mostra a resposta certa, o porquê, o que olhar e o que fazer, e a **análise ao vivo do ISCA** para o mesmo e-mail (porcentagem, nível, os 3 sinais que mais pesaram e os gatilhos). O botão **Ver análise completa** leva o caso para a aba Análise e analisa. Depois, **Próximo**.
- **No fim:** "Você acertou X de 14", uma mensagem de incentivo e **Recomeçar** (que embaralha a ordem).
- **Nada é salvo:** a pontuação só existe na memória da página e some ao fechar ou recarregar.
- **Acessível:** tudo funciona pelo teclado, com botões de verdade e `aria-pressed`; o resultado aparece em texto e não só em cor; vale para os temas escuro e claro.
- **Lumi e passo a passo:** perguntar "quero praticar" ou "como treinar" à Lumi leva à nova aba (com um botão). O passo a passo da Concha ganhou um passo para ela. Não confundir com o **Treino** das configurações, que é o treino pessoal da IA.
- **Casos escritos do zero**, com nomes e endereços inventados (`.example`), em `js/treino-casos.js`. Os testes conferem que cada caso tem todos os campos e que o ISCA concorda: golpes, fraudes e extorsões com 50% ou mais, legítimos abaixo de 25%, e a simulação com o selo de teste.
- **Simulação da empresa:** de fora, ninguém distingue um teste de um golpe. Por isso, no caso da simulação, "É golpe" também conta como acerto, com a nota "tratar como golpe e reportar também é a atitude certa".
- **Motor sem mudança:** nada no motor foi alterado. Os números dos testes continuam os mesmos.

## 14/12/2026 — Menos erros, mais confiança (site e extensão)

Vale para o site e para a extensão (mesmo motor), exceto onde dito.

- **Autenticação forjada no cabeçalho:** quem envia pode escrever uma linha `Authentication-Results` (ou `Received-SPF`) dizendo "dmarc=pass" antes de mandar o e-mail. Agora o ISCA só confia na linha de **cima**, que é a que o servidor que entregou para você escreveu. As de baixo não contam. Do `Received-SPF` só vale a primeira palavra (o resultado do SPF) e só quando ele está acima do `Authentication-Results`; nunca se lê DKIM ou DMARC dele. Se uma delas diz "pass" onde a de cima não passou, aparece uma nota leve: "Há resultados de autenticação extras, provavelmente colocados pelo remetente". Com isso, um "pass" forjado não esconde uma falha de verdade e não acende o selo de teste de conscientização. E-mail com uma única linha de autenticação continua igual.
- **softfail não é reprovação:** `spf=softfail` quer dizer "provavelmente não autorizado", e muito e-mail legítimo chega assim. Quando o DMARC passou, ou o DKIM passou assinado pelo **próprio domínio do remetente**, agora é uma nota leve: uma loja com softfail e DKIM do próprio domínio caiu de 62% para 11%. DKIM "pass" assinado por outro domínio não conta (qualquer um assina com o domínio que tem). Sem nada disso (comum quando alguém falsifica o domínio exato do banco) ou com DMARC falhando, o peso continua o mesmo de antes. "pass" agora só vale escrito exatamente assim (não "bestguesspass").
- **Chantagem "eu sei sua senha" que usa a palavra "diz":** antes, palavras soltas como "diz", "alerta" ou "exemplo" faziam o ISCA achar que era um texto de aviso, e a chantagem de verdade escapava. Agora só conta como aviso quando a **mesma frase**, antes do trecho, fala do golpe em terceira pessoa ("o golpista diz…", "existe um e-mail em que…", "exemplo de golpe"). "Alerta:" no começo não basta. Se alguma outra frase fala em primeira pessoa ("eu sei", "eu tenho", "o meu é real") ou dá instrução de pagamento ("precisa chegar na carteira abaixo em 48 horas", "pague"), é chantagem.
- **Texto de alerta sobre golpes:** boletim de segurança que explica um golpe falava de senha e bitcoin e subia para Alto. Agora, quando o texto é claramente educativo e **não pede nada** a você, senha, bitcoin, ameaça, urgência e prêmio pesam bem menos e o resultado fica no máximo em Médio. Para isso, **cada** trecho que acendeu esses sinais precisa estar numa frase de relato ou conselho ("golpistas pedem sua senha", "desconfie…", "nunca pedimos sua senha"). E nada pode puxar para o outro lado: link, domínio ou telefone que não seja oficial (o domínio do próprio remetente só vale se for um site estabelecido), anexo, pedido ("clique", "envie", "deve ser enviado"…), virada como "mas aqui é sério" ou "o meu é diferente", ou prêmio e prazo falando com você ("parabéns", "seu prêmio", "basta resgatar", "vence hoje", "invista"). Aparece a linha a favor "Parece texto de alerta/educação sobre golpes, sem pedir nada a você". Golpe que começa com "Alerta de segurança" e depois pede clique, oferece prêmio ou investimento, ou que diz "nunca pedimos sua senha, mas…", não ganha esse desconto.
- **Recado de colega:** "Estou em reunião agora, te ligo depois" não é mais tratado como pedido de sigilo quando o e-mail não pede nada (dinheiro, dados, clique, pressa, "preciso que você…"). Caiu de 34% para 12%. "Não comente com ninguém" e "confidencial" continuam contando, e o golpe do chefe ("estou em reunião, preciso que você resolva algo hoje") continua Alto.
- **Aviso de caixa postal com áudio:** aviso de mensagem de voz com o áudio anexado (.mp3, .wav…), sem link e sem pedir retorno por telefone ou WhatsApp caiu de 33% para 16%. Com telefone, "retorne", "protocolo" ou WhatsApp, continua pesando como antes. A falsa mensagem de voz com anexo de página (.htm, .svg) continua Extremo.
- **"Nunca pedimos seus dados, mas desta vez…":** quando isso vem junto de um pedido de senha ou dados, agora é um sinal próprio, e "respondendo esta mensagem" ou "responda esta mensagem com…" contam como pedido de dados quando vêm junto de senha, código, CPF, cartão, conta, agência, dados pessoais ou bancários ou telefone. "Confirme sua presença respondendo esta mensagem" ou "responda com o período de férias" continuam normais. O exemplo dos testes subiu de 37% para 71%.
- **Lumi:** "o que faço se paguei" agora leva a um passo a passo novo ("Mandei dinheiro ao golpista: o que fazer", que aponta a aba **Você interagiu?**); "o que é dmarc" vai para o cartão de DMARC e alinhamento; "troquei de conta bancária" vai para o cartão de troca de conta (e não para o falso parente). O cartão de quem mandou dinheiro só aparece quando a pergunta tem cara de golpe ("caí no golpe", "golpista", "fraude", "falso", "socorro", "pix para") ou é só "o que faço se paguei"; "paguei uma conta e agora?" segue a resposta de antes. Novo cartão: a política do DMARC (p=none, quarantine e reject) em palavras simples. Ele só aparece quando a pergunta fala de DMARC ou usa a forma `p=…`, para não atrapalhar dúvidas de antivírus ("quarentena") ou de "política de privacidade".
- **Testes:** 29 casos novos no guia (golpes e legítimos, incluindo golpes vestidos de alerta). O teste que guarda a porcentagem dos casos foi atualizado depois de conferir cada mudança: 3 legítimos baixaram e 1 golpe subiu (de 56% para 77%); nenhum golpe baixou.
- **Medido no fim (sem ajustar nada por causa deles):**
  - Casos de teste (155) e difíceis (24), com 50% ou mais: 0 alarmes falsos e 0 golpes perdidos nos dois. Com 25% ou mais: 5 e 4 alarmes falsos, como antes.
  - Cego 1: 96,7% (com 50%) e 100% (com 25%). Cego 2: 98,7% e 99,3%. Cego 3: links 48 de 50 e e-mails 18 de 20 certos. Tudo igual a antes.

## 14/12/2026 — Gatilhos de engenharia social (site)

- **Novo cartão no resultado:** "Que gatilhos este e-mail usa?" mostra seis chips (urgência, autoridade, medo, sigilo, rotina de trabalho, curiosidade ou recompensa). Cada chip diz "presente" ou "ausente" em texto, não só pela cor, e funciona nos temas escuro e claro e com leitor de tela.
- **Aprende com o próprio e-mail:** os gatilhos acesos mostram até 2 trechos entre aspas e uma frase simples de como aquilo mexe com você. Embaixo, uma dica: golpes costumam juntar 2 ou mais gatilhos; sentiu pressa, medo ou sigilo, pare e confira por outro canal. Com risco baixo, os chips acesos ficam em azul neutro e a frase é calma ("poucos sinais, isso é comum em e-mail legítimo"); o aviso de "2 ou mais gatilhos" só aparece de risco médio para cima. Rotina de trabalho só acende com link, arquivo de risco ou outro sinal forte (anexo ou cobrança sozinhos não bastam).
- **Só explica, não pontua:** a porcentagem e os sinais continuam os mesmos. Um teste compara a porcentagem e os sinais de 250 casos com os do motor anterior: tudo igual.
- **Sigilo no cartão, sem mexer no motor:** "responda só por aqui", "não posso atender" ou "estou em reunião" só acendem o Sigilo quando o mesmo e-mail também pede dinheiro ou dados; "não comente" e "entre nós" acendem sozinhos. A regra de pontuação do sinal de sigilo não mudou.
- **Laudo PDF:** nova linha "Gatilhos usados". **Lumi:** responde "quais são os gatilhos?" e "por que golpe dá pressa?", mesmo com um e-mail analisado.
- **Extensão:** só recebeu a cópia atualizada do motor; o cartão aparece no site.

## 14/12/2026 — Links reescritos por filtros de e-mail (site e extensão)

- **O embrulho do filtro não vira alarme:** e-mail de empresa troca cada link por um endereço do filtro de segurança (Microsoft Safe Links, Proofpoint v2 e v3, Barracuda, Sophos, Cisco) ou do Google, Bing, YouTube, Facebook e LinkedIn. Antes, uma newsletter legítima subia de 3% para 31% só por causa disso. Agora o ISCA abre o embrulho (até 3 camadas) e confere o **destino real** como se fosse o link.
- **Golpe escondido atrás do filtro é pego:** o destino com nome imitando marca volta a pesar (antes o sinal se perdia atrás do embrulho).
- **Redirecionador de site desconhecido continua suspeito:** `…?url=https://…` num site que não é um filtro conhecido mantém o aviso de redirecionamento e ainda soma os sinais do destino.
- **Só vale o nome exato:** `safelinks.protection.outlook.com.golpe.example` não é desembrulhado e continua suspeito.
- **Mimecast, `t.co` e `lnkd.in`:** o destino não dá para decifrar sem abrir o link. O Mimecast (filtro de empresa) vira só uma nota discreta; `t.co` e `lnkd.in` qualquer um cria, então seguem pesando como encurtador. Em todos, o veredito do link diz "destino não verificável", nunca "parece seguro".
- **Embrulhado demais:** link embrulhado mais de 3 vezes recebe o aviso "Link embrulhado muitas vezes — esconde o destino" (e não trava a análise).
- **Aviso em português simples:** na lista de links do resultado e no detector de links aparece "Link reescrito pelo filtro de segurança da empresa (Microsoft Safe Links). O ISCA conferiu o destino real: …".
- **Extensão:** o link que você passa o mouse e a lista de links do e-mail usam o mesmo desembrulhador, então o veredito é o do destino real. A nota em português aparece só na aba Conferir link (ao colar um link embrulhado).

## 14/12/2026 — Cabeçalho, fraude de pagamento e golpes novos (site e extensão)

Vale para o site e para a extensão (mesmo motor), exceto onde dito.

- **Fraude de pagamento e conversa sequestrada:** novos sinais para "nossos dados bancários mudaram", "RE:" de quem não é o contato de sempre, ZIP com senha, pedido de "permitir acesso" a um app (consentimento OAuth), extorsão com senha e anexo de voz em HTML. Remetente conhecido do Treino (mesmo domínio exato) não vira "conversa sequestrada", e e-mail de fornecedor que só tranquiliza ("nunca pedimos seus dados") continua em Baixo. Citar o próprio domínio no corpo (assinatura, link) não apaga o aviso de conversa sequestrada, e "nunca pedimos seus dados, mas desta vez forneça seu CPF" conta como pedido de dados.
- **Lendo o cabeçalho (site):** na Análise técnica, um quadro em português simples diz quem enviou, para onde vai a resposta (Reply-To) e se SPF, DKIM e DMARC passaram **e estão alinhados** com o remetente. Novos sinais: domínio não alinhado, falsificação do próprio domínio (remetente igual ao destinatário), nome de autoridade com endereço de outra pessoa e e-mail da vítima dentro do link. Cabeçalho colado pela metade não quebra a análise nem inventa "não alinhado". O cabeçalho é o primeiro bloco do texto colado (ou, na página "Mostrar original" do Gmail, o bloco depois do resumo): o que vem depois é corpo e não conta, e texto de corpo colado sozinho nunca vira cabeçalho. Uma única falha de DMARC conta uma vez só, e e-mail de colega que passa por lista de discussão do próprio domínio não vira "falsificação do próprio domínio". Newsletter de envio em massa com DMARC alinhado não sobe por causa disso, e a linha "a favor" de envio em massa não aparece quando há sinal grave.
- **Marca de teste de conscientização:** se o cabeçalho traz a marca de uma ferramenta de teste (`X-Phish-Test`, `X-GoPhish…`, `X-KnowBe4…`, `X-Simulacao…`) **e** o remetente passou na autenticação (alinhada ou DMARC=pass), aparece o selo "Marca de teste de conscientização": se a sua empresa faz esses testes, provavelmente é um; mesmo assim, trate como golpe, não clique e denuncie pelo botão de phishing. A porcentagem **não baixa** e o resumo nunca começa tranquilizando. Sem autenticação, com falha, falsificação ou domínio não alinhado, o selo não aparece, e texto escrito no corpo do e-mail nunca o ativa.
- **Duas brechas fechadas no cabeçalho:** a exceção de "lista de discussão" agora só vale quando SPF ou DKIM passou em nome de uma lista conhecida (googlegroups.com ou groups.io), então um golpe com o próprio domínio não escapa só por levar um `List-Unsubscribe`; e colar a página "Mostrar original" do Gmail inteira (resumo, linha em branco, cabeçalhos) agora lê a autenticação de verdade, sem deixar o corpo do e-mail valer como cabeçalho.
- **Plano de ação "Você interagiu?":** veja a entrada logo abaixo.
- **Biblioteca de golpes:** 5 tipos novos, cada um com exemplo fictício destacado e explicação de um personagem da turma: **sequestro de conversa**, **consentimento OAuth**, **fornecedor mudou de conta**, **desvio de salário** e **simulação de conscientização**. Abaixo dos cartões, "Para ler com calma": o que SPF/DKIM/DMARC provam (e não provam), como ler o link da direita para a esquerda e falsos positivos comuns.
- **Lumi:** novas respostas sobre DMARC e alinhamento, "passou no DMARC, então é seguro?" (não: só prova que veio de servidores autorizados daquele domínio; domínio parecido também passa), Reply-To diferente do remetente, simulação de phishing, "o fornecedor mudou de conta" (confirme por telefone, num número que você já tinha) e como ver o cabeçalho.
- **Extensão:** recebe o mesmo motor. Nada novo vai para a rede. A extensão não consegue ler o cabeçalho técnico (o Gmail e o Outlook não o entregam), por isso o selo de teste de conscientização não aparece nela hoje; ele aparece só no site, com o cabeçalho colado.
- **Medido no fim (sem ajustar nada por causa deles):**
  - Casos de teste (155) e difíceis (24), com 50% ou mais: 0 alarmes falsos e 0 golpes perdidos nos dois. Com 25% ou mais: 5 e 4 alarmes falsos, como antes.
  - Cego 1 (30 casos): 96,7%, 0 alarmes falsos, 1 golpe perdido (com 50%).
  - Cego 2 (151 casos): 98,7%, 1 alarme falso e 1 golpe perdido (com 50%).
  - Cego 3: links 48 de 50 e e-mails 18 de 20 certos.
  - Os conjuntos cegos não entraram em nenhum ajuste.

## 14/12/2026 — Plano de ação: "Você interagiu?"

- A aba "Já cliquei / informei dados" virou **"Você interagiu?"**: seis botões (Só abri, Cliquei no link, Digitei senha/dados, Abri o anexo, Paguei / fiz Pix, Liguei / instalei app). Cada um mostra poucos passos, do mais urgente ao menos urgente, em linguagem calma. Em fraude de pagamento, o primeiro passo é ligar ao banco no número que você já tinha e avisar o Financeiro. Em pedido de "permitir acesso" (OAuth), "Cliquei no link" e "Digitei senha/dados" mandam revogar o acesso do app nas permissões da conta, porque trocar a senha não remove.

## 11/12/2026 — Site e extensão 1.3.1: detector de links e IA mais espertos, menos alarme falso

Vale para o site e para a extensão (mesmo motor).

- **Menos alarme falso:** sites verdadeiros de marcas em outros países (`amazon.de`, `google.fr`) apareciam como golpe. Entre os 10 mil sites mais acessados do mundo, os alarmes caíram de 167 para 12. Também corrigidos: Google Maps, instalador baixado do site oficial e `itauunibanco.com.br`.
- **Mais marcas em links:** Tim, Americanas, Casas Bahia, Havan, Renner, Riachuelo, Will Bank, Disney+, ChatGPT, Roblox, Temu, Unimed e outras.
- **Assunto de golpe no endereço:** junta duas ideias que, juntas, são isca (`consulta-cpf-negativado.com`, `tigrinho-bonus.vip`). Uma palavra só não conta.
- **Truques:** página do Google AMP, barras invertidas no endereço, página plantada dentro do site de outra pessoa, conta falsa de "suporte" no Telegram e conversa de WhatsApp já pronta.
- **E-mails:** novas regras para lucro por dia, código "enviado por engano", vaga de tarefas no celular, taxa antes de sacar e documento compartilhado por site desconhecido. A IA passou de 526 para 547 exemplos.
- **Prova nova (`tests/casos-cegos-3.js`):** escrita antes das mudanças. Links de golpe: de 2 para 24 em 25. E-mails de golpe: de 5 para 8 em 10. Ela foi escrita pela mesma pessoa que fez as melhorias, então o acerto no dia a dia pode ser menor.

## 11/12/2026 — Estrela inteira e nítida

- **Estrela:** os pés estavam cortados e a imagem era pequena. Refeita em alta resolução, com o corpo inteiro.

## 11/12/2026 — Passos da extensão com os nomes certos no Edge

- **Instalar a extensão:** no Edge, o botão se chama "Carregar sem pacote" e o Modo do desenvolvedor fica embaixo, à esquerda. Os passos agora mudam conforme o navegador. No Chrome e no Brave continuam iguais.

## 10/12/2026 — Site: topo em uma linha, Estrela, treino mais claro, Lumi sem pedir acesso à rede

- **Topo:** voltou a caber em uma linha só. O botão "Star no GitHub" saiu do topo.
- **Estrela:** nova personagem, uma estrela-do-mar no canto de baixo à esquerda. Clicar nela abre o GitHub para dar uma estrela. Depois da primeira análise ela fala "Gostou do ISCA? Deixe sua estrela" por alguns segundos; o × cala o recado.
- **Treino mais claro:**
  - Os botões dizem o que fazem: "Era golpe · bloquear" e "Era legítimo · confiar".
  - A aba Treino mostra dois quadros, **Confiáveis** (verde) e **Bloqueados** (vermelho), com a quantidade de cada um, e um aviso amarelo: o treino some ao fechar a aba, então use Exportar e Importar.
  - A tela "Meu treino" começa com 4 passos numerados. "Ensinar colando um e-mail" ficou recolhido, e "Exemplos" passou a se chamar "Textos que a IA aprendeu".
- **Cores:** "Instalar o ISCA como app" em azul. Sugestão em amarelo e Erro em vermelho. As issues recebem as etiquetas `sugestão` e `erro`.
- **Lumi:**
  - No site publicado ela não procura mais o Ollama. Antes, o Chrome pedia permissão para o site "acessar outros apps e dispositivos" da rede local. O Ollama continua funcionando com o ISCA aberto no próprio PC (`Abrir ISCA.bat`).
  - Novos assuntos: como parar de receber spam, se é seguro clicar em "descadastrar" e ligações de telemarketing.
  - Palavras como "posso", "fazer" e "quero" não decidem mais o assunto. Antes, "o que posso fazer para parar de vir spam" respondia sobre conferir links.

## 10/12/2026 — Site e extensão 1.3.0: treino que funciona, Lumi nova, configurações em abas

- **Treino pessoal refeito (site e extensão):**
  - Antes, "Era golpe/Era legítimo" só retreinava a IA, que vale 30% da nota. Quase nada mudava e não dava para ver o que tinha sido ensinado.
  - **Era legítimo:** o remetente vira **de confiança**. E-mails dele sem sinal crítico ficam em Baixo (ex.: um curso que manda "último dia" foi de 91% para 18%). Remetente imitando marca não entra.
  - **Era golpe:** o remetente e os sites dos links viram **bloqueados** (alerta crítico). Site oficial ou muito acessado nunca é bloqueado.
  - A IA continua aprendendo com o texto, com e-mails, CPFs, telefones e números mascarados.
  - Depois de clicar aparece um aviso com a % antes e depois, o que mudou e um botão **Desfazer**.
  - Nova tela **Meu treino** (⚙ → Treino): lista de confiança, bloqueados e exemplos, com remover, adicionar à mão e "ensinar um exemplo sem analisar".
  - Arquivo de treino **versão 2**, o mesmo no site e na extensão (o arquivo antigo continua sendo aceito).
  - Na extensão, os botões ficam no painel do e-mail e o treino é guardado no próprio navegador (`chrome.storage.local`).
- **Lumi:**
  - Nova base com cerca de 70 assuntos de golpes e segurança digital (Pix e MED, WhatsApp clonado, falsa central, mão fantasma, boleto falso, loja falsa, deepfake, 2FA, passkeys, SPF/DKIM/DMARC, o que fazer depois de cair num golpe, como denunciar…). A busca é por TF-IDF, tudo no navegador.
  - **Cole um link** no chat e ela confere sem abrir. **Cole o texto de um e-mail** e ela analisa.
  - Perguntas de continuação ("e agora?", "e como evito?") seguem o assunto anterior. Cada resposta traz botões de assuntos relacionados.
  - Perguntas fora do tema recebem uma resposta honesta em vez de um palpite.
- **Configurações em abas:** Geral, Treino, App e Apoiar.
- **Apoiar:** botão para dar uma estrela no GitHub (também no topo do site) e formulários de **Sugestão** e **Erro** (GitHub Issues, com aviso para não colar dados pessoais).
- **Tema:** o site sempre abre no **Mar profundo** (escuro). Águas rasas só se você trocar.
- **Extensão: % em todo link ao passar o mouse.** Com a opção ligada, cada link do e-mail mostra a % em cima dele (verde, amarelo, laranja ou vermelho). Os arriscados também dizem o motivo.
- Testes, conjuntos difíceis e cegos: sem mudança.

## 09/12/2026 — Extensão 1.2.2: correções da auditoria do verificador de links

- **Domínio oficial no começo do endereço:**
  - Antes, `samsung.com.login-seguro.xyz` ficava em 24%.
  - Agora qualquer domínio oficial conhecido escrito inteiro antes do domínio real vira alerta crítico: "Começa com samsung.com, mas o site real é login-seguro.xyz".
  - Vale para todos os domínios da lista oficial, não só a Samsung (ex.: `receita.fazenda.gov.br.consulta-cpf.com`).
  - Não dispara no próprio domínio (`google.com.br`) nem em CDNs conhecidas (`www.apple.com.edgekey.net`).
- **Samsung na lista de nomes em links:** `samsung-conta.xyz` agora é pego. `samsung.com` e `samsung-mail.com` continuam em 0%.
- **Endereço IP:**
  - O item "Idade do domínio" não aparece mais, porque IP não tem registro de domínio. Antes, o painel da extensão mostrava por engano a frase sobre "serviço de hospedagem".
  - IPv6 não recebe mais "hífens/números em excesso".
- **Consulta de idade:** aceita domínios com extensão internacional em Punycode (`xn--…`).
- **Testes:** novo caso inventado com `samsung.com.<site-falso>`.

## 09/12/2026 — Extensão 1.2.1: boletins de notícias e Conferir link mais prático

- **Boletim de notícias não é mais confundido com golpe:**
  - Antes, uma newsletter que citava Spotify, bitcoin, multa, Receita Federal ou "ganhou" como notícia chegava a 65–80%.
  - O motor agora reconhece um **boletim**: texto com mais de 700 palavras e 10 ou mais links, remetente com domínio próprio (não gratuito, não imitando marca) e nenhum pedido direto (senha, dados, código, transferência, instalar programa).
  - Num boletim, uma marca, a Receita ou um banco só contam como "fala em nome de" quando estão no nome de quem envia ou no assunto. As palavras de alarme são tratadas como notícia sobre terceiros, e o risco fica em Baixo.
  - **Proteção:** sem sinal crítico. Se o boletim tiver link imitando marca, IP, página de login em hospedagem gratuita ou endereço da lista de golpes, ou se pedir senha ou dados, continua Alto ou Extremo.
  - Três casos inventados nos testes cobrem isso: o boletim legítimo, o mesmo boletim pedindo senha e o boletim com link imitando o Spotify.
- **Conferir link:**
  - O link colado e o resultado são apagados ao abrir outro e-mail.
  - Novo botão **×** dentro do campo, para apagar o link de uma vez.

## 09/12/2026 — Extensão 1.2.0: lista pública de golpes, idade do domínio com clique e verificador de links mais completo

**Privacidade (o que mudou e o que não mudou):** a análise continua 100% no computador, e nada do e-mail é enviado (texto, remetente, links). A extensão passou a usar a internet em só dois casos, os dois feitos pelo `background.js`, sem cookies:
- **Lista pública de golpes (OpenPhish):**
  - É baixada automaticamente uma vez por dia e guardada na extensão.
  - A conferência é feita no computador. Nenhum link seu sai daqui.
- **Idade do domínio:**
  - Só é consultada quando você clica em "Consultar idade de …".
  - Vai apenas o nome do domínio, para `rdap.registro.br` (domínios `.br`) ou `rdap.org` (os demais).
  - Espera no máximo 3 s e guarda o resultado por 24 h.
- **O que ficou de fora de propósito:**
  - **Seguir o link (HEAD):** acessaria o servidor do golpista, confirmaria que o e-mail está ativo pelos códigos no link e poderia gastar links de uso único.
  - **DNS:** não foi pedido no botão.
- **Permissões novas:** `storage`, `alarms` e acesso a três endereços: o da lista e os dois do RDAP.
- **CI:** garante essa lista exata e que o código que lê o e-mail (`content.js` e o motor) não chama a rede.

**Verificador de links:**
- **Lista pública de golpes:**
  - Link que está na lista vira alerta crítico, tanto no e-mail quanto na aba Conferir link.
  - Em domínio oficial ou popular (ex.: um formulário do Google), só conta o link exato, nunca o site inteiro.
- **Idade do domínio consultada:**
  - Menos de 15 dias é alerta crítico. Com palavra de isca ou marca imitada, o risco vai a no mínimo 75%.
  - De 15 a 90 dias é atenção; até 1 ano é nota; mais de 1 ano é aprovado.
  - Em sites oficiais e populares, o item já aparece aprovado sem consulta.
- **Texto perto do botão:** cerca de 150 caracteres de cada lado. Pressão ou pedido de dados ("bloqueada", "24h", "senha", "Pix", "confirme seus dados") vira atenção.
- **Links escondidos no e-mail:** link transparente, minúsculo ou fora da tela vira alerta. A parte citada que o Gmail recolhe não conta.
- **Links `javascript:`, `data:`, `blob:`, `vbscript:` e `file:`:** agora são listados e marcados como Extremo; antes eram ignorados.
- **IPv6:** endereço IPv6 no link (`http://[2001:db8::1]/…`) é lido e marcado como IP no lugar de domínio.
  - IPs em hexadecimal, octal ou número inteiro já eram pegos.
- **Painel:**
  - Os itens ficam separados em **Alertas**, **Notas** e **Verificações aprovadas**.
  - Aparece **Destino final** quando o link repassa para outro endereço.
  - O rodapé mostra quantos endereços tem a lista de golpes e quando foi baixada.
- **Aviso ao passar o mouse (opcional, desligado por padrão):** com a opção marcada, passar o mouse num link arriscado do e-mail mostra o risco, o destino real e o alerta mais grave.

## 09/12/2026 — Extensão 1.1.12: "Conferir link" entende o e-mail de onde o link veio

Antes, a aba "Conferir link" da extensão olhava só o endereço. Agora ela também usa o contexto do e-mail aberto, tudo no computador, sem abrir o site:

- **Links deste e-mail:** a aba lista os links do e-mail aberto, um por destino, com o texto do botão e o site para onde ele leva de verdade. Basta clicar, sem copiar e colar.
- **Contexto do e-mail:** vale só quando o link está mesmo no e-mail aberto; um link colado de outro lugar não herda o remetente.
  - **"Combina com quem mandou o e-mail":** o link é da mesma organização do remetente (`br.email.samsung.com` → `t6.br.email.samsung.com`).
  - **"Leva a outro site, diferente de quem mandou":** o e-mail veio da loja, mas o link vai para um site desconhecido. Fica em Médio.
  - **"O texto do link mostra outro site":** o botão mostra `bancoexemplo.com.br` e leva a outro domínio. Fica no mínimo em Alto.
  - **Remetente que imita marca:** bater com ele não conta a favor.
- **Destino escondido:** quando o link repassa para outro endereço (`…/url?q=https://golpe.xyz`), o ISCA confere também esse destino e mostra para onde você vai parar. Um redirecionador oficial levando a golpe vira Extremo.
- **Sites oficiais e populares:**
  - O link longo deixou de ser marcado em vermelho, porque é o rastreio de clique normal de e-mail de marca.
  - A idade do domínio aparece como ok, porque domínio oficial ou entre os mais acessados não é recém-criado.
- **O mesmo vale no site:** o Detector de links usa as melhorias de destino escondido e de site conhecido.

## 09/12/2026 — Extensão 1.1.11: newsletter longa e com selo de verificado não vira golpe por uma palavra solta

Uma newsletter de cinema em inglês, com selo de remetente verificado do Gmail, chegava a 62% (Alto). Os motivos eram três palavras sem contexto.

- **Marca citada de passagem não é imitação:**
  - O problema: "full **steam** ahead" (expressão em inglês) virou "fala em nome da Steam". Era um sinal crítico, que fixa um piso de 62%.
  - A correção: num texto com mais de 250 palavras, a marca só conta como "quem está falando" se aparecer no nome do remetente, no assunto, no começo ou no fim do texto (assinatura), ou mais de uma vez.
  - Textos curtos seguem como antes.
- **"Winner" sozinho não é prêmio:**
  - O problema: "the big winner of the night" fala de quem venceu uma premiação.
  - A correção: agora só conta como promessa de prêmio "you're the winner", "you are a winner", "lucky winner" e afins.
- **Domínio curto da própria marca:**
  - O problema: com o selo de verificado, links para um domínio curto com o nome do remetente (`letterboxd.com` → `boxd.it`) eram tratados como "link para outro site". Isso também impedia o selo de baixar a %.
  - A correção: esses links agora contam como da própria marca. Vale só com o selo, porque aí o Gmail já confirmou que o remetente é real.
- **Testes:** dois casos novos inventados.
  - Uma newsletter longa de cinema com "full steam ahead" e "winner" fica em Baixo.
  - O golpe "you're the winner" com cartão-presente Steam falso fica em Alto.
- **Resultados:** testes em 100% (151 casos), ataques sem mudança e conjuntos cegos inalterados.

## 09/12/2026 — Extensão 1.1.10: a IA sozinha não transforma e-mail limpo em golpe

Um aviso de "último dia para concluir o curso", enviado pela plataforma da própria escola, chegava a 51% (Alto) com o rótulo de um golpe de pontos. As regras tinham achado só um sinal fraco. Quem empurrou foi a IA local, que compara palavras com golpes conhecidos: "Hoje é o último dia…" parece muito com "seus pontos vencem hoje".

- **Contexto acima de palavras:** a IA não pode mais subir o risco sozinha quando todas estas condições valem:
  - nenhuma regra disparou;
  - o remetente usa domínio próprio (não é Gmail/Hotmail etc. e não imita marca);
  - existe pelo menos um link;
  - todos os links ficam na organização do remetente ou em serviços conhecidos de envio de e-mail.
  - Nesse caso o e-mail não tem por onde enganar, então fica em Baixo.
  - Sem link nenhum a regra não vale, porque num print ou texto colado o link pode ter se perdido.
- **"Encerramento" não é ameaça** quando é "encerramento do prazo / curso / acesso / inscrições / evento / promoção / semestre / matrícula…". "Sua conta foi encerrada" continua contando.
- **Testes:** dois casos novos inventados.
  - A versão legítima (curso, link para a plataforma da escola) fica em Baixo.
  - O golpe com a mesma urgência ("último dia para resgatar seus pontos", link para outro domínio) fica em Alto.
- **Resultados:**
  - Testes: 100% (149 casos).
  - Ataques: nenhum perdeu pontos.
  - Conjuntos cegos: inalterados.

## 08/12/2026 — Detector de links: anatomia do endereço, copiar desarmado e abrir com #link=

- **Anatomia do endereço:** o resultado mostra o link em partes: protocolo, subdomínio em amarelo, domínio registrado destacado e o caminho. Embaixo vem a frase "Quem controla o site de verdade: …". Em `seguranca-itau.com.br.atualizacao-cadastro.xyz`, fica claro que o dono é `atualizacao-cadastro.xyz`.
- **Copiar desarmado:** um botão copia o link já neutralizado (`hxxps://exemplo[.]com`), pronto para colar num chamado ou num relato sem virar link clicável.
- **Abrir já analisando:** `…/index.html#link=<endereço>` abre o Detector de links já com o resultado. Depois o ISCA tira o endereço da barra.
  - Por que `#` e não `?url=`: o que vem depois do `#` nunca é enviado ao servidor do site.
- **O que não entrou, e por quê:**
  - **Entropia (subdomínio "aleatório"):** daria alarme em links normais de rastreamento e CDN.
  - **Já existiam:** "@" antes do domínio, Punycode, letra trocada (Levenshtein), open redirect, extensões de risco, encurtadores e hospedagem gratuita.

## 08/12/2026 — Extensão 1.1.9: e-mail de processo seletivo encerrado não é mais alarme

E-mails de recusa enviados por plataformas de recrutamento chegavam a 62% (Alto). Eram dois sinais errados:

- **"O texto do link mostra um site, mas o destino real é outro":**
  - Problema: o link mostrava a página de carreiras (`empresa.plataforma.io`), mas passava pelo rastreador de cliques da própria plataforma (`email.plataforma.com.br`).
  - Correção: o sinal não dispara quando o destino é da mesma organização do remetente e os dois domínios têm o mesmo nome (`plataforma.io` → `plataforma.com.br`).
  - Golpes que mostram o site do banco e levam a outro domínio continuam críticos.
- **"Ameaça de bloqueio":**
  - Problema: o sinal disparava em "encerrado".
  - Correção: "encerrado" não conta mais como ameaça quando, na mesma frase, fala de processo seletivo, vaga, inscrições, candidatura, promoção, campanha, evento ou pré-venda.
  - "Sua conta foi encerrada" continua contando.
- **Testes:** dois casos novos inventados, uma recusa legítima e um golpe de "conta encerrada" com link disfarçado.
  - Resultado nos testes: 100% (147 casos).
  - Conjuntos cegos inalterados.

## 08/12/2026 — Concha e Lumi sem borda branca; Concha em alta resolução

- **Borda branca:** a Concha e a Lumi tinham restos do fundo branco original na borda e sombra cinza embaixo, que apareciam no fundo azul. Refiz o recorte das imagens originais em alta resolução:
  - a silhueta antiga serve de guia (sem o vão entre as antenas da Concha);
  - a borda é recalculada tirando o branco que se misturava à cor;
  - a sombra cinza do chão é removida.
  - Também voltou a parte de baixo da casca da Concha, que o recorte antigo tinha cortado em degrau.
- **Resolução:** a Concha passou de 520 para cerca de 900 px de largura (feliz, alerta e as duas partes da animação, casca e corpo). Os personagens continuam os mesmos e a proporção não mudou, então o layout fica igual.
- A Lumi continua com 520 px.

## 08/12/2026 — Letra miúda de promoção não é ameaça (extensão 1.1.8)

Um e-mail real de pré-venda de ingressos de uma corretora brasileira dava 67% (Alto). Três coisas pesavam:

- **"Desconto limitado aos estoques"** era lido como ameaça de "conta limitada". Agora "limitado aos estoques / à disponibilidade / às vagas" não conta. "Sua conta foi limitada" continua contando.
- **"3 meses grátis"** da anuidade era lido como prêmio. Agora "N dias/meses/anos grátis" (período de teste) não conta. "Grátis" sozinho continua contando, e um golpe de "3 meses grátis" que pede o cartão continua em Alto.
- **Domínios oficiais:** a corretora (`xpi.com.br`, `xpinc.com`) entrou na lista.
- **Resultado:**
  - O e-mail foi de 67% para 19%.
  - E-mails legítimos reais testados localmente continuam abaixo de 50%. Nenhum golpe de nenhum conjunto caiu.
  - Teste: 100% (145 casos, 3 novos inventados). Difíceis: 100%. Cego 1: 96,7%. Cego 2: 98,7% (sem mudança).

## 08/12/2026 — Janela do golpe com fundo do mar de verdade e personagem certo para cada golpe

- **Fundo:** a janela de cada golpe da biblioteca agora usa a foto do fundo do mar (`assets/oceano/fundo.webp`).
  - No topo aparece a luz da superfície com os raios de sol; mais abaixo, ela escurece até o azul profundo.
  - Saiu a faixa de areia. Os corais sobem por trás do rodapé, e os botões ficam por cima deles.
  - No celular a foto é ampliada para mostrar só a luz da superfície.
- **Personagem de cada golpe:**
  - **Doutor Siba** (disfarces): golpes de imitação (e-mail genérico, clone, página de login falsa, domínio e site imitando marca, redirecionamento, pharming) e o anexo `.pdf.exe`, que é um disfarce de arquivo.
  - **Tico** (o guia): golpes do dia a dia (SMS, link com cadeado, QR Code, perfil falso de atendimento, pop-up, anúncio na busca, datas comemorativas).
  - **Concha** (privacidade): golpes que caçam dados e códigos pessoais (spear phishing, bypass de MFA, site confiável invadido, Wi-Fi falso, "troquei de número").
  - **Lumi** (assistente local): golpes de conversa e IA (CEO falso, diretoria, ligação, telefone no e-mail, apps de trabalho), o phishing gerado por IA e o e-mail que é só imagem.

## 08/12/2026 — Golpes vistos em posts sobre phishing (extensão 1.1.7)

Testei 10 golpes inventados a partir de três relatos públicos: phishing personalizado por IA para acadêmicos, conta real de fornecedor invadida mandando "comprovante em PDF" que é link, e nome da marca na frente de outro domínio (`twint.fortfahrenzu.rest`).

- **O selo azul não protege mais conta invadida.** Na 1.1.6 o selo baixava a % mesmo com link para site desconhecido: o golpe do fornecedor caía para 19%. Agora o selo só vale se nenhum link vai para site desconhecido de fora e nenhum link tem problema crítico. Esse golpe fica em 59% com ou sem selo.
- **"PDF" que é link:** o texto cita `arquivo.pdf` (ou .doc/.xls), mas o que existe é um link para site desconhecido de fora (+16, alto). Boleto em anexo com link para o portal da própria escola não dispara.
- **Nome da marca na frente de outro domínio,** mesmo para marca fora da lista: o nome do remetente é "TWINT" e o endereço é `twint.fortfahrenzu.rest` (crítico). Não dispara se outra palavra do nome está no domínio real (`noticias.jornalexemplo.com.br`) ou se o domínio é conhecido.
- **Login com conta institucional/da universidade/da empresa** passa a contar como pedido de credencial.
- **"Caro fornecedor" / "Dear vendor"** passam a contar como saudação genérica.
- **Resultado:**
  - Golpes dos posts: TWINT 43% para 80%; fornecedor invadido 43% para 59%; proposta de colaboração 39% para 58%; convite para conferência 35% para 48%.
  - Continua escapando: o sorteio em francês (24%). As regras de prêmio são em português e inglês.
  - E-mails legítimos reais testados localmente continuam abaixo de 50%.
  - Teste: 100% (142 casos, 5 novos inventados). Difíceis: 100%. Cego 1: 96,7%. Cego 2: 98,7% (sem mudança).

## 08/12/2026 — Remetente verificado e marketing comum ficam mais baixos (extensão 1.1.6)

- **Selo azul do Gmail (remetente verificado) baixa a porcentagem.** Quando o Gmail mostra que o dono do domínio do remetente foi confirmado, a extensão:
  - multiplica o risco por 0,45 se não há nenhum sinal crítico (ou por 0,75 se há);
  - mostra "Remetente verificado pelo Gmail (selo azul)" nos motivos de confiança.
  - O selo só conta se estiver no cabeçalho do e-mail. Selo colado no corpo ou "verificado" escrito no nome não vale. Também não vale para domínio parecido com marca ou e-mail gratuito (gmail, outlook…).
  - Só existe na extensão: o site não vê o selo.
- **Link longo no próprio domínio de quem envia** (`email.loja.com.br` para `@loja.com.br`, rastreamento de campanha) não pesa mais.
- **"Clique no botão" como único sinal:** se todos os links são do próprio remetente (ou rodapé de redes e lojas de apps) e a IA também acha o texto normal (abaixo de 35%), o resultado fica em Baixo.
  - Um golpe que linka para o próprio domínio falso não escapa: a IA dá mais de 90% para ele.
- **Resultado:**
  - Um e-mail real de marketing que dava 30% agora dá 18% (8% com selo).
  - Nenhum golpe de nenhum conjunto caiu abaixo de 25%.
  - Teste: 100% (137 casos). Difíceis: 100%. Cego 1: 96,7%. Cego 2: 98,7%.

## 08/12/2026 — Marca parceira não é imitação (extensão 1.1.5)

O e-mail real da Uber continuava em 62% na extensão. A versão parafraseada usada no teste anterior não tinha o trecho que causava o problema: "ganhe pontos Livelo com o Uber One… conta Livelo vinculada". O motor lia isso como "fala em nome da Livelo, mas o remetente é `uber.com`". Esse sinal é crítico e põe um piso de 62%, exatamente o número que aparecia.

- **Co-marketing:** se quem envia já é o domínio oficial de outra marca conhecida (Uber, um banco, um órgão `.gov.br`), citar uma marca parceira não conta mais como imitação. Exemplos: `uber.com` citando a Livelo, um banco citando os Correios. Golpista não consegue enviar de `uber.com`, e remetente de e-mail gratuito ou com domínio parecido continua sendo marcado.
- **Uber real:** de 62% para 15%.
- **Golpes de teste:** Livelo falso de domínio parecido ficou em 98%. Livelo + Uber falso de Gmail ficou em 95%.
- **Conjuntos:**
  - Teste: 100% (136 casos).
  - Difíceis: 100%.
  - Cego 1: 96,7%.
  - Cego 2: **98,7%**. Os alarmes falsos caíram de 3 para 1, sem perder golpe. Os cegos só são medidos, nada foi ajustado neles.

## 08/12/2026 — Segundo lote da caixa real: redes sociais no rodapé (extensão 1.1.4)

Mais 12 e-mails legítimos da mesma caixa foram testados, de novo só para leitura e sem nada no repositório: vagas, código de login, recibo, plataforma de aulas, avisos de conta e de CI. Só 1 passou de 50%: um convite para teste técnico de um programa de estágio, com 80%.

- **"Siga a gente no LinkedIn e no Instagram" não é imitar o LinkedIn ou a Meta.** As redes sociais só contam como marca imitada quando aparecem no nome de quem envia ou no assunto, ou perto de palavras como conta, perfil, login, senha, bloqueio, restrição ou denúncia.
- **Remetente oficial com link para parceiro:** quando quem envia é o domínio oficial da marca citada, o link para outro site, como uma plataforma de teste ou de pagamento, só conta se tiver problema grave.
- **Plataformas novas:** Coderbyte, HackerRank e Codility, usadas em processos seletivos.

**Resultado:**
- Os 24 e-mails reais testados até agora ficam todos abaixo de 50%. O convite de teste técnico caiu de 80% para 19%.
- Três golpes inventados contra essas exceções continuam entre 86% e 94%: LinkedIn falso com "conta restrita", banco falso com "siga no Instagram" e vaga falsa de Gmail com taxa via Pix e link do Coderbyte.
- Teste: 100% (133 casos). Difíceis: 100%. Cego 1: 96,7%. Cego 2: 97,4%, sem mudança.

## 08/12/2026 — Alarmes falsos numa caixa de entrada real (extensão 1.1.3)

O motor foi rodado em 12 e-mails legítimos de uma caixa real, só para leitura. Nada desses e-mails entrou no repositório. **6 dos 12 davam Alto ou Extremo**, entre 52% e 92%: fatura de banco, link de login de fabricante, aviso de vazamento, definição de senha, boleto de escola e newsletter sobre golpes.

**Regras corrigidas:**
- **Redes sociais não são "a Meta".** Endereços de links não contam mais como menção de marca: o rodapé com `facebook.com/itau` não é a Meta. "Atendimento por WhatsApp ou chat" e "telefone ou WhatsApp" também não contam, porque citam a rede como canal de contato. "Sua conta do WhatsApp será desativada" continua contando.
- **Rodapé de redes e lojas de apps** (facebook, instagram, x, youtube, linkedin, App Store, Google Play) não gera mais "link para outro site". O Credly entrou nas plataformas.
- **Imitação por pedaço curto:** "mail" em `samsung-mail.com` era visto como imitação de "gmail". Agora o pedaço precisa ter 5 letras ou mais.
- **Senha do PDF é o CPF:** "para abrir o anexo, digite os 3 primeiros números do CPF" é o padrão de fatura e boleto de bancos e escolas. O PDF abre no seu computador e nada é enviado a ninguém, então isso não conta mais como pedido de dados.
- **Telefone de SAC:** em e-mail de domínio oficial, SAC e Ouvidoria são obrigação legal e não contam mais como golpe por telefone. Números dentro de links também não contam como telefone.
- **Texto dentro de links:** `privacy.html` num link da Cisco era lido como "arquivo perigoso" no texto. O link continua sendo avaliado à parte.
- **"Das ameaças detectadas na semana"** (estatística) não é mais "alerta falso de vírus".
- **Links da mesma empresa:**
  - `fluency.io` para `fluencyacademy.io` e `samsung.com` para `samsung-mail.com` contam como a mesma empresa, desde que o nome em comum tenha 5 letras ou mais.
  - O link de "definir senha" no próprio domínio de quem enviou não gera mais "termos de login na URL".
  - Esses links, o rodapé de redes e os links de app não impedem mais a confiança num remetente oficial.
- **Domínios oficiais novos:** Sistema S (Senac, Senai, Sesc, Sesi), `samsung.com` e `samsung-mail.com`.
- **Aviso de segurança sem pedido de ação:** e-mail que manda trocar a senha "abrindo o app como de costume, sem usar links" e não tem botão, ameaça, urgência nem isca fica no máximo em Médio. Os pontos de senha e dados contam só 35%.

**Testado e descartado:** dar confiança a domínio desconhecido cujos links vão todos para ele mesmo. O conjunto cego mostrou o problema na hora: `globoplay-pagamento.com` linkando para si mesmo caiu de Alto para Médio, porque golpista faz exatamente isso.

**Base da IA (+6 exemplos legítimos, 526 no total):** boleto com PDF protegido pelo CPF, fatura com senha do CPF, aviso de vazamento sem links, definir senha, link de login de uso único e aviso de novo acesso.

**Resultado:**
- Os 12 e-mails reais agora ficam entre 5% e 45%, e nenhum passa de Médio.
- Golpes inventados para abusar das exceções continuam entre 70% e 98%. Entre eles: um "vazamento" com botão e prazo, um boleto de Gmail com senha CPF, Itaú falso usando `adj.st`, Uber falso usando `sng.link`, Instagram falso e Samsung falso.
- Teste: 100% (129 casos, +11 reescritos sem dados pessoais). Difíceis: 100%. Cego 1: 96,7%. Cego 2: 97,4%. Nenhum dos quatro mudou nos acertos.

## 08/12/2026 — Alarme falso no e-mail de marketing da Uber

Um e-mail legítimo da Uber (Uber One, de `uber@uber.com`) dava 62% (Alto) na extensão. Três regras estavam erradas:

- **"token" dentro de link era lido como pedido de senha.** O link de descadastro tinha `?token=…`. Agora, palavras dentro de um link não contam como pedido de senha, dados pessoais ou código. O link é avaliado à parte.
- **"Termos de login na URL" no site oficial.** `/account` ou `?token=` em `uber.com`, `itau.com.br` etc. é normal. Agora o sinal só vale em sites que não são oficiais.
- **Link de app tratado como "link para outro site".** Empresas usam serviços como Singular (`sng.link`), Branch (`app.link`), AppsFlyer (`onelink.me`), Adjust e Firebase para abrir o próprio app. Eles não contam mais como link para outro site, mas só quando o remetente é o domínio oficial da marca citada. Golpe com remetente falso continua marcado.

Com isso, o e-mail cai para 13% (Baixo). Extensão versão 1.1.2. Uma versão parafraseada entrou nos casos de teste. Nenhum outro conjunto mudou: teste 100% (118 casos), difíceis 100%, cego 1 96,7%, cego 2 97,4%.

## 08/12/2026 — Extensão com a logo nova (versão 1.1.1)

- A extensão ainda usava a logo antiga: um anzol branco num quadrado azul.
- O ícone da barra do navegador agora é o escudo com anzol prateado e peixinho laranja, o mesmo do site e do app. Ele vem nos tamanhos 16, 32, 48 e 128 px (`extensao/icons/`).
- O botão "Analisar e-mail" no canto da tela também mostra o escudo. A imagem vai embutida no `content.js`, então a extensão continua sem nenhuma permissão.
- Para ver a logo nova, baixe o zip de novo ou clique em "Recarregar" na extensão, em `chrome://extensions`.

## 08/12/2026 — 6 sinais novos aprendidos em vídeos sobre phishing

13 vídeos do YouTube foram analisados (o 14º não tem transcrição). O resultado está em `BASE_CONHECIMENTO_ISCA.md`, e os 6 itens mais fáceis e de maior impacto do backlog entraram no motor:

- **Túnel temporário (Grave):** os kits Zphisher e PyPhisher publicam a página falsa por túneis que saem do ar em horas. Além do `trycloudflare.com`, que já estava na lista, agora também contam `loclx.io`, `loca.lt`, `lhr.life`, `localhost.run`, `serveo.net`, `pinggy`, `devtunnels.ms` e outros. No e-mail, um link de túnel com pedido de acesso vira "página de login em hospedagem gratuita". No detector de links, o link fica em 50% ou mais, e em 65% se tiver palavra de login.
- **Dupla extensão (Grave):** `fatura.pdf.html` e `nota.pdf.exe` fingem ser documento, mas abrem uma página ou um programa.
- **Aviso do próprio Gmail/Outlook (Grave):**
  - O sinal vale para texto que vem do print (OCR), de texto colado ou da extensão.
  - "Esta mensagem parece perigosa" é crítico.
  - Avisos mais brandos contam como alto: "Tenha cuidado com esta mensagem", "Não foi possível verificar se este e-mail…", "remetente não verificado" e "Por que esta mensagem está no spam".
  - "Confira a pasta de spam" (um site pedindo para você procurar o código) **não** conta.
- **IP de rede interna no alerta de login (Atenção):** o golpe do "acesso suspeito" às vezes cita IP 192.168.x.x, 10.x.x.x etc. Nenhum banco mostraria esse número. Só conta quando o e-mail é um alerta de acesso; um aviso da TI com o IP da impressora não dispara.
- **Empresa brasileira + link de outro país (Atenção):** o e-mail fala do Mercado Pago, Itaú, Correios…, mas o link termina em `.ua`, `.ru`, `.cn` etc.
- **Plano de ação:** quando há link perigoso, explica que só abrir o link já entrega IP, cidade, sistema e navegador. Também avisa que cair no site verdadeiro depois de digitar a senha **não** quer dizer que deu certo, porque os kits fazem isso de propósito.
- **Correção:** endereços oficiais como `www.detran.sp.gov.br` não recebem mais "muitos subdomínios encadeados".
- **Testes:** os casos de teste ganharam 4 golpes e 4 legítimos parecidos (IP da impressora, "confira o spam", `relatorio.final.pdf`, Detran oficial). Os casos de links ganharam 4 túneis e 2 endereços oficiais com muitos níveis.
- **Precisão (≥ 50% = golpe):** teste 100% (117 casos, 0 alarmes falsos), difíceis 100%, cego 1 96,7%, cego 2 97,4%, links 82/82. Nada mudou nos conjuntos cegos.

## 08/12/2026 — Menos alarme falso em e-mail legítimo, detector de links mais forte e aba de links na extensão

- **Três e-mails legítimos davam Alto ou Extremo.** Os erros eram de regra, não de peso:
  - **Curso da Cisco (80% → 7%):** "aula **ao vivo**" era lido como a marca **Vivo**. Também, "das 19h às 21h" era lido como **guia DAS** (imposto), e a senha da sala de reunião que o próprio e-mail informa ("Senha: …") era tratada como pedido de senha. A marca Vivo agora ignora "ao vivo", "estou vivo" etc., e o Claro ignora "é claro", "claro que", "azul claro". A guia DAS só conta como "DAS-MEI", "DAS do Simples" ou "DAS 12/2026". Senha de Webex, Zoom, Teams, aula ou Wi-Fi que o e-mail *dá* não conta mais como pedido de senha.
  - **Estágio da Vivo pela Gupy (80% → 1–20%):** plataformas que mandam e-mail e hospedam páginas **em nome** de empresas (Gupy, Kenoby, Sólides, Vagas, Catho, Workday, Greenhouse, Webex, Sympla, Hotmart, Alura…) não são mais tratadas como imitação de marca. Antes, `vivo.gupy.io` era lido como "domínio imitando Vivo".
  - **Cobrança de escola de idiomas (65% → 5%):** "o quanto antes" saiu da lista de urgência, porque é educado demais para ser pressão de golpe. A base da IA ganhou 7 exemplos: 6 legítimos (cobrança da própria empresa, processo seletivo, aula ao vivo, reunião com senha) e 1 golpe de vaga com taxa.
- Os casos de teste ganharam esses 3 legítimos, parafraseados e sem dados pessoais, mais 2 golpes dos mesmos temas (vaga com taxa via Pix, cobrança com ameaça de negativação).
- **Novo sinal:** pedir para usar "o mesmo login da rede" ou a senha do e-mail em outro site. Um golpe dos casos difíceis estava no limite (49%) e agora dá 61%.
- **Detector de links mais forte.** A nova checagem é o nome de banco, marca ou órgão público **dentro** do endereço de um site que não é o oficial:
  - `bancodobrasil.atualizacao-cadastral.com`, `gov-br.app`, `receita-federal.org`, `pagamento-detran.top`;
  - `meu-inss.netlify.app`, `sites.google.com/view/caixa-tem-…`, `tinyurl.com/caixatem…`.

  Palavras que também são comuns ("caixa", "receita", "outlook", "apple") só contam com uma isca junto ("tem", "gov", "login", "pix", "saque"…), para não marcar `caixa-escolar.org.br` ou `receitas.globo.com`. Também mudou:
  - Página de login em hospedagem gratuita (workers.dev, ngrok, IPFS…) já começa em Alto.
  - Links IPFS contam como hospedagem gratuita.
  - Página `.html` num site comum não é mais "arquivo perigoso" (como anexo, continua sendo).
  - Novas palavras de isca: pix, taxa, multa, saque, regularizar, rastreio.
- Corrigidos alarmes falsos antigos: `amazonasenergia.com` (lido como Amazon), `caixadagua.com.br` (lido como Caixa) e matérias `.htm` de sites de notícia.
- **Novo teste de links:** `tests/casos-links.js` tem 27 golpes e 49 legítimos, e a verificação automática exige no máximo 1 erro. Hoje acerta 76 de 76; antes desta mudança, 11 golpes passavam abaixo de 50%.
- **Extensão 1.1 — aba "Conferir link":** clique no botão do ISCA no Gmail ou Outlook → **Conferir link**, cole o endereço e veja a % e o item por item. É o mesmo detector do site; ele não abre o link e não envia nada. As teclas digitadas ali não acionam os atalhos do Gmail. A extensão agora inclui `links.js`, e a verificação confere que ele é igual ao do site.
- **Precisão (≥ 50% = golpe):**
  - teste: 100% (109 casos);
  - difíceis: 100%;
  - cego 1: 96,7%;
  - cego 2: 97,4% (antes 96,7%).

  Os conjuntos cegos não foram usados para ajustar nada, só medidos. O cego 2 já foi medido várias vezes; o ideal é montar um cego 3 novo antes da próxima rodada de ajustes.

## 08/12/2026 — Passo a passo da extensão mais claro

- No passo 2, ficou claro que o endereço (`edge://extensions` etc.) vai na **barra de endereço** do navegador, e não na busca de um site. Colado na busca da loja de complementos do Edge, ele só pesquisa o texto.
- Ganhou também o caminho pelo menu, certo para cada navegador. No Edge é ⋯ → Extensões → Gerenciar extensões; no Chrome, ⋮ → Extensões → Gerenciar extensões; no Brave, ☰ → Extensões.

## 08/12/2026 — Extensão direto pelas Configurações

- **Configurações → "Extensão para Gmail e Outlook" → Baixar e instalar:** baixa `isca-extensao.zip` do próprio site e abre um passo a passo de 4 passos. O endereço da página de extensões já vem certo para o navegador (`chrome://`, `edge://` ou `brave://extensions`) e há um botão para copiá-lo, porque sites não podem abrir esse endereço por link.
- Nenhum navegador deixa um site instalar extensão sozinho; isso só fica em um clique se a extensão for publicada na Chrome Web Store.
- No celular e no Firefox, onde a extensão não funciona, o botão explica isso em vez de baixar.
- O `.zip` agora é publicado junto com o site. `tools/montar-extensao.py` gera sempre o mesmo arquivo para o mesmo conteúdo, e a verificação automática falha se o .zip ficar diferente da extensão.
- **Correção:** a atualização mensal das listas (PSL, Tranco, Unicode) não atualizava a cópia do motor dentro da extensão, então a própria verificação teria barrado a publicação. Agora ela remonta a extensão antes de testar.

## 08/12/2026 — Resultado mais enxuto: análise técnica recolhida

- O resultado mostrava 10 seções de uma vez, o que pode assustar quem só quer saber o que fazer (sugestão da crítica do Gemini). Agora aparecem direto só o **veredito**, a reação do Tico, os **sinais encontrados (02)** e o **plano de ação (03)**.
- O resto fica num bloco **"Análise técnica detalhada"**, fechado por padrão: remetente e plataforma (04), links desarmados (05), tipo de ataque (06), golpes parecidos (07), checklist Microsoft (08), motor de decisão (09) e inspeção do texto (10). Um clique ou toque abre e fecha. Se ficar aberto, continua aberto nas próximas análises até recarregar a página.
- No celular, a página de resultado caiu de cerca de 8.600 px para 4.700 px de altura.
- O laudo PDF não muda: continua com todas as seções.

## 08/12/2026 — Golpe da fortuna (adiantamento) e acertos de texto

- **Novo sinal "golpe do adiantamento":** e-mails que prometem uma fortuna a um desconhecido (herança sem herdeiros, doação de viúva doente, fundo de compensação, loteria internacional, "proposta de negócio" para transferir milhões) davam entre 25% e 59%. O sinal só dispara quando há um valor de milhões **junto** com a promessa de que o dinheiro vai para você. Se ainda pede dados, contato ou uma taxa, é crítico. Notícias e orçamentos com valores grandes continuam Baixo. Agora esses golpes ficam entre 68% e 87%.
- A base da IA ganhou 6 exemplos desse golpe e 3 mensagens legítimas com valores grandes (513 no total). Os casos de teste ganharam 2 golpes e 2 legítimos.
- Precisão: teste 100% (104 casos), difíceis 100% (antes 95,8%), cego 1 96,7%, cego 2 96,7%, nenhum alarme falso a mais.
- **Textos (crítica do Gemini):** o nome ficou padronizado como "o ISCA" (havia "a ISCA" em 7 lugares). O crédito do detector de links não diz mais que ele checa a idade do domínio, já que isso exige internet e o ISCA só avisa como conferir.

## 07/12/2026 — Celular: abertura centralizada e ajustes de toque

- **Abertura:** no celular, o Tico e o Doutor Siba entram de fora da tela e isso "alargava" a página durante a abertura. O navegador afastava o zoom, e o anel de bolhas nascia fora do centro. Agora a página não alarga (`overflow-x: clip` durante a abertura) e o anel nasce no meio da tela.
- **Abertura mais leve no celular:** o painel aparece com desfoque menor e as bolhas sem sombra, para não engasgar em aparelhos simples.
- **Área de envio:** em telas de toque, o texto passa a ser "Envie o print do e-mail — toque para escolher…", no lugar de "arraste" e "Ctrl+V".
- **Lumi:** o botão ficou menor (54 px) e desceu para o canto de baixo, e a página ganhou espaço no fim para ele não cobrir o conteúdo.
- **Passo a passo:** no celular, a Concha senta em cima do balão, no canto direito, e não cobre mais o que está sendo explicado (antes cobria o texto do resultado no passo 5). O pontinho amarelo no meio da tela, nos passos sem alvo, sumiu.

## 06/12/2026 — Pesos da pontuação ajustados com dados

- O cálculo da % saiu do meio de `analyze()` e virou `scoreFeat()` no `js/engine.js`, com todos os pesos num lugar só (`PESOS_PADRAO`, os escolhidos à mão, e `PESOS_APRENDIDOS`, os ajustados).
- **Novo script `tools/ajustar-pesos.js`**: parte dos pesos à mão e ajusta um de cada vez para errar menos o veredito nos dados de treino (124 e-mails dos casos de teste e difíceis, mais os 504 exemplos da base com validação cruzada). Alarme falso conta como 3 erros; uma penalidade segura os pesos perto do original; a mistura regras/IA/semelhança soma sempre 1. Os conjuntos cegos não entram. `--gravar` escreve o resultado no `engine.js`.
- O que mudou: os pontos das regras pesam mais rápido (escala 55 → 33); BEC, cripto, instalação de programa, documento fiscal e pedágio pesam mais; isca brasileira genérica, "clique aqui" e renegociação de dívida pesam menos.
- Teste cego 2: acurácia de 95,4% para **96,7%**, golpes perdidos de 4 para 2, alarmes falsos iguais (3). Cego 1 igual (96,7%, 0 alarmes). Em troca, alguns legítimos dos casos de treino passaram de Baixo para Médio.
- Primeira tentativa descartada: ajustar pelo erro de probabilidade (log-loss) subia tudo junto e aumentava os alarmes falsos no treino de 4 para até 35.

## 06/12/2026 — IA com mais que o dobro de exemplos e um teste cego maior

- **Teste cego novo** (`tests/casos-cegos-2.js`): 151 casos (75 golpes, 76 legítimos), escritos **antes** de mexer no treino. Entra na verificação automática com mínimo de 93% de acurácia e no máximo 4 alarmes falsos.
- **Base da IA de 214 para 504 exemplos** (`js/corpus-br.js`): 152 golpes (bancos, governo, entregas, lojas, BEC, vagas falsas, falso parente, falso sequestro, cripto, chantagem, SMS curtos) e 138 mensagens legítimas parecidas com golpe (promoções reais, códigos de verificação, alertas de login, contas de consumo, recados de trabalho e de família).
- Resultado no teste cego novo: acurácia de 93,4% para **95,4%**, golpes perdidos de 6 para 4, alarmes falsos de 4 para 3. Legítimos marcados como "Médio" caíram de 13 para 6.
- As regras e os pesos **não** foram alterados. Os alarmes falsos que sobraram vêm das regras e ficam para o próximo passo.
- `node tests/avaliar.js --cegos2` mede o conjunto novo. A extensão foi remontada com a base nova.

## 06/12/2026 — Passo a passo mostra um resultado de verdade

No passo "5. Leia o resultado", a Concha apontava para o vazio quando ainda não havia nenhuma análise na tela. Agora:

- se não houver resultado, o passo a passo roda o exemplo "Banco (Itaú falso)" e aponta para o resultado que aparece;
- o balão avisa que é um exemplo;
- ao sair do passo a passo, a tela volta a ficar limpa, como estava antes. Se você já tinha analisado algo, nada muda.

## 06/12/2026 — Doutor Siba fala logo depois do Tico

O Doutor Siba demorava demais para falar (cerca de 10 segundos depois de abrir o site) e não falava se o mouse tivesse passado por um personagem. Agora:

- o balão do Tico fica um pouco menos tempo na tela;
- o Siba fala cerca de 1 segundo depois de o balão do Tico sumir (uns 8 segundos depois de abrir o site);
- o Siba só espera se o mouse ou o foco estiver em cima de um personagem naquela hora. Nesse caso, ele tenta de novo a cada segundo, por até 6 segundos.

## 06/12/2026 — Tico e Doutor Siba falam um depois do outro; mais bolhas na abertura

- **Falas em sequência:** depois da abertura, o Tico fala primeiro. Uns 2 segundos depois de o balão dele sumir, o Doutor Siba fala (8 segundos depois do início da fala do Tico). Se a pessoa já estiver mexendo nos personagens ou já tiver um resultado na tela, eles não interrompem.
- **Mais bolhas:** o anel de bolhas do começo da abertura passou de 40 para 80 bolhas, em três voltas com tamanhos variados, e ficou mais cheio, como no vídeo de referência.

## 06/12/2026 — Abertura igual ao vídeo de referência: o site se monta a partir de bolhas

A abertura foi refeita seguindo o vídeo enviado pelo autor. Em vez de uma tela separada, o próprio site se monta, em cerca de 2,8 segundos:

1. primeiro aparece só o fundo do mar;
2. bolhas vêm de vários pontos e se juntam num anel no meio da tela, que gira;
3. o anel se abre e vira o painel de Entrada, que cresce desfocado e fica nítido;
4. o Tico entra nadando pela esquerda e o Doutor Siba pela direita;
5. o topo desce e a Lumi aparece por último.

Foi recriado com os elementos reais do site, e não com o vídeo, porque os textos do vídeo saíram embaralhados e ele pesava 5 MB.

Continua igual: clique, toque ou tecla pulam a abertura, e ela não aparece para quem pede menos movimento no sistema.

## 06/12/2026 — Abertura com o Tico

A abertura deixou de usar o logo pendurado numa linha de pesca e agora tem o Tico:

1. o Tico chega nadando da esquerda e para no meio da tela;
2. ele comemora, e o nome "ISCA" aparece letra por letra, com o subtítulo e bolhas subindo;
3. o nome some, o Tico sai disparado para a direita e a abertura se desfaz, revelando a tela de Análise.

Dura cerca de 2,7 segundos. Continua igual: um clique, toque ou tecla pula a abertura, e ela não aparece para quem pede menos movimento no sistema.

## 06/12/2026 — Animação de abertura antes da tela de Análise

Ao abrir o site, toca uma abertura curta (cerca de 2,6 segundos) e depois aparece a tela de Análise:

1. o logo do ISCA desce preso numa linha de pesca e balança;
2. o nome "ISCA" aparece letra por letra, com o subtítulo e bolhas subindo;
3. a tela fecha num círculo em direção ao logo (o "mergulho") e revela o site.

- Um clique, toque ou qualquer tecla pula a abertura.
- Ela não aparece para quem pede menos movimento no sistema.
- A animação é feita só com CSS e some sozinha, mesmo se o JavaScript falhar.
- Nada é salvo no navegador, por isso ela toca toda vez que o site é aberto.
- A primeira fala do Tico agora espera a abertura terminar.

Arquivos novos: `assets/intro.css` e `js/intro.js` (os dois funcionam offline).

## 06/12/2026 — Tela inicial mais limpa: saem o cardume, a Concha e a pedra

A pedido, a tela inicial ficou mais limpa, com menos personagens:

- saiu o cardume do canto de cima à direita;
- saíram a Concha e a pedra com corais do canto de baixo à esquerda;
- ficaram o Tico (no alto à esquerda), o Doutor Siba (na lateral direita) e a Lumi (no círculo, embaixo à direita).

A Concha continua no selo "100% Local", no Passo a passo e no Sobre. O fundo e o painel de Entrada não mudaram, e a tela inicial continua sem rolagem.

Foram apagados os arquivos que só a cena usava: `assets/oceano/pedra-corais.webp`, a pasta `assets/oceano/cardume/` e `assets/personagens/concha-cena-corpo.webp` / `concha-cena-casca.webp`.

## 05/12/2026 — Pedra com corais em HD, Siba e cardume mais baixos, cardume dá uma volta

- **Pedra com corais:** a pedra e a estrela separadas foram trocadas por uma imagem única em HD enviada pelo autor: a pedra arenosa com corais em volta e a estrela-do-mar já no lugar (`assets/oceano/pedra-corais.webp`). A Concha fica sentada na parte direita da pedra.
- **Doutor Siba:** desceu (agora começa em 44% da altura do painel, antes 30%).
- **Cardume:** desceu junto, ficou um pouco menor e mais discreto. Ao passar o mouse (ou tocar), ele dá uma volta: desce nadando para a esquerda, vira, volta por baixo e retorna ao lugar. A volta termina mesmo se o mouse sair. Ela não acontece para quem pede menos movimento no sistema.

O fundo e o painel de Entrada não mudaram. A tela inicial continua sem rolagem.

## 05/12/2026 — Pedra nova, estrela sem rosto e cardume no canto direito

- **Pedra:** a pedra desenhada foi trocada pela pedra arenosa enviada pelo autor (`assets/oceano/pedra.webp`). A Concha continua sentada na parte direita dela.
- **Estrela-do-mar:** saiu a estrela com rosto. Entrou a estrela laranja sem rosto da imagem de referência, na parte esquerda da pedra.
- **Cardume:** sete peixes enviados pelo autor, em tamanho pequeno, nadam juntos no canto de cima à direita, acima do Doutor Siba (`assets/oceano/cardume/`). Eles param de se mexer para quem pede menos movimento no sistema.

O fundo, o painel de Entrada e as posições do Tico, do Siba e da Concha não mudaram. A tela inicial continua sem rolagem.

## 05/12/2026 — Tela inicial sem rolagem e personagens redistribuídos

Ajustes na tela inicial (a partir de 1180px), sem mexer no fundo nem no painel de Entrada:

- **Sem rolagem:** a tela inicial não rola mais (não havia nada embaixo). Vale de 1024px de largura para cima; em janelas muito pequenas o formulário ainda pode precisar rolar.
- **Concha:** agora fica embaixo à esquerda, sentada na parte direita de uma pedra de topo arenoso, com uma estrela-do-mar na parte esquerda. A imagem dela é a mesma, só ficou mais viva (cores e nitidez reforçadas) e aparece inteira, sem corte. Ao passar o mouse, ela se esconde na concha e depois sai.
- **Tico:** menor, no alto à esquerda.
- **Doutor Siba:** menor e mais baixo, no meio da lateral direita (que antes ficava vazia), virado para o painel.
- **Balões de fala** reposicionados ao lado de cada um.

Arquivos novos: `assets/oceano/pedra.svg`, `assets/oceano/estrela-do-mar.webp`, `assets/personagens/concha-cena-corpo.webp` e `assets/personagens/concha-cena-casca.webp` (já no modo offline).

## 05/12/2026 — Tela inicial volta para a versão "Cena lateral"

A pedido, a tela inicial voltou a ser exatamente a da versão "Cena lateral: Doutor Siba, Tico e Concha nas bordas do painel" (commit 0e00162). Tudo o que foi feito depois disso na cena foi desfeito:

- o fundo do mar voltou a ser o original do site;
- o painel de Entrada voltou à largura de antes;
- o Doutor Siba voltou para o alto à esquerda, o Tico para baixo à esquerda e a Concha para baixo à direita;
- a Lumi voltou para o círculo;
- saíram as peças das versões seguintes (peixes, âncora, baú, cavalo-marinho, estrela e o fundo novo da pasta `assets/oceano/cena/`).

Só mudaram os números de versão do CSS e do service worker, para o navegador baixar a versão restaurada.

## 05/12/2026 — Cenário fixo com posições em % da tela e painel entre 36% e 69%

A cena da tela inicial (a partir de 1180px) agora segue uma especificação com as posições de cada peça em porcentagem da tela.

- **Fundo:** a cena fica presa à janela (não rola junto). O fundo foi trocado por uma versão mais nítida, que cobre a tela inteira.
- **Painel de Entrada:** ocupa a faixa central de 36% a 69% da largura da tela. As peças ficam fora dela.
- **Lado esquerdo:**
  - cinco peixes no alto;
  - Tico em 15% / 41%, flutuando devagar;
  - quatro peixes abaixo do Tico;
  - âncora, Concha e baú embaixo.
- **Lado direito:**
  - Doutor Siba em 73% / 20%;
  - os três peixes verdes;
  - o baiacu lilás;
  - o cavalo-marinho;
  - a estrela-do-mar embaixo.
- **Concha na frente do baú:** na especificação o baú vinha na frente da Concha (z-index 3 contra 2) e cobria ela quase inteira. Por isso a Concha ficou na frente dele.
- **Continua igual:**
  - os balões de fala ao passar o mouse;
  - a Concha se escondendo na concha;
  - os peixes nadando em círculos e acelerando ao passar o mouse;
  - a tela sem rolagem;
  - o celular e as telas estreitas com a cena anterior.

## 05/12/2026 — Cena da tela inicial em HD: fundo e cada peça separados

A versão anterior usava uma imagem pequena (1376×768) esticada na tela, e os personagens e peixes eram recortes dela. Por isso tudo ficava borrado. Agora a cena é montada com peças separadas em alta resolução, nos mesmos lugares da imagem de referência.

- **Fundo:** a cena do mar, sem personagens, em 1600×900 (`assets/oceano/cena/fundo.webp`). Ajusta-se à janela e fica alinhado embaixo.
- **Personagens:** Tico, Doutor Siba e Concha voltaram a ser as imagens originais do ISCA, nítidas, e falam ao passar o mouse:
  - o Tico rebola;
  - o Siba muda de cor;
  - a Concha volta a se esconder na concha.
- **Peixes:** os 13 peixes são imagens próprias com fundo transparente (rosa, listrado, azul, lilás, verde com rosa, pérola, roxo pintado, peixe-anjo, trio verde e baiacu). Cada um nada num círculo pequeno; ao passar o mouse ou tocar, ele acelera e cresce um pouco.
- **Âncora, baú, cavalo-marinho e estrela-do-mar:** também são imagens próprias. O baú e a estrela ficam cortados pela borda de baixo, como na referência. O cavalo-marinho balança devagar.
- **Peças limpas:** tirei o fundo branco, as sombras brancas no chão e restos de outras peças que vieram coladas nas imagens. Elas estão em `assets/oceano/cena/` e entram no modo offline.
- **Saiu:** a imagem antiga de baixa resolução (`cena-fundo.webp`).

## 05/12/2026 — A imagem de referência virou o fundo da tela inicial

Em tela larga (a partir de 1180px), a tela inicial usa como fundo a própria imagem de referência, com o Tico, o Doutor Siba, a Concha, a âncora, o baú, os peixes, os corais, o cavalo-marinho e a estrela (`assets/oceano/cena-fundo.webp`). Os desenhos feitos à mão das versões anteriores saíram.

- **Fundo:** a imagem cobre a janela inteira, alinhada embaixo. Em telas de proporção 16:9 ela aparece inteira, do mesmo jeito que na referência.
- **Personagens que falam:** Tico, Doutor Siba e Concha são recortes da própria imagem, colocados exatamente em cima do desenho. Ao passar o mouse (ou tocar):
  - cada um solta o balão de fala, como antes;
  - o Tico rebola;
  - o Siba sobe e desce;
  - a Concha dá um pulinho.
- **Peixes que se mexem:**
  - os 13 peixes coloridos da imagem também são recortes;
  - cada um nada num círculo pequeno;
  - ao passar o mouse ou tocar, ele acelera e cresce um pouco.

  A borda de cada recorte se esfuma, para não aparecer emenda quando eles se mexem.
- **Painel:** ficou com 46% da largura da tela, para caber entre o Tico e o Siba sem cobrir os dois.
- **Logo do ISCA:** a imagem do escudo estava maior que a caixa dela e passava por cima do texto "ISCA / Detector local de phishing". Agora tem o mesmo tamanho da caixa.
- **Saíram:**
  - os SVGs da âncora, do baú, do leque-do-mar, da estrela e do cavalo-marinho;
  - os 13 peixes desenhados.
- **Continua igual:**
  - as outras telas e a tela de resultado usam o fundo normal;
  - no celular fica a cena anterior;
  - a Lumi continua no círculo.

## 05/12/2026 — Cena copiada da imagem de referência: Tico à esquerda, Siba à direita, peixes girando

A cena da tela inicial (a partir de 1180px) agora segue uma imagem de referência do fundo sem o painel, com as mesmas posições e os mesmos tamanhos. As medidas foram tiradas numa tela de 1376×768 e viram frações da janela, então a cena acompanha qualquer tamanho de tela.

- **Personagens:**
  - Tico no meio à esquerda, virado para o painel;
  - Doutor Siba no alto à direita, virado para o painel;
  - Concha embaixo à esquerda, com a âncora atrás e o baú de tesouro cortado pela borda de baixo.
- **Embaixo à direita:** leque-do-mar lilás, cavalo-marinho (desenho novo) balançando e estrela-do-mar cortada pela borda.
- **Peixinhos coloridos:** 13 peixes nas mesmas posições da imagem, cada um nadando num círculo pequeno, com velocidade e sentido próprios:
  - em cima à esquerda: rosa, amarelo com azul, listrado e azul;
  - no meio à esquerda: arco-íris, peixe-anjo listrado e azul;
  - à direita: trio verde e baiacu lilás pintado.

  Os que ficam atrás do painel aparecem desfocados pelo vidro. Quem pede menos movimento no sistema vê os peixes parados.
- **Lumi de volta ao círculo:** voltou ao botão redondo de antes, sem o selo "IA".
- **Saíram:**
  - o nome "Tico" em cima do peixe;
  - o capelo do Doutor Siba;
  - a água-viva;
  - a pedra com corais;
  - o cardume SVG da versão anterior.
- **Continua igual:**
  - o painel no centro, com o Escanear na largura toda;
  - o cabeçalho numa linha só;
  - os balões de fala, agora saindo de cada personagem em direção ao painel;
  - a Concha se escondendo na casca;
  - a tela sem rolagem;
  - o celular com a cena anterior.

## 05/12/2026 — Tela inicial igual à imagem de referência: água-viva, cardume, Siba de capelo, Concha na pedra

A tela inicial (a partir de 1180px) foi refeita seguindo uma nova imagem de referência, com todos os elementos dela.

- **Painel no centro, mais estreito:** sobra espaço igual dos dois lados para a cena. O Escanear e-mail voltou a ocupar a largura toda, como última faixa, embaixo de "Onde você recebeu?" e dos cabeçalhos técnicos.
- **Formulário mais compacto:** a área de envio é mais baixa e os exemplos ficam com o rótulo em cima e os chips menores embaixo.
- **Cabeçalho numa linha só:** a logo, o menu, o selo "100% Local" e a engrenagem ficam numa faixa só, centralizada e mais baixa.
- **Lado esquerdo:**
  - água-viva luminosa no alto, pulsando devagar;
  - Doutor Siba no meio, de capelo de formatura, encostado na borda do painel;
  - Concha embaixo, sentada numa pedra lisa com corais (ramificado laranja, coral-cérebro e tufos rosa) e uma estrela-do-mar.
- **Lado direito:**
  - cardume colorido no alto (peixes amarelos, azuis e verde-água);
  - Tico no meio, virado para o painel, com o nome "Tico" em cima.
- **Saíram:** a âncora, o baú e o leque-do-mar da versão anterior, que não estão na referência.
- **Desenhos:** a água-viva, o cardume, a pedra e o capelo são desenhos SVG originais do ISCA (`assets/oceano/`) e entram no modo offline.
- **Continua igual:**
  - os balões de fala ao passar o mouse;
  - a Concha se escondendo na casca;
  - a Lumi com o selo "IA" no canto;
  - a tela sem rolagem;
  - telas estreitas e celular com a cena anterior.

## 05/12/2026 — Cena nova: painel centralizado, Concha com âncora e baú, corais, e a Lumi solta com selo "IA"

Rearranjo da cena da tela inicial seguindo uma nova imagem de referência (telas a partir de 1180px).

- **Painel centralizado:** o "Cole ou arraste" e todo o painel de Entrada ficam no meio da tela, com o mesmo espaço dos dois lados para os personagens.
- **Novas posições:**
  - Doutor Siba: no alto à esquerda, fora do painel;
  - Tico: no meio da lateral direita, virado para o painel;
  - Concha: embaixo à esquerda, ao lado de uma âncora enferrujada com algas e de um baú de tesouro aberto.
- **Corais e estrela-do-mar:** um leque-do-mar lilás e uma estrela-do-mar que balança de leve, embaixo à direita. A âncora, o baú, a estrela e o coral são desenhos SVG originais do ISCA (`assets/oceano/`) e entram no modo offline.
- **Concha se esconde na casca:** ao passar o mouse (ou tocar), ela não chacoalha mais: entra na concha, espera um pouco, sai de novo e solta o balão de fala.
- **Lumi solta:** o botão do assistente deixou de ser um círculo; agora é a própria Lumi no canto, com um selo "IA" para deixar claro que ela é a assistente. Continua abrindo o chat do mesmo jeito.
- **Telas mais estreitas e celular:** continuam com a cena anterior; a Concha e os enfeites não aparecem lá para não apertar os campos.

## 05/12/2026 — Cena com os três personagens nas bordas do painel (Siba, Tico e Concha)

Seguindo as posições e alturas de uma imagem de referência, sem a água-viva que destoava.

- **Disposição** (telas a partir de 1180px):
  - Doutor Siba: no canto de cima à esquerda, montado na borda do painel e olhando para ele;
  - Tico: embaixo à esquerda, na altura de "Onde você recebeu?";
  - Concha: embaixo à direita, ao lado do fim do "Escanear e-mail", virada para o painel.
  - Os três ficam metade fora e metade sobre a borda.
- **Tamanho:** acompanha a largura da tela, de 150 a 230px; em janelas baixas fica um pouco menor. O painel estreita um pouco quando falta espaço nas laterais, para os personagens não cobrirem os campos nem o botão da Lumi.
- **Concha também fala ao passar o mouse:** são 4 frases sobre privacidade, com balão lilás. Os balões dos três ficam ao lado de cada um, virados para o centro.
- **Telas mais estreitas e celular:** continua a cena anterior (Tico na borda de cima e Siba atrás do vidro).

## 05/12/2026 — Cena com Tico e Doutor Siba: personagens interagindo e falando ao passar o mouse

Inspirado na imagem de referência, mas só com os personagens originais do ISCA.

- **Tico:** nada por cima da borda do painel de Entrada, na frente do vidro. Tem uma sombra no vidro que encolhe quando ele sobe e bolhinhas saindo da boca.
- **Doutor Siba:** espia por trás do vidro, na lateral direita. A parte dele que fica atrás do painel aparece desfocada, como se estivesse mesmo atrás do vidro.
- **Balão ao passar o mouse:**
  - o personagem se mexe (o Tico rebola, o Siba muda de cor) e solta um balão de fala com uma dica;
  - cada vez que você volta, ele diz uma frase diferente (4 de cada);
  - o balão abre com efeito de mola e some pouco depois que o mouse sai;
  - só um fala por vez.
- **Teclado e celular:** os personagens são botões, então funcionam com Tab/Enter e com toque. No toque, o balão fica 5 segundos na tela. As falas são lidas por leitores de tela.
- **Apresentação:** o Tico se apresenta sozinho uma vez, logo depois que a página abre, para mostrar que os personagens falam.
- **No celular:** os dois ficam sentados na borda de cima do painel, um em cada canto.
- **Menos movimento:** quem pede menos movimento no sistema vê o balão sem a mola e sem as bolhas.

## 05/12/2026 — Tico e Siba nas laterais, cabeçalhos equilibrados e envio maior

- **Personagens em destaque:** em telas largas (a partir de 1680px), o Tico fica grande na lateral esquerda da entrada e o Doutor Siba na direita, cada um com o balão embaixo. Assim ficam visíveis sem cobrir o centro.
  - Em telas menores, continuam numa faixa acima da entrada.
- **Personagens mais vivos:** mais cor e brilho, com um leve halo ciano e balões brancos sólidos (antes pareciam apagados).
- **Cabeçalhos técnicos equilibrados:** ao abrir a caixa, ela fica compacta à direita. O passo a passo para achar os cabeçalhos no Gmail e no Outlook aparece à esquerda, embaixo de "Onde você recebeu?", que antes ficava vazio.
- **Área de envio maior:** ícone, título e texto maiores, com mais espaço. Em janelas baixas e no celular ela se ajusta para caber.

## 05/12/2026 — Tela inicial cabe na janela, sem rolar

- **Sem rolar:** ao abrir o site, personagens, entrada e "Escanear e-mail" aparecem de uma vez. O Corpo do e-mail estica ou encolhe conforme a altura da janela, para o Escanear ficar sempre à vista.
- **Escanear não "pula" mais:** na tela inicial o botão deixou de ser fixo no rodapé (sticky) e fica parado no fim do formulário.
- **Mais compacto:**
  - personagens e balões menores, com frases mais curtas;
  - área de envio mais baixa e menos espaço entre campos;
  - "Testar com exemplos" na mesma linha dos chips.
- **Janelas baixas** (até 820px de altura, como notebooks 1366×768): personagens ainda menores, e "Onde você recebeu?", "Cabeçalhos técnicos" e "Escanear e-mail" ficam na mesma linha.
- **Altura do menu:** é medida de verdade, porque muda quando o menu quebra em duas linhas.
- **Conferido em:** 1366×657, 1440×800 e 1876×960.
- **No celular:** nada muda, a página continua rolando normalmente.

## 05/12/2026 — Entrada em faixas horizontais e Tico + Doutor Siba falando

- **Ordem da entrada na tela inicial** (todas as faixas na horizontal):
  1. área de envio comprida;
  2. Remetente e Assunto lado a lado;
  3. Corpo do e-mail largo;
  4. exemplos;
  5. "Onde você recebeu?" e "Cabeçalhos técnicos" lado a lado;
  6. "Escanear e-mail" por último.
- **No celular:** as faixas ficam uma embaixo da outra.
- **Ícone de enviar arquivo:** o selo 3D, que destoava do resto, virou um ícone de arquivo com seta, em traço ciano com brilho. O título e a explicação ficam ao lado do ícone (também na coluna da entrada depois da análise).
- **Personagens organizados:** o Tico fica à esquerda e o Doutor Siba à direita, cada um com o próprio balão virado para o centro. O Tico convida a colar o e-mail, e o Siba explica que mostra os disfarces e que nada sai do computador.

## 04/12/2026 — Tela inicial com a entrada grande

- **Ao abrir o site:** a entrada ocupa a tela, e o painel "Pronto para analisar", que ocupava metade da tela sem função, saiu.
  - Em tela larga, a entrada fica em duas colunas: área de envio grande e exemplos à esquerda, campos à direita.
- **Tico:** continua na tela inicial, acima da entrada, com o recado de boas-vindas e as dicas (Print com Ctrl+V, .eml, texto colado, IA local).
- **Depois de analisar** (exemplo, print, .eml ou texto): aparece a tela de resultado de antes, com a entrada recolhida e as pílulas "Entrada" e "Nova". "Nova" e "Limpar" voltam para a tela inicial.
- **Sessão atual:** some da tela inicial enquanto está vazia.
- **Passo a passo:** quando o alvo de um passo não está na tela (por exemplo, "Leia o resultado" antes de qualquer análise), a Concha fica no centro em vez de apontar para o nada. O passo 4 agora diz "o resultado aparece na tela".

## 04/12/2026 — Botões "Entrada" e "Nova" no topo do resultado e passo a passo corrigido

- **Sem trilho lateral:** com a entrada recolhida, o resultado ocupa a largura toda e duas pílulas aparecem no canto do veredito, seguindo a imagem de referência:
  - "Entrada" (vidro com borda ciano) reabre a coluna de entrada;
  - "Nova" (ciano brilhante) limpa e começa outra análise.
- **Telas de 1021 a 1240px:** as pílulas ficam menores para não encostar no medidor.
- **Passo a passo corrigido:** depois de uma análise, os passos 1 a 4 (enviar print, colar texto, plataforma e Escanear) apontavam para campos escondidos, e a Concha saía do selo "100% Local" sem mostrar nada. Agora o passo a passo reabre a entrada antes de apontar.

## 04/12/2026 — Trilho da entrada redesenhado

- **Visual de gaveta:** o trilho que aparece quando a entrada é recolhida agora parece uma aba de gaveta, no mesmo vidro azul dos painéis. Tem um botão redondo com seta (»), a palavra "ENTRADA" na vertical e bolhinhas subindo.
- **Nova análise:** fica embaixo de um divisor, num círculo com "+", e o "+" gira ao passar o mouse.
- **Mais estreito:** o trilho passou de 78px para 64px, e o resultado ganhou esse espaço.

## 04/12/2026 — Resultado em tela cheia (entrada recolhível)

- **Entrada recolhida:** em tela larga, ao terminar a análise, a coluna de entrada encolhe para um trilho fino no canto esquerdo e o resultado ocupa quase toda a largura (antes ficava com metade da tela).
- **Para voltar:** o trilho tem dois botões. "Entrada" reabre a coluna com tudo o que foi colado, e "Nova" limpa e começa outra análise. Com a entrada aberta, o botão "Recolher" no topo do painel encolhe de novo.
- **No celular:** nada muda, porque lá entrada e resultado já ficam um embaixo do outro.
- **Acessibilidade:** os botões indicam se a entrada está aberta (`aria-expanded`), e a animação é desligada para quem pede menos movimento no sistema.

## 04/12/2026 — Filtros por canal na Biblioteca

- **Filtros:** acima dos cartões há botões por canal, cada um com a quantidade de golpes:
  - Todos (27)
  - E-mail (11)
  - Sites e links (9)
  - SMS e ligação (3)
  - Redes, apps e Wi-Fi (3)
  - Qualquer canal (3: golpes que usam todos os canais, como engenharia social)
- **Golpes de dois canais:** um golpe como "E-mail / Web" aparece nos dois filtros.
- **Filtro e busca juntos:** dá para combinar os dois. Um contador mostra quantos golpes estão na tela, e, quando nada aparece, um botão limpa busca e filtro.
- **Janela do exemplo:** "Anterior / Próximo golpe" percorre só os golpes filtrados.
- **No celular:** os filtros ficam numa faixa que rola para o lado.

## 04/12/2026 — Resultado na ordem de leitura e privacidade verificada no CI

Mudanças a partir de uma revisão externa do site (ChatGPT). Cada ponto foi conferido no código antes de mudar.

- **Ordem do resultado:** veredito → sinais encontrados → remetente e links → plano de ação → tipo de ataque e golpes parecidos → checklist e motor de decisão → inspeção do texto. Primeiro o que aconteceu e o que fazer; os detalhes técnicos ficam no fim.
- **Antes da primeira análise:** o bloco de resultado já ficava escondido (aparece "Pronto para analisar"), mas o HTML trazia "0%" e "BAIXO" de fábrica. Agora traz "–" e "AGUARDANDO", para nenhum leitor sem CSS, robô ou ferramenta de leitura ver um "baixo risco" que não existe.
- **CI de privacidade:**
  - A política de segurança só pode permitir conexões com a própria página e com o Ollama no próprio PC; qualquer outro destino (http ou https) faz o teste falhar.
  - O código do app não pode usar localStorage, sessionStorage, IndexedDB ou cookies.

## 04/12/2026 — Assistente sem tags HTML cruas

- **Assistente ISCA:** na resposta a "Por que deu esse resultado?", a frase sobre a IA local mostrava tags HTML na tela (`dados</code>, <code>expirou`). Os termos eram juntados com as tags antes de o texto ser protegido, então as tags viravam texto. Agora cada termo é protegido separadamente e aparece destacado.
- **Teste novo no CI:** confere que as respostas principais do assistente não mostram tags cruas.

## 03/12/2026 — Fontes recolhíveis e Detector de links mais justo com sites hospedados

- **Proteção → Fontes estudadas:** a lista vem fechada. Uma setinha ao lado do título abre as 13 fontes (deslizando) e fecha de novo.
- **Detector de links, idade do domínio:** em páginas dentro de serviços de hospedagem (github.io, netlify.app…), o ISCA mandava consultar o endereço inteiro, que a ICANN não aceita. Agora a consulta usa o domínio que tem registro (por exemplo, github.io) e o texto explica que essa data é a do serviço, não a da página.
- **Detector de links, site do próprio ISCA:** o endereço publicado do ISCA (`kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING`) é reconhecido como oficial e dá risco baixo. Outras páginas em github.io continuam recebendo o alerta de hospedagem gratuita, porque qualquer pessoa cria uma.

## 03/12/2026 — Corais da imagem de referência na Biblioteca

- **Janela do exemplo:** os corais desenhados à mão deram lugar aos corais da imagem de referência: coral laranja, coral rosa, pedras azuis e contas roxas. Eles foram recortados do fundo (`assets/oceano/coral-esq.webp` e `coral-dir.webp`) e acompanham a largura da janela, inclusive no celular.
- **Ajuste:** os corais agora encostam nas bordas da janela, sem o vão que aparecia à esquerda. O espaço abaixo do rodapé acompanha o tamanho dos corais, para eles não cobrirem o texto.

## 03/12/2026 — Biblioteca: clique direto no cartão e corais novos

- **Cartões da Biblioteca:** saiu o link "Ver exemplo explicado". Agora basta clicar no cartão: ao passar o mouse, ele sobe e brilha.
- **Aviso no topo:** um aviso com uma mãozinha animada diz "Clique em qualquer golpe para ver um exemplo de verdade, com a turma explicando o que aconteceu".
- **Corais da janela do exemplo:** foram redesenhados com volume: coral de galhos laranja, coral rosa em bolhas, pedras azuis e contas roxas. As cores estão apagadas e um pouco transparentes para não roubar a atenção.
- **Espaço no rodapé:** o rodapé da janela ganhou espaço para os corais não ficarem atrás do texto.

## 03/12/2026 — Laudo PDF mais vivo e corais na Biblioteca

- **Laudo PDF, páginas internas:** ganharam a cara da capa.
  - Cada seção abre com uma faixa azul-escura com bolhas e o número numa bolha neon.
  - Cada seção tem um personagem explicando num balão: o Doutor Siba (remetente e golpes parecidos), a Lumi (motor de decisão e plano), o Tico (sinais) e a Concha (checklist e aviso final).
- **Tabelas:** Alvo analisado, Sinais encontrados, Golpes parecidos e Checklist viraram tabelas com cabeçalho e linhas alternadas.
- **Cartões e quadros:**
  - O motor de decisão ficou num cartão, com barras arredondadas.
  - Os vetores de ataque viraram cartões.
  - Os links aparecem em cartões que mostram se há alerta.
  - O plano de ação foi dividido em quatro quadros coloridos: agora, denunciar, acessar com segurança e se você já clicou.
- **Sinais encontrados:** mais espaço entre o nível, o título e a evidência, e os pontos na cor do nível.
- **Paginação:** nenhum título de seção fica sozinho no pé da página.
- **Painel final:** quando sobra espaço, o laudo termina com a turma do ISCA lembrando: "Na dúvida, não clique."
- **Biblioteca:** as algas da janela deram lugar a corais nos cantos de baixo (galhos, leque, tubos, esponjas e uma anêmona que balança), em tons suaves para não roubar a atenção do conteúdo.

## 03/12/2026 — Janela da Biblioteca no fundo do mar

- **Biblioteca de golpes, novo visual:** a janela do exemplo ficou no tema do ISCA: água em degradê com luz vindo da superfície, bolhas subindo, algas balançando e areia no fundo.
- **Novo layout:** são quatro cartões de vidro: o exemplo, o personagem explicando, **Sinais** (com ícone de alerta) e **Como se proteger** (com ícone de escudo).
- **O personagem** flutua no canto do cartão, que ganha a cor dele (Siba azul, Tico amarelo, Concha coral, Lumi roxa).
- **Botões e exemplos:** os botões ficaram maiores, e os exemplos de e-mail, site e ligação passaram para o tema escuro, com os trechos suspeitos em destaque vermelho.
- Com "reduzir movimento" ligado, o cenário fica parado.

## 03/12/2026 — Biblioteca com exemplos explicados e velocímetro clássico renovado

- **Biblioteca de golpes:** clicar num golpe abre o exemplo em tamanho grande (e-mail, SMS, site, ligação, mensagem, rede social, Wi-Fi ou busca), com os trechos suspeitos destacados. Um personagem da turma explica num balão o que aconteceu. Dá para passar de golpe em golpe com os botões ou com as setas, e Esc fecha. São 27 exemplos, todos fictícios (marcas, nomes e endereços inventados).
- **Velocímetro:** volta o modelo clássico, agora com faixas em degradê e brilho, marcações de 5 em 5%, ponteiro prateado afinado e a ponta na cor do nível de risco. O velocímetro 3D em imagem saiu.
- **Laudo em PDF:** em risco alto (50% ou mais), a Concha aparece preocupada. No tópico 06, a semelhança com golpes conhecidos ganhou cor própria (cinza, laranja ou vermelho, conforme a semelhança) para não se confundir com o número da seção.

## 03/12/2026 — Velocímetro 3D, Concha que se esconde e bolhas vivas

- **Velocímetro 3D** no resultado: a imagem nova (vidro azul com faixas verde, amarela, laranja e vermelha) recebeu um ponteiro prateado e um número de verdade. O ponteiro e a porcentagem mudam a cada análise, e a cor do número acompanha o nível de risco.
- **Passo a passo:** a Concha sai do selo "100% Local" para explicar o site e, ao terminar, volta andando para o selo.
- **Sobre:** ao passar o mouse, a Concha entra na concha, a casa balança e ela sai de novo (a imagem foi separada em casca e corpo).
- **Detector de links — idade do domínio:** para domínios .br, a consulta do registro.br já abre preenchida. Para os outros, o ISCA diz exatamente o que digitar na ICANN (só o domínio, sem "https://" e sem o resto do link) e avisa que "domínio não existe" significa exemplo inventado ou golpe que já saiu do ar.
- **Fundo:** as quatro bolhas grandes das laterais agora balançam de leve no lugar.
- **Instalar o app:** o botão "Instalar o ISCA como app" fica sempre no menu de configurações. Se o navegador não abrir a instalação direto, ele mostra o caminho pelo menu do Edge ou do Chrome e como fixar na barra de tarefas.

## 03/12/2026 — Ícone do app e botão de enviar arquivo

- **Ícone do app instalado:** os arquivos do ícone ganharam nome novo (`isca-app-*.png`). O nome antigo era o mesmo do ícone anterior, e por isso o Windows ainda mostrava o "J" azul ao fixar o app na barra de tarefas.
- **Enviar arquivo:** a área de arrastar usa agora um botão 3D azul com seta (`assets/personagens/enviar.webp`, fundo recortado), que flutua de leve e cresce ao passar o mouse ou arrastar um arquivo.

## 03/12/2026 — Ajustes visuais no início

- **Passo a passo** volta ao amarelo (botão, destaque e balão), para se destacar do resto do menu.
- **Tico** em resolução maior e com cores mais vivas: a imagem nova tem quase o dobro de pixels e fica nítida no quadro "Pronto para analisar".
- Saíram as silhuetas de peixes (cardume) do canto superior do quadro de resultado.
- **Enviar arquivo:** o ícone da área de arrastar virou uma seta de envio dentro de um círculo azul, que sobe um pouco ao passar o mouse ou arrastar um arquivo.

## 03/12/2026 — Passo a passo com a Concha e tema claro legível

**Por quê:** quem abre o ISCA pela primeira vez não sabia por onde começar, o tema "Águas rasas" deixava o texto escuro em cima de quadros escuros e o "Treino pessoal" não se explicava.

**O que mudou**
- **Passo a passo** (botão novo no topo, ao lado de Sobre): a Concha anda pela tela até cada parte do site e explica com um balão de fala, passando por Análise, Detector de links, Biblioteca de golpes, Sobre, assistente, configurações e privacidade. O resto da tela escurece e a parte explicada fica em destaque. Teclado: setas para avançar e voltar, Esc para sair. No celular o balão fica fixo embaixo. Respeita "reduzir movimento".
- **Tema "Águas rasas":** quadros de vidro claro, para o texto ficar legível.
- **Treino pessoal:** o menu de configurações agora explica como funciona (marcar "Era golpe" ou "Era legítimo", e exportar para guardar).
- Início: saiu o desenho de recife de dentro do quadro "Pronto para analisar".
- Personagens: sem o fundo branco no monóculo do Doutor Siba e sem a sombra/areia embaixo da Concha.

## 03/12/2026 — A turma do ISCA e o novo logo

**Por quê:** deixar o detector mais acolhedor para quem não é da área de segurança, sem tirar o foco do resultado. Os personagens foram aprovados em três rodadas de protótipo antes de entrar no site.

**O que mudou**
- **Novo logo** (escudo azul com anzol e peixinho) no topo do site, no ícone da aba do navegador (favicon) e no ícone do app instalado.
- **Personagens originais** em todas as telas:
  - *Início:* Tico no centro com o balão ao lado; Doutor Siba no canto do quadro, saindo de cena quando você começa a colar ou digitar o e-mail.
  - *Análise:* medidor "chance de phishing" maior e em destaque, com tudo centralizado e os botões numa linha só; logo abaixo, o recado do Tico, que muda conforme o resultado.
  - *Detector de links:* Doutor Siba antes da análise ("Todo link usa uma máscara") e, depois, comentando o link ao lado do formulário. Medidor centralizado.
  - *Biblioteca de golpes:* apresentada pelo Doutor Siba.
  - *Sobre:* cartões "Conheça a turma".
  - *Topo:* Concha no selo "100% Local".
  - *Chat:* Lumi no botão (ao passar o mouse ela se apresenta como assistente local), no cabeçalho e nas respostas.
- **Animações:** cada personagem fica se movendo devagar e tem o seu próprio movimento ao passar o mouse. Quem ativa "reduzir movimento" no sistema vê os personagens parados.
- **Laudo PDF personalizado:** logo novo na capa, recado do Tico, Doutor Siba, Concha e Lumi nos quadros do resumo e nas seções 06, 08 e 10. As imagens são reduzidas para o PDF continuar leve.
- **Modo offline:** as imagens novas entram no cache do app (service worker `isca-v13`).

**O que não mudou:** o motor de detecção, a precisão medida e a privacidade. Nada é enviado nem salvo; as imagens são arquivos do próprio site.
