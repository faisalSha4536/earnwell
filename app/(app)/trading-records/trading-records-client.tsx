"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Eye,
  Loader2,
  Plus,
  Trash2,
  X,
  Wallet,
  PiggyBank,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatMoney, parseMoneyInput, type FinancialAccount } from "@/lib/finance/account";
import {
  calculateTradingStats,
  deleteTradingRecord,
  formatRecordDate,
  friendlyTradingError,
  getTodayDateKey,
  recordTradingResult,
  type TradingRecord,
  type TradingRecordType,
} from "@/lib/finance/trading";
import { AuthFormMessage } from "@/components/auth/auth-form-message";

type Props = {
  initialAccount: FinancialAccount;
  initialRecords: TradingRecord[];
  initialLoadError: string | null;
};

type Filter = "all" | "profit" | "loss";

const inputClass =
  "w-full rounded-xl border border-white/[0.1] bg-white/[0.035] px-4 py-3 text-[0.9rem] text-[#F3F5F2] placeholder:text-[#7F8A84] outline-none transition-all duration-200 focus:border-[#A8DDB8]/45 focus:bg-white/[0.055] focus:ring-3 focus:ring-[#A8DDB8]/[0.10]";

function makeRequestId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `req_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export function TradingRecordsClient({ initialAccount, initialRecords, initialLoadError }: Props) {
  const router = useRouter();
  const [account, setAccount] = useState(initialAccount);
  const [records, setRecords] = useState(initialRecords);
  const [filter, setFilter] = useState<Filter>("all");

  const [date, setDate] = useState(getTodayDateKey());
  const [recordType, setRecordType] = useState<TradingRecordType>("profit");
  const [amountInput, setAmountInput] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(initialLoadError);
  const [success, setSuccess] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [detailRecord, setDetailRecord] = useState<TradingRecord | null>(null);
  const [requestId, setRequestId] = useState(makeRequestId());

  const amount = useMemo(() => parseMoneyInput(amountInput), [amountInput]);
  const todayKey = getTodayDateKey();
  const stats = useMemo(() => calculateTradingStats(records, todayKey), [records, todayKey]);

  const filtered = useMemo(
    () => (filter === "all" ? records : records.filter((r) => r.record_type === filter)),
    [records, filter]
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!date) {
      setError("Please select a date.");
      return;
    }
    if (date > todayKey) {
      setError("Date cannot be in the future.");
      return;
    }
    if (amount === null || amount <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }
    if (recordType === "loss" && amount > account.trading_capital) {
      setError("Loss cannot be greater than your available trading capital.");
      return;
    }
    const trimmedNote = note.trim();
    if (trimmedNote.length > 2000) {
      setError("Note must be 2000 characters or less.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    try {
      const result = await recordTradingResult(supabase, {
        record_date: date,
        record_type: recordType,
        amount,
        note: trimmedNote || null,
        request_id: requestId,
      });

      const nextRecord: TradingRecord = {
        ...result.record,
        user_id: records[0]?.user_id ?? "",
      };

      setAccount((prev) => ({ ...prev, ...result.account, id: prev.id, user_id: prev.user_id }));
      setRecords((prev) => {
        if (prev.some((r) => r.id === nextRecord.id)) return prev;
        return [nextRecord, ...prev].sort((a, b) => {
          if (a.record_date !== b.record_date) return a.record_date < b.record_date ? 1 : -1;
          return a.created_at < b.created_at ? 1 : -1;
        });
      });
      setSuccess(recordType === "profit" ? "Profit recorded and added to savings." : "Loss recorded and deducted from trading capital.");
      setAmountInput("");
      setNote("");
      setRequestId(makeRequestId());
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : "Could not save the record.";
      setError(friendlyTradingError(msg));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(record: TradingRecord) {
    const ok = window.confirm(`Delete this ${record.record_type} record of ${formatMoney(record.amount)}? Balances will be adjusted accordingly.`);
    if (!ok) return;
    setError(null);
    setSuccess(null);
    setDeletingId(record.id);
    const supabase = createClient();
    try {
      const result = await deleteTradingRecord(supabase, record.id);
      setAccount((prev) => ({ ...prev, ...result.account, id: prev.id, user_id: prev.user_id }));
      setRecords((prev) => prev.filter((r) => r.id !== record.id));
      setSuccess("Record deleted and balances adjusted.");
      router.refresh();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : typeof err === "object" && err !== null && "message" in err
            ? String((err as { message: unknown }).message)
            : "Could not delete the record.";
      setError(friendlyTradingError(msg));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6 sm:space-y-7">
      <section className="animate-fade-rise flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.68rem] font-medium tracking-[0.2em] text-[#7F8A84] uppercase">Performance</p>
          <h2 className="mt-2 text-[1.8rem] font-semibold tracking-[-0.03em] text-[#F3F5F2] sm:text-[2.2rem]">
            Trading Records
          </h2>
          <p className="mt-2 max-w-xl text-[0.92rem] leading-relaxed text-[#A6AEA8]">
            Record daily results and keep your balances accurate.
          </p>
        </div>
        <div className="glass-soft rounded-xl px-4 py-3">
          <p className="text-[0.66rem] tracking-[0.14em] text-[#7F8A84] uppercase">Available trading capital</p>
          <p className="mt-1 text-[1.05rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">{formatMoney(account.trading_capital)}</p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard label="Trading capital" value={formatMoney(account.trading_capital)} note="Available for trades" icon={Wallet} tone="neutral" />
        <SummaryCard label="Savings balance" value={formatMoney(account.savings_balance)} note="Profits saved" icon={PiggyBank} tone="positive" />
        <SummaryCard
          label="Today's result"
          value={`${stats.todayNet >= 0 ? "+" : "-"}${formatMoney(Math.abs(stats.todayNet)).replace("$", "$")}`}
          note={stats.todayNet === 0 ? "No records today" : stats.todayNet > 0 ? "Net profit today" : "Net loss today"}
          icon={stats.todayNet >= 0 ? TrendingUp : TrendingDown}
          tone={stats.todayNet >= 0 ? "positive" : "negative"}
        />
        <SummaryCard label="This month net" value={`${stats.monthNet >= 0 ? "+" : "-"}${formatMoney(Math.abs(stats.monthNet))}`} note={`${formatMoney(stats.monthProfit)} profit / ${formatMoney(stats.monthLoss)} loss`} icon={CalendarDays} tone={stats.monthNet >= 0 ? "positive" : "negative"} />
      </section>

      <section className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="glass-panel rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A8DDB8]/[0.1] text-[#A8DDB8] ring-1 ring-[#A8DDB8]/[0.16]">
              <Plus className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[0.8rem] font-medium tracking-[0.01em] text-[#A6AEA8]">Add daily result</p>
              <h3 className="mt-1 text-[1.15rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">Record a trade outcome</h3>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {error ? <AuthFormMessage type="error" message={error} /> : null}
            {success ? <AuthFormMessage type="success" message={success} /> : null}

            <div>
              <label htmlFor="record-date" className="mb-2 block text-[0.78rem] font-medium text-[#D7DDD9]">Date</label>
              <input id="record-date" type="date" value={date} max={todayKey} onChange={(e) => setDate(e.target.value)} className={inputClass} required />
            </div>

            <div>
              <span className="mb-2 block text-[0.78rem] font-medium text-[#D7DDD9]">Result type</span>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setRecordType("profit")} className={["flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-[0.88rem] font-medium transition-all duration-200", recordType === "profit" ? "border-[#8FD8A8]/30 bg-[#8FD8A8]/[0.1] text-[#BFE8CC]" : "border-white/[0.08] bg-white/[0.02] text-[#A6AEA8] hover:bg-white/[0.04] hover:text-[#F3F5F2]"].join(" ")}>
                  <ArrowUpRight className="h-4 w-4" /> Profit
                </button>
                <button type="button" onClick={() => setRecordType("loss")} className={["flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-[0.88rem] font-medium transition-all duration-200", recordType === "loss" ? "border-[#E07A7A]/30 bg-[#E07A7A]/[0.1] text-[#F0CACA]" : "border-white/[0.08] bg-white/[0.02] text-[#A6AEA8] hover:bg-white/[0.04] hover:text-[#F3F5F2]"].join(" ")}>
                  <ArrowDownRight className="h-4 w-4" /> Loss
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="amount" className="mb-2 block text-[0.78rem] font-medium text-[#D7DDD9]">Amount</label>
              <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[0.95rem] text-[#8F9993]">$</span>
                <input id="amount" type="text" inputMode="decimal" placeholder="0.00" value={amountInput} onChange={(e) => setAmountInput(e.target.value)} className={`${inputClass} pl-9`} required />
              </div>
              <p className="mt-2 text-[0.72rem] text-[#7F8A84]">
                {recordType === "profit" ? "Profit is added to your savings balance." : `Loss is deducted from trading capital (max ${formatMoney(account.trading_capital)}).`}
              </p>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <label htmlFor="note" className="block text-[0.78rem] font-medium text-[#D7DDD9]">Note <span className="font-normal text-[#7F8A84]">(optional)</span></label>
                <span className="text-[0.7rem] text-[#7F8A84]">{note.length}/2000</span>
              </div>
              <textarea id="note" rows={3} maxLength={2000} placeholder="e.g. EUR/USD morning session" value={note} onChange={(e) => setNote(e.target.value)} className={`${inputClass} resize-none`} />
            </div>

            <button type="submit" disabled={saving} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#A8DDB8] px-4 py-3 text-[0.9rem] font-semibold text-[#102016] transition-all duration-200 hover:bg-[#B7E4C4] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#A8DDB8]/30 disabled:cursor-not-allowed disabled:opacity-70">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {saving ? "Saving record..." : "Save record"}
            </button>
          </form>
        </div>

        <div className="glass-panel rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-[0.8rem] font-medium tracking-[0.01em] text-[#A6AEA8]">History</p>
              <h3 className="mt-1 text-[1.15rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">Previous records</h3>
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
              {(["all", "profit", "loss"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setFilter(f)} className={["rounded-lg px-3 py-1.5 text-[0.74rem] font-medium transition-colors duration-200", filter === f ? "bg-[#A8DDB8]/[0.12] text-[#CBEBD5]" : "text-[#8F9993] hover:text-[#D7DDD9]"].join(" ")}>
                  {f === "all" ? "All" : f === "profit" ? "Profits" : "Losses"}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.1] bg-white/[0.02] px-5 py-10 text-center">
                <p className="text-[0.92rem] font-medium text-[#D7DDD9]">No records yet</p>
                <p className="mt-1.5 text-[0.8rem] leading-relaxed text-[#8F9993]">
                  {filter === "all" ? "Your saved profit and loss entries will appear here." : `No ${filter} records found.`}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.05]">
                {filtered.map((r) => (
                  <RecordRow key={r.id} record={r} onView={() => setDetailRecord(r)} onDelete={() => handleDelete(r)} deleting={deletingId === r.id} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {detailRecord ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4" onClick={() => setDetailRecord(null)}>
          <div role="dialog" aria-modal="true" aria-label="Trade details" onClick={(e) => e.stopPropagation()} style={{ background: "linear-gradient(180deg, rgba(24, 30, 26, 0.96) 0%, rgba(16, 20, 17, 0.98) 100%)" }} className="glass-panel w-full max-w-lg rounded-2xl p-5 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[0.68rem] font-medium tracking-[0.2em] text-[#7F8A84] uppercase">Trade details</p>
                <h3 className="mt-2 text-[1.35rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
                  {detailRecord.record_type === "profit" ? "Profit" : "Loss"}
                </h3>
              </div>
              <button type="button" onClick={() => setDetailRecord(null)} title="Close" className="rounded-lg p-1.5 text-[#8F9993] transition-colors hover:bg-white/[0.06] hover:text-[#F3F5F2]">
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className={["mt-4 text-[2rem] font-semibold tracking-[-0.03em]", detailRecord.record_type === "profit" ? "text-[#8FD8A8]" : "text-[#E07A7A]"].join(" ")}>
              {detailRecord.record_type === "profit" ? "+" : "-"}
              {formatMoney(detailRecord.amount)}
            </p>

            <dl className="mt-5 space-y-3 border-t border-white/[0.07] pt-5 text-[0.85rem]">
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[#8F9993]">Date</dt>
                <dd className="text-right text-[#E6EBE7]">{formatRecordDate(detailRecord.record_date)}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[#8F9993]">Balance effect</dt>
                <dd className="text-right text-[#E6EBE7]">{detailRecord.record_type === "profit" ? "Added to savings" : "Deducted from trading capital"}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-[#8F9993]">Saved</dt>
                <dd className="text-right text-[#E6EBE7]">{formatRecordTimestamp(detailRecord.created_at)}</dd>
              </div>
              <div className="border-t border-white/[0.07] pt-3">
                <dt className="text-[#8F9993]">Note</dt>
                <dd className="mt-2 max-h-60 overflow-y-auto whitespace-pre-wrap break-words text-[0.88rem] leading-relaxed text-[#D7DDD9]">
                  {detailRecord.note ? detailRecord.note : "No note"}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex justify-end">
              <button type="button" onClick={() => setDetailRecord(null)} className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-[0.84rem] font-medium text-[#D7DDD9] transition-colors hover:bg-white/[0.08]">
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function formatRecordTimestamp(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

function SummaryCard({ label, value, note, icon: Icon, tone }: { label: string; value: string; note: string; icon: typeof Wallet; tone: "neutral" | "positive" | "negative" }) {
  const toneMap = {
    neutral: { icon: "bg-white/[0.05] text-[#D7DDD9] ring-white/[0.08]", value: "text-[#F3F5F2]" },
    positive: { icon: "bg-[#8FD8A8]/[0.1] text-[#8FD8A8] ring-[#8FD8A8]/[0.16]", value: "text-[#BFE8CC]" },
    negative: { icon: "bg-[#E07A7A]/[0.1] text-[#E07A7A] ring-[#E07A7A]/[0.16]", value: "text-[#F0CACA]" },
  }[tone];
  return (
    <div className="glass-panel rounded-2xl p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[0.76rem] font-medium text-[#A6AEA8]">{label}</p>
          <p className={`mt-3 text-[1.6rem] font-semibold tracking-[-0.03em] ${toneMap.value}`}>{value}</p>
          <p className="mt-2 text-[0.72rem] text-[#8F9993]">{note}</p>
        </div>
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${toneMap.icon}`}>
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
        </div>
      </div>
    </div>
  );
}

