from datetime import datetime, timezone, timedelta
import secrets
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from sqlalchemy import text
from ..database import get_db
from ..models import Participant, EventSettings, Question, QuizAttempt
from ..schemas import RegisterRequest, StartAttemptRequest, SubmitAnswerRequest, ViolationRequest
from ..security import create_token, digest, new_public_code, get_current_participant

router = APIRouter(prefix="/api", tags=["participant"])


def get_settings(db: Session) -> EventSettings:
    settings = db.get(EventSettings, 1)
    if not settings:
        settings = EventSettings(id=1)
        db.add(settings)
        db.commit()
        db.refresh(settings)
    return settings


def distance_meters(lat1, lon1, lat2, lon2):
    from math import radians, sin, cos, asin, sqrt
    dlat, dlon = radians(lat2 - lat1), radians(lon2 - lon1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlon / 2) ** 2
    return 6371000 * 2 * asin(sqrt(a))


@router.get("/health")
def health(db: Session = Depends(get_db)):
    """Readiness check that confirms both FastAPI and the configured database are reachable."""
    try:
        db.execute(text("SELECT 1"))
    except Exception:
        raise HTTPException(status_code=503, detail="MathQuest API is running, but the database connection is unavailable.")
    return {"status": "ok", "service": "MathQuest FastAPI", "database": "connected"}


@router.get("/public-config")
def public_config(db: Session = Depends(get_db)):
    s = get_settings(db)
    from ..config import EVENT_NAME
    return {
        "event_name": EVENT_NAME,
        "event_open": s.event_open,
        "geofence_enabled": s.geofence_enabled,
        "require_fullscreen": s.require_fullscreen,
        "lock_on_tab_switch": s.lock_on_tab_switch,
    }


@router.post("/participants/register")
def register(body: RegisterRequest, db: Session = Depends(get_db)):
    existing_phone = db.query(Participant).filter(Participant.phone == body.phone).first()
    if existing_phone:
        raise HTTPException(status_code=409, detail="This phone number is already registered. Continue on the original browser/device; a second registration is not allowed.")
    existing_usn = db.query(Participant).filter(Participant.usn == body.usn).first()
    if existing_usn:
        raise HTTPException(status_code=409, detail="This USN is already registered. Continue on the original browser/device; a second registration is not allowed.")
    code = new_public_code()
    for _ in range(4):
        if not db.query(Participant).filter(Participant.public_code == code).first():
            break
        code = new_public_code()
    participant = Participant(
        public_code=code,
        full_name=body.name.strip(),
        usn=body.usn,
        phone=body.phone,
        device_hash=digest(body.device_id),
    )
    db.add(participant)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="This phone number, USN, or participant registration is already in use.")
    db.refresh(participant)
    token = create_token(str(participant.id), "participant", {"device_id": body.device_id})
    return {
        "token": token,
        "participant": {
            "id": participant.id,
            "participant_code": participant.public_code,
            "name": participant.full_name,
            "usn": participant.usn,
            "phone": participant.phone,
        },
    }


