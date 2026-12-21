# Sprint 3 — Guided System Selector and Multi-Split Compatibility

## Objective

Replace the current filter-first System Selector landing experience with a guided, catalogue-style equipment selection journey. The salesperson should progressively define the system, manufacturer, platform/range and equipment configuration before selecting indoor and outdoor products.

The selector must be driven by the product catalogue and manufacturer evidence, not by hard-coded assumptions or a generic indoor-unit list.

## Agreed user journey

1. **System type** — Single-Split or Multi-Split.
2. **Manufacturer** — show manufacturers with relevant published system data.
3. **Platform / product range** — show only routes belonging to the selected manufacturer and system type.
4. **Indoor configuration** — choose indoor style/type, required capacity or room sizing context, and number of indoor units where applicable.
5. **Indoor equipment** — show exact models available on the selected platform, with nominal capacity and evidence status.
6. **Outdoor equipment** — show outdoor models that meet the selected indoor units' documented individual connectability rules.
7. **System review** — show the complete proposed system, all selected models, capacities, restrictions, source evidence and any outstanding design checks.

The UI should behave like the Product Catalogue: each step narrows the available choices, the current selection remains visible, and the user can go back and change a prior choice without losing unrelated input.

Room Sizing remains an optional entry route. A room-sizing hand-off can prepopulate the indoor configuration step and show each room's load. It must not be compulsory. Users who already know the equipment should be able to start with system type and proceed directly through product selection.

## Route separation

Daikin Multi-Split routes must remain independent:

- **MXF — Sensira / FTXF:** only MXF indoor models and MXF outdoor models.
- **MXM — Standard Multi:** use the April 2026 Daikin UK compatibility matrix and exact indoor SKU catalogue.
- **MWXM — Multi+:** separate platform with its own indoor/outdoor connectability, DHW tank and installation restrictions.

Never fall back from one route to another. Mixed-route indoor selections must be rejected with a clear explanation.

## MXM source reconciliation

The project workbook `Daikin_Multi_Split_Selector_Implementation_Completed_Working.xlsx` contains:
- 69 exact MXM indoor SKUs in the `MXM Indoor Catalogue` sheet;
- nine exact MXM-A9/A8 outdoor models in the `MXM Exact Compatibility Matrix` sheet;
- 343 connectable indoor family/size-to-outdoor entries;
- SKU-level mapping and the CVXM20B restriction to MXM-A9 outdoor models.

The source references are the Daikin UK April 2026 Price Book, pp.47–48 for indoor SKUs and p.47 for the compatibility matrix. The older 343-row database matrix was initially transcribed from a previous workbook and must be compared cell-by-cell against the April 2026 matrix before it is promoted to verified status. Do not assume equal row counts prove equal matrix contents.

The compatibility matrix represents individual indoor/outdoor connectability. It does not confirm that a complete multi-indoor combination is approved, that aggregate capacity is suitable, or that pipework/design conditions are met. The Daikin Multi Split Selection Tool or manufacturer technical confirmation remains the final design check.

## Multi+ evidence requirements

Reconcile the MWXM route against Daikin UK documentation. Capture, as separate structured fields:
- exact outdoor model code and port count;
- exact indoor SKU/family and size connectability;
- any FBA single-unit exception and its exact size/model scope;
- DHW tank requirement and tank model by outdoor unit;
- maximum total pipe length, maximum individual pipe length and level differences;
- any port-specific restrictions and connection conditions;
- evidence document, revision/date, page/table reference, market scope and reviewer status.

The previously inserted 147 inferred MWXM family/size entries were downgraded to under_review. They are not approved selector data. Do not restore verified status until every cell and exception has been checked against the correct UK manufacturer source.

## Data model / implementation principles

- Preserve exact indoor SKU identity separately from manufacturer matrix family and nominal size class.
- Keep platform route as an explicit foreign-key or constrained route identifier; do not infer route from model-code prefix at runtime where source data exists.
- Preserve duplicate indoor model selections in complete-system checks. Two identical indoor units are two units, not one unique model.
- Store individual connectability separately from complete-system approved combinations.
- Store system-level constraints in structured fields, not only free-text notes.
- Keep evidence source, page reference, market, status and reviewer traceable.
- Unknown or absent data must return **Cannot confirm**, not Compatible or Incompatible.
- Do not expose under-review data as verified recommendations. Where it is useful for internal review, label it clearly.

