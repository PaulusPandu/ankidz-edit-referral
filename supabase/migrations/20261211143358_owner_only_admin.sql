-- Keep Partner's app access at the Editor level; only active Owners may administer settings or payouts.
create or replace function private.is_admin_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.staff_members s
    where s.user_id = auth.uid()
      and s.is_active
      and s.role = 'owner'
  );
$$;

create or replace function public.mark_cashback_paid_for_referrer(p_referrer_customer_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if not private.is_admin_staff() then raise exception 'Hanya owner yang dapat mencatat payout'; end if;
  update public.orders set cashback_status='paid',cashback_paid_at=now() where referrer_customer_id=p_referrer_customer_id and cashback_status='ready_for_payout';
  get diagnostics v_count = row_count;
  if v_count=0 then raise exception 'Tidak ada cashback yang siap dibayar'; end if;
  return v_count;
end $$;

revoke all on function public.mark_cashback_paid_for_referrer(uuid) from public, anon;
grant execute on function public.mark_cashback_paid_for_referrer(uuid) to authenticated;
