# Selector regression test register

Status: baseline register — 22 December 2026  
Owner: ACtoolKit selector implementation  
Execution policy: required for every selector/configuration change; record commit SHA, environment, result and evidence.

| ID | Area | Scenario | Expected result | Type | Status |
|---|---|---|---|---|---|
| SEL-001 | Entry | Open selector without room sizing | Single-split and multi-split journeys are available | UI | Not run |
| SEL-002 | Handoff | Room sizing to single-split | Required capacity and sizing context are preserved | Integration | Not run |
| SEL-003 | Handoff | Room sizing to multi-split | Every room, name and capacity is preserved | Integration | Not run |
| SEL-004 | State | Switch system type | Only incompatible equipment selections are reset | Integration | Not run |
| CAT-001 | Catalogue | Browse by system type | Correct products grouped by structured system type | Integration | Not run |
| CAT-002 | Catalogue | Switch indoor/outdoor role | Correct equipment role and products are displayed | UI | Not run |
| CAT-003 | Product detail | Open product | Related indoor/outdoor model pair appears near top when evidenced | UI | Not run |
| SS-001 | Single split | Select supported range | Only exact evidenced pairings are returned | Integration | Not run |
| SS-002 | Single split | Apply capacity requirement | Products below requirement are excluded; eligible larger products remain | Unit | Not run |
| SS-003 | Single split | Select each supported system type | Only evidenced pairings for that type are returned | Integration | Not run |
| SS-004 | Single split | Pairing evidence missing | Product is not recommended as a confirmed pairing | Unit | Not run |
| SS-005 | Single split | Distinct model suffix/generation | Suffixes remain distinct; no inferred generation pairing | Unit | Not run |
| MS-001 | Multi split | Select MXF | Only MXF-routed eligible indoor models appear | Integration | Not run |
| MS-002 | Multi split | Select MXM | Only MXM-routed eligible indoor models appear | Integration | Not run |
| MS-003 | Multi split | Select MWXM while under review | Route is visibly unavailable for confirmed configuration | UI | Not run |
| MS-004 | Multi split | Filter indoor style | Style filter does not lose or misclassify valid selections | Integration | Not run |
| MS-005 | Multi split | Assign rooms | Each room gets an eligible model meeting its own requirement | Integration | Not run |
| MS-006 | Multi split | Duplicate indoor model | Quantity and duplicate selections are preserved correctly | Unit | Not run |
| MS-007 | Multi split | Find outdoor candidate | Platform, exact SKU, port count and complete applicable rules are checked | Integration | Not run |
| MS-008 | Multi split | Individual connectability only | Must not be represented as full combination approval | Unit | Not run |
| MS-009 | Multi split | Missing combination/capacity evidence | Candidate is withheld or clearly marked pending technical validation | Unit | Not run |
| MS-010 | Multi split | Change platform | Invalid indoor/outdoor selections are cleared; room sizing remains | Integration | Not run |
| REV-001 | Review | Review completed system | Exact SKUs, quantities, room assignments and platform are preserved | Integration | Not run |
| REV-002 | Review | Outstanding conditions exist | Conditions and required technical checks remain visible | UI | Not run |
| DATA-001 | Data | Product has missing category | Not silently assigned a verified system type | Unit | Not run |
| DATA-002 | Data | Route contains unverified records | Unverified records are not selectable as approved | Unit | Not run |
| DATA-003 | Data | Database query fails | Error is visible and not presented as a normal empty result | Integration | Not run |
| DATA-004 | Data | Product identity verified, pairing unverified | Identity does not imply pairing approval | Unit | Not run |
| SEC-001 | Security | Unauthenticated selector read | Only intended public/verified data is exposed | Integration | Not run |
| SEC-002 | Security | Non-admin maintenance access | Admin-only functions remain protected | Integration | Not run |
| BUILD-001 | Build | Typecheck and production build | Both pass | CI | Not run |

## Execution record

For each run, append:
- Date/time and environment
- Branch and commit SHA
- Test IDs executed
- Pass/fail and observed output
- Database fixture/version or evidence reference
- Defect reference and retest commit

A build passing does not mark functional tests as passed. No test may be marked passed without execution evidence.
