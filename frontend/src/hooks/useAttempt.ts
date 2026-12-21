import { useMutation } from "@tanstack/react-query";
import { http, getApiUrl, toApiError, withAuth } from "@/lib/axios";
import { getDeviceId } from "@/lib/device";
import type { StartAttemptPayload, StartAttemptResponse, SubmitAttemptPayload, SubmitAttemptResponse, ViolationPayload } from "@/types/api";

export function useStartAttempt(token: string | null) {
  return useMutation({
    mutationFn: async (payload: StartAttemptPayload) => {
      try {
        const { data } = await http.post<StartAttemptResponse>("/api/attempts/start", payload, withAuth(token));
        return data;
      } catch (error) {
        throw toApiError(error);
      }
    },
  });
}

export function useSubmitAttempt(token: string | null) {
  return useMutation({
    mutationFn: async ({ attemptId, payload }: { attemptId: number; payload: SubmitAttemptPayload }) => {
      try {
        const { data } = await http.post<SubmitAttemptResponse>(`/api/attempts/${attemptId}/submit`, payload, withAuth(token));
        return data;
      } catch (error) {
        throw toApiError(error);
      }
    },
  });
}

/**
 * Reports a forfeited attempt (tab switch, fullscreen exit, page unload,
 * timer expiry). This intentionally bypasses axios and uses the raw Fetch
 * API with `keepalive: true`, because that is the only mechanism that
 * reliably completes a request while the page is being torn down — axios's
 * default XHR adapter does not support it, and `navigator.sendBeacon`
 * cannot carry the Authorization header this endpoint needs.
 */
export function reportViolation(token: string | null, attemptId: number, payload: ViolationPayload): void {
  fetch(getApiUrl(`/api/attempts/${attemptId}/violation`), {
    method: "POST",
    keepalive: true,
    headers: {
      "Content-Type": "application/json",
      "X-Device-ID": getDeviceId(),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(payload),
  }).catch(() => {
    // Best-effort: the attempt is already closed locally regardless of outcome.
  });
}
