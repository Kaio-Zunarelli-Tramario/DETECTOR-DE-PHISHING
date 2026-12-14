# Cabeçalho, fraude de pagamento e "Você interagiu?": design

Data: 2026-12-14 · Status: aprovado pelo dono do projeto na conversa

## Intenção

O ISCA é uma plataforma completa contra phishing por e-mail para dois públicos ao mesmo
tempo: quem só quer saber "posso clicar?" e quem quer aprender a reconhecer golpes. Esta
rodada incorpora o conteúdo de um guia de SOC (nível 1) sobre e-mail e phishing,
reescrito em linguagem própria, sem copiar textos nem os e-mails de exemplo do guia.
A extensão continua simples: a porcentagem no e-mail e o aviso ao passar o mouse no link.

## Objetivos

1. Detectar o que hoje escapa ou pontua mal:
   - troca de dados bancários / "nossa conta mudou" (fraude de pagamento);
   - conversa sequestrada: "RE:"/"ENC:" vindo de domínio quase igual a um remetente
     conhecido (perfil de confiáveis do Treino) ou citado no próprio texto;
   - DMARC sem alinhamento (domínio que passou ≠ domínio do From);
   - DMARC/SPF falhando quando o From usa o mesmo domínio do destinatário (falsificação
     do próprio domínio);
   - nome de exibição com cargo/área de autoridade ("Diretor", "Suporte TI", "RH") vindo
     de fora;
   - Reply-To para provedor gratuito (peso maior que Reply-To comum);
   - e-mail ou login da vítima dentro do link (`?e=`, `?u=`, `%40`);
   - "@" no endereço do link com peso alto (hoje 62% sozinho);
   - anexo .htm/.html, ZIP com senha no corpo, ISO/IMG/VHD, LNK, pedido de "habilitar
     conteúdo" (reforçar onde já existe);
   - golpe de consentimento (autorizar app a ler o e-mail) e "ligue para o suporte"
     (reforçar);
   - extorsão citando senha antiga.
2. Reconhecer simulação de phishing da empresa (cabeçalhos `X-*Simula*`, `X-PHISHTEST`,
   plataformas de conscientização conhecidas): mostrar "Parece um teste de
   conscientização da sua empresa", sem baixar a nota do golpe.
3. Reduzir alarme falso: frases tranquilizadoras ("dados bancários são os mesmos do
   cadastro") não contam como pedido de dados; `List-Unsubscribe` + DMARC alinhado +
   histórico conta a favor de newsletter.
4. Análise técnica detalhada (já existe, recolhida): bloco "Lendo o cabeçalho" com tabela
   From / Return-Path / Reply-To / Message-ID (bate ✓ / não bate ⚠), caminho da mensagem
   pelas linhas Received (de baixo para cima, destacando quem entregou), resultado de
   SPF/DKIM/DMARC com alinhamento e uma linha sobre o que cada um prova e não prova.
5. Plano de ação: aba "Já cliquei" vira a pergunta "Você interagiu?" com opções
   (só abri o e-mail · cliquei no link · digitei senha/código · abri o anexo · paguei ou
   mandei dados bancários · liguei para o número). Cada opção mostra passos próprios.
6. Conteúdo: Biblioteca ganha os tipos que faltam (sequestro de conversa, consentimento
   OAuth, troca de conta de fornecedor, desvio de salário, simulação), uma seção "o que
   SPF/DKIM/DMARC provam", "leia o link da direita para a esquerda" e "falsos positivos
   comuns". Lumi e o laudo PDF passam a usar os sinais novos.
7. Extensão: recebe o motor atualizado (cópia via `tools/montar-extensao.py`); no painel,
   o selo "Parece simulação" quando for o caso. Sem novas telas.

## Não-objetivos

- Consultas KQL/SPL/Elastic, rastreamento de campanha, remoção em massa: trabalho de SOC,
  não de quem recebe o e-mail.
- Qualquer consulta online por análise (WHOIS, DNS, reputação): o ISCA continua 100% local.
  "Domínio novo" só quando a informação já vier no texto/cabeçalho (ex.: veredito do
  gateway).

## Anti-objetivos

- Subir alarme falso em e-mail legítimo de banco, escola, fornecedor ou newsletter.
- Mexer nos conjuntos cegos (`tests/casos-cegos*.js`) ou ajustar pesos olhando para eles.
- Publicar no repositório dados pessoais de e-mails reais ou texto copiado do guia.

## Restrições

- Métricas atuais (2026-12-14): `casos-teste` 0 FP / 0 golpes perdidos em ≥50%;
  `casos-dificeis` 0/0 em ≥50%; `casos-cegos` 100% em ≥25%. Nenhuma pode piorar.
- `node tests/ci.js` precisa passar (inclui "código que lê o e-mail não acessa a rede" e
  zip da extensão atualizado).
- Documentar em CHANGELOG, README e extensao/LEIA-ME.

## Abordagens consideradas

1. **Área avançada dentro da análise (escolhida).** Detecção melhor e explicação simples
   para todos; leitura de cabeçalho dentro da "Análise técnica detalhada", recolhida.
   Atende quem só quer a resposta e quem quer aprender, sem poluir a tela principal.
2. **Só público geral.** Apenas detecção e textos simples. Mais rápido, mas desperdiça a
   parte didática que o dono quer.
3. **Modo analista separado (aba própria com IOCs/consultas).** Serve SOC, mas foge do
   público do ISCA e duplica telas.

## O que fica a cargo de quem implementa

- Pesos exatos dos sinais novos (validar nos conjuntos de teste e difíceis, nunca nos
  cegos).
- Lista de cabeçalhos de simulação e de cargos de autoridade.
- Casos de teste novos, escritos do zero com domínios `.example`.
