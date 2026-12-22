# Stage 1 Completion Gate — Evidence and Technical Audit

**Branch:** `feat/selector-architecture-audit-and-regression`  
**Environment:** read-only audit of Supabase project `yeoakcafndmoqfqhevob`  
**Date:** 22 December 2026  
**Status:** AUDIT BASELINE COMPLETE — CONDITIONAL STAGE 1 SIGN-OFF; NOT RELEASE APPROVED.

This document records verified audit findings and the outstanding evidence needed to complete Stage 1. It does not authorise schema changes, production data changes or deployment.

## 1. Product catalogue and evidence reconciliation

### 1.1 Workbook anomaly register
The 92 anomaly records in the April 2026 Price Book reconciliation have been classified. Historic code-generation differences are normalised to the current book; copied labels are distinguished from equipment identity; accessory and electrical fields are separate from indoor/outdoor pairing identity.

The FCAHG140H / RZAG140NV1 fuse discrepancy is resolved using the manufacturer value for the recorded single-phase outdoor model: 32A maximum fuse. The three FCAG controller/panel differences are treated as accessory-field mapping differences, not pairing conflicts.

**Important boundary:** this closes the 92 anomaly exercise only. It does not verify all catalogue candidates.

### 1.2 Named single-split candidates
The full evidence workbook contains 289 candidate rows. Current evidence-closure distribution:

| Evidence closure | Rows |
|---|---:|
| Manufacturer evidence still required | 246 |
| Historical family evidence only; current candidate codes unverified | 15 |
| Pairing evidence found; canonical full SKU still to normalise | 12 |
| Generation conflict; correct indoor/outdoor mapping required | 7 |
| Partial route-specific pairing evidence | 3 |
| Partial Stylish CB 20/25/35 evidence only | 3 |
| Pairing evidence found; full SKU suffix normalisation required | 3 |
| **Total** | **289** |

The candidate workbook distinguishes identity evidence from pairing evidence. These must remain independent decisions. Candidate capacity values are not manufacturer-confirmed simply because they appear in the source workbook.

Known decisions include:
- Sensira FTXF-F/RXF-F and FTXF-F/RXF-D9 have supporting pairing evidence for the documented capacities; do not accept FTXF-J/RXF-J as a pair where the manufacturer table specifies FTXF-F indoor with RXF-J outdoor.
- Comfora FTXP-N/RXP-N9 has supporting pairing evidence for the listed classes; candidate 2027 P-generation codes remain unverified.
- Stylish evidence supports FTXA-CB/RXA-A8 black 20/25/35 only; other finishes/capacities remain open.
- Perfera A-generation standard RXM evidence supports only the listed classes in its table; RZAG long-pipe routes are separate evidence paths.
- Historical Emura evidence does not establish the current candidate AB9/AS9/AW9 SKUs.
- Ururu Sarara FTXZ-N/RXZ-N has pairing evidence for listed classes, but shortened candidate codes still need canonical full-SKU mapping.

**Gate:** do not claim product catalogue reconciliation complete until all candidate rows have a disposition: verified current code, superseded/alias, rejected, or evidence required, with evidence provenance and exact pairing decision where relevant. The 246 evidence-required rows are a material open item.

## 2. Multi-split and TTQ validation

### 2.1 Workbook baseline
The extraction workbook contains:
- 1,177 multi-split matrix rows;
- 92 multi-split indoor rows;
- 28 multi-split outdoor rows;
- 147 populated TTQ configuration rows plus the header (148 worksheet rows in the extraction sheet).

The legacy multi-split workbook is not one flat matrix: it includes separate indoor eligibility, outdoor capacity/port, platform, Standard/Eco and combination lookup blocks. Route and model identity must be preserved.

### 2.2 Live database snapshot
Read-only Supabase counts:

| Dataset | Total | Verified/approved |
|---|---:|---:|
| product_models | 355 | 104 |
| product_relationships | 13 | 13 |
| multi_split_platform_routes | 3 | 2 |
| multi_split_outdoor_models | 16 | 13 |
| multi_split_indoor_sku_routes | 85 | 78 |
| multi_split_indoor_outdoor_compatibility | 347 | 347 |
| product_compatibility_groups | 67 | 64 |

MXF currently has 12 SKU routes, 12 connectability rows and 9 operational-confirmed combination rules. MXM has 69 SKU routes, 335 connectability rows and no approved full-combination rules. MWXM has 4 SKU routes and remains under review. Individual connectability is not full-combination approval.

