# Product requirements

Petal helps staff at one beauty company answer three questions during a shift. What is available here? What needs replenishing? Who moved it? One catalog serves all locations. Company administrators manage access by invitation. The interface uses English, an initial currency of AZN and the Asia/Baku time zone.

## People and jobs
- A Super Admin configures the company, opens and archives branches, invites staff, assigns branch memberships, manages roles, overrides and deactivations, and reviews the full history.
- A Branch Manager monitors assigned locations, manages the shared catalog, sets thresholds, receives stock, transfers items, investigates discrepancies, checks value and exports reports.
- An Employee finds an item by name, SKU or barcode, records fractional receipts and use, and sees alerts in assigned branches.
- A Viewer inspects stock. Specific overrides can grant or revoke individual capabilities.

## Workflows
The dashboard shows current value, active products and locations, low and empty balances, branch values, recent events and frequent consumption. Branch filters scope the dashboard. Time filters scope historical metrics. Inventory supports branch, category, brand and status filters and CSV exchange. Product records include SKU, optional barcode, brand, category, unit, cost, description, photo, default threshold, status and timestamps. Search, sort, filter and paginate the catalog. Maintain units and categories independently.

Employees receive, consume, remove, return, adjust, write off damage or expiry and transfer stock. Require reasons for adjustments and write-offs. Every transfer creates two linked entries. All changes and administrative actions are attributable. Archived records preserve history. Mobile staff must be able to complete a stock entry with one hand.

## Scope
Private web application for a single company. No registration, multi-company features, billing, appointments or payments. Keep sample data in development only. No automatic migration of the separate SQLite product. Quantities are measured in a single inventory unit per SKU, including fractional use. No individual open-bottle ledger in this release.
