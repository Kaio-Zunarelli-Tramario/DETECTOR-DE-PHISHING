# Extensão ISCA para Gmail e Outlook

Mostra no canto da tela a chance de phishing do e-mail que você abriu no **Gmail** ou no **Outlook na web**.
Usa o mesmo motor do site e a análise roda **só no seu computador**: nada do e-mail (texto, remetente, links) é enviado.

**O que usa a internet, e só isso:**
- **Lista pública de golpes (OpenPhish):**
  - É baixada uma vez por dia e guardada na extensão.
  - A conferência dos links é feita no computador. Nenhum link seu sai daqui.
- **Idade do domínio:**
  - Só é consultada quando você clica em **Consultar idade de …** na aba Conferir link.
  - Vai apenas o nome do domínio (ex.: `golpe.xyz`) para `rdap.registro.br` (domínios `.br`) ou `rdap.org` (os demais), sem cookies.
  - O resultado fica guardado por 24 h.

**Permissões pedidas:**
- `storage`: guardar, só neste navegador, a lista de golpes, a preferência de aviso, a idade dos domínios consultados (apagada depois de 24 h) e os exemplos que você marcar no treino pessoal.
- `alarms`: atualizar a lista a cada 24 h.
- acesso a esses três endereços.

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
- Clique no botão (ou `Alt+Shift+I`) para ver o resumo, os sinais, o destino real dos links e o que a instituição diz oficialmente.
- Se o seu provedor mudar o layout e o e-mail não for encontrado, **selecione o texto do e-mail** e clique em “Analisar texto selecionado”.
- **Conferir link:** no painel, aba **Conferir link**.
  - Os links do e-mail aberto aparecem listados, com o texto do botão e o destino real; é só clicar. Também dá para colar qualquer link. O **×** apaga o link, e ao abrir outro e-mail ele é apagado sozinho.
  - Mostra a % de risco e os itens separados em **Alertas**, **Notas** e **Verificações aprovadas**, sem abrir o link.
  - Compara o link com:
    - o remetente;
    - o texto do botão;
    - o texto em volta (pressão, pedido de senha ou Pix);
    - a lista pública de golpes.
  - Também detecta links escondidos e links `javascript:`/`data:`.
  - Quando o link repassa para outro endereço, mostra o **Destino final**.
- **% ao passar o mouse (opcional):** marque “Mostrar a % de cada link quando eu passar o mouse” na aba Conferir link. Cada link do e-mail mostra a % em cima dele, na cor do risco; os arriscados dizem o motivo. Fica desligado até você ligar.
- **Treino pessoal:** no painel do e-mail, “Era golpe” bloqueia o remetente e os sites dos links; “Era legítimo” põe o remetente na lista de confiança. Fica guardado neste navegador. **Exportar/Importar** usa o mesmo arquivo do site.
- A extensão desembrulha os links reescritos pelo Gmail (`google.com/url?q=`), pelo Outlook (SafeLinks) e por outros filtros de e-mail (Proofpoint, Barracuda, Sophos, Cisco, Facebook, LinkedIn), então o veredito (inclusive ao passar o mouse) é o do destino real. A nota explicando o desembrulho aparece só na aba Conferir link, ao colar um link embrulhado. Mimecast, `t.co` e `lnkd.in` não dá para desembrulhar sem abrir o link: o veredito diz "destino não verificável", nunca "parece seguro".
- **Selo de teste de conscientização: hoje não aparece na extensão.** A extensão não consegue ler o cabeçalho técnico (o Gmail e o Outlook não o entregam às extensões), e o selo depende dele. No site, com o cabeçalho colado, o selo aparece quando há a marca de uma ferramenta de teste e o remetente passou na autenticação. Mesmo com o selo, trate como golpe: não clique e denuncie pelo botão de phishing.
- **Golpes de 2026 (mesmo motor, v146):** falsa central (Pix de segurança), taxa falsa de programa do governo, ClickFix (Windows+R e colar comando), ordens escondidas para a IA que resume e-mails e cura milagrosa com médico ou famoso.
- **Golpes novos (mesmo motor):** troca de conta de fornecedor, conversa sequestrada, ZIP com senha, pedido de "permitir acesso" (OAuth), extorsão com senha e falsificação do próprio domínio. A tela "Lendo o cabeçalho" e a biblioteca ficam no site.

## Atualizar
Baixe o .zip de novo pelo site (ou rode `python tools/montar-extensao.py`, que copia o motor atualizado para `extensao/isca/`
e refaz o .zip), troque a pasta e clique em **Recarregar** na página de extensões. A verificação automática do GitHub falha se o
.zip publicado ficar diferente da extensão.

Nota (23/12/2026, versão 1.7.0): motor novo do site (disfarces de texto desfeitos, IA que compara pedaços de palavras, “roteiro de golpe” e golpes novos de 2026). As consultas de idade de domínio são apagadas depois de 24 horas.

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
