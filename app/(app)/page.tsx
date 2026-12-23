import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  PiggyBank,
  Target,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFinancialAccount, formatMoney } from "@/lib/finance/account";
import {
  calculateTradingStats,
  formatRecordDate,
  getTodayDateKey,
  getTradingRecords,
  type TradingRecord,
} from "@/lib/finance/trading";
import { getPriorityPurchaseGoal } from "@/lib/finance/goals";

function StatCard({
  label,
  value,
  note,
  icon: Icon,
  tone,
  delay,
}: {
  label: string;
  value: string;
  note: string;
  icon: typeof Wallet;
  tone: "neutral" | "positive" | "accent";
  delay: string;
}) {
  const toneStyles = {
    neutral: {
      iconWrap: "bg-white/[0.05] text-[#D7DDD9] ring-white/[0.08]",
      note: "text-[#A6AEA8]",
    },
    positive: {
      iconWrap: "bg-[#A8DDB8]/[0.1] text-[#A8DDB8] ring-[#A8DDB8]/[0.18]",
      note: "text-[#9BCBAA]",
    },
    accent: {
      iconWrap: "bg-[#A8DDB8]/[0.1] text-[#A8DDB8] ring-[#A8DDB8]/[0.18]",
      note: "text-[#A6AEA8]",
    },
  }[tone];

  return (
    <div
      className={`glass-panel animate-fade-rise group relative overflow-hidden rounded-2xl p-5 sm:p-6 ${delay}`}
    >
      <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#A8DDB8]/[0.05] blur-2xl transition-opacity duration-300 group-hover:opacity-100" />
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.8rem] font-medium tracking-[0.01em] text-[#A6AEA8]">
            {label}
          </p>
          <p className="mt-3 text-[2rem] font-semibold leading-none tracking-[-0.03em] text-[#F3F5F2] sm:text-[2.2rem]">
            {value}
          </p>
          <p className={`mt-3 text-[0.78rem] ${toneStyles.note}`}>{note}</p>
        </div>
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ${toneStyles.iconWrap}`}
        >
          <Icon className="h-5 w-5" strokeWidth={1.8} />
        </div>
      </div>
    </div>
  );
}

function GoalProgress({
  name,
  target,
  saved,
}: {
  name: string | null;
  target: number | null;
  saved: number;
}) {
  const hasGoal = !!name && target !== null && target > 0;
  const remaining = hasGoal ? Math.max(0, target - saved) : 0;
  const percentage = hasGoal ? Math.min(100, Math.round((saved / target) * 100)) : 0;
  const ready = hasGoal && saved >= target;

  return (
    <div className="glass-panel animate-fade-rise animate-delay-3 relative overflow-hidden rounded-2xl p-5 sm:p-6">
      <div className="pointer-events-none absolute right-0 top-0 h-40 w-40 rounded-full bg-[#A8DDB8]/[0.07] blur-3xl" />
      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A8DDB8]/[0.1] text-[#A8DDB8] ring-1 ring-[#A8DDB8]/[0.15]">
                <Target className="h-4 w-4" strokeWidth={1.8} />
              </span>
              <p className="text-[0.8rem] font-medium tracking-[0.01em] text-[#A6AEA8]">
                {hasGoal ? "Current priority purchase" : "Savings goal"}
              </p>
            </div>
            <h2 className="mt-4 text-[1.45rem] font-semibold tracking-[-0.02em] text-[#F3F5F2] sm:text-[1.7rem]">
              {hasGoal ? name : "No priority goal yet"}
            </h2>
            <p className="mt-1.5 text-[0.84rem] text-[#A6AEA8]">
              {hasGoal
                ? ready
                  ? "You've saved enough for this goal."
                  : "Your general savings are tracking this goal."
                : "Choose a priority goal in your wishlist to track it here."}
            </p>
          </div>
          <div className="rounded-full border border-[#A8DDB8]/[0.2] bg-[#A8DDB8]/[0.08] px-3 py-1.5 text-[0.72rem] font-medium text-[#B9E4C6]">
            {hasGoal ? (ready ? "Ready" : "In progress") : "No priority"}
          </div>
        </div>

        <div className="mt-7">
          <div className="mb-3 flex items-end justify-between gap-4">
            <div className="flex items-baseline gap-2">
              <span className="text-[2rem] font-semibold tracking-[-0.03em] text-[#F3F5F2]">
                {percentage}%
              </span>
              <span className="text-[0.8rem] text-[#8F9993]">complete</span>
            </div>
            <p className="text-[0.8rem] text-[#A6AEA8]">
              <span className="font-medium text-[#DCE5DF]">{formatMoney(saved)}</span>
              <span className="text-[#7F8A84]"> / </span>{hasGoal ? formatMoney(target) : "—"}
            </p>
          </div>

          <div
            className="h-2.5 w-full rounded-full bg-white/[0.07] p-[2px]"
            role="progressbar"
            aria-label={hasGoal ? `${name} savings progress` : "Savings progress"}
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="relative h-full rounded-full bg-[linear-gradient(90deg,#8FCCA6_0%,#A8DDB8_55%,#C2E8CC_100%)] transition-[width] duration-700 ease-out"
              style={{ width: `${percentage}%` }}
            >
              <span className="absolute inset-0 rounded-full bg-[linear-gradient(180deg,rgba(255,255,255,0.35),transparent)]" />
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 border-t border-white/[0.07] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-[0.82rem] text-[#A6AEA8]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#A8DDB8]" />
              <span>
                {hasGoal ? (
                  ready ? (
                    <span className="font-medium text-[#CBEBD5]">It&apos;s time to make your purchase!</span>
                  ) : (
                    <>
                      <span className="font-medium text-[#DCE5DF]">{formatMoney(remaining)}</span>{" "}
                      remaining to reach your goal
                    </>
                  )
                ) : (
                  <>Your savings balance: <span className="font-medium text-[#DCE5DF]">{formatMoney(saved)}</span></>
                )}
              </span>
            </div>
            <Link href="/wishlist" className="inline-flex items-center gap-1.5 text-[0.76rem] font-medium text-[#A8DDB8] transition-colors hover:text-[#C2E8CC]">
              {hasGoal ? "Manage wishlist" : "Set a priority goal"}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function ActivityRow({
  title,
  date,
  amount,
  kind,
  tag,
}: {
  title: string;
  date: string;
  amount: string;
  kind: "profit" | "loss";
  tag: string;
}) {
  const isProfit = kind === "profit";
  return (
    <div className="group flex items-center justify-between gap-4 rounded-xl px-3 py-3 transition-colors duration-200 hover:bg-white/[0.03] sm:px-4">
      <div className="flex min-w-0 items-center gap-3 sm:gap-4">
        <div
          className={[
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1",
            isProfit
              ? "bg-[#8FD8A8]/[0.1] text-[#8FD8A8] ring-[#8FD8A8]/[0.16]"
              : "bg-[#E07A7A]/[0.1] text-[#E07A7A] ring-[#E07A7A]/[0.16]",
          ].join(" ")}
        >
          {isProfit ? (
            <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={1.8} />
          ) : (
            <ArrowDownRight className="h-[18px] w-[18px]" strokeWidth={1.8} />
          )}
        </div>
        <div className="min-w-0">
          <p className="truncate text-[0.9rem] font-medium text-[#EEF2EF]">
            {title}
          </p>
          <div className="mt-1 flex items-center gap-2 text-[0.72rem] text-[#8F9993]">
            <span>{date}</span>
            <span className="h-1 w-1 rounded-full bg-[#5F6964]" />
            <span className={isProfit ? "text-[#93B8A0]" : "text-[#C99A9A]"}>
              {tag}
            </span>
          </div>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <p
          className={[
            "text-[0.92rem] font-semibold tracking-[-0.01em]",
            isProfit ? "text-[#8FD8A8]" : "text-[#E07A7A]",
          ].join(" ")}
        >
          {amount}
        </p>
        <p className="mt-1 text-[0.68rem] text-[#7F8A84]">Settled</p>
      </div>
    </div>
  );
}

function RecentActivity({ records }: { records: TradingRecord[] }) {
  return (
    <div className="glass-panel animate-fade-rise animate-delay-4 flex h-full flex-col rounded-2xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[0.8rem] font-medium tracking-[0.01em] text-[#A6AEA8]">
            Recent activity
          </p>
          <h2 className="mt-2 text-[1.2rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
            Latest trading activity
          </h2>
        </div>
      </div>

      <div className="mt-5 -mx-1 flex-1 sm:-mx-2">
        {records.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/[0.1] bg-white/[0.02] px-5 py-10 text-center">
            <p className="text-[0.9rem] font-medium text-[#D7DDD9]">No trading activity yet</p>
            <p className="mt-1.5 text-[0.78rem] leading-relaxed text-[#8F9993]">
              Record your first profit or loss to see it here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {records.map((item) => {
              const isProfit = item.record_type === "profit";
              return (
                <ActivityRow
                  key={item.id}
                  title={isProfit ? "Trading profit" : "Trading loss"}
                  date={formatRecordDate(item.record_date)}
                  amount={`${isProfit ? "+" : "-"}${formatMoney(item.amount)}`}
                  kind={item.record_type}
                  tag={item.note || (isProfit ? "Profit" : "Loss")}
                />
              );
            })}
          </div>
        )}
      </div>

      <div className="mt-5 border-t border-white/[0.07] pt-4">
        <Link
          href="/trading-records"
          className="inline-flex items-center gap-2 text-[0.8rem] font-medium text-[#A8DDB8] transition-colors duration-200 hover:text-[#C2E8CC]"
        >
          View all records
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

function InsightCard({
  monthProfit,
  monthLoss,
  monthNet,
  todayNet,
}: {
  monthProfit: number;
  monthLoss: number;
  monthNet: number;
  todayNet: number;
}) {
  const netPositive = monthNet >= 0;
  return (
    <div className="glass-panel animate-fade-rise animate-delay-4 relative overflow-hidden rounded-2xl p-5 sm:p-6">
      <div className="pointer-events-none absolute -bottom-10 -right-6 h-36 w-36 rounded-full bg-[#A8DDB8]/[0.08] blur-2xl" />
      <div className="relative">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#A8DDB8]/[0.1] text-[#A8DDB8] ring-1 ring-[#A8DDB8]/[0.15]">
            <Sparkles className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <p className="text-[0.8rem] font-medium tracking-[0.01em] text-[#A6AEA8]">
            Monthly snapshot
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
            <p className="text-[0.72rem] text-[#8F9993]">This month&apos;s profit</p>
            <p className="mt-2 text-[1.45rem] font-semibold tracking-[-0.02em] text-[#BFE8CC]">
              +{formatMoney(monthProfit)}
            </p>
            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#8FD8A8]/[0.1] px-2 py-1 text-[0.68rem] font-medium text-[#9FD9B4]">
              <TrendingUp className="h-3 w-3" />
              Profit
            </div>
          </div>
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-4">
            <p className="text-[0.72rem] text-[#8F9993]">This month&apos;s loss</p>
            <p className="mt-2 text-[1.45rem] font-semibold tracking-[-0.02em] text-[#F0CACA]">
              -{formatMoney(monthLoss)}
            </p>
            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#E07A7A]/[0.1] px-2 py-1 text-[0.68rem] font-medium text-[#E8B0B0]">
              <TrendingDown className="h-3 w-3" />
              Loss
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-[#A8DDB8]/[0.1] bg-[#A8DDB8]/[0.05] p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[0.76rem] font-medium text-[#D7EADF]">Net this month</p>
            <p className={`text-[0.9rem] font-semibold ${netPositive ? "text-[#BFE8CC]" : "text-[#F0CACA]"}`}>
              {netPositive ? "+" : "-"}{formatMoney(Math.abs(monthNet))}
            </p>
          </div>
          <p className="mt-1.5 text-[0.76rem] leading-relaxed text-[#A6AEA8]">
            Today&apos;s result: <span className={todayNet >= 0 ? "text-[#9FD9B4]" : "text-[#E8B0B0]"}>{todayNet >= 0 ? "+" : "-"}{formatMoney(Math.abs(todayNet))}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const account = await getFinancialAccount(supabase, user.id);
  if (!account) {
    redirect("/setup");
  }

  let records: TradingRecord[] = [];
  let priorityGoal = null;
  try {
    [records, priorityGoal] = await Promise.all([
      getTradingRecords(supabase, user.id, 50),
      getPriorityPurchaseGoal(supabase as unknown as Parameters<typeof getPriorityPurchaseGoal>[0], user.id),
    ]);
  } catch {
    records = [];
    priorityGoal = null;
  }

  const todayKey = getTodayDateKey();
  const stats = calculateTradingStats(records, todayKey);
  const recent = records.slice(0, 4);

  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const todayText =
    stats.todayNet === 0
      ? "No result recorded today"
      : `${stats.todayNet > 0 ? "+" : "-"}${formatMoney(Math.abs(stats.todayNet))} today`;

  const cards = [
    {
      label: "Total trading capital",
      value: formatMoney(account.trading_capital),
      note: "Available for trading",
      icon: Wallet,
      tone: "neutral" as const,
    },
    {
      label: "Saved profits",
      value: formatMoney(account.savings_balance),
      note: `${stats.monthProfit > 0 ? `+${formatMoney(stats.monthProfit)} this month` : "No profits this month yet"}`,
      icon: PiggyBank,
      tone: "positive" as const,
    },
    {
      label: "Today's result",
      value: `${stats.todayNet >= 0 ? "+" : "-"}${formatMoney(Math.abs(stats.todayNet))}`,
      note: todayText,
      icon: stats.todayNet >= 0 ? TrendingUp : TrendingDown,
      tone: stats.todayNet < 0 ? ("neutral" as const) : ("accent" as const),
    },
  ];

  const goalName = priorityGoal?.item_name ?? null;
  const goalTarget = priorityGoal?.target_amount ?? null;

  return (
      <div className="space-y-6 sm:space-y-7">
        <section className="animate-fade-rise flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-[0.72rem] text-[#A6AEA8]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#A8DDB8]" />
              {todayLabel}
            </p>
            <h2 className="mt-4 text-[1.8rem] font-semibold tracking-[-0.03em] text-[#F3F5F2] sm:text-[2.2rem]">
              Good to see you again.
            </h2>
            <p className="mt-2 max-w-xl text-[0.92rem] leading-relaxed text-[#A6AEA8]">
              Here&apos;s a clear view of your trading progress and the savings
              you&apos;re building.
            </p>
          </div>
          <div className="hidden sm:block">
            <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-right">
              <p className="text-[0.68rem] tracking-[0.14em] text-[#7F8A84] uppercase">
                Total balance
              </p>
              <p className="mt-1 text-[0.9rem] font-medium text-[#BFE3CA]">
                {formatMoney(account.total_balance)}
              </p>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
          {cards.map((stat, index) => (
            <StatCard
              key={stat.label}
              {...stat}
              delay={
                index === 0
                  ? "animate-delay-1"
                  : index === 1
                    ? "animate-delay-2"
                    : "animate-delay-3"
              }
            />
          ))}
        </section>

        <section className="grid gap-4 sm:gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <GoalProgress name={goalName} target={goalTarget} saved={account.savings_balance} />
          <InsightCard
            monthProfit={stats.monthProfit}
            monthLoss={stats.monthLoss}
            monthNet={stats.monthNet}
            todayNet={stats.todayNet}
          />
        </section>

        <section className="grid gap-4 sm:gap-5">
          <RecentActivity records={recent} />
        </section>
      </div>
  );
}
