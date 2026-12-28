@echo off
rem Accesso remoto con Tailscale: accesso-remoto.cmd --attiva o --disattiva. Chiede l'amministratore.
title BioFrame - accesso remoto
net session >nul 2>&1
if errorlevel 1 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -ArgumentList '%~1' -Verb RunAs"
  exit /b
)
"%~dp0..\node\node.exe" "%~dp0remoto.mjs" %1
echo.
pause
