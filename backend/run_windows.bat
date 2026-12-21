@echo off
setlocal
cd /d %~dp0
if not exist .venv (
  py -3.12 -m venv .venv
  if errorlevel 1 (
    echo Python 3.12 was not found. Install Python 3.12 and enable the Python Launcher.
    pause
    exit /b 1
  )
)
call .venv\Scripts\activate.bat
python -m pip install --upgrade pip
pip install -r requirements.txt
if not exist .env copy .env.example .env
echo.
echo IMPORTANT: Edit backend .env and set Neon DATABASE_URL, SECRET_KEY and ADMIN_PASSWORD.
echo Starting MathQuest FastAPI at http://127.0.0.1:8000
uvicorn app.main:app --host 0.0.0.0 --port 8000
pause
