@echo off
cd /d "%~dp0"
echo ScoutIQ - open http://127.0.0.1:3030 once the server is ready.
echo Keep this window open while using ScoutIQ. Press Ctrl+C to stop.
node server.cjs
if errorlevel 1 pause
