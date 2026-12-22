# Stage 2 — Secure Data and Configuration Engine

Branch: `feat/stage-2-secure-data-engine`  
Base: Stage 1 audit branch  
Project: `yeoakcafndmoqfqhevob`

## Scope and safety

Stage 2 starts with database access remediation, then builds the evidence-aware product/configuration service. This branch is isolated from `main`.

**No production SQL, grants, policies, data, or deployed application code have been changed by this Stage 2 start.** The SQL in this document is a proposed remediation design, not an applied migration. It must be exercised against a disposable Supabase branch/local database and verified before any production application.

## 1. Confirmed baseline

Read-only inspection of the live project on 22 December 2026 confirmed:

- RLS is enabled on all 35 public tables inspected; FORCE RLS is false.
- `product_models`, `product_relationships`, and `product_attribute_values` each have an authenticated SELECT policy with `USING (true)`.
- Other unconditional authenticated read policies exist on `compatibility_rules`, `data_sources`, `document_versions`, `documents`, `evidence_records`, `import_batches`, `import_rows`, `product_categories`, `product_families`, `product_identifiers`, `product_media`, `product_model_documents`, `sbs_items`, and `verification_records`.
- Admin-only policies already exist on candidate review, workbook source, compatibility review and multi-split management tables.
- `product_attribute_evidence` is intentionally writable by product admins through the client and has explicit admin INSERT/UPDATE/DELETE policies.
- `product_compatibility_evidence`, `product_compatibility_groups`, `product_model_compatibility_members`, and `product_model_replacements` are written by the compatibility admin panel and have admin ALL policies.
- `SystemSelectorPanel` currently reads the multi-split route tables; it does not write them.
- Anonymous and authenticated table grants are broad on many tables, including DML and TRUNCATE. RLS is the current row control; the grants are not least-privilege.

### Required access model

| Data class | anon | authenticated sales | product_admin / system_admin |
|---|---|---|---|
| Published product models | Read verified/approved | Read verified/approved | Read all statuses |
| Product relationships | Read verified/approved + confirmed/conditional | Same | Read all statuses |
| Product attributes | Read verified/approved values for published models | Same | Read all statuses |
| Product identifiers | Read identifiers only for published models | Same | Read all |
| Categories, families, manufacturers, attribute definitions | Read reference data | Read reference data | Read all |
| Product media | Read accepted media for published models | Same | Read all |
| Documents and model-document links | Read current/public docs for published models | Same | Read all |
| Evidence, imports, verification and workbook review data | No access unless explicitly public evidence policy applies | No access | Read review data |
| Candidate review | No access | No access | Read; writes via authorised review function |
| Admin-managed compatibility/evidence tables | Public verified/approved rows only | Public verified/approved rows only | Full access under admin policies |
| User profiles | No access | Own profile only | Own profile only; admin check must not expose other profiles |

No authorization decision may use user-editable `user_metadata`. Admin checks must use the existing `user_profiles` row tied to `auth.uid()`, with `active=true` and role in `product_admin`, `system_admin`.

## 2. Proposed policy remediation

### Product models
Replace the unconditional authenticated SELECT policy with:
- published rows where `source_status IN ('verified','approved')`; OR
- an active product_admin/system_admin profile for `auth.uid()`.

### Product relationships
Sales and anonymous users should see only rows where:
- relationship `source_status IN ('verified','approved')`;
- `compatibility_status IN ('confirmed','conditional')`;
- both linked product models are published.

Admins retain access to all review rows.

### Product attribute values
Sales and anonymous users should see only rows where:
- attribute value `source_status IN ('verified','approved')`;
- parent product model is `verified` or `approved`.

Admins retain access to all review rows.

### Related catalogue tables
- `product_identifiers`: gate by parent product status.
- `product_media`: gate accepted media by parent product status; admins see all.
- `documents`: preserve the current public-document predicate; add admin visibility for review documents.
- `product_model_documents`: require a current document and published parent product for sales; admins see all.
- `product_attribute_evidence`: public read only for verified/approved evidence attached to a verified/approved attribute and product; preserve admin write policies.
- `product_compatibility_evidence`: public read only verified/approved evidence; admins see all.
- `product_compatibility_groups`, `product_model_compatibility_members`, `product_model_replacements`: public read only verified/approved rows with published related product models; admins see all.
- `compatibility_rules`, `data_sources`, `evidence_records`, `import_batches`, `import_rows`, `document_versions`, `verification_records`, `workbook_sheets`, `workbook_source_rows`, and candidate review tables: admin-only unless an inspected application caller proves a specific published read requirement.
- Reference tables (manufacturers, product_categories, product_families, attribute_definitions) may remain readable if their contents are non-sensitive; confirm their row contents before final policy decision.
- `sbs_items`: restrict until the caller and intended sales use are confirmed.

