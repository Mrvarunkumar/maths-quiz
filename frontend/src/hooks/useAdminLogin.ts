import { useMutation } from "@tanstack/react-query";
import { http, toApiError } from "@/lib/axios";
import { setAdminSession } from "@/lib/device";
import type { AdminLoginPayload, AdminLoginResponse } from "@/types/api";

export function useAdminLogin() {
  return useMutation({
    mutationFn: async (payload: AdminLoginPayload) => {
      try {
        const { data } = await http.post<AdminLoginResponse>("/api/admin/login", payload);
        return data;
      } catch (error) {
        throw toApiError(error);
      }
    },
    onSuccess: (data) => {
      setAdminSession(data.token, data.username);
    },
  });
}
