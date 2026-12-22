# ACtoolKit product-type and evidence matrix

Audit date: 22 December 2026  
Branch: `feat/selector-architecture-audit-and-regression`  
Purpose: Stage 1 decision baseline. This is a source-coverage and target-behaviour matrix, not a claim that every listed model is approved.

## Classification contract

The catalogue navigation must be based on **system type**. Within a system type, the user can choose the equipment role: indoor unit, outdoor unit, complete pairing/system, or required accessory. A product may have multiple system associations only where an exact documented relationship supports them.

| System type | Equipment roles | Legacy workbook coverage | Minimum data required before quote-ready selection | Compatibility rule |
|---|---|---|---|---|
| Wall mount | Indoor, outdoor, complete pairing, controller/accessory | Daikin and Midea wall-mount sheets | Exact indoor/outdoor codes, nominal cooling/heating capacity, controller, Wi-Fi/options, liquid/gas pipe sizes, max pipe run, electrical supply/fuse/cable, refrigerant pre-charge and additional g/m | Exact indoor/outdoor pairing, generation and capacity; accessories/controls scoped to exact models |
| Cassette | Indoor, outdoor, panel, controller, complete pairing | Daikin and Midea cassette sheets | Exact indoor/outdoor/panel/controller codes, nominal capacity, pipe sizes/run, electrical, refrigerant, required panel and controls | Exact pairing plus panel/controller requirements |
| Compact cassette | Indoor, outdoor, panel, controller, complete pairing | Explicit Midea compact cassette records and Daikin FFA-type records in workbook | Exact codes, panel, controller, capacity, pipe/electrical/refrigerant data | Exact pair and mandatory accessory compatibility |
| Under-ceiling cassette | Indoor, outdoor, controller, complete pairing | Daikin catalogue type/code family present | Exact equipment role/codes, capacity, installation clearances, pipe/electrical/refrigerant data | Exact pairing and mounting/installation conditions |
| Ceiling suspended | Indoor, outdoor, controller, complete pairing | Daikin FHA and Midea ceiling/floor coverage | Exact codes, capacity, controller, pipe/electrical/refrigerant data, orientation/clearance | Exact pairing and installation orientation |
| Floor standing | Indoor, outdoor, controller, complete pairing | Daikin floor-standing families and Midea ceiling/floor sheet | Exact codes, capacity, controls, pipe/electrical/refrigerant data, clearances | Exact pairing and installation conditions |
| Concealed floor standing | Indoor, outdoor, complete pairing | Daikin FNA candidate records | Exact codes and role, capacity, static/airflow/installation details, pipe/electrical/refrigerant data | Exact pairing; do not infer from prefix or adjacent floor-standing family |
| Slim duct / ducted | Indoor, outdoor, controller, accessory, complete pairing | Daikin ducted and Midea ducted sheets | Exact codes, nominal capacity, external static pressure/airflow where available, controller, pipe/electrical/refrigerant data, installation orientation | Exact pair and installation/accessory conditions |
| High-static duct | Indoor, outdoor, controller, accessory, complete pairing | Daikin high-static candidate families | Exact codes, capacity, external static pressure, airflow, controls, electrical and refrigerant data | Exact pair; do not treat as generic ducted |
| Multi-split | Indoor, outdoor, platform, complete combination, branch/connector accessories | Daikin and Midea multi-split sheets and lookup tables | Platform, exact indoor/outdoor SKUs, nominal capacity, port/max unit count, combination key/rule, connected capacity, correction ratio, pipe and installation conditions | Complete platform-specific combination rule required; individual connectability is insufficient |
| Twin / triple / quad (TTQ) | Indoor group, outdoor unit, refnet/branch, fascia, controller, complete system | TTQ back door and extracted TTQ configurations; legacy records include Midea twin/triple/quad | Exact group of indoor models and quantities, condensing unit, refnet type/quantity, fascia, controller, duty/capacity, electrical/pipe/refrigerant conditions | Exact complete configuration record; no inference by summed capacity alone |
| Ventilation / VAM | Ventilation unit, controls/accessories | Daikin VAM sheet and ventilation calculator | Exact model, airflow/duty, external static pressure, electrical, controls, accessories and installation constraints | Ventilation sizing/rules separate from comfort cooling selector |
| Air purifier | Unit, filter/accessories | Sheet exists but no populated extracted product records | Exact current catalogue and filter/accessory data required | Not enabled until populated and evidence verified |
| Mobile AC | Complete appliance, accessories | Midea Mobile sheet | Exact model, cooling capacity, electrical, condensate/exhaust requirements, included accessories | Standalone appliance; not a split-system pairing |

