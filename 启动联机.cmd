@echo off
setlocal
cd /d "%~dp0"
title PRISM 05 - Game Host
where node.exe >nul 2>&1
if errorlevel 1 (
 echo Node.js 20+ is needed for multiplayer. The single HTML works offline.
 pause
 exit /b 1
)
set PORT=8787
echo PRISM 05 ^| Local host: http://localhost:8787
echo Keep this console open during play. Ctrl+C stops this host.
start "" "http://localhost:8787/"
node server.js
if errorlevel 1 pause
