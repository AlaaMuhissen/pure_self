import { supabase } from "../../lib/supabaseClient";
import type { AppUser, Role } from "../../types";

type ClerkUserForSync = {
  id: string;
  email?: string | null;
  name?: string | null;
  imageUrl?: string | null;
};

export async function syncUserToSupabase(
  clerkUser: ClerkUserForSync
): Promise<AppUser> {
  const email = clerkUser.email ?? null;

  const role: Role = email?.toLowerCase().includes("admin")
    ? "admin"
    : "user";

  const payload = {
    clerk_user_id: clerkUser.id,
    email,
    name: clerkUser.name ?? null,
    profile_image: clerkUser.imageUrl ?? null,
    role,
    subscription_active: role === "admin",
  };

  const { data, error } = await supabase
    .from("users")
    .upsert(payload, { onConflict: "clerk_user_id" })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as AppUser;
}