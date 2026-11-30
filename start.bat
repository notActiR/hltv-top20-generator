@echo off
chcp 65001 >nul
cd /d "%~dp0"
set PORT=8765
echo ==========================================
echo   HLTV Top 20 Card Generator Started
echo   URL: http://localhost:%PORT%/
echo   Press Ctrl+C or close this window to stop
echo ==========================================
start "" "http://localhost:%PORT%/"
python -m http.server %PORT%
