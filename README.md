# Majlis Promo Code Checkout

A guest checkout and promo-code assignment built with Next.js 14 App Router, strict TypeScript, Supabase PostgreSQL/Auth, Zod, and Vercel.

## Project responsibilities

- **Codex — backend:** Route Handlers, Supabase server clients, schema and migrations, PostgreSQL RPC, promo and order logic, atomic redemption, Supabase Auth verification, admin authorization, RLS, validation, tests, and API documentation.
- **Google Antigravity — frontend:** customer and admin UI, React components, styling, English and Arabic, RTL, responsive layouts, and frontend integration.
- **Shared:** TypeScript interfaces, API contracts, application layout, environment variable conventions, and integration testing. API behavior is recorded in [`docs/API_CONTRACT.md`](./docs/API_CONTRACT.md).

See [`AGENTS.md`](./AGENTS.md) and `.agents/skills/` for project rules and reusable workflows.

## Environment setup

1. Copy `.env.example` to `.env.local`.
2. Set the Supabase project URL and publishable key.
3. Set one server key: preferably `SUPABASE_SECRET_KEY`, or the legacy `SUPABASE_SERVICE_ROLE_KEY` for an existing project. If both are set, the secret key takes precedence.
4. Keep `.env.local` out of source control. Never prefix a server key with `NEXT_PUBLIC_`.

The server accepts Supabase's current `sb_publishable_...` and `sb_secret_...` keys as well as the legacy anon and service-role keys. The secret/service-role key is only used by server-only code.

## Database setup

The schema is in `supabase/migrations/202612140001_initial_schema.sql`; sample products and the single `WELCOME10` promo are in `supabase/seed.sql`.

For a local Supabase database with Docker and the Supabase CLI installed:

```bash
npx supabase start
npx supabase db reset
```

`db reset` applies migrations and the configured seed file. It resets the local database, so do not use it against a database containing data you need.

For a hosted project:

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

Then run `supabase/seed.sql` once in the Supabase Dashboard SQL Editor. Applying migrations and seed data to a hosted project is a manual deployment step; these files are not applied automatically by the application.

### Create the first admin

1. In Supabase Dashboard, create the account under **Authentication → Users**. There is no public admin registration endpoint.
2. Copy that user's immutable Auth ID.
3. In the SQL Editor, grant access by inserting that ID:

```sql
insert into public.admin_users (id)
values ('<auth-user-uuid>');
```

Admin API requests must send `Authorization: Bearer <supabase-access-token>`. The server validates the token with Supabase Auth and then checks `admin_users`; editable user metadata is not used for authorization.

## Run the application

```bash
npm ci
npm run dev
```

The app runs at [http://localhost:3000](http://localhost:3000). The backend endpoints do not require customer authentication. Order placement is simulated; no payment gateway is connected.

## API overview

- `POST /api/promo-codes/validate` — validate a code and cart without reserving or consuming promo usage.
- `POST /api/orders` — create an order and atomically redeem an optional promo.
- `GET /api/admin/promo-codes` — list promo codes and usage counts; admin bearer token required.
- `POST /api/admin/promo-codes` — create a percentage promo; admin bearer token required.
- `PATCH /api/admin/promo-codes/{id}` — edit a promo, including activation; admin bearer token required.

The frontend may read active catalog rows directly from `public.products` using the publishable key and the explicit columns `id, name, description, price, is_active`. RLS hides inactive rows and grants no public writes. Promo, order, redemption, and admin tables remain unavailable to public clients.

Money amounts are returned as two-decimal strings in AED. See [`docs/API_CONTRACT.md`](./docs/API_CONTRACT.md) for request and response examples, validation rules, status codes, and error codes.

## Tests and checks

```bash
npm run test
npx tsc --noEmit
npm run lint
npm run build
```

Local unit tests do not need Supabase. PostgreSQL rollback and RLS tests are in `supabase/tests/atomic_order_creation.test.sql` and run against a local Supabase database after `npx supabase db reset`:

```bash
npx supabase test db
```

The HTTP/RPC concurrency integration suite requires a dedicated, disposable local/test database. Set `SUPABASE_INTEGRATION_TESTS=1`, `SUPABASE_TEST_URL`, `SUPABASE_TEST_PUBLISHABLE_KEY`, and `SUPABASE_TEST_SECRET_KEY` (or `SUPABASE_TEST_SERVICE_ROLE_KEY`) from that test project's local Supabase output, then run:

```bash
npm run test:integration
```

The suite creates test promos and orders. Run it only against an isolated database and reset that database afterward. The suite is skipped when the explicit flag and test-only credentials are not provided.

## Deployment notes

- Add the Supabase URL, publishable key, and secret/service-role key to the Vercel server environment. Keep the secret key server-only.
- Apply SQL migrations before deploying routes; run the seed once for the initial menu and `WELCOME10` code.
- Set the Supabase Auth site URL and allowed redirect URLs for the deployed frontend.
- Create admin Auth users manually and grant each one through `public.admin_users`.
- Deploying migrations, setting hosted environment variables, and configuring Auth redirects are separate Supabase/Vercel Dashboard steps.
