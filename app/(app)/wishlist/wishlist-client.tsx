"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Crown,
  ImageOff,
  Loader2,
  Pencil,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatMoney, parseMoneyInput, type FinancialAccount } from "@/lib/finance/account";
import {
  friendlyGoalError,
  goalProgress,
  type PurchaseGoal,
} from "@/lib/finance/goals";
import { AuthFormMessage } from "@/components/auth/auth-form-message";

type Props = {
  initialAccount: FinancialAccount;
  initialGoals: PurchaseGoal[];
  initialLoadError: string | null;
};

type GoalFormState = {
  itemName: string;
  targetAmount: string;
  imageUrl: string;
  description: string;
};

const emptyForm: GoalFormState = {
  itemName: "",
  targetAmount: "",
  imageUrl: "",
  description: "",
};

const inputClass =
  "w-full rounded-xl border border-white/[0.1] bg-white/[0.035] px-4 py-3 text-[0.9rem] text-[#F3F5F2] placeholder:text-[#7F8A84] outline-none transition-all duration-200 focus:border-[#A8DDB8]/45 focus:bg-white/[0.055] focus:ring-3 focus:ring-[#A8DDB8]/[0.10]";

function normalizeGoal(row: unknown): PurchaseGoal {
  const r = row as Record<string, unknown>;
  return {
    id: String(r.id),
    user_id: String(r.user_id),
    financial_account_id: String(r.financial_account_id),
    item_name: String(r.item_name),
    target_amount: Number(r.target_amount),
    image_url: (r.image_url as string | null) ?? null,
    description: (r.description as string | null) ?? null,
    status: r.status as PurchaseGoal["status"],
    is_priority: Boolean(r.is_priority),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
    purchased_at: (r.purchased_at as string | null) ?? null,
  };
}

function sortGoals(goals: PurchaseGoal[]) {
  const rank = (g: PurchaseGoal) => (g.is_priority ? 0 : g.status === "active" ? 1 : g.status === "purchased" ? 2 : 3);
  return [...goals].sort((a, b) => {
    const d = rank(a) - rank(b);
    if (d !== 0) return d;
    return a.created_at < b.created_at ? 1 : -1;
  });
}