Live route counts confirm: MXF 4 outdoor / 12 SKU routes / 12 connectability rows / 9 operational-confirmed combination rules; MXM 9 outdoor / 69 SKU routes / 335 connectability rows / 0 full-combination rules; MWXM 3 outdoor / 4 SKU routes / 0 connectability rows and route status under_review. The UI currently offers MXF and MXM only.\n\nThe route-separated test register identifies unresolved controls:
- prevent cross-route fallback;
- preserve exact per-model eligibility flags;
- model FVXM's “A9 condensing units only” restriction explicitly;
- do not infer eligibility from family prefixes;
- do not treat capacity concatenation as proof of a manufacturer-approved combination;
- unsupported selections must hard-stop, not return a closest-match quote.

### 2.3 TTQ parity
The TTQ calculator uses concatenated verification strings and XLOOKUP first-match behaviour. It returns indoor, CU, refnet, refnet quantity, fascia and controller outputs. User decision is to preserve workbook logic exactly, including duplicate-key first-match behaviour. No additional checks or inferred approvals may be introduced.

There are 147 populated TTQ Back Door records, 92 distinct verification keys and 43 duplicate verification keys (55 excess rows across those duplicated keys). This is a parity limitation to preserve and document, not an invitation to redesign the lookup.

**Gate:** complete row-level parity checks for all 1,177 matrix rows and all 148 TTQ configurations; demonstrate expected output for each supported input and ensure no route contamination. Existing comparison register contains eight scenarios, but several are not yet recalculated in both legacy and current selector.

## 3. Database, RPC and security trace

### 3.1 Migrations
The live project reports 29 migrations from initial catalogue schema through selector, multi-split, compatibility identity, MXF combination rules and room-sizing capacity filter. The migration list has been captured in the audit record. The migration history is present in Supabase; migration-file-to-live-object parity still needs a complete comparison.

### 3.2 Single-split RPC
`public.get_release1_single_split_options(p_range text, p_capacity_kw numeric)` is:
- SQL, STABLE, SECURITY DEFINER;
- owned by postgres;
- pinned to `search_path=public, pg_temp`;
- executable by anon and authenticated;
- limited in its SQL body to verified/approved Sensira and Comfora indoor/outdoor models, confirmed verified/approved relationships, Wall Mounted indoor category and Outdoor Units outdoor category;
- filters capacity using indoor nominal cooling capacity.

Risks/gaps to document and test:
- authenticated RLS policies on product models, relationships and attributes currently use `qual=true`, exposing all rows to authenticated users at table level; this conflicts with a simple assumption that all authenticated users see only verified/approved catalogue data.
- the SECURITY DEFINER function has an explicit search_path and explicit source-status filters, which are positive controls; however its broad anon execute grant and data returned should be tested under anon and authenticated roles.
- lateral attribute/identifier subqueries use `LIMIT 1` without deterministic ordering, so duplicate values/aliases could yield nondeterministic selection.
- the RPC only includes Sensira and Comfora, and only Wall Mounted indoor / Outdoor Units categories. It is not a general single-split engine.\n- information_schema.role_table_grants reports broad table privileges for anon/authenticated on several catalogue tables, including INSERT/UPDATE/DELETE; RLS currently has no anon write policies on those tables, but the grants should be narrowed as a defence-in-depth task in a later approved migration. Do not change grants during Stage 1.
- verify exact RLS and grants for every table used by catalogue, document and admin panels, not only selector tables.

### 3.3 Multi-split RLS
Public SELECT policies are restricted to verified/approved routes, outdoor models, SKU routes and compatibility rows. Combination rules have two duplicate public SELECT policies with the same active status predicate and duplicate admin ALL policies. This is redundant policy configuration; do not remove during Stage 1.

Product admins/system admins have admin policies through active user_profiles role checks. Verify table grants as well as RLS policies and test actual role contexts.

**Gate:** complete table-by-table policy/grant matrix, function inventory, caller inventory and anon/authenticated/product-admin test evidence. No security changes in Stage 1.

## 4. End-to-end selector behaviour specification

