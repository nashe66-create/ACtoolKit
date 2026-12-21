# Sprint 2 — Catalogue and product detail

Status: In progress  
Started: 21 December 2026  
Depends on: Sprint 0 audit and Sprint 1 shared shell

## Objective
Make the product catalogue a reliable, system-type-led entry point into individual product records. Product detail must present only recorded, evidence-backed specifications, media, documents and related equipment, with clear provenance and honest empty/error states.

## Scope
1. Review the current catalogue and product detail flows against the product-intelligence schema and live data.
2. Improve catalogue system-type selection, counts, search, manufacturer filters and product cards.
3. Replace model-code-only system-type classification with canonical product data where a trustworthy field exists; otherwise document and contain the classification limitation rather than inventing categories.
4. Improve product detail structure and technical specification presentation, including units, missing values and source status.
5. Verify accepted media and usage-rights handling; retain illustrative fallback labelling.
6. Verify linked technical documents and product relationships, including RLS behaviour and source/approval status.
7. Make loading, empty and query-error states clear and avoid presenting incomplete records as complete.
8. Keep catalogue and detail data access aligned with Supabase as the source of truth.

## Out of scope
- Complete system selection and compatibility redesign (Sprint 3).
- Side-by-side model comparison redesign (Sprint 4).
- New workbook import or broad administration workflows (Sprint 8).
- Inventing technical specifications, system classifications, compatibility or approval status where source evidence is absent.

## Baseline
- The App entry point currently owns catalogue state, data queries, filters, product-detail queries and most catalogue/detail markup.
- Catalogue initially fetches up to 500 verified/approved product models and manufacturer names.
- System types are inferred primarily from model-code prefixes, with product_type fallback. This is not yet a canonical classification.
- Catalogue asks the user to select a system type before showing product cards; then offers model/manufacturer/status search filters.
- Product detail currently queries product_attribute_values, accepted product_media, product_model_documents and verified/approved product_relationships.
- Product detail shows illustrative equipment artwork when no accepted media exists and labels it as illustrative.
- Technical document links are shown when a source URL exists; document query errors and loading states are not surfaced to the user.
- Product relationships are rendered from either direction using the selected product ID.
- Sprint 0 recorded 259 product models, 13 product relationships, 7 product-model document links and 5 document records. Recheck live counts during this sprint before using them as current figures.
- Prior audit flagged document RLS recursion as a risk. Do not weaken access policies to make the UI appear functional.

## Decisions / constraints
- Supabase remains the source of truth.
- Only verified/approved product models are currently fetched for the public catalogue.
- Do not expose unverified candidate records in the sales catalogue.
- Keep the difference between an equipment relationship and a validated complete system clear.
- Do not claim a specification is manufacturer-approved unless its provenance/status supports that claim.
- Preserve media source, usage-rights and verification checks.
- No database schema change unless a genuine data-model gap is demonstrated and the migration can be tested safely.

## Selector journey extension — agreed 21 December 2026

Although the full selector and compatibility redesign remains Sprint 3, Sprint 2 includes the minimum selector journey and data-flow changes needed to preserve room-sizing context and support multi-room Multi-Split sizing.

### Agreed behaviour
- Keep the two entry routes: **Size a room** and **Select equipment**. Users who already know the required capacity, model or manufacturer must still be able to enter the selector directly.
- For now, expose only **Single-Split** and **Multi-Split** as selectable system configurations. Twin/Triple/Quad and VRV/VRF remain unavailable until their product data and rules are implemented.
- A Single-Split sizing journey carries one complete room-sizing result into the selector.
- A Multi-Split sizing journey supports multiple separately named rooms. Each room has its own dimensions, heat-source quantities, calculated cooling requirement and selected indoor unit. Users can add, edit and remove rooms.
- The selector must retain the full room-sizing record while the user changes system configuration, manufacturer/range, indoor model or outdoor model. Changing a product choice must not clear or overwrite room dimensions, heat sources or calculated loads.
- Show each room's calculated requirement alongside its selected indoor unit's recorded capacity. Keep the room design load distinct from the equipment nominal capacity.
- For Multi-Split, show the individual room loads and a portfolio total for context, but do not use the total alone to declare an outdoor unit suitable.
- An outdoor-unit recommendation is only valid where an exact manufacturer-supported combination is recorded and the relevant combination constraints are represented. Where evidence or rules are missing, say that the platform cannot confirm the combination; do not infer incompatibility or compatibility.
- Deliberately editing a room's dimensions or heat sources recalculates that room's requirement and refreshes the selection assessment. It must not silently reset other rooms.
- If users enter the selector without room sizing, they can still select equipment using known capacity/model information.

