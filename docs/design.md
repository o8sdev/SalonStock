# Data and authorization design

## Boundaries
Next.js handles email and password sign-in, invitation and recovery with Supabase Auth. HTTP-only session cookies stay on the server side of the client API. Verify the user before serving data. Verify the profile, session and branch membership again in PostgreSQL. Deny unlinked or disabled identities. Keep public signup disabled in Auth. A one-time server operator command links the initial invited administrator. No shared password or seed credentials.

Use the signed-in user's Supabase client for all normal database work. Only server-side invitation and operator bootstrap require elevated credentials. Public RPC entry points run as the caller. Underlying tables and narrowly scoped privileged routines live in an unexposed schema. RLS filters reads. Explicit grants deny direct mutations. Privileged functions use a fixed search path, check authority before writing and log changes atomically.

## Entities
- Company singleton holds display name, ISO currency and IANA timezone. Profiles reference auth.users. Memberships join employees to branches. Permission overrides supplement role defaults.
- Branches contain name, address, contact and status. Categories and units belong to the shared catalog. Products reference both, have a case-insensitive unique SKU and an optional private photo. Cost records are isolated from general catalog reads.
- Each branch/product pair has one balance and a nullable minimum override. Missing pairs represent zero stock with the product default minimum. Low means positive and at or below the effective minimum. Zero is reported separately.
- Requests deduplicate actor and operation IDs. Immutable movements reference a branch, employee, product, signed delta, time, reason and optional paired transfer ID. Unit cost snapshots have independent financial read rules. Audit events reference an actor, action, time, record and optional branch. No monetary data in generic audit messages.

## Capabilities
Super Admin has all privileges. Manager receives inventory view, add, remove, transfer, catalog creation/edit/archive, financial view, audit view and report export. Employee receives view, add and remove. Viewer receives view. Overrides are explicit allow/deny. Company settings and Super Admin promotion are reserved for Super Admin. Delegated managers of users cannot grant more authority or wider scope than they hold, alter themselves or control administrators. Manage branches is a company-level administrative grant. Operational access remains assigned by branch. Financial access is independent of product metadata access.

## Posting protocol
Store quantities and money as bounded decimals. Preserve exact values in transport. Authorize each affected branch, require active entities, serialize conflicting balance writes in a consistent order, reject overdrafts and commit entries, cost snapshots, balances and audit in one transaction. A repeated request returns the original success or rejects a changed payload. CSV imports post receipts by SKU as a single validated batch. Archive instead of deleting. Block unit changes once quantities have been recorded.
