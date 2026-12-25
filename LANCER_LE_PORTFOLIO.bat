@echo off
cd /d "%~dp0"
if not exist dist\index.html (echo Dossier dist absent : lancez npm install puis npm run build.& pause & exit /b 1)
set ASTRA_OUVRIR=1
node server.mjs || pause
