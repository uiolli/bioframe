@echo off
cd /d "%~dp0"
set "ROOT=%~dp0"
echo Avvio BioFrame...
start "BioFrame Backend" cmd /k "cd /d "%ROOT%backend" && npm run dev"
timeout /t 3 /nobreak >nul
start "BioFrame Frontend" cmd /k "cd /d "%ROOT%frontend" && npm run dev"
timeout /t 3 /nobreak >nul
echo.
echo Backend:  http://localhost:3001
echo Frontend: http://localhost:5173
echo.
start "" "http://localhost:5173"
