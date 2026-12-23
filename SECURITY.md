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

## O que usa a internet, sempre por escolha sua

- **Prévia de um link:** manda o endereço do site ao WordPress mShots, depois de você confirmar.
- **Navegador isolado:** abre o link no Browserling, numa aba nova.
- **Vozes naturais do Edge** no modo avó: o texto lido passa pelo serviço de voz da Microsoft.
- **Extensão:** baixa uma vez por dia a lista pública do OpenPhish. A idade do domínio (RDAP) só é consultada quando você clica.

## De quem o ISCA se defende

Partimos do princípio de que **quem escreveu a mensagem conhece o ISCA e quer enganá-lo**. Por isso:

- letras invisíveis, letras de outro alfabeto e texto separado por pontos são desfeitos antes da análise, e o disfarce vira um sinal;
- num `.eml`, o texto em HTML e o texto simples são comparados: uma parte inocente não esconde a outra;
- só vale o resultado de SPF, DKIM e DMARC escrito pelo servidor que recebeu o e-mail. Texto parecido dentro de comentário ou endereço é ignorado;
- endereço digitado à mão nunca é tratado como remetente confirmado;
- links, remetentes e textos enormes têm limite, para a página não travar.

## O que ele não faz

- **Não garante que uma mensagem é segura.** "Baixo" quer dizer que não apareceram sinais, não que está liberado.
- Não abre o link nem o anexo. Uma página nova, sem nada estranho no endereço, pode passar.
- Conta verdadeira invadida, mandando texto comum, pode passar.
- Mensagem muito curta tem pouca pista.
- Não confere a assinatura do DKIM: lê o que o servidor de e-mail anotou no cabeçalho.
- Não substitui o filtro de e-mail da empresa, a equipe de segurança nem o banco.

## Números

As medidas ficam no [README](README.md#precisão-medida), com o tamanho de cada conjunto e a margem de erro. As mensagens foram escritas para o teste. O resultado numa caixa real pode ser diferente.

Quem quiser repetir:

```
node tests/ci.js
node tests/evasao.js --tabela
node tests/medir.js tests/casos-cegos-6.js
```