### Grants
- Revoke all write privileges from `anon` on every public table; grant only SELECT where the corresponding public policy is intended.
- Remove broad authenticated DML from read-only tables.
- Retain authenticated DML only for tables with an existing admin-only write policy and an inspected client write caller: `product_attribute_evidence`, `product_compatibility_evidence`, `product_compatibility_groups`, `product_model_compatibility_members`, and `product_model_replacements`. RLS remains mandatory.
- Multi-split tables currently have admin policies but no selector write caller. Keep writes disabled for client roles until an actual admin workflow is implemented and tested.
- Never grant TRUNCATE to anon/authenticated.
- Preserve service_role and owner privileges; do not expose service_role credentials to the browser.

## 3. Function review

`public.get_release1_single_split_options(text,numeric)` is SQL, STABLE, SECURITY DEFINER, owned by postgres, with `search_path=public,pg_temp`; EXECUTE is granted to anon, authenticated and service_role.

Positive: pinned search path and explicit published product / confirmed relationship predicates.

Required changes before release:
- decide whether anonymous execution is required; current selector is an app feature and may not need it;
- if SECURITY DEFINER remains, treat it as a public API endpoint and retain strict row predicates;
- add deterministic ordering to each attribute/identifier lateral lookup (for example verified status then created_at/id) after checking duplicate data;
- add tests for anon, sales and admin contexts;
- do not replace it with SECURITY INVOKER until caller permissions and RLS joins are tested, because this could silently break the selector.

`is_public_product_document(uuid)` is also SECURITY DEFINER and callable by anon/authenticated. Inspect its body and callers as part of document policy work. `rls_auto_enable()` is postgres/service-role only.

## 4. Caller inventory

| Caller | Tables / RPCs |
|---|---|
| App catalogue/detail | user_profiles, product_models, manufacturers, product_relationships, product_attribute_values, product_media, product_model_documents |
| SystemSelectorPanel | multi_split_platform_routes, multi_split_outdoor_models, multi_split_indoor_outdoor_compatibility, multi_split_indoor_sku_routes, multi_split_combination_rules, get_release1_single_split_options |
| DataReviewPanel | product_model_candidates, candidate_review_evidence, candidate_review_events, user_profiles; writes through review-ac-candidates Edge Function |
| EvidenceManagementPanel | documents, product_attribute_values, product_attribute_evidence, user_profiles; direct admin evidence insert/update |
| ModelCompatibilityAdminPanel | product_models, product_compatibility_groups, product_model_compatibility_members, product_compatibility_evidence, product_model_replacements, user_profiles; direct admin inserts |

UI checks are not a security boundary. Every caller must be tested under anon, ordinary authenticated, product_admin and system_admin contexts.

## 5. Migration/test sequence

1. Export current policy, grant, function and row-count baseline.
2. Create a local/disposable Supabase branch matching the live schema and migration history.
3. Apply policy changes there only.
4. Apply least-privilege grants after confirming all direct client writes.
5. Test role matrix:
   - anon sees published catalogue only and cannot write;
   - sales sees published catalogue only and cannot access review/import/evidence internals;
   - product_admin and system_admin see review rows and can use the current admin write flows;
   - sales cannot insert/update/delete admin data;
   - no user can elevate role through user_metadata or direct profile writes.
6. Test every application caller, including nested selects and documents.
7. Test RPC outputs and failure modes; run Supabase security advisors.
8. Generate and review migration from the tested schema; include rollback SQL.
9. Only then consider a production migration. No production change is part of this branch preparation.

## 6. Stage 2 data/configuration engine after security

