create table public.products (
  id uuid primary key default gen_random_uuid(),
  name varchar(120) not null unique,
  description text,
  price numeric(10, 2) not null check (price > 0 and price <= 100000.00),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code varchar(32) not null unique,
  discount_percentage numeric(5, 2) not null
    check (discount_percentage > 0 and discount_percentage <= 100),
  max_uses integer not null check (max_uses between 1 and 1000000),
  used_count integer not null default 0 check (used_count >= 0 and used_count <= max_uses),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint promo_codes_code_normalized check (
    code = upper(btrim(code)) and code ~ '^[A-Z0-9][A-Z0-9_-]{0,31}$'
  )
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  subtotal numeric(12, 2) not null check (subtotal >= 0),
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  total numeric(12, 2) not null check (total >= 0),
  promo_code_id uuid references public.promo_codes(id) on delete restrict,
  status varchar(32) not null default 'placed',
  created_at timestamptz not null default now(),
  constraint orders_amounts_consistent check (
    discount_amount <= subtotal and total = subtotal - discount_amount
  )
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  product_name varchar(120) not null,
  unit_price numeric(10, 2) not null check (unit_price > 0),
  quantity integer not null check (quantity between 1 and 99),
  line_total numeric(12, 2) not null check (line_total > 0),
  constraint order_items_line_total_consistent check (line_total = unit_price * quantity),
  constraint order_items_one_product_per_order unique (order_id, product_id)
);

create table public.promo_redemptions (
  id uuid primary key default gen_random_uuid(),
  promo_code_id uuid not null references public.promo_codes(id) on delete restrict,
  order_id uuid not null unique references public.orders(id) on delete cascade,
  discount_amount numeric(12, 2) not null check (discount_amount >= 0),
  redeemed_at timestamptz not null default now()
);

create table public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create index products_active_name_idx on public.products (name) where is_active;
create index orders_created_at_idx on public.orders (created_at desc);
create index orders_promo_code_id_idx on public.orders (promo_code_id) where promo_code_id is not null;
create index order_items_product_id_idx on public.order_items (product_id);
create index promo_redemptions_promo_code_id_idx on public.promo_redemptions (promo_code_id);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$function$;

create trigger products_set_updated_at
before update on public.products
for each row execute function public.set_updated_at();

create trigger promo_codes_set_updated_at
before update on public.promo_codes
for each row execute function public.set_updated_at();

alter table public.products enable row level security;
alter table public.promo_codes enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.promo_redemptions enable row level security;
alter table public.admin_users enable row level security;

create policy products_active_public_read
  on public.products
  for select
  to anon, authenticated
  using (is_active);

revoke all on table
  public.products,
  public.promo_codes,
  public.orders,
  public.order_items,
  public.promo_redemptions,
  public.admin_users
from public, anon, authenticated;

grant select on table
  public.products,
  public.promo_codes,
  public.orders,
  public.order_items,
  public.promo_redemptions,
  public.admin_users
to service_role;

grant select (id, name, description, price, is_active)
  on table public.products to anon, authenticated;

grant insert (code, discount_percentage, max_uses, is_active)
  on table public.promo_codes to service_role;
grant update (code, discount_percentage, max_uses, is_active)
  on table public.promo_codes to service_role;