## Functional acceptance criteria

- Selector opens on a guided system-type step, not the current filter panel.
- Manufacturer choices are limited to manufacturers with relevant data.
- Platform/range choices are filtered by manufacturer and system type.
- Indoor type and exact model choices are filtered by the selected platform.
- The user can select one or more indoor units within the platform's port limits.
- Duplicate indoor SKUs are preserved and counted.
- Changing an earlier selection clears only dependent choices and retains room-sizing context.
- Outdoor candidates are derived from the intersection of exact individual connectability records for all selected indoor units.
- The selector applies SKU-specific restrictions, including CVXM20B's MXM-A9-only restriction.
- Mixed MXF/MXM/MWXM routes are rejected.
- A candidate outdoor unit is not labelled as a complete-system approved combination based only on individual connectability.
- Missing complete-combination evidence, capacity-ratio rules or pipework data produces a clear design-review / cannot-confirm state.
- Multi+ tank and pipework restrictions are displayed before completion.
- The final review summarises system type, manufacturer, route, indoor units, outdoor unit, capacities, evidence and unresolved constraints.
- Back/forward navigation preserves selections unless a changed upstream choice invalidates them.
- Automated typecheck/build, database tests and browser-based journey tests are recorded separately.

## Current live data position

At the latest check:
- MXM: 343 compatibility rows, all under_review; nine outdoor model records.
- MWXM: three outdoor model records; no active verified compatibility matrix after inferred entries were downgraded.
- MXF: four outdoor model records and four exact combination records; no separate individual connectability matrix rows.
- The existing selector UI still queries complete approved combinations and offers a generic verified indoor list. It does not yet implement route-first guided selection.

These are database facts, not evidence of a complete working selector.

## Implementation sequence

1. Build a guided selector shell with explicit step state and upstream/dependent reset behaviour.
2. Add route-specific indoor catalogue data, preserving exact SKU and style metadata.
3. Reconcile and load the exact April 2026 MXM matrix; keep complete-system approval separate.
4. Reconcile MWXM from UK technical evidence and record exceptions/tank/pipework constraints.
5. Load exact MXF indoor/outdoor route data and complete-combination evidence.
6. Implement route-aware indoor assignment, outdoor candidate intersection and system review.
7. Add tests for mixed indoor types, duplicate SKUs, port limits, restricted CVXM20B, mixed routes, missing evidence and Multi+ exceptions.
8. Complete authenticated browser tests and deployment verification.

## Release boundary

Do not mark Sprint 3 complete or expose unreviewed compatibility data as production recommendations until source reconciliation, route separation, automated tests and browser-based journeys have passed.

## Reconciliation audit update — 21 December 2026

A count-level comparison has now been run between the April 2026 workbook matrix and the live MXM compatibility table. The workbook contains 343 connectable cells, but equal totals concealed differences in the per-outdoor counts. The workbook counts versus live database counts are:

| Outdoor model | April 2026 workbook | Live database |
|---|---:|---:|
| 2MXM40A9 | 19 | 19 |
| 2MXM50A8 | 30 | 29 |
| 2MXM68A8 | 42 | 41 |
| 3MXM40A8 | 26 | 25 |
| 3MXM52A8 | 40 | 39 |
| 3MXM68A8 | 46 | 45 |
| 4MXM68A8 | 46 | 45 |
| 4MXM80A8 | 47 | 46 |
| 5MXM90A8 | 47 | 46 |

The totals are both 343, but eight outdoor models each have one fewer live entry than the source workbook. This proves the live matrix is not an exact cell-for-cell reconciliation. It remains under_review. The SKU-level CVXM20B restriction is also not represented by the family/size matrix alone and must be enforced separately in the exact-SKU layer.

The 69-SKU workbook catalogue and April 2026 source mapping are available, but the live product model table has not yet been reconciled to all 69 exact indoor SKUs. Do not describe the MXM data load as complete.
