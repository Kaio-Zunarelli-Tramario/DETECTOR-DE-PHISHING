# Extensão ISCA para Gmail e Outlook

Mostra no canto da tela a chance de phishing do e-mail que você abriu no **Gmail** ou no **Outlook na web**.
Usa o mesmo motor do site e roda **só no seu computador**: a extensão não pede nenhuma permissão, não faz
nenhuma requisição de rede e não guarda nada.

## Instalar (Chrome, Edge, Brave)
**Pelo site (mais fácil):** abra o ISCA, clique na engrenagem (Configurações) → **Baixar e instalar**. O site baixa
`isca-extensao.zip` e mostra os passos, com o endereço certo para o seu navegador e um botão para copiá-lo.
Por segurança, nenhum navegador deixa um site instalar extensões sozinho; por isso os passos abaixo são manuais.

**Pelo GitHub:**
1. Baixe o projeto: no GitHub, botão **Code → Download ZIP**, e descompacte.
2. Abra `chrome://extensions` (no Edge: `edge://extensions`).
3. Ligue o **Modo do desenvolvedor** (canto superior direito).
4. Clique em **Carregar sem compactação** e escolha a pasta `extensao` deste projeto.
5. Abra o Gmail ou o Outlook: o botão **ISCA** aparece no canto inferior direito.

## Usar
- Ao abrir um e-mail, o botão já mostra a % (ex.: `ISCA · ALTO 72%`).
- Clique no botão (ou `Alt+Shift+I`) para ver o resumo, os sinais, o destino real dos links e o que a instituição diz oficialmente.
- Se o seu provedor mudar o layout e o e-mail não for encontrado, **selecione o texto do e-mail** e clique em “Analisar texto selecionado”.
- **Conferir link:** no painel, aba **Conferir link**. Copie um link (botão direito → Copiar endereço do link), cole e clique em **Analisar link**. Mostra a % de risco e o item por item, igual ao Detector de links do site, sem abrir o link e sem enviar nada.
- A extensão desembrulha os links reescritos pelo Gmail (`google.com/url?q=`) e pelo Outlook (SafeLinks), então mostra para onde o link vai de verdade.

## Atualizar
Baixe o .zip de novo pelo site (ou rode `python tools/montar-extensao.py`, que copia o motor atualizado para `extensao/isca/`
e refaz o .zip), troque a pasta e clique em **Recarregar** na página de extensões. A verificação automática do GitHub falha se o
.zip publicado ficar diferente da extensão.
