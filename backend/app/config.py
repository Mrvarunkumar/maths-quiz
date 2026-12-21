import os
from pathlib import Path
from dotenv import load_dotenv

# Load backend/.env explicitly so it works regardless of the process working directory.
# Real environment variables (Render dashboard, shell) always take priority.
load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=False)


def _database_url() -> str:
    raw = os.getenv("DATABASE_URL", "sqlite:///./mathquest.db")
    if raw.startswith("postgresql://"):
        raw = raw.replace("postgresql://", "postgresql+psycopg://", 1)
    return raw


DATABASE_URL = _database_url()
SECRET_KEY = os.getenv("SECRET_KEY", "local-development-secret-change-before-deploy")
ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "change-me-now")
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173").rstrip("/")


def get_frontend_origin() -> str:
    """Read FRONTEND_ORIGIN at request time so QR links update without killing the server."""
    load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=False)
    return os.getenv("FRONTEND_ORIGIN", FRONTEND_ORIGIN).rstrip("/")
CORS_ORIGINS = [x.strip() for x in os.getenv("CORS_ORIGINS", FRONTEND_ORIGIN).split(",") if x.strip()]
# Allows any local dev/static-server port and common private LAN addresses to call the API.
# Override with an empty string in backend/.env to disable this convenience regex.
CORS_ORIGIN_REGEX = os.getenv(
    "CORS_ORIGIN_REGEX",
    r"http://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?",
)
EVENT_NAME = os.getenv("EVENT_NAME", "MathQuest 2026")
TOKEN_EXPIRE_HOURS = int(os.getenv("TOKEN_EXPIRE_HOURS", "24"))
