@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo [디어리스트 챗] 로컬 서버를 시작합니다 (http://localhost:8787) ...
start "" "http://localhost:8787"
python -m http.server 8787
