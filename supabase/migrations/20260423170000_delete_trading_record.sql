-- Atomic deletion of a trading record with reversal of its balance effect.
-- Implemented as a security-definer RPC so records stay immutable to direct
-- client DELETEs (no delete RLS policy) and every deletion reverses balances.

create or replace function public.delete_trading_record(
  p_record_id uuid
)
returns table (
  record_id uuid,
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
  v_record public.trading_records%rowtype;
  v_account public.financial_accounts%rowtype;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select *
    into v_account
  from public.financial_accounts fa
  where fa.user_id = v_user_id
  for update;

  if not found then
    raise exception 'Financial account not found. Complete setup first.';
  end if;

  select *
    into v_record
  from public.trading_records tr
  where tr.id = p_record_id
    and tr.user_id = v_user_id
    and tr.financial_account_id = v_account.id;

  if not found then
    raise exception 'Trading record not found';
  end if;

  if v_record.record_type = 'profit' then
    update public.financial_accounts fa
      set total_balance = fa.total_balance - v_record.amount,
          savings_balance = fa.savings_balance - v_record.amount
    where fa.id = v_account.id
      and fa.user_id = v_user_id
      and fa.savings_balance >= v_record.amount
      and fa.total_balance >= v_record.amount
    returning * into v_account;

    if not found then
      raise exception 'Cannot delete profit: savings balance is less than the recorded amount';
    end if;
  else
    update public.financial_accounts fa
      set total_balance = fa.total_balance + v_record.amount,
          trading_capital = fa.trading_capital + v_record.amount
    where fa.id = v_account.id
      and fa.user_id = v_user_id
    returning * into v_account;
  end if;

  delete from public.trading_records tr
  where tr.id = v_record.id
    and tr.user_id = v_user_id;

  return query
  select v_record.id, v_account.total_balance, v_account.trading_capital, v_account.savings_balance;
end;
$$;

grant execute on function public.delete_trading_record(uuid) to authenticated;

notify pgrst, 'reload schema';