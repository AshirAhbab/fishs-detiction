@echo off
title Fish Classifier - Next.js Frontend (Port 3001)
cd /d "%~dp0frontend"

echo ========================================================
echo  Fish Species Classifier - Next.js Frontend
echo ========================================================

if not exist node_modules (
    echo Installing Frontend dependencies...
    call npm install
)

npm run dev
if %errorlevel% neq 0 (
    echo.
    echo [Error] Failed to start Next.js Frontend on port 3001.
)
pause
