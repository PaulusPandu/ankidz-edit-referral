create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.staff_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  role text not null check (role in ('owner', 'partner', 'editor')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  unit_price integer not null check (unit_price >= 0),
  unit_label text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table public.campuses (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.majors (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table public.app_settings (
  id integer primary key check (id = 1),
  mov_amount integer not null check (mov_amount >= 0),
  friend_discount integer not null check (friend_discount >= 0),
  referrer_cashback integer not null check (referrer_cashback >= 0),
  cs_whatsapp text not null default '',
  qris_note text not null default '',
  updated_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  whatsapp text not null unique check (whatsapp ~ '^628[0-9]{8,12}$'),
  gopay_number text check (gopay_number is null or gopay_number ~ '^628[0-9]{8,12}$'),
  campus_id uuid references public.campuses(id) on delete set null,
  major_id uuid references public.majors(id) on delete set null,
  referral_code text unique,
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_id uuid not null references public.customers(id),
  lead_source text not null check (lead_source in ('Repeat Order','Referral (Teman)','Ankidz Print Pamulang','Ankidz Print Pakuan','Ankidz Print Bogor','Ankidz Print Depok','Instagram','TikTok','Google','Shopee','Tokopedia','Lainnya')),
  referred_by_code text,
  referrer_customer_id uuid references public.customers(id),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0),
  subtotal integer not null check (subtotal >= 0),
  discount_amount integer not null default 0 check (discount_amount >= 0),
  total_amount integer not null check (total_amount >= 0),
  cashback_amount integer not null default 0 check (cashback_amount >= 0),
  cashback_status text not null default 'not_eligible' check (cashback_status in ('not_eligible','pending_delivery','ready_for_payout','paid')),
  cashback_paid_at timestamptz,
  status text not null default 'in_progress' check (status in ('in_progress','preview_sent','paid_and_delivered')),
  revision_count integer not null default 0 check (revision_count between 0 and 2),
  delivered_at timestamptz,
  notes text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  check (total_amount = subtotal - discount_amount),
  check ((cashback_amount = 0 and cashback_status = 'not_eligible') or (cashback_amount > 0 and cashback_status <> 'not_eligible')),
  check ((status = 'paid_and_delivered') = (delivered_at is not null))
);

create table public.referral_leads (
  id uuid primary key default gen_random_uuid(),
  prospect_name text not null,
  prospect_whatsapp text not null check (prospect_whatsapp ~ '^628[0-9]{8,12}$'),
  referral_code text not null,
  referrer_customer_id uuid not null references public.customers(id),
  campus_id uuid references public.campuses(id) on delete set null,
  major_id uuid references public.majors(id) on delete set null,
  status text not null default 'open' check (status in ('open','converted')),
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (prospect_whatsapp, referral_code)
);

create index orders_customer_created_idx on public.orders(customer_id, created_at desc);
create index orders_referrer_cashback_idx on public.orders(referrer_customer_id, cashback_status) where cashback_amount > 0;
create index orders_created_idx on public.orders(created_at desc);
create index referral_leads_referrer_created_idx on public.referral_leads(referrer_customer_id, created_at desc);

insert into public.app_settings(id, mov_amount, friend_discount, referrer_cashback, cs_whatsapp, qris_note)
values (1, 40000, 5000, 10000, '', 'Silakan scan QRIS yang kami kirim, lalu kirim bukti pembayaran melalui WhatsApp.')
on conflict (id) do nothing;

insert into public.services(name, unit_price, unit_label, sort_order) values
 ('Ukuran Kertas + Margin',300,'hlm',1),
 ('Nomor Halaman',300,'hlm',2),
 ('Font + Spasi + Paragraf',800,'hlm',3),
 ('Daftar Isi',8500,'hlm daftar',4),
 ('Daftar Tabel',8500,'hlm daftar',5),
 ('Daftar Gambar',8500,'hlm daftar',6),
 ('Daftar Lampiran',8500,'hlm daftar',7),
 ('Daftar Pustaka',8500,'hlm daftar',8),
 ('Hapus Section',500,'section',9),
 ('Buat Jurnal',40000,'jurnal',10),
 ('Ubah 2 Kolom',20000,'jurnal',11),
 ('Ketik',15000,'hlm',12),
 ('Typo',500,'hlm',13),
 ('Scan',2000,'hlm',14),
 ('Edit Form PDF',2000,'request',15),
 ('Penghapusan Karakter',800,'hlm',16),
 ('Pisah File',7000,'order',17),
 ('Referensi Daftar Pustaka',1500,'referensi',18),
 ('Convert PDF ke Word',2000,'file',19)
on conflict (name) do nothing;

insert into public.campuses(name) values
 ('Universitas Pamulang (Unpam)'),('Universitas Pakuan (Unpak)'),('Universitas Gunadarma (UG)'),
 ('STIKes Widya Dharma Husada (WDH)'),('Institut Bisnis dan Informatika Kesatuan (IBIK)'),
 ('IPB University'),('Universitas Esa Unggul'),('Universitas Budi Luhur'),('Universitas Terbuka (UT)'),
 ('Universitas Pasundan'),('STTIF Bogor') on conflict (name) do nothing;

insert into public.majors(name) values
 ('Manajemen'),('Akuntansi'),('Farmasi / Apoteker'),('Ilmu Hukum'),('Pendidikan Guru SD (PGSD)'),
 ('Psikologi'),('Ilmu Komputer / IT'),('Sastra Inggris / Indonesia'),('Keperawatan / Kebidanan')
on conflict (name) do nothing;

create or replace function private.is_active_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_members s where s.user_id = auth.uid() and s.is_active);
$$;

create or replace function private.is_admin_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff_members s where s.user_id = auth.uid() and s.is_active and s.role in ('owner','partner'));
$$;

