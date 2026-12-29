# Extensão ISCA para Gmail e Outlook

Mostra no canto da tela a chance de phishing do e-mail que você abriu no **Gmail** ou no **Outlook na web**.
Usa o mesmo motor do site e a análise roda **só no seu computador**: nada do e-mail (texto, remetente, links) é enviado.

**Tudo o que sai do seu computador pela extensão** (não há mais nada além disto):

| Para onde | Quando | O que vai |
|---|---|---|
| `raw.githubusercontent.com` (lista pública de golpes, OpenPhish) | **Sozinho**: ao instalar, uma vez por dia e ao abrir o navegador, se a lista tiver mais de 24 h | Nada seu. É só um download; a conferência dos links é feita aqui |
| `rdap.registro.br` (domínios `.br`) ou `rdap.org` (os demais) | Só quando você clica em **Consultar idade de …** | O nome do domínio (ex.: `golpe.xyz`). O `rdap.org` repassa a pergunta ao registro responsável |
| `s0.wp.com` (WordPress mShots, foto da página) | Só quando você pede a prévia e confirma na aba que abre | O endereço `https://site/caminho`, sem usuário e senha, porta, `?` nem `#`. Se o caminho parecer ter e-mail, CPF, CNPJ ou código, vai só o site. Se o próprio nome do site tiver um número assim, nada é enviado |
| `browserling.com` (navegador isolado) | Só quando você clica em **Quero clicar nos botões** e confirma | O mesmo endereço da linha de cima |

Como em qualquer acesso à internet, esses serviços veem o endereço IP da sua conexão. O texto, o assunto e o remetente do
e-mail nunca saem. Endereços da rede da sua casa ou empresa (`192.168…`, `localhost`) não vão para a prévia.

**O que fica guardado neste navegador:**
- a lista de golpes e a preferência de aviso;
- a idade dos domínios que você consultou, apagada em até 48 horas (com o navegador fechado, assim que ele abrir de novo; se o relógio do computador estava adiantado, na limpeza seguinte);
- o seu treino, se você clicar em “Era golpe” ou “Era legítimo”: o texto e o assunto do e-mail, com e-mails, telefones, CPFs,
  CNPJs, RGs, cartões e números longos trocados por marcas. **Nomes de pessoas, endereços e senhas escritas em palavras continuam no texto.** O arquivo exportado leva a mesma coisa.

**Permissões pedidas:** `storage` (guardar o que está na lista acima), `alarms` (a tarefa diária) e acesso a
`raw.githubusercontent.com/openphish`, `rdap.registro.br` e `rdap.org`.

## Instalar (Chrome, Edge, Brave)
**Pelo site (mais fácil):** abra o ISCA, clique na engrenagem (Configurações) → **Baixar e instalar**. O site baixa
`isca-extensao.zip` e mostra os passos, com o endereço certo para o seu navegador e um botão para copiá-lo.
Por segurança, nenhum navegador deixa um site instalar extensões sozinho; por isso os passos abaixo são manuais.

**Pelo GitHub:**
1. Baixe o projeto: no GitHub, botão **Code → Download ZIP**, e descompacte.
2. Abra `chrome://extensions` (no Edge: `edge://extensions`).
3. Ligue o **Modo do desenvolvedor** (no Chrome, canto superior direito; no Edge, embaixo à esquerda).
4. Clique em **Carregar sem compactação** (no Edge: **Carregar sem pacote**) e escolha a pasta `extensao` deste projeto.
5. Abra o Gmail ou o Outlook: o botão **ISCA** aparece no canto inferior direito.

## Usar
- Ao abrir um e-mail, o botão já mostra a % (ex.: `ISCA · ALTO 72%`).
- Um **?** ao lado da nota avisa que uma parte não foi lida (e-mail cortado pelo Gmail, conteúdo só em imagem ou anexo, nada escrito,
  links demais, remetente não confirmado). O painel diz o que faltou. Nesse caso, nota baixa não quer dizer que é seguro.
