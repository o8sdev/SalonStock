# Implementation record

## Phase 1
The original SQLite app stays separate. This repository uses Supabase Auth, PostgREST RPCs and PostgreSQL. Identity is verified with getUser and an active profile tied to a live Auth session. Server-only cookies carry the session. Invite and recovery tokens are URL fragments consumed only on form submission. No real invitation, production database or deployment was used.

Type check, lint, template tests and optimized Next build passed. In an isolated PostgreSQL 16.12 instance with Supabase Auth 2.199.0, PostgREST 16.8 and loopback SMTP capture, verified initial invite, link verification and replay rejection, password creation, login, bootstrap lock, anonymous denial and signup disabled. The local test build uses mmap for the PostgreSQL shared-memory header and POSIX semaphores due to host restrictions. Deployment target uses standard Supabase PostgreSQL. CLI security advisors returned no warnings. Migrations are authored with the CLI and replayed directly on the isolated database without Docker.

## Phase 2
Added employee and branch administration, company settings, scoped team reads and role overrides. Only Super Admin can grant administrative roles. Delegated user managers may manage employees and viewers within their own capability and branch ceiling. A profile cutoff invalidates earlier sessions even after reactivation. Verified three database suites covering role defaults, anonymous and unlinked identities, unauthorized edits, delegated access and old sessions. Type checks, lint, tests, build and advisors passed.

## Phase 3
Catalog and inventory reads operate under RLS. Product photos are compressed JPEGs held in a separate private table. Costs and quantities use numeric(16,4) and travel as strings. Only employees with financial access can set prices. Products created without this access start at zero cost. A missing balance reads as zero. Verified duplicate SKU rejection, precise decimals, redaction, branch thresholds, product status changes, denied direct balance writes and revoked inventory visibility. Five database tests, static checks, build and advisors passed.

## Phase 4
All quantity changes pass through one transaction routine. Lock order is consistent across both transfer legs. A note is required for removal, adjustments, damage and expiry. An adjustment adds or subtracts a delta. Each movement snapshots product, unit, employee and acquisition cost. Replays use the submitting employee and a request UUID. Verified all movement types, historical cost and unit protection, immutability, cross-branch denial and partial views. Parallel tests used independent PostgreSQL connections. Eight duplicate receipts credited once, one of two competing debits succeeded, ten opposing transfers retained the total. Eight database tests and all build checks passed.

## Phase 5
Dashboard values and activity come from SQL under RLS. Date filters affect movement feeds and consumption ranking. Alerts count product and active branch pairs, while Products counts distinct active SKUs. Import is a receipt batch, export is a filtered inventory snapshot. A failed line leaves the entire batch untouched.

Dashboard and import SQL checks, CSV unit tests and production build passed. Verified password recovery, login, transfers, receipts and mobile navigation in the browser. An invitation test caught a collision between membership checkboxes and the manage-branches permission field. Corrected it and verified a viewer accepts an email invitation, sees a single branch, receives a live grant to a second location, exports redacted CSV and loses access on deactivation. The suite of 24 database checks also passed on standard PostgreSQL 17.12 with the official Auth migrations.
