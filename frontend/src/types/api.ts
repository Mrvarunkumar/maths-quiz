/**
 * These types are reverse-engineered from the ORIGINAL working frontend's
 * actual fetch calls (api.js, Participant.jsx, Admin.jsx) — that code is the
 * only verified source of truth available for the backend contract, since no
 * FastAPI route/schema files were provided in this conversation.
 *
 * ⚠️ `usn` is new (added per the registration requirement) and is NOT part of
 * the verified contract. The backend's participant-registration endpoint and
 * participant records must accept/return it for this to actually work.
 * Confirm against your real Pydantic schemas before relying on it.
 */

export interface PublicConfig {
  event_name?: string;
  event_open?: boolean;
  require_fullscreen: boolean;
  lock_on_tab_switch: boolean;
  geofence_enabled: boolean;
}

export interface Participant {
  id: number;
  name: string;
  usn: string;
  phone: string;
  participant_code: string;
  registered_at?: string;
}

export interface AdminParticipantRow extends Participant {
  attempts: number;
  score: number;
}

export interface RegisterParticipantPayload {
  name: string;
  usn: string;
  phone: string;
  device_id: string;
}

export interface RegisterParticipantResponse {
  token: string;
  participant: Participant;
}

export interface QuestionOptions {
  A: string;
  B: string;
  C: string;
  D: string;
}

export type OptionLetter = keyof QuestionOptions;

export interface AttemptQuestion {
  title: string;
  prompt: string;
  options: QuestionOptions;
}

export interface StartAttemptPayload {
  qr_token: string;
  latitude?: number;
  longitude?: number;
}

export interface StartAttemptResponse {
  attempt_id: number;
  attempt_secret: string;
  server_now: string;
  deadline_at: string;
  timer_seconds: number;
  question: AttemptQuestion;
}

export type ViolationReason = "tab_switch" | "fullscreen_exit" | "page_exit" | "timer_expired" | "visibility_change";

export interface SubmitAttemptPayload {
  attempt_secret: string;
  selected_option: OptionLetter;
}

export interface SubmitAttemptResponse {
  is_correct: boolean;
  message: string;
  points_awarded: number;
}

export interface ViolationPayload {
  attempt_secret: string;
  reason: ViolationReason;
}

export interface AdminLoginPayload {
  username: string;
  password: string;
}

export interface AdminLoginResponse {
  token: string;
  username: string;
}

export interface AdminOverview {
  participants: number;
  questions: number;
  attempts: number;
  points_awarded: number;
  active_attempts: number;
  correct_answers: number;
}

export interface Question {
  id: number;
  title: string;
  prompt: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: OptionLetter;
  timer_seconds: number;
  points: number;
  active: boolean;
  qr_url?: string;
}

export type QuestionFormInput = Pick<
  Question,
  "title" | "prompt" | "option_a" | "option_b" | "option_c" | "option_d" | "correct_option" | "timer_seconds" | "points"
>;

export interface LeaderboardEntry {
  participant_code: string;
  name: string;
  score: number;
  correct: number;
  attempted: number;
  rank: number;
}

export type AttemptStatus = "correct" | "incorrect" | "expired" | "violation" | string;

export interface AttemptRecord {
  id: number;
  participant_name: string;
  participant_code: string;
  question_id: number;
  status: AttemptStatus;
  points_awarded: number;
  started_at: string;
}

export interface EventSettings {
  event_open: boolean;
  require_fullscreen: boolean;
  lock_on_tab_switch: boolean;
  geofence_enabled: boolean;
  latitude: number | null;
  longitude: number | null;
  radius_meters: number;
}

export interface ResetDataResult {
  status: "reset";
  participants_deleted: number;
  questions_deleted: number;
  attempts_deleted: number;
}

export interface ApiValidationIssue {
  loc?: (string | number)[];
  msg?: string;
  type?: string;
}

export interface ApiErrorBody {
  detail?: string | ApiValidationIssue[];
  message?: string;
}
