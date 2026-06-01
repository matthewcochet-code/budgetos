"use server";

import { createServerClient } from "@/lib/supabase/server";
const supabase = createServerClient();

type ExportFormat = "csv" | "excel";

export async function exportTransactions(month: string, format: ExportFormat) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error("Unauthorized");

  const [year, m] = month.split("-").map(Number);
  const from = new Date(year, m - 1, 1).toISOString();
  const to   = new Date(year, m, 0, 23, 59, 59).toISOString();

  const { data: transactions } = await supabase
    .from("transactions")
    .select("id, label, amount, type, category, date, notes")
    .eq("user_id", user.id)
    .gte("date", from)
    .lte("date", to)
    .order("date", { ascending: false });

  const rows = (transactions ?? []).map((t) => ({
    Date:      new Date(t.date).toLocaleDateString("fr-FR"),
    Libellé:   t.label,
    Montant:   t.amount,
    Type:      t.type === "expense" ? "Dépense" : "Revenu",
    Catégorie: t.category ?? "",
    Notes:     t.notes ?? "",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [{ wch: 12 }, { wch: 36 }, { wch: 12 }, { wch: 10 }, { wch: 18 }, { wch: 30 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Transactions");

  if (format === "csv") {
    const csv = XLSX.utils.sheet_to_csv(ws);
    return {
      data: Buffer.from(csv).toString("base64"),
      filename: `transactions-${month}.csv`,
      mimeType: "text/csv",
    };
  }

  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
  return {
    data: Buffer.from(buffer).toString("base64"),
    filename: `transactions-${month}.xlsx`,
    mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  };
}