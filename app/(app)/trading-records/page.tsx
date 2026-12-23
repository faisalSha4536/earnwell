import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFinancialAccount } from "@/lib/finance/account";
import { getTradingRecords } from "@/lib/finance/trading";
import { TradingRecordsClient } from "./trading-records-client";

export default async function TradingRecordsPage() {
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

  let records: Awaited<ReturnType<typeof getTradingRecords>> = [];
  let loadError: string | null = null;
  try {
    records = await getTradingRecords(supabase, user.id, 100);
  } catch (e) {
    loadError = e instanceof Error ? e.message : "Could not load trading records.";
  }

  return (
    <TradingRecordsClient
      initialAccount={account}
      initialRecords={records}
      initialLoadError={loadError}
    />
  );
}
