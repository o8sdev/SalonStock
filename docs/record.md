# Implementation record

## Phase 1
The original SQLite app stays separate. This repository uses Supabase Auth, PostgREST RPCs and PostgreSQL. Identity is verified with getUser and an active profile tied to a live Auth session. Server-only cookies carry the session. Invite and recovery tokens are URL fragments consumed only on form submission. No real invitation, production database or deployment was used.

Type check, lint, template tests and optimized Next build passed. In an isolated PostgreSQL 16.12 instance with Supabase Auth 2.199.0, PostgREST 16.8 and loopback SMTP capture, verified initial invite, link verification and replay rejection, password creation, login, bootstrap lock, anonymous denial and signup disabled. The local test build uses mmap for the PostgreSQL shared-memory header and POSIX semaphores due to host restrictions. Deployment target uses standard Supabase PostgreSQL. CLI security advisors returned no warnings. Migrations are authored with the CLI and replayed directly on the isolated database without Docker.

## Phase 2
Added employee and branch administration, company settings, scoped team reads and role overrides. Only Super Admin can grant administrative roles. Delegated user managers may manage employees and viewers within their own capability and branch ceiling. A profile cutoff invalidates earlier sessions even after reactivation. Verified three database suites covering role defaults, anonymous and unlinked identities, unauthorized edits, delegated access and old sessions. Type checks, lint, tests, build and advisors passed.

## Phase 3
Catalog and inventory reads operate under RLS. Product photos are compressed JPEGs held in a separate private table. Costs and quantities use numeric(16,4) and travel as strings. Only employees with financial access can set prices. Products created without this access start at zero cost. A missing balance reads as zero. Verified duplicate SKU rejection, precise decimals, redaction, branch thresholds, product status changes, denied direct balance writes and revoked inventory visibility. Five database tests, static checks, build and advisors passed.
