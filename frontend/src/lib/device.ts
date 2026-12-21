import type { Participant } from "@/types/api";

const DEVICE_ID_KEY = "mq_device_id";
const PARTICIPANT_TOKEN_KEY = "mq_participant_token";
const PARTICIPANT_KEY = "mq_participant";
const ADMIN_TOKEN_KEY = "mq_admin_token";
const ADMIN_USER_KEY = "mq_admin_user";

export function getDeviceId(): string {
  let id = localStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    id = Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join("");
    localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export function getParticipantToken(): string | null {
  return localStorage.getItem(PARTICIPANT_TOKEN_KEY);
}

export function setParticipantSession(token: string, participant: Participant): void {
  localStorage.setItem(PARTICIPANT_TOKEN_KEY, token);
  localStorage.setItem(PARTICIPANT_KEY, JSON.stringify(participant));
}

export function getParticipant(): Participant | null {
  try {
    const raw = localStorage.getItem(PARTICIPANT_KEY);
    return raw ? (JSON.parse(raw) as Participant) : null;
  } catch {
    return null;
  }
}

export function getAdminToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function getAdminUsername(): string {
  return localStorage.getItem(ADMIN_USER_KEY) || "admin";
}

export function setAdminSession(token: string, username: string): void {
  localStorage.setItem(ADMIN_TOKEN_KEY, token);
  localStorage.setItem(ADMIN_USER_KEY, username);
}

export function clearAdminSession(): void {
  localStorage.removeItem(ADMIN_TOKEN_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
}
