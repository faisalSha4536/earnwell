import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { createClient } from "@/lib/supabase/server";
import { getDisplayName, getFinancialAccount, getInitials } from "@/lib/finance/account";

export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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

  const email = user.email ?? "Signed in";
  const name = getDisplayName(user);

  return (
    <AppShell user={{ name, email, initials: getInitials(name, email) }}>
      {children}
    </AppShell>
  );
}
