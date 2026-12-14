# Majlis Promo Code Checkout — Project Instructions

These instructions apply to the whole repository. Follow the assignment scope and coordinate ownership between Codex and Google Antigravity.

## General development rules

1. Follow the assignment requirements exactly; do not add unrequested features.
2. Prioritize correctness, security, and maintainability.
3. Use Next.js 14 App Router and strict TypeScript. Never use the `any` type.
4. Use reusable components and services when justified, avoid unnecessary abstractions, and keep code readable.
5. Keep business logic in one authoritative place; do not duplicate it across routes or clients.

## Ownership and coordination

- Codex owns backend architecture and implementation: Route Handlers, Supabase server configuration, schema and migrations, PostgreSQL RPC, promo and order logic, atomic redemption, Supabase Auth integration, admin authorization, RLS, backend validation and testing, and API documentation.
- Google Antigravity owns frontend implementation: customer and admin UI, React components, Tailwind styling, English and Arabic translations, RTL support, responsive layouts, and frontend integration.
- Coordinate shared TypeScript types, API contracts, application layout, environment variable conventions, and integration testing. Document API contract changes in `docs/API_CONTRACT.md` before or with their implementation.
- Do not independently change shared contracts or overwrite files owned by the other tool. Communicate proposed changes clearly.

## Backend rules

1. Implement APIs with Next.js Route Handlers and Supabase PostgreSQL.
2. Validate API requests with Zod and return structured responses with appropriate HTTP status codes.
3. Never trust client-supplied product prices or totals. Load authoritative prices and calculate all financial values on the server.
4. Use PostgreSQL transactions for atomic promo redemption. Validation must not consume promo usage; only successful order creation may do so.
5. Keep database access and business rules in appropriate server-side services without unnecessary abstraction.
6. Never expose raw database errors or stack traces to users.

## Security rules

1. Never expose Supabase service-role credentials or other secrets to browser code. Keep sensitive environment variables server-side.
2. Enforce admin authorization on the server and use Supabase Row Level Security.
3. Never trust user-editable metadata for admin privileges.
4. Validate and sanitize incoming requests; use parameterized database operations and restrict privileged operations.
5. Never commit secrets to GitHub.

## Scope restrictions

Do not implement expiration functionality, fixed-amount discounts, customer authentication, payment gateways, public admin registration, loyalty points, analytics, or other unrequested features.

## Quality and reporting

After relevant changes, run the available TypeScript, lint, and build checks. Fix errors before reporting completion. State which files changed, what checks actually ran and their results, and any remaining work. Never claim a check passed unless it ran successfully.
