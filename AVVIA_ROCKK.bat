@echo off
title ROCKK STYLE - FIREWORKS ART CREATOR
cd /d "%~dp0"
if exist "dist\ROCKK STYLE\ROCKK STYLE.exe" (
  start "" "dist\ROCKK STYLE\ROCKK STYLE.exe"
  exit /b 0
)
set PORT=8080
set HOST=127.0.0.1
where node >nul 2>nul
if errorlevel 1 (
  echo Programma non trovato e Node.js assente.
  echo Estrai ROCKK-STYLE-win64.zip e apri "ROCKK STYLE.exe".
  pause
  exit /b 1
)
if not exist "data" mkdir "data"
start "" powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:8080'"
echo Avvio ROCKK STYLE (modo browser)...
echo Non chiudere questa finestra mentre usi il programma.
node server\server.js
pause
