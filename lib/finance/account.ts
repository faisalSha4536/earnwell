import type { SupabaseClient, User } from "@supabase/supabase-js";

export type FinancialAccount = {
  id: string;
  user_id: string;
  total_balance: number;
  trading_capital: number;
  savings_balance: number;
  created_at: string;
  updated_at: string;
};

type FinancialAccountRow = Omit<
  FinancialAccount,
  "total_balance" | "trading_capital" | "savings_balance"
> & {
  total_balance: number | string;
  trading_capital: number | string;
  savings_balance: number | string;
};

function toNumber(value: number | string): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function normalizeFinancialAccount(
  row: FinancialAccountRow
): FinancialAccount {
  return {
    ...row,
    total_balance: toNumber(row.total_balance),
    trading_capital: toNumber(row.trading_capital),
    savings_balance: toNumber(row.savings_balance),
  };
}

export function parseMoneyInput(value: string): number | null {
  const cleaned = value.replace(/,/g, "").trim();
  if (cleaned === "") return null;
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export async function getFinancialAccount(
  supabase: SupabaseClient,
  userId: string
): Promise<FinancialAccount | null> {
  const { data, error } = await supabase
    .from("financial_accounts")
    .select(
      "id, user_id, total_balance, trading_capital, savings_balance, created_at, updated_at"
    )
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? normalizeFinancialAccount(data as FinancialAccountRow) : null;
}

export function getDisplayName(user: User): string {
  const email = user.email ?? "Signed in";
  const rawName =
    (typeof user.user_metadata?.full_name === "string" &&
      user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" &&
      user.user_metadata.name.trim()) ||
    email.split("@")[0] ||
    "Earnwell user";

  return rawName
    .split(/[\s._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function getInitials(name: string, email: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  if (parts.length === 1 && parts[0].length > 0) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (email[0] || "U").toUpperCase();
}
