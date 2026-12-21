import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http, toApiError, withAuth } from "@/lib/axios";
import type { AdminOverview, AttemptRecord, EventSettings, LeaderboardEntry, AdminParticipantRow, Question, QuestionFormInput, ResetDataResult } from "@/types/api";

const REFRESH_INTERVAL_MS = 6000;

function useAdminQuery<T>(key: string, path: string, token: string | null) {
  return useQuery({
    queryKey: ["admin", key],
    queryFn: async () => {
      try {
        const { data } = await http.get<T>(path, withAuth(token));
        return data;
      } catch (error) {
        throw toApiError(error);
      }
    },
    enabled: Boolean(token),
    refetchInterval: REFRESH_INTERVAL_MS,
  });
}

export function useAdminOverview(token: string | null) {
  return useAdminQuery<AdminOverview>("overview", "/api/admin/overview", token);
}
export function useAdminQuestions(token: string | null) {
  return useAdminQuery<Question[]>("questions", "/api/admin/questions", token);
}
export function useAdminParticipants(token: string | null) {
  return useAdminQuery<AdminParticipantRow[]>("participants", "/api/admin/participants", token);
}
export function useAdminLeaderboard(token: string | null) {
  return useAdminQuery<LeaderboardEntry[]>("leaderboard", "/api/admin/leaderboard", token);
}
export function useAdminAttempts(token: string | null) {
  return useAdminQuery<AttemptRecord[]>("attempts", "/api/admin/attempts", token);
}
export function useAdminSettings(token: string | null) {
  return useAdminQuery<EventSettings>("settings", "/api/admin/settings", token);
}

export function useCreateQuestion(token: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: QuestionFormInput) => {
      try {
        const { data } = await http.post<Question>("/api/admin/questions", input, withAuth(token));
        return data;
      } catch (error) {
        throw toApiError(error);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "questions"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "overview"] });
    },
  });
}

export function useToggleQuestion(token: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (question: Question) => {
      try {
        const body: QuestionFormInput & { active: boolean } = {
          title: question.title,
          prompt: question.prompt,
          option_a: question.option_a,
          option_b: question.option_b,
          option_c: question.option_c,
          option_d: question.option_d,
          correct_option: question.correct_option,
          timer_seconds: question.timer_seconds,
          points: question.points,
          active: !question.active,
        };
        const { data } = await http.patch<Question>(`/api/admin/questions/${question.id}`, body, withAuth(token));
        return data;
      } catch (error) {
        throw toApiError(error);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "questions"] });
    },
  });
}

export function useSaveSettings(token: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (settings: EventSettings) => {
      try {
        const { data } = await http.put<EventSettings>("/api/admin/settings", settings, withAuth(token));
        return data;
      } catch (error) {
        throw toApiError(error);
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["admin", "settings"], data);
    },
  });
}

export function useResetEventData(token: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      try {
        const { data } = await http.post<ResetDataResult>("/api/admin/reset-data", { confirm: "DELETE" }, withAuth(token));
        return data;
      } catch (error) {
        throw toApiError(error);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export async function fetchQrCodeBlob(token: string | null, questionId: number): Promise<Blob> {
  const { data } = await http.get<Blob>(`/api/admin/questions/${questionId}/qr.png`, {
    ...withAuth(token),
    responseType: "blob",
  });
  return data;
}

export async function fetchResultsCsvBlob(token: string | null): Promise<Blob> {
  const { data } = await http.get<Blob>("/api/admin/export.csv", {
    ...withAuth(token),
    responseType: "blob",
  });
  return data;
}
