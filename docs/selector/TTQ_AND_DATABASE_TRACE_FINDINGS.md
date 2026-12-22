# Stage 1 — TTQ and database trace findings

**Branch:** `feat/selector-architecture-audit-and-regression`  
**Audit date:** 22 December 2026  
**Status:** Findings recorded; Stage 1 remains open. No production changes.

## TTQ scope — user clarification

The TTQ implementation must reproduce the existing workbook logic **as it is, and nothing more**.

Do not add:
- new configuration rules or combinations;
- additional compatibility checks;
- new substitutions or engineering assumptions;
- extra configuration dimensions or validation rules;
- inferred manufacturer approvals;
- alternative matching logic intended to resolve workbook limitations.

The source workbook is the specification for TTQ behaviour. Preserve its selection inputs, identification-string construction, lookup ranges, returned kit components, refnet quantity lookup and the stated RZASG-to-RZAG pipe-run note exactly. Do not reinterpret the workbook's behaviour.

If the existing workbook produces ambiguous or first-match results, preserve that behaviour for parity and document the limitation. Do not silently improve or correct it as part of the TTQ rebuild. Any future change to workbook behaviour must be a separately authorised scope.

## TTQ source audit

Source: `AC_Quick_Selector_Controlled_Master_v1.xlsx`, sheets `TTQ Calculator` and `TTQ Back Door`.

### Extracted configuration coverage

The data block runs from source row 26 to 172 and contains 147 populated configurations (the extraction workbook's 148 count includes its header). All 147 populated records have values in the ten core fields: manufacturer, TTQ type, indoor type, duty, indoor model, condensing unit, refnet, refnet quantity, fascia and controller.

Counts:
- Manufacturer: Daikin 133; Midea 14.
- Type: Twin 74; Triple 36; Quad 37.
- Indoor type: Ducted 26; Cassette 25; Ceiling Suspended 22; Compact Cassette 21; Slim Duct 17; Ducted Floor Standing 17; Floor Standing 5; Under Ceiling Cassette 4; Wall Mount 4; Ceiling & Floor 3; High COP Cassette 2; High Static Duct 1.

### Existing lookup behaviour

- `TTQ Calculator` concatenates four selected values into an identification string and uses XLOOKUP against full columns on `TTQ Back Door`.
- Kit outputs (indoor units, condensing unit, fascia, controller and refnet) are retrieved from the first matching identification string.
- Refnet quantity is separately looked up by refnet code.
- The source contains a note allowing an RZASG condensing unit to be swapped for RZAG for pipe runs greater than 50. Preserve this note and its exact workbook context; do not extend it into a general rule.
- The workbook uses XLOOKUP and array formulas. Reimplementation must reproduce the observable workbook outputs and lookup behaviour, including first-match behaviour.

### Duplicate lookup keys — parity limitation

The legacy identification string is not unique across all 147 populated rows. There are 43 duplicated identification strings.

Examples:
- `DTwCa5+5`: source rows 75 and 124.
- `DTwCC5+5`: rows 76 and 125.
- `DTrCa3.5+3.5+3.5`: rows 81 and 130.
- `DQuCa3.5+3.5+3.5+3.5`: rows 93, 112, 142 and 161.

These duplicates are documented as existing workbook behaviour, not a mandate to redesign the key. The rebuilt TTQ must retain the same lookup result as the workbook for the same inputs. The duplicate-key limitation must be visible in the audit and regression fixtures, but must not be resolved by introducing new logic.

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
4. TTQ workbook parity fixtures covering all workbook inputs and outputs, including duplicate-key first-match behaviour. No new TTQ logic is in scope.
5. Full migration inventory and history, every relevant RPC body/grant/caller, and complete RLS policy review.
6. Final regression fixture coverage and test execution plan.

No migration, data mutation, RLS change or deployment was performed. Stage 1 is not signed off.
