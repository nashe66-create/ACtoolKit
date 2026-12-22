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


## Detailed legacy workbook formula trace — 22 December 2026

### ACR calculator: exact workbook behaviour

Source: `AC Quick Selector.xlsx`, worksheet `Quick Calc`.

Cell/formula trace:
- Inputs: D7 length, D11 width, D15 height (metres).
- Floor area: D7 × D11.
- Room volume: D7 × D11 × D15.
- Empty-room watts: room volume × 40.
- Heat source watts: people quantity × 150; printer quantity × 250; computer quantity × 200; coffee machine quantity × 500.
- Total displayed cooling requirement: (empty-room watts + total additional watts) / 1,000, concatenated with “ kW”.

The workbook formula does not round the underlying kW result. It concatenates the calculated numeric value into a display string. The React calculator currently stores the unrounded numeric result and displays it to two decimal places. This is a presentation difference, not a different load calculation. The digital specification should retain full precision internally and make display precision explicit (two decimal places is the current app behaviour).

The legacy workbook does not impose a capacity rounding or oversizing increment in the room-load formula. Equipment selection is a separate step and must select only from actual supported nominal capacities and approved pairings. The engineer caveat is explicit in the workbook.

### Legacy multi-split formula and lookup trace

Sources: `NEW Daikin Multi Split Selector`, `Daikin Multi-Split` and `Multi-Split Back Door`.

The back-door sheet is a multi-purpose lookup store, not one flat compatibility table. Its columns include:
- A:E: indoor model number, works-on-multi flag, nominal kW, liquid pipe and gas pipe.
- H:N: outdoor model, concatenated key, outdoor kW, number of units, combined key, outdoor label and brand.
- P:S and V:AA: product/range/type/capacity reference data.
- AC:AE: outdoor model and match/reference values.
- AG:AL: range, indoor SKU, description, nominal kW, capacity class and selector display label.
- AW:AY: outdoor model, connection ports and outdoor kW.

The original Daikin multi-split sheet:
1. Accepts up to five indoor unit selections.
2. Looks up each selected indoor model's nominal capacity and “Works on Multi?” status.
3. Displays per-indoor compatibility status, including “Compatible”, “Not Compatible” and “A9 Condensing Units Only”.
4. Totals the selected indoor nominal capacities and counts selected units.
5. Looks up compatible condensing units using the combination/lookup keys.
6. Displays outdoor connection ports and outdoor nominal kW.
7. Calculates correction ratio as total selected indoor nominal kW divided by outdoor nominal kW.
8. Explicitly instructs the user not to quote if any selected indoor unit shows “Not Compatible”, and to contact the technical team when no matches are returned.

The newer Eco selector uses a different lookup path:
- Maps a display label to exact indoor SKU.
- Looks up capacity class and nominal kW.
- Sorts/concatenates capacity-class identifiers into a combination string.
- Uses the combination lookup to return outdoor candidates.
- Displays ports and outdoor kW.
- Calculates correction ratio as total selected indoor kW / outdoor kW.

Important distinction: the workbook contains multiple platform/range-specific lookup sections and older/non-Daikin content in the same back-door sheet. The formulas must be reconstructed by platform and exact key, not flattened into a universal “all indoor units compatible with all outdoor units” rule.

### Multi-split evidence limitation

The workbook's formula logic tells us how the legacy selector worked; it does not by itself prove that every historical model combination is valid against current manufacturer documentation. Legacy lookup results must be preserved as historical evidence and reconciled against current manufacturer-approved evidence. The live database's absence of approved MXM complete-combination rules remains a release blocker for a confirmed MXM whole-system recommendation.

### Confirmed behaviour specification additions

- The room load is per room; multi-split total is contextual only.
- Multi-split requires each selected indoor model to be individually permitted on the chosen platform, then a separate whole-combination/outdoor validation.
- Unit-count/port limits must be enforced.
- The correction ratio is reported as selected indoor total nominal kW divided by outdoor nominal kW; allowable ratio limits must come from the applicable platform/manufacturer evidence and must not be invented.
- If any selected indoor is explicitly incompatible, block the configuration.
- If the combination lookup yields no approved match, do not quote/recommend; explain that technical review is required.
- Expose outdoor capacity, connection-port count and correction ratio in the result, with the underlying rule/evidence reference.
- Retain pipe and installation fields from the indoor/outdoor product records, but do not infer a combined installation allowance where manufacturer evidence has not defined one.


## Detailed legacy workbook trace — second pass (22 December 2026)

### 1. Workbook inventory and scope

The operational workbook `AC Quick Selector.xlsx` has 28 worksheets. The detailed equipment catalogue is split by manufacturer and indoor system type, while multi-split matching is held in dedicated selector/back-door sheets. This confirms that the user-facing catalogue should be organised by system type, with equipment role (indoor/outdoor) selected within that type; the legacy workbook itself is not organised as one flat indoor/outdoor catalogue.

