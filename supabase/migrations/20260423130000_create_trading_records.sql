-- Trading records + atomic balance application for Earnwell.

create table if not exists public.trading_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  financial_account_id uuid not null references public.financial_accounts(id) on delete cascade,
  record_date date not null,
  record_type text not null,
  amount numeric(14, 2) not null,
  note text,
  created_at timestamptz not null default now(),
  constraint trading_records_record_type_check check (record_type in ('profit', 'loss')),
  constraint trading_records_amount_positive check (amount > 0),
  constraint trading_records_note_length_check check (note is null or char_length(note) <= 2000)
);

create index if not exists trading_records_user_date_idx
  on public.trading_records (user_id, record_date desc, created_at desc);

create index if not exists trading_records_account_idx
  on public.trading_records (financial_account_id);

alter table public.trading_records enable row level security;

drop policy if exists "Users can view own trading records" on public.trading_records;
create policy "Users can view own trading records"
on public.trading_records
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own trading records" on public.trading_records;
create policy "Users can insert own trading records"
on public.trading_records
for insert
to authenticated
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.financial_accounts fa
    where fa.id = financial_account_id
      and fa.user_id = (select auth.uid())
  )
);

-- No update/delete policies: records are immutable from the client.

-- Atomic RPC: creates a trading record and applies the balance change in one transaction.
-- Uses row locking to prevent concurrent balance races and a request-scoped advisory lock
-- to reduce duplicate submissions.
create or replace function public.record_trading_result(
  p_record_date date,
  p_record_type text,
  p_amount numeric,
  p_note text default null,
  p_request_id uuid default gen_random_uuid(),
  p_client_tz_offset_minutes integer default 0
)
returns table (
  record_id uuid,
  user_id uuid,
  financial_account_id uuid,
  record_date date,
  record_type text,
  amount numeric,
  note text,
  created_at timestamptz,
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
  v_account public.financial_accounts%rowtype;
  v_record public.trading_records%rowtype;
  v_amount numeric(14,2) := round(p_amount::numeric, 2);
  v_note text := nullif(trim(p_note), '');
  v_request_id uuid := coalesce(p_request_id, gen_random_uuid());
  v_lock_key bigint := hashtextextended(v_user_id::text || ':trading_record:' || v_request_id::text, 0);
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  if p_record_type not in ('profit', 'loss') then
    raise exception 'Result type must be profit or loss';
  end if;

  if p_amount is null or v_amount <= 0 then
    raise exception 'Amount must be greater than zero';
  end if;

  if v_amount <> p_amount::numeric then
    raise exception 'Amount must have at most 2 decimal places';
  end if;

  if p_record_date is null then
    raise exception 'Date is required';
  end if;

  if p_record_date > (now() at time zone 'UTC' - make_interval(mins => coalesce(p_client_tz_offset_minutes, 0)))::date then
    raise exception 'Date cannot be in the future';
  end if;

if v_note is not null and char_length(v_note) > 2000 then
    raise exception 'Note is too long';
end if;

  -- Serialize same-request retries/double-submits for this user.
  perform pg_advisory_xact_lock(v_lock_key);

  -- Safety net: if an identical record was just created, return it instead of applying again.
  select *
    into v_record
  from public.trading_records tr
  where tr.user_id = v_user_id
    and tr.note is not distinct from v_note
    and tr.record_date = p_record_date
    and tr.record_type = p_record_type
    and tr.amount = v_amount
    and tr.created_at > now() - interval '2 minutes'
  order by tr.created_at desc
  limit 1;

  if found then
    select * into v_account
    from public.financial_accounts fa
    where fa.id = v_record.financial_account_id
      and fa.user_id = v_user_id;

    return query
    select v_record.id, v_record.user_id, v_record.financial_account_id, v_record.record_date, v_record.record_type,
           v_record.amount, v_record.note, v_record.created_at,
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

  if p_record_type = 'profit' then
    update public.financial_accounts fa
      set total_balance = fa.total_balance + v_amount,
          savings_balance = fa.savings_balance + v_amount
    where fa.id = v_account.id
      and fa.user_id = v_user_id
    returning * into v_account;
  else
    if v_account.trading_capital < v_amount then
      raise exception 'Loss cannot be greater than available trading capital';
    end if;

    update public.financial_accounts fa
      set total_balance = fa.total_balance - v_amount,
          trading_capital = fa.trading_capital - v_amount
    where fa.id = v_account.id
      and fa.user_id = v_user_id
      and fa.trading_capital >= v_amount
      and fa.total_balance >= v_amount
    returning * into v_account;

    if not found then
      raise exception 'Loss cannot be greater than available trading capital';
    end if;
  end if;

  insert into public.trading_records (
    user_id,
    financial_account_id,
    record_date,
    record_type,
    amount,
    note
  ) values (
    v_user_id,
    v_account.id,
    p_record_date,
    p_record_type,
    v_amount,
    v_note
  )
  returning * into v_record;

  return query
  select v_record.id, v_record.user_id, v_record.financial_account_id, v_record.record_date, v_record.record_type,
         v_record.amount, v_record.note, v_record.created_at,
         v_account.total_balance, v_account.trading_capital, v_account.savings_balance;
end;
$$;

grant execute on function public.record_trading_result(date, text, numeric, text, uuid, integer) to authenticated;
