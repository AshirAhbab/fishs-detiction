@echo off
title Fish Species Classifier - Local Runner
cd /d "%~dp0"

echo ===================================================================
echo   Fish Species Classifier - Deep Learning Based Recognition
echo   Frontend (Port 3001) -^> Node API (Port 5001) -^> AI Service (Port 8001)
echo ===================================================================
echo.

set "BASE_DIR=%~dp0"

echo [1/3] Starting Python FastAPI AI Service (Port 8001)...
start "AI Service [Port 8001]" cmd.exe /k "cd /d ""%BASE_DIR%ai-service"" && python -m uvicorn main:app --host 127.0.0.1 --port 8001 --reload"

ping 127.0.0.1 -n 3 >nul 2>&1

echo [2/3] Starting Node.js API Gateway (Port 5001)...
start "Node API [Port 5001]" cmd.exe /k "cd /d ""%BASE_DIR%node-api"" && npm run dev"

ping 127.0.0.1 -n 2 >nul 2>&1

echo [3/3] Starting Next.js Web Frontend (Port 3001)...
start "Frontend [Port 3001]" cmd.exe /k "cd /d ""%BASE_DIR%frontend"" && npm run dev"

ping 127.0.0.1 -n 4 >nul 2>&1

echo.
echo ===================================================================
echo   All 3 services have been launched successfully!
echo.
echo   Open your web browser at:
echo   --> http://localhost:3001
echo ===================================================================
echo.
powershell -NoProfile -Command "Start-Process 'http://localhost:3001'" >nul 2>&1
pause
