@echo off
chcp 65001 >nul
cd /d "%~dp0"
if "%~1"=="server" (
  echo 本地服务： http://127.0.0.1:8088/
  start "" http://127.0.0.1:8088/
  python -m http.server 8088
  exit /b
)
start "" "%~dp0index.html"