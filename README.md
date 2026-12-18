# blockchain-for-freelance

Simple demo project: Flask backend + static frontend.

## Quick start (Windows)

Double-click `run.bat`, or run it from a terminal:

```bat
cd C:\Users\admin\Desktop\BlockChain-freelance-blockchain
run.bat
```

It automatically sets up `venv` if needed, starts the Flask server on `http://127.0.0.1:5000`, and opens the UI in your browser.

## Manual start (Windows PowerShell)

1. Activate virtualenv and install deps (only once):

```powershell
cd 'C:\Users\admin\Desktop\BlockChain-freelance-blockchain'
& '.\venv\Scripts\Activate.ps1'
pip install -r requirements.txt
```

2. Start backend + frontend together (`http://127.0.0.1:5000`):

```powershell
python blockchain.py 5000
```

(Or use `python node.py 5000`, or run `.\start-servers.ps1` to launch the backend on port `5000` and a static frontend server on port `8000`.)
