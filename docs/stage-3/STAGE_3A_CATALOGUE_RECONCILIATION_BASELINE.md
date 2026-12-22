# Stage 3A — Catalogue Reconciliation Baseline

**Audit date:** 22 December 2026  
**Environment:** Live Supabase production, read-only inspection  
**Release baseline:** `main` at `bfdbc58fcbfbdf43df10bc5d42e052397cec3e4b`  
**Workbook evidence:** `ACToolkit_Stage3A_Catalogue_Reconciliation_Baseline_2026-12-22.xlsx`

## Executive decision

The claim that every product is fully sorted and that no conflicts or anomalies remain is **not supported**.

The live database has no exact duplicate model-code groups, no duplicate model/attribute keys, no conflicting duplicate attribute values, no orphan product-relationship endpoints and no unresolved product-relationship status values. Those are positive results.

However, the catalogue is not fully classified or complete:
- 355 product records exist; 104 are verified/approved and 251 are not published.
- 233 records are pairing records; only one is verified and 232 remain unverified.
- 329 product records have no family link; 313 have no category link.
- 79 indoor-unit records have no model_name value.
- Only 65 of 2,781 product-attribute rows are verified/approved.
- Four media records exist and none are verified/approved.
- The catalogue contains 5 documents and 7 product-document links.

Do not bulk-promote, auto-classify or infer pairings from model-code prefixes. Product identity, system classification, technical evidence and compatibility approval must remain distinct.

## Live production inventory

| Product type | Total | Missing name | Missing family | Missing category | Verified/approved |
|---|---:|---:|---:|---:|---:|
| Air-conditioning pairing | 233 | 0 | 233 | 233 | 1 |
| Indoor unit | 93 | 79 | 80 | 80 | 83 |
| Outdoor unit | 29 | 0 | 16 | 0 | 20 |
| **Total** | **355** | **79** | **329** | **313** | **104** |

## Duplicate and integrity checks

| Check | Result |
|---|---:|
| Duplicate model-code groups (case/trim normalised) | 0 |
| Duplicate model/attribute keys | 0 |
| Conflicting duplicate attribute keys | 0 |
| Orphan relationship endpoints | 0 |
| Relationships with unresolved status | 0 |

These checks are limited to the live tables queried. They do not establish that source workbooks contain no anomalies or that all product relationships are manufacturer-approved.

## Reconciliation workbook status

### 92 anomalies
The **final reconciled workbook** records a final disposition and closure status for all 92 anomalies:
- 59 current model-code normalisations;
- 14 family-mapping corrections;
- 9 label corrections;
- 4 label typos;
- 3 accessory-field separations;
- 2 valid alternatives distinguished;
- 1 manufacturer value confirmed.

The earlier working register still shows open statuses. The final reconciled workbook is the authoritative Stage 1 record for this exercise. Do not use the working-register status column in isolation.

### 47 cross-source conflicts
- 41 closed or reclassified;
- 5 open technical checks;
- 1 partially closed.

The five open checks concern Midea cable conductor size for exact indoor/outdoor pairs. The source values differ and no exact model-specific Midea installation evidence is attached. Keep these combinations blocked from technical specification claims until the exact evidence is obtained.

The partially closed Daikin conflict concerns `FNA50A9/RXM50A OR RXM50A8`: the current `FNA50A9/RXM50A8` pairing is supported, but the ambiguous legacy `RXM50A` alternative remains unresolved. Keep that legacy alternative blocked.

## Other known evidence boundaries

- The 289 named single-split candidate rows are all dispositioned: 246 evidence-blocked, 15 historical-only, 12 require canonical full-SKU normalisation, 7 generation/pairing conflicts and 9 partial-evidence rows. Disposition is not verification.
- The multi-split extraction matched all 1,177 source rows. That validates transcription, not full-combination approval.
- MXM has no approved full-combination rules and remains blocked from quote-ready outdoor selection.
- TTQ's 147 populated configurations have key and first-match parity checked. Preserve the existing duplicate-key first-match behaviour.
- Product-media verification is not complete.

## Stage 3A disposition

Stage 3A baseline reconciliation is complete as an **audit and triage register**, not as a claim that the whole catalogue is complete or conflict-free.

1. No live duplicate model codes or duplicate/conflicting attribute keys were found in the current snapshot.
2. The 92 anomaly exercise is closed in the final reconciled workbook.
3. The 47 conflict register is dispositioned, with five technical checks and one legacy pairing ambiguity explicitly blocked.
4. The 289 named single-split candidates have dispositions; evidence-blocked rows remain unpublished.
5. The live catalogue classification gaps are recorded and must be addressed before the catalogue can be described as fully sorted.

## Stage 3A remediation queue for subsequent implementation

1. Review the 79 indoor-unit rows with blank model names. Use exact model code as an interim visible identifier only if product-owner display convention permits; do not invent descriptive names.
2. Assign family/category to the 93 indoor and 29 outdoor unit records using manufacturer/source-backed mapping. Do not use code-prefix inference as final evidence.
3. Decide and implement the data model for the 233 pairing records: pairing records should carry pairing identity and route/evidence status, rather than being forced into an unrelated product family/category.
4. Expand technical attribute evidence for the 104 published products. Verify attribute completeness per product type before publishing more rows.
5. Verify or remove/replace the four unapproved media records and link current manufacturer documents to canonical models.
6. Keep the five Midea cable discrepancies and one legacy Daikin pairing ambiguity blocked until exact evidence is attached.
7. Re-run the same live duplicate, completeness and publication checks after approved data corrections.

## Safety boundary

No production product records were changed during this audit. No product status was promoted and no compatibility decision was inferred. Stage 3A must not be reported as “all products sorted” until the classification, evidence and publication gaps above are addressed or explicitly accepted as restricted exceptions.