Required journey:
1. User selects system type / route.
2. Room calculator supplies preliminary per-room load; single-split passes one served room, multi-split preserves each room independently.
3. Selector filters by manufacturer, system type, platform route and equipment role before model lookup.
4. Indoor model eligibility is exact-SKU and route-specific.
5. Multi-split selection checks indoor count, ports, exact combination key and approved full-combination rule; individual connectability alone is insufficient.
6. Outdoor result must be exact and quote-eligible; unsupported/unknown combinations hard-stop with a clear reason.
7. Product catalogue is organised by system type first, then equipment role (indoor, outdoor, pairing, panel, controller, accessory).
8. Product detail displays related indoor/outdoor models at the top when supported by verified relationships, then technical attributes, documents and accessories.
9. Sales users see verified/approved catalogue data; product administrators retain review access.

Observed code gaps:
- RoomCalculator uses legacy 40 W/m³ plus 150 W/person, 250 W/printer, 200 W/computer and 500 W/coffee machine. It silently coerces invalid/negative heat-source inputs to zero rather than rejecting them.
- RoomCalculator defaults to Single-split; SystemSelectorPanel has its own state and may default to Multi-split when no sizing context is passed. This can create inconsistent system state.
- current SystemSelectorPanel includes MXF and MXM route labels, but no MWXM option in the route choices.
- MXF has full combination rules; MXM has individual connectability only and must not be represented as full-combination approved.
- current App catalogue system type may fall back to model-code prefix inference where category data is absent; this must be replaced by explicit structured classification for canonical catalogue records.
- product detail and catalogue UX still require the agreed system-type-first / related-pair-first redesign.

## 5. Regression baseline

Package scripts include `typecheck` and `build` (`tsc -b && vite build`). No test runner is declared in package.json. Therefore, an executable functional regression suite is not currently established.

The existing selector test register contains eight comparison scenarios. Only cached examples exist for some scenarios; several positive controls have not been recalculated in both legacy and current selector. The wider regression register contains 32 scenarios, but actual pass/fail evidence is not yet recorded.\n\nA GitHub Actions run for commit `51555d645e5dab7e59142d50cbc919bd33d99e2b` completed successfully: Typecheck and production build both passed. This is build evidence only, not functional regression evidence. The audit documentation commit has no CI run because the workflow is configured for application changes, and no app code was changed in this audit.

**Gate:** create executable tests for calculation validation, exact code matching, route isolation, single-split pairing, multi-split full combinations, TTQ workbook parity, role visibility, evidence status and product detail relationships. Run typecheck/build and record outputs. Do not deploy.

## 6. Stage 1 sign-off decision

**NOT SIGNED OFF.** The following are blocking:
1. 246 named single-split candidate rows still require manufacturer evidence or a justified rejection/supersession disposition.
2. Multi-split row-level parity across the 1,177 matrix rows is not yet demonstrated.
3. TTQ row-level parity across all 148 configurations is not yet demonstrated.
4. Table-by-table RLS/grant and caller tests remain incomplete.
5. Current functional regression tests have not been executed; package has no test runner.
6. The selector behaviour specification and actual implementation gap list need final approval.

No production schema/data changes or deployment are authorised by this audit. Stage 2 should begin only after these gates are closed or explicitly accepted as bounded exceptions by the product owner.


---

## 7. 22 December 2026 validation pass — measured results

### 7.1 Candidate disposition completed as a safe sales-data decision

All 289 rows in `Daikin_Named_Single_Split_Full_Evidence_Decisions_2026-12-21.xlsx` have now been assigned a disposition in the working Stage 1 validation register.

- 246 rows marked **BLOCKED — manufacturer evidence absent** and **not selectable by sales**.
- 15 rows marked **HOLD — historical evidence is insufficient for current SKU**.
- 12 rows marked **CONDITIONAL — canonical full SKU normalisation required**.
- 7 rows marked **BLOCKED — generation/pairing conflict**.
- 9 rows marked **HOLD — partial manufacturer evidence / affected variant or route not selectable**.

This is a final *disposition*, not a claim that 246 products have been manufacturer-verified. They remain candidates only and must not be promoted to the approved product catalogue. This is the correct safe outcome where the supplied evidence is insufficient.

### 7.2 Multi-split matrix row-level source validation

A direct row-by-row comparison was performed for all 1,177 rows in the extraction sheet `MultiSplit Matrix` against the original `Multi-Split Back Door` source sheet:

- extraction columns C:H were compared with original source columns BD:BI at the exact source row recorded in column B;
- **1,177 PASS; 0 mismatches**.

This establishes that the 1,177 matrix records were transcribed faithfully from the supplied workbook. It does **not** independently establish manufacturer approval or prove that each record is quote-ready. That separate evidence status remains governed by the route and combination rules.