### Multi-room sizing data contract
Each room should be represented as an independent record containing a stable room ID, room name, dimensions, floor area, volume, heat-source quantities, empty-room allowance, additional heat-source allowance, total watts and calculated capacity in kW. The selector receives the collection of room records, not just a summed kW value. A single-room journey is the same structure containing one room.

### Sprint boundary
Sprint 2 implements the preserved sizing context, multiple-room capture and clear selector presentation. Sprint 3 remains responsible for the deeper manufacturer compatibility engine, including indoor/outdoor combination rules, connection limits, capacity-ratio constraints and other manufacturer-specific restrictions. Until those rules and evidence are loaded and validated, the selector must not claim that a Multi-Split outdoor unit is suitable merely because the aggregate room load appears to fit.

## Implementation log
### 21 December 2026
- Created Sprint 2 record after Sprint 1's automated typecheck and production build passed.
- Initial code review confirms the catalogue and product detail flows exist in the App entry point, but remain tightly coupled to it.
- Identified first investigation targets: canonical system-type source, 500-row catalogue cap, query/loading/error handling, document RLS and status/provenance display.

### Live schema and catalogue audit — 21 December 2026
- Confirmed `product_models.category_id` references the `product_categories` hierarchy. This is the canonical classification path available in the current schema, so model-code prefix inference should not be treated as the long-term source of truth.
- Live query: 259 total product models; 27 have source_status `verified` (none returned as approved in the status breakdown); 233 have no category_id; 26 have a category_id.
- Of the 26 categorised models, 13 are in Outdoor Units and 13 in Wall Mounted. Existing category records also include Cassette, Ducted, Floor and Ceiling, Multi-Split, Ventilation and Controls and Accessories, but those categories currently have no linked product models.
- This means category_id is currently too incomplete to replace the existing classification for the whole catalogue without hiding most products. The next implementation must use canonical categories where populated and keep inferred classifications explicitly provisional for uncategorised models; no bulk category assignment should be made without validated source mapping.
- The initial App query fetches at most 500 product models, while the current live total is 259, so the cap is not currently truncating this dataset. Revisit if the catalogue grows; pagination is not an immediate blocker.
- The public product model query currently includes source_status `verified` and `approved`; the live breakdown returned 27 verified and no approved rows. Keep this visibility rule unless the data governance model is changed deliberately.

### Implementation progress — 21 December 2026
- Updated the product model query to retrieve the related `product_categories.name` field from Supabase.
- `systemType()` now prefers the canonical category name when populated. It normalises the existing `Wall Mounted` and `Floor and Ceiling` labels for the catalogue, and only falls back to model-code/product-type inference when no category is assigned.
- Uncategorised products are labelled as having a provisional classification in product cards and product detail headers. No bulk category assignment or inferred database write was made.
- Removed catalogue source-status filter options that could never match the public catalogue query (`unverified`, `imported`, `under_review`). The filter now offers only `verified` and `approved`, matching the fetched dataset.
- Added explicit product-detail loading and query-error feedback. A failure in any detail query now produces a visible warning instead of silently presenting empty panels as if no data exists.
- Live data audit confirmed 259 models, 27 verified, 233 without category_id and 26 with category_id. Only 13 are in Wall Mounted and 13 in Outdoor Units; other configured categories currently have no linked models.
- CI run 50802224323 passed dependency installation, `npm run typecheck` and `npm run build` for commit `a817c38f861e83a96267bc784be37b5b67c53183`.
- Cloudflare deployment list shows a new 100% traffic deployment at 2026-12-21T12:37:44Z, after the latest code commit and CI run. Deployment is recorded separately from functional browser testing.

