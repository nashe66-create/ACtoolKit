# ACtoolKit selector architecture audit — Stage 1

Audit baseline: 22 December 2026  
Repository: `nashe66-create/ACtoolKit`  
Database: connected Supabase project `yeoakcafndmoqfqhevob`  
Status: read-only audit; no schema or production data changes made during this audit.

## Executive finding

The selector is constrained primarily by incomplete and fragmented compatibility evidence, not merely by UI filtering. The current implementation has separate single-split RPC logic and multi-split frontend matching logic. Catalogue classification, compatibility identity and complete system approval are not consistently represented by one configuration contract.

## User journey and dependency map

1. Room assessment: `RoomCalculator` creates a `RoomSizingContext`; `App.tsx` retains it and passes it to `SystemSelectorPanel`.
2. System selection: `SystemSelectorPanel.tsx` chooses Single-split or Multi-split.
3. Catalogue selection: manufacturer, range/platform, indoor style, exact SKU and capacity are filtered.
4. Compatibility: single split calls `get_release1_single_split_options`; multi-split reads platform routes, outdoor models, indoor SKU routes, indoor/outdoor connectability and combination rules.
5. Outdoor selection and review: candidates are evaluated and selected equipment is displayed in the review step.

### Code components inspected

- `src/App.tsx`: application state, product catalogue load, product relationships, category/system-type inference, room-sizing handoff and product details.
- `src/components/SystemSelectorPanel.tsx`: system state, route selection, single-split RPC, multi-split data queries, indoor filtering, compatibility checks and review.
- `src/components/RoomCalculator.tsx`: referenced as the room-sizing producer; detailed line-by-line test coverage remains in the next audit pass.
- `package.json`: build and typecheck scripts exist; no dedicated test runner/script is currently declared.

### Database tables and RPCs

Catalogue:
- `product_models`
- `product_families`
- `product_categories`
- `manufacturers`
- `product_attribute_values`
- `attribute_definitions`
- `product_identifiers`
- `product_relationships`
- `product_documents` / document-related tables
- product media and evidence tables

Multi-split:
- `multi_split_platform_routes`
- `multi_split_outdoor_models`
- `multi_split_indoor_sku_routes`
- `multi_split_indoor_outdoor_compatibility`
- `multi_split_combination_rules`
- `product_compatibility_groups`
- `product_model_compatibility_members`
- `product_compatibility_evidence`

Single-split RPC:
- `public.get_release1_single_split_options(p_range text, p_capacity_kw numeric)`

## Live database counts

| Dataset | Total | Verified / approved |
|---|---:|---:|
| product_models | 355 | 104 |
| product_relationships | 13 | 13 |
| multi_split_platform_routes | 3 | 2 |
| multi_split_outdoor_models | 16 | 13 |
| multi_split_indoor_sku_routes | 85 | 78 |
| multi_split_indoor_outdoor_compatibility | 347 | 347 |
| multi_split_combination_rules | 9 | 9 |
| product_compatibility_groups | 67 | 64 |
| product_compatibility_evidence | 3 | 3 |

## Confirmed gaps and risks

### Single-split
The RPC currently limits results to Sensira and Comfora, wall-mounted indoor units and confirmed verified/approved relationships. It now supports the `All` range argument and capacity-at-or-above filtering, but it is not a general all-range/all-type configuration query.

The 13 current confirmed relationships are 7 FTXF/RXF pairings and 6 FTXP/RXP pairings. Other candidate ranges must not be enabled based on product identity alone.

The supplied named single-split evidence review (21 December 2026) covers 289 candidate rows and explicitly separates model identity from pairing verification. It records supported and unresolved cases across Sensira, Comfora, Perfera, Stylish, Emura and Ururu Sarara. It recommends against promoting all candidate rows. This is the correct evidence principle for the rebuild.

### Multi-split
- MXF: 4 outdoor models, 12 SKU routes, 12 compatibility records and 9 operational/manufacturer-approved combination rules.
- MXM: 9 outdoor models, 69 SKU routes and 335 compatibility records, but no approved complete combination rules. Individual connectability is not whole-system approval.
- MWXM: under review, 3 outdoor models and 4 SKU routes, with no compatibility rows or approved combinations. It must remain unavailable for confirmed configuration until evidence is complete.

The UI hardcodes MXF and MXM rather than rendering all routes based on readiness and evidence. Indoor style classification is also implemented in frontend prefix rules.

### Catalogue classification
The live product data includes verified products without a category. App-level prefix inference is used to classify some products. Structured product type, system type, equipment role and compatibility must be treated as distinct concepts.

### Engineering and testing
The selector component currently owns data access and important business rules. This increases regression risk and makes the UI the de facto compatibility engine. The repository currently has build/typecheck scripts but no dedicated regression test framework.

## Target architecture principles

1. Product catalogue classification is independent from compatibility approval.
2. Exact model identity, equipment role, system type, platform and capacity are structured data.
3. Compatibility is evidence-backed, versioned and explicit about its scope: individual connectability versus complete combination approval.
4. Single-split and multi-split share a configuration contract but retain their distinct rule engines.
5. UI components render configuration results; they do not independently invent compatibility rules.
6. Unsupported or unresolved evidence blocks recommendation, while still allowing appropriate catalogue visibility.
7. Room sizing is preserved through system changes; only selections invalidated by a changed system/platform are reset.
8. All changes are made on a controlled branch and pass the permanent regression register before merge/deployment.

