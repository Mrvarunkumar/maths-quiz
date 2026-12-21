from datetime import datetime, timezone
from io import BytesIO
import secrets
import csv
from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import func
import qrcode
from ..database import get_db
from ..models import Participant, Question, QuizAttempt, EventSettings
from ..schemas import AdminLoginRequest, QuestionCreate, QuestionUpdate, ResetDataRequest, SettingsUpdate
from ..security import create_token, verify_admin_password, get_current_admin
from ..config import ADMIN_USERNAME, EVENT_NAME, get_frontend_origin

router = APIRouter(prefix="/api/admin", tags=["admin"])


def settings_row(db: Session) -> EventSettings:
    item = db.get(EventSettings, 1)
    if not item:
        item = EventSettings(id=1)
        db.add(item)
        db.commit()
        db.refresh(item)
    return item


def question_dict(q: Question):
    return {
        "id": q.id, "title": q.title, "prompt": q.prompt,
        "option_a": q.option_a, "option_b": q.option_b,
        "option_c": q.option_c, "option_d": q.option_d,
        "correct_option": q.correct_option, "timer_seconds": q.timer_seconds,
        "points": q.points, "active": q.active,
        "qr_url": f"{get_frontend_origin()}/play/{q.qr_token}",
        "created_at": q.created_at.isoformat() if q.created_at else None,
    }


@router.post("/login")
def login(body: AdminLoginRequest):
    if body.username != ADMIN_USERNAME or not verify_admin_password(body.password):
        raise HTTPException(status_code=401, detail="Incorrect admin username or password.")
    return {"token": create_token(ADMIN_USERNAME, "admin"), "username": ADMIN_USERNAME}


