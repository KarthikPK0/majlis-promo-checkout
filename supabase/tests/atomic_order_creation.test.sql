begin;

select plan(16);

select ok(
  (
    select pg_catalog.bool_and(relation.relrowsecurity)
    from pg_catalog.pg_class as relation
    where relation.oid in (
      'public.products'::regclass,
      'public.promo_codes'::regclass,
      'public.orders'::regclass,
      'public.order_items'::regclass,
      'public.promo_redemptions'::regclass,
      'public.admin_users'::regclass
    )
  ),
  'row level security is enabled on every application table'
);

select ok(
  pg_catalog.has_column_privilege('anon', 'public.products', 'price', 'SELECT'),
  'the public role can read active catalog prices'
);

select ok(
  not pg_catalog.has_table_privilege('anon', 'public.orders', 'SELECT'),
  'the public role cannot read orders'
);

select is(
  (select count(*)::integer from pg_catalog.pg_policies
   where schemaname = 'public'
     and tablename = 'products'
     and policyname = 'products_active_public_read'),
  1,
  'only the named active-product read policy is present'
);

select ok(
  not pg_catalog.has_function_privilege(
    'anon',
    'public.create_order_with_promo(jsonb, text, numeric, numeric)'::regprocedure,
    'EXECUTE'
  ),
  'anon cannot execute the order RPC'
);

select ok(
  not pg_catalog.has_function_privilege(
    'authenticated',
    'public.create_order_with_promo(jsonb, text, numeric, numeric)'::regprocedure,
    'EXECUTE'
  ),
  'authenticated cannot execute the order RPC'
);

select ok(
  pg_catalog.has_function_privilege(
    'service_role',
    'public.create_order_with_promo(jsonb, text, numeric, numeric)'::regprocedure,
    'EXECUTE'
  ),
  'service_role can execute the order RPC'
);

select results_eq(
  $$
    select (public.create_order_with_promo(
      '[
        {"product_id":"a0000000-0000-4000-8000-000000000002","quantity":1},
        {"product_id":"a0000000-0000-4000-8000-000000000003","quantity":1},
        {"product_id":"a0000000-0000-4000-8000-000000000004","quantity":1},
        {"product_id":"a0000000-0000-4000-8000-000000000005","quantity":1}
      ]'::jsonb,
      null,
      50.00,
      0.00
    )->>'subtotal')::numeric
  $$,
  $$ values (50.00::numeric) $$,
  'the RPC prices the seeded AED 50 cart from database products'
);

select results_eq(
  $$
    select (public.create_order_with_promo(
      '[
        {"product_id":"a0000000-0000-4000-8000-000000000002","quantity":1},
        {"product_id":"a0000000-0000-4000-8000-000000000003","quantity":1},
        {"product_id":"a0000000-0000-4000-8000-000000000004","quantity":1},
        {"product_id":"a0000000-0000-4000-8000-000000000005","quantity":1}
      ]'::jsonb,
      'WELCOME10',
      50.00,
      5.00
    )->>'total')::numeric
  $$,
  $$ values (45.00::numeric) $$,
  'the RPC calculates a 10 percent discount to two AED decimal places'
);

select is(
  (select used_count from public.promo_codes where code = 'WELCOME10'),
  1,
  'a successful order increments promo usage once'
);

insert into public.promo_codes (id, code, discount_percentage, max_uses, used_count, is_active)
values ('b0000000-0000-4000-8000-000000000003', 'ROUNDSTOZERO', 0.01, 1, 0, true);

select throws_ok(
  $$
    select public.create_order_with_promo(
      '[{"product_id":"a0000000-0000-4000-8000-000000000001","quantity":1}]'::jsonb,
      'ROUNDSTOZERO',
      10.00,
      0.00
    )
  $$,
  'P0001',
  'PROMO_DISCOUNT_ZERO',
  'a promo whose discount rounds to AED 0.00 is rejected'
);

select is(
  (select used_count from public.promo_codes where code = 'ROUNDSTOZERO'),
  0,
  'a zero-value discount rejection leaves promo usage unchanged'
);

select is(
  (select count(*)::integer from public.orders where promo_code_id = 'b0000000-0000-4000-8000-000000000003'),
  0,
  'a zero-value discount rejection creates no order'
);

insert into public.promo_codes (id, code, discount_percentage, max_uses, used_count, is_active)
values ('b0000000-0000-4000-8000-000000000002', 'ROLLBACK10', 10.00, 1, 0, true);

create function public.test_fail_promo_redemption()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  if new.promo_code_id = 'b0000000-0000-4000-8000-000000000002'::uuid then
    raise exception using errcode = 'P0001', message = 'TEST_REDEMPTION_FAILURE';
  end if;
  return new;
end;
$function$;

create trigger test_fail_promo_redemption
before insert on public.promo_redemptions
for each row execute function public.test_fail_promo_redemption();

select throws_ok(
  $$
    select public.create_order_with_promo(
      '[{"product_id":"a0000000-0000-4000-8000-000000000001","quantity":1}]'::jsonb,
      'ROLLBACK10',
      10.00,
      1.00
    )
  $$,
  'P0001',
  'TEST_REDEMPTION_FAILURE',
  'a redemption failure aborts the order transaction'
);

drop trigger test_fail_promo_redemption on public.promo_redemptions;
drop function public.test_fail_promo_redemption();

select is(
  (select used_count from public.promo_codes where code = 'ROLLBACK10'),
  0,
  'a failed order does not increment promo usage'
);

select is(
  (select count(*)::integer from public.orders where promo_code_id = 'b0000000-0000-4000-8000-000000000002'),
  0,
  'a failed redemption leaves no order behind'
);

select * from finish();
rollback;
