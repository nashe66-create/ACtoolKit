# ACtoolKit rebuild roadmap

## Objective
Rebuild the remaining ACtoolKit pages around the task-focused home page, using one consistent interface and a shared, trustworthy product-intelligence foundation.

## Delivery principles
- Keep Supabase as the source of truth for product, manufacturer, compatibility, system-combination, document and permission data.
- Build in small, reviewable increments. Preserve working functionality and a rollback point.
- Reuse shared components and data-access services rather than implementing separate logic on each page.
- Show only evidence-backed product and compatibility information. Do not present incomplete multi-split data as approved.
- Record decisions, findings, implementation changes, tests and outstanding risks in the sprint files under `docs/sprints/`.

## Workstreams
### Sales workspace
Room calculator; system selector; product catalogue; model comparison; compatibility checker; ventilation and other sizing calculators; multi-split selector; installation materials.

### Product intelligence
Products and models; manufacturers and ranges; system types; product relationships; approved system combinations; accessories and controls; technical documents and evidence; data quality and provenance.

### Administration
Product data review; workbook/import workflow; compatibility and system-combination management; manufacturer/range management; document/evidence management; roles and permissions.

## Sprint sequence
| Sprint | Focus | Main outcome |
|---|---|---|
| 0 | Audit and baseline | Verified map of current app, database, permissions, workflows, risks and tests |
| 1 | Design system and app shell | Shared layout, navigation, typography, spacing, controls and states |
| 2 | Catalogue and product detail | System-type-led catalogue and evidence-backed model detail |
| 3 | System selector and compatibility | Reliable complete-system selection and bidirectional compatibility |
| 4 | Model comparison | Consistent side-by-side technical comparison |
| 5 | Room and ventilation calculators | Calculator flows connected to selection |
| 6 | Multi-split and Twin/Triple/Quad | Validated combination selection and clear data gaps |
| 7 | Specialist tools | CO2, pipe-run and installation-material tools |
| 8 | Administration and imports | Governed data review, import and maintenance workflows |
| 9 | Regression and release | End-to-end QA, performance and deployment verification |

## Agreed architecture direction
Use a modular React + TypeScript structure with page-level components, shared layout/common/product components, dedicated data services, hooks, types and utilities. Align the final structure with the existing repository during Sprint 0 rather than forcing a rewrite prematurely.

## Connected user journeys
- Room calculator → system selector → product/system detail → compatibility → compare → documents.
- Catalogue → product detail → compatible equipment and accessories.
- Product detail → compare models.
- Multi-split selector → approved combination → product/system detail.

## Key constraints and known risks
- The multi-split approved-combination table currently has no validated rows. Do not infer approval from workbook front-sheet selections or incomplete back-door data.
- The room calculator currently uses a simplified volume-based estimate and assumed internal-gain values. Its formula must be checked against the source workbook before being treated as workbook-equivalent.
- Product document access has previously encountered an RLS recursion error; verify the current policy behaviour before relying on it.
- Confirm role/RLS behaviour for administrative screens.
- A successful deployment does not replace build, type-check and browser-level verification.

## Sprint governance
Each sprint must have a context file containing: objective, scope, current baseline, decisions, dependencies, implementation log, files changed, database changes, tests and results, deployment status, unresolved issues, and next steps. Update the sprint file as work progresses and close it only when its acceptance criteria are evidenced.

## Definition of done
- Acceptance criteria met and documented.
- Relevant build/type checks and targeted tests run, with results recorded honestly.
- Data provenance and permission behaviour checked where applicable.
- No unsupported compatibility or performance claims.
- Changes committed to GitHub; deployment status recorded separately from test status.
