# Stage 3A UUID product mapping — decision record

**Snapshot:** 22 December 2026  
**Source:** Live Supabase production read-only snapshot, existing selector tables, Daikin UK manufacturer catalogue references and the Stage 1 candidate/reconciliation workbooks.  
**Branch:** `feat/stage-2-secure-data-engine`

## 1. Scope and coverage

All 355 live `product_models` UUIDs have an individual row in `uuid-product-mapping-register.csv`.

| Record type | Total | Mapping treatment |
|---|---:|---|
| Single-split pairing records | 233 | Category derived from exact indoor model series; compatibility assessed independently |
| Indoor unit records | 93 | Manufacturer catalogue product type used for category and family grouping |
| Outdoor unit records | 29 | Dedicated outdoor or multi-split route category |
| **Total** | **355** | **355 UUIDs mapped** |

Manufacturer split:
- Daikin: 319 records (197 pairing, 93 indoor, 29 outdoor).
- Midea: 36 pairing records. Excluded from the Daikin reconciliation and retained as deferred Midea onboarding records.

## 2. Category decisions

The mapping uses the existing product-category taxonomy, not new arbitrary categories.

| Manufacturer model prefix | Category | Evidence / interpretation |
|---|---|---|
| FTXF, FTXP, FTXA, FTXJ, FTXM, FTXZ, CTXA, CTXM, FAA | Wall Mounted | Daikin product-series pages/catalogue |
| FCAG, FCAHG, FFA | Cassette | Daikin Sky Air catalogue identifies ceiling-mounted cassette families |
| FBA, FDA, FDXM | Ducted | Daikin catalogue identifies concealed ceiling units |
| FHA, FUA | Floor and Ceiling | Ceiling-suspended / 4-way blow ceiling-suspended units; existing application category combines ceiling/floor formats |
| FVA, FNA, FVXM, CVXM | Floor and Ceiling | Floor-standing or concealed floor-standing products; existing taxonomy has no separate floor-standing category |
| RXF, RXP, RZAG, RZASG | Outdoor Units | Outdoor product role |
| MXF, MXM, MWXM outdoor codes | Multi-Split | Separate platform routes |
| FCAB | Cassette category provisional | Prefix suggests cassette family, but canonical series identity is not confirmed; family remains unassigned |
| Midea pairing records | Deferred | No Daikin category/family inference applied |

Category mapping is a product-type decision. It does not confer sales publication or compatibility approval.

## 3. Family decisions

Family labels are model-series groupings, not invented database family UUIDs. Only Comfora and Sensira family master records currently exist in production. Additional family master records should be created only after the naming convention and manufacturer range scope are accepted.

Consumer ranges:
- FTXF → Sensira
- FTXP → Comfora
- FTXA → Stylish
- FTXJ → Emura
- FTXM → Perfera
- FTXZ → Ururu Sarara
- FVXM → Perfera floor-standing
- CVXM → Stylish floor-standing (retain as a distinct product type from wall-mounted Stylish)

Sky Air groupings are kept series-specific: FAA, FBA, FDA, FDXM, FCAG, FCAHG, FFA, FHA, FUA, FVA and FNA. Do not merge FCAHG with FCAG, nor concealed ceiling units with cassette or ceiling-suspended equipment.

CTXA, CTXM and FCAB retain an explicit family-review caveat. The product family is not silently guessed from a short prefix.

## 4. Pairing and candidate evidence crosswalk

Exact normalised pair-code matching against `product_model_candidates` gives:
- 197 of 197 Daikin pairing product UUIDs linked to candidate records.
- 326 linked candidate source rows across those 197 product UUIDs.
- The 36 Midea pairing UUIDs remain out of scope.
- Candidate source rows include conflict and unreviewed states. A linked candidate row is provenance, not approval.

Candidate row breakdown for linked Daikin pairings:
- catalogue / conflict: 37 rows across 37 product UUIDs.
- legacy_code / conflict: 88 rows across 57 product UUIDs.
- raw_data / conflict: 102 rows across 98 product UUIDs.
- raw_data / unreviewed: 99 rows across 99 product UUIDs.

The product-level candidate crosswalk is in the UUID register. Where multiple source rows disagree, the product pairing remains quarantined until the exact model and capacity are reconciled against the manufacturer pairing schedule.