revoke all on function private.is_active_staff() from public, anon;
revoke all on function private.is_admin_staff() from public, anon;
grant execute on function private.is_active_staff() to authenticated;
grant execute on function private.is_admin_staff() to authenticated;

alter table public.staff_members enable row level security;
alter table public.services enable row level security;
alter table public.campuses enable row level security;
alter table public.majors enable row level security;
alter table public.app_settings enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.referral_leads enable row level security;

create policy staff_read_self_or_admin on public.staff_members for select to authenticated using (user_id = auth.uid() or private.is_admin_staff());
create policy services_staff_read on public.services for select to authenticated using (private.is_active_staff());
create policy services_admin_update on public.services for update to authenticated using (private.is_admin_staff()) with check (private.is_admin_staff());
create policy campuses_staff_read on public.campuses for select to authenticated using (private.is_active_staff());
create policy campuses_staff_insert on public.campuses for insert to authenticated with check (private.is_active_staff());
create policy majors_staff_read on public.majors for select to authenticated using (private.is_active_staff());
create policy majors_staff_insert on public.majors for insert to authenticated with check (private.is_active_staff());
create policy app_settings_staff_read on public.app_settings for select to authenticated using (private.is_active_staff());
create policy app_settings_admin_update on public.app_settings for update to authenticated using (private.is_admin_staff()) with check (private.is_admin_staff());
create policy customers_staff_read on public.customers for select to authenticated using (private.is_active_staff());
create policy orders_staff_read on public.orders for select to authenticated using (private.is_active_staff());
create policy referral_leads_staff_read on public.referral_leads for select to authenticated using (private.is_active_staff());

revoke all on all tables in schema public from anon, authenticated;
grant select on public.staff_members, public.services, public.campuses, public.majors, public.app_settings, public.customers, public.orders, public.referral_leads to authenticated;
grant update on public.services, public.app_settings to authenticated;
grant insert on public.campuses, public.majors to authenticated;
grant usage, select on all sequences in schema public to authenticated;

