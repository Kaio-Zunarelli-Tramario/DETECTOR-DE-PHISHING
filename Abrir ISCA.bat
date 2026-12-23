@echo off
REM Abre o ISCA num servidor local (so no seu PC: 127.0.0.1). Se nao houver Python ou der erro, abre o arquivo direto.
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 goto arquivo
python -I "%~dp0tools\servidor.py"
if errorlevel 1 goto arquivo
goto fim
:arquivo
start "" "%~dp0index.html"
:fim