### Product detail experience — implementation update
- Reorganised attributes into Performance, Electrical, Dimensions, Installation and Other groups using attribute keys and display names. Unclassified attributes remain visible under Other rather than being discarded.
- Each specification continues to display its `source_status`. Where a raw source value differs from the formatted value, the UI indicates that raw source value is available.
- Confirmed the live `product_attribute_values` schema does not currently store an individual source URL, source document ID or source page reference. The UI now states this limitation rather than implying that per-attribute provenance is complete. Adding structured evidence references remains a data-model task.
- Improved manufacturer document rows to show document type, revision, language and document status, with a direct source-document link when available.
- Related equipment rows now include the related model's product type, relationship type, compatibility status and whether conditions are recorded. Navigation to a related published product is retained.
- Removed the duplicate product verification badge from the product summary.
- CI run 50802697818 passed dependency installation, typecheck and production build for commit `1e5da7b8d75faa685fb9525d96e7b65c95cc9b7c`.
- These changes have not been signed off through browser testing. Product-level source citations and richer related indoor/outdoor grouping still depend on data-model completeness and verified relationships.

### Attribute evidence foundation — implementation update
- Added `public.product_attribute_evidence` in the live Supabase project. Each evidence row links to a product attribute value and can reference a document and/or source URL, page reference, excerpt, evidence type, verification status, reviewer and timestamps.
- Evidence status is constrained to unverified, under review, verified, approved or rejected. Verified/approved rows require a verifier and verification timestamp. Every row requires a document or non-empty source URL.
- Enabled RLS. Anonymous reads are limited to verified/approved evidence attached to published product attributes and published products. Authenticated reads and writes are restricted to active product_admin/system_admin profiles.
- Verified the live table exists, RLS is enabled, and it currently contains zero evidence rows. No existing product attribute values were automatically assigned evidence.
- Updated product detail queries and specification rows to retrieve and display linked evidence, including evidence status, type, page reference and source link when supplied.
- CI run 50803439608 passed typecheck and production build for commit `c42a17932ae5adf0802c8ee07c250a59c581cb5d`. The preceding commit failed typecheck due to an escaped newline in the TypeScript declaration; this was corrected in the next commit and the latest run passed.
- Important release-management gap: the live schema change was applied directly through the connected Supabase SQL execution tool. A checked-in Supabase migration file has not yet been generated because the repository does not currently expose a Supabase CLI migration workflow. Do not treat the schema as reproducible from Git until that migration is added.
- No admin evidence-entry/review interface has been built yet. Evidence is currently a data foundation and read-only display; the table has no records yet.

### Evidence workflow and catalogue grouping — 21 December 2026
- Added `EvidenceManagementPanel` and an Evidence management navigation entry. The panel checks the signed-in user's active `user_profiles` role before showing administrator controls.
- Evidence workflow supports selecting a published product and attribute, linking an existing current document and/or source URL, recording evidence type, page/section reference and supporting excerpt, then submitting the record as `under_review`.
- Reviewers can verify, reject or return evidence for further information with reviewer notes. Verification writes `verified_by` and `verified_at`, satisfying the database constraint. The product detail query already retrieves linked evidence and displays verified/public evidence according to RLS.
- Added a checked-in idempotent migration at `supabase/migrations/20261221160000_product_attribute_evidence.sql` so the live evidence schema is represented in the repository. The live table already existed from the earlier direct SQL iteration; this migration has not been replayed against a fresh project in this session.
- An initial catalogue grouping experiment used `product_type` as the top-level cards (Indoor Units, Outdoor Units and System Pairings). This was subsequently reviewed against the sales workflow and superseded; it is not the intended final catalogue hierarchy.
- Added a direct route from the catalogue to Evidence management and styling for evidence submission/review.
- CI run 50804019895 passed typecheck and production build for commit `37df7634a8f90b422ca2a83c25ce36c41840447f`.
- Still outstanding: authenticated end-to-end evidence submission/review against a real product attribute, public RLS verification through the app, browser/mobile layout checks and deployment confirmation. No evidence rows have been populated yet.

