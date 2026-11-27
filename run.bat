@echo off
REM Surli AI Music Composition Studio - Single-Command Launcher
TITLE Surli Studio
cd /d "%~dp0"

echo ========================================================
echo   Starting Surli Studio (Backend + Frontend)...
echo ========================================================

python run.py %*

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo Launcher exited with code %ERRORLEVEL%.
    pause
)
