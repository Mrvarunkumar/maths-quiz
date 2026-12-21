# MathQuest 2026 — QR Mathematics Day Treasure Hunt

A full-stack campus treasure-hunt project with a 3D mathematics-themed React frontend, a **Python FastAPI backend (the only backend; no Node.js/Express server)**, Neon PostgreSQL support, QR poster generation, timed questions, one-attempt enforcement, participant device sessions, admin controls, and a live leaderboard. Node.js is used only to install/build the React frontend.

## What's included

- **Public event site:** responsive landing page, mathematical 3D background, mobile participant registration, and QR deep links.
- **Participant flow:** scan a question QR, register with name and mobile number, receive a unique `MQ26-XXXXXX` participant code, then start the question.
- **One attempt per participant per question:** enforced with a PostgreSQL `UNIQUE (participant_id, question_id)` constraint. The attempt is consumed when the server creates it, not when the answer is submitted.
- **Server-authoritative timer:** the API stores the deadline and checks it again when an answer is submitted.
- **Attempt forfeits:** tab/app visibility changes, fullscreen exit (when enabled), page exit, timeout, refresh, and re-entry cannot restore the same question.
- **Admin dashboard:** overview metrics, question editor, QR poster download, participant directory, attempts, leaderboard, event pause/resume, fullscreen/tab-switch controls, and optional campus geofence.
- **Results export:** CSV download for event records.
- **Neon-ready database:** SQLAlchemy creates the tables on first API startup. A reference PostgreSQL schema is in `backend/neon_schema.sql`.

## Project structure

```text
mathquest/
├── README.md
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── config.py
│   │   ├── database.py
│   │   ├── models.py
│   │   ├── schemas.py
│   │   ├── security.py
│   │   └── routers/
│   │       ├── public.py
│   │       └── admin.py
│   ├── neon_schema.sql
│   ├── README.md
│   ├── requirements.txt
│   ├── .env.example
│   └── Dockerfile
└── frontend/
    ├── src/
    │   ├── components/MathBackdrop.jsx
    │   ├── lib/api.js
    │   ├── pages/Home.jsx
    │   ├── pages/Participant.jsx
    │   ├── pages/Admin.jsx
    │   ├── main.jsx
    │   └── styles.css
    ├── package.json
    └── .env.example
```

---

# 1. Create your Neon database