- Use explicit system type, equipment role, model identity, pairing identity and evidence status as separate fields.
- Keep the 246 manufacturer-evidence-blocked single-split candidates out of the sales catalogue.
- Preserve the exact workbook TTQ lookup behaviour, including Quad -> Double Twin / `Qu` and first-match duplicates.
- Multi-split quote eligibility requires approved full combination evidence. MXM individual connectability is not full-combination approval.
- Do not infer pairings from capacity or model prefixes.
- Keep source provenance and historical codes as aliases/history; canonical sales-facing codes follow the April 2026 Daikin Price Book where supported.

## 7. Stage 2 acceptance gates

- Sales cannot read unverified/under_review product, pairing, attribute, document or review data.
- Product admins retain intended review and write workflows.
- Anonymous users cannot perform writes.
- Broad table grants removed or justified.
- RPC function ACL and security-definer behaviour explicitly approved and tested.
- Existing published selector outputs remain unchanged unless an approved data/configuration decision requires a change.
- Automated RLS and caller tests pass.
- Migration and rollback reviewed before production application.

**Current status:** branch created; live baseline re-inspected; no schema or production changes applied. Next implementation step is to reproduce the current schema on a disposable database and implement/test the RLS and grant migration there.


## 8. Default privileges and secondary exposure findings

A further read-only check of `pg_default_acl` found broad default privileges for both object-creating roles `postgres` and `supabase_admin` in the public schema:
- new tables default to broad anon/authenticated privileges including DML;
- new sequences default to anon/authenticated read/write/usage;
- new functions default to anon/authenticated EXECUTE.

This means fixing current object grants alone would allow the same issue to reappear on future migrations. The migration design must also change default privileges for both object owners, then explicitly grant only the access required by each new API object. Function default privileges need particular care: new RPCs should not become public endpoints automatically.

The `is_public_product_document(uuid)` function was inspected. It is SECURITY DEFINER, pinned to `search_path=public`, and returns true only when a document is linked to a verified/approved product model. That supports the current anonymous public-document policy, but it must remain part of the function security review.

Additional unconditional authenticated SELECT policies identified:
- `sbs_items` — no current application caller identified; restrict until its intended sales use is confirmed.
- `product_media`, `documents`, `product_model_documents` — sales access should be restricted to accepted/current records attached to published product models.
- `evidence_records`, `import_batches`, `import_rows`, `verification_records`, `document_versions`, `compatibility_rules`, `data_sources` — admin-only unless a verified public use case is established.

Default-privilege SQL to include in the tested migration:

```sql
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated;
```

These statements are not yet applied. Existing explicit grants on current functions and tables must be inventoried and retained only where required.


## 9. Implementation progress — 22 December 2026

All work below is on `feat/stage-2-secure-data-engine`; no additional GitHub branch was created for this continuation.

- Added `supabase/migrations/20261222145000_stage2_sales_rls.sql` with role-aware product visibility, admin-only internal review reads, published-parent checks for identifiers/media/documents, membership/replacement scoping, least-privilege browser write grants, and default-privilege revocation.
- Corrected the room calculator to reject invalid, negative, fractional or non-numeric heat-source quantities rather than silently treating invalid input as zero.
- Corrected the multi-split selector so outdoor candidates require a complete combination rule. Individual MXM connectability is no longer treated as complete configuration approval; MXM remains blocked until complete-combination evidence is loaded.
- Added `.github/workflows/stage-2-build.yml` to run the TypeScript/Vite build on pushes to this branch and pull requests to main.
- The existing catalogue is already system-type-first, with indoor/outdoor/equipment-role filtering after system type selection. The product detail page already places related indoor/outdoor relationships immediately below the product hero. These areas need regression verification rather than being described as newly implemented.

### Not yet accepted / blockers

