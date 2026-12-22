# Stage 1 reconciliation addendum

**Branch:** `feat/selector-architecture-audit-and-regression`  
**Decision baseline:** user confirmed 22 December 2026  
**Scope:** source reconciliation, data model, selector and security audit. No production data or schema changes.

## User decisions

1. Conflicts: prefer the most recent manufacturer-supported value.
2. TTQ: retain Twin, Triple and Quad scope.
3. Access: sales users see verified/approved data; product administrators can inspect review data.

## 1. Workbook conflict and anomaly disposition

Source: `ACtoolKit_Full_Workbook_Extraction_and_Audit.xlsx`.

- 47 cross-source conflicts.
- 92 workbook anomalies.
- Each conflict is a model/pair key with source row references and field-level differing populated values.
- Each anomaly records sheet, row, workbook label, component codes/difference and review note.

### Disposition policy

Apply the user's preferred-source rule in this order:

1. Exact, current manufacturer document or manufacturer technical selection tool for the same full model code, market and revision.
2. Newer manufacturer document for the same market and exact product generation.
3. Older manufacturer document, where no newer source supersedes it.
4. Controlled legacy workbook only as operational/history evidence, never as manufacturer proof.
5. Where no manufacturer-supported value resolves the conflict, preserve both source values and mark **blocked / manufacturer evidence required**.

Do not use recency alone to prefer one internal workbook sheet over another. A newer workbook timestamp is not proof of a newer manufacturer specification.

### Known conflict families requiring evidence

- Daikin FAA/RZAG control variants: Raw Data versus Wall Mounts controller and alternate-control values.
- Midea cassette pairs: cable size, remote controller and Wi-Fi adapter differences.
- Daikin cassette/FUA: controller and panel differences.
- Daikin FNA: controller and fuse differences.
- Daikin FDA: gas pipe size differences.
- FCAG140B/RZAG140NV1: 16A versus 32A fuse value.

**Status:** all 47 conflict records and 92 anomaly records are enumerated in the source audit workbook. Their final field-level preferred values have not yet been proven by manufacturer evidence. They remain open; no conflicting value is silently promoted.

## 2. Daikin named single-split candidates

Source: `Daikin_Named_Single_Split_Full_Evidence_Decisions_2026-12-21.xlsx`, sheet `Candidate Reconciliation`.

- 289 candidate rows.
- 246: manufacturer evidence still required.
- 15: historical family evidence only; current candidate codes unverified.
- 12: pairing evidence found; canonical full SKU still to normalise.
- 7: generation mapping conflict.
- 3: partial pairing evidence; route-specific checks remain.
- 3: partial pairing evidence; only Stylish CB 20/25/35 established.
- 3: pairing evidence found; full SKU suffix normalisation required.

Identity, pairing and capacity decisions remain separate. Do not equate a range/family match with an exact SKU match, and do not equate an exact indoor/outdoor pairing with approval of unrelated capacities or finishes.

### Evidence conclusions already established in the candidate review

- Sensira FTXF-F/RXF-F is supported for documented 20–50 classes; 60/71 evidence in the review relies on the October 2025 Price Book and needs current-generation confirmation for current sale.
- Sensira FTXF-F/RXF-D9 is a separate supported route.
- The candidate FTXF-J/RXF-J pairing must not be accepted as stated: the reviewed Daikin table maps FTXF-F indoor with RXF-J outdoor for documented 20–42 classes. 50/60/71 requires separate evidence.
- Comfora FTXP-N/RXP-N9 is supported for listed classes; full suffix normalisation remains.
- Stylish evidence currently establishes FTXA-CB/RXA-A8 black 20/25/35 only.
- Perfera A-generation standard RXM pairing supports 25/35/50; remaining capacities and RZAG long-pipe combinations need dedicated evidence.
- Emura candidate AB9/AS9/AW9 is not established by the historical MW/MS source.
- Ururu Sarara FTXZ-N/RXZ-N is supported for 25/35/50; candidate abbreviated codes need canonical full SKU mapping.

**Canonical record mapping is not complete.** It requires a deterministic join of each candidate's exact indoor and outdoor codes to live `product_models.id`, then a separate exact `product_relationships` record or evidence-backed pairing decision. No candidate should be auto-created or promoted merely from a prefix or capacity match.

## 3. Multi-split back-door partition

The route-separated rebuild defines the platform boundary:

- FTXF Sensira indoor models route to MXF.
- Other eligible Daikin indoor families route to MXM only where exact route and model evidence exists.
- No MWXM / Multi+ route is in the current selector scope.
- Standard/Eco is a catalogue/display classification, not a compatibility route.
- Manufacturer, platform, indoor family, exact model suffix, capacity class, outdoor model, port count and full combination are independent dimensions.

Current live data previously audited:
- MXF has 12 SKU route records and 9 operationally confirmed combination rules.
- MXM has 69 SKU route records and 335 individual connectability records, but zero approved full-combination rules.
- MWXM has 4 SKU route records and remains under review, outside current selector scope.

The legacy `Multi-Split Back Door` is a multi-block sheet, not a single flat matrix. Do not flatten away its Standard/Eco and manufacturer boundaries. A connectability dot/row does not prove a complete indoor combination is valid.

## 4. TTQ audit

Source extraction: 148 TTQ configuration rows from `TTQ Back Door`.

All 148 rows have values in the extracted core dimensions. The configuration data includes both Daikin and Midea, Twin/Triple/Quad and several system types. The source columns include manufacturer, TTQ type, system type, duty, indoor model, condensing unit, refnet, refnet quantity, fascia, controller and generated lookup strings.

The selector must preserve all three TTQ sizes. Validation must check:
- exact manufacturer and indoor SKU;
- exact system type and duty;
- condensing unit pairing;
- refnet SKU and quantity;
- fascia/controller applicability;
- no cross-manufacturer or cross-system-type match;
- complete kit output and no ambiguous duplicate key.

**Status:** structure and extracted row coverage inspected; row-by-row formula result and manufacturer validation remain open. The 148 legacy rows are not automatically manufacturer-approved.

## 5. Migrations, RPC and access review

Reviewed migration set includes candidate review workflow, multi-split configuration and admin access, document RLS recursion fix, attribute evidence, SKU routes, outdoor port count, compatibility identities, Daikin identity population, MXF connectability and MXF combination rules.

Important design observations:
- `multi_split_approved_combinations` has explicit source and compatibility status, but it is a distinct table from `multi_split_combination_rules`; the selector currently reads the latter. Avoid two competing sources of truth without a documented precedence.
- Compatibility identity migration creates groups from route/model-family/capacity data and adds a candidate FTXF20J record. These identity groups must not be mistaken for exact complete-system approval.
- MXF combination-rule migration explicitly records operational confirmation and flags manufacturer complete-system approval as false. Preserve that distinction.
- Current `SystemSelectorPanel` queries routes, outdoor models, connectability, SKU routes and combination rules separately. It uses route-specific rule matching for MXF; MXM currently has no approved complete-combination rule set.
- Current `get_release1_single_split_options` caller is in `SystemSelectorPanel.tsx`; it is used for single-split options. The RPC implementation and every dependency still require a complete migration/caller trace before schema redesign.

### Live RLS findings

- Authenticated unrestricted SELECT policies exist on `product_models` and `product_relationships`, contrary to the agreed sales-user evidence boundary.
- Similar broad authenticated SELECT policies exist on product attributes, categories, families, identifiers, documents, media, model-document links, evidence records, import batches/rows, compatibility rules and SBS items.
- Candidate review tables and workbook source rows have product-admin role checks.
- Multi-split combination rules have duplicate public SELECT policies with the same active-rule predicate.
- Verified/approved public read policies exist on many evidence and compatibility tables, but broad authenticated policies can make the narrower public predicates ineffective for signed-in sales users.

**Required correction in Stage 2:** distinguish sales-user read access from product-admin review access, audit RPC SECURITY DEFINER/INVOKER behaviour and grants, and remove duplicate policies only after caller and role requirements are verified. No policy has been changed in this Stage 1 audit.

## 6. Stage 1 exit assessment

| Gate | Status |
|---|---|
| Complete workbook inventory and source trace | Partially complete |
| 47 conflict dispositions supported by preferred evidence | Open |
| 92 anomaly dispositions | Open |
| 289 candidates mapped to canonical product IDs and exact pairings | Open |
| Multi-split platform/range/Standard-Eco partition | Design established; row-level source validation open |
| TTQ Twin/Triple/Quad audit | Structure inspected; row-level formula and evidence validation open |
| Full migration/RPC caller and policy audit | Partial; further trace required |
| Regression fixtures and final exit sign-off | Open |

**Stage 1 is not signed off.** The next work must close the row-level evidence registers and complete the migration/RPC/policy trace. Do not begin Stage 2 schema or production data changes until the data decisions and rollback requirements are documented. Do not deploy.
