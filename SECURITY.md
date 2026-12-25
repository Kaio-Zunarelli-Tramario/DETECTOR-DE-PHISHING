# Segurança do ISCA

Este documento é para quem vai avaliar o ISCA antes de recomendar: o que ele protege, o que ele não protege e como conferir cada afirmação.

## Avisar uma falha

Achou um problema de segurança? Use **Security → Report a vulnerability** no GitHub, se o botão aparecer. Se não aparecer, abra uma issue dizendo só que encontrou uma falha, **sem os detalhes**, e combinamos como receber o resto. Um golpe que passou não é falha de segurança: use o botão **Erro** nas Configurações.

## O que o ISCA garante, e como conferir

| Afirmação | Como conferir |
|---|---|
| A mensagem analisada não sai do computador | Abra as Ferramentas do desenvolvedor, aba Rede, e analise um e-mail. A CSP do `index.html` limita `connect-src` à própria página e ao Ollama local |
| Nada fica salvo no site | `node tests/ci.js` procura localStorage, sessionStorage, IndexedDB e cookies no código |
| A página não roda script solto nem `eval` | `script-src` sem `unsafe-inline` e sem `unsafe-eval`. Só `wasm-unsafe-eval`, que o leitor de imagens precisa |
| As bibliotecas de terceiros não foram trocadas | `vendor/CHECKSUMS.sha384`, conferido a cada envio |
| A extensão pede o mínimo | Permissões `storage` e `alarms`, mais 3 endereços públicos. O código que lê o e-mail não usa a rede |

## O que usa a internet

No site, só por escolha sua:

- **Prévia de um link:** manda o endereço do site ao WordPress mShots, depois de você confirmar. Saem o usuário, a senha, a porta e tudo depois do `?` e do `#`; se o caminho parecer ter e-mail, CPF ou código, vai só o site.
- **Navegador isolado:** abre o link no Browserling, numa aba nova.
- **Vozes online** no modo avó: o texto lido passa pelo serviço de voz do navegador (no Edge, da Microsoft). A voz do computador é a padrão; a online só fala se você a escolher.

Na extensão:

- **Sozinha:** baixa uma vez por dia a lista pública do OpenPhish. É só um download, não leva nada seu.
- **Só quando você clica:** a idade do domínio (RDAP), a prévia do link e o navegador isolado. A lista completa, com o que vai em cada caso, está em [`extensao/LEIA-ME.md`](extensao/LEIA-ME.md).

## De quem o ISCA se defende

Partimos do princípio de que **quem escreveu a mensagem conhece o ISCA e quer enganá-lo**. Por isso:

- letras invisíveis, letras de outro alfabeto e texto separado por pontos são desfeitos antes da análise, e o disfarce vira um sinal;
- num `.eml`, o texto em HTML e o texto simples são comparados: uma parte inocente não esconde a outra;
- só vale o resultado de SPF, DKIM e DMARC escrito pelo servidor que recebeu o e-mail. Texto parecido dentro de comentário ou endereço é ignorado;
- endereço digitado à mão nunca é tratado como remetente confirmado;
- links, remetentes, imagens e textos enormes têm limite, para a página não travar. O que ficou sem ler aparece como **não li tudo**, nunca como seguro;
- a confiança só vem de prova (autenticação, domínio conferido), nunca do que a mensagem diz sobre si mesma.

## O que ele não faz

- **O teste que procura uso de rede no código é um lembrete, não uma barreira.** Ele (`tests/seg-infra.js`) avisa quem usa a rede por descuido. Quem quiser esconder isso de propósito consegue. Contra um colaborador mal-intencionado, o que protege é uma pessoa ler cada mudança antes de aceitar, e a CSP da página.
- **Não garante que uma mensagem é segura.** "Baixo" quer dizer que não apareceram sinais, não que está liberado.
- Não abre o link nem o anexo. Uma página nova, sem nada estranho no endereço, pode passar.
- Conta verdadeira invadida, mandando texto comum, pode passar.
- Mensagem muito curta tem pouca pista.
- Não confere a assinatura do DKIM: lê o que o servidor de e-mail anotou no cabeçalho.
- Não substitui o filtro de e-mail da empresa, a equipe de segurança nem o banco.

## Testes de invasão

Em 24/12/2026, agentes de IA atacaram o ISCA em duas ondas: script na página, travamento, engano do motor, extensão, atualização das listas e uso por gente comum. Das falhas da primeira onda, 58 foram confirmadas. Nenhuma executou código nem fez a página enviar dados. As correções têm testes próprios, que rodam a cada envio (`tests/seg-*.js`).

Isso não substitui uma auditoria feita por pessoas. Gmail e Outlook reais não entraram no teste: a extensão foi testada com páginas imitadas.

## Números

As medidas ficam no [README](README.md#precisão-medida), com o tamanho de cada conjunto e a margem de erro. As mensagens foram escritas para o teste. O resultado numa caixa real pode ser diferente.

Quem quiser repetir:

```
node tests/ci.js
node tests/evasao.js --tabela
node tests/medir.js tests/casos-cegos-6.js
```