@router.post("/attempts/start")
def start_attempt(
    body: StartAttemptRequest,
    participant: Participant = Depends(get_current_participant),
    db: Session = Depends(get_db),
):
    settings = get_settings(db)
    if not settings.event_open:
        raise HTTPException(status_code=403, detail="The treasure hunt is not open right now.")
    question = db.query(Question).filter(Question.qr_token == body.qr_token, Question.active.is_(True)).first()
    if not question:
        raise HTTPException(status_code=404, detail="This QR code is invalid or the question is unavailable.")

    if settings.geofence_enabled:
        if body.latitude is None or body.longitude is None or settings.latitude is None or settings.longitude is None:
            raise HTTPException(status_code=403, detail="Campus location verification is required to open this question.")
        distance = distance_meters(settings.latitude, settings.longitude, body.latitude, body.longitude)
        if distance > settings.radius_meters:
            raise HTTPException(status_code=403, detail="You must be inside the campus event area to open this question.")

    existing = db.query(QuizAttempt).filter(
        QuizAttempt.participant_id == participant.id,
        QuizAttempt.question_id == question.id,
    ).first()
    if existing:
        raise HTTPException(status_code=409, detail="ATTEMPT_USED: This question has already been consumed. There is no second chance.")

    now = datetime.now(timezone.utc)
    secret = secrets.token_urlsafe(32)
    attempt = QuizAttempt(
        participant_id=participant.id,
        question_id=question.id,
        status="started",
        secret_hash=digest(secret),
        started_at=now,
        deadline_at=now + timedelta(seconds=question.timer_seconds),
    )
    db.add(attempt)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="ATTEMPT_USED: This question has already been consumed. There is no second chance.")
    db.refresh(attempt)
    return {
        "attempt_id": attempt.id,
        "attempt_secret": secret,
        "deadline_at": attempt.deadline_at.isoformat(),
        "server_now": now.isoformat(),
        "timer_seconds": question.timer_seconds,
        "points": question.points,
        "question": {
            "title": question.title,
            "prompt": question.prompt,
            "options": {"A": question.option_a, "B": question.option_b, "C": question.option_c, "D": question.option_d},
        },
    }


@router.post("/attempts/{attempt_id}/submit")
def submit_answer(
    attempt_id: int,
    body: SubmitAnswerRequest,
    participant: Participant = Depends(get_current_participant),
    db: Session = Depends(get_db),
):
    attempt = db.query(QuizAttempt).filter(QuizAttempt.id == attempt_id, QuizAttempt.participant_id == participant.id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found.")
    if attempt.status != "started":
        raise HTTPException(status_code=409, detail="This attempt is already closed.")
    if digest(body.attempt_secret) != attempt.secret_hash:
        raise HTTPException(status_code=403, detail="Invalid attempt key. Refreshing or re-entering cannot restore a question.")
    now = datetime.now(timezone.utc)
    deadline = attempt.deadline_at
    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=timezone.utc)
    if now > deadline:
        attempt.status, attempt.close_reason, attempt.ended_at = "expired", "timer_expired", now
        db.commit()
        raise HTTPException(status_code=410, detail="Time is up. Your attempt has been consumed.")
    question = db.get(Question, attempt.question_id)
    correct = body.selected_option == question.correct_option
    attempt.selected_option = body.selected_option
    attempt.is_correct = correct
    attempt.points_awarded = question.points if correct else 0
    attempt.status = "submitted"
    attempt.close_reason = "answered"
    attempt.ended_at = now
    db.commit()
    return {
        "status": "submitted",
        "is_correct": correct,
        "points_awarded": attempt.points_awarded,
        "message": "Correct answer! Points added." if correct else "Not quite. Your attempt is closed.",
    }


@router.post("/attempts/{attempt_id}/violation")
def close_for_violation(
    attempt_id: int,
    body: ViolationRequest,
    participant: Participant = Depends(get_current_participant),
    db: Session = Depends(get_db),
):
    attempt = db.query(QuizAttempt).filter(QuizAttempt.id == attempt_id, QuizAttempt.participant_id == participant.id).first()
    if not attempt:
        raise HTTPException(status_code=404, detail="Attempt not found.")
    if attempt.status != "started":
        return {"status": attempt.status}
    if digest(body.attempt_secret) != attempt.secret_hash:
        raise HTTPException(status_code=403, detail="Invalid attempt key.")
    now = datetime.now(timezone.utc)
    deadline = attempt.deadline_at
    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=timezone.utc)
    attempt.status = "expired" if now > deadline else "abandoned"
    attempt.close_reason = body.reason[:40]
    attempt.ended_at = now
    attempt.points_awarded = 0
    db.commit()
    return {"status": attempt.status, "message": "Your attempt has been permanently closed."}
