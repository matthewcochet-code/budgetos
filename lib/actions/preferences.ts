"use server";

import { createServerClient } from "@/lib/supabase/server";
const supabase = createServerClient();

export type WidgetId = "balance" | "cashflow" | "health_score" | "savings" | "subscriptions" | "goals";

export type DashboardLayout = {
  widgets: WidgetId[];
  order: WidgetId[];
};

const DEFAULT_LAYOUT: DashboardLayout = {
  widgets: ["balance", "cashflow", "health_score", "savings", "subscriptions", "goals"],
  order: ["balance", "cashflow", "health_score", "savings", "subscriptions", "goals"],
};

export async function getDashboardLayout(): Promise<DashboardLayout> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return DEFAULT_LAYOUT;

  const { data } = await supabase
    .from("user_preferences")
    .select("dashboard_layout")
    .eq("user_id", user.id)
    .single();

  return (data?.dashboard_layout as DashboardLayout) ?? DEFAULT_LAYOUT;
}

export async function saveDashboardLayout(layout: DashboardLayout) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const { error } = await supabase
    .from("user_preferences")
    .upsert(
      { user_id: user.id, dashboard_layout: layout, updated_at: new Date().toISOString() },
      { onConflict: "user_id" }
    );

  if (error) throw error;
  revalidatePath("/dashboard");
}