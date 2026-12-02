@echo off
title Fish Classifier - Python AI Service (Port 8001)
cd /d "%~dp0ai-service"

echo ========================================================
echo  Fish Species Classifier - Python FastAPI AI Service
echo ========================================================

if exist venv\Scripts\activate.bat (
    echo Activating Python virtual environment...
    call venv\Scripts\activate.bat
)

python -m uvicorn main:app --host 127.0.0.1 --port 8001 --reload
if %errorlevel% neq 0 (
    echo.
    echo [Error] Failed to start Python AI Service on port 8001.
)
pause