@router.get("/overview")
def overview(_: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    participants = db.query(func.count(Participant.id)).scalar() or 0
    questions = db.query(func.count(Question.id)).scalar() or 0
    attempts = db.query(func.count(QuizAttempt.id)).scalar() or 0
    correct = db.query(func.count(QuizAttempt.id)).filter(QuizAttempt.is_correct.is_(True)).scalar() or 0
    active = db.query(func.count(QuizAttempt.id)).filter(QuizAttempt.status == "started").scalar() or 0
    points = db.query(func.coalesce(func.sum(QuizAttempt.points_awarded), 0)).scalar() or 0
    return {"event_name": EVENT_NAME, "participants": participants, "questions": questions,
            "attempts": attempts, "correct_answers": correct, "active_attempts": active, "points_awarded": int(points)}


@router.get("/questions")
def list_questions(_: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    items = db.query(Question).order_by(Question.id.desc()).all()
    return [question_dict(q) for q in items]


@router.post("/questions")
def create_question(body: QuestionCreate, _: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    q = Question(**body.model_dump(), qr_token=secrets.token_urlsafe(32), active=True)
    db.add(q)
    db.commit()
    db.refresh(q)
    return question_dict(q)


@router.patch("/questions/{question_id}")
def update_question(question_id: int, body: QuestionUpdate, _: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    q = db.get(Question, question_id)
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")
    for key, value in body.model_dump().items():
        setattr(q, key, value)
    db.commit()
    db.refresh(q)
    return question_dict(q)


@router.get("/questions/{question_id}/qr.png")
def download_qr(question_id: int, _: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    q = db.get(Question, question_id)
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")
    target = f"{get_frontend_origin()}/play/{q.qr_token}"
    image = qrcode.make(target, box_size=12, border=3)
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    buffer.seek(0)
    return StreamingResponse(buffer, media_type="image/png", headers={"Content-Disposition": f'attachment; filename="mathquest-qr-{question_id:02d}.png"'})


@router.get("/participants")
def list_participants(_: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    people = db.query(Participant).order_by(Participant.created_at.desc()).all()
    result = []
    for p in people:
        attempts = db.query(QuizAttempt).filter(QuizAttempt.participant_id == p.id).all()
        result.append({"id": p.id, "participant_code": p.public_code, "name": p.full_name,
                       "usn": p.usn, "phone": p.phone, "attempts": len(attempts), "score": sum(a.points_awarded for a in attempts),
                       "registered_at": p.created_at.isoformat() if p.created_at else None})
    return result


@router.get("/leaderboard")
def leaderboard(_: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    people = db.query(Participant).all()
    rows = []
    for p in people:
        attempts = db.query(QuizAttempt).filter(QuizAttempt.participant_id == p.id).all()
        rows.append({"participant_code": p.public_code, "name": p.full_name,
                     "score": sum(a.points_awarded for a in attempts),
                     "correct": sum(1 for a in attempts if a.is_correct),
                     "attempted": len(attempts)})
    rows.sort(key=lambda r: (-r["score"], -r["correct"], r["name"].lower()))
    for index, row in enumerate(rows, start=1):
        row["rank"] = index
    return rows


@router.get("/attempts")
def attempts(_: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    records = db.query(QuizAttempt).order_by(QuizAttempt.started_at.desc()).limit(500).all()
    return [{"id": a.id, "participant_code": a.participant.public_code, "participant_name": a.participant.full_name,
             "question_id": a.question_id, "status": a.status, "is_correct": a.is_correct,
             "points_awarded": a.points_awarded, "started_at": a.started_at.isoformat(),
             "ended_at": a.ended_at.isoformat() if a.ended_at else None, "close_reason": a.close_reason} for a in records]


def settings_dict(s: EventSettings):
    return {"event_open": s.event_open, "geofence_enabled": s.geofence_enabled,
            "latitude": s.latitude, "longitude": s.longitude, "radius_meters": s.radius_meters,
            "require_fullscreen": s.require_fullscreen, "lock_on_tab_switch": s.lock_on_tab_switch}


@router.get("/settings")
def get_settings(_: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    return settings_dict(settings_row(db))


@router.put("/settings")
def update_settings(body: SettingsUpdate, _: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    if body.geofence_enabled and (body.latitude is None or body.longitude is None):
        raise HTTPException(status_code=422, detail="Set the campus latitude and longitude before enabling geofencing.")
    s = settings_row(db)
    for key, value in body.model_dump().items():
        setattr(s, key, value)
    db.commit()
    db.refresh(s)
    return settings_dict(s)


@router.post("/reset-data")
def reset_data(body: ResetDataRequest, _: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    """Delete every participant, question, and attempt. Event settings are kept."""
    attempts_deleted = db.query(QuizAttempt).count()
    participants_deleted = db.query(Participant).count()
    questions_deleted = db.query(Question).count()
    try:
        # Delete children first so the operation also works when SQLite FK enforcement is off.
        db.query(QuizAttempt).delete(synchronize_session=False)
        db.query(Participant).delete(synchronize_session=False)
        db.query(Question).delete(synchronize_session=False)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not delete event data. No changes were saved.")
    return {
        "status": "reset",
        "participants_deleted": participants_deleted,
        "questions_deleted": questions_deleted,
        "attempts_deleted": attempts_deleted,
    }


@router.get("/export.csv")
def export_csv(_: str = Depends(get_current_admin), db: Session = Depends(get_db)):
    # Generate text first, then encode for StreamingResponse.
    from io import StringIO
    text_buf = StringIO()
    writer = csv.writer(text_buf)
    writer.writerow(["Participant ID", "Name", "USN", "Phone", "Question ID", "Status", "Correct", "Points", "Started At", "Closed At", "Close Reason"])
    for a in db.query(QuizAttempt).order_by(QuizAttempt.started_at.asc()).all():
        writer.writerow([a.participant.public_code, a.participant.full_name, a.participant.usn, a.participant.phone, a.question_id,
                         a.status, a.is_correct, a.points_awarded, a.started_at.isoformat(),
                         a.ended_at.isoformat() if a.ended_at else "", a.close_reason or ""])
    payload = BytesIO(text_buf.getvalue().encode("utf-8-sig"))
    return StreamingResponse(payload, media_type="text/csv", headers={"Content-Disposition": "attachment; filename=mathquest-results.csv"})
