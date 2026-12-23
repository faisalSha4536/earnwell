-- Financial transactions for capital movements and purchase payments.
-- Trading profits/losses remain in public.trading_records (reused for history/summaries).

create table if not exists public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  financial_account_id uuid not null references public.financial_accounts(id) on delete cascade,
  transaction_date date not null default current_date,
  transaction_type text not null,
  amount numeric(14, 2) not null,
  description text,
  related_goal_id uuid references public.purchase_goals(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint financial_transactions_type_check check (transaction_type in ('capital_deposit', 'capital_withdrawal', 'purchase_payment')),
  constraint financial_transactions_amount_positive check (amount > 0),
  constraint financial_transactions_description_length_check check (description is null or char_length(description) <= 280)
);

create index if not exists financial_transactions_user_date_idx
  on public.financial_transactions (user_id, transaction_date desc, created_at desc);

create index if not exists financial_transactions_account_idx
  on public.financial_transactions (financial_account_id);

create index if not exists financial_transactions_goal_idx
  on public.financial_transactions (related_goal_id);

create unique index if not exists financial_transactions_purchase_goal_uidx
  on public.financial_transactions (related_goal_id)
  where (transaction_type = 'purchase_payment' and related_goal_id is not null);

alter table public.financial_transactions enable row level security;

drop policy if exists "Users can view own financial transactions" on public.financial_transactions;
create policy "Users can view own financial transactions"
on public.financial_transactions
for select
to authenticated
using ((select auth.uid()) = user_id);
-- Replace purchase-goal validation trigger so purchasing is financially atomic.
create or replace function public.validate_purchase_goal()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_account public.financial_accounts%rowtype;
  v_amount numeric(14,2);
  v_desc text;
begin
  new.item_name := trim(new.item_name);

  if new.description is not null then
    new.description := nullif(trim(new.description), '');
  end if;

  if new.image_url is not null then
    new.image_url := nullif(trim(new.image_url), '');
  end if;

  if new.financial_account_id is null then
    raise exception 'Financial account is required';
  end if;

  select * into v_account
  from public.financial_accounts fa
  where fa.id = new.financial_account_id
  for update;

  if not found then
    raise exception 'Financial account not found';
  end if;

  if v_account.user_id <> new.user_id then
    raise exception 'Financial account does not belong to user';
  end if;

  if new.status = 'purchased' and (tg_op = 'INSERT' or old.status is distinct from 'purchased') then
    v_amount := round(new.target_amount::numeric, 2);

    if v_account.savings_balance < v_amount then
      raise exception 'Not enough savings to purchase this goal';
    end if;

    update public.financial_accounts
      set total_balance = total_balance - v_amount,
          savings_balance = savings_balance - v_amount
    where id = v_account.id
      and user_id = v_account.user_id
      and savings_balance >= v_amount
      and total_balance >= v_amount
    returning * into v_account;

    if not found then
      raise exception 'Not enough savings to purchase this goal';
    end if;

    new.is_priority := false;
    new.purchased_at := coalesce(new.purchased_at, now());

    v_desc := 'Purchase: ' || left(new.item_name, 260);

    insert into public.financial_transactions (
      user_id, financial_account_id, transaction_date, transaction_type, amount, description, related_goal_id
    ) values (
      new.user_id,
      new.financial_account_id,
      current_date,
      'purchase_payment',
      v_amount,
      v_desc,
      new.id
    )
    on conflict (related_goal_id) where (transaction_type = 'purchase_payment' and related_goal_id is not null) do nothing;
  elsif new.status = 'purchased' then
    new.is_priority := false;
    new.purchased_at := old.purchased_at;
    new.target_amount := old.target_amount;
  elsif new.status = 'cancelled' then
    new.is_priority := false;
    new.purchased_at := null;
  else
    new.purchased_at := null;
  end if;

  return new;
end;
$$;