The separate 289-row named single-split evidence decision workbook has these outcomes:
- 21 candidate variants have a manufacturer pairing schedule supporting the stated exact family/capacity combination (5 FTXF-F/RXF-F; 2 FTXF-F/RXF-D9; 5 FTXP-N/RXP-N9; 3 FTXA-CB/RXA-A8; 3 FTXM-A/RXM-A9 where listed; 3 FTXZ-N/RXZ-N).
- 7 FTXF-J/RXF-J candidates are explicitly rejected as a direct pair; the cited Daikin schedule instead lists FTXF-F indoor with RXF-J outdoor for documented capacities.
- The remaining 261 candidates are not approved: 137 finish/capacity combinations, 45 legacy pairings, 37 generation/route variants, 15 AB9/AS9/AW9 finish suffixes, 14 legacy aliases, 6 P-generation candidates, 6 other legacy unapproved candidates and 1 unverified row.

These 21 supported candidate variants are not automatically the same as the legacy pair-product UUIDs in the live catalogue. The workbook records legacy selector codes separately (for example, an older E-generation code) and the candidate full SKU is a different generation. Until the candidate's full manufacturer SKU is normalised and explicitly linked to the correct product UUID, it remains a supported candidate variant—not a reason to mark a different legacy product UUID as verified.

There are 13 existing verified `compatible_outdoor_unit` relationships. None involves a pairing-type product record; they are separate indoor-to-outdoor endpoint relationships. They must not be conflated with the 233 imported pairing candidates.

## 5. Selector route decisions

The selector logic and route tables are treated as independent constraints:

| Route | Live outdoor records | Current evidence | Decision |
|---|---:|---|---|
| MXF | 4 | 12 verified individual connectability rows; 9 operational-confirmed complete combination rules | Use only exact MXF group-key combination rules |
| MXM | 9 | 335 verified individual connectability rows; no complete-combination rules | Do not mark a selected multi-unit mix quote-ready |
| MWXM / Multi+ | 3 | Outdoor records are under review; route-specific complete combination matrix is not implemented | Keep separate and unavailable for quote-ready selection |

Individual connectability does not prove that a complete indoor-unit mix is an approved combination. Do not reuse MXF group mapping for MXM or MWXM.

## 6. Selector classification correction

The selector's indoor style classifier has been updated on this branch to recognise:
- FAA and FTXZ as wall-mounted;
- FCAHG as cassette;
- FDA as ducted/concealed;
- FUA as ceiling-suspended;
- FVA as floor-standing.

The change only affects style classification/filter labels. It does not alter route compatibility or publish additional products.

## 7. Remaining evidence and publication boundary

This pass closes UUID-level category mapping for the 355 current records and links all Daikin pairing UUIDs to their exact candidate-source rows. It does **not** establish that all 197 Daikin pairings are manufacturer-approved.

No pairing is promoted merely because:
- its model prefix matches a known family;
- the candidate row exists;
- an indoor unit is individually connectable to a multi-split outdoor unit;
- an old workbook or selector alias contains a similar code.

All imported pairing records with unresolved source conflicts or no exact manufacturer relationship remain unverified. The 36 Midea pairings remain deferred. Product family master UUID creation and production category/family foreign-key writes are intentionally not included in this decision record.

## 8. Manufacturer references

- Daikin Sky Air professional catalogue, indoor unit taxonomy: https://www.daikin.co.uk/content/dam/global-assets/internet-denv/catalogues_brochures/commercial/100%20-%20Sky%20Air%20product%20catalogue%20for%20professionals.pdf
- FUA-A ceiling-suspended unit: https://www.daikin.co.uk/en_gb/products/product.html/FUA-A.html
- FHA-A(9) ceiling-suspended unit: https://www.daikin.co.uk/en_gb/products/product.html/FHA-A%289%29.html
- FNA-A9 concealed floor-standing unit: https://www.daikin.co.uk/en_gb/products/product.html/FNA-A9.html
- FVA-A floor-standing unit: https://www.daikin.co.uk/en_gb/products/product.html/FVA-A.html
- RZAG-B Sky Air Alpha outdoor series: https://www.daikin.co.uk/en_gb/products/product.html/RZAG-B.html
- RZASG-MV1 Sky Air Advance outdoor series: https://www.daikin.co.uk/en_gb/products/product.html/RZASG-MV1.html
- RXF-F Sensira outdoor series: https://www.daikin.co.uk/en_gb/products/product.html/RXF-F.html

## 9. Production impact

Read-only audit only. No production product records, family rows, category links, compatibility records or publication statuses were changed.
