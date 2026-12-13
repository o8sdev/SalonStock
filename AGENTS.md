# Petal engineering guide

Petal serves one salon company. Keep public signup, payments, appointments, subscriptions and tenant selection out of scope. Preserve the original single-salon code separately. Never deploy or touch production without explicit approval.

- Use Next.js App Router, strict TypeScript, Tailwind, accessible shadcn/ui components, Recharts and Supabase Auth/Postgres. Pin dependencies and version the lockfile. Keep secrets in server-only code.
- Read docs/requirements.md, docs/design.md and docs/acceptance.md before changing behavior. Record decisions, tests and remaining risks in docs/record.md.
- Validate untrusted requests on the server and enforce every privilege again in PostgreSQL. Use the employee session for data access. Never derive authority from editable metadata, client-side filters or unverified cookies. Scope both sides of transfers. Hide costs at the database boundary.
- Use versioned migrations, explicit grants, RLS, fixed function search paths, constrained numeric values and indexed foreign keys. Never write balances from application code. Post movements with a stable request UUID and lock rows in deterministic order. Keep history immutable. Archive entities.
- Prefer simple, typed components with labeled controls, visible focus, keyboard operation, readable errors, empty states and touch targets. Exercise mobile and desktop layouts.
- Run npm run check and npm run build. Run database tests only on disposable local data. Check replay, concurrent updates, denial paths and redaction when changing inventory or authorization. Never commit real data, passwords or generated credentials.
