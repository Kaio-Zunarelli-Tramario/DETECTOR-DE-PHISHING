@echo off
REM Abre a ISCA num servidor local (so no seu PC: 127.0.0.1). Se nao houver Python, abre o arquivo direto.
cd /d "%~dp0"
where python >nul 2>nul
if %errorlevel%==0 (
  start "" cmd /c "timeout /t 1 >nul & start http://127.0.0.1:8765/"
  echo ISCA rodando em http://127.0.0.1:8765  -  feche esta janela para encerrar.
  python -m http.server 8765 --bind 127.0.0.1
) else (
  start "" "%~dp0index.html"
)