## Evidence state rules

| State | Catalogue visibility | Selector behaviour | Quote/review behaviour |
|---|---|---|---|
| Verified identity + verified exact compatibility | Visible | Selectable for the matching system/platform and within capacity rules | Eligible, subject to technical conditions |
| Verified identity, compatibility missing | Visible as product | Not selectable as a confirmed system pairing | Explain pairing evidence is missing |
| Legacy workbook candidate only | Visible only in review/candidate workspace, not approved catalogue | Not selectable | Block quote-ready recommendation |
| Conflicting evidence | Visible with conflict status to authorised reviewer | Block affected recommendation/attribute | Show unresolved conflict and source references |
| Under review / unverified / rejected / obsolete | Status-appropriate visibility | Not selectable as confirmed | Explain status; no silent fallback |
| Individual multi-split connectability only | Indoor/outdoor records may be visible | May be shown as a technical candidate only; cannot pass complete configuration | Block confirmed review/quote until complete combination is approved |

## Important source-specific decisions

### Daikin named single-split review (289 candidates)

- Sensira: supported 2026 FTXF-F/RXF-F and FTXF-F/RXF-D9 pairings. Proposed FTXF-J indoor generation is contradicted by the exact FTXF-F/RXF-J table for 20–42; 50/60/71 J remains open.
- Comfora: FTXP-N/RXP-N9 supported for listed classes; 2027 P generation remains unverified; full SKU suffix mapping required.
- Stylish: only FTXA-CB/RXA-A8 black 20/25/35 supported by the reviewed exact table; other finishes and 42/50 remain open.
- Perfera: standard A-generation/RXM table supports 25/35/50; 20/42/60/71 and RZAG long-pipe pairings need dedicated evidence. 35 is 3.5 kW, not 3.4.
- Emura: historical MW/MS source does not prove candidate AB9/AS9/AW9 exact pairings.
- Ururu Sarara: FTXZ-N/RXZ-N 25/35/50 supported; candidate shortened codes need canonical full-SKU mapping.

These are scope-limited findings from the supplied evidence review, not a complete global catalogue.

### Multi-split

- MXF: live data has four outdoor models, 12 SKU routes, 12 connectability records and nine operational/manufacturer-approved combination rules.
- MXM: live data has nine outdoor models, 69 SKU routes and 335 connectability records, but zero approved complete combination rules. Do not mark full configuration approved.
- MWXM: under review, three outdoor models, four SKU routes and zero connectability/combination records. Keep unavailable for confirmed configuration.
- Legacy back-door rows must be partitioned by manufacturer, platform/range and Standard/Eco block. Do not import the 1,178 extracted rows as one undifferentiated compatibility matrix.

## Data model implications

At minimum, the future configuration contract must keep distinct:
1. Product identity and canonical SKU.
2. System type and equipment role.
3. Range/platform and manufacturer.
4. Nominal performance attributes.
5. Exact pairing / connectability / complete combination scope.
6. Accessory and control dependencies.
7. Technical installation attributes and conditions.
8. Evidence provenance, revision, review status and effective date.

The UI must consume a configuration result and its reasons; it must not implement independent prefix-based or family-based compatibility decisions.
