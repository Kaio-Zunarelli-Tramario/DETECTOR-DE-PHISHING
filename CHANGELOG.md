# Mudanças do ISCA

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
