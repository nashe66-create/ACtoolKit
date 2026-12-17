# Initial data model

Logical starting point only; this is not a deployed schema.

- Manufacturer: organisation that makes a product.
- Product category and product family: broad type and equipment grouping.
- Product model: manufacturer's model identity.
- Merchant item: internal stock or sales item, distinct from the manufacturer's model.
- Product identifier: alternate codes and aliases.
- Attribute definition and attribute value: typed technical fields, units, original and normalized values.
- Product relationship: accessory-for, replacement-for and other links.
- Compatibility rule: explicit assertion with conditions and evidence.
- Document and document version: manufacturer literature and revision history.
- Data source, evidence record and verification record: provenance and review history.

## Verification lifecycle
Suggested states: imported, enriched, under_review, verified, approved, superseded. Spreadsheet imports are not automatically verified. Preserve original source values and mark them unverified until reviewed.

## Compatibility states
Suggested states: confirmed, conditional, unverified, not_compatible. An accessory relationship is not proof of compatibility. Recommendations must use approved, evidence-backed rules.

## Roles
Sales users read approved data; technical reviewers verify specifications and compatibility; product administrators maintain catalogue and documents; commercial data has separate permissions; system administrators manage access.
