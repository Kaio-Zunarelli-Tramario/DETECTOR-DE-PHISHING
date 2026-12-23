/* ISCA · Idioma da interface (Português, English, Español)
   Troca os textos da página pelo dicionário abaixo, inclusive os que aparecem depois
   (resultado, passo a passo, janelas). O texto que você cola e as mensagens analisadas
   nunca são traduzidos. Nada é salvo: a escolha vale enquanto a página está aberta
   (no começo, o ISCA usa o idioma do navegador).
   Etapa 1: interface. Os textos longos da Biblioteca e as explicações de cada sinal
   do motor continuam em português por enquanto. */
(function (K) {
  "use strict";
  // [português, inglês, espanhol]
  const D = [
    ["Pular para o conteúdo", "Skip to content", "Saltar al contenido"],
    ["Detector local de phishing", "Local phishing detector", "Detector local de phishing"],
    ["Análise", "Analysis", "Análisis"],
    ["Detector de links", "Link checker", "Detector de enlaces"],
    ["Biblioteca de golpes", "Scam library", "Biblioteca de estafas"],
    ["Academia", "Academy", "Academia"],
    ["Sobre", "About", "Acerca de"],
    ["Passo a passo", "Step by step", "Paso a paso"],
    ["100% Local · Nada é salvo", "100% Local · Nothing is saved", "100% Local · Nada se guarda"],
    ["Geral", "General", "General"],
    ["Treino", "Training", "Entrenamiento"],
    ["App", "App", "App"],
    ["Apoiar", "Support", "Apoyar"],
    ["Vídeo", "Video", "Video"],
    ["Ver o vídeo", "Watch the video", "Ver el video"],
    ["O ISCA inteiro em vídeo", "All of ISCA on video", "Todo ISCA en video"],
    ["Mostra cada função funcionando, com narração e legenda. Dá para pular direto para a parte que você quer.", "Shows every feature working. Narration and subtitles are in Portuguese. You can jump straight to the part you want.", "Muestra cada función en uso. La narración y los subtítulos están en portugués. Puedes ir directo a la parte que quieras."],
    ["O vídeo vem do próprio site do ISCA, tem cerca de 30 MB e só carrega quando você clica.", "The video comes from ISCA's own site, is about 30 MB and only loads when you click.", "El video viene del propio sitio de ISCA, pesa unos 30 MB y solo se carga cuando haces clic."],
    ["O ISCA em vídeo", "ISCA on video", "ISCA en video"],
    ["O vídeo não carregou. Ele precisa de internet: confira a conexão e tente de novo.", "The video did not load. It needs internet: check your connection and try again.", "El video no se cargó. Necesita internet: revisa la conexión e inténtalo de nuevo."],
    ["Tema", "Theme", "Tema"],
    ["Idioma", "Language", "Idioma"],
    ["Mar profundo", "Deep sea", "Mar profundo"],
    ["Águas rasas", "Shallow waters", "Aguas someras"],
    ["IA local", "Local AI", "IA local"],
    ["Quando o ISCA errar, clique embaixo da %:", "When ISCA gets it wrong, click below the %:", "Cuando ISCA se equivoque, haz clic debajo del %:"],
    ["Era legítimo", "It was legit", "Era legítimo"],
    ["O remetente vira", "The sender becomes", "El remitente pasa a ser"],
    ["confiável", "trusted", "confiable"],
    [": e-mails dele ficam em Baixo.", ": their emails stay at Low.", ": sus correos quedan en Bajo."],
    ["confiáveis", "trusted", "confiables"],
    ["Era golpe", "It was a scam", "Era estafa"],
    ["O remetente e os links são", "The sender and links are", "El remitente y los enlaces quedan"],
    ["bloqueados", "blocked", "bloqueados"],
    [": viram alerta vermelho.", ": they turn into a red alert.", ": se vuelven alerta roja."],
    ["Ver e editar meu treino", "View and edit my training", "Ver y editar mi entrenamiento"],
    ["O ISCA não salva nada: o treino", "ISCA saves nothing: the training", "ISCA no guarda nada: el entrenamiento"],
    ["some ao fechar a aba", "disappears when you close the tab", "desaparece al cerrar la pestaña"],
    [". Para guardar, clique em", ". To keep it, click", ". Para guardarlo, haz clic en"],
    ["Exportar", "Export", "Exportar"],
    [". Na próxima vez,", ". Next time,", ". La próxima vez,"],
    ["Importar", "Import", "Importar"],
    ["(serve também na extensão).", "(also works in the extension).", "(también sirve en la extensión)."],
    ["textos aprendidos pela IA", "texts learned by the AI", "textos aprendidos por la IA"],
    ["Extensão para Gmail e Outlook", "Extension for Gmail and Outlook", "Extensión para Gmail y Outlook"],
    ["Mostra a % do e-mail aberto direto no Gmail ou no Outlook, sem print. Funciona no Chrome, Edge e Brave do computador.", "Shows the % of the open email right inside Gmail or Outlook, no screenshot needed. Works on desktop Chrome, Edge and Brave.", "Muestra el % del correo abierto directamente en Gmail u Outlook, sin captura. Funciona en Chrome, Edge y Brave de escritorio."],
    ["Baixar e instalar", "Download and install", "Descargar e instalar"],
    ["ISCA como aplicativo", "ISCA as an app", "ISCA como aplicación"],
    ["Abre numa janela própria, pelo menu Iniciar, e funciona sem internet.", "Opens in its own window from the Start menu and works offline.", "Se abre en su propia ventana desde el menú Inicio y funciona sin internet."],
    ["Instalar o ISCA como app", "Install ISCA as an app", "Instalar ISCA como app"],
    ["Gostou do ISCA? Uma estrela no GitHub ajuda o projeto a chegar em mais gente.", "Like ISCA? A star on GitHub helps the project reach more people.", "¿Te gusta ISCA? Una estrella en GitHub ayuda a que el proyecto llegue a más gente."],
    ["Dar uma estrela no GitHub", "Star it on GitHub", "Dar una estrella en GitHub"],
    ["Abre o repositório: clique em", "Opens the repository: click", "Abre el repositorio: haz clic en"],
    [", no canto de cima à direita (precisa estar logado no GitHub).", ", in the top right corner (you must be signed in to GitHub).", ", arriba a la derecha (debes haber iniciado sesión en GitHub)."],
    ["Achou um erro ou tem uma ideia? Mande para o autor:", "Found a bug or have an idea? Send it to the author:", "¿Encontraste un error o tienes una idea? Envíala al autor:"],
    ["Sugestão", "Suggestion", "Sugerencia"],
    ["Erro", "Bug", "Error"],
    ["Abre um formulário no GitHub. Não cole e-mails reais nem dados pessoais: o feedback é público.", "Opens a form on GitHub. Don't paste real emails or personal data: feedback is public.", "Abre un formulario en GitHub. No pegues correos reales ni datos personales: los comentarios son públicos."],
    ["Oi! Cola o e-mail aqui que a gente confere juntos.", "Hi! Paste the email here and we'll check it together.", "¡Hola! Pega el correo aquí y lo revisamos juntos."],
    ["Doutor Siba", "Doctor Siba", "Doctor Siba"],
    ["Eu sou o Doutor Siba: mostro cada disfarce do golpista.", "I'm Doctor Siba: I show every disguise the scammer uses.", "Soy el Doctor Siba: muestro cada disfraz del estafador."],
    ["Entrada", "Input", "Entrada"],
    ["Recolher", "Collapse", "Contraer"],
    ["Limpar", "Clear", "Limpiar"],
    ["Cole ou arraste um e-mail", "Paste or drop an email", "Pega o arrastra un correo"],
    ["Envie o print do e-mail", "Send a screenshot of the email", "Envía la captura del correo"],
    ["arraste ou selecione um print (.png, .jpg), .eml ou .txt — ou cole com", "drop or pick a screenshot (.png, .jpg), .eml or .txt — or paste with", "arrastra o elige una captura (.png, .jpg), .eml o .txt — o pega con"],
    ["toque para escolher um print (.png, .jpg), .eml ou .txt da galeria ou dos arquivos", "tap to pick a screenshot (.png, .jpg), .eml or .txt from your gallery or files", "toca para elegir una captura (.png, .jpg), .eml o .txt de la galería o los archivos"],
    ["Lendo o print…", "Reading the screenshot…", "Leyendo la captura…"],
    ["OCR no seu navegador — a imagem não sai do computador", "OCR in your browser — the image never leaves your computer", "OCR en tu navegador — la imagen no sale de tu computadora"],
    ["Ler da tela", "Read from screen", "Leer de la pantalla"],
    ["compartilhe a janela e clique em Analisar quando quiser", "share the window and click Analyze when ready", "comparte la ventana y haz clic en Analizar cuando quieras"],
    ["Escanear com a câmera", "Scan with the camera", "Escanear con la cámara"],
    ["boleto ou mensagem impressa", "bank slip or printed message", "boleto o mensaje impreso"],
    ["Sem extensão · nada é gravado nem enviado", "No extension · nothing is recorded or sent", "Sin extensión · nada se graba ni se envía"],
    ["Remetente", "Sender", "Remitente"],
    ["Assunto", "Subject", "Asunto"],
    ["Corpo do e-mail", "Email body", "Cuerpo del correo"],
    ["0 caracteres", "0 characters", "0 caracteres"],
    ["Onde você recebeu?", "Where did you get it?", "¿Dónde lo recibiste?"],
    ["automático", "automatic", "automático"],
    ["Detectar automaticamente", "Detect automatically", "Detectar automáticamente"],
    ["Outro", "Other", "Otro"],
    ["Onde achar os cabeçalhos:", "Where to find the headers:", "Dónde encontrar los encabezados:"],
    ["no Gmail, “Mais” (três pontinhos) → “Mostrar original”. No Outlook, … → Exibir → “Exibir detalhes da mensagem”. Copie tudo e cole ao lado: revela SPF, DKIM, DMARC e Reply-To.", "in Gmail, “More” (three dots) → “Show original”. In Outlook, … → View → “View message details”. Copy it all and paste it next to this: it reveals SPF, DKIM, DMARC and Reply-To.", "en Gmail, “Más” (tres puntos) → “Mostrar original”. En Outlook, … → Ver → “Ver detalles del mensaje”. Copia todo y pégalo al lado: revela SPF, DKIM, DMARC y Reply-To."],
    ["Cabeçalhos técnicos (opcional, mais precisão)", "Technical headers (optional, more accuracy)", "Encabezados técnicos (opcional, más precisión)"],
    ["Gmail: botão “Mais” (três pontinhos) → “Mostrar original”. Outlook: … → Exibir → “Exibir detalhes da mensagem”. Revela SPF/DKIM/DMARC e Reply-To.", "Gmail: “More” button (three dots) → “Show original”. Outlook: … → View → “View message details”. Reveals SPF/DKIM/DMARC and Reply-To.", "Gmail: botón “Más” (tres puntos) → “Mostrar original”. Outlook: … → Ver → “Ver detalles del mensaje”. Revela SPF/DKIM/DMARC y Reply-To."],
    ["Cole um print, um arquivo .eml ou preencha ao menos o assunto ou o corpo.", "Paste a screenshot, an .eml file, or fill in at least the subject or body.", "Pega una captura, un archivo .eml o completa al menos el asunto o el cuerpo."],
    ["Escanear e-mail", "Scan email", "Escanear correo"],
    ["Testar com exemplos", "Try with examples", "Probar con ejemplos"],
    ["Banco (Itaú falso)", "Bank (fake Itaú)", "Banco (Itaú falso)"],
    ["Correios taxado", "Postal fee scam", "Aduana con tasa"],
    ["CEO pede PIX (BEC)", "CEO asks for payment (BEC)", "CEO pide pago (BEC)"],
    ["Renovação Norton (ligue)", "Norton renewal (call us)", "Renovación Norton (llame)"],
    ["E-mail legítimo", "Legit email", "Correo legítimo"],
    ["Sessão atual", "Current session", "Sesión actual"],
    ["Nada analisado ainda. O histórico some ao fechar a aba.", "Nothing analyzed yet. History disappears when you close the tab.", "Nada analizado aún. El historial desaparece al cerrar la pestaña."],
    ["Oi! Eu sou o Tico. Cola o e-mail aí que a gente confere juntos!", "Hi! I'm Tico. Paste the email and we'll check it together!", "¡Hola! Soy Tico. ¡Pega el correo y lo revisamos juntos!"],
    ["Pronto para analisar", "Ready to analyze", "Listo para analizar"],
    ["Envie um e-mail para verificar possíveis ameaças de phishing.", "Send an email to check for possible phishing threats.", "Envía un correo para verificar posibles amenazas de phishing."],
    ["Print com Ctrl+V", "Screenshot with Ctrl+V", "Captura con Ctrl+V"],
    ["Arquivo .eml", ".eml file", "Archivo .eml"],
    ["Texto colado", "Pasted text", "Texto pegado"],
    ["IA local · offline", "Local AI · offline", "IA local · sin conexión"],
    ["Nova", "New", "Nueva"],
    ["CHANCE DE PHISHING", "PHISHING CHANCE", "PROBABILIDAD DE PHISHING"],
    ["AGUARDANDO", "WAITING", "ESPERANDO"],
    ["Marca de teste de conscientização", "Awareness test marker", "Marca de prueba de concienciación"],
    ["BAIXO", "LOW", "BAJO"],
    ["MÉDIO", "MEDIUM", "MEDIO"],
    ["ALTO", "HIGH", "ALTO"],
    ["EXTREMO", "EXTREME", "EXTREMO"],
    ["Baixar laudo PDF", "Download PDF report", "Descargar informe PDF"],
    ["Perguntar à IA", "Ask the AI", "Preguntar a la IA"],
    ["Copiar resumo", "Copy summary", "Copiar resumen"],
    ["Avançar", "Next", "Avanzar"],
    ["Treine o olho", "Train your eye", "Entrena el ojo"],
    ["Começar o quiz", "Start the quiz", "Empezar el quiz"],
    ["Golpe ou legítimo?", "Scam or legitimate?", "¿Estafa o legítimo?"],
    ["É golpe", "It's a scam", "Es estafa"],
    ["É legítimo", "It's legitimate", "Es legítimo"],
    ["Jogar de novo", "Play again", "Jugar de nuevo"],
    ["Explica pra minha avó", "Explain it to grandma", "Explícaselo a mi abuela"],
    ["A Lumi desenha", "Lumi draws", "Lumi dibuja"],
    ["Mapa do ataque", "Attack map", "Mapa del ataque"],
    ["Aviso para o grupo", "Group warning", "Aviso para el grupo"],
    ["O ISCA errou? Ensine", "Did ISCA get it wrong? Teach it", "¿ISCA se equivocó? Enséñale"],
    ["· bloquear", "· block", "· bloquear"],
    ["· confiar", "· trust", "· confiar"],
    ["Tico aprovou", "Tico approved", "Tico aprobó"],
    ["Que gatilhos este e-mail usa?", "Which triggers does this email use?", "¿Qué detonantes usa este correo?"],
    ["como o golpe mexe com você", "how the scam plays with you", "cómo la estafa juega contigo"],
    ["Sinais encontrados", "Signals found", "Señales encontradas"],
    ["ordenados por gravidade", "sorted by severity", "ordenadas por gravedad"],
    ["Plano de ação", "Action plan", "Plan de acción"],
    ["Agora", "Now", "Ahora"],
    ["Denunciar", "Report", "Denunciar"],
    ["Acessar com segurança", "Access safely", "Acceder con seguridad"],
    ["Você interagiu?", "Did you interact?", "¿Interactuaste?"],
    ["Análise técnica detalhada", "Detailed technical analysis", "Análisis técnico detallado"],
    ["remetente, links desarmados, leitura do cabeçalho, tipo de ataque, golpes parecidos, checklist Microsoft, motor de decisão e texto", "sender, defused links, header reading, attack type, similar scams, Microsoft checklist, decision engine and text", "remitente, enlaces desactivados, lectura del encabezado, tipo de ataque, estafas parecidas, checklist de Microsoft, motor de decisión y texto"],
    ["Remetente & plataforma", "Sender & platform", "Remitente y plataforma"],
    ["desarmados — não clicáveis", "defused — not clickable", "desactivados — no se pueden abrir"],
    ["Lendo o cabeçalho", "Reading the header", "Leyendo el encabezado"],
    ["quem enviou, por onde passou e se confere", "who sent it, where it passed and whether it checks out", "quién lo envió, por dónde pasó y si cuadra"],
    ["Tipo de ataque provável", "Likely attack type", "Tipo de ataque probable"],
    ["Golpes parecidos", "Similar scams", "Estafas parecidas"],
    ["similaridade com campanhas conhecidas", "similarity with known campaigns", "similitud con campañas conocidas"],
    ["Checklist Microsoft", "Microsoft checklist", "Checklist de Microsoft"],
    ["Motor de decisão", "Decision engine", "Motor de decisión"],
    ["como o % foi calculado", "how the % was calculated", "cómo se calculó el %"],
    ["Inspeção do texto", "Text inspection", "Inspección del texto"],
    ["Trechos destacados", "Highlighted excerpts", "Fragmentos destacados"],
    ["Texto bruto / OCR", "Raw text / OCR", "Texto en bruto / OCR"],
    ["sinal grave", "serious signal", "señal grave"],
    ["sinal de atenção", "warning signal", "señal de atención"],
    ["Resultado indicativo: a análise não comprova fraude nem garante segurança absoluta. Na dúvida, confirme pelo canal oficial da empresa. Baseado nas orientações da Microsoft, Fortinet e Access Security (veja a aba Sobre).", "Indicative result: the analysis doesn't prove fraud or guarantee absolute safety. When in doubt, confirm through the company's official channel. Based on guidance from Microsoft, Fortinet and Access Security (see the About tab).", "Resultado indicativo: el análisis no prueba fraude ni garantiza seguridad absoluta. Ante la duda, confirma por el canal oficial de la empresa. Basado en las guías de Microsoft, Fortinet y Access Security (ver la pestaña Acerca de)."],
    ["Parece seguro — nenhum sinal forte de golpe", "Looks safe — no strong scam signal", "Parece seguro — ninguna señal fuerte de estafa"],
    ["Suspeito — confirme antes de qualquer ação", "Suspicious — confirm before doing anything", "Sospechoso — confirma antes de hacer nada"],
    ["Alta chance de phishing", "High chance of phishing", "Alta probabilidad de phishing"],
    ["Golpe quase certo — não interaja", "Almost certainly a scam — don't interact", "Estafa casi segura — no interactúes"],
    ["Nenhum sinal forte de phishing. Ainda assim, confira remetente e links antes de agir.", "No strong phishing signal. Still, check the sender and links before acting.", "Ninguna señal fuerte de phishing. Aun así, revisa el remitente y los enlaces antes de actuar."],
    ["Há sinais de alerta. Trate como suspeito até confirmar por outro canal.", "There are warning signs. Treat it as suspicious until you confirm through another channel.", "Hay señales de alerta. Trátalo como sospechoso hasta confirmarlo por otro canal."],
    ["Forte indício de phishing. Não clique, não responda e não informe dados.", "Strong sign of phishing. Don't click, don't reply and don't share data.", "Fuerte indicio de phishing. No hagas clic, no respondas y no des datos."],
    ["Padrão de golpe confirmado por vários sinais críticos. Denuncie e apague.", "Scam pattern confirmed by several critical signals. Report and delete it.", "Patrón de estafa confirmado por varias señales críticas. Denuncia y borra."],
    ["Recebeu um link solto (SMS, WhatsApp, rede social)? Cole aqui. O ISCA confere item por item o que está ok e o que preocupa, sem abrir o site.", "Got a loose link (SMS, WhatsApp, social media)? Paste it here. ISCA checks item by item what's fine and what's worrying, without opening the site.", "¿Recibiste un enlace suelto (SMS, WhatsApp, red social)? Pégalo aquí. ISCA revisa punto por punto lo que está bien y lo que preocupa, sin abrir el sitio."],
    ["Link para conferir", "Link to check", "Enlace para revisar"],
    ["Link", "Link", "Enlace"],
    ["Links", "Links", "Enlaces"],
    ["Analisar", "Analyze", "Analizar"],
    ["O link não é aberto nem enviado a lugar nenhum: a análise é feita aqui, só olhando o endereço.", "The link isn't opened or sent anywhere: the analysis happens here, just by looking at the address.", "El enlace no se abre ni se envía a ningún lado: el análisis se hace aquí, solo mirando la dirección."],
    ["Banco falso", "Fake bank", "Banco falso"],
    ["IP + sem HTTPS", "IP + no HTTPS", "IP + sin HTTPS"],
    ["Marca no subdomínio", "Brand in subdomain", "Marca en el subdominio"],
    ["Letra trocada", "Swapped letter", "Letra cambiada"],
    ["Encurtador", "Shortener", "Acortador"],
    ["Site oficial", "Official site", "Sitio oficial"],
    ["Doutor Siba conferiu", "Doctor Siba checked", "El Doctor Siba revisó"],
    ["Todo link usa uma máscara. Vamos tirá-la?", "Every link wears a mask. Shall we take it off?", "Todo enlace usa una máscara. ¿Se la quitamos?"],
    ["Cole um link para conferir.", "Paste a link to check.", "Pega un enlace para revisarlo."],
    ["Nada é aberto, nada é enviado.", "Nothing is opened, nothing is sent.", "Nada se abre, nada se envía."],
    ["RISCO DO LINK", "LINK RISK", "RIESGO DEL ENLACE"],
    ["Parece seguro", "Looks safe", "Parece seguro"],
    ["Duvidoso: confirme antes de abrir", "Doubtful: confirm before opening", "Dudoso: confirma antes de abrir"],
    ["Perigoso: não abra", "Dangerous: don't open", "Peligroso: no lo abras"],
    ["Golpe quase certo", "Almost certainly a scam", "Estafa casi segura"],
    ["Aviso para o grupo", "Group warning", "Aviso para el grupo"],
    ["Copiar desarmado", "Copy defused", "Copiar desactivado"],
    ["Copiado!", "Copied!", "¡Copiado!"],
    ["Perguntar à Lumi", "Ask Lumi", "Preguntar a Lumi"],
    ["Link desarmado (seguro para colar)", "Defused link (safe to paste)", "Enlace desactivado (seguro para pegar)"],
    ["Conferir no Detector de links", "Check in the Link checker", "Revisar en el Detector de enlaces"],
    ["O que preocupa", "What's worrying", "Lo que preocupa"],
    ["O que está ok", "What's fine", "Lo que está bien"],
    ["Não dá para saber sem internet", "Can't tell without internet", "No se puede saber sin internet"],
    ["Na dúvida, não clique: digite o endereço oficial da empresa no navegador ou use o app dela.", "When in doubt, don't click: type the company's official address in the browser or use its app.", "Ante la duda, no hagas clic: escribe la dirección oficial de la empresa en el navegador o usa su app."],
    ["Doutor Siba dá a aula", "Doctor Siba teaches", "El Doctor Siba da la clase"],
    ["Academia ISCA", "ISCA Academy", "Academia ISCA"],
    ["Uma trilha para aprender fazendo: investigue e-mails, mensagens, ligações, redes Wi-Fi e apps, inspecione links e decida o que fazer. Com 70% ou mais, você ganha o certificado do ISCA.", "A hands-on learning path: investigate emails, messages, calls, Wi-Fi networks and apps, inspect links and decide what to do. Score 70% or more and you earn the ISCA certificate.", "Una ruta para aprender haciendo: investiga correos, mensajes, llamadas, redes Wi-Fi y apps, inspecciona enlaces y decide qué hacer. Con 70% o más, obtienes el certificado de ISCA."],
    ["Como funciona a trilha", "How the path works", "Cómo funciona la ruta"],
    ["módulos", "modules", "módulos"],
    ["atividades", "activities", "actividades"],
    ["casos sorteados", "random cases", "casos sorteados"],
    ["para o certificado", "for the certificate", "para el certificado"],
    ["Os 4 tipos de atividade", "The 4 activity types", "Los 4 tipos de actividad"],
    ["Grifar", "Highlight", "Subrayar"],
    ["Inspecionar", "Inspect", "Inspeccionar"],
    ["Decidir", "Decide", "Decidir"],
    ["Ordenar", "Order", "Ordenar"],
    ["Regras", "Rules", "Reglas"],
    ["Comece aqui", "Start here", "Empieza aquí"],
    ["Seu nome", "Your name", "Tu nombre"],
    ["Ele aparece só no certificado, do jeito que você escrever.", "It only appears on the certificate, exactly as you type it.", "Solo aparece en el certificado, tal como lo escribas."],
    ["Começar trilha", "Start path", "Empezar ruta"],
    ["O certificado traz", "The certificate shows", "El certificado incluye"],
    ["Nada é salvo.", "Nothing is saved.", "Nada se guarda."],
    ["Nome e nota ficam só nesta página e somem quando você a fecha.", "Name and score stay only on this page and disappear when you close it.", "El nombre y la nota quedan solo en esta página y desaparecen al cerrarla."],
    ["Os módulos", "The modules", "Los módulos"],
    ["pronto", "ready", "listo"],
    ["Conferir um certificado", "Verify a certificate", "Verificar un certificado"],
    ["Conferir", "Verify", "Verificar"],
    ["Nota final", "Final score", "Nota final"],
    ["Hora", "Time", "Hora"],
    ["Data da conclusão", "Completion date", "Fecha de finalización"],
    ["Código de conferência", "Verification code", "Código de verificación"],
    ["Como se proteger", "How to protect yourself", "Cómo protegerte"],
    ["O guia", "The guide", "El guía"],
    ["Guardiã da privacidade", "Privacy guardian", "Guardiana de la privacidad"],
    ["Especialista em disfarces", "Disguise expert", "Experto en disfraces"],
    ["Assistente local", "Local assistant", "Asistente local"],
    ["Os 10 sinais (Microsoft)", "The 10 signs (Microsoft)", "Las 10 señales (Microsoft)"],
    ["Hábitos que protegem", "Habits that protect you", "Hábitos que protegen"],
    ["Se você caiu", "If you fell for it", "Si caíste"],
    ["Para empresas", "For companies", "Para empresas"],
    ["Fontes estudadas", "Sources studied", "Fuentes estudiadas"],
    ["Assistente local · tire suas dúvidas", "Local assistant · ask your questions", "Asistente local · resuelve tus dudas"],
    ["Lumi · Assistente ISCA", "Lumi · ISCA Assistant", "Lumi · Asistente ISCA"],
    ["Motor local (offline)", "Local engine (offline)", "Motor local (sin conexión)"],
    ["Por que deu esse resultado?", "Why this result?", "¿Por qué este resultado?"],
    ["Posso clicar no link?", "Can I click the link?", "¿Puedo hacer clic en el enlace?"],
    ["Caí num golpe do Pix", "I fell for a Pix scam", "Caí en una estafa de Pix"],
    ["Clonaram meu WhatsApp", "My WhatsApp was cloned", "Clonaron mi WhatsApp"],
    ["Como sei se um e-mail é golpe?", "How do I know an email is a scam?", "¿Cómo sé si un correo es estafa?"],
    ["Já cliquei, e agora?", "I already clicked, now what?", "Ya hice clic, ¿y ahora?"],
    ["O que é passkey?", "What is a passkey?", "¿Qué es una passkey?"],
    ["Como denuncio?", "How do I report it?", "¿Cómo lo denuncio?"],
    ["A conversa não é salva.", "The conversation isn't saved.", "La conversación no se guarda."],
    ["Instalar a extensão do ISCA", "Install the ISCA extension", "Instalar la extensión de ISCA"],
    ["Copiar", "Copy", "Copiar"],
    ["Meu treino", "My training", "Mi entrenamiento"],
    ["Analise um e-mail", "Analyze an email", "Analiza un correo"],
    ["Na tela Análise, como sempre.", "On the Analysis screen, as usual.", "En la pantalla Análisis, como siempre."],
    ["O ISCA errou?", "Did ISCA get it wrong?", "¿ISCA se equivocó?"],
    ["ou", "or", "o"],
    ["Ele aprende na hora", "It learns right away", "Aprende al instante"],
    ["Exporte para guardar", "Export to keep it", "Exporta para guardarlo"],
    ["Confiáveis", "Trusted", "Confiables"],
    ["Adicionar", "Add", "Agregar"],
    ["Bloqueados", "Blocked", "Bloqueados"],
    ["É golpe", "It's a scam", "Es estafa"],
    ["É legítimo", "It's legit", "Es legítimo"],
    ["Textos que a IA aprendeu", "Texts the AI learned", "Textos que aprendió la IA"],
    ["Apagar tudo", "Delete all", "Borrar todo"],
    ["Concha · guardiã da privacidade", "Concha · privacy guardian", "Concha · guardiana de la privacidad"],
    ["Seus dados ficam com você", "Your data stays with you", "Tus datos se quedan contigo"],
    ["O ISCA roda inteiro no seu navegador. Veja abaixo o que protege você, conferido agora, nesta página.", "ISCA runs entirely in your browser. See below what protects you, checked right now on this page.", "ISCA funciona entero en tu navegador. Mira abajo lo que te protege, comprobado ahora mismo en esta página."],
    ["Nada é enviado", "Nothing is sent", "Nada se envía"],
    ["sem servidor do ISCA", "no ISCA server", "sin servidor de ISCA"],
    ["Nada é salvo", "Nothing is saved", "Nada se guarda"],
    ["sem cookies nem histórico", "no cookies or history", "sin cookies ni historial"],
    ["Escudo CSP", "CSP shield", "Escudo CSP"],
    ["ativo nesta página", "active on this page", "activo en esta página"],
    ["Links desarmados", "Defused links", "Enlaces desactivados"],
    ["nada é clicável", "nothing is clickable", "nada se puede abrir"],
    ["Escudo de segurança (CSP)", "Security shield (CSP)", "Escudo de seguridad (CSP)"],
    ["ativo", "active", "activo"],
    ["Uma regra dentro do próprio arquivo do site. O navegador obedece e bloqueia qualquer tentativa de mandar dados para outro lugar, mesmo se alguém colocasse um código estranho na página. Esta é a regra lida agora:", "A rule inside the site's own file. The browser obeys it and blocks any attempt to send data elsewhere, even if someone slipped strange code into the page. This is the rule as read right now:", "Una regla dentro del propio archivo del sitio. El navegador la obedece y bloquea cualquier intento de enviar datos a otro lugar, incluso si alguien metiera código extraño en la página. Esta es la regla leída ahora:"],
    ["A cada mudança no código, os testes automáticos no GitHub conferem de novo esta regra antes de o site ser publicado.", "With every code change, automated tests on GitHub check this rule again before the site is published.", "Con cada cambio en el código, las pruebas automáticas en GitHub vuelven a revisar esta regla antes de publicar el sitio."],
    ["O ISCA oficial só existe em", "The official ISCA only exists at", "El ISCA oficial solo existe en"],
    ["e na extensão oficial. Todos os direitos reservados: desconfie de cópias em outros endereços.", "and in the official extension. All rights reserved: be wary of copies at other addresses.", "y en la extensión oficial. Todos los derechos reservados: desconfía de copias en otras direcciones."],
    ["Todos os detalhes", "All the details", "Todos los detalles"],
    ["como cada parte do ISCA trata os seus dados", "how each part of ISCA handles your data", "cómo cada parte de ISCA trata tus datos"],
    ["Gostou do ISCA?", "Like ISCA?", "¿Te gusta ISCA?"],
    ["Deixe sua estrela", "Leave a star", "Deja tu estrella"],
    ["no GitHub ⭐", "on GitHub ⭐", "en GitHub ⭐"],
    ["Configurações", "Settings", "Configuración"],
    ["Tema escuro", "Dark theme", "Tema oscuro"],
    ["Tema claro", "Light theme", "Tema claro"],
    ["Ex: usuario@empresa.com", "e.g. user@company.com", "Ej.: usuario@empresa.com"],
    ["Ex: Acesso será bloqueado hoje", "e.g. Access will be blocked today", "Ej.: El acceso se bloqueará hoy"],
    ["Cole aqui o texto do e-mail. Se colar o e-mail completo (com De:/Assunto: ou cabeçalhos), os campos são preenchidos sozinhos.", "Paste the email text here. If you paste the full email (with From:/Subject: or headers), the fields fill in by themselves.", "Pega aquí el texto del correo. Si pegas el correo completo (con De:/Asunto: o encabezados), los campos se completan solos."],
    ["Pergunte ou mande um print", "Ask or send a screenshot", "Pregunta o envía una captura"],
    ["Enviar", "Send", "Enviar"],
    ["Fechar", "Close", "Cerrar"],
    ["Remover", "Remove", "Quitar"],
    ["Limpar conversa", "Clear conversation", "Borrar conversación"],
    ["Fechar o recado", "Close the note", "Cerrar el aviso"],
    ["Mostrar a entrada de novo", "Show the input again", "Mostrar la entrada de nuevo"],
    ["Limpar e começar uma nova análise", "Clear and start a new analysis", "Limpiar y empezar un nuevo análisis"],
    ["Usar a tela inteira", "Use the whole screen", "Usar la pantalla completa"],
    ["Parar de compartilhar", "Stop sharing", "Dejar de compartir"],
    ["Analisar agora", "Analyze now", "Analizar ahora"],
    ["Tirar foto e ler", "Take photo and read", "Tomar foto y leer"],
    ["Cancelar", "Cancel", "Cancelar"],
    ["Ouvir em voz alta", "Read aloud", "Escuchar en voz alta"],
    ["Parar", "Stop", "Detener"],
    ["Entendi", "Got it", "Entendido"],
    ["Voz", "Voice", "Voz"],
    ["Plataforma:", "Platform:", "Plataforma:"],
    ["Remetente:", "Sender:", "Remitente:"],
    ["Confiança:", "Confidence:", "Confianza:"],
    ["Vetor:", "Vector:", "Vector:"],
    ["Não identificada", "Not identified", "No identificada"],
    ["Alta", "High", "Alta"],
    ["Média", "Medium", "Media"],
    ["Baixa", "Low", "Baja"],
    ["Falsificação de domínio / remetente", "Domain / sender spoofing", "Suplantación de dominio / remitente"],
    ["Phishing enganoso / em massa", "Deceptive / mass phishing", "Phishing engañoso / masivo"],
    // Passo a passo
    ["Próximo", "Next", "Siguiente"],
    ["Voltar", "Back", "Atrás"],
    ["Sair", "Exit", "Salir"],
    ["Concluir", "Finish", "Terminar"],
    ["Oi! Eu sou a Concha", "Hi! I'm Concha", "¡Hola! Soy Concha"],
    ["Vou te mostrar como o ISCA funciona, tela por tela. Pode ficar tranquilo: daqui não sai nada, tudo roda no seu computador.", "I'll show you how ISCA works, screen by screen. Relax: nothing leaves here, everything runs on your computer.", "Te mostraré cómo funciona ISCA, pantalla por pantalla. Tranquilo: nada sale de aquí, todo funciona en tu computadora."],
    ["1. Mande o e-mail", "1. Send the email", "1. Envía el correo"],
    ["Arraste um arquivo .eml ou um print do e-mail, ou aperte Ctrl+V com o print copiado. O print é lido aqui mesmo.", "Drop an .eml file or a screenshot of the email, or press Ctrl+V with the screenshot copied. It's read right here.", "Arrastra un archivo .eml o una captura del correo, o pulsa Ctrl+V con la captura copiada. Se lee aquí mismo."],
    ["2. Ou cole o texto", "2. Or paste the text", "2. O pega el texto"],
    ["Cole o texto do e-mail aqui. Se colar o e-mail inteiro, o remetente e o assunto se preenchem sozinhos.", "Paste the email text here. If you paste the whole email, sender and subject fill in by themselves.", "Pega aquí el texto del correo. Si pegas el correo entero, el remitente y el asunto se completan solos."],
    ["3. Ou leia da tela e do papel", "3. Or read from screen and paper", "3. O lee de la pantalla y del papel"],
    ["Sem extensão: em Ler da tela, compartilhe a janela do e-mail, arraste para marcar só a mensagem e clique em Analisar agora. Em Escanear com a câmera, aponte para o boleto ou para a mensagem impressa. Nada é gravado.", "No extension needed: in Read from screen, share the email window, drag to mark just the message and click Analyze now. In Scan with the camera, point at the bank slip or printed message. Nothing is recorded.", "Sin extensión: en Leer de la pantalla, comparte la ventana del correo, arrastra para marcar solo el mensaje y haz clic en Analizar ahora. En Escanear con la cámara, apunta al boleto o al mensaje impreso. Nada se graba."],
    ["4. Onde você recebeu?", "4. Where did you get it?", "4. ¿Dónde lo recibiste?"],
    ["Escolha Gmail, Outlook e outros. Se não souber, deixe no automático.", "Pick Gmail, Outlook and others. If you're not sure, leave it on automatic.", "Elige Gmail, Outlook y otros. Si no sabes, déjalo en automático."],
    ["5. Escaneie", "5. Scan", "5. Escanea"],
    ["Clique em Escanear e-mail. Em segundos o resultado aparece na tela.", "Click Scan email. The result appears in seconds.", "Haz clic en Escanear correo. En segundos aparece el resultado."],
    ["6. Leia o resultado", "6. Read the result", "6. Lee el resultado"],
    ["7. Explica pra minha avó", "7. Explain it to grandma", "7. Explícaselo a mi abuela"],
    ["Testar com exemplos", "Try with examples", "Probar con ejemplos"],
    ["Biblioteca de golpes", "Scam library", "Biblioteca de estafas"],
    ["Dúvidas? Chame a Lumi", "Questions? Call Lumi", "¿Dudas? Llama a Lumi"],
    ["Pronto!", "Done!", "¡Listo!"],
    ["Aqui você vê a chance de ser golpe, o nível de risco e o porquê de cada sinal. Dá para baixar um laudo em PDF e ensinar a IA com “Era golpe” ou “Era legítimo”.", "Here you see the chance it's a scam, the risk level and the reason for each signal. You can download a PDF report and teach the AI with “It was a scam” or “It was legit”.", "Aquí ves la probabilidad de estafa, el nivel de riesgo y el porqué de cada señal. Puedes descargar un informe en PDF y enseñar a la IA con “Era estafa” o “Era legítimo”."],
    ["Usei o exemplo do banco falso para te mostrar. Aqui você vê a chance de ser golpe, o nível de risco e o porquê de cada sinal. Dá para baixar um laudo em PDF e ensinar a IA com “Era golpe” ou “Era legítimo”.", "I used the fake bank example to show you. Here you see the chance it's a scam, the risk level and the reason for each signal. You can download a PDF report and teach the AI with “It was a scam” or “It was legit”.", "Usé el ejemplo del banco falso para mostrarte. Aquí ves la probabilidad de estafa, el nivel de riesgo y el porqué de cada señal. Puedes descargar un informe en PDF y enseñar a la IA con “Era estafa” o “Era legítimo”."],
    ["O resultado em três frases, com letra grande, lido em voz alta. Se a mensagem tiver boleto, o ISCA confere o banco, o valor e os dígitos. E a Lumi desenha o Mapa do ataque e um Aviso pronto para o grupo da família.", "The result in three sentences, in large print, read aloud. If the message has a bank slip, ISCA checks the bank, the amount and the digits. And Lumi draws the Attack map and a ready-made warning for the family group.", "El resultado en tres frases, con letra grande, leído en voz alta. Si el mensaje trae un boleto, ISCA revisa el banco, el monto y los dígitos. Y Lumi dibuja el Mapa del ataque y un aviso listo para el grupo de la familia."],
    ["Recebeu um link solto por SMS ou WhatsApp? Cole aqui e clique em Analisar. O site não é aberto: o ISCA só olha o endereço. Na Análise, cada link do e-mail tem o botão Conferir no Detector de links, que traz ele direto para cá.", "Got a loose link by SMS or WhatsApp? Paste it here and click Analyze. The site isn't opened: ISCA only looks at the address. In Analysis, each link in the email has a Check in the Link checker button that brings it straight here.", "¿Recibiste un enlace suelto por SMS o WhatsApp? Pégalo aquí y haz clic en Analizar. El sitio no se abre: ISCA solo mira la dirección. En Análisis, cada enlace del correo tiene el botón Revisar en el Detector de enlaces, que lo trae directo aquí."],
    ["Sem link agora? Clique num exemplo para ver como o Doutor Siba desmascara um endereço falso.", "No link right now? Click an example to see how Doctor Siba unmasks a fake address.", "¿Sin enlace ahora? Haz clic en un ejemplo para ver cómo el Doctor Siba desenmascara una dirección falsa."],
    ["Busque um tipo de golpe (BEC, QR Code, SMS…) e veja os sinais e como se proteger.", "Search for a scam type (BEC, QR Code, SMS…) and see the signs and how to protect yourself.", "Busca un tipo de estafa (BEC, código QR, SMS…) y mira las señales y cómo protegerte."],
    ["Quer aprender de verdade? Faça a trilha: investigue e-mails, inspecione links e decida o que fazer. Com 70% ou mais, você ganha o certificado do ISCA. Nada é salvo.", "Want to really learn? Take the path: investigate emails, inspect links and decide what to do. Score 70% or more and you earn the ISCA certificate. Nothing is saved.", "¿Quieres aprender de verdad? Haz la ruta: investiga correos, inspecciona enlaces y decide qué hacer. Con 70% o más, obtienes el certificado de ISCA. Nada se guarda."],
    ["Aqui você conhece a turma e encontra as dicas de proteção e o que fazer se caiu num golpe.", "Here you meet the crew and find protection tips and what to do if you fell for a scam.", "Aquí conoces al equipo y encuentras consejos de protección y qué hacer si caíste en una estafa."],
    ["A Lumi é a assistente local. Pergunte “posso clicar no link?” ou “já cliquei, e agora?”.", "Lumi is the local assistant. Ask “can I click the link?” or “I already clicked, now what?”.", "Lumi es la asistente local. Pregunta “¿puedo hacer clic en el enlace?” o “ya hice clic, ¿y ahora?”."],
    ["Troque o tema (Mar profundo ou Águas rasas) e veja o treino pessoal: os exemplos que você ensinou à IA. Para guardar, exporte um arquivo.", "Change the theme (Deep sea or Shallow waters) and the language, and see your personal training: the examples you taught the AI. To keep it, export a file.", "Cambia el tema (Mar profundo o Aguas someras) y el idioma, y mira tu entrenamiento personal: los ejemplos que le enseñaste a la IA. Para guardarlo, exporta un archivo."],
    ["Clique aqui para ver como seus dados são tratados. Quando quiser rever este passo a passo, é só clicar em Passo a passo lá em cima. Ficou com alguma dúvida? Veja o vídeo.", "Click here to see how your data is handled. To see this walkthrough again, just click Step by step at the top. Still have questions? Watch the video.", "Haz clic aquí para ver cómo se tratan tus datos. Para volver a ver este paso a paso, haz clic en Paso a paso arriba. ¿Te quedó alguna duda? Mira el video."]
  ];

  const IDX = { en: 1, es: 2 };
  const norm = s => s.replace(/\s+/g, " ").trim();
  const MAPA = { en: new Map(), es: new Map() };
  const REVERSO = new Map(); // tradução -> português (para voltar e para não traduzir de novo)
  D.forEach(l => { for (const k of ["en", "es"]) { const t = l[IDX[k]]; if (!t) continue; MAPA[k].set(norm(l[0]), t); REVERSO.set(norm(t), norm(l[0])); } });

  const nav = (navigator.language || "pt").toLowerCase();
  let lang = /^en/.test(nav) ? "en" : /^es/.test(nav) ? "es" : "pt";
  const ATTRS = ["placeholder", "title", "aria-label"];
  const PULAR = "script,style,textarea,svg,#highlight,#raw,#chat-log .msg.me,.mono.raw,#ld-txt";
  const PULAR_ATTR = "#highlight,#raw,#chat-log .msg.me,.mono.raw,#ld-txt"; // o placeholder do campo é traduzido; o texto digitado, nunca

  // Textos montados na hora: "3 de 16" (passo a passo)
  const PADROES = [[/^(\d+) de (\d+)$/, { en: "$1 of $2", es: "$1 de $2" }, /^(\d+) of (\d+)$/]];
  function traduz(texto) {
    const n = norm(texto); if (!n) return null;
    for (const [pt, alvo, en] of PADROES) {
      if (lang === "en" && pt.test(n)) return n.replace(pt, alvo.en);
      if (lang !== "en" && en.test(n)) return n.replace(en, "$1 de $2");
    }
    const pt = REVERSO.get(n) || n; // o texto pode já estar em outro idioma
    if (lang === "pt") return REVERSO.has(n) ? pt : null;
    const t = MAPA[lang].get(pt);
    return t && t !== n ? t : null;
  }
  function trocaTexto(no) {
    if (!no.parentElement || no.parentElement.closest(PULAR)) return;
    const t = traduz(no.nodeValue); if (t === null) return;
    const ini = no.nodeValue.match(/^\s*/)[0], fim = no.nodeValue.match(/\s*$/)[0];
    const novo = ini + t + fim; if (novo !== no.nodeValue) no.nodeValue = novo;
  }
  function trocaAttrs(el) {
    if (el.closest(PULAR_ATTR)) return;
    for (const a of ATTRS) { const v = el.getAttribute(a); if (!v) continue; const t = traduz(v); if (t !== null && t !== v) el.setAttribute(a, t); }
  }
  function aplicar(raiz) {
    if (!raiz) return;
    if (raiz.nodeType === 3) { trocaTexto(raiz); return; }
    if (raiz.nodeType !== 1) return;
    if (raiz.matches) trocaAttrs(raiz);
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) trocaTexto(n);
    raiz.querySelectorAll && raiz.querySelectorAll("[placeholder],[title],[aria-label]").forEach(trocaAttrs);
  }
  // O que aparece depois (resultado, janelas, passo a passo) também é traduzido
  let mo = null;
  function vigiar() {
    if (mo || typeof MutationObserver === "undefined") return;
    mo = new MutationObserver(lista => {
      if (lang === "pt") return;
      for (const m of lista) {
        if (m.type === "characterData") trocaTexto(m.target);
        else if (m.type === "attributes") trocaAttrs(m.target);
        else m.addedNodes.forEach(aplicar);
      }
    });
    mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function definir(l) {
    lang = IDX[l] || l === "pt" ? l : "pt";
    document.documentElement.lang = lang === "pt" ? "pt-BR" : lang;
    aplicar(document.body);
    document.querySelectorAll("#lang-seg [data-l]").forEach(b => b.classList.toggle("on", b.dataset.l === lang));
  }
  function iniciar() {
    const seg = document.getElementById("lang-seg");
    if (seg) seg.addEventListener("click", e => { const b = e.target.closest("[data-l]"); if (b) definir(b.dataset.l); });
    vigiar();
    definir(lang);
  }
  K.i18n = { definir, idioma: () => lang, traduz: t => (lang === "pt" ? t : (MAPA[lang].get(norm(t)) || t)), total: D.length };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})(window.ISCA = window.ISCA || {});
