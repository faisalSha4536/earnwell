"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Wallet,
  LineChart,
  PiggyBank,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatMoney, parseMoneyInput } from "@/lib/finance/account";
import {
  authPrimaryButtonClassName,
  authSecondaryButtonClassName,
} from "@/components/auth/auth-shell";
import { AuthFormMessage } from "@/components/auth/auth-form-message";
import { SignOutButton } from "@/components/auth/sign-out-button";

type SetupFormProps = {
  userId: string;
  name: string;
};

const steps = [
  { id: 1, label: "Total balance", icon: Wallet },
  { id: 2, label: "Trading capital", icon: LineChart },
  { id: 3, label: "Purchase savings", icon: PiggyBank },
  { id: 4, label: "Review", icon: ShieldCheck },
] as const;

function currencyInputClassName(hasError?: boolean) {
  return [
    "w-full rounded-xl border bg-white/[0.035] px-4 py-3.5 pl-11 text-[1rem] text-[#F3F5F2] placeholder:text-[#7F8A84] outline-none transition-all duration-200",
    hasError
      ? "border-[#E07A7A]/35 focus:border-[#E07A7A]/55 focus:ring-3 focus:ring-[#E07A7A]/[0.10]"
      : "border-white/[0.1] focus:border-[#A8DDB8]/45 focus:bg-white/[0.055] focus:ring-3 focus:ring-[#A8DDB8]/[0.10]",
  ].join(" ");
}