- **Outlook:** quem envia escolhe o próprio nome, e ele pode imitar um endereço. Se aparecem dois endereços diferentes perto do nome, o ISCA não confia em nenhum e avisa. Se o Outlook mostrar só o nome falso, sem o endereço verdadeiro em lugar nenhum, a extensão não tem como perceber: passe o mouse no nome e confira.
- Anexos não são abertos nem lidos; o painel avisa quando há um.
- Conversa com várias mensagens abertas: o ISCA lê até 5 e mostra a pior nota, dizendo de quem é a mensagem.
- Se algo der errado, ou se o texto não carregar, o botão mostra **Não deu para analisar**, sem número. Trate como suspeito.
- Clique no botão (ou `Alt+Shift+I`) para ver o resumo, os sinais, o destino real dos links e o que a instituição diz oficialmente. Para fechar, use o **×** ou a tecla **Esc**.
- **Anúncio do Gmail** (aba Promoções): o painel mostra “Anúncio do Gmail”, quem anuncia e o site, e dá a nota. Se o Gmail não deixar ler o conteúdo, aparece **Não deu para conferir**, sem nota tranquila.
- **Selo azul** do Gmail: aparece como “Remetente verificado” e baixa a nota quando o e-mail não pede senha, código nem pagamento. Se pedir algo assim, ou levar para site desconhecido, o selo ajuda bem menos: conta verdadeira também pode ser invadida.
- Se o seu provedor mudar o layout e o e-mail não for encontrado, **selecione o texto do e-mail** e clique em “Analisar texto selecionado”.
- **Conferir link:** no painel, aba **Conferir link**.
  - Os links do e-mail aberto aparecem listados, com o texto do botão e o site para onde vão: até 8, os de maior risco primeiro. É só clicar; **Voltar aos links** volta para a lista. Também dá para colar um link ou a mensagem inteira: o ISCA acha os links e mostra o de maior risco. O **×** apaga o link, e ao abrir outro e-mail ele é apagado sozinho.
  - Mostra a % de risco e os itens separados em **Alertas**, **Não deu para confirmar** e **Verificações aprovadas**, sem abrir o link.
  - Compara o link com:
    - o remetente;
    - o texto do botão;
    - o texto em volta (pressão, pedido de senha ou Pix);
    - a lista pública de golpes.
  - Também detecta links escondidos e links `javascript:`/`data:`.
  - Quando o link repassa para outro endereço, mostra o **Destino final**.
- **% ao passar o mouse (opcional):** marque “Mostrar a nota de cada link quando eu passar o mouse” na aba Conferir link. Cada link do e-mail mostra a % em cima dele, na cor do risco; os arriscados dizem o motivo. Fica desligado até você ligar.
- **Treino pessoal:** no painel do e-mail, “Era golpe” bloqueia o remetente e os links com sinal forte de golpe (nunca sites conhecidos); “Era legítimo” põe o remetente na lista de confiança, a não ser que ele imite uma marca. **Desfazer** volta o treino como estava. Fica guardado neste navegador. Em **Mais opções**: **Exportar/Importar** usa o mesmo arquivo do site (até 1 MB, 500 exemplos e 500 endereços por lista).
- A extensão desembrulha os links reescritos pelo Gmail (`google.com/url?q=`), pelo Outlook (SafeLinks) e por outros filtros de e-mail (Proofpoint, Barracuda, Sophos, Cisco, Facebook, LinkedIn), então o veredito (inclusive ao passar o mouse) é o do destino real. A nota explicando o desembrulho aparece só na aba Conferir link, ao colar um link embrulhado. Mimecast, `t.co` e `lnkd.in` não dá para desembrulhar sem abrir o link: o veredito diz "destino não verificável", nunca "parece seguro".
- **Selo de teste de conscientização: hoje não aparece na extensão.** A extensão não consegue ler o cabeçalho técnico (o Gmail e o Outlook não o entregam às extensões), e o selo depende dele. No site, com o cabeçalho colado, o selo aparece quando há a marca de uma ferramenta de teste e o remetente passou na autenticação. Mesmo com o selo, trate como golpe: não clique e denuncie pelo botão de phishing.
- **Golpes de 2026 (mesmo motor, v146):** falsa central (Pix de segurança), taxa falsa de programa do governo, ClickFix (Windows+R e colar comando), ordens escondidas para a IA que resume e-mails e cura milagrosa com médico ou famoso.
- **Golpes novos (mesmo motor):** troca de conta de fornecedor, conversa sequestrada, ZIP com senha, pedido de "permitir acesso" (OAuth), extorsão com senha e falsificação do próprio domínio. A tela "Lendo o cabeçalho" e a biblioteca ficam no site.

## Atualizar
Baixe o .zip de novo pelo site (ou rode `python tools/montar-extensao.py`, que copia o motor atualizado para `extensao/isca/`
e refaz o .zip), troque a pasta e clique em **Recarregar** na página de extensões. A verificação automática do GitHub falha se o
.zip publicado ficar diferente da extensão.

Nota (24/12/2026, versão 1.8.2): endereços como `google.zip` não passam mais por Google, a idade do domínio só vale se a resposta for sobre o domínio perguntado, e nomes de remetente gigantes não travam a página.

Nota (26/12/2026, versão 1.8.4): os links ganham as conferências novas do site: “gov” falso, apelido de banco, login verdadeiro usado como ponte, código para conectar outro aparelho e link que abre aplicativo.