### Sales workflow and product detail redesign — 21 December 2026
- Reconfirmed the catalogue's primary navigation must be system type first (e.g. Wall Mount, Cassette, Ducted, Floor & Ceiling, Multi-Split and Ventilation), not Indoor/Outdoor as peer top-level categories.
- Updated the catalogue to use the system type as its top-level grouping. Equipment role is a secondary filter within the selected system type: Indoor units, Outdoor units and System pairings are shown only where relevant.
- For published outdoor-unit records categorised as "Outdoor Units", system type is resolved from the linked, verified/approved `compatible_outdoor_unit` relationship to its indoor model. This avoids treating the generic Outdoor Units role as a system type and avoids guessing where no verified link exists.
- The initial data relationship audit confirmed 13 verified indoor-to-outdoor compatibility links, with the indoor models classified as Wall Mounted. These links are used to associate the related outdoor models with Wall Mount in the catalogue; compatibility status remains visible and is not inferred from matching model codes.
- Redesigned product detail hierarchy so the related indoor/outdoor model panel appears immediately below the product summary and before technical specification sections. It displays the linked model, equipment role, relationship type, compatibility status, conditions/notes where recorded, and a route to the related product record.
- Added responsive styling for the secondary equipment-role filters and prominent related-equipment panel.
- CI run 50805604766 passed for commit `cc0d39a88be9ff1e3c7a754f456f560d15a850c7` (dependency installation, typecheck and production build).
- Cloudflare Worker deployment was confirmed at 2026-12-21T12:58:22Z, deployment `bf5ff6f7-5452-4805-a24f-8ad63fca1c6c`, with the new version receiving 100% traffic. Deployment confirmation is not a substitute for browser testing.
- Browser/mobile and authenticated user-flow testing remain outstanding.
- This design supersedes the earlier role-led catalogue experiment described above.

### Room-sizing context and Multi-Split preparation — 21 December 2026
- Reworked the room calculator to support both Single-Split and Multi-Split sizing journeys.
- Multi-Split sizing now captures multiple named rooms independently. Each room retains its dimensions, people/printer/computer/coffee-machine quantities, floor area, volume, empty-room allowance, additional heat-source allowance, total watts and calculated kW requirement.
- The combined room load is displayed as a reference only. The UI explicitly states that this total does not establish outdoor-unit compatibility.
- Replaced the previous single-number callback with a structured room-sizing context containing the system configuration and the full room records.
- The App now retains this context while the user moves between the calculator and selector. The selector displays the individual room requirements and provides an edit route back to the calculator, which restores the previously entered room data.
- Switching the calculator view between Single-Split and Multi-Split no longer deletes the additional room records; the Single-Split hand-off uses only the first room while preserving the others in the calculator state.
- Changes committed across src/components/RoomCalculator.tsx, src/components/SystemSelectorPanel.tsx and src/App.tsx. Final implementation commit: e7490ea86849e69802ec7e311618ad5c6e0a243e.
- CI run 50837158831 (run 35) passed dependency installation, TypeScript typecheck and production build for the final implementation commit.
- The intermediate commits in this implementation sequence initially failed CI due to escaped newline characters in generated source. These were corrected; the final commit above passed CI.
- Not yet deployed or browser-tested. This change does not yet assign a selected indoor unit to each room or validate room-by-room capacity against an outdoor unit. That is the next selector step; manufacturer combination limits and detailed compatibility rules remain Sprint 3 work.

## Files changed
- docs/sprints/sprint-02-catalogue-product-detail.md
- docs/sprints/README.md

## Database changes
- None at sprint start.

