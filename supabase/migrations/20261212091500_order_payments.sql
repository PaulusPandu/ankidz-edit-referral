create table public.order_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  recorded_by uuid not null references auth.users(id),
  amount_received integer not null check (amount_received > 0),
  amount_applied integer not null check (amount_applied > 0),
  change_amount integer not null default 0 check (change_amount >= 0),
  created_at timestamptz not null default now(),
  check (amount_received = amount_applied + change_amount)
);

create table public.order_payment_tenders (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.order_payments(id) on delete cascade,
  method text not null check (method in ('Cash','Transfer Bank','QRIS')),
  amount_received integer not null check (amount_received > 0),
  amount_applied integer not null check (amount_applied >= 0),
  bank_name text,
  check ((method = 'Transfer Bank' and nullif(trim(bank_name),'') is not null) or (method <> 'Transfer Bank' and bank_name is null))
);

create index order_payments_order_created_idx on public.order_payments(order_id,created_at desc);
create index order_payment_tenders_payment_idx on public.order_payment_tenders(payment_id);
alter table public.order_payments enable row level security;
alter table public.order_payment_tenders enable row level security;
create policy order_payments_staff_read on public.order_payments for select to authenticated using (private.is_active_staff());
create policy order_payment_tenders_staff_read on public.order_payment_tenders for select to authenticated using (private.is_active_staff());
grant select on public.order_payments,public.order_payment_tenders to authenticated;
revoke insert,update,delete on public.order_payments,public.order_payment_tenders from anon,authenticated;

create or replace function public.record_order_payment(p_order_id uuid,p_tenders jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_order public.orders%rowtype;
  v_due integer;
  v_received integer := 0;
  v_non_cash integer := 0;
  v_applied integer;
  v_remaining integer;
  v_change integer;
  v_payment_id uuid;
  v_tender jsonb;
  v_method text;
  v_amount integer;
  v_bank text;
begin
  if not private.is_active_staff() then raise exception 'Akses staf tidak aktif'; end if;
  if jsonb_typeof(p_tenders) <> 'array' or jsonb_array_length(p_tenders) < 1 or jsonb_array_length(p_tenders) > 5 then raise exception 'Tambahkan 1 sampai 5 metode pembayaran'; end if;
  select * into v_order from public.orders where id=p_order_id for update;
  if not found or v_order.status <> 'preview_sent' then raise exception 'Order harus berstatus Preview Sent untuk mencatat pembayaran'; end if;
  select greatest(v_order.total_amount-coalesce(sum(amount_applied),0),0)::integer into v_due from public.order_payments where order_id=p_order_id;
  if v_due <= 0 then raise exception 'Order ini sudah lunas'; end if;
  for v_tender in select value from jsonb_array_elements(p_tenders) order by case when value->>'method'='Cash' then 1 else 0 end loop
    v_method := v_tender->>'method';
    if v_method not in ('Cash','Transfer Bank','QRIS') then raise exception 'Metode pembayaran tidak valid'; end if;
    if coalesce(v_tender->>'amount','') !~ '^[0-9]{1,9}$' then raise exception 'Nominal pembayaran tidak valid'; end if;
    v_amount := (v_tender->>'amount')::integer;
    if v_amount <= 0 then raise exception 'Nominal pembayaran harus lebih dari nol'; end if;
    v_bank := nullif(trim(v_tender->>'bank_name'),'');
    if v_method='Transfer Bank' and v_bank is null then raise exception 'Pilih nama bank transfer'; end if;
    if v_method<>'Transfer Bank' then v_bank := null; end if;
    v_received := v_received+v_amount;
    if v_method<>'Cash' then v_non_cash := v_non_cash+v_amount; end if;
  end loop;
  if v_non_cash > v_due then raise exception 'QRIS dan Transfer tidak boleh melebihi sisa tagihan'; end if;
  if v_received < v_due then
    v_applied := v_received;
    v_change := 0;
  else
    v_applied := v_due;
    v_change := v_received-v_due;
  end if;
  insert into public.order_payments(order_id,recorded_by,amount_received,amount_applied,change_amount)
  values(p_order_id,auth.uid(),v_received,v_applied,v_change) returning id into v_payment_id;
  v_remaining := v_applied;
  for v_tender in select value from jsonb_array_elements(p_tenders) order by case when value->>'method'='Cash' then 1 else 0 end loop
    v_method := v_tender->>'method';
    v_amount := (v_tender->>'amount')::integer;
    v_bank := nullif(trim(v_tender->>'bank_name'),'');
    if v_method<>'Transfer Bank' then v_bank := null; end if;
    insert into public.order_payment_tenders(payment_id,method,amount_received,amount_applied,bank_name)
    values(v_payment_id,v_method,v_amount,least(v_amount,v_remaining),v_bank);
    v_remaining := greatest(v_remaining-v_amount,0);
  end loop;
  return v_payment_id;
end $$;

create or replace function public.mark_order_paid_and_delivered(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_customer_id uuid; v_customer_name text; v_code text; v_try integer; v_total integer; v_paid integer;
begin
  if not private.is_active_staff() then raise exception 'Akses staf tidak aktif'; end if;
  select customer_id,total_amount into v_customer_id,v_total from public.orders where id=p_order_id and status='preview_sent' for update;
  if not found then raise exception 'Kirim preview terlebih dahulu sebelum menyelesaikan order'; end if;
  select coalesce(sum(amount_applied),0)::integer into v_paid from public.order_payments where order_id=p_order_id;
  if v_paid < v_total then raise exception 'Catat pembayaran penuh sebelum menandai file sudah dikirim'; end if;
  update public.orders set status='paid_and_delivered',delivered_at=now(),cashback_status=case when cashback_amount>0 then 'ready_for_payout' else 'not_eligible' end where id=p_order_id;
  select name,referral_code into v_customer_name,v_code from public.customers where id=v_customer_id;
  if v_code is null then
    for v_try in 1..30 loop
      v_code:='ANKIDZ-'||upper(regexp_replace(left(v_customer_name,8),'[^A-Za-z0-9]','','g'))||lpad((floor(random()*10000))::integer::text,4,'0');
      begin update public.customers set referral_code=v_code where id=v_customer_id and referral_code is null; exit;
      exception when unique_violation then v_code:=null; end;
      if v_code is not null then exit; end if;
    end loop;
    if v_code is null then raise exception 'Gagal membuat kode referral unik'; end if;
  end if;
end $$;

revoke all on function public.record_order_payment(uuid,jsonb) from public,anon;
grant execute on function public.record_order_payment(uuid,jsonb) to authenticated;
revoke all on function public.mark_order_paid_and_delivered(uuid) from public,anon;
grant execute on function public.mark_order_paid_and_delivered(uuid) to authenticated;
