# ISCA — Detector local de phishing

Ferramenta de consulta que roda **só no seu navegador**: não tem servidor, não salva nada (sem cookies, sem localStorage) e uma política de segurança (CSP) dentro do `index.html` impede a página de enviar dados para qualquer site.

## Como abrir
- **Online:** https://kaio-zunarelli-tramario.github.io/DETECTOR-DE-PHISHING/ (a análise continua rodando só no seu navegador)
- **Duplo clique em `index.html`**, ou
- **`Abrir ISCA.bat`** (recomendado se tiver Python): sobe um servidor só em `127.0.0.1:8765` e abre o navegador. Feche a janela preta para encerrar.

Na primeira abertura é preciso internet para baixar as bibliotecas (OCR, PDF, ícones) e o modelo de idioma do OCR (~10 MB). O conteúdo dos e-mails nunca é enviado.

## O que faz
- **Entrada:** print com `Ctrl+V`, arrastar imagem, arquivo `.eml`, texto colado (se colar o e-mail completo com cabeçalhos, os campos são preenchidos sozinhos).
- **OCR local** (Tesseract) + **leitura de QR Code** dentro do print (quishing).
- **Plataforma:** detecta Gmail, Outlook/Microsoft 365, Yahoo, Apple/iCloud, Proton, UOL/BOL/Terra (ou escolha manual).
- **Análise:** 30+ regras baseadas na Microsoft, Fortinet e Access Security; domínios que imitam marcas (paypa1, itau-seguranca…), links com IP/encurtador/redirect, texto do link ≠ destino, SPF/DKIM/DMARC, Reply-To trocado, BEC, callback, anexos/macros etc.
- **IA local:** TF-IDF + Regressão Logística + Naive Bayes treinados no próprio navegador com ~60 campanhas reais conhecidas e ~40 e-mails legítimos, e busca de similaridade com essas campanhas.
- **Resultado:** % de chance de phishing — Baixo (0–24), Médio (25–49), Alto (50–74), Extremo (75–100) — com tipo de ataque provável, checklist dos 10 sinais da Microsoft e plano de ação (agora / denunciar na sua plataforma / acessar com segurança / se já clicou).
- **Laudo PDF** estilo “threat report” e **assistente de chat** local.

## Chat com LLM local (opcional)
Se você tiver o [Ollama](https://ollama.com) instalado com algum modelo (ex.: `ollama pull llama3.2`), o assistente detecta e mostra um seletor de modelo. Funciona direto quando aberto pelo `Abrir ISCA.bat`. Abrindo o `index.html` direto, pode ser necessário liberar a origem: defina a variável de ambiente `OLLAMA_ORIGINS=*` e reinicie o Ollama. Sem Ollama, o motor próprio offline responde.

## Arquivos
- `js/knowledge.js` — tipos de ataque, marcas, corpus de campanhas (edite aqui para ensinar a IA)
- `js/engine.js` — regras, IA local e cálculo do risco
- `js/parsers.js` — OCR, `.eml`, texto colado, QR Code
- `js/chat.js` — assistente
- `js/pdf.js` — laudo PDF
- `js/app.js` / `assets/styles.css` — interface (tema claro/escuro)

O resultado é indicativo: não comprova fraude nem garante segurança absoluta.
