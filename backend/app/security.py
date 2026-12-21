from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import secrets
import jwt
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from .config import SECRET_KEY, TOKEN_EXPIRE_HOURS, ADMIN_USERNAME, ADMIN_PASSWORD
from .database import get_db
from .models import Participant

bearer = HTTPBearer(auto_error=False)


def digest(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def create_token(subject: str, token_type: str, extra: dict | None = None) -> str:
    now = datetime.now(timezone.utc)
    payload = {"sub": subject, "type": token_type, "iat": now, "exp": now + timedelta(hours=TOKEN_EXPIRE_HOURS)}
    if extra:
        payload.update(extra)
    return jwt.encode(payload, SECRET_KEY, algorithm="HS256")


def decode_token(token: str, expected_type: str) -> dict:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        if payload.get("type") != expected_type:
            raise ValueError("Wrong token type")
        return payload
    except Exception:
        raise HTTPException(status_code=401, detail="Session expired or invalid. Please register again or sign in.")


def get_current_participant(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> Participant:
    if not credentials:
        raise HTTPException(status_code=401, detail="Participant registration is required.")
    payload = decode_token(credentials.credentials, "participant")
    participant = db.get(Participant, int(payload["sub"]))
    request_device_id = request.headers.get("X-Device-ID", "")
    token_device_id = str(payload.get("device_id", ""))
    if (not participant or not request_device_id or not hmac.compare_digest(request_device_id, token_device_id)
            or not hmac.compare_digest(participant.device_hash, digest(request_device_id))):
        raise HTTPException(status_code=401, detail="This participant session is not valid on this device.")
    return participant


def get_current_admin(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> str:
    if not credentials:
        raise HTTPException(status_code=401, detail="Admin login required.")
    payload = decode_token(credentials.credentials, "admin")
    if payload.get("sub") != ADMIN_USERNAME:
        raise HTTPException(status_code=401, detail="Invalid admin session.")
    return str(payload["sub"])


def verify_admin_password(password: str) -> bool:
    return hmac.compare_digest(password.encode(), ADMIN_PASSWORD.encode())


def new_public_code() -> str:
    return "MQ26-" + secrets.token_hex(3).upper()
