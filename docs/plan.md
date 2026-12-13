# Delivery plan

| Phase | Deliverable | Verification before moving on |
| --- | --- | --- |
| 1 | Locked toolchain, session, private schema, admin bootstrap, recovery | Build, inspect sign-in, check authenticated and unprovisioned reads |
| 2 | Roles, overrides, staff invitation, branch membership, organization settings | Role matrix, branch isolation, self-escalation and deactivation checks |
| 3 | Product catalog, classifications, units, inventory and thresholds | Duplicate SKU, decimal, archive and cost visibility tests |
| 4 | Stock actions, paired transfers and audit | Replay, overdraft, concurrency, rollback, immutable history and unit lock tests |
| 5 | Dashboard, charts, CSV, filters and responsive flows | Verify scoped aggregates, CSV, mobile and desktop journeys |
| 6 | Regression, operational handoff and release review | Clean install, type checks, lint, tests, production build, recovery guide, document gaps |

Use isolated services. No deployment is part of this plan.