### 7.3 TTQ 147-row key and output parity

All 147 populated TTQ configuration rows were evaluated against the workbook's own lookup dictionaries and verification keys.

- 147/147 generated keys match the stored verification string when the source value **Quad** is mapped to the calculator's existing **Double Twin** dropdown label and its existing `Qu` token.
- 147/147 rows resolve to the expected first matching kit output (indoor, CU, refnet, refnet quantity, fascia and controller).
- 92 distinct verification keys; 43 keys are duplicated.
- 55 later duplicate rows have output differences from the first matching row. The workbook's default XLOOKUP returns the first match. This behaviour is preserved exactly; no deduplication, new key or additional validation is introduced.

The Quad distinction is important: the Back Door data labels 37 rows as `Quad`, while the calculator's lookup dictionary calls the same selector choice `Double Twin` and encodes it as `Qu`. This is a naming/token mapping, not a new configuration rule.

### 7.4 Live database role and RLS tests

All 35 public tables reviewed have RLS enabled. FORCE ROW LEVEL SECURITY is false on the reviewed tables.

Read-only role simulations returned:

| Test | Result |
|---|---|
| `SET ROLE anon`: `product_models` by source status | 104 verified rows only — PASS |
| `SET ROLE anon`: `get_release1_single_split_options('All', NULL)` | 13 rows returned — callable anonymously |
| `SET ROLE authenticated`: `product_models` by source status | 104 verified, 23 under_review, 228 unverified — FAIL against the intended sales visibility rule |
| Authenticated product relationship policy | `qual=true` — authenticated users can read all relationship rows at table level |
| Multi-split combination rule policies | Two duplicate public SELECT policies and two duplicate admin ALL policies |

The authenticated read policies on `product_models`, `product_relationships` and `product_attribute_values` use `qual=true`. Although `App.tsx` filters its initial catalogue query to verified/approved products, this is a client query filter and not a database security boundary. A direct authenticated table query can see the unverified and under-review rows.

Broad anon/authenticated table grants were also found on many tables, including DML privileges. Most write paths have no permissive RLS write policy for anon, but least-privilege grants should still be corrected. No grants, policies, schema or production data were changed in this audit.

### 7.5 Application caller trace

Static caller inspection confirms:
- `App.tsx` loads the sales catalogue with `source_status IN ('verified','approved')`;
- `App.tsx` calls `get_release1_single_split_options` for single-split options;
- `SystemSelectorPanel.tsx` queries platform routes, outdoor models, indoor SKU routes, connectability and combination rules directly;
- `SystemSelectorPanel.tsx` filters route indoor products to verified/approved SKU routes and combination rules to operational-confirmed/manufacturer-approved;
- admin visibility is also gated in the UI using `user_profiles.role`, but database policies must enforce the same boundary independently.

A live signed-in ordinary-sales-user versus product-admin browser session test was not possible with the available audit credentials. The SQL role simulation proves the broad authenticated policy behaviour, but does not replace a test with real user JWTs.

### 7.6 Current Stage 1 gate decision

The workbook evidence tasks now have measured results:
- candidate rows: all 289 have a safe disposition; 246 remain excluded pending evidence;
- multi-split matrix source parity: 1,177/1,177;
- TTQ key/output parity model: 147/147 with the existing Quad-to-Double-Twin token mapping and first-match behaviour.

**Stage 1 remains NOT SIGNED OFF** for two explicit reasons:
1. The authenticated RLS exposure is a confirmed security defect against the sales visibility requirement. It requires a controlled migration and role-specific integration tests in Stage 2; it must not be silently accepted.
2. Full live application-caller testing with real sales/admin JWTs and end-to-end functional regression execution has not been performed. Existing build/typecheck evidence is not a substitute.

No production data, schema, grants, RLS policies or deployment were changed during this validation pass. The working row-level evidence and validation register is retained as a separate workbook artifact in the conversation.


### 7.7 Expanded application-table caller and admin-role test

Static caller inventory across the inspected React components:

