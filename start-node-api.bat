@echo off
title Fish Classifier - Node.js API Gateway (Port 5001)
cd /d "%~dp0node-api"

echo ========================================================
echo  Fish Species Classifier - Node.js API Gateway
echo ========================================================

if not exist node_modules (
    echo Installing Node API dependencies...
    call npm install
)

npm run dev
if %errorlevel% neq 0 (
    echo.
    echo [Error] Failed to start Node API Gateway on port 5001.
)
pause
