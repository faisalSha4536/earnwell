import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeFinancialAccount, type FinancialAccount } from "./account";

export type TradingRecordType = "profit" | "loss";

export type TradingRecord = {
  id: string;
  user_id: string;
  financial_account_id: string;
  record_date: string;
  record_type: TradingRecordType;
  amount: number;
  note: string | null;
  created_at: string;
};

type TradingRecordRow = Omit<TradingRecord, "amount"> & {
  amount: number | string;
};

function toNumber(value: number | string): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function normalizeTradingRecord(row: TradingRecordRow): TradingRecord {
  return {
    ...row,
    amount: toNumber(row.amount),
    note: row.note ?? null,
  };
}

export function formatRecordDate(date: string): string {
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return date;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getMonthBounds(date = new Date()): { start: string; end: string } {
  const start = new Date(date.getFullYear(), date.getMonth(), 1);
  const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);
  const toKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return { start: toKey(start), end: toKey(end) };
}

export async function getTradingRecords(
  supabase: SupabaseClient,
  userId: string,
  limit = 50
): Promise<TradingRecord[]> {
  const { data, error } = await supabase
    .from("trading_records")
    .select("id, user_id, financial_account_id, record_date, record_type, amount, note, created_at")
    .eq("user_id", userId)
    .order("record_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return ((data ?? []) as TradingRecordRow[]).map(normalizeTradingRecord);
}

export type TradingStats = {
  todayNet: number;
  monthProfit: number;
  monthLoss: number;
  monthNet: number;
};

export function calculateTradingStats(records: TradingRecord[], todayKey: string): TradingStats {
  const { start: monthStart } = getMonthBounds(new Date(`${todayKey}T00:00:00`));
  let todayNet = 0;
  let monthProfit = 0;
  let monthLoss = 0;

  for (const r of records) {
    const signed = r.record_type === "profit" ? r.amount : -r.amount;
    if (r.record_date === todayKey) todayNet += signed;
    if (r.record_date >= monthStart && r.record_date <= todayKey) {
      if (r.record_type === "profit") monthProfit += r.amount;
      else monthLoss += r.amount;
    }
  }

  return {
    todayNet: round2(todayNet),
    monthProfit: round2(monthProfit),
    monthLoss: round2(monthLoss),
    monthNet: round2(monthProfit - monthLoss),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export type RecordTradingResultPayload = {
  record_date: string;
  record_type: TradingRecordType;
  amount: number;
  note: string | null;
  request_id: string;
};

export type RecordTradingResult = {
  record: TradingRecord;
  account: FinancialAccount;
};

export async function recordTradingResult(
  supabase: SupabaseClient,
  payload: RecordTradingResultPayload
): Promise<RecordTradingResult> {
  const { data, error } = await supabase.rpc("record_trading_result", {
    p_record_date: payload.record_date,
    p_record_type: payload.record_type,
    p_amount: payload.amount,
    p_note: payload.note,
    p_request_id: payload.request_id,
    p_client_tz_offset_minutes: new Date().getTimezoneOffset(),
  });

  if (error) throw new Error(error.message);
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error("No result returned from trading record save.");

  const r = row as Record<string, unknown>;
  const record = normalizeTradingRecord({
    id: String(r.record_id),
    user_id: "", // not returned; caller can ignore/merge
    financial_account_id: String(r.financial_account_id),
    record_date: String(r.record_date),
    record_type: r.record_type as TradingRecordType,
    amount: r.amount as number | string,
    note: (r.note as string | null) ?? null,
    created_at: String(r.created_at),
  });

  const account = normalizeFinancialAccount({
    id: String(r.financial_account_id),
    user_id: "",
    total_balance: r.total_balance as number | string,
    trading_capital: r.trading_capital as number | string,
    savings_balance: r.savings_balance as number | string,
    created_at: "",
    updated_at: "",
  });

  return { record, account };
}

export async function deleteTradingRecord(
  supabase: SupabaseClient,
  recordId: string
): Promise<{ record_id: string; account: FinancialAccount }> {
  const { data, error } = await supabase.rpc("delete_trading_record", {
    p_record_id: recordId,
  });

  if (error) throw new Error(error.message);
  const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
  if (!row) throw new Error("No result returned from trading record delete.");

  const account = normalizeFinancialAccount({
    id: "",
    user_id: "",
    total_balance: row.total_balance as number | string,
    trading_capital: row.trading_capital as number | string,
    savings_balance: row.savings_balance as number | string,
    created_at: "",
    updated_at: "",
  });

  return { record_id: String(row.record_id), account };
}

export function friendlyTradingError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("loss cannot be greater than available trading capital")) {
    return "Loss cannot be greater than your available trading capital.";
  }
  if (m.includes("amount must be greater than zero")) {
    return "Amount must be greater than zero.";
  }
  if (m.includes("financial account not found")) {
    return "Financial account not found. Please complete setup first.";
  }
  if (m.includes("not authenticated")) {
    return "Your session expired. Please sign in again.";
  }
  if (m.includes("trading record not found")) {
    return "This trading record no longer exists.";
  }
  if (m.includes("cannot delete profit")) {
    return "Cannot delete this profit because the savings balance no longer covers it.";
  }
  return message || "Something went wrong. Please try again.";
}
