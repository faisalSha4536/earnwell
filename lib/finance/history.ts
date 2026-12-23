import type { SupabaseClient } from "@supabase/supabase-js";

export type FinancialTransaction = {
  id: string;
  user_id: string;
  financial_account_id: string;
  transaction_type: "capital_movement" | "purchase_payment";
  amount: number;
  note: string | null;
  related_id: string | null;
  created_at: string;
};

type FinancialTransactionRow = Omit<FinancialTransaction, "amount"> & {
  amount: number | string;
};

function toNumber(value: number | string): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function normalizeFinancialTransaction(row: FinancialTransactionRow): FinancialTransaction {
  return {
    ...row,
    amount: toNumber(row.amount),
    note: row.note ?? null,
  };
}

export async function getFinancialTransactions(
  supabase: SupabaseClient,
  userId: string,
  limit = 50
): Promise<FinancialTransaction[]> {
  const { data, error } = await supabase
    .from("financial_transactions")
    .select(
      "id, user_id, financial_account_id, transaction_type, amount, note, related_id, created_at"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return ((data ?? []) as FinancialTransactionRow[]).map(normalizeFinancialTransaction);
}