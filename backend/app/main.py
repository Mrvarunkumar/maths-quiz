from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlalchemy import inspect, text
from .database import Base, engine, SessionLocal
from .models import EventSettings
from .config import CORS_ORIGINS, CORS_ORIGIN_REGEX, EVENT_NAME, SECRET_KEY, ADMIN_PASSWORD
from .routers import public, admin

FRONTEND_ROOT = Path(__file__).resolve().parents[2] / "frontend"
FRONTEND_DIST = FRONTEND_ROOT / "dist"
FRONTEND_DIR = FRONTEND_DIST if FRONTEND_DIST.exists() else FRONTEND_ROOT


def _ensure_participant_usn_column() -> None:
    """Backfill the USN column for existing databases created before USN was added."""
    with engine.begin() as conn:
        insp = inspect(conn)
        if "participants" not in insp.get_table_names():
            return
        cols = {c["name"] for c in insp.get_columns("participants")}
        if "usn" in cols:
            return
        col_type = "TEXT" if engine.dialect.name == "sqlite" else "VARCHAR(40)"
        conn.execute(text(f"ALTER TABLE participants ADD COLUMN usn {col_type}"))
        conn.execute(text("UPDATE participants SET usn = 'USN-' || id WHERE usn IS NULL OR usn = ''"))
        # Uniqueness is enforced by the model/index on fresh DBs; for upgraded DBs we add a unique index.
        idx_name = "ix_participants_usn"
        existing_idx = {i["name"] for i in insp.get_indexes("participants")}
        if idx_name not in existing_idx:
            conn.execute(text(f"CREATE UNIQUE INDEX IF NOT EXISTS {idx_name} ON participants (usn)"))


@asynccontextmanager
async def lifespan(app: FastAPI):
    if len(SECRET_KEY) < 32 or "replace-this" in SECRET_KEY or SECRET_KEY == "local-development-secret-change-before-deploy":
        raise RuntimeError(
            "Set SECRET_KEY (>=32 chars) as a Render Environment Variable or in backend/.env. "
            f"Current length: {len(SECRET_KEY)}."
        )
    if len(ADMIN_PASSWORD) < 8 or ADMIN_PASSWORD in {"change-me-now", "change-this-admin-password"}:
        raise RuntimeError(
            "Set ADMIN_PASSWORD (>=8 chars) as a Render Environment Variable or in backend/.env."
        )
    Base.metadata.create_all(bind=engine)
    _ensure_participant_usn_column()
    db = SessionLocal()
    try:
        if not db.get(EventSettings, 1):
            db.add(EventSettings(id=1))
            db.commit()
    finally:
        db.close()
    yield


app = FastAPI(title="MathQuest API", description=f"Secure QR Mathematics Day treasure hunt backend — {EVENT_NAME}", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_origin_regex=CORS_ORIGIN_REGEX or None,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Device-ID"],
)
app.include_router(public.router)
app.include_router(admin.router)

if (FRONTEND_DIR / "assets").is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIR / "assets"), name="assets")


@app.get("/status", include_in_schema=False)
def status():
    return {"service": "MathQuest API", "docs": "/docs", "status": "running"}


@app.get("/{full_path:path}", include_in_schema=False)
def frontend(full_path: str):
    """Serve the frontend (built dist or plain static frontend), including QR deep links."""
    index = FRONTEND_DIR / "index.html"
    if not index.exists():
        return {"service": "MathQuest API", "docs": "/docs", "status": "running", "frontend": "not found"}
    # Serve real files (js/css/images) directly; fall back to index.html for SPA/deep links.
    if full_path:
        candidate = (FRONTEND_DIR / full_path).resolve()
        if candidate.is_file() and FRONTEND_DIR.resolve() in candidate.parents:
            return FileResponse(candidate)
    return FileResponse(index)
