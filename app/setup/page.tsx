import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getDisplayName, getFinancialAccount } from "@/lib/finance/account";
import { SetupForm } from "./setup-form";

export default async function SetupPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const account = await getFinancialAccount(supabase, user.id);
  if (account) {
    redirect("/");
  }

  const name = getDisplayName(user);

  return <SetupForm userId={user.id} name={name} />;
}