## Staged delivery gates

### Stage 1 — Audit and architecture
Complete dependency trace, data reconciliation, expected behaviour specification and target data contract. No interface changes until gaps and evidence requirements are agreed internally.

### Stage 2 — Data and configuration engine
Implement a single configuration service/API contract, migrate rule evaluation behind it, and add data integrity/evidence checks. Do not promote unresolved pairings.

### Stage 3 — Interface
Implement catalogue-by-system-type navigation, indoor/outdoor role selection, product detail redesign and separate single-/multi-split journeys against the configuration contract.

### Stage 4 — Regression and release
Run automated unit/integration tests plus the manual register, build/typecheck, verify connected database workflows, review PR, and deploy only after all gates pass.

## Release constraints

- No unsupported pairing may be inferred from model family or capacity alone.
- No multi-split route may be treated as fully approved solely because individual indoor/outdoor connectability exists.
- No production deployment before regression results and release evidence are recorded.
- Any migration must be reviewed for existing data, RLS, RPC callers and rollback implications.


## ACR Bible / legacy selector logic — source-of-truth review

### Source identification finding

The uploaded file named **The ACR Bible.xlsx** contains only two worksheets: `Home Page` and `Patch Notes Archive`. Its Home Page is a financial dashboard and the archive records product/selector changes; it does not contain the room cooling-load formula or the full equipment selection tables.

The operational calculation and product-selection logic is in the uploaded **AC Quick Selector.xlsx** (28 worksheets). Until the owner supplies a different ACR Bible file/version, this workbook is the legacy operational reference for the selector logic. This distinction is recorded to avoid attributing rules to a workbook that does not contain them.

### Room cooling-load calculation found in AC Quick Selector

The `Quick Calc` worksheet calculates:
- Room volume = length × width × height (metres).
- Base cooling load = room volume × 40 watts per cubic metre.
- Additional heat load is added for the listed heat sources:
  - People (maximum): quantity × 150 W.
  - Printer: quantity × 250 W.
  - Computer: quantity × 200 W.
  - Coffee machine: quantity × 500 W.
- Total displayed required cooling capacity = (base cooling load + additional heat load) ÷ 1,000, expressed in kW.

The worksheet itself describes this as a **basic calculator giving rough guidance** and places responsibility on the on-site engineer to determine sufficient room capacity. This caveat must remain visible in the digital product; the output is an estimate, not a design certification.

### Product selection logic and important distinctions

The legacy workbook separates the room-load estimate from equipment tables and configuration-specific selectors:
- `Daikin Wall Mounts`, `Daikin Cassettes`, `Daikin Ducted`, `Daikin Ceiling & Floor` and related range sheets hold equipment and technical details.
- The single-split source data includes exact indoor/outdoor code pairings and technical fields such as nominal kW, controls, pipe sizes, maximum pipe run, fuse/cable and refrigerant pre-charge/additional charge.
- The legacy multi-split selector uses indoor SKU selections, maps them to platform-specific routing identifiers, builds a combination string, sums connected indoor capacity, then looks up compatible outdoor candidates and displays connection ports, outdoor capacity and a correction ratio.
- The legacy multi-split workbook includes both Eco and other platform-specific selection areas. The current app must not silently collapse these distinct platform rules into a single generic compatibility check.

The legacy workbook contains historical model codes and data that are not automatically current manufacturer-approved evidence. Preserve its selection intent and operational fields, but reconcile each exact model and pairing against current manufacturer documentation before enabling a recommendation.

### Architecture consequences

1. Keep the ACR room-load method as a separately versioned calculation rule. Do not replace the 40 W/m³ base factor or heat-source allowances with an invented alternative during the refactor.
2. Return the calculated load, its component breakdown, the rule/version used and the engineering caveat to the UI.
3. Keep the calculated room load separate from equipment nominal capacity and separate again from manufacturer-approved compatibility.
4. Make the capacity-selection policy explicit and testable. The legacy single-split equipment sheets list exact pairings and nominal capacities; the legacy multi-split logic uses total connected indoor capacity, outdoor capacity and a correction ratio. These are not interchangeable.
5. Retain legacy technical outputs (controls/accessories, pipe limits/sizes, electrical requirements, pre-charge and additional charge) as structured product/configuration data rather than burying them in display text.
6. Treat legacy workbook entries as candidate/source evidence, not automatic approval. Conflicts between historic workbook entries, current product catalogue data and manufacturer evidence must be flagged for review.

### Stage 1 source coverage and remaining evidence work

Inspected directly:
- `The ACR Bible.xlsx`: worksheet inventory and patch-note archive.
- `AC Quick Selector.xlsx`: `Quick Calc`, `Quick Calc LP`, `Raw Data`, `NEW Daikin Multi Split Selector`, `Daikin Wall Mounts`, `Daikin Cassettes`, `Daikin Ducted`, `Daikin Ceiling & Floor`.

Still required before Stage 1 can be signed off:
- Trace all input validation lists and formulas in `Quick Calc` / `Quick Calc LP`, including the precise single-split capacity-match policy and how the calculator hands off to product selection.
- Trace the complete multi-split back-door lookup tables, array formulas, combination strings, platform distinctions and correction-ratio rules, then compare these with the extracted workbook and live Supabase rows.
- Reconcile all supported product types and their technical fields, not only the sample sheets inspected above.
- Confirm whether the user intended a different, more detailed ACR Bible workbook/version. The currently uploaded file is not that detailed calculation reference.