Sheets inspected in this pass:
- `Quick Calc`
- `NEW Daikin Multi Split Selector`
- `Multi-Split Back Door`
- `Daikin Wall Mounts`
- `Daikin Cassettes`
- `Daikin Ducted`
- `Daikin Ceiling & Floor`
- `Daikin Multi-Split`
- `Midea Wall Mounts`
- `Midea Cassettes`
- `Midea Ducted`
- `Midea Ceiling & Floor`

### 2. ACR calculation exact behaviour

The `Quick Calc` formulas are:
- Floor area: length × width.
- Room volume: length × width × height.
- Empty-room watts: room volume × 40.
- Additional watts: sum of each entered quantity multiplied by its fixed allowance.
- Displayed cooling capacity: (empty-room watts + additional watts) ÷ 1,000.

The fixed allowances are 150 W/person, 250 W/printer, 200 W/computer and 500 W/coffee machine. The source displays the result as a kW value; it does not apply a capacity rounding increment or select a model in this worksheet. The note describes it as rough guidance and requires on-site engineer judgement.

Digital implementation requirements:
- Keep unrounded numeric load for matching and retain two-decimal display as presentation only.
- Reject missing, zero or negative dimensions; reject invalid/non-numeric quantities and negative quantities rather than silently turning malformed entries into zero.
- Keep single-split scope to the one served room. Multi-split keeps each room separately and may show a combined load as context only.
- The load result is not a manufacturer capacity rating, diversity allowance or compatibility approval.
- The current app's `Math.max(0, Number(value) || 0)` silently converts invalid heat-source entries to zero. This is a behaviour gap to fix with explicit validation.
- The current app initialises RoomCalculator to Single-split by default, while SystemSelectorPanel initialises to Multi-split by default when no sizing context is supplied. This state mismatch needs one shared initial system choice.

### 3. Legacy multi-split lookup architecture

The `NEW Daikin Multi Split Selector` has five indoor-unit input slots. For each selected indoor:
1. Look up the indoor model code and its nominal kW in the back-door tables.
2. Look up a numeric model/capacity group code.
3. Build a concatenated combination key from the selected indoor group codes.
4. Count selected indoor units and sum their nominal kW.
5. Match the combination key against the compatible condensing-unit table.
6. Return outdoor model, connection ports and outdoor nominal kW.
7. Calculate correction ratio as total selected indoor nominal kW divided by outdoor nominal kW.

The visible worksheet explicitly instructs users not to quote if any unit shows as “Not Compatible” and to contact AC-Tech when no condensing-unit match is returned.

The `Multi-Split Back Door` is a large, multi-block lookup store, not one simple matrix. Its columns include:
- Indoor exact model, multi-split eligibility, nominal kW, liquid and gas pipe sizes.
- Outdoor exact model, outdoor nominal kW, allowed number of units and generated combination strings.
- Manufacturer/product range/model metadata for mixed source records.
- Standard and Eco indoor model tables with model code, type, nominal kW and numeric group identifier.
- Outdoor model/port/capacity lookup.
- A second combination lookup block with up to five match slots and a final check field.

The back-door sheet spans 1,203 rows and 62 columns. The current digital implementation must not treat all rows as a flat list or assume every row is a current verified Daikin rule. The source has multiple manufacturer and platform blocks, including Daikin and Midea, Standard and Eco. The digital migration must preserve block provenance and the applicable platform/range scope.

### 4. Legacy multi-split rules versus current app

Legacy workbook:
- Supports up to five indoor slots in the newer Daikin selector.
- Uses exact indoor model codes and a generated group-code combination key.
- Uses an explicit complete-combination lookup before presenting an outdoor match.
- Displays ports, outdoor kW and a correction ratio.
- Contains explicit no-match / do-not-quote guidance.

Current app:
- Uses route-specific outdoor models, indoor SKU routes and indoor/outdoor compatibility records.
- MXF checks a complete combination rule.
- MXM currently checks each selected indoor's individual connectability to the outdoor, not an approved full combination rule.
- UI currently describes that distinction with a warning, but this still must be a blocked/non-recommendable outcome for quote-ready configuration.
- The current app's MXF combination key is assembled from `SENSIRA-FTXF-` plus capacity class; this must be reconciled against the workbook's legacy group codes and current evidence, not assumed equivalent.
- The legacy workbook's correction ratio is a diagnostic output. No universal allowed ratio threshold was established from the inspected formula. Do not invent a pass/fail threshold; source the exact platform-specific manufacturer rule before implementing one.

### 5. Catalogue type matrix — legacy coverage found