## Tests and results
- Sprint 1 CI run 50801540775 passed dependency installation, npm run typecheck and npm run build.
- Sprint 2 targeted catalogue/detail tests: not yet run.
- Live data/RLS checks: pending.

## Deployment
- No Sprint 2 code deployed at sprint start.

## Acceptance criteria
- Catalogue system-type options are grounded in canonical product data or explicitly labelled as provisional when classification is inferred.
- Product catalogue results and counts are not silently truncated; pagination or a documented safe limit is provided.
- Search and filters work together predictably and do not show unsupported source statuses.
- Product detail clearly distinguishes recorded specifications, missing data, provenance/status and illustrative media.
- Documents and relationships load with clear empty and error states; no RLS policy is weakened as a UI workaround.
- Related equipment links open the correct product record.
- Typecheck and production build pass.
- Targeted data, access and browser checks are recorded.
- Changes are committed and deployment status is recorded separately from test status.

## Open issues / next steps
1. Inspect product schema and live values for a canonical system-type/category field.
2. Check the product model query against the live count and decide on pagination.
3. Reproduce product document query behaviour and review RLS safely.
4. Review attribute provenance and document/media status fields before refining the detail UI.
5. Implement the smallest catalogue/detail improvements and test them before wider refactoring.


### Selector workflow correction — 21 December 2026
- The System Selector is an independent sales workflow. Opening it directly must not display a room-sizing prompt, carry over a previous room-sizing session, or apply a room-load filter.
- Room Sizing remains a separate tool with its own entry point. A user who deliberately starts in Room Sizing may hand its result into the selector; only that explicit hand-off may populate sizing context. Navigating directly to the selector clears any previously retained sizing context.
- Removed the empty-state "Add room sizing" prompt from the selector. The direct Multi-Split route now asks the salesperson to select indoor units, not to configure rooms.
- This separates the tools' default journeys. The optional hand-off remains available for a sizing-led sale.

### Multi-Split source and data gap — 21 December 2026
- Live Supabase audit: `multi_split_approved_combinations` contains 0 rows. There are 13 verified indoor-unit models, and all 13 currently have a verified `nominal_cooling_capacity_kw` attribute.
- The current selector therefore cannot confirm any complete Multi-Split combination from its database, regardless of what the workbook's legacy selector appears to return.
- The uploaded selector comparison workbook identifies three separate routes: Sensira / MXF, standard Multi / MXM and Multi+ / MWXM. It records that the existing workbook has some MXF combination candidates, incomplete MXM coverage, and no MWXM outdoor/combination records. It also warns that the legacy selector can return an MXM closest match for an MXF selection.
- The uploaded route-separated MXM interim workbook explicitly excludes MWXM. That exclusion is a limitation of that interim dataset, not a decision to omit Multi+ from the ACToolKit product.
- Current official Daikin UK product pages identify Multi+ outdoor models including 4MWXM-A9 and 5MWXM-A9. Daikin's Stylish brochure also publishes an individual indoor-size connectability matrix with separate 4/5-port Multi+ columns (4MWXM52A9, 5MWXM68A9 and 5MWXM90A9). This is individual connectability evidence only; it does not approve a complete indoor combination or replace Daikin's full selection/design check.
- The next data implementation must load and keep separate the Sensira/MXF, standard Multi/MXM and Multi+/MWXM routes; map exact indoor SKUs and outdoor models; record source document/page and evidence status; enforce route separation; and distinguish individual indoor/outdoor connectability from whole-system combination approval.
- Do not populate `multi_split_approved_combinations` from capacity sums, approximate matching, or the individual connectability matrix. Until complete combination evidence is loaded, the UI must say that whole-system compatibility cannot be confirmed.
- CI run 50839440432 passed dependency installation, TypeScript typecheck and production build for selector workflow correction commit `adad6ecc0d61e852212dbafa287899a2258abcf3`. The documentation-only follow-up is commit `a0f77ab5f5f82ac6587cd698bcd46d2ebe80641b`. No deployment or browser/mobile testing has been completed for this correction.