create or replace function public.validate_referral_code(p_referral_code text, p_customer_whatsapp text, p_subtotal integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_referrer public.customers%rowtype;
  v_phone text := regexp_replace(coalesce(p_customer_whatsapp,''), '\D', '', 'g');
  v_prior boolean;
  v_mov integer;
  v_discount integer;
  v_cashback integer;
begin
  if not private.is_active_staff() then raise exception 'Akses staf tidak aktif'; end if;
  select * into v_referrer from public.customers where referral_code = upper(trim(coalesce(p_referral_code,'')));
  if not found then return jsonb_build_object('code_valid',false,'discount_eligible',false,'referrer_customer_id',null,'message','Kode referral tidak ditemukan.'); end if;
  if v_referrer.whatsapp = v_phone then return jsonb_build_object('code_valid',true,'discount_eligible',false,'referrer_customer_id',v_referrer.id,'message','Kode tidak dapat digunakan untuk referral diri sendiri.'); end if;
  select mov_amount, friend_discount, referrer_cashback into v_mov,v_discount,v_cashback from public.app_settings where id=1;
  select exists(select 1 from public.customers c join public.orders o on o.customer_id=c.id where c.whatsapp=v_phone) into v_prior;
  return jsonb_build_object(
    'code_valid',true,
    'discount_eligible',(not v_prior and coalesce(p_subtotal,0)>=v_mov),
    'referrer_customer_id',v_referrer.id,
    'friend_discount',case when not v_prior and coalesce(p_subtotal,0)>=v_mov then v_discount else 0 end,
    'referrer_cashback',case when not v_prior and coalesce(p_subtotal,0)>=v_mov then v_cashback else 0 end,
    'message',case when v_prior then 'Nomor ini sudah pernah memiliki order.' when coalesce(p_subtotal,0)<v_mov then 'Subtotal belum mencapai minimum order.' else 'Kode valid. Diskon dan cashback berlaku.' end
  );
end $$;

create or replace function public.record_referral_lead(p_prospect_name text, p_prospect_whatsapp text, p_referral_code text, p_campus_id uuid default null, p_major_id uuid default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_referrer public.customers%rowtype; v_id uuid; v_phone text := regexp_replace(coalesce(p_prospect_whatsapp,''), '\D', '', 'g');
begin
  if not private.is_active_staff() then raise exception 'Akses staf tidak aktif'; end if;
  if v_phone !~ '^628[0-9]{8,12}$' then raise exception 'Nomor WhatsApp tidak valid'; end if;
  select * into v_referrer from public.customers where referral_code=upper(trim(coalesce(p_referral_code,'')));
  if not found then raise exception 'Kode referral tidak valid'; end if;
  if v_referrer.whatsapp=v_phone then raise exception 'Referral diri sendiri tidak diizinkan'; end if;
  insert into public.referral_leads(prospect_name,prospect_whatsapp,referral_code,referrer_customer_id,campus_id,major_id)
  values (trim(p_prospect_name),v_phone,upper(trim(p_referral_code)),v_referrer.id,p_campus_id,p_major_id)
  on conflict (prospect_whatsapp,referral_code) do update set prospect_name=excluded.prospect_name,campus_id=excluded.campus_id,major_id=excluded.major_id
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.create_order(p_customer jsonb, p_items jsonb, p_lead_source text, p_referral_code text default null, p_notes text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_phone text := regexp_replace(coalesce(p_customer->>'whatsapp',''), '\D', '', 'g');
  v_customer public.customers%rowtype;
  v_referrer public.customers%rowtype;
  v_items jsonb;
  v_subtotal integer;
  v_discount integer := 0;
  v_cashback integer := 0;
  v_mov integer;
  v_friend_discount integer;
  v_referrer_cashback integer;
  v_is_new boolean;
  v_order_id uuid;
  v_order_code text;
  v_seq integer;
begin
  if not private.is_active_staff() then raise exception 'Akses staf tidak aktif'; end if;
  if jsonb_typeof(p_customer) <> 'object' or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items)=0 then raise exception 'Data order tidak lengkap'; end if;
  if trim(coalesce(p_customer->>'name',''))='' or v_phone !~ '^628[0-9]{8,12}$' then raise exception 'Nama dan nomor WhatsApp 628 yang valid wajib diisi'; end if;
  if p_lead_source not in ('Repeat Order','Referral (Teman)','Ankidz Print Pamulang','Ankidz Print Pakuan','Ankidz Print Bogor','Ankidz Print Depok','Instagram','TikTok','Google','Shopee','Tokopedia','Lainnya') then raise exception 'Sumber order tidak valid'; end if;
  if exists(select 1 from jsonb_array_elements(p_items) i where coalesce(i->>'qty','') !~ '^[1-9][0-9]{0,4}$') then raise exception 'Jumlah layanan tidak valid'; end if;
  if exists(select 1 from (select i->>'service_id' sid,count(*) c from jsonb_array_elements(p_items) i group by 1) d where c>1) then raise exception 'Layanan duplikat di keranjang'; end if;

  select * into v_customer from public.customers where whatsapp=v_phone for update;
  v_is_new := not found;
  if v_is_new then
    insert into public.customers(name,whatsapp,gopay_number,campus_id,major_id)
    values (trim(p_customer->>'name'),v_phone,nullif(regexp_replace(coalesce(p_customer->>'gopay_number',v_phone),'\D','','g'),''),nullif(p_customer->>'campus_id','')::uuid,nullif(p_customer->>'major_id','')::uuid)
    returning * into v_customer;
  else
    update public.customers set name=trim(p_customer->>'name'),gopay_number=coalesce(nullif(regexp_replace(coalesce(p_customer->>'gopay_number',''),'\D','','g'),''),whatsapp),campus_id=nullif(p_customer->>'campus_id','')::uuid,major_id=nullif(p_customer->>'major_id','')::uuid
    where id=v_customer.id returning * into v_customer;
    v_is_new := not exists(select 1 from public.orders where customer_id=v_customer.id);
  end if;

  select jsonb_agg(jsonb_build_object('service_id',s.id,'name',s.name,'qty',(i->>'qty')::integer,'unit_price',s.unit_price,'unit_label',s.unit_label,'line_total',s.unit_price*(i->>'qty')::integer) order by s.sort_order),sum(s.unit_price*(i->>'qty')::integer)::integer
    into v_items,v_subtotal
  from jsonb_array_elements(p_items) i join public.services s on s.id=(i->>'service_id')::uuid and s.is_active;
  if coalesce(jsonb_array_length(v_items),0) <> jsonb_array_length(p_items) then raise exception 'Layanan tidak ditemukan atau sudah tidak aktif'; end if;
  select mov_amount,friend_discount,referrer_cashback into v_mov,v_friend_discount,v_referrer_cashback from public.app_settings where id=1;

  if nullif(trim(coalesce(p_referral_code,'')),'') is not null then
    select * into v_referrer from public.customers where referral_code=upper(trim(p_referral_code));
    if not found then raise exception 'Kode referral tidak valid'; end if;
    if v_referrer.whatsapp=v_phone then raise exception 'Referral diri sendiri tidak diizinkan'; end if;
    if v_is_new and v_subtotal>=v_mov then v_discount:=v_friend_discount; v_cashback:=v_referrer_cashback;
    end if;
  elsif p_lead_source='Referral (Teman)' then raise exception 'Kode referral wajib diisi';
  end if;

  perform pg_advisory_xact_lock(hashtext(to_char(now() at time zone 'Asia/Jakarta','YYYYMMDD')));
  select count(*)+1 into v_seq from public.orders where (created_at at time zone 'Asia/Jakarta')::date=(now() at time zone 'Asia/Jakarta')::date;
  v_order_code:='AE-'||to_char(now() at time zone 'Asia/Jakarta','YYYYMMDD')||'-'||lpad(v_seq::text,4,'0');
  insert into public.orders(order_code,customer_id,lead_source,referred_by_code,referrer_customer_id,items,subtotal,discount_amount,total_amount,cashback_amount,cashback_status,notes,created_by)
  values(v_order_code,v_customer.id,p_lead_source,nullif(upper(trim(coalesce(p_referral_code,''))),''),case when v_cashback>0 then v_referrer.id else null end,v_items,v_subtotal,v_discount,v_subtotal-v_discount,v_cashback,case when v_cashback>0 then 'pending_delivery' else 'not_eligible' end,nullif(trim(coalesce(p_notes,'')),''),auth.uid())
  returning id into v_order_id;
  if v_cashback>0 then
    update public.referral_leads set status='converted',order_id=v_order_id where prospect_whatsapp=v_phone and referral_code=upper(trim(p_referral_code));
  end if;
  return v_order_code;
end $$;

create or replace function public.mark_order_preview_sent(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_active_staff() then raise exception 'Akses staf tidak aktif'; end if;
  update public.orders set status='preview_sent' where id=p_order_id and status='in_progress';
  if not found then raise exception 'Order tidak ditemukan atau bukan berstatus In Progress'; end if;
end $$;

create or replace function public.mark_order_paid_and_delivered(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_customer_id uuid; v_customer_name text; v_code text; v_try integer;
begin
  if not private.is_active_staff() then raise exception 'Akses staf tidak aktif'; end if;
  update public.orders set status='paid_and_delivered',delivered_at=now(),cashback_status=case when cashback_amount>0 then 'ready_for_payout' else 'not_eligible' end
  where id=p_order_id and status='preview_sent' returning customer_id into v_customer_id;
  if not found then raise exception 'Kirim preview terlebih dahulu sebelum menyelesaikan order'; end if;
  select name,referral_code into v_customer_name,v_code from public.customers where id=v_customer_id;
  if v_code is null then
    for v_try in 1..30 loop
      v_code:='ANKIDZ-'||upper(regexp_replace(left(v_customer_name,8),'[^A-Za-z0-9]','','g'))||lpad((floor(random()*10000))::integer::text,4,'0');
      begin
        update public.customers set referral_code=v_code where id=v_customer_id and referral_code is null;
        exit;
      exception when unique_violation then v_code:=null;
      end;
      if v_code is not null then exit; end if;
    end loop;
    if v_code is null then raise exception 'Gagal membuat kode referral unik'; end if;
  end if;
end $$;

create or replace function public.record_order_revision(p_order_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if not private.is_active_staff() then raise exception 'Akses staf tidak aktif'; end if;
  update public.orders set revision_count=revision_count+1 where id=p_order_id and status='paid_and_delivered' and revision_count<2 and delivered_at>=now()-interval '10 days' returning revision_count into v_count;
  if not found then raise exception 'Garansi revisi sudah habis atau melewati 10 hari'; end if;
  return v_count;
end $$;

create or replace function public.mark_cashback_paid_for_referrer(p_referrer_customer_id uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_count integer;
begin
  if not private.is_admin_staff() then raise exception 'Hanya owner atau partner yang dapat mencatat payout'; end if;
  update public.orders set cashback_status='paid',cashback_paid_at=now() where referrer_customer_id=p_referrer_customer_id and cashback_status='ready_for_payout';
  get diagnostics v_count = row_count;
  if v_count=0 then raise exception 'Tidak ada cashback yang siap dibayar'; end if;
  return v_count;
end $$;

revoke all on function public.validate_referral_code(text,text,integer) from public, anon;
revoke all on function public.record_referral_lead(text,text,text,uuid,uuid) from public, anon;
revoke all on function public.create_order(jsonb,jsonb,text,text,text) from public, anon;
revoke all on function public.mark_order_preview_sent(uuid) from public, anon;
revoke all on function public.mark_order_paid_and_delivered(uuid) from public, anon;
revoke all on function public.record_order_revision(uuid) from public, anon;
revoke all on function public.mark_cashback_paid_for_referrer(uuid) from public, anon;
grant execute on function public.validate_referral_code(text,text,integer) to authenticated;
grant execute on function public.record_referral_lead(text,text,text,uuid,uuid) to authenticated;
grant execute on function public.create_order(jsonb,jsonb,text,text,text) to authenticated;
grant execute on function public.mark_order_preview_sent(uuid) to authenticated;
grant execute on function public.mark_order_paid_and_delivered(uuid) to authenticated;
grant execute on function public.record_order_revision(uuid) to authenticated;
grant execute on function public.mark_cashback_paid_for_referrer(uuid) to authenticated;

alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon;
