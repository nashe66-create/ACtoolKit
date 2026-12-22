# Stage 1 final validation record

Date: 22 December 2026  
Release branch: `feat/stage-2-secure-data-engine`  
Production Supabase project: `yeoakcafndmoqfqhevob`

## Decision

Stage 1 source-reconciliation and technical checks are complete to the defined evidence boundary. This is not a claim that every historical candidate is manufacturer-verified or quote-ready. Unsupported candidates remain explicitly blocked. The application release is subject to the live production acceptance test by the product owner after deployment.

## Completed evidence checks

| Check | Result | Boundary |
|---|---|---|
| Workbook extraction inventory | Complete | Source rows and workbook structure inventoried. |
| Multi-split source fidelity | PASS — 1,177/1,177 rows, zero mismatches | Confirms extraction matches the source workbook, not manufacturer approval. |
| TTQ key parity | PASS — 147/147 populated configurations | Preserves existing Quad → Double Twin / `Qu` token mapping. |
| TTQ first-match outputs | PASS — 147/147 | Existing XLOOKUP first-match behaviour and duplicate keys are retained; no deduplication or new rules. |
| Named single-split candidates | 289/289 dispositioned | 246 blocked pending manufacturer evidence; 15 historical-only held; 12 require canonical full-SKU normalisation; 7 generation/pairing conflicts blocked; 9 partial evidence rows held. None are silently promoted. |
| ACR room-sizing unit tests | PASS — 6/6 | Tests legacy formula, three reference fixtures, input validation and unrounded capacity matching. |
| TypeScript/Vite production build | PASS | GitHub Actions run 51091927784, build job. |
| Stage 2 PostgreSQL security contract | PASS in prior run 51091901661 | Disposable PostgreSQL 17 fixture; not a complete production Supabase clone. |
| Production RLS migration | Applied | Stage 2 sales/admin access rules and current-object browser DML grants applied to production; default privileges could not be changed by the migration role. |

## Corrections made during validation

- Added an executable room-sizing regression suite and extracted the production calculation into a shared pure function used by the UI and tests.
- The test exposed an incorrect expected value in the draft fixture: 2 people + 1 printer + 1 computer + 1 coffee machine adds **1,250 W**, not 1,050 W. The correct total for the 5 × 5 × 2.4 m room is **3,650 W / 3.65 kW**. The test and register have been corrected.
- The selector now accepts both `verified` and `approved` indoor products and defaults consistently to Single-split when opened without sizing context.

## Deliberate limitations / not represented as passed

- The 246 evidence-blocked single-split candidates remain excluded from confirmed sales selection. Evidence acquisition is an ongoing catalogue-data task, not a reason to fabricate compatibility.
- MXM has individual connectability data but no approved full-combination rules; it remains blocked from quote-ready outdoor selection. MWXM remains outside the confirmed selector scope.
- Workbook parity validates source extraction and legacy lookup behaviour. It does not independently establish manufacturer approval.
- Automated browser tests using real user sessions have not been run. Sales access is anonymous/public read-only; only administrators sign in. The product owner will perform the production acceptance test after deployment.
- Default privileges for future objects remain a separate owner-authorised database task because the migration runner lacks permission to alter them.

## Release acceptance

The automated build, ACR regression and PostgreSQL security contract must be green on the final release commit. After deployment, the product owner should validate the anonymous sales journey and signed-in administrator workflows in production. Record any defects before expanding manufacturer evidence or quote-ready scope.