export function SetupForm({ userId, name }: SetupFormProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [totalBalanceInput, setTotalBalanceInput] = useState("");
  const [tradingCapitalInput, setTradingCapitalInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const totalBalance = useMemo(
    () => parseMoneyInput(totalBalanceInput),
    [totalBalanceInput]
  );
  const tradingCapital = useMemo(
    () => parseMoneyInput(tradingCapitalInput),
    [tradingCapitalInput]
  );

  const savingsBalance =
    totalBalance !== null && tradingCapital !== null
      ? Math.round((totalBalance - tradingCapital) * 100) / 100
      : null;

  const firstName = name.split(" ")[0] || "there";

  function goNext() {
    setError(null);

    if (step === 1) {
      if (totalBalance === null) {
        setError("Enter a valid total balance (0 or more).");
        return;
      }
      if (totalBalance < 0) {
        setError("Total balance cannot be negative.");
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (totalBalance === null) {
        setError("Please enter your total available balance first.");
        setStep(1);
        return;
      }
      if (tradingCapital === null) {
        setError("Enter a valid trading capital amount (0 or more).");
        return;
      }
      if (tradingCapital < 0) {
        setError("Trading capital cannot be negative.");
        return;
      }
      if (tradingCapital > totalBalance) {
        setError("Trading capital cannot be greater than your total available balance.");
        return;
      }
      setStep(3);
      return;
    }

    if (step === 3) {
      if (savingsBalance === null || savingsBalance < 0) {
        setError("Your savings amount could not be calculated. Please review your numbers.");
        return;
      }
      setStep(4);
    }
  }

  function goBack() {
    setError(null);
    setStep((s) => Math.max(1, s - 1));
  }

  async function handleConfirm() {
    setError(null);

    if (totalBalance === null || tradingCapital === null || savingsBalance === null) {
      setError("Please complete all setup steps before confirming.");
      return;
    }
    if (totalBalance < 0 || tradingCapital < 0 || savingsBalance < 0) {
      setError("Balances cannot be negative.");
      return;
    }
    if (tradingCapital > totalBalance) {
      setError("Trading capital cannot be greater than your total available balance.");
      return;
    }
    if (savingsBalance !== Math.round((totalBalance - tradingCapital) * 100) / 100) {
      setError("Savings calculation is out of sync. Please review your amounts.");
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: insertError } = await supabase.from("financial_accounts").insert({
      user_id: userId,
      total_balance: totalBalance,
      trading_capital: tradingCapital,
      savings_balance: savingsBalance,
    });

    if (insertError) {
      // Unique violation means setup already exists (double submit / another tab).
      if (insertError.code === "23505") {
        router.replace("/");
        router.refresh();
        return;
      }
      setError(insertError.message || "Could not save your financial setup. Please try again.");
      setLoading(false);
      return;
    }

    router.replace("/");
    router.refresh();
  }

  const progress = (step / steps.length) * 100;

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#101311] px-4 py-8 sm:px-6 sm:py-10">
      <div className="ambient-glow pointer-events-none fixed inset-0 z-0" />
      <div className="pointer-events-none fixed -top-24 right-[-8%] z-0 h-[340px] w-[340px] rounded-full bg-[#A8DDB8]/[0.06] blur-3xl" />
      <div className="pointer-events-none fixed bottom-[8%] left-[10%] z-0 h-[260px] w-[260px] rounded-full bg-[#7FAF93]/[0.05] blur-3xl" />

      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-4rem)] w-full max-w-[720px] items-center justify-center">
        <div className="glass-panel animate-fade-rise w-full rounded-3xl p-6 sm:p-8 md:p-10">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[0.68rem] font-medium tracking-[0.2em] text-[#8C9690] uppercase">
                Financial setup
              </p>
              <h1 className="mt-3 text-[1.75rem] font-semibold tracking-[-0.03em] text-[#F3F5F2] sm:text-[2rem]">
                Let&apos;s set up your starting point, {firstName}.
              </h1>
              <p className="mt-2 max-w-xl text-[0.9rem] leading-relaxed text-[#A6AEA8]">
                A clear starting balance helps Earnwell track your trading capital
                and purchase savings accurately.
              </p>
            </div>
            <div className="hidden rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 sm:block">
              <p className="text-[0.65rem] tracking-[0.14em] text-[#7F8A84] uppercase">
                Step
              </p>
              <p className="mt-1 text-sm font-medium text-[#DCE5DF]">
                {step} <span className="text-[#7F8A84]">/</span> {steps.length}
              </p>
            </div>
          </div>

          <div className="mt-8">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {steps.map((s) => {
                  const Icon = s.icon;
                  const active = s.id === step;
                  const done = s.id < step;
                  return (
                    <div
                      key={s.id}
                      className={[
                        "flex h-9 w-9 items-center justify-center rounded-xl border transition-all duration-200",
                        active
                          ? "border-[#A8DDB8]/25 bg-[#A8DDB8]/[0.12] text-[#A8DDB8]"
                          : done
                            ? "border-[#A8DDB8]/15 bg-[#A8DDB8]/[0.06] text-[#93B8A0]"
                            : "border-white/[0.08] bg-white/[0.02] text-[#7F8A84]",
                      ].join(" ")}
                      aria-label={s.label}
                      title={s.label}
                    >
                      {done ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" strokeWidth={1.8} />
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-[0.76rem] text-[#8F9993] sm:hidden">
                Step {step} of {steps.length}
              </p>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/[0.07] p-[1px]">
              <div
                className="h-full rounded-full bg-[linear-gradient(90deg,#8FCCA6_0%,#A8DDB8_70%,#C2E8CC_100%)] transition-all duration-500 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="mt-8 min-h-[260px]">
            {error ? (
              <div className="mb-5">
                <AuthFormMessage type="error" message={error} />
              </div>
            ) : null}

            {step === 1 && (
              <div className="animate-fade-rise">
                <p className="text-[0.8rem] font-medium text-[#A8DDB8]">
                  Step 1 of 4
                </p>
                <h2 className="mt-2 text-[1.35rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
                  How much money do you currently have in total?
                </h2>
                <p className="mt-2 text-[0.88rem] leading-relaxed text-[#A6AEA8]">
                  This represents your complete current financial balance, not just
                  your trading account.
                </p>

                <div className="mt-7 max-w-[360px]">
                  <label
                    htmlFor="totalBalance"
                    className="mb-2 block text-[0.78rem] font-medium text-[#D7DDD9]"
                  >
                    Total available balance
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[0.95rem] text-[#8F9993]">
                      $
                    </span>
                    <input
                      id="totalBalance"
                      name="totalBalance"
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={totalBalanceInput}
                      onChange={(e) => setTotalBalanceInput(e.target.value)}
                      className={currencyInputClassName(!!error)}
                      autoComplete="off"
                    />
                  </div>
                  <p className="mt-3 text-[0.74rem] text-[#8F9993]">
                    Use the full amount you have available right now.
                  </p>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="animate-fade-rise">
                <p className="text-[0.8rem] font-medium text-[#A8DDB8]">
                  Step 2 of 4
                </p>
                <h2 className="mt-2 text-[1.35rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
                  How much of this money do you want to use for trading?
                </h2>
                <p className="mt-2 text-[0.88rem] leading-relaxed text-[#A6AEA8]">
                  This amount must not be greater than your total available balance.
                </p>

                <div className="mt-6 grid gap-5 sm:grid-cols-[minmax(0,1fr)_220px] sm:items-end">
                  <div>
                    <label
                      htmlFor="tradingCapital"
                      className="mb-2 block text-[0.78rem] font-medium text-[#D7DDD9]"
                    >
                      Trading capital
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[0.95rem] text-[#8F9993]">
                        $
                      </span>
                      <input
                        id="tradingCapital"
                        name="tradingCapital"
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={tradingCapitalInput}
                        onChange={(e) => setTradingCapitalInput(e.target.value)}
                        className={currencyInputClassName(!!error)}
                        autoComplete="off"
                      />
                    </div>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-4">
                    <p className="text-[0.7rem] tracking-[0.12em] text-[#7F8A84] uppercase">
                      Total available
                    </p>
                    <p className="mt-2 text-[1.2rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
                      {totalBalance !== null ? formatMoney(totalBalance) : "—"}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-[0.74rem] text-[#8F9993]">
                  The rest will be set aside as purchase savings.
                </p>
              </div>
            )}

            {step === 3 && (
              <div className="animate-fade-rise">
                <p className="text-[0.8rem] font-medium text-[#A8DDB8]">
                  Step 3 of 4
                </p>
                <h2 className="mt-2 text-[1.35rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
                  Your initial purchase savings
                </h2>
                <p className="mt-2 text-[0.88rem] leading-relaxed text-[#A6AEA8]">
                  This is calculated automatically from the numbers you entered.
                </p>

                <div className="mt-7 rounded-2xl border border-[#A8DDB8]/[0.14] bg-[#A8DDB8]/[0.05] p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#A8DDB8]/[0.12] text-[#A8DDB8] ring-1 ring-[#A8DDB8]/[0.18]">
                      <PiggyBank className="h-5 w-5" strokeWidth={1.8} />
                    </span>
                    <div>
                      <p className="text-[0.76rem] font-medium tracking-[0.04em] text-[#B9D8C4] uppercase">
                        Purchase savings
                      </p>
                      <p className="mt-1 text-[0.8rem] text-[#A6AEA8]">
                        Total available balance minus trading capital
                      </p>
                    </div>
                  </div>
                  <p className="mt-6 text-[2.2rem] font-semibold tracking-[-0.03em] text-[#F3F5F2]">
                    {savingsBalance !== null ? formatMoney(savingsBalance) : "—"}
                  </p>
                  <div className="mt-5 grid gap-3 border-t border-white/[0.08] pt-4 text-[0.82rem] sm:grid-cols-2">
                    <div className="flex items-center justify-between gap-4 text-[#A6AEA8]">
                      <span>Total available balance</span>
                      <span className="font-medium text-[#E6ECE8]">
                        {totalBalance !== null ? formatMoney(totalBalance) : "—"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4 text-[#A6AEA8]">
                      <span>Trading capital</span>
                      <span className="font-medium text-[#E6ECE8]">
                        {tradingCapital !== null ? formatMoney(tradingCapital) : "—"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="animate-fade-rise">
                <p className="text-[0.8rem] font-medium text-[#A8DDB8]">
                  Step 4 of 4
                </p>
                <h2 className="mt-2 text-[1.35rem] font-semibold tracking-[-0.02em] text-[#F3F5F2]">
                  Review your starting position
                </h2>
                <p className="mt-2 text-[0.88rem] leading-relaxed text-[#A6AEA8]">
                  Confirm these amounts. You can start tracking from this baseline.
                </p>

                <div className="mt-7 space-y-3">
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.05] text-[#D7DDD9]">
                        <Wallet className="h-4 w-4" />
                      </span>
                      <span className="text-[0.88rem] text-[#C9D2CC]">Total available balance</span>
                    </div>
                    <span className="text-[1rem] font-semibold text-[#F3F5F2]">
                      {totalBalance !== null ? formatMoney(totalBalance) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.03] px-4 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.05] text-[#D7DDD9]">
                        <LineChart className="h-4 w-4" />
                      </span>
                      <span className="text-[0.88rem] text-[#C9D2CC]">Trading capital</span>
                    </div>
                    <span className="text-[1rem] font-semibold text-[#F3F5F2]">
                      {tradingCapital !== null ? formatMoney(tradingCapital) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-4 rounded-xl border border-[#A8DDB8]/[0.14] bg-[#A8DDB8]/[0.05] px-4 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#A8DDB8]/[0.12] text-[#A8DDB8]">
                        <PiggyBank className="h-4 w-4" />
                      </span>
                      <span className="text-[0.88rem] text-[#D7EADF]">Purchase savings</span>
                    </div>
                    <span className="text-[1rem] font-semibold text-[#BFE3CA]">
                      {savingsBalance !== null ? formatMoney(savingsBalance) : "—"}
                    </span>
                  </div>
                </div>
                <p className="mt-4 text-[0.74rem] leading-relaxed text-[#8F9993]">
                  Purchase savings is calculated as total available balance minus trading capital.
                </p>
              </div>
            )}
          </div>

          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-white/[0.07] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {step > 1 ? (
                <button
                  type="button"
                  onClick={goBack}
                  disabled={loading}
                  className={`${authSecondaryButtonClassName} sm:w-auto`}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
              ) : (
                <div className="flex items-center gap-3 px-1">
                  <p className="text-[0.74rem] text-[#7F8A84]">
                    This setup is required to continue.
                  </p>
                  <SignOutButton className="inline-flex items-center gap-2 text-[0.74rem] font-medium text-[#A6AEA8] transition-colors hover:text-[#F3F5F2] disabled:opacity-70" />
                </div>
              )}
            </div>

            <div className="sm:min-w-[180px]">
              {step < 4 ? (
                <button
                  type="button"
                  onClick={goNext}
                  className={authPrimaryButtonClassName}
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={loading}
                  className={authPrimaryButtonClassName}
                >
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {loading ? "Saving setup..." : "Confirm & continue"}
                </button>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
