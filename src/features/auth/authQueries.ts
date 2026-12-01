import { useMutation } from "@tanstack/react-query";

import { api } from "../../lib/api";

interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => api.post<void>("/auth/change-password", input),
  });
}
