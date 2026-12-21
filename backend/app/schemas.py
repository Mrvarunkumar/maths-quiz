from typing import Literal

from pydantic import BaseModel, Field, field_validator


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    usn: str = Field(min_length=3, max_length=40)
    phone: str = Field(min_length=10, max_length=20)
    device_id: str = Field(min_length=16, max_length=100)

    @field_validator("usn")
    @classmethod
    def normalize_usn(cls, value: str) -> str:
        value = value.strip().upper()
        if len(value) < 3:
            raise ValueError("Enter a valid USN.")
        return value

    @field_validator("phone")
    @classmethod
    def normalize_phone(cls, value: str) -> str:
        value = "".join(ch for ch in value if ch.isdigit() or ch == "+")
        if len(value.replace("+", "")) < 10:
            raise ValueError("Enter a valid phone number.")
        return value


class AdminLoginRequest(BaseModel):
    username: str
    password: str


class QuestionCreate(BaseModel):
    title: str = Field(default="Mathematics challenge", min_length=1, max_length=160)
    prompt: str = Field(min_length=3, max_length=5000)
    option_a: str = Field(min_length=1, max_length=1000)
    option_b: str = Field(min_length=1, max_length=1000)
    option_c: str = Field(min_length=1, max_length=1000)
    option_d: str = Field(min_length=1, max_length=1000)
    correct_option: str
    timer_seconds: int = Field(ge=5, le=3600, default=45)
    points: int = Field(ge=0, le=10000, default=10)

    @field_validator("correct_option")
    @classmethod
    def validate_correct_option(cls, value: str) -> str:
        value = value.upper()
        if value not in {"A", "B", "C", "D"}:
            raise ValueError("Correct option must be A, B, C or D.")
        return value


class QuestionUpdate(QuestionCreate):
    active: bool = True


class StartAttemptRequest(BaseModel):
    qr_token: str = Field(min_length=20, max_length=100)
    latitude: float | None = None
    longitude: float | None = None


class SubmitAnswerRequest(BaseModel):
    attempt_secret: str = Field(min_length=20, max_length=100)
    selected_option: str

    @field_validator("selected_option")
    @classmethod
    def validate_option(cls, value: str) -> str:
        value = value.upper()
        if value not in {"A", "B", "C", "D"}:
            raise ValueError("Select an answer from A to D.")
        return value


class ViolationRequest(BaseModel):
    attempt_secret: str = Field(min_length=20, max_length=100)
    reason: str = Field(default="visibility_change", max_length=40)


class SettingsUpdate(BaseModel):
    event_open: bool
    geofence_enabled: bool
    latitude: float | None = None
    longitude: float | None = None
    radius_meters: int = Field(ge=50, le=5000)
    require_fullscreen: bool
    lock_on_tab_switch: bool


class ResetDataRequest(BaseModel):
    confirm: Literal["DELETE"]