- The SQL migration has **not** been applied to the live Supabase project. The only available database is the live project; creating a disposable Supabase branch requested a cost confirmation and the user has instructed not to create another branch. Do not apply untested security changes to production.
- GitHub Actions build validation now passes after removing npm cache configuration that required a lockfile absent from this repository. The workflow completed successfully on commits `cf6b810` and `59d4672`; TypeScript/Vite build gate is green.
- Authenticated role tests after the migration are outstanding: ordinary sales, product_admin, system_admin, plus anon. The earlier live baseline confirmed the defect, but it is not a post-fix test.
- The migration's broad table-write revocation still requires a complete caller/grant audit. The known direct admin writes are `product_attribute_evidence`, `product_compatibility_evidence`, `product_compatibility_groups`, `product_model_compatibility_members`, `product_model_replacements`, and `multi_split_approved_combinations`; candidate review uses an Edge Function. The migration revokes PUBLIC/anon/authenticated default EXECUTE for newly created functions; existing function EXECUTE grants still require explicit review. `multi_split_approved_combinations` has an existing product-admin ALL policy and is included in the restored direct-write grant.
- The full MXM combination evidence is not present. The selector now explicitly blocks the current Sensira group-code mapping from being reused for MXM; this is an intentional quote-block, not a software defect to bypass.
- The 246 single-split candidates still require manufacturer evidence and remain blocked.
- TTQ parity still requires an executable implementation test against the workbook's first-match semantics; workbook formula recalculation in LibreOffice is not accepted as proof.

**Stage 2 is in implementation, not complete.** Completion requires the migration to pass in a safe test database, a successful build, role and selector regression tests, and closure of the evidence/configuration acceptance gates. No production migration or deployment is authorised by this document.


## 10. CI validation update — 22 December 2026

- Initial workflow runs failed before dependency installation because `actions/setup-node` npm caching requires a lockfile, and this repository has no package lock. Removed the cache setting; no dependency or application files were changed for this fix.
- GitHub Actions runs on commits `cf6b810` and `59d4672` completed successfully. The TypeScript/Vite build job passed.
- Selector hardening: `SystemSelectorPanel.tsx` now returns no multi-split outdoor candidates for MXM until a route-specific complete-combination group-code mapping and manufacturer/operational evidence are available. MXF retains its explicit Sensira group-key matching.
- Live Supabase inspection confirms two existing public-schema functions currently have EXECUTE granted to anon/authenticated: `get_release1_single_split_options(text,numeric)` and `is_public_product_document(uuid)`. Their access is not changed by the current migration. They require explicit function security review and tests; default privileges only affect future functions.
- The application write-caller inventory has confirmed direct writes in the two admin panels listed above. Continue repository-wide audit before accepting schema-wide write revocation.

**Updated status:** application build is green; the database migration and role-based security tests remain unaccepted. No production database changes or deployment have been made.


## 11. Direct-write caller audit update — 22 December 2026

A repository-wide source-file inventory identified one additional browser-side admin write path in `MultiSplitAdminPanel.tsx`: inserts into `multi_split_approved_combinations`. The live policy inspection confirmed an existing product_admin/system_admin ALL policy and a public read policy limited to verified/approved confirmed/conditional records. The migration now explicitly restores authenticated DML on this table so that the existing admin workflow is not broken by the schema-wide write revoke.

The migration's default function privileges now also revoke EXECUTE from `PUBLIC`, as well as anon/authenticated, for future functions created by the two inspected owner roles. Existing public-schema function grants remain separately inventoried and are not silently revoked.

**Outstanding:** local/disposable database execution of the migration, post-migration role tests, and review of current sequence grants and existing RPC execution remain required before production application.


## 12. Migration integrity and database contract tests — 22 December 2026

- Corrected a migration-version collision: the original Stage 2 filename shared version `20261222090000` with the existing Daikin compatibility identity population migration. The Stage 2 migration now has unique version `20261222145000`.
- Added `supabase/tests/stage2_security_contract.sql`. It checks effective authenticated admin-panel DML grants, absence of anonymous DML, RLS enabled on protected tables, removal of direct authenticated product-model writes, role-aware product-model policy presence, the multi-split admin policy, and published-evidence filters in the SECURITY DEFINER single-split RPC.
- The migration now replaces the single-split RPC with explicit `verified/approved` filters for product attribute values and selector-code identifiers, because SECURITY DEFINER functions do not inherit caller RLS filtering.
- Confirmed current broad authenticated SELECT policies also exist on `attribute_definitions`, `manufacturers`, `product_categories`, and `product_families`. These are reference/catalogue metadata used for product navigation, not review/import/evidence internals, and remain readable. The remaining broad policies on protected product/evidence tables are addressed by the Stage 2 migration.

**Execution limitation:** this session has no Docker, Supabase CLI, or local PostgreSQL executable, and the user has ruled out creating another Supabase branch. The SQL contract test is committed but has not been executed. Applying the migration to the live project as a substitute would be unsafe and is not being done.
