-- Financial account: one per user, stores starting balances for Earnwell.
create table if not exists public.financial_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  total_balance numeric(14, 2) not null,
  trading_capital numeric(14, 2) not null,
  savings_balance numeric(14, 2) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint financial_accounts_user_id_key unique (user_id),
  constraint financial_accounts_total_balance_non_negative check (total_balance >= 0),
  constraint financial_accounts_trading_capital_non_negative check (trading_capital >= 0),
  constraint financial_accounts_savings_balance_non_negative check (savings_balance >= 0),
  constraint financial_accounts_trading_within_total check (trading_capital <= total_balance),
  constraint financial_accounts_savings_consistent check (savings_balance = (total_balance - trading_capital))
);

create index if not exists financial_accounts_user_id_idx on public.financial_accounts (user_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_financial_accounts_updated_at on public.financial_accounts;
create trigger set_financial_accounts_updated_at
before update on public.financial_accounts
for each row
execute function public.set_updated_at();

alter table public.financial_accounts enable row level security;

drop policy if exists "Users can view own financial account" on public.financial_accounts;
create policy "Users can view own financial account"
on public.financial_accounts
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own financial account" on public.financial_accounts;
create policy "Users can insert own financial account"
on public.financial_accounts
for insert
to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own financial account" on public.financial_accounts;
create policy "Users can update own financial account"
on public.financial_accounts
for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

-- No delete policy: users cannot delete their financial account from the client.
