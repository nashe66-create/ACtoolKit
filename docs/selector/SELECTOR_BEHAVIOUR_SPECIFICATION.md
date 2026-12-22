# ACtoolKit selector behaviour specification — Stage 1

Status: proposed behaviour baseline; implementation not started  
Branch: `feat/selector-architecture-audit-and-regression`  
Basis: legacy AC Quick Selector workbook, extracted workbook audit, named Daikin evidence decisions and current Supabase/code audit.

## 1. Entry and room sizing

- User may enter the catalogue directly or start with room sizing.
- Room sizing remains an estimate using the legacy ACR formula: room volume × 40 W/m³ plus 150 W/person, 250 W/printer, 200 W/computer and 500 W/coffee machine.
- Dimensions must be finite and greater than zero. Heat-source quantities must be finite and non-negative; invalid input must be reported, not silently coerced to zero.
- Keep full numeric precision for matching. Two decimal places are display formatting only.
- Single-split uses the room being served. Multi-split retains a separate load and room identity for each room. A sum of room loads is contextual only and is not compatibility evidence.
- Display the workbook caveat: preliminary guidance; an on-site engineer must verify capacity.
- Changing between single- and multi-split must preserve room inputs and invalidate only equipment selections that are no longer applicable.

## 2. Catalogue navigation

- Primary navigation is by system type, not by indoor/outdoor role.
- After choosing a system type, the user may filter/choose equipment role: indoor, outdoor, complete pairing/system, or accessory.
- A product can appear under more than one system type only where an explicit, evidenced relationship supports it.
- Do not use model-code prefixes as the authoritative product classification. Prefix parsing is permitted only for candidate triage.
- Unclassified products remain searchable in an appropriately labelled review area, not silently assigned to a confirmed type.
- Product detail shows related indoor/outdoor model(s) near the top, with exact relationship type and evidence state. Then show performance, electrical, dimensions, installation, controls/accessories, documents and source evidence.

## 3. Single-split

- User chooses manufacturer, system type, range and indoor/outdoor role as appropriate.
- Capacity filtering uses the unrounded room requirement and the correct nominal cooling capacity attribute.
- A candidate is selectable only where the exact indoor and outdoor SKUs have a confirmed, in-scope pairing record.
- Model generation, suffix, finish, regional variant and capacity class remain distinct. No pairing may be inferred from a shared family or matching nominal capacity.
- If product identity is verified but pairing is missing, show product catalogue information but do not offer it as a confirmed system.
- If pairing evidence conflicts or is under review, block quote-ready selection and explain why.
- Do not limit the future architecture to Sensira and Comfora; range expansion is data/evidence-led and must not enable unverified candidates.

## 4. Multi-split

- User chooses a manufacturer and an explicit platform/range. Platform choices are data-driven but only enabled for confirmed configuration when the platform has sufficient evidence.
- Indoor choices must be valid for the selected platform, exact SKU and system type. Room-assignment mode must check each indoor unit against that room's own calculated requirement.
- Preserve duplicate model selections and quantities; a repeated SKU in two rooms is two indoor units.
- The system must check the selected outdoor unit's port count and maximum indoor-unit count, platform-specific indoor/outdoor connectability, and a complete combination rule.
- Individual connectability does not establish a valid complete combination.
- The complete combination key must be generated from canonical platform-specific group identifiers, not ad-hoc model prefix logic in the UI.
- Display connected indoor nominal capacity, outdoor nominal capacity, correction ratio and any sourced platform constraints. Until a documented pass/fail envelope exists, ratio is informational only.
- No exact combination match means no confirmed outdoor recommendation. Explain no supported combination was found and route to technical review.
- Any selected indoor marked incompatible blocks the complete configuration.
- Changing platform clears incompatible indoor/outdoor selections but preserves room sizing.
- MXF can use current approved combination rules, subject to reconciliation with legacy keys/evidence. MXM cannot be marked complete-approved until full combination evidence exists. MWXM remains unavailable for confirmed configuration while under review.

## 5. Twin / triple / quad

- Treat TTQ as its own complete-system configuration type, not as an ordinary multi-split or several independent single-splits.
- Select exact indoor group, quantity, outdoor unit, refnet/branch component and quantity, fascia and controller as applicable.
- A quote-ready result requires an exact complete configuration record and all mandatory component dependencies.
- Do not infer a valid TTQ by adding capacities or by reusing a multi-split rule.

## 6. Technical data and accessories

- Show exact model-specific values and units for nominal cooling/heating, pipe sizes, maximum pipe run/elevation where evidenced, electrical supply/phase, fuse, cable, refrigerant pre-charge and additional charge, controller, Wi-Fi, panel and mandatory accessories.
- Distinguish included, optional and mandatory components.
- Preserve installation restrictions (including orientation) as conditions.
- Missing technical data is labelled unavailable. Never copy values from a related model without explicit evidence.
- Conflicting safety/installation-critical attributes block quote-ready output until resolved.

## 7. Result and review

A configuration result must return:
- selected exact model codes, quantities and room assignments;
- system type, manufacturer, range/platform;
- room load(s), equipment nominal capacity and any capacity/ratio metrics as separate values;
- compatibility decision and scope;
- evidence references/status for the decisive rules;
- mandatory/optional accessories and controls;
- installation conditions and unresolved warnings;
- a human-readable explanation of why the configuration passed or was blocked.

A result can be in one of three states:
- `eligible`: all required evidence and rules pass;
- `blocked`: a known rule fails or required evidence is absent/conflicting;
- `needs_technical_review`: data is insufficient to make a confirmed decision.

Only `eligible` can be presented as a confirmed quote-ready configuration.

## 8. Data, security and failure behaviour

- Read failures are errors, not empty catalogues. Show a retryable error state.
- Unverified/under-review/rejected/obsolete rows cannot be returned as approved options.
- Admin data-review operations remain restricted to authorised roles.
- Configuration decisions must be server/data-rule backed and reproducible; the UI may format results but must not make compatibility decisions.
- Evidence records must identify source document, revision/date and page/table/row where available.
- All rule changes require automated tests and the manual regression register.

## 9. Out-of-scope or blocked pending evidence

- No global Daikin compatibility claim beyond the reviewed evidence.
- No complete MXM or MWXM approval based solely on individual connectability or route presence.
- No invented correction-ratio thresholds.
- No automatic import/approval of all legacy workbook candidates.
- Ventilation, air purifier and mobile AC remain separate product journeys unless a dedicated, verified sizing/configuration method is established.
