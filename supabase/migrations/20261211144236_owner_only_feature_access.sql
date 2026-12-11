-- Referral lead records are part of the Owner-only finance and analytics views.
drop policy if exists referral_leads_staff_read on public.referral_leads;
create policy referral_leads_owner_read
on public.referral_leads
for select to authenticated
using (private.is_admin_staff());
