# Majlis Promo Checkout API Contract

All routes return JSON with the same envelope. The checkout APIs are guest-accessible. Admin routes require a valid Supabase Auth access token in `Authorization: Bearer <token>` and a matching row in `public.admin_users`.

Monetary values returned by custom HTTP APIs are AED strings with two decimal places. The public product table's `price` column is PostgreSQL `numeric` and is returned by Supabase as a JSON number for display; order APIs always reload prices and calculate totals on the server. Client-provided prices and totals are rejected.

The product menu has no custom HTTP endpoint in this backend stage. The frontend may read `id, name, description, price, is_active` from `public.products` with the Supabase publishable key. RLS returns active products only and grants no public writes. Other application tables have no public read policy.

## Shared response and validation rules

Success:

```json
{
  "success": true,
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Request validation failed.",
    "issues": [{ "path": "items.0.quantity", "message": "Too small: expected number to be >=1" }]
  }
}
```

`issues` is included only for request validation errors. Unexpected database errors and stack traces are not returned.

Cart rules:

- `items` must contain 1–50 distinct products.
- Each item has a UUID `productId` and integer `quantity` from 1 to 99.
- A product may appear once; combine its quantity into one item.
- Product IDs must refer to active products.
- Promo codes are trimmed, uppercased, 1–32 characters, and limited to letters, digits, `_`, and `-`.
- Discount percentage is greater than 0 and at most 100, with at most two decimal places.

## `POST /api/promo-codes/validate`

No authentication required. This endpoint reads current active product prices, calculates the subtotal and percentage discount, and checks promo availability. It never reserves or increments usage.

Request:

```json
{
  "code": " welcome10 ",
  "items": [
    { "productId": "a0000000-0000-4000-8000-000000000002", "quantity": 1 },
    { "productId": "a0000000-0000-4000-8000-000000000003", "quantity": 1 },
    { "productId": "a0000000-0000-4000-8000-000000000004", "quantity": 1 },
    { "productId": "a0000000-0000-4000-8000-000000000005", "quantity": 1 }
  ]
}
```

Response `200`:

```json
{
  "success": true,
  "data": {
    "subtotal": "50.00",
    "discountAmount": "5.00",
    "total": "45.00",
    "currency": "AED",
    "promo": { "code": "WELCOME10", "discountPercentage": 10 }
  }
}
```

Errors: `400 INVALID_REQUEST`, `404 PRODUCT_NOT_FOUND`, `422 PROMO_INVALID`, `422 PROMO_INACTIVE`, `409 PROMO_USAGE_LIMIT_REACHED`, or `500 DATABASE_ERROR` / `SERVER_CONFIGURATION_ERROR`.

## `POST /api/orders`

No customer authentication required. The optional `promoCode` may be omitted or empty. The server loads current prices, recalculates totals, checks the promo, and calls `create_order_with_promo`. The RPC locks product rows and the promo row and rechecks amounts before writing.

Request:

```json
{
  "items": [
    { "productId": "a0000000-0000-4000-8000-000000000002", "quantity": 1 },
    { "productId": "a0000000-0000-4000-8000-000000000003", "quantity": 1 },
    { "productId": "a0000000-0000-4000-8000-000000000004", "quantity": 1 },
    { "productId": "a0000000-0000-4000-8000-000000000005", "quantity": 1 }
  ],
  "promoCode": "WELCOME10"
}
```

Response `201`:

```json
{
  "success": true,
  "data": {
    "id": "c0000000-0000-4000-8000-000000000001",
    "status": "placed",
    "subtotal": "50.00",
    "discountAmount": "5.00",
    "total": "45.00",
    "currency": "AED",
    "promo": { "code": "WELCOME10", "discountPercentage": 10, "discountAmount": "5.00" },
    "items": [
      {
        "id": "d0000000-0000-4000-8000-000000000001",
        "productId": "a0000000-0000-4000-8000-000000000002",
        "productName": "Americano",
        "unitPrice": "15.00",
        "quantity": 1,
        "lineTotal": "15.00"
      }
    ],
    "createdAt": "2026-12-14T12:00:00+00:00"
  }
}
```

