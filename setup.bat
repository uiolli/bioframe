@echo off
cd /d "%~dp0"
echo Installazione dipendenze BioFrame...
call npm install
call npm install --prefix backend
call npm install --prefix frontend
echo.
echo Setup completato. Usa start.bat per avviare l'app.
pause
