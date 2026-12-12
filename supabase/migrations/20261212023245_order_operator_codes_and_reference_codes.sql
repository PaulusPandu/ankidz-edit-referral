alter table public.orders add column if not exists ref_code text;
alter table public.orders drop constraint if exists orders_order_code_key;

do $$
begin
  if exists (
    select 1
    from public.orders o
    left join auth.users u on u.id = o.created_by
    where case lower(u.email)
      when 'pandupaulus@gmail.com' then 'pp'
      when 'simonteguhw01@gmail.com' then 'st'
      when 'ankidz2016.edit.1@gmail.com' then 'ae1'
      when 'ankidz2016.edit2@gmail.com' then 'ae2'
      when 'ankidz2016.edit@gmail.com' then 'ae'
      else null
    end is null
  ) then
    raise exception 'Ada order dari operator yang belum memiliki kode operator.';
  end if;
end $$;

with numbered as (
  select
    o.id,
    o.order_code as old_ref_code,
    case lower(u.email)
      when 'pandupaulus@gmail.com' then 'pp'
      when 'simonteguhw01@gmail.com' then 'st'
      when 'ankidz2016.edit.1@gmail.com' then 'ae1'
      when 'ankidz2016.edit2@gmail.com' then 'ae2'
      when 'ankidz2016.edit@gmail.com' then 'ae'
    end as operator_code,
    to_char(o.created_at at time zone 'Asia/Jakarta', 'YYYYMMDD') as day_code,
    row_number() over (
      partition by (o.created_at at time zone 'Asia/Jakarta')::date
      order by o.created_at, o.id
    ) as daily_sequence
  from public.orders o
  join auth.users u on u.id = o.created_by
)
update public.orders o
set ref_code = numbered.old_ref_code,
    order_code = 'Edit ' || numbered.operator_code || '-' || numbered.daily_sequence::text
from numbered
where o.id = numbered.id;

alter table public.orders alter column ref_code set not null;
create unique index if not exists orders_ref_code_key on public.orders(ref_code);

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
  v_ref_code text;
  v_operator_code text;
  v_email text;
  v_day_code text;
  v_seq integer;
begin
  if not private.is_active_staff() then raise exception 'Akses staf tidak aktif'; end if;
  if jsonb_typeof(p_customer) <> 'object' or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items)=0 then raise exception 'Data order tidak lengkap'; end if;
  if trim(coalesce(p_customer->>'name',''))='' or v_phone !~ '^628[0-9]{8,12}$' then raise exception 'Nama dan nomor WhatsApp 628 yang valid wajib diisi'; end if;
  if p_lead_source not in ('Repeat Order','Referral (Teman)','Ankidz Print Pamulang','Ankidz Print Pakuan','Ankidz Print Bogor','Ankidz Print Depok','Instagram','TikTok','Google','Shopee','Tokopedia','Lainnya') then raise exception 'Sumber order tidak valid'; end if;
  if exists(select 1 from jsonb_array_elements(p_items) i where coalesce(i->>'qty','') !~ '^[1-9][0-9]{0,4}$') then raise exception 'Jumlah layanan tidak valid'; end if;
  if exists(select 1 from (select i->>'service_id' sid,count(*) c from jsonb_array_elements(p_items) i group by 1) d where c>1) then raise exception 'Layanan duplikat di keranjang'; end if;

  select lower(email) into v_email from auth.users where id=auth.uid();
  v_operator_code := case v_email
    when 'pandupaulus@gmail.com' then 'pp'
    when 'simonteguhw01@gmail.com' then 'st'
    when 'ankidz2016.edit.1@gmail.com' then 'ae1'
    when 'ankidz2016.edit2@gmail.com' then 'ae2'
    when 'ankidz2016.edit@gmail.com' then 'ae'
    else null
  end;
  if v_operator_code is null then raise exception 'Kode operator belum dikonfigurasi untuk akun ini'; end if;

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

  v_day_code := to_char(now() at time zone 'Asia/Jakarta','YYYYMMDD');
  perform pg_advisory_xact_lock(hashtext(v_day_code));
  select count(*)+1 into v_seq from public.orders where (created_at at time zone 'Asia/Jakarta')::date=(now() at time zone 'Asia/Jakarta')::date;
  v_order_code := 'Edit ' || v_operator_code || '-' || v_seq::text;
  v_ref_code := 'AE-' || v_day_code || '-' || lpad(v_seq::text,4,'0');
  insert into public.orders(order_code,ref_code,customer_id,lead_source,referred_by_code,referrer_customer_id,items,subtotal,discount_amount,total_amount,cashback_amount,cashback_status,notes,created_by)
  values(v_order_code,v_ref_code,v_customer.id,p_lead_source,nullif(upper(trim(coalesce(p_referral_code,''))),''),case when v_cashback>0 then v_referrer.id else null end,v_items,v_subtotal,v_discount,v_subtotal-v_discount,v_cashback,case when v_cashback>0 then 'pending_delivery' else 'not_eligible' end,nullif(trim(coalesce(p_notes,'')),''),auth.uid())
  returning id into v_order_id;
  if v_cashback>0 then
    update public.referral_leads set status='converted',order_id=v_order_id where prospect_whatsapp=v_phone and referral_code=upper(trim(p_referral_code));
  end if;
  return v_ref_code;
end $$;

revoke all on function public.create_order(jsonb,jsonb,text,text,text) from public, anon;
grant execute on function public.create_order(jsonb,jsonb,text,text,text) to authenticated;
