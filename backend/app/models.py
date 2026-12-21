from datetime import datetime, timezone
from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class Participant(Base):
    __tablename__ = "participants"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    public_code: Mapped[str] = mapped_column(String(24), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120))
    usn: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    phone: Mapped[str] = mapped_column(String(20), unique=True, index=True)
    device_hash: Mapped[str] = mapped_column(String(64))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    attempts: Mapped[list["QuizAttempt"]] = relationship(back_populates="participant")


class Question(Base):
    __tablename__ = "questions"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(160), default="Mathematics challenge")
    prompt: Mapped[str] = mapped_column(Text)
    option_a: Mapped[str] = mapped_column(Text)
    option_b: Mapped[str] = mapped_column(Text)
    option_c: Mapped[str] = mapped_column(Text)
    option_d: Mapped[str] = mapped_column(Text)
    correct_option: Mapped[str] = mapped_column(String(1))
    timer_seconds: Mapped[int] = mapped_column(Integer, default=45)
    points: Mapped[int] = mapped_column(Integer, default=10)
    qr_token: Mapped[str] = mapped_column(String(80), unique=True, index=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    attempts: Mapped[list["QuizAttempt"]] = relationship(back_populates="question")

    __table_args__ = (
        CheckConstraint("timer_seconds >= 5 AND timer_seconds <= 3600", name="ck_question_timer_range"),
        CheckConstraint("points >= 0 AND points <= 10000", name="ck_question_points_range"),
        CheckConstraint("correct_option IN ('A','B','C','D')", name="ck_correct_option"),
    )


class QuizAttempt(Base):
    __tablename__ = "quiz_attempts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    participant_id: Mapped[int] = mapped_column(ForeignKey("participants.id", ondelete="CASCADE"), index=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True)
    status: Mapped[str] = mapped_column(String(20), default="started", index=True)
    secret_hash: Mapped[str] = mapped_column(String(64))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    deadline_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    selected_option: Mapped[str | None] = mapped_column(String(1), nullable=True)
    is_correct: Mapped[bool] = mapped_column(Boolean, default=False)
    points_awarded: Mapped[int] = mapped_column(Integer, default=0)
    close_reason: Mapped[str | None] = mapped_column(String(40), nullable=True)
    participant: Mapped[Participant] = relationship(back_populates="attempts")
    question: Mapped[Question] = relationship(back_populates="attempts")

    # This is the decisive rule: one participant can consume a question only once.
    __table_args__ = (UniqueConstraint("participant_id", "question_id", name="uq_one_attempt_per_participant_question"),)


class EventSettings(Base):
    __tablename__ = "event_settings"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    event_open: Mapped[bool] = mapped_column(Boolean, default=True)
    geofence_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    latitude: Mapped[float | None] = mapped_column(nullable=True)
    longitude: Mapped[float | None] = mapped_column(nullable=True)
    radius_meters: Mapped[int] = mapped_column(Integer, default=250)
    require_fullscreen: Mapped[bool] = mapped_column(Boolean, default=True)
    lock_on_tab_switch: Mapped[bool] = mapped_column(Boolean, default=True)
