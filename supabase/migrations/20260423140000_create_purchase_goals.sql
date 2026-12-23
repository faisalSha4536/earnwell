-- Purchase goals (wishlist) for Earnwell.
create table if not exists public.purchase_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  financial_account_id uuid not null references public.financial_accounts(id) on delete cascade,
  item_name text not null,
  target_amount numeric(14, 2) not null,
  image_url text,
  description text,
  status text not null default 'active',
  is_priority boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  purchased_at timestamptz,
  constraint purchase_goals_status_check check (status in ('active', 'purchased', 'cancelled')),
  constraint purchase_goals_target_amount_positive check (target_amount > 0),
  constraint purchase_goals_name_length_check check (char_length(trim(item_name)) > 0 and char_length(item_name) <= 120),
  constraint purchase_goals_description_length_check check (description is null or char_length(description) <= 280),
  constraint purchase_goals_image_url_length_check check (image_url is null or char_length(image_url) <= 500),
  constraint purchase_goals_priority_only_active_check check (not is_priority or status = 'active'),
  constraint purchase_goals_purchased_at_check check (
    (status = 'purchased' and purchased_at is not null)
    or (status <> 'purchased' and purchased_at is null)
  )
);

create index if not exists purchase_goals_user_created_idx
  on public.purchase_goals (user_id, created_at desc);

create index if not exists purchase_goals_account_idx
  on public.purchase_goals (financial_account_id);

create unique index if not exists purchase_goals_one_priority_per_user_idx
  on public.purchase_goals (user_id)
  where (is_priority = true and status = 'active');

create or replace function public.validate_purchase_goal()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_savings numeric(14,2);
  v_account_owner uuid;
begin
  new.item_name := trim(new.item_name);

  if new.description is not null then
    new.description := nullif(trim(new.description), '');
  end if;

  if new.image_url is not null then
    new.image_url := nullif(trim(new.image_url), '');
  end if;

  if new.financial_account_id is not null then
    select fa.user_id, fa.savings_balance
      into v_account_owner, v_savings
    from public.financial_accounts fa
    where fa.id = new.financial_account_id;

    if not found then
      raise exception 'Financial account not found';
    end if;

    if v_account_owner <> new.user_id then
      raise exception 'Financial account does not belong to user';
    end if;
  end if;

  if new.status = 'purchased' then
    if v_savings is null then
      select fa.savings_balance into v_savings
      from public.financial_accounts fa
      where fa.id = new.financial_account_id and fa.user_id = new.user_id;
    end if;

    if v_savings < new.target_amount then
      raise exception 'Goal cannot be marked as purchased until target amount is saved';
    end if;

    new.is_priority := false;
    if new.purchased_at is null then
      new.purchased_at := now();
    end if;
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

drop trigger if exists set_purchase_goals_updated_at on public.purchase_goals;
create trigger set_purchase_goals_updated_at
before update on public.purchase_goals
for each row
execute function public.set_updated_at();

alter table public.purchase_goals enable row level security;

drop policy if exists "Users can view own purchase goals" on public.purchase_goals;
create policy "Users can view own purchase goals"
on public.purchase_goals
for select
to authenticated
using ((select auth.uid()) = user_id);

drop policy if exists "Users can insert own purchase goals" on public.purchase_goals;
create policy "Users can insert own purchase goals"
on public.purchase_goals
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

drop policy if exists "Users can update own purchase goals" on public.purchase_goals;
create policy "Users can update own purchase goals"
on public.purchase_goals
for update
to authenticated
using ((select auth.uid()) = user_id)
with check (
  (select auth.uid()) = user_id
  and exists (
    select 1
    from public.financial_accounts fa
    where fa.id = financial_account_id
      and fa.user_id = (select auth.uid())
  )
);

drop policy if exists "Users can delete own purchase goals" on public.purchase_goals;
create policy "Users can delete own purchase goals"
on public.purchase_goals
for delete
to authenticated
using ((select auth.uid()) = user_id);

-- Atomically set one active goal as the current priority for the signed-in user.
create or replace function public.set_priority_purchase_goal(p_goal_id uuid)
returns public.purchase_goals
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_goal public.purchase_goals%rowtype;
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_goal
  from public.purchase_goals
  where id = p_goal_id and user_id = v_user_id
  for update;

  if not found then
    raise exception 'Goal not found';
  end if;

  if v_goal.status <> 'active' then
    raise exception 'Only an active goal can be set as priority';
  end if;

  update public.purchase_goals
  set is_priority = false
  where user_id = v_user_id
    and is_priority = true
    and id <> p_goal_id;

  update public.purchase_goals
  set is_priority = true
  where id = p_goal_id and user_id = v_user_id
  returning * into v_goal;

  return v_goal;
end;
$$;

grant execute on function public.set_priority_purchase_goal(uuid) to authenticated;
