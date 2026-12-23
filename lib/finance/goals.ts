import type { TradingRecord } from "@/lib/finance/trading";

export type PurchaseGoalStatus = "active" | "purchased";

export type PurchaseGoal = {
  id: string;
  user_id: string;
  financial_account_id: string;
  item_name: string;
  target_amount: number;
  image_url: string | null;
  description: string | null;
  status: PurchaseGoalStatus;
  is_priority: boolean;
  created_at: string;
  updated_at: string;
  purchased_at: string | null;
};

export function normalizeGoal(row: unknown): PurchaseGoal {
  const r = row as Record<string, unknown>;
  return {
    id: String(r.id),
    user_id: String(r.user_id),
    financial_account_id: String(r.financial_account_id),
    item_name: String(r.item_name ?? ""),
    target_amount: Number(r.target_amount ?? 0),
    image_url: (r.image_url as string | null) ?? null,
    description: (r.description as string | null) ?? null,
    status: (r.status as PurchaseGoalStatus) ?? "active",
    is_priority: Boolean(r.is_priority),
    created_at: String(r.created_at ?? ""),
    updated_at: String(r.updated_at ?? ""),
    purchased_at: (r.purchased_at as string | null) ?? null,
  };
}

export function sortGoals(goals: PurchaseGoal[]): PurchaseGoal[] {
  return [...goals].sort((a, b) => {
    if (a.is_priority !== b.is_priority) return a.is_priority ? -1 : 1;
    if (a.status !== b.status) return a.status === "active" ? -1 : 1;
    return (b.created_at || "").localeCompare(a.created_at || "");
  });
}

export function getGoalById(goals: PurchaseGoal[], id: string | null): PurchaseGoal | null {
  if (!id) return null;
  return goals.find((g) => g.id === id) ?? null;
}

export function goalProgress(goal: PurchaseGoal, savingsBalance: number) {
  const current = goal.is_priority && goal.status === "active" ? Math.max(0, savingsBalance) : 0;
  const target = Math.max(0, goal.target_amount);
  const remaining = Math.max(0, target - current);
  const percentage = target <= 0 ? 0 : Math.min(100, Math.round((current / target) * 100));
  const ready = goal.is_priority && goal.status === "active" && current >= target && target > 0;
  return { current, target, remaining, percentage, ready };
}

export function friendlyGoalError(message?: string | null): string {
  const m = (message || "").toLowerCase();
  if (m.includes("priority_active")) return "Only one active goal can be the priority.";
  if (m.includes("one_active_purchase_goal_per_user") || m.includes("duplicate key")) return "Only one active goal can be the priority.";
  if (m.includes("row-level security")) return "You don’t have permission to change this goal.";
  if (m.includes("target") || m.includes("price")) return "Enter a valid target amount.";
  if (m.includes("name")) return "Item name is required.";
  if (m.includes("not enough savings")) return "Not enough savings to mark this goal as purchased.";
  if (m.includes("jwt") || m.includes("auth")) return "Your session expired. Please sign in again.";
  return message || "Something went wrong. Please try again.";
}

export async function getPurchaseGoals(
  supabase: {
    from: (table: string) => {
      select: (cols: string) => {
        eq: (col: string, value: string) => {
          order: (col: string, opts: { ascending: boolean }) => Promise<{ data: unknown[] | null; error: { message?: string } | null }>;
        };
      };
    };
  },
  userId: string,
): Promise<PurchaseGoal[]> {
  const { data, error } = await supabase
    .from("purchase_goals")
    .select("id, user_id, financial_account_id, item_name, target_amount, image_url, description, status, is_priority, created_at, updated_at, purchased_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return sortGoals((data ?? []).map(normalizeGoal));
}

export async function getPriorityPurchaseGoal(
  supabase: {
    from: (table: string) => {
      select: (cols: string) => {
        eq: (col: string, value: string) => {
          eq: (col: string, value: boolean) => {
            eq: (col: string, value: string) => {
              maybeSingle: () => Promise<{ data: unknown | null; error: { message?: string } | null }>;
            };
          };
        };
      };
    };
  },
  userId: string,
): Promise<PurchaseGoal | null> {
  const { data, error } = await supabase
    .from("purchase_goals")
    .select("id, user_id, financial_account_id, item_name, target_amount, image_url, description, status, is_priority, created_at, updated_at, purchased_at")
    .eq("user_id", userId)
    .eq("is_priority", true)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw error;
  return data ? normalizeGoal(data) : null;
}

export type { TradingRecord };