| Manufacturer | Legacy sheet / type | Equipment role and fields captured |
|---|---|---|
| Daikin | Wall Mounts | Indoor/outdoor exact codes, controller, Wi-Fi/options, list price, max pipe run, liquid/gas pipe sizes, fuse, cable, pre-charge and additional g/m |
| Daikin | Cassettes | Indoor/outdoor/panel/controller codes, controls, price, pipe sizes/runs, fuse/cable, pre-charge and additional g/m |
| Daikin | Ducted | Indoor/outdoor and controller/accessory codes, pipe sizes/runs, fuse/cable, pre-charge and additional g/m |
| Daikin | Ceiling & Floor | Cased floor, ceiling suspended and related types; codes, controls, pipe/electrical and refrigerant fields; some rows explicitly state multi-split-only outdoor or no separate outdoor |
| Daikin | Multi-Split | Indoor model selection against multi-split outdoor configuration |
| Midea | Wall Mounts | Indoor/outdoor codes, controls, pipe sizes/runs, fuse/cable, pre-charge and additional g/m |
| Midea | Cassettes | Indoor/outdoor/panel/control codes and installation/electrical/refrigerant fields |
| Midea | Ducted | Indoor/outdoor, control, installation/electrical/refrigerant fields and installation orientation notes |
| Midea | Ceiling & Floor | Indoor/outdoor, control, installation/electrical/refrigerant fields |

This table is a legacy workbook coverage map, not a claim that every listed range or model is currently approved for sale/configuration. Each row needs exact model identity and pairing evidence before the configuration engine can recommend it.

### 6. Product detail and configuration data contract

The digital model should preserve these separate concepts:
- `system_type`: wall mount, cassette, compact cassette, ducted, high-static duct, ceiling suspended, floor standing, ceiling & floor, multi-split, ventilation, etc.
- `equipment_role`: indoor, outdoor, panel, controller, accessory, complete pairing/system.
- `manufacturer` and `range`.
- `exact_model_code` and any documented aliases/replacements with effective dates.
- `nominal_cooling_capacity_kw` and heating capacity where evidenced.
- `compatibility_scope`: exact pair, individual multi-split connectability, complete multi-split combination, accessory/control compatibility.
- `evidence_status`, source document, revision/date, page/table/row reference, and reviewer.
- Technical attributes: power supply/phase, pipe sizes, maximum pipe length, max elevation where evidenced, fuse, cable, pre-charge length, additional refrigerant charge, controls, panels and required accessories.
- Installation constraints such as horizontal/vertical-only and special controller/accessory requirements.

Do not derive equipment role or system type permanently from a model-code prefix when source data can state it explicitly. Prefix parsing may assist candidate ingestion only.

### 7. Stage 1 exit blockers

Stage 1 is not signed off until:
1. Every supported product type has an explicit role/type and minimum required data definition.
2. The multi-split legacy lookup blocks have been separated by manufacturer, platform, range and evidence provenance.
3. The legacy correction-ratio meaning and any permitted operating envelope have been sourced; until then it is informational only.
4. Current database records have been mapped to exact legacy model codes and exact current manufacturer evidence.
5. The 47 workbook conflicts and other anomalies have been triaged into resolved, accepted legacy-only, or blocked.
6. Single-split exact pair rules are specified beyond the current Sensira/Comfora RPC.
7. The regression register covers ACR input validation, every supported type, exact single-split pairing, multi-split complete combinations, no-match handling, accessories/technical outputs and evidence gating.


## Extracted workbook conflict register — quantified review

The supplied `ACtoolKit_Full_Workbook_Extraction_and_Audit.xlsx` contains 47 cross-source conflicts: 38 Daikin and 9 Midea. These are not all pairing conflicts; many concern technical attributes and required accessories.

Examples visible in the conflict register:
- Daikin FAA71B/RZAG71NV1 and FAA100B/RZAG100NV1: controller/alternate-control descriptions differ between Raw Data and the Daikin Wall Mounts sheet.
- Midea cassette pairings: cable-size, remote-controller and Wi-Fi descriptions differ between Raw Data and the Midea Cassettes sheet.
- Midea ceiling/floor pairings: remote-controller descriptions differ between Raw Data and the catalogue sheet.

Required treatment:
- Preserve both source values and their exact sheet/row provenance.
- Resolve against the applicable current manufacturer technical document, not by choosing the newest-looking workbook cell.
- Keep unresolved installation-critical attributes visibly blocked from quote-ready output.
- Do not let a technical-attribute conflict automatically invalidate model identity; record the affected evidence scope separately (identity, pairing, accessory, electrical, installation or refrigerant).

The extraction workbook also contains 92 workbook anomalies. These require triage before bulk import or migration; the candidate workbook remains a discovery/source index, not a verified master catalogue.


## Stage 1 deliverables added

