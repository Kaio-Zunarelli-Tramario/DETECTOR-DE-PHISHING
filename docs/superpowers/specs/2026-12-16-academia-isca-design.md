# Academia ISCA: design

## Por quê
O ISCA serve dois públicos: quem quer saber "posso clicar?" e quem quer aprender. Hoje o aprendizado é passivo (Biblioteca) ou curto (Treine o olho, 14 casos). O usuário quer uma parte de **educação**, ao estilo de uma "academy": uma trilha interativa tipo laboratório (inspirada em Hack The Box), que termina com um certificado do ISCA comprovando que a pessoa cumpriu a trilha.

## Objetivos
- Uma aba nova no topo, **Academia**, separada da Análise e da Biblioteca. O "Treine o olho" continua como está.
- A pessoa digita o **nome** ao começar. Ele só aparece no certificado e **nunca é salvo** (nem localStorage, nem rede).
- **3 módulos**, seguindo as categorias da Biblioteca de golpes:
  1. **E-mail**: uma caixa de entrada fictícia na tela.
  2. **SMS e ligação**: a tela de um celular com SMS/WhatsApp e o roteiro de uma ligação.
  3. **Redes, apps e Wi-Fi**: lista de redes Wi-Fi, pedido de permissão de app, perfil ou anúncio falso em rede social.
- **4 atividades por módulo** (12 por tentativa), todas interativas. Nada de uma lista de perguntas de múltipla escolha soltas. Tipos de atividade:
  - **Grifar**: clicar nos trechos suspeitos do e-mail ou da mensagem. A nota é por acerto: trechos suspeitos marcados contam, trechos inocentes marcados descontam.
  - **Inspecionar**: passar o mouse ou tocar no link para ver o destino real, abrir "ver cabeçalho", e depois responder o que a inspeção mostrou.
  - **Decidir**: escolher a melhor ação dentro do cenário (o que responder, o que fazer agora).
  - **Ordenar**: colocar os passos de reação na ordem certa (por exemplo, depois de ter clicado).
- **Nada de decorar**: cada atividade tem um **banco de variantes** (pelo menos 3 por posição, ou seja, pelo menos 36 no total). Cada tentativa sorteia uma variante por posição, embaralha opções, trechos e passos, e evita repetir as variantes da tentativa anterior enquanto houver alternativas.
- **Nota**: porcentagem de pontos. **70% ou mais** libera o certificado. Abaixo disso, a tela mostra o que foi errado e por quê, e oferece "Tentar de novo" com casos novos.
- **Certificado em imagem PNG**, no estilo visual do laudo (mesmas cores, marca, tipografia e ar de documento). Traz:
  - nome;
  - data e hora de conclusão;
  - porcentagem;
  - os 3 módulos com a nota de cada um;
  - um código de conferência (hash curto do nome, data e nota);
  - a frase "Certificado do ISCA: comprova a conclusão da trilha Academia ISCA. Não é certificação profissional de nenhuma empresa ou instituição."
- Feedback depois de cada atividade: o que estava certo, por quê, e a dica para a vida real, no tom da turma (Tico, Doutor Siba, Lumi).

## Não-objetivos
- Sem contas, sem servidor, sem ranking, sem guardar progresso entre visitas.
- Sem certificação "oficial" e sem assinatura digital verificável online.
- A extensão não muda.

## Anti-objetivos (seria fracasso mesmo funcionando)
- Ensinar errado, por exemplo "autenticação passou = seguro" ou "anexo de conhecido é sempre ok".
- Dar para passar sem aprender, chutando ou repetindo as mesmas respostas.
- Usar marcas, pessoas ou textos reais copiados. Todos os casos são originais e fictícios, com domínios `.example`. Marcas aparecem só como nomes genéricos.
- Ficar inacessível: tudo precisa funcionar só com teclado, ter leitor de tela com nome e estado, e não depender só de cor.

## Restrições
- JS puro, sem build, no mesmo padrão de `js/treino-olho.js` e `js/biblioteca.js`. Escape com `esc()`.
- Dois temas: escuro e `html[data-theme="light"]`.
- O `sw.js` lista os arquivos novos e tem a versão aumentada.
- O motor (`js/engine.js`) não muda. As métricas e o snapshot continuam iguais.
- Português simples e original.
- CHANGELOG e README atualizados.

## Abordagem
O conteúdo fica em arquivos de dados, um por módulo (`js/academia-email.js`, `js/academia-celular.js`, `js/academia-redes.js`), e um motor de trilha em `js/academia.js` sorteia, apresenta, pontua e mostra o resultado. O certificado fica em `js/academia-certificado.js` e é desenhado em `<canvas>`, depois baixado como PNG. A interface usa simulacros visuais (caixa de entrada, celular, lista de Wi-Fi) em HTML/CSS, sem imagens externas.

Alternativas descartadas:
- **Reaproveitar o "Treine o olho":** ele é de classificação rápida, e misturar quebraria a experiência que o usuário quer manter.
- **Certificado em PDF:** o usuário pediu imagem. O PDF fica como ideia futura.

## Fica a critério do construtor
O layout exato dos simulacros, o texto de cada variante, a escala de pontos dentro de cada atividade e a animação do resultado.
