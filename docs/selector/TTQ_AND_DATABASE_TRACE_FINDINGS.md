# Stage 1 — TTQ and database trace findings

**Branch:** `feat/selector-architecture-audit-and-regression`  
**Audit date:** 22 December 2026  
**Status:** Findings recorded; Stage 1 remains open. No production changes.

## TTQ source audit

Source: `AC_Quick_Selector_Controlled_Master_v1.xlsx`, sheets `TTQ Calculator` and `TTQ Back Door`.

### Extracted configuration coverage

The data block runs from source row 26 to 172 and contains 147 populated configurations (the extraction workbook's 148 count includes its header). All 147 populated records have values in the ten core fields: manufacturer, TTQ type, indoor type, duty, indoor model, condensing unit, refnet, refnet quantity, fascia and controller.

Counts:
- Manufacturer: Daikin 133; Midea 14.
- Type: Twin 74; Triple 36; Quad 37.
- Indoor type: Ducted 26; Cassette 25; Ceiling Suspended 22; Compact Cassette 21; Slim Duct 17; Ducted Floor Standing 17; Floor Standing 5; Under Ceiling Cassette 4; Wall Mount 4; Ceiling & Floor 3; High COP Cassette 2; High Static Duct 1.

### Critical duplicate-key finding

The legacy calculator's identification string is built from manufacturer code + TTQ code + indoor-type code + duty combination. The Back Door contains **43 duplicated identification strings** across the 147 populated rows. These are not safe unique lookup keys.

Examples include:
- `DTwCa5+5`: source rows 75 and 124.
- `DTwCC5+5`: rows 76 and 125.
- `DTrCa3.5+3.5+3.5`: rows 81 and 130.
- `DQuCa3.5+3.5+3.5+3.5`: rows 93, 112, 142 and 161.

A lookup on the current key can therefore return the first matching record while hiding a different indoor SKU, condensing unit, refnet, fascia or controller in another row. The TTQ selector must not use this key as a unique configuration identifier. A replacement key must include enough exact configuration dimensions to distinguish the rows, and duplicates must be adjudicated rather than silently deduplicated.

### Formula behaviour and risks

- `TTQ Calculator` concatenates four selected values into an identification string and uses XLOOKUP against full columns on `TTQ Back Door`.
- Kit outputs (indoor units, condensing unit, fascia, controller and refnet) are retrieved from the first matching identification string.
- Refnet quantity is separately looked up by refnet code.
- The source contains a note allowing an RZASG condensing unit to be swapped for RZAG for pipe runs greater than 50; this is a conditional substitution and must not be applied without recording the condition.
- The workbook uses XLOOKUP and array formulas. Formula outputs in this file are not treated as manufacturer evidence.
- All three TTQ types remain in scope per user decision.

### TTQ disposition

All 147 rows are retained as legacy configuration candidates. None is promoted to approved configuration solely because it appears in the workbook. The duplicate-key families are blockers until exact configuration identity and all kit components are checked against manufacturer documentation or approved technical evidence.

## Database function and access trace

Live Supabase inspection identified:
- `get_release1_single_split_options(p_range text, p_capacity_kw numeric)` returns indoor/outdoor model codes and technical attributes. It is marked `SECURITY DEFINER`, with `search_path=public, pg_temp`.
- `is_public_product_document(p_document_id uuid)` is also `SECURITY DEFINER`, with `search_path=public`.

The SECURITY DEFINER functions require explicit review of execute grants, owner, function body, row-level access assumptions and caller context before any policy change. The configured search path is constrained, but that alone does not complete the security review.

Previously inspected RLS policies show unrestricted authenticated SELECT on product models and relationships, and broad authenticated read access on multiple product/evidence tables. This conflicts with the agreed rule that ordinary sales users see verified/approved data only. Duplicate public SELECT policies exist on `multi_split_combination_rules` with the same active status predicate.

## Stage 1 blockers remaining

1. Field-by-field manufacturer evidence decisions for all 47 workbook conflicts and 92 anomalies.
2. Exact canonical product-model and relationship ID mapping for all 289 Daikin candidates. Existing combined pairing records must be distinguished from component product records.
3. Row-level multi-split route and combination validation; MXM individual connectability is not complete combination approval.
4. TTQ duplicate-key adjudication and component-level evidence validation.
5. Full migration inventory and history, every relevant RPC body/grant/caller, and complete RLS policy review.
6. Final regression fixture coverage and test execution plan.

No migration, data mutation, RLS change or deployment was performed. Stage 1 is not signed off.
