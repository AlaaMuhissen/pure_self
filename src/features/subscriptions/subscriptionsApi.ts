import { supabase } from "../../lib/supabaseClient";

export async function fetchActiveSubscription(userId: string) {
  const { data, error } = await supabase
    .from("subscriptions")
    .select("*")
    .eq("user_id", userId)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1);

  if (error) throw error;
  return (data?.length ?? 0) > 0;
}