---
name: security-review
description: Review the Majlis checkout backend for authentication, authorization, data access, secrets, and redemption risks.
---

# Security review

- Trace authentication and authorization from every entry point to the database. Require server-side admin authorization for all admin operations; never treat editable user metadata as proof of privilege.
- Confirm Supabase service-role credentials and other secrets are used only in server-only modules and are never returned to clients, embedded in browser bundles, logged, or committed.
- Check that exposed tables have enabled, least-privilege Row Level Security policies and that grants do not bypass the intended access model.
- Validate all external input with Zod, constrain lengths and formats, and use parameterized database operations to prevent injection.
- Review every privileged database operation, RPC grant, and Route Handler for least privilege and an explicit authorization check.
- Verify promo usage is protected against concurrent requests by database transactions and constraints. Validation must not reserve or consume usage; only a successful order can consume it.
- Ensure client-supplied prices and totals are ignored and financial values are recalculated from trusted server-side data.
- Return safe, structured errors without raw database details, secrets, or stack traces. Review logs for accidental sensitive data.
- Report findings with affected file or operation, realistic impact, and a concrete fix. Verify fixes with relevant checks without claiming unrun tests.