Nota (28/12/2026, versão 1.8.7): reconhece quem cobra para devolver um bicho ou objeto perdido, pede o código que vai chegar, quer filmar o seu rosto para entregar presente, diz que o pagamento da sua venda está preso, manda buscar joias ou cobra para furar fila. Avisos de documento para levar e de celular quebrado dão menos alarme falso. Também lê golpe disfarçado com letra trocada, emoji no meio da palavra ou texto quase invisível, e deixa propaganda comum de loja em risco baixo. A parte recolhida do e-mail é lida quando você abre. O painel fecha com Esc, funciona melhor só com o teclado, cabe em tela estreita e tem links mais legíveis.

Nota (26/12/2026, versão 1.8.6): mesmo motor da versão 155 do site. Reconhece melhor o pedágio falso e a tarefa paga, e promoção de loja com frete grátis não conta mais como cobrança de taxa.

Nota (26/12/2026, versão 1.8.5): mesmo motor da versão 154 do site. Avisos de verdade de marcas (código de acesso, novo login, recibo, reserva) dão menos alarme falso, e há sinais novos para quem pede código, tela ou códigos de reserva.

Nota (26/12/2026, versão 1.8.3): avisos comuns de serviços brasileiros (governo, Jusbrasil, Serasa, bancos, contas e lojas) recebem notas mais baixas. Golpes com o mesmo assunto continuam sendo apontados.

Nota (24/12/2026, versão 1.8.1): link que imita o redirecionador do Google é julgado pelo site verdadeiro, remetente com dois endereços no Outlook vira “não confirmado”, e-mail só com imagem, fundo ou anexo é avisado, e e-mails com muitos links abrem mais rápido.

Nota (23/12/2026, versão 1.8.0): reforço de segurança. O remetente e o selo só saem do cabeçalho, a nota de um e-mail não aparece em outro, texto invisível não conta, a conversa inteira aberta é lida e o que não deu para ler é avisado.

Nota (23/12/2026, versão 1.7.0): motor novo do site (disfarces de texto desfeitos, IA que compara pedaços de palavras, “roteiro de golpe” e golpes novos de 2026). As consultas de idade de domínio são apagadas sozinhas.

Nota (19/12/2026, versão 1.5.8): medidor do detector de links em arco contínuo.
Nota (19/12/2026, versão 1.6.1): reconhece o falso motoboy que vai “buscar o cartão” e o falso advogado com número novo; base com mais golpes frequentes.

Nota (19/12/2026, versão 1.6.0): reconhece golpes feitos com IA (voz clonada que “não pode atender”, robô de investimento com IA, chamada de vídeo para pagamento, assistente virtual pedindo senha).
Nota (19/12/2026, versão 1.5.9): mais exemplos de golpe no treino (acordo de dívida, consórcio, aluguel de temporada, ingresso, boleto trocado).

Nota (19/12/2026, versão 1.5.7): detector de links atualizado junto com o site.

Nota (19/12/2026, versão 1.5.6): motor com as amostras e regras dos golpes de fim de ano (Pix na conta de “um amigo”, sinal de casa de praia, código do WhatsApp “por engano”).

Nota (19/12/2026, versão 1.5.5): zoom da prévia com botão X (Esc e clique fora também fecham) e aviso do limite grátis do navegador isolado.

Nota (18/12/2026, versão 1.5.4): detector de links com IP escondido no nome e pagamento no nome, igual ao site.

Nota (18/12/2026, versão 1.5.3): emergência familiar, sinal por Pix e avisos só no app, iguais ao site.

Nota (18/12/2026, versão 1.5.2): análise e detector de links iguais aos do site (maquininha, boleto que mudou de banco, falso .br, DNS dinâmico, formulários).

Nota (18/12/2026, versão 1.5.0): a prévia do link ficou navegável: computador ou celular, outra página do mesmo site, ampliar, e “Quero clicar nos botões”, que abre o site no navegador isolado do Browserling depois de um segundo aviso (vai só o endereço; não digite dados lá). A análise ganhou os sinais de dinheiro fora da realidade e as checagens novas de link do site.

Nota (18/12/2026, versão 1.4.0): a extensão usa a base nova da IA (951 amostras) e o detector de links novo. A aba **Conferir link** mostra **para onde o link leva** (cada parada até o destino) e tem o botão **Ver a página sem abrir**, que abre uma aba da própria extensão. Lá você confirma antes, e só então o endereço do site (sem o que vem depois do "?" e do "#") vai para o WordPress mShots, que fotografa a página no servidor dele. Nada do e-mail é enviado.

Nota (17/12/2026): o motor da extensão pega mais golpes novos (falso advogado, vaga que cobra kit, “me passe o código”, sites falsos de IPTU/IPVA e imitações como “ltau”), e SMS vindo de número de telefone pesa menos. Baixe o .zip de novo para atualizar.

Nota (14/12/2026): o motor da extensão agora também devolve os passos de "Você interagiu?" (só abri, cliquei, senha, anexo, paguei, liguei); a tela com os seis botões fica no site.
