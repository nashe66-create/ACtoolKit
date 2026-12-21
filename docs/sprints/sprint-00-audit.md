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
