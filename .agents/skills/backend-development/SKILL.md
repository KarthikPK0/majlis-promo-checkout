---
name: backend-development
description: Build and review secure, maintainable Next.js 14 backend APIs and services for the Majlis checkout project.
---

# Backend development

- Use Next.js 14 App Router Route Handlers for HTTP APIs. Keep route handlers focused on parsing, validation, orchestration, and response mapping.
- Organize reusable server-side business logic in `src/lib/services/`; put request schemas in `src/lib/validations/` and shared contracts in `src/types/` where appropriate.
- Use strict TypeScript and explicit request and response types. Never use `any` or trust client-supplied prices, totals, discounts, or authorization claims.
- Validate untrusted input with Zod before performing work. Return a consistent JSON response shape and deliberate HTTP status codes; do not expose stack traces or raw database errors.
- Keep business rules in a single service or database operation rather than duplicating them across routes.
- Test success, validation failures, authorization failures, database errors, and relevant concurrency behavior using the repository's established test setup.
- Document endpoint method, path, authentication, request, response, status codes, and error codes in `docs/API_CONTRACT.md`. Coordinate breaking or shared-contract changes with Google Antigravity.
- Stay within the assignment scope and backend ownership recorded in the root `AGENTS.md`.
