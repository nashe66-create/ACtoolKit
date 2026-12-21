# Sprint 0 — Audit and baseline

**Status:** In progress  
**Purpose:** Establish a verified baseline before restructuring or rebuilding the remaining pages.

## Objective
Inspect the current application, Supabase schema/data, access policies, existing workflows and deployment path. Produce a practical implementation map and identify risks before Sprint 1.

## Scope
1. Inspect current route/navigation and page/component structure.
2. Map existing pages and distinguish working, partial, placeholder and missing functionality.
3. Review product/manufacturer/range and relationship data structures.
4. Review single-split RPC and multi-split combination data, including approval rules.
5. Review document/evidence access and relevant RLS policies.
6. Review authentication, user profiles and admin role checks.
7. Review build scripts, TypeScript configuration and deployment configuration.
8. Identify reusable components and duplication.
9. Establish available checks and baseline results.

## Known baseline from prior work — verify during this sprint
- React + TypeScript + Vite application deployed through a Cloudflare Worker static-assets setup.
- Supabase is the central data source.
- Home page has been rebuilt as a task-focused dashboard.
- Room calculator uses a simplified volume-based estimate; workbook equivalence has not yet been verified.
- System selector supports Sensira and Comfora single-split options and retains calculator capacity filtering.
- The selector uses an approved single-split RPC.
- Multi-split approved-combination data was previously empty; the admin panel supports authoring combinations, but the validation and governance workflow needs review.
- Product document querying previously encountered a PostgREST/RLS recursion error.
- Product detail lookup was adjusted to accept verified and approved source statuses.

## Audit checklist
- [ ] Read current app entry point and navigation.
- [ ] Inventory page and component files.
- [ ] Inspect shared styles and design patterns.
- [ ] Inspect package scripts and TypeScript/build configuration.
- [ ] Inspect Supabase migrations/schema and relevant RPCs.
- [ ] Inspect RLS policies for products, relationships, documents, combinations and profiles.
- [ ] Check current record counts and status distribution for key data tables.
- [ ] Inspect the admin workflow and role enforcement.
- [ ] Identify broken links, dead-end routes and placeholder pages.
- [ ] Run available checks where possible and record exact output.
- [ ] Produce Sprint 0 findings and Sprint 1 implementation backlog.

## Decisions
- Do not start a broad structural refactor until the audit identifies what can safely be reused.
- Keep existing working flows operational while the interface is rebuilt.
- Do not mark multi-split combinations approved without authoritative evidence and validation.
- Do not describe the room calculator as ACR Bible/workbook-equivalent until its source formula is verified.

## Findings
_To be completed from repository and database inspection._

## Implementation log
_No implementation changes planned for this audit beyond documentation and safe baseline fixes approved by evidence._

## Tests and results
_To be recorded. A deployed Worker version is not proof that all pages or flows have passed tests._

## Risks and open questions
_To be completed during audit._

## Sprint exit criteria
- Current app/page inventory documented.
- Data model and critical access rules documented.
- Known defects and risks prioritised.
- Sprint 1 scope is specific, sequenced and grounded in the audit.

## Audit findings — 21 December 2026

### Repository and application structure
- The application is React + TypeScript + Vite, with Cloudflare Workers Static Assets deployment configuration.
- The current app is still concentrated in `src/App.tsx` (about 38 KB). It owns navigation, Supabase queries, product detail loading, workbook import, authentication and multiple page render branches. This is a clear maintainability and regression risk as more pages are rebuilt.
- Existing dedicated components are `RoomCalculator`, `SystemSelectorPanel`, `DataReviewPanel` and `MultiSplitAdminPanel`. There is no separate page/service/hooks structure yet.
- Current navigation includes Overview, Product catalogue, Room calculator, System selector, Compare models, Compatibility, Data review and Workbook import.
- The homepage is already task-focused. Product catalogue, compare and compatibility remain implemented within the monolithic app file; inspect their complete render paths and interaction states before changing them.
- `package.json` provides `build` (TypeScript build plus Vite build) and `typecheck`. These checks have not yet been run in this audit.

### Data model and live record counts
Live Supabase counts queried on 21 December 2026:
| Table | Rows |
|---|---:|
| product_models | 259 |
| product_relationships | 13 |
| multi_split_approved_combinations | 0 |
| product_model_documents | 7 |
| documents | 5 |
| product_model_candidates | 709 |
| user_profiles | 1 |

The public catalogue query in `App.tsx` reads product models with `source_status` verified or approved. The app classifies system type using model-code prefixes, with product_type fallback. This is useful as a current presentation heuristic, but should not become the permanent source of truth: system type should be a maintained canonical data field.

### Access-control observations
- Product model RLS permits anonymous reads only for verified/approved records; authenticated reads are broader.
- Product relationship RLS permits anonymous reads only for approved records with confirmed/conditional compatibility. The compatibility UI query includes verified and approved statuses, so verify the behaviour separately for anonymous and authenticated users.
- Multi-split public read policy permits verified/approved combinations with confirmed/conditional compatibility. Admin writes require an active product_admin or system_admin profile.
- Candidate review reads require an active product_admin or system_admin profile. The user_profiles table has a self-read policy, which supports the current client-side role lookup pattern.
- Documents have an anonymous policy that checks linked verified/approved product models. The product_model_documents anonymous policy checks current documents. These policies query each other through related tables; this is a likely explanation for the previously observed PostgREST recursion error and needs a targeted reproducible test and policy redesign before document access is relied upon.
- Authenticated document and model-document SELECT policies are currently broad (`true`). Review whether that is intended for every authenticated role.

### Data and workflow risks
- Multi-split combination table currently contains zero rows. The public selector therefore has no approved combinations to display. This is a data readiness gap, not a front-end defect.
- There are 13 product relationships, but the app's public RLS policy is stricter than its UI query. Confirm intended publication statuses and consistency.
- The multi-split admin UI allows the user to choose `verified` or `approved` at entry time. This may bypass a distinct reviewer approval workflow unless the role is deliberately trusted to approve. Decide whether authoring and approval should be separate permissions/actions.
- Workbook import is hash-gated to a specific workbook and preserves source rows/formulas/cached values. Its UI invokes an Edge Function named `import-full-workbook`; confirm that the deployed function exists and that its authentication/authorization checks match the UI. The repository tree lists a different function folder, `import-ac-quick-selector`, so this needs reconciliation.
- Room calculator currently uses volume × 40 W/m³ plus fixed heat-source allowances (people 150 W, printer 250 W, computer 200 W, coffee machine 500 W). The component labels this as the AC Quick Selector workbook method. Verify the workbook formulas and allowances directly before retaining that claim as confirmed.
- Product detail query loads product_model_documents and related documents in parallel; its RLS behaviour is a priority test.
- System type is inferred from model code in the app. This should be migrated towards canonical product metadata, with a controlled fallback for legacy records.

### Immediate Sprint 0 follow-up
1. Inspect the complete page render branches and CSS to map actual working/placeholder states.
2. Verify the Edge Function name and deployed function inventory.
3. Reproduce document query behaviour as anon and authenticated; correct policy recursion safely if confirmed.
4. Check the workbook's Quick Calc sheet formulas directly.
5. Run `npm run typecheck` and `npm run build` from a local checkout if available; record exact results.
6. Turn findings into Sprint 1 tickets, keeping the initial scope to shared app shell/design tokens and extraction of page boundaries without changing business logic.

## Current sprint status
Audit is partially complete. Repository inventory, key component review, live table counts and selected RLS policies have been inspected. The remaining checks above are still open; Sprint 0 is not yet closed.
