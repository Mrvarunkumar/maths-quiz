import { useQuery } from "@tanstack/react-query";
import { http, toApiError } from "@/lib/axios";
import type { PublicConfig } from "@/types/api";

export function usePublicConfig() {
  return useQuery({
    queryKey: ["public-config"],
    queryFn: async () => {
      try {
        const { data } = await http.get<PublicConfig>("/api/public-config");
        return data;
      } catch (error) {
        throw toApiError(error);
      }
    },
  });
}