function RecordRow({ record, onView, onDelete, deleting }: { record: TradingRecord; onView: () => void; onDelete: () => void; deleting: boolean }) {
  const isProfit = record.record_type === "profit";
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 sm:items-center">
      <div className="flex min-w-0 items-start gap-3 sm:items-center">
        <div className={["mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 sm:mt-0", isProfit ? "bg-[#8FD8A8]/[0.1] text-[#8FD8A8] ring-[#8FD8A8]/[0.16]" : "bg-[#E07A7A]/[0.1] text-[#E07A7A] ring-[#E07A7A]/[0.16]"].join(" ")}>
          {isProfit ? <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={1.8} /> : <ArrowDownRight className="h-[18px] w-[18px]" strokeWidth={1.8} />}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <p className="text-[0.9rem] font-medium text-[#EEF2EF]">{isProfit ? "Profit" : "Loss"}</p>
            <span className={["inline-flex rounded-full px-2 py-0.5 text-[0.65rem] font-medium", isProfit ? "bg-[#8FD8A8]/[0.1] text-[#9FD9B4]" : "bg-[#E07A7A]/[0.1] text-[#E8B0B0]"].join(" ")}>
              {isProfit ? "Saved" : "Capital"}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.72rem] text-[#8F9993]">
            <span>{formatRecordDate(record.record_date)}</span>
            {record.note ? <><span className="h-1 w-1 rounded-full bg-[#5F6964]" /><span className="truncate text-[#A6AEA8]">{record.note}</span></> : null}
          </div>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p className={["text-[0.95rem] font-semibold tracking-[-0.01em]", isProfit ? "text-[#8FD8A8]" : "text-[#E07A7A]"].join(" ")}>
          {isProfit ? "+" : "-"}
          {formatMoney(record.amount)}
        </p>
        <p className="mt-1 text-[0.68rem] text-[#7F8A84]">{isProfit ? "To savings" : "From capital"}</p>
        <div className="mt-1 flex items-center justify-end gap-1">
          <button type="button" onClick={onView} title="View details" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[0.7rem] font-medium text-[#A6AEA8] transition-colors hover:bg-white/[0.06] hover:text-[#F3F5F2]">
            <Eye className="h-3.5 w-3.5" />
            Details
          </button>
          <button type="button" onClick={onDelete} disabled={deleting} title="Delete record" className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[0.7rem] font-medium text-[#C99A9A] transition-colors hover:bg-[#E07A7A]/[0.08] hover:text-[#F0CACA] disabled:opacity-60">
            {deleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
