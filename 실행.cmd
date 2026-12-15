@chcp 65001 >nul
@echo off
cd /d "%~dp0"
title 게임 실행 중 - 이 창을 닫지 마세요
if exist ".tools\node\node.exe" set "PATH=%~dp0.tools\node;%PATH%"
set "npm_config_cache=%~dp0.tools\npm-cache"
set "npm_config_update_notifier=false"
if not exist "node_modules" call npm install
echo.
echo 이 창은 게임을 실행하는 창입니다. 게임을 하는 동안 닫지 마세요.
echo 이 창을 닫으면 게임도 꺼집니다. 다시 하려면 「실행.cmd」를 더블클릭하세요.
echo.
call npm run dev -- --open
