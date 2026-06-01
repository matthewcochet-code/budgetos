"use server";

import { createClient } from "@/lib/supabase/server";

export type SearchResult = {
  id: string;
  type: "transaction" | "fixed_charge" | "goal" | "subscription";
  label: string;
  sublabel?: string;
  amount?: number;
  href: string;
};

export async function globalSearch(query: string): Promise<SearchResult[]> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || query.trim().length < 2) return [];

  const q = `%${query.trim()}%`;

  const [{ data: transactions }, { data: charges }, { data: goals }] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, label, amount, category, date")
      .eq("user_id", user.id)
      .or(`label.ilike.${q},category.ilike.${q}`)
      .order("date", { ascending: false })
      .limit(5),

    supabase
      .from("fixed_charges")
      .select("id, name, current_amount, category")
      .eq("user_id", user.id)
      .ilike("name", q)
      .limit(3),

    supabase
      .from("goals")
      .select("id, name, target_amount, current_amount")
      .eq("user_id", user.id)
      .ilike("name", q)
      .limit(3),
  ]);

  const results: SearchResult[] = [
    ...(transactions ?? []).map((t) => ({
      id: t.id,
      type: "transaction" as const,
      label: t.label,
      sublabel: t.category ?? undefined,
      amount: t.amount,
      href: `/expenses?highlight=${t.id}`,
    })),
    ...(charges ?? []).map((c) => ({
      id: c.id,
      type: "fixed_charge" as const,
      label: c.name,
      sublabel: c.category ?? undefined,
      amount: c.current_amount,
      href: `/fixed-charges`,
    })),
    ...(goals ?? []).map((g) => ({
      id: g.id,
      type: "goal" as const,
      label: g.name,
      sublabel: `${Math.round((g.current_amount / g.target_amount) * 100)}% atteint`,
      amount: g.target_amount,
      href: `/goals`,
    })),
  ];

  return results;
}
