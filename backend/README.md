# MathQuest backend — Python FastAPI + Neon PostgreSQL

This folder contains the complete application backend. It is implemented in **Python using FastAPI**. There is no Node.js, Express, PHP, or other backend server in this project. Node.js is only required for the React/Vite frontend build.

## Components

- `app/main.py` — FastAPI application, startup checks, CORS, router registration.
- `app/routers/public.py` — participant registration, QR question start, timer/answer enforcement, forfeiture.
- `app/routers/admin.py` — administrator login, question management, QR PNG generation, participants, attempts, leaderboard, settings, CSV export.
- `app/models.py` — SQLAlchemy models and database-level uniqueness rule for one attempt per participant/question.
- `app/database.py` — SQLAlchemy engine and session dependency.
- `app/security.py` — signed JWT sessions, device binding, password comparison and token helpers.
- `app/schemas.py` — Pydantic request validation.
- `neon_schema.sql` — PostgreSQL reference schema.

## Windows setup (Python 3.12)

Open PowerShell or Command Prompt:

```powershell
cd mathquest\backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env
```

Edit `.env` and set your actual Neon connection string and strong secrets:

```env
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST/DBNAME?sslmode=require
SECRET_KEY=GENERATE_A_RANDOM_SECRET_AT_LEAST_32_CHARACTERS
ADMIN_USERNAME=mathquest-admin
ADMIN_PASSWORD=USE_A_LONG_UNIQUE_PASSWORD
FRONTEND_ORIGIN=http://localhost:5173
CORS_ORIGINS=http://localhost:5173
EVENT_NAME=MathQuest 2026
```

Generate a secret with:

```powershell
py -c "import secrets; print(secrets.token_urlsafe(48))"
```

Start the API from this `backend` folder:

```powershell
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Or run `run_windows.bat` after configuring `.env`.

## Verify it

- API status and database readiness: `http://127.0.0.1:8000/api/health`
- Interactive Swagger documentation: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

The health response should contain `"status": "ok"` and `"database": "connected"`. If the database is unreachable, the endpoint returns HTTP 503.

## Run with Uvicorn in production

Use a process manager or service to keep this process running. Example command (do not use `--reload` in production):

```powershell
uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2
```

For IIS, configure URL Rewrite + ARR to proxy `/api/*` to `http://127.0.0.1:8000/api/*`. Keep the Neon connection string and secrets only in this backend `.env`; never put them in Vite variables or frontend files.

## Important security behaviour

The database has a unique constraint on `(participant_id, question_id)`. The attempt record is created when a question starts, so an answer, wrong answer, timeout, detected tab switch, page exit or lost browser session cannot create a second attempt for that same participant and question. The backend checks the deadline when an answer is submitted; the frontend countdown is only a display.

A browser cannot guarantee screenshot or external-camera blocking. Fullscreen and page-visibility detection are best-effort client controls, not a substitute for the backend attempt rule.