All items are returned; the example shows one. Promo use is incremented only after the order, item snapshots, and redemption record are inserted successfully in the same database transaction.

Errors: `400 INVALID_REQUEST`, `404 PRODUCT_NOT_FOUND`, `422 PROMO_INVALID`, `422 PROMO_INACTIVE`, `422 PROMO_DISCOUNT_ZERO` when the calculated discount rounds to AED 0.00, `409 PROMO_USAGE_LIMIT_REACHED`, `409 CHECKOUT_REQUOTE_REQUIRED` when database prices or promo details changed after preflight, or `500 DATABASE_ERROR` / `SERVER_CONFIGURATION_ERROR`.

## `GET /api/admin/promo-codes`

Admin bearer token required. Returns all promo codes ordered newest first.

Response `200`:

```json
{
  "success": true,
  "data": {
    "promoCodes": [
      {
        "id": "b0000000-0000-4000-8000-000000000001",
        "code": "WELCOME10",
        "discountPercentage": 10,
        "maxUses": 1,
        "usedCount": 0,
        "isActive": true,
        "createdAt": "2026-12-14T12:00:00+00:00",
        "updatedAt": "2026-12-14T12:00:00+00:00"
      }
    ]
  }
}
```

Errors: `401 UNAUTHORIZED`, `403 FORBIDDEN`, `500 DATABASE_ERROR` / `SERVER_CONFIGURATION_ERROR`.

## `POST /api/admin/promo-codes`

Admin bearer token required. Codes are normalized to uppercase. `isActive` defaults to `true`.

Request:

```json
{ "code": "spring10", "discountPercentage": 10, "maxUses": 25, "isActive": true }
```

Response `201`: `{ "success": true, "data": { "promoCode": { "id": "...", "code": "SPRING10", "discountPercentage": 10, "maxUses": 25, "usedCount": 0, "isActive": true, "createdAt": "...", "updatedAt": "..." } } }`.

Errors: `400 INVALID_REQUEST`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `409 PROMO_CODE_EXISTS`, or `500 DATABASE_ERROR` / `SERVER_CONFIGURATION_ERROR`.

## `PATCH /api/admin/promo-codes/{id}`

Admin bearer token required. The body must contain at least one field. `maxUses` cannot be lower than the current `usedCount`.

Request:

```json
{ "discountPercentage": 15, "maxUses": 30, "isActive": false }
```

Response `200`: `{ "success": true, "data": { "promoCode": { "id": "...", "code": "SPRING10", "discountPercentage": 15, "maxUses": 30, "usedCount": 0, "isActive": false, "createdAt": "...", "updatedAt": "..." } } }`.

Errors: `400 INVALID_REQUEST`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 PROMO_NOT_FOUND`, `409 PROMO_CODE_EXISTS`, `409 PROMO_MAX_USES_BELOW_USED_COUNT`, or `500 DATABASE_ERROR` / `SERVER_CONFIGURATION_ERROR`.

## Stable error codes

`INVALID_REQUEST`, `PROMO_INVALID`, `PROMO_INACTIVE`, `PROMO_USAGE_LIMIT_REACHED`, `PROMO_DISCOUNT_ZERO`, `PROMO_CODE_EXISTS`, `PROMO_NOT_FOUND`, `PROMO_MAX_USES_BELOW_USED_COUNT`, `PRODUCT_NOT_FOUND`, `CHECKOUT_REQUOTE_REQUIRED`, `UNAUTHORIZED`, `FORBIDDEN`, `SERVER_CONFIGURATION_ERROR`, `DATABASE_ERROR`, and `INTERNAL_ERROR`.

No endpoint supports expiration dates, fixed-amount discounts, customer authentication, payments, or public admin registration.
