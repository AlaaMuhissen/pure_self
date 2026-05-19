import { apiFetch } from "../../lib/api";
import type { AppUser, ApiResponse, UpdateMePayload } from "../../types";



export async function updateMe(
  getToken: () => Promise<string | null>,
  payload: UpdateMePayload
): Promise<AppUser> {
  const token = await getToken();

  if (!token) {
    throw new Error("Missing auth token");
  }

  const res = await apiFetch<ApiResponse<AppUser>>("/me", {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.success || !res.data) {
    throw new Error(res.error || "Failed to update profile");
  }

  return res.data;
}