# Selector regression test register

Status: baseline register — 22 December 2026  
Owner: ACtoolKit selector implementation  
Execution policy: required for every selector/configuration change; record commit SHA, environment, result and evidence.

| ID | Area | Scenario | Expected result | Type | Status |
|---|---|---|---|---|---|
| SEL-001 | Entry | Open selector without room sizing | Single-split and multi-split journeys are available | UI | Not run |
| SEL-002 | Handoff | Room sizing to single-split | Required capacity and sizing context are preserved | Integration | Not run |
| SEL-003 | Handoff | Room sizing to multi-split | Every room, name and capacity is preserved | Integration | Not run |
| SEL-004 | State | Switch system type | Only incompatible equipment selections are reset | Integration | Not run |
| CAT-001 | Catalogue | Browse by system type | Correct products grouped by structured system type | Integration | Not run |
| CAT-002 | Catalogue | Switch indoor/outdoor role | Correct equipment role and products are displayed | UI | Not run |
| CAT-003 | Product detail | Open product | Related indoor/outdoor model pair appears near top when evidenced | UI | Not run |
| SS-001 | Single split | Select supported range | Only exact evidenced pairings are returned | Integration | Not run |
| SS-002 | Single split | Apply capacity requirement | Products below requirement are excluded; eligible larger products remain | Unit | Not run |
| SS-003 | Single split | Select each supported system type | Only evidenced pairings for that type are returned | Integration | Not run |
| SS-004 | Single split | Pairing evidence missing | Product is not recommended as a confirmed pairing | Unit | Not run |
| SS-005 | Single split | Distinct model suffix/generation | Suffixes remain distinct; no inferred generation pairing | Unit | Not run |
| MS-001 | Multi split | Select MXF | Only MXF-routed eligible indoor models appear | Integration | Not run |
| MS-002 | Multi split | Select MXM | Only MXM-routed eligible indoor models appear | Integration | Not run |
| MS-003 | Multi split | Select MWXM while under review | Route is visibly unavailable for confirmed configuration | UI | Not run |
| MS-004 | Multi split | Filter indoor style | Style filter does not lose or misclassify valid selections | Integration | Not run |
| MS-005 | Multi split | Assign rooms | Each room gets an eligible model meeting its own requirement | Integration | Not run |
| MS-006 | Multi split | Duplicate indoor model | Quantity and duplicate selections are preserved correctly | Unit | Not run |
| MS-007 | Multi split | Find outdoor candidate | Platform, exact SKU, port count and complete applicable rules are checked | Integration | Not run |
| MS-008 | Multi split | Individual connectability only | Must not be represented as full combination approval | Unit | Not run |
| MS-009 | Multi split | Missing combination/capacity evidence | Candidate is withheld or clearly marked pending technical validation | Unit | Not run |
| MS-010 | Multi split | Change platform | Invalid indoor/outdoor selections are cleared; room sizing remains | Integration | Not run |
| REV-001 | Review | Review completed system | Exact SKUs, quantities, room assignments and platform are preserved | Integration | Not run |
| REV-002 | Review | Outstanding conditions exist | Conditions and required technical checks remain visible | UI | Not run |
| DATA-001 | Data | Product has missing category | Not silently assigned a verified system type | Unit | Not run |
| DATA-002 | Data | Route contains unverified records | Unverified records are not selectable as approved | Unit | Not run |
| DATA-003 | Data | Database query fails | Error is visible and not presented as a normal empty result | Integration | Not run |
| DATA-004 | Data | Product identity verified, pairing unverified | Identity does not imply pairing approval | Unit | Not run |
| SEC-001 | Security | Unauthenticated selector read | Only intended public/verified data is exposed | Integration | Not run |
| SEC-002 | Security | Non-admin maintenance access | Admin-only functions remain protected | Integration | Not run |
| BUILD-001 | Build | Typecheck and production build | Both pass | CI | Not run |

## Execution record

For each run, append:
- Date/time and environment
- Branch and commit SHA
- Test IDs executed
- Pass/fail and observed output
- Database fixture/version or evidence reference
- Defect reference and retest commit

A build passing does not mark functional tests as passed. No test may be marked passed without execution evidence.


## Additional legacy ACR and catalogue scenarios

