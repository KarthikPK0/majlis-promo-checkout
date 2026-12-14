insert into public.products (id, name, description, price, is_active)
values
  ('a0000000-0000-4000-8000-000000000001', 'Espresso', 'Double shot of house espresso.', 10.00, true),
  ('a0000000-0000-4000-8000-000000000002', 'Americano', 'Espresso with hot water.', 15.00, true),
  ('a0000000-0000-4000-8000-000000000003', 'Signature Latte', 'Espresso with steamed milk.', 18.00, true),
  ('a0000000-0000-4000-8000-000000000004', 'Karak Tea', 'Slow-brewed spiced milk tea.', 5.00, true),
  ('a0000000-0000-4000-8000-000000000005', 'Butter Croissant', 'Flaky, baked-in-house croissant.', 12.00, true),
  ('a0000000-0000-4000-8000-000000000006', 'Date Cake', 'Date and cardamom loaf cake.', 13.00, true)
on conflict (id) do update
set name = excluded.name,
    description = excluded.description,
    price = excluded.price,
    is_active = excluded.is_active;

insert into public.promo_codes (id, code, discount_percentage, max_uses, used_count, is_active)
values ('b0000000-0000-4000-8000-000000000001', 'WELCOME10', 10.00, 1, 0, true)
on conflict (code) do nothing;

-- Americano (AED 15) + Signature Latte (AED 18) + Karak Tea (AED 5) + Croissant (AED 12) = AED 50.