The following controlled-branch documents now hold the Stage 1 outputs:
- `docs/selector/PRODUCT_TYPE_AND_EVIDENCE_MATRIX.md`: system-type and equipment-role coverage, minimum technical data, evidence-state rules, named Daikin decisions and multi-split readiness.
- `docs/selector/SELECTOR_BEHAVIOUR_SPECIFICATION.md`: user journey and expected behaviour for room sizing, catalogue, single-split, multi-split, TTQ, technical data, review, errors and evidence gating.
- `docs/selector/SELECTOR_REGRESSION_TEST_REGISTER.md`: baseline and additional ACR, legacy multi-split, technical-data, accessory and evidence scenarios.

## Stage 1 completion assessment

Stage 1 remains **in progress**. Architecture and expected behaviour are now documented, but source reconciliation and implementation-readiness checks remain open. In particular:
1. The full legacy `Multi-Split Back Door` blocks need row-level partitioning by manufacturer/platform/range and comparison against the current database. A sample trace is not sufficient to promote the entire matrix.
2. The 289-row Daikin named single-split decision workbook needs a row-level mapping to canonical live product records and exact pairing records. Its summary decisions are not a production import file.
3. The 47 cross-source conflicts and 92 workbook anomalies need disposition records (resolved, legacy-only, or blocked), not just a count and examples.
4. The full source workbook's remaining equipment sheets and TTQ configuration rules need final field/role review.
5. Supabase RLS, relevant table constraints, RPC callers and migrations must be inspected before the Stage 2 data/configuration design is approved.
6. Automated test tooling and fixtures need a concrete design aligned to the completed rule contract; the register is a test specification and has not been executed.

No Stage 2 implementation, database migration, production data write, or deployment is authorised by this audit document. Stage 1 exits only when the above items have evidence-backed dispositions and the regression suite can be implemented without guessing.


## Supabase RLS review — connected live project

Read-only inspection of `pg_policies` confirms admin write policies on the multi-split route, outdoor, SKU-route, compatibility, combination and evidence tables are restricted to active `product_admin` / `system_admin` profiles.

Two issues require explicit Stage 1 disposition before Stage 2:
1. `product_models` has an authenticated SELECT policy with `qual = true`, in addition to an anon policy limited to verified/approved. Authenticated users therefore have broader row visibility than anonymous users. The current UI filters products in its query, but client-side filtering is not a security boundary. Confirm whether this broad authenticated access is intentional; if not, tighten it in a reviewed migration.
2. `product_relationships` likewise has an authenticated SELECT policy with `qual = true`, while anonymous access is limited to approved confirmed/conditional relationships. Authenticated users can therefore read rows the selector must not expose as approved. The configuration API must enforce status server-side, and the RLS policy should be reviewed for least privilege.

The multi-split combination, SKU route, compatibility, outdoor, platform and evidence tables have duplicate permissive SELECT policies for the same public status condition. This is not an approval bypass by itself because the duplicate predicates match, but it creates avoidable policy ambiguity and should be consolidated only after confirming all consumers and access intent.

No policies were changed. This is a security finding, not a production fix.


## RPC and schema contract review

The live `get_release1_single_split_options(p_range text, p_capacity_kw numeric)` definition was read directly from PostgreSQL. It is a SQL `STABLE SECURITY DEFINER` function with a fixed `search_path` (`public, pg_temp`). It:
- joins indoor and outdoor products through the same product family;
- requires a confirmed `compatible_outdoor_unit` relationship with verified/approved source status;
- restricts indoor category to `Wall Mounted` and outdoor category to `Outdoor Units`;
- requires an indoor nominal cooling-capacity attribute;
- filters to Sensira and Comfora only;
- applies `cool.value_number >= p_capacity_kw`.

This confirms the RPC's current scope is intentionally narrow and explains why the frontend cannot enable other named ranges or system types simply by changing the range dropdown. The Stage 2 replacement must retain the verified exact-pair requirement while removing the hardcoded family/type ceiling through explicit structured data and evidence-backed rules.

Schema constraints inspected:
- `product_models` has unique manufacturer + model_code, category/family/manufacturer foreign keys, and lifecycle/source-status checks.
- `product_relationships` has source/target product foreign keys and status checks; its relationship direction is currently significant to the single-split RPC (indoor is source, outdoor is target).
- Multi-split route, outdoor, SKU, connectability and combination tables have foreign keys and status/count checks.
- Combination uniqueness is scoped by route, outdoor and indoor-group-code array.
- SKU route primary key is route_code + model_code; outdoor product_model_id is unique in the outdoor mapping table.

Stage 2 design must not assume bidirectional relationship semantics from the current single-split function, must preserve existing primary/unique keys, and must inspect migration history and all callers before altering constraints or replacing the RPC.