export function WishlistClient({ initialAccount, initialGoals, initialLoadError }: Props) {
  const router = useRouter();
  const [account, setAccount] = useState(initialAccount);
  const [goals, setGoals] = useState<PurchaseGoal[]>(sortGoals(initialGoals));
  const [form, setForm] = useState<GoalFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(initialLoadError);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const savings = account.savings_balance;
  const priorityGoal = useMemo(() => goals.find((g) => g.is_priority && g.status === "active") ?? null, [goals]);
  const activeCount = goals.filter((g) => g.status === "active").length;

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function startEdit(goal: PurchaseGoal) {
    setError(null);
    setSuccess(null);
    setEditingId(goal.id);
    setForm({
      itemName: goal.item_name,
      targetAmount: goal.target_amount.toFixed(2),
      imageUrl: goal.image_url ?? "",
      description: goal.description ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function validateForm() {
    const itemName = form.itemName.trim();
    const amount = parseMoneyInput(form.targetAmount);
    const imageUrl = form.imageUrl.trim();
    const description = form.description.trim();

    if (!itemName) return { error: "Item name is required." as const };
    if (itemName.length > 120) return { error: "Item name must be 120 characters or less." as const };
    if (amount === null || amount <= 0) return { error: "Item price must be greater than zero." as const };
    if (imageUrl) {
      try {
        const u = new URL(imageUrl);
        if (u.protocol !== "http:" && u.protocol !== "https:") return { error: "Image URL must be a valid http(s) URL." as const };
      } catch {
        return { error: "Image URL must be a valid http(s) URL." as const };
      }
    }
    if (imageUrl.length > 500) return { error: "Image URL is too long." as const };
    if (description.length > 280) return { error: "Description must be 280 characters or less." as const };

    return {
      value: {
        item_name: itemName,
        target_amount: amount,
        image_url: imageUrl || null,
        description: description || null,
      },
    };
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    const parsed = validateForm();
    if ("error" in parsed) {
      setError(parsed.error ?? "Please check the goal details.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    try {
      if (editingId) {
        const { data, error: updateError } = await supabase
          .from("purchase_goals")
          .update(parsed.value)
          .eq("id", editingId)
          .select("id, user_id, financial_account_id, item_name, target_amount, image_url, description, status, is_priority, created_at, updated_at, purchased_at")
          .single();
        if (updateError) throw updateError;
        const updated = normalizeGoal(data);
        setGoals((prev) => sortGoals(prev.map((g) => (g.id === updated.id ? updated : g))));
        setSuccess("Goal updated.");
      } else {
        const { data, error: insertError } = await supabase
          .from("purchase_goals")
          .insert({
            user_id: account.user_id,
            financial_account_id: account.id,
            ...parsed.value,
            status: "active",
            is_priority: false,
          })
          .select("id, user_id, financial_account_id, item_name, target_amount, image_url, description, status, is_priority, created_at, updated_at, purchased_at")
          .single();
        if (insertError) throw insertError;
        setGoals((prev) => sortGoals([normalizeGoal(data), ...prev]));
        setSuccess("Goal added to your wishlist.");
      }
      resetForm();
      router.refresh();
    } catch (err) {
      setError(friendlyGoalError(err instanceof Error ? err.message : "Could not save goal."));
    } finally {
      setSaving(false);
    }
  }

  async function handleSetPriority(goal: PurchaseGoal) {
    setError(null);
    setSuccess(null);
    setBusyId(goal.id);
    const supabase = createClient();
    try {
      const { data, error: rpcError } = await supabase.rpc("set_priority_purchase_goal", { p_goal_id: goal.id });
      if (rpcError) throw rpcError;
      const updated = normalizeGoal(data);
      setGoals((prev) => sortGoals(prev.map((g) => ({ ...g, is_priority: g.id === updated.id }))));
      setSuccess(`"${updated.item_name}" is now your current priority.`);
      router.refresh();
    } catch (err) {
      setError(friendlyGoalError(err instanceof Error ? err.message : "Could not set priority."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemovePriority(goal: PurchaseGoal) {
    setError(null);
    setSuccess(null);
    setBusyId(goal.id);
    const supabase = createClient();
    try {
      const { data, error: updateError } = await supabase
        .from("purchase_goals")
        .update({ is_priority: false })
        .eq("id", goal.id)
        .select("id, user_id, financial_account_id, item_name, target_amount, image_url, description, status, is_priority, created_at, updated_at, purchased_at")
        .single();
      if (updateError) throw updateError;
      const updated = normalizeGoal(data);
      setGoals((prev) => sortGoals(prev.map((g) => (g.id === updated.id ? updated : g))));
      router.refresh();
    } catch (err) {
      setError(friendlyGoalError(err instanceof Error ? err.message : "Could not update goal."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkPurchased(goal: PurchaseGoal) {
    if (savings < goal.target_amount) {
      setError("You can only mark this goal as purchased when your savings cover the target amount.");
      return;
    }
    setError(null);
    setSuccess(null);
    setBusyId(goal.id);
    const supabase = createClient();
    try {
      const requestId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `req_${goal.id}_${goal.target_amount}`;
      const { data, error: rpcError } = await supabase.rpc("purchase_goal_with_savings", {
        p_goal_id: goal.id,
        p_request_id: requestId,
      });
      if (rpcError) throw rpcError;
      const row = (Array.isArray(data) ? data[0] : data) as Record<string, unknown> | null;
      const updatedAt = (row?.goal_purchased_at as string | null) ?? new Date().toISOString();
      setGoals((prev) =>
        sortGoals(
          prev.map((g) =>
            g.id === goal.id
              ? { ...g, status: "purchased", is_priority: false, purchased_at: updatedAt }
              : g,
          ),
        ),
      );
      if (row) {
        setAccount((prev) => ({
          ...prev,
          total_balance: Number(row.total_balance),
          trading_capital: Number(row.trading_capital),
          savings_balance: Number(row.savings_balance),
        }));
      }
      setSuccess(`"${goal.item_name}" marked as purchased.`);
      router.refresh();
    } catch (err) {
      setError(friendlyGoalError(err instanceof Error ? err.message : "Could not mark as purchased."));
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(goal: PurchaseGoal) {
    const ok = window.confirm(`Delete "${goal.item_name}" from your wishlist?`);
    if (!ok) return;
    setError(null);
    setSuccess(null);
    setBusyId(goal.id);
    const supabase = createClient();
    try {
      const { error: deleteError } = await supabase.from("purchase_goals").delete().eq("id", goal.id);
      if (deleteError) throw deleteError;
      setGoals((prev) => prev.filter((g) => g.id !== goal.id));
      if (editingId === goal.id) resetForm();
      router.refresh();
    } catch (err) {
      setError(friendlyGoalError(err instanceof Error ? err.message : "Could not delete goal."));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6 sm:space-y-7">
      <section className="animate-fade-rise flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.68rem] font-medium tracking-[0.2em] text-[#7F8A84] uppercase">Wishlist</p>
          <h2 className="mt-2 text-[1.8rem] font-semibold tracking-[-0.03em] text-[#F3F5F2] sm:text-[2.2rem]">
            My Wishlist
          </h2>
          <p className="mt-2 max-w-xl text-[0.92rem] leading-relaxed text-[#A6AEA8]">
            Plan what your trading profits will buy next. Set one priority goal and track it with your real savings.
          </p>
        </div>
        <div className="glass-soft rounded-xl px-4 py-3">
          <p className="text-[0.66rem] tracking-[0.14em] text-[#7F8A84] uppercase">Available purchase savings</p>
          <p className="mt-1 text-[1.05rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">{formatMoney(savings)}</p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <MiniStat label="Savings available" value={formatMoney(savings)} note="General savings balance" />
        <MiniStat label="Active goals" value={String(activeCount)} note={activeCount === 1 ? "Goal in progress" : "Goals in your wishlist"} />
        <MiniStat label="Current priority" value={priorityGoal ? priorityGoal.item_name : "None selected"} note={priorityGoal ? formatMoney(priorityGoal.target_amount) : "Choose one active goal"} />
      </section>

      <section className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="glass-panel rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A8DDB8]/[0.1] text-[#A8DDB8] ring-1 ring-[#A8DDB8]/[0.16]">
                {editingId ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </span>
              <div>
                <p className="text-[0.8rem] font-medium tracking-[0.01em] text-[#A6AEA8]">{editingId ? "Edit goal" : "Add a purchase goal"}</p>
                <h3 className="mt-1 text-[1.15rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">{editingId ? "Update this goal" : "What are you saving for?"}</h3>
              </div>
            </div>
            {editingId ? (
              <button type="button" onClick={resetForm} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.76rem] text-[#A6AEA8] hover:bg-white/[0.04] hover:text-[#F3F5F2]">
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            ) : null}
          </div>

          <form onSubmit={handleSave} className="mt-6 space-y-5">
            {error ? <AuthFormMessage type="error" message={error} /> : null}
            {success ? <AuthFormMessage type="success" message={success} /> : null}

            <div>
              <label htmlFor="itemName" className="mb-2 block text-[0.78rem] font-medium text-[#D7DDD9]">Item name <span className="text-[#E07A7A]">*</span></label>
              <input id="itemName" value={form.itemName} onChange={(e) => setForm((p) => ({ ...p, itemName: e.target.value }))} className={inputClass} placeholder="e.g. MacBook Air" maxLength={120} required />
            </div>

            <div>
              <label htmlFor="targetAmount" className="mb-2 block text-[0.78rem] font-medium text-[#D7DDD9]">Item price <span className="text-[#E07A7A]">*</span></label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[0.95rem] text-[#8F9993]">$</span>
                <input id="targetAmount" value={form.targetAmount} onChange={(e) => setForm((p) => ({ ...p, targetAmount: e.target.value }))} className={`${inputClass} pl-9`} placeholder="0.00" inputMode="decimal" required />
              </div>
            </div>

            <div>
              <label htmlFor="imageUrl" className="mb-2 block text-[0.78rem] font-medium text-[#D7DDD9]">Image URL <span className="font-normal text-[#7F8A84]">(optional)</span></label>
              <input id="imageUrl" value={form.imageUrl} onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))} className={inputClass} placeholder="https://..." inputMode="url" />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label htmlFor="description" className="block text-[0.78rem] font-medium text-[#D7DDD9]">Description <span className="font-normal text-[#7F8A84]">(optional)</span></label>
                <span className="text-[0.7rem] text-[#7F8A84]">{form.description.length}/280</span>
              </div>
              <textarea id="description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className={`${inputClass} resize-none`} rows={3} maxLength={280} placeholder="Why this matters to you..." />
            </div>

            <button type="submit" disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A8DDB8] px-4 py-3 text-[0.9rem] font-semibold text-[#102016] transition-all duration-200 hover:bg-[#B7E4C4] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#A8DDB8]/30 disabled:cursor-not-allowed disabled:opacity-70">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {saving ? "Saving..." : editingId ? "Update goal" : "Save goal"}
            </button>
          </form>

          <p className="mt-4 text-[0.74rem] leading-relaxed text-[#7F8A84]">
            New trading profits go to your general savings balance. Your current priority goal tracks that balance.
          </p>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 px-1">
            <div>
              <p className="text-[0.8rem] font-medium tracking-[0.01em] text-[#A6AEA8]">Your goals</p>
              <h3 className="mt-1 text-[1.15rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">Purchase wishlist</h3>
            </div>
            <span className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-[0.72rem] text-[#A6AEA8]">{goals.length} item{goals.length === 1 ? "" : "s"}</span>
          </div>

          {goals.length === 0 ? (
            <div className="glass-panel rounded-2xl px-6 py-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#A8DDB8]/[0.1] text-[#A8DDB8] ring-1 ring-[#A8DDB8]/[0.16]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <p className="mt-4 text-[1rem] font-medium text-[#F3F5F2]">No goals yet</p>
              <p className="mx-auto mt-2 max-w-sm text-[0.82rem] leading-relaxed text-[#8F9993]">
                Add something you want to buy with your trading profits. Your first goal can become your current priority.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-2">
              {goals.map((goal) => (
                <GoalCard
                  key={goal.id}
                  goal={goal}
                  savings={savings}
                  busy={busyId === goal.id}
                  onEdit={() => startEdit(goal)}
                  onDelete={() => handleDelete(goal)}
                  onSetPriority={() => handleSetPriority(goal)}
                  onRemovePriority={() => handleRemovePriority(goal)}
                  onMarkPurchased={() => handleMarkPurchased(goal)}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function MiniStat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="glass-panel rounded-2xl p-5">
      <p className="text-[0.76rem] font-medium text-[#A6AEA8]">{label}</p>
      <p className="mt-3 truncate text-[1.35rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]" title={value}>{value}</p>
      <p className="mt-2 text-[0.72rem] text-[#8F9993]">{note}</p>
    </div>
  );
}

function GoalCard({
  goal,
  savings,
  busy,
  onEdit,
  onDelete,
  onSetPriority,
  onRemovePriority,
  onMarkPurchased,
}: {
  goal: PurchaseGoal;
  savings: number;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onSetPriority: () => void;
  onRemovePriority: () => void;
  onMarkPurchased: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const isPriority = goal.is_priority && goal.status === "active";
  const progress = goalProgress(goal, savings);
  const canMarkPurchased = goal.status === "active" && savings >= goal.target_amount;

  const status = goal.status === "purchased"
    ? { label: "Purchased", className: "bg-[#A8DDB8]/[0.12] text-[#BFE8CC] border-[#A8DDB8]/[0.18]" }
    : isPriority
      ? { label: "Current priority", className: "bg-[#A8DDB8]/[0.12] text-[#BFE8CC] border-[#A8DDB8]/[0.18]" }
      : { label: "Active", className: "bg-white/[0.05] text-[#D7DDD9] border-white/[0.1]" };

  return (
    <div className="glass-panel group overflow-hidden rounded-2xl">
      <div className="relative aspect-[16/10] bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))]">
        {goal.image_url && !imgError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={goal.image_url}
            alt={goal.item_name}
            className="h-full w-full object-cover"
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-[#7F8A84]">
              {goal.image_url && imgError ? <ImageOff className="h-6 w-6" /> : <ShoppingBag className="h-6 w-6" />}
              <span className="text-[0.72rem]">{goal.image_url && imgError ? "Image unavailable" : "No image"}</span>
            </div>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,rgba(16,19,17,0.55)_100%)]" />
        <div className="absolute left-3 top-3 flex items-center gap-2">
          <span className={`inline-flex rounded-full border px-2.5 py-1 text-[0.65rem] font-medium ${status.className}`}>
            {status.label}
          </span>
        </div>
        {isPriority ? (
          <div className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-[#102016]/50 text-[#A8DDB8] ring-1 ring-[#A8DDB8]/[0.2] backdrop-blur-sm">
            <Crown className="h-4 w-4" />
          </div>
        ) : null}
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4 className="truncate text-[1.02rem] font-semibold tracking-[-0.01em] text-[#F3F5F2]">{goal.item_name}</h4>
            <p className="mt-1 text-[0.82rem] text-[#A6AEA8]">Target {formatMoney(goal.target_amount)}</p>
          </div>
        </div>

        {goal.description ? (
          <p className="mt-3 line-clamp-2 text-[0.76rem] leading-relaxed text-[#8F9993]">{goal.description}</p>
        ) : null}

        <div className="mt-5">
          {isPriority ? (
            <>
              <div className="mb-2 flex items-end justify-between gap-3">
                <p className="text-[0.72rem] text-[#A6AEA8]">Savings progress</p>
                <p className="text-[0.76rem] font-medium text-[#DCE5DF]">{progress.percentage}%</p>
              </div>
              <div className="h-2 w-full rounded-full bg-white/[0.07] p-[2px]" role="progressbar" aria-label={`${goal.item_name} progress`} aria-valuenow={progress.percentage} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-[linear-gradient(90deg,#8FCCA6_0%,#A8DDB8_60%,#C2E8CC_100%)]" style={{ width: `${progress.percentage}%` }} />
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 text-[0.72rem]">
                <span className="text-[#A6AEA8]">Saved <span className="font-medium text-[#DCE5DF]">{formatMoney(progress.current)}</span></span>
                <span className="text-[#A6AEA8]">Remaining <span className="font-medium text-[#DCE5DF]">{formatMoney(progress.remaining)}</span></span>
              </div>
              {progress.ready ? (
                <div className="mt-4 rounded-xl border border-[#A8DDB8]/[0.18] bg-[#A8DDB8]/[0.08] px-3.5 py-3 text-[0.78rem] font-medium text-[#CBEBD5]">
                  It&apos;s time to make your purchase!
                </div>
              ) : null}
            </>
          ) : goal.status === "purchased" ? (
            <div className="rounded-xl border border-[#A8DDB8]/[0.12] bg-[#A8DDB8]/[0.05] px-3.5 py-3 text-[0.76rem] text-[#B9D8C4]">
              Purchased with your saved profits.
            </div>
          ) : (
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-3">
              <p className="text-[0.76rem] text-[#A6AEA8]">Progress is shown for your current priority goal.</p>
              <p className="mt-1 text-[0.72rem] text-[#7F8A84]">Set this as priority to track it against your savings balance.</p>
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/[0.07] pt-4">
          {goal.status === "active" && !isPriority ? (
            <button type="button" onClick={onSetPriority} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-[#A8DDB8]/[0.18] bg-[#A8DDB8]/[0.08] px-3 py-2 text-[0.72rem] font-medium text-[#CBEBD5] transition-colors hover:bg-[#A8DDB8]/[0.12] disabled:opacity-60">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Star className="h-3.5 w-3.5" />}
              Set priority
            </button>
          ) : null}
          {isPriority ? (
            <button type="button" onClick={onRemovePriority} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-[0.72rem] font-medium text-[#D7DDD9] transition-colors hover:bg-white/[0.06] disabled:opacity-60">
              {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Crown className="h-3.5 w-3.5" />}
              Remove priority
            </button>
          ) : null}
          {goal.status === "active" ? (
            <button type="button" onClick={onMarkPurchased} disabled={busy || !canMarkPurchased} title={!canMarkPurchased ? "Available when your savings cover the target amount" : "Mark as purchased"} className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-[0.72rem] font-medium text-[#D7DDD9] transition-colors hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-45">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark purchased
            </button>
          ) : null}
          {goal.status !== "purchased" ? (
            <button type="button" onClick={onEdit} disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.72rem] font-medium text-[#A6AEA8] transition-colors hover:bg-white/[0.04] hover:text-[#F3F5F2] disabled:opacity-60">
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
          ) : null}
          <button type="button" onClick={onDelete} disabled={busy} className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[0.72rem] font-medium text-[#C99A9A] transition-colors hover:bg-[#E07A7A]/[0.08] hover:text-[#F0CACA] disabled:opacity-60">
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
