@echo off
cd /d "%~dp0"
echo BIST Yapi + USD yerel grafik ve tarayici baslatiliyor...
start "" http://localhost:3456
node server.js
pause
