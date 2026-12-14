---
name: supabase-database
description: Design, migrate, secure, and test the Majlis project's Supabase PostgreSQL database and RPC operations.
---

# Supabase database

- Keep schema changes in ordered SQL files under `supabase/migrations/`; make migrations reviewable and safe to apply. Put only non-secret, clearly scoped development seed data in `supabase/seed.sql` when needed.
- Use PostgreSQL constraints, indexes, foreign keys, and appropriate column types to enforce data integrity in addition to application validation.
- Use Supabase Auth only for the requested admin use case. Do not add customer authentication or public admin registration.
- Enable Row Level Security on exposed tables. Write least-privilege policies and verify expected access for anonymous, authenticated, and privileged roles.
- Grant only the database permissions each role requires. Keep service-role credentials on the server and restrict privileged functions and tables.
- Use PostgreSQL RPC for operations that must be atomic. Promo redemption and order creation must be transactional and concurrency-safe; validation alone must never consume usage.
- Use parameterized queries or typed Supabase client operations. Never interpolate untrusted values into SQL.
- Test migrations, constraints, RLS policies, grants, RPC success and rollback behavior, and concurrent redemption where practical. Do not claim database checks that were not run.
- Keep database types and API contracts synchronized, and document externally visible changes in `docs/API_CONTRACT.md`.
