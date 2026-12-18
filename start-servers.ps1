# Start both backend and frontend servers for the project.
# Usage: Open PowerShell in this folder and run: .\start-servers.ps1
# If execution is blocked, run: Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser -Force

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
Set-Location $scriptDir

Write-Output "Working directory: $scriptDir"

# Create virtual environment if it doesn't exist
if (!(Test-Path -Path ".\venv")) {
	Write-Output "Creating virtual environment..."
	python -m venv venv
}

$python = Join-Path $scriptDir "venv\Scripts\python.exe"
if (!(Test-Path $python)) {
	Write-Error "Python executable not found at $python. Ensure Python is installed and on PATH."
	exit 1
}

Write-Output "Upgrading pip and installing requirements (if any)..."
& $python -m pip install --upgrade pip
if (Test-Path ".\requirements.txt") {
	& $python -m pip install -r .\requirements.txt
} else {
	Write-Output "No requirements.txt found; skipping pip install."
}

# Start backend (Flask app)
Write-Output "Starting backend (blockchain.py) on port 5000..."
$backend = Start-Process -FilePath $python -ArgumentList "blockchain.py" -PassThru

# Start a simple static HTTP server for the frontend on port 8000
Write-Output "Starting static frontend server on port 8000..."
$frontend = Start-Process -FilePath $python -ArgumentList @("-m","http.server","8000","--directory","frontend") -PassThru

Write-Output "Servers started. Backend PID: $($backend.Id), Frontend PID: $($frontend.Id)"
Write-Output "Open http://localhost:8000 to view the frontend. Backend API is at http://127.0.0.1:5000"
Write-Output "To stop the servers run: Stop-Process -Id $($backend.Id), $($frontend.Id)"