1. Open [Neon](https://neon.tech/) and create a project.
2. Choose a region close to your users (for a college event in India, choose an available region with low latency to India).
3. Open **Connect** in the Neon project and copy the PostgreSQL connection string.
4. Keep the SSL requirement in the connection string (`sslmode=require`).
5. Do not paste the connection string into frontend files or commit it to GitHub.

The connection string should look similar to:

```text
postgresql://USER:PASSWORD@HOST/DBNAME?sslmode=require
```

In `backend/.env`, use the SQLAlchemy psycopg format:

```text
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST/DBNAME?sslmode=require
```

The backend automatically creates its tables at first startup. You may also inspect or manually execute `backend/neon_schema.sql` using Neon's SQL Editor. Do **not** run both a different manually edited schema and an incompatible older application version.

# 2. Backend setup — Windows 10/11

Install Python 3.12 (recommended). Open PowerShell or Command Prompt:

```powershell
cd mathquest\backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env
```

Edit `backend/.env` and set at least:

```env
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST/DBNAME?sslmode=require
SECRET_KEY=PASTE_A_LONG_RANDOM_SECRET_HERE
ADMIN_USERNAME=mathquest-admin
ADMIN_PASSWORD=USE_A_LONG_UNIQUE_PASSWORD_HERE
FRONTEND_ORIGIN=http://localhost:5173
CORS_ORIGINS=http://localhost:5173
EVENT_NAME=MathQuest 2026
```

The API intentionally refuses to start with a placeholder/weak secret or admin password. Replace both values before the first run.

Generate a secret key in PowerShell:

```powershell
py -c "import secrets; print(secrets.token_urlsafe(48))"
```

Run the API:

```powershell
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Check:

- Health + Neon database connectivity: `http://127.0.0.1:8000/api/health`
- API docs: `http://127.0.0.1:8000/docs`

For a quicker Windows setup, run `backend\run_windows.bat`. It creates a virtual environment, installs dependencies, and starts the API. You must still edit `.env` with the Neon URL and strong admin credentials before using it for an event.

## PowerShell activation policy note

If PowerShell blocks virtual-environment activation, use Command Prompt and run:

```bat
.venv\Scripts\activate.bat
```

Or temporarily allow activation in the current PowerShell window:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

# 3. Frontend setup

Install Node.js 20 LTS or later. Open a second terminal:

```powershell
cd mathquest\frontend
npm install
npm run dev
```

`VITE_API_URL` is optional. If it is not set, the Vite dev server calls `http://localhost:8000`, while the built frontend served by FastAPI calls its own origin. Only create `frontend/.env` when the API is on a different origin (for example, a deployed API domain).

Install and run:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

The QR code deep links are generated using `FRONTEND_ORIGIN` from the backend environment. `localhost` only works on the computer running the app; when scanning from a phone, set it to a reachable LAN address such as `http://172.16.3.127:5173` (or your public frontend URL) and restart the backend before re-downloading the QR posters.

# 4. First admin login and creating QR posters

1. Open `http://localhost:5173/admin`.
2. Sign in with `ADMIN_USERNAME` and `ADMIN_PASSWORD` from `backend/.env`.
3. Open **Question studio**.
4. Select **New question** and enter the prompt, four options, correct option, timer seconds, and points.
5. Save the question. The backend creates an unguessable QR token.
6. Select **View / print** and download the PNG QR code.
7. Print and place each QR at its designated campus checkpoint.

The QR encodes a URL similar to:

```text
https://YOUR-FRONTEND-DOMAIN/play/UNGUESSABLE_RANDOM_TOKEN
```

The QR itself does not contain the question text or the correct answer. The question is only returned after a registered participant starts an eligible attempt.

# 5. Participant journey

1. Participant scans a QR with the ordinary phone camera.
2. The browser opens `/play/{qr-token}`.
3. On the first QR, the participant enters name and mobile number. The API creates a participant code and binds the session to the device/browser ID.
4. The participant taps **Start one-time challenge**. If enabled, the page enters fullscreen and asks for campus location.
5. The backend atomically creates the attempt and returns the question and a one-time attempt secret.
6. The countdown is based on the backend deadline.
7. A correct answer receives the question's points; a wrong answer receives zero.
8. The attempt is permanently consumed on start. A timeout, tab/app switch, page exit, refresh, or re-scan cannot restore it.
9. The participant scans another QR and repeats with the same participant identity.

# 6. Important game/security settings

In **Admin → Security & rules**:

- **Event availability:** pause or open the whole hunt.
- **Fullscreen required:** participant must enter fullscreen before an attempt can begin. Exiting fullscreen consumes the attempt.
- **Lock on tab switch:** a hidden browser page consumes the attempt. This may also trigger on some mobile OS/browser interruptions, so test the exact phones and browsers you will use.
- **Campus geofence:** set the college latitude, longitude, and allowed radius. The browser requests location permission before a question is returned.
- **Reset event data:** at the bottom of the page, **Delete all participants & questions** permanently removes every participant, question, attempt, and leaderboard row from the database. It requires typing `DELETE` to confirm. Event settings are kept, and the admin tables refresh automatically.

For a campus geofence, use a GPS coordinate for the central event area and choose a radius that covers the intended checkpoints. Test at the campus edge before the event. GPS is approximate and may vary by phone and indoor conditions.

## What the website can and cannot prevent

**Enforced by the backend:** duplicate attempts for the same participant and question, answer submission after the deadline, attempts from another participant ID, and question access without a valid QR token and participant session.

**Best-effort browser protections:** fullscreen requirement, detection of page visibility/tab switching, attempt forfeiture on page exit, and a repeated participant/session watermark with a changing timestamp over the question.

**Not technically guaranteed by a normal website:** blocking every screenshot, screen recording, camera capture, or photograph taken with another phone. A browser generally cannot reliably detect or disable screenshots. A static printed QR code also cannot distinguish a genuine scan from a photograph of that same QR code.

To reduce QR-photo sharing, enable campus geofencing. This can block a photo-based scan made outside the campus radius, but it cannot distinguish a printed QR from a photograph when both are used inside the allowed area. For stronger physical-presence assurance, use staff-supervised checkpoints or replace static posters with QR codes shown on controlled displays and rotated frequently. A rotating code cannot be securely represented by a permanently printed QR poster.

The participant registration currently uses name + mobile number without SMS OTP. It prevents duplicate registration of the same stored phone number and binds the session to the original browser/device, but it does not prove ownership of the phone number. Add an SMS OTP provider before treating mobile number as verified identity.

# 7. Deploying the app

Recommended simple deployment:

- **Database:** Neon PostgreSQL.
- **Backend:** a Python host that supports FastAPI (for example, Render, Railway, or your own Windows/IIS server with a reverse proxy).
- **Frontend:** Vercel, Netlify, or your college IIS static website hosting.

Set production environment values:

Backend:

```env
DATABASE_URL=postgresql+psycopg://...?...sslmode=require
SECRET_KEY=YOUR_NEW_RANDOM_PRODUCTION_SECRET
ADMIN_USERNAME=YOUR_ADMIN_USERNAME
ADMIN_PASSWORD=YOUR_LONG_UNIQUE_ADMIN_PASSWORD
FRONTEND_ORIGIN=https://your-frontend-domain.example
CORS_ORIGINS=https://your-frontend-domain.example
EVENT_NAME=MathQuest 2026
```

Frontend build environment:

```env
VITE_API_URL=https://your-api-domain.example
```

Build the frontend:

```powershell
npm run build
```

Upload the contents of `frontend/dist` to your static host. SPA rewrite examples are included for Vercel (`frontend/vercel.json`), Netlify (`frontend/public/_redirects`), and IIS (`frontend/public/web.config`) so direct QR links such as `/play/<token>` resolve to the React app. For IIS, keep the `/api/*` reverse-proxy rule ahead of the SPA fallback. Run the backend with:

```powershell
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Use HTTPS for both frontend and API. Browser geolocation requires a secure context (HTTPS, except localhost). Never expose Neon credentials, the backend `.env`, the admin password, or `SECRET_KEY` in the frontend build.

## If hosting on a Windows college server

- Serve `frontend/dist` as the IIS website content.
- Run FastAPI as a Windows service or managed process on `127.0.0.1:8000`.
- Configure IIS URL Rewrite + ARR reverse proxy so `/api/*` is forwarded to the FastAPI service.
- Set `VITE_API_URL` to the public API origin or same-origin API path used by your IIS proxy, then rebuild the frontend.
- Configure HTTPS and update `FRONTEND_ORIGIN` and `CORS_ORIGINS` to the actual public site origin.
- Keep Neon access restricted to the backend. Do not expose port 5432 to participants.

# 8. Important API routes

Participant/public:

- `GET /api/health`
- `GET /api/public-config`
- `POST /api/participants/register`
- `POST /api/attempts/start`
- `POST /api/attempts/{attempt_id}/submit`
- `POST /api/attempts/{attempt_id}/violation`

Admin (Bearer admin token required):

- `POST /api/admin/login`
- `GET /api/admin/overview`
- `GET/POST /api/admin/questions`
- `PATCH /api/admin/questions/{question_id}`
- `GET /api/admin/questions/{question_id}/qr.png`
- `GET /api/admin/participants`
- `GET /api/admin/leaderboard`
- `GET /api/admin/attempts`
- `GET/PUT /api/admin/settings`
- `GET /api/admin/export.csv`

# 9. Pre-event test checklist

- [ ] Set strong production admin credentials and a new secret key.
- [ ] Confirm Neon is the active database (`DATABASE_URL` points to Neon, not the local SQLite fallback).
- [ ] Register two test participants on separate phones.
- [ ] Create at least three questions with different timer durations.
- [ ] Download and test every printed QR from a phone camera.
- [ ] Verify correct answers award points and wrong answers award zero.
- [ ] Start a question and refresh: the question must not reappear.
- [ ] Start a question and switch tabs/apps: the attempt should close.
- [ ] Start a question and let the timer expire: the attempt should close.
- [ ] Scan the same QR again with the same participant: it must be denied.
- [ ] Scan a different QR with that participant: it should be allowed.
- [ ] Verify admin leaderboard refreshes and CSV export opens correctly.
- [ ] Test fullscreen and geolocation on the exact Android/iOS browsers participants will use.
- [ ] Confirm the public site and API are both HTTPS and reachable on campus Wi-Fi/mobile data.

## Notes

This is a production-oriented MVP starter, not a penetration-tested competition platform. Before a high-stakes event, add SMS OTP, rate limiting, backup/restore drills, monitoring, audit retention, and an administrator recovery procedure. Test with the actual Neon project and public hosting environment before printing QR posters.
