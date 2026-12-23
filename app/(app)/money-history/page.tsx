import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFinancialAccount } from "@/lib/finance/account";
import { getTradingRecords } from "@/lib/finance/trading";
import { getFinancialTransactions } from "@/lib/finance/history";
import { MoneyHistoryClient } from "./money-history-client";

export default async function MoneyHistoryPage() {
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

  let tradingRecords: Awaited<ReturnType<typeof getTradingRecords>> = [];
  let transactions: Awaited<ReturnType<typeof getFinancialTransactions>> = [];
  let loadError: string | null = null;
  try {
    [tradingRecords, transactions] = await Promise.all([
      getTradingRecords(supabase, user.id, 500),
      getFinancialTransactions(supabase, user.id, 500),
    ]);
  } catch (e) {
    loadError = e instanceof Error ? e.message : "Could not load money history.";
  }

  return (
    <MoneyHistoryClient
      initialAccount={account}
      initialTradingRecords={tradingRecords}
      initialTransactions={transactions}
      initialLoadError={loadError}
    />
  );
}