| Component | Tables / RPCs called |
|---|---|
| App.tsx | user_profiles, product_models, manufacturers, product_relationships, product_attribute_values, product_media, product_model_documents, product_model_candidates |
| SystemSelectorPanel.tsx | multi_split_platform_routes, multi_split_outdoor_models, multi_split_indoor_outdoor_compatibility, multi_split_indoor_sku_routes, multi_split_combination_rules, get_release1_single_split_options |
| DataReviewPanel.tsx | product_model_candidates, candidate_review_evidence, candidate_review_events, user_profiles |
| EvidenceManagementPanel.tsx | user_profiles, documents, product_attribute_values, product_attribute_evidence |
| ModelCompatibilityAdminPanel.tsx | product_models, product_compatibility_groups, product_model_compatibility_members, user_profiles, product_compatibility_evidence, product_model_replacements |

A product-admin role-context test was run inside a rolled-back transaction using the active product_admin profile:
- product_model_candidates visible: 709;
- candidate_review_events visible: 0 (no visible rows in this table at present);
- unverified product_models visible: 228.

This confirms that the product-admin role policy exposes the candidate review dataset as intended. It also confirms that the product-admin context sees unverified product models. The ordinary authenticated role still sees the same unverified models because the base authenticated product-model SELECT policy is unconditional.

The database contains one active product_admin profile and no active sales-role profile. Therefore, a true named sales-user JWT session could not be tested from existing profiles. The plain authenticated database role test establishes the broad policy exposure but not the complete client session lifecycle.

### 7.8 Grants and policy interpretation

The grant inventory shows broad table-level privileges to anon/authenticated on many tables, including INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER. RLS is enabled on all 35 reviewed public tables, but FORCE RLS is false. The policies for most tables are SELECT-only; on those tables the broad write grants are constrained by the absence of permissive write policies. This is still a least-privilege defect and a future policy-change hazard.

For admin-owned tables, explicit authenticated ALL policies check for an active product_admin or system_admin profile. The role-context test confirms the candidate table is visible to product_admin. It does not prove all write operations, because no writes were attempted and no writes are necessary for this audit.

### 7.9 Revised gate assessment

The four specific outstanding tasks requested for this pass now have recorded dispositions/results:

1. **246 single-split candidates:** all 246 have a final safe disposition — blocked and excluded from the sales selector pending manufacturer evidence. The remaining 43 candidates also have explicit hold/conditional/block dispositions; none is silently promoted.
2. **1,177 multi-split matrix rows:** exact source-row comparison passed 1,177/1,177 with zero extraction mismatches. This is workbook parity, not manufacturer approval.
3. **TTQ:** 147/147 source rows produce the stored verification key and expected first-match kit output when the legacy Quad-to-Double-Twin mapping is respected. 43 duplicate keys and 55 later rows with different outputs remain intentionally first-match shadowed.
4. **Database/RLS/callers:** all 35 public tables have RLS enabled; grants and policy expressions inventoried; anon and authenticated role tests executed; product_admin context tested; application table/RPC callers statically inventoried. Confirmed defect: unconditional authenticated read policies expose under_review/unverified product models, relationships and attributes. A true sales JWT test is unavailable because there is no active sales profile.

**Stage 1 can now close as an audit and architecture baseline only if the product owner accepts the confirmed RLS defect as a mandatory Stage 2 remediation and accepts that manufacturer-unverified candidates remain excluded.** It must not be described as production-ready or release-approved. The defect is recorded for Stage 2; no production changes were made here.


## 8. Stage 1 audit closure

The Stage 1 audit deliverables are now recorded with measured evidence:

- all 289 named single-split candidate rows have a safe disposition; 246 are blocked and excluded from sales selection pending manufacturer evidence;
- all 1,177 extracted multi-split matrix rows match their original workbook source rows exactly;
- all 147 TTQ configuration rows generate the workbook verification key and expected first-match kit output, including the legacy Quad → Double Twin / `Qu` token mapping;
- database grants, RLS policies, function security attributes and application table/RPC callers have been inventoried;
- anon, ordinary authenticated and active product_admin role contexts have been tested using read-only or rolled-back SQL;
- regression evidence and remaining UI/integration test limitations are recorded in `SELECTOR_REGRESSION_TEST_REGISTER.md`.

**Stage 1 audit status: closed as an architecture and evidence baseline, with explicit exceptions carried forward.**

This is not a production-readiness or release approval. The confirmed authenticated RLS exposure, broad table grants, missing real sales-user JWT/browser tests and unexecuted end-to-end UI regression cases are mandatory Stage 2 / release gates. Stage 2 must address them before sales visibility or selector release is considered safe. The 246 evidence-blocked candidates remain excluded until manufacturer evidence is obtained.

No production data, schema, grants, RLS policies or deployed application code were changed during Stage 1.