| ID | Area | Scenario | Expected result | Type | Status |
|---|---|---|---|---|---|
| ACR-001 | Room sizing | 5 m × 5 m × 2.4 m, no heat sources | 60 m³, 2,400 W, 2.40 kW | Unit | Not run |
| ACR-002 | Room sizing | Add 2 people, 1 printer, 1 computer, 1 coffee machine to ACR-001 | Additional load 1,250 W; total 3,650 W; 3.65 kW | Unit | Not run |
| ACR-003 | Validation | Missing/zero/negative dimension | No capacity result; actionable validation shown | Unit | Not run |
| ACR-004 | Validation | Non-numeric or negative heat-source quantity | Input rejected; must not silently become zero | Unit | Not run |
| ACR-005 | Precision | Capacity displayed to 2 decimal places | Internal numeric value remains unrounded for matching | Unit | Not run |
| ACR-006 | Scope | Single-split sizing with multiple saved rooms | Only the selected/served room is handed to single-split | Integration | Not run |
| ACR-007 | Scope | Multi-split sizing with multiple rooms | Each room remains separate; combined load is context only | Integration | Not run |
| ACR-008 | Caveat | Display sizing result | Preliminary guidance and engineer-verification caveat remain visible | UI | Not run |
| MS-011 | Legacy parity | Five indoor selections | Five slots can be selected and exact model/group mapping is retained | Integration | Not run |
| MS-012 | Legacy parity | Unknown indoor model code | No generated group code; configuration blocked with explanation | Unit | Not run |
| MS-013 | Legacy parity | Complete combination key has no outdoor match | No outdoor recommendation; technical-team escalation shown | Integration | Not run |
| MS-014 | Legacy parity | Outdoor candidate returned | Exact outdoor model, connection ports and nominal kW shown | Integration | Not run |
| MS-015 | Legacy parity | Correction ratio | Ratio equals total selected indoor nominal kW / outdoor nominal kW; informational unless a sourced platform threshold exists | Unit | Not run |
| MS-016 | Legacy parity | Any indoor marked not compatible | Entire configuration cannot proceed to quote/review as approved | Integration | Not run |
| MS-017 | Platform separation | Standard versus Eco | Only rules from selected platform/range are used | Unit | Not run |
| MS-018 | Platform separation | Daikin versus Midea lookup | No cross-manufacturer lookup contamination | Unit | Not run |
| TECH-001 | Technical data | Open exact single-split pairing | Required controls, pipe sizes/runs, electrical and refrigerant fields shown where evidenced | Integration | Not run |
| TECH-002 | Technical data | Missing technical field | Missing value is labelled unavailable; not inferred from another model | Unit | Not run |
| TECH-003 | Technical data | Installation orientation condition | Horizontal/vertical-only restriction remains visible in selection and review | Unit | Not run |
| TECH-004 | Accessories | Cassette configuration | Required panel/controller/accessory components are included where source says they are mandatory | Integration | Not run |
| TECH-005 | Product detail | Outdoor unit has multiple indoor relationships | Related models are shown with exact relationship scope and evidence status | UI | Not run |
| EVID-001 | Evidence | Legacy workbook row without current manufacturer confirmation | Candidate/legacy-only status; not a confirmed recommendation | Unit | Not run |
| EVID-002 | Evidence | Conflicting workbook sources | Conflict is recorded and recommendation blocked until adjudicated | Unit | Not run |
| EVID-003 | Evidence | Model identity verified but pairing not verified | Product may be visible in catalogue; configuration pairing remains blocked | Unit | Not run |

## Test data and expected ACR fixtures

| Fixture | Dimensions | Heat sources | Expected volume | Expected load |
|---|---|---|---:|---:|
| ACR-F01 | 5 × 5 × 2.4 m | None | 60 m³ | 2.40 kW |
| ACR-F02 | 5 × 5 × 2.4 m | 2 people, 1 printer, 1 computer, 1 coffee machine | 60 m³ | 3.65 kW |
| ACR-F03 | 4 × 3 × 2.5 m | 1 person | 30 m³ | 1.35 kW |

All additional scenarios remain **Not run** until automated or controlled manual execution produces evidence. Legacy parity tests must compare outputs against the workbook formulas and exact source rows, not screenshots alone.


## Stage 1 source and database execution record — 22 December 2026

These are audit-level data and database tests. They do not count as browser/UI integration tests.

| Test ID | Test performed | Result | Evidence / limitation |
|---|---|---|---|
| SRC-MS-001 | Compare all 1,177 extracted multi-split matrix rows with original source rows, columns BD:BI | PASS — 1,177/1,177 exact matches; zero mismatches | Original `AC_Quick_Selector_Controlled_Master_v1.xlsx`, Multi-Split Back Door. Validates extraction fidelity only, not manufacturer approval. |
| SRC-TTQ-001 | Rebuild verification key for every populated TTQ row using workbook dictionaries | PASS — 147/147 | Quad source label maps to the existing calculator dropdown label Double Twin and token `Qu`; no new token/rule. |
| SRC-TTQ-002 | Resolve all 147 source rows through first-match key behaviour and compare expected kit outputs | PASS — 147/147 against first matching row | 92 distinct keys, 43 duplicate keys; 55 later rows have different outputs but are shadowed by first-match XLOOKUP. Preserve this behaviour. |
| DB-SEC-001 | Anonymous role SELECT on product_models | PASS — 104 verified rows only | Read-only `SET ROLE anon` test. |
| DB-SEC-002 | Anonymous role call to get_release1_single_split_options('All', NULL) | PASS — 13 rows returned | Confirms public RPC callable; returned data requires public-surface review. |
| DB-SEC-003 | Ordinary authenticated role context on product_models | FAIL — 355 rows visible, including 228 unverified and 23 under_review | Authenticated SELECT policy uses `qual=true`; violates sales visibility requirement at database layer. |
| DB-SEC-004 | Ordinary authenticated role context on product_model_candidates / candidate_review_events | PASS — zero rows visible | Role context had no active admin profile. |
| DB-SEC-005 | Active product_admin role context on product_model_candidates | PASS — 709 rows visible | Rolled-back transaction using active product_admin profile; no writes performed. |
| DB-SEC-006 | Table RLS coverage and grants inventory | FINDING — RLS enabled on 35/35 reviewed tables; broad anon/authenticated DML grants found | Most tables have SELECT-only policies; broad grants should be reduced in a later controlled migration. |
| APP-CALL-001 | Static inventory of Supabase calls in App, selector and admin panels | PASS — caller list captured | Static inspection only; does not replace real browser/session integration test. |

### Remaining application regression execution

The existing 32+ scenario register is retained. The following remain **Not run** because the current repository has no functional test runner and the audit session has no authenticated browser test identities:
- end-to-end room sizing to selector handoff;
- single-split UI result comparison against exact pairing records;
- MXF/MXM/MWXM route interaction and full combination hard stops;
- TTQ calculator UI interaction in the running application;
- ordinary sales user versus product-admin browser session and admin write flows;
- product detail relationship ordering and accessory display.

A previous CI run passed TypeScript typecheck and production build. It is build evidence only. Do not mark UI or integration scenarios passed on that basis.
