import { useMutation } from "@tanstack/react-query";
import { http, toApiError } from "@/lib/axios";
import { getDeviceId, setParticipantSession } from "@/lib/device";
import type { RegisterParticipantPayload, RegisterParticipantResponse } from "@/types/api";

export function useRegisterParticipant() {
  return useMutation({
    mutationFn: async (input: Omit<RegisterParticipantPayload, "device_id">) => {
      try {
        const payload: RegisterParticipantPayload = { ...input, device_id: getDeviceId() };
        const { data } = await http.post<RegisterParticipantResponse>("/api/participants/register", payload);
        return data;
      } catch (error) {
        throw toApiError(error);
      }
    },
    onSuccess: (data) => {
      setParticipantSession(data.token, data.participant);
    },
  });
}
