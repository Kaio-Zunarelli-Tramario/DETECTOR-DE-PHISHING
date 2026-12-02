# Extensão ISCA para Gmail e Outlook

Mostra no canto da tela a chance de phishing do e-mail que você abriu no **Gmail** ou no **Outlook na web**.
Usa o mesmo motor do site e roda **só no seu computador**: a extensão não pede nenhuma permissão, não faz
nenhuma requisição de rede e não guarda nada.

## Instalar (Chrome, Edge, Brave)
1. Baixe o projeto: no GitHub, botão **Code → Download ZIP**, e descompacte.
2. Abra `chrome://extensions` (no Edge: `edge://extensions`).
3. Ligue o **Modo do desenvolvedor** (canto superior direito).
4. Clique em **Carregar sem compactação** e escolha a pasta `extensao` deste projeto.
5. Abra o Gmail ou o Outlook: o botão **ISCA** aparece no canto inferior direito.

## Usar
- Ao abrir um e-mail, o botão já mostra a % (ex.: `ISCA · ALTO 72%`).
- Clique no botão (ou `Alt+Shift+I`) para ver o resumo, os sinais, o destino real dos links e o que a instituição diz oficialmente.
- Se o seu provedor mudar o layout e o e-mail não for encontrado, **selecione o texto do e-mail** e clique em “Analisar texto selecionado”.
- A extensão desembrulha os links reescritos pelo Gmail (`google.com/url?q=`) e pelo Outlook (SafeLinks), então mostra para onde o link vai de verdade.

## Atualizar
Depois de baixar uma versão nova do projeto, rode `python tools/montar-extensao.py` (copia o motor atualizado para `extensao/isca/`)
e clique em **Recarregar** na página de extensões.
