import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFinancialAccount } from "@/lib/finance/account";
import { getPurchaseGoals } from "@/lib/finance/goals";
import { WishlistClient } from "./wishlist-client";

export default async function WishlistPage() {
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

  let goals: Awaited<ReturnType<typeof getPurchaseGoals>> = [];
  let loadError: string | null = null;
  try {
    goals = await getPurchaseGoals(supabase as unknown as Parameters<typeof getPurchaseGoals>[0], user.id);
  } catch (e) {
    loadError = e instanceof Error ? e.message : "Could not load wishlist.";
  }

  return (
    <WishlistClient
      initialAccount={account}
      initialGoals={goals}
      initialLoadError={loadError}
    />
  );
}
