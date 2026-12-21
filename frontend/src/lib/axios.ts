import axios, { type AxiosRequestConfig, isAxiosError } from "axios";
import type { ApiErrorBody } from "@/types/api";
import { getDeviceId } from "./device";

/**
 * Prefer an explicit VITE_API_URL. Otherwise:
 * - Vite dev server: call the local FastAPI server on port 8000.
 * - Built app served by FastAPI (or any same-origin proxy): call its own origin.
 * This avoids "Cannot reach the server" when the UI is opened from a different host/port.
 */
const configuredApiUrl = String(import.meta.env.VITE_API_URL || "").trim().replace(/\/$/, "");
const devApiUrl = `http://${window.location.hostname}:8000`;
const API_URL = configuredApiUrl || (import.meta.env.DEV ? devApiUrl : window.location.origin);

export const http = axios.create({
  baseURL: API_URL,
});

http.interceptors.request.use((config) => {
  config.headers.set("X-Device-ID", getDeviceId());
  return config;
});

export function getApiUrl(path: string): string {
  return `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

export class ApiError extends Error {}

/** FastAPI sends string details for HTTP errors and arrays of issues for 422 validation errors. */
function formatApiDetail(detail: unknown): string | undefined {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const issues = detail
      .map((issue) => {
        if (!issue || typeof issue !== "object") return undefined;
        const loc = Array.isArray(issue.loc) ? issue.loc.filter((part: string | number) => part !== "body").join(".") : "";
        const msg = typeof issue.msg === "string" ? issue.msg : "Invalid value";
        return loc ? `${loc}: ${msg}` : msg;
      })
      .filter((text): text is string => Boolean(text));
    return issues.length ? issues.join("; ") : undefined;
  }
  if (detail && typeof detail === "object" && "message" in detail && typeof detail.message === "string") {
    return detail.message;
  }
  return undefined;
}

/** Attach a bearer token to a request config, when one is available. */
export function withAuth(token?: string | null, config: AxiosRequestConfig = {}): AxiosRequestConfig {
  if (!token) return config;
  return { ...config, headers: { ...config.headers, Authorization: `Bearer ${token}` } };
}

/**
 * Normalizes any Axios failure into an ApiError with a human-readable
 * message pulled from the backend's error body, mirroring the original
 * fetch-based api() helper's error handling.
 */
export function toApiError(error: unknown): ApiError {
  if (isAxiosError<ApiErrorBody>(error)) {
    if (!error.response) {
      return new ApiError("Cannot reach the MathQuest server. Check the API URL and make sure the backend is running.");
    }
    const body = error.response.data;
    const message =
      (typeof body === "object" && (formatApiDetail(body.detail) || (typeof body.message === "string" ? body.message : undefined))) ||
      "Something went wrong.";
    return new ApiError(message);
  }
  return new ApiError(error instanceof Error ? error.message : "Something went wrong.");
}
