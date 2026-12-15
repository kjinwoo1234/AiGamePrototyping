@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist ".tools\node\node.exe" set "PATH=%~dp0.tools\node;%PATH%"
where node >nul 2>nul || (
  echo Node.js를 찾을 수 없습니다. AI에게 「web-prototype-setup.md를 읽고 세팅해 줘」라고 다시 요청하세요.
  pause
  exit /b 1
)
if not exist "node_modules" call npm install
call npm run dev -- --open
pause