create function public.create_order_with_promo(
  p_items jsonb,
  p_promo_code text,
  p_expected_subtotal numeric,
  p_expected_discount numeric
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_input_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_product_ids uuid[] := array[]::uuid[];
  v_validated_items jsonb := '[]'::jsonb;
  v_locked_product_count integer;
  v_subtotal numeric(12, 2);
  v_discount_amount numeric(12, 2) := 0.00;
  v_total numeric(12, 2);
  v_promo_code text;
  v_promo public.promo_codes%rowtype;
  v_order_id uuid;
  v_order_created_at timestamptz;
  v_order_items jsonb;
  v_promo_result jsonb := null;
begin
  if p_items is null or pg_catalog.jsonb_typeof(p_items) is distinct from 'array' then
    raise exception using errcode = 'P0001', message = 'INVALID_REQUEST';
  end if;
  if pg_catalog.jsonb_array_length(p_items) not between 1 and 50
    or p_expected_subtotal is null
    or p_expected_discount is null then
    raise exception using errcode = 'P0001', message = 'INVALID_REQUEST';
  end if;

  for v_input_item in
    select element.value
    from pg_catalog.jsonb_array_elements(p_items) as element(value)
  loop
    if pg_catalog.jsonb_typeof(v_input_item) is distinct from 'object'
      or pg_catalog.jsonb_typeof(v_input_item -> 'product_id') is distinct from 'string'
      or pg_catalog.jsonb_typeof(v_input_item -> 'quantity') is distinct from 'number'
      or (v_input_item ->> 'quantity') !~ '^[0-9]+$' then
      raise exception using errcode = 'P0001', message = 'INVALID_REQUEST';
    end if;

    begin
      v_product_id := (v_input_item ->> 'product_id')::uuid;
      v_quantity := (v_input_item ->> 'quantity')::integer;
    exception
      when invalid_text_representation or numeric_value_out_of_range then
        raise exception using errcode = 'P0001', message = 'INVALID_REQUEST';
    end;

    if v_quantity not between 1 and 99 or v_product_id = any(v_product_ids) then
      raise exception using errcode = 'P0001', message = 'INVALID_REQUEST';
    end if;

    v_product_ids := pg_catalog.array_append(v_product_ids, v_product_id);
    v_validated_items := v_validated_items || pg_catalog.jsonb_build_array(
      pg_catalog.jsonb_build_object('product_id', v_product_id, 'quantity', v_quantity)
    );
  end loop;

  if pg_catalog.cardinality(v_product_ids) = 0 then
    raise exception using errcode = 'P0001', message = 'INVALID_REQUEST';
  end if;

  perform product.id
  from public.products as product
  inner join pg_catalog.jsonb_to_recordset(v_validated_items)
    as requested(product_id uuid, quantity integer)
    on requested.product_id = product.id
  where product.is_active
  order by product.id
  for share of product;

  get diagnostics v_locked_product_count = row_count;
  if v_locked_product_count <> pg_catalog.cardinality(v_product_ids) then
    raise exception using errcode = 'P0001', message = 'PRODUCT_NOT_FOUND';
  end if;

  select pg_catalog.sum(product.price * requested.quantity)::numeric(12, 2)
  into v_subtotal
  from public.products as product
  inner join pg_catalog.jsonb_to_recordset(v_validated_items)
    as requested(product_id uuid, quantity integer)
    on requested.product_id = product.id
  where product.is_active;

  if v_subtotal is null then
    raise exception using errcode = 'P0001', message = 'PRODUCT_NOT_FOUND';
  end if;

  if p_promo_code is not null then
    v_promo_code := pg_catalog.upper(pg_catalog.btrim(p_promo_code));
    if v_promo_code = '' or v_promo_code !~ '^[A-Z0-9][A-Z0-9_-]{0,31}$' then
      raise exception using errcode = 'P0001', message = 'PROMO_INVALID';
    end if;

    select promo.*
    into v_promo
    from public.promo_codes as promo
    where promo.code = v_promo_code
    for update;

    if not found then
      raise exception using errcode = 'P0001', message = 'PROMO_INVALID';
    end if;
    if not v_promo.is_active then
      raise exception using errcode = 'P0001', message = 'PROMO_INACTIVE';
    end if;
    if v_promo.used_count >= v_promo.max_uses then
      raise exception using errcode = 'P0001', message = 'PROMO_USAGE_LIMIT_REACHED';
    end if;

    v_discount_amount := pg_catalog.round(
      v_subtotal * v_promo.discount_percentage / 100,
      2
    )::numeric(12, 2);

    if v_discount_amount = 0.00 then
      raise exception using errcode = 'P0001', message = 'PROMO_DISCOUNT_ZERO';
    end if;
  end if;

  if p_expected_subtotal <> v_subtotal or p_expected_discount <> v_discount_amount then
    raise exception using errcode = 'P0001', message = 'CHECKOUT_REQUOTE_REQUIRED';
  end if;

  v_total := v_subtotal - v_discount_amount;

  insert into public.orders (subtotal, discount_amount, total, promo_code_id, status)
  values (
    v_subtotal,
    v_discount_amount,
    v_total,
    case when p_promo_code is null then null else v_promo.id end,
    'placed'
  )
  returning id, created_at into v_order_id, v_order_created_at;

  insert into public.order_items (
    order_id,
    product_id,
    product_name,
    unit_price,
    quantity,
    line_total
  )
  select
    v_order_id,
    product.id,
    product.name,
    product.price,
    requested.quantity,
    product.price * requested.quantity
  from public.products as product
  inner join pg_catalog.jsonb_to_recordset(v_validated_items)
    as requested(product_id uuid, quantity integer)
    on requested.product_id = product.id
  where product.is_active;

  if p_promo_code is not null then
    insert into public.promo_redemptions (promo_code_id, order_id, discount_amount)
    values (v_promo.id, v_order_id, v_discount_amount);

    update public.promo_codes
    set used_count = used_count + 1
    where id = v_promo.id
      and is_active
      and used_count < max_uses;

    if not found then
      raise exception using errcode = 'P0001', message = 'PROMO_USAGE_LIMIT_REACHED';
    end if;

    v_promo_result := pg_catalog.jsonb_build_object(
      'code', v_promo.code,
      'discountPercentage', v_promo.discount_percentage,
      'discountAmount', v_discount_amount::text
    );
  end if;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'id', item.id,
        'productId', item.product_id,
        'productName', item.product_name,
        'unitPrice', item.unit_price::text,
        'quantity', item.quantity,
        'lineTotal', item.line_total::text
      ) order by item.id
    ),
    '[]'::jsonb
  )
  into v_order_items
  from public.order_items as item
  where item.order_id = v_order_id;

  return pg_catalog.jsonb_build_object(
    'id', v_order_id,
    'status', 'placed',
    'subtotal', v_subtotal::text,
    'discountAmount', v_discount_amount::text,
    'total', v_total::text,
    'currency', 'AED',
    'promo', v_promo_result,
    'items', v_order_items,
    'createdAt', v_order_created_at
  );
end;
$function$;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.create_order_with_promo(jsonb, text, numeric, numeric)
  from public, anon, authenticated;
grant execute on function public.create_order_with_promo(jsonb, text, numeric, numeric)
  to service_role;
