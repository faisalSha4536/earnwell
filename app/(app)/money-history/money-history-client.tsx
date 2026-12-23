"use client";

import { useMemo } from "react";

type FinancialAccount = {
  id: string;
  user_id: string;
  total_balance: number;
  trading_capital: number;
  savings_balance: number;
  created_at: string;
  updated_at: string;
};

type TradingRecord = {
  id: string;
  user_id: string;
  financial_account_id: string;
  record_date: string;
  record_type: "profit" | "loss";
  amount: number;
  note: string | null;
  created_at: string;
};

type FinancialTransaction = {
  id: string;
  user_id: string;
  financial_account_id: string;
  transaction_type: "capital_movement" | "purchase_payment";
  amount: number;
  note: string | null;
  related_id: string | null;
  created_at: string;
};

type Props = {
  initialAccount: FinancialAccount;
  initialTradingRecords: TradingRecord[];
  initialTransactions: FinancialTransaction[];
  initialLoadError: string | null;
};

export function MoneyHistoryClient({
  initialAccount,
  initialTradingRecords,
  initialTransactions,
}: Props) {

  const account = useMemo(() => initialAccount, [initialAccount]);
  const tradingRecords = useMemo(() => initialTradingRecords, [initialTradingRecords]);
  const transactions = useMemo(() => initialTransactions, [initialTransactions]);

  return (
    <div className="space-y-6 sm:space-y-7">
      <FinancialSummary
        account={account}
        tradingRecords={tradingRecords}
        transactions={transactions}
      />
    </div>
  );
}

function FinancialSummary({
  account,
  tradingRecords,
  transactions,
}: {
  account: FinancialAccount;
  tradingRecords: TradingRecord[];
  transactions: FinancialTransaction[];
}) {
  const todayKey = useMemo(
    () => new Date().toISOString().split("T")[0],
    []
  );

  const todayNet = useMemo(
    () =>
      tradingRecords
        .filter((r) => r.record_date === todayKey)
        .reduce(
          (sum, r) => sum + (r.record_type === "profit" ? r.amount : -r.amount),
          0
        ),
    [tradingRecords, todayKey]
  );

  return (
    <div>
      <AccountSummary account={account} />
      <TradingRecordsSummary
        tradingRecords={tradingRecords}
        todayNet={todayNet}
        todayKey={todayKey}
      />
      <TransactionSummary transactions={transactions} />
    </div>
  );
}

function AccountSummary({ account }: { account: FinancialAccount }) {
  return (
    <div className="glass-panel rounded-2xl p-6 mb-6">
      <h2 className="text-xl font-bold text-[#F3F5F2] mb-4">Account Summary</h2>
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center">
          <p className="text-[0.8rem] text-[#7F8A84] uppercase tracking-wider">
            Total Balance
          </p>
          <p className="text-3xl font-semibold text-[#F3F5F2]">
            {formatMoney(account.total_balance)}
          </p>
        </div>
        <div className="text-center">
          <p className="text-[0.8rem] text-[#7F8A84] uppercase tracking-wider">
            Trading Capital
          </p>
          <p className="text-3xl font-semibold text-[#A8DDB8]">
            {formatMoney(account.trading_capital)}
          </p>
        </div>
        <div className="text-center">
          <p className="text-[0.8rem] text-[#7F8A84] uppercase tracking-wider">
            Savings
          </p>
          <p className="text-3xl font-semibold text-[#8FD8A8]">
            {formatMoney(account.savings_balance)}
          </p>
        </div>
      </div>
    </div>
  );
}

function TradingRecordsSummary({
  tradingRecords,
  todayNet,
}: {
  tradingRecords: TradingRecord[];
  todayNet: number;
}) {
  return (
    <div className="glass-panel rounded-2xl p-6 mb-6">
      <h2 className="text-xl font-bold text-[#F3F5F2] mb-4">Trading Activity</h2>
      <p className="text-[1.2rem] font-semibold text-[#F3F5F2]">
        {todayNet >= 0 ? "+" : "-"}{formatMoney(Math.abs(todayNet))}
      </p>
      {tradingRecords.length > 0 && (
        <div className="mt-4 divide-y divide-white/[0.05]">
          {tradingRecords.slice(0, 5).map((r) => (
            <div key={r.id} className="flex items-center justify-between py-2">
              <span className="text-[0.9rem] text-[#EEF2EF]">
                {r.record_type}: {formatMoney(r.amount)}
              </span>
              <span className="text-[0.7rem] text-[#8F9993]">{r.record_date}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TransactionSummary({ transactions }: { transactions: FinancialTransaction[] }) {
  return (
    <div className="glass-panel rounded-2xl p-6">
      <h2 className="text-xl font-bold text-[#F3F5F2] mb-4">Transactions</h2>
      {transactions.length === 0 && (
        <p className="text-[0.9rem] text-[#8F9993]">No transactions yet</p>
      )}
      <div className="mt-4 divide-y divide-white/[0.05]">
        {transactions.slice(0, 5).map((t) => (
          <div key={t.id} className="flex items-center justify-between py-2">
            <span className="text-[0.9rem] text-[#EEF2EF]">
              {t.transaction_type}: {formatMoney(t.amount)}
            </span>
            <span className="text-[0.7rem] text-[#8F9993]">{t.created_at}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatMoney(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}