drop trigger if exists validate_purchase_goal_before_write on public.purchase_goals;
create trigger validate_purchase_goal_before_write
before insert or update on public.purchase_goals
for each row
execute function public.validate_purchase_goal();
-- Atomic RPC: record a manual capital deposit or withdrawal.
create or replace function public.record_capital_movement(
  p_transaction_date date,
  p_transaction_type text,
  p_amount numeric,
  p_description text default null,
  p_request_id uuid default gen_random_uuid()
)
returns table (
  transaction_id uuid,
  user_id uuid,
  financial_account_id uuid,
  transaction_date date,
  transaction_type text,
  amount numeric,
  description text,
  related_goal_id uuid,
  created_at timestamptz,
  total_balance numeric,
  trading_capital numeric,
  savings_balance numeric
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_account public.financial_accounts%rowtype;
  v_tx public.financial_transactions%rowtype;
  v_amount numeric(14,2) := round(p_amount::numeric, 2);
  v_description text := nullif(trim(p_description), '');
  v_request_id uuid := coalesce(p_request_id, gen_random_uuid());
  v_lock_key bigint := hashtextextended(v_user_id::text || ':capital_movement:' || v_request_id::text, 0);
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  if p_transaction_type not in ('capital_deposit', 'capital_withdrawal') then
    raise exception 'Transaction type must be capital_deposit or capital_withdrawal';
  end if;

  if p_amount is null or v_amount <= 0 then
    raise exception 'Amount must be greater than zero';
  end if;

  if v_amount <> p_amount::numeric then
    raise exception 'Amount must have at most 2 decimal places';
  end if;

  if p_transaction_date is null then
    raise exception 'Date is required';
  end if;

  if p_transaction_date > current_date then
    raise exception 'Date cannot be in the future';
  end if;

  if v_description is not null and char_length(v_description) > 280 then
    raise exception 'Description is too long';
  end if;

  perform pg_advisory_xact_lock(v_lock_key);

  select *
    into v_tx
  from public.financial_transactions ft
  where ft.user_id = v_user_id
    and ft.transaction_type = p_transaction_type
    and ft.amount = v_amount
    and ft.transaction_date = p_transaction_date
    and ft.description is not distinct from v_description
    and ft.related_goal_id is null
    and ft.created_at > now() - interval '2 minutes'
  order by ft.created_at desc
  limit 1;

  if found then
    select * into v_account
    from public.financial_accounts fa
    where fa.id = v_tx.financial_account_id and fa.user_id = v_user_id;

    return query
    select v_tx.id, v_tx.user_id, v_tx.financial_account_id, v_tx.transaction_date, v_tx.transaction_type,
           v_tx.amount, v_tx.description, v_tx.related_goal_id, v_tx.created_at,
           v_account.total_balance, v_account.trading_capital, v_account.savings_balance;
    return;
  end if;

  select *
    into v_account
  from public.financial_accounts fa
  where fa.user_id = v_user_id
  for update;

  if not found then
    raise exception 'Financial account not found. Complete setup first.';
  end if;

  if p_transaction_type = 'capital_deposit' then
    update public.financial_accounts
      set total_balance = total_balance + v_amount,
          trading_capital = trading_capital + v_amount
    where id = v_account.id and user_id = v_user_id
    returning * into v_account;
  else
    if v_account.trading_capital < v_amount then
      raise exception 'Withdrawal cannot be greater than available trading capital';
    end if;

    update public.financial_accounts
      set total_balance = total_balance - v_amount,
          trading_capital = trading_capital - v_amount
    where id = v_account.id
      and user_id = v_user_id
      and trading_capital >= v_amount
      and total_balance >= v_amount
    returning * into v_account;

    if not found then
      raise exception 'Withdrawal cannot be greater than available trading capital';
    end if;
  end if;

  insert into public.financial_transactions (
    user_id, financial_account_id, transaction_date, transaction_type, amount, description, related_goal_id
  ) values (
    v_user_id, v_account.id, p_transaction_date, p_transaction_type, v_amount, v_description, null
  )
  returning * into v_tx;

  return query
  select v_tx.id, v_tx.user_id, v_tx.financial_account_id, v_tx.transaction_date, v_tx.transaction_type,
         v_tx.amount, v_tx.description, v_tx.related_goal_id, v_tx.created_at,
         v_account.total_balance, v_account.trading_capital, v_account.savings_balance;
end;
$$;

grant execute on function public.record_capital_movement(date, text, numeric, text, uuid) to authenticated;
-- Atomic RPC: mark a goal as purchased using savings. The trigger performs the
-- actual balance deduction and transaction insert.
create or replace function public.purchase_goal_with_savings(
  p_goal_id uuid,
  p_request_id uuid default gen_random_uuid()
)
returns table (
  transaction_id uuid,
  goal_id uuid,
  goal_status text,
  goal_is_priority boolean,
  goal_purchased_at timestamptz,
  total_balance numeric,
  trading_capital numeric,
  savings_balance numeric
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_goal public.purchase_goals%rowtype;
  v_account public.financial_accounts%rowtype;
  v_tx public.financial_transactions%rowtype;
  v_request_id uuid := coalesce(p_request_id, gen_random_uuid());
  v_lock_key bigint := hashtextextended(v_user_id::text || ':purchase_goal:' || coalesce(p_goal_id::text,'') || ':' || v_request_id::text, 0);
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  perform pg_advisory_xact_lock(v_lock_key);

  select * into v_goal
  from public.purchase_goals
  where id = p_goal_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Goal not found';
  end if;

  if v_goal.status = 'purchased' then
    select * into v_tx
    from public.financial_transactions ft
    where ft.related_goal_id = v_goal.id
      and ft.user_id = v_user_id
      and ft.transaction_type = 'purchase_payment'
    order by ft.created_at desc
    limit 1;

    select * into v_account
    from public.financial_accounts fa
    where fa.id = v_goal.financial_account_id and fa.user_id = v_user_id;

    return query
    select v_tx.id, v_goal.id, v_goal.status, v_goal.is_priority, v_goal.purchased_at,
           v_account.total_balance, v_account.trading_capital, v_account.savings_balance;
    return;
  end if;

  if v_goal.status <> 'active' then
    raise exception 'Only an active goal can be purchased';
  end if;

  update public.purchase_goals
    set status = 'purchased'
  where id = v_goal.id and user_id = v_user_id
  returning * into v_goal;

  select * into v_tx
  from public.financial_transactions ft
  where ft.related_goal_id = v_goal.id
    and ft.user_id = v_user_id
    and ft.transaction_type = 'purchase_payment'
  order by ft.created_at desc
  limit 1;

  select * into v_account
  from public.financial_accounts fa
  where fa.id = v_goal.financial_account_id and fa.user_id = v_user_id;

  return query
  select v_tx.id, v_goal.id, v_goal.status, v_goal.is_priority, v_goal.purchased_at,
           v_account.total_balance, v_account.trading_capital, v_account.savings_balance;
end;
$$;

grant execute on function public.purchase_goal_with_savings(uuid, uuid) to authenticated;

