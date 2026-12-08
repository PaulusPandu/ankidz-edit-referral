create index if not exists customers_campus_id_idx on public.customers(campus_id);
create index if not exists customers_major_id_idx on public.customers(major_id);
create index if not exists orders_created_by_idx on public.orders(created_by);
create index if not exists referral_leads_campus_id_idx on public.referral_leads(campus_id);
create index if not exists referral_leads_major_id_idx on public.referral_leads(major_id);
create index if not exists referral_leads_order_id_idx on public.referral_leads(order_id);

drop policy if exists staff_read_self_or_admin on public.staff_members;
create policy staff_read_self_or_admin on public.staff_members
for select to authenticated
using (user_id = (select auth.uid()) or private.is_admin_staff());
