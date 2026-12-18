@echo off
setlocal
cd /d "%~dp0"

if not exist "venv\Scripts\python.exe" (
    echo Creating virtual environment...
    where py >nul 2>&1
    if %errorlevel%==0 (
        py -3.13 -m venv venv 2>nul || python -m venv venv
    ) else (
        python -m venv venv
    )
    if errorlevel 1 (
        echo Failed to create virtual environment. Ensure Python is installed.
        pause
        exit /b 1
    )
    echo Installing requirements...
    "venv\Scripts\python.exe" -m pip install -r requirements.txt
    if errorlevel 1 (
        echo Failed to install dependencies.
        pause
        exit /b 1
    )
)

echo Starting Blockchain Freelancing Platform on http://127.0.0.1:5000 ...
echo KEEP THIS WINDOW OPEN while using the website. Press Ctrl+C to stop.
start "" /b powershell -NoProfile -Command "Start-Sleep -Seconds 2; Start-Process 'http://127.0.0.1:5000'"
"venv\Scripts\python.exe" blockchain.py 5000
pause
