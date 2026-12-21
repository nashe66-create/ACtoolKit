# Sprint 1 — Design system and application shell

Status: In progress  
Started: 21 December 2026  
Depends on: Sprint 0 audit and baseline

## Objective
Establish a consistent, maintainable application shell and shared design foundation before rebuilding individual product and calculator pages. Preserve all existing business logic and user journeys while making the shell easier to extend.

## Scope
1. Extract navigation definitions and section types from the monolithic app entry point.
2. Establish shared design tokens for colour, typography, spacing, borders, surfaces and focus states.
3. Refactor the persistent shell (sidebar, navigation, page header and content frame) into a reusable layout component without changing page behaviour.
4. Make navigation responsive and accessible, including clear active state and mobile behaviour.
5. Confirm page-level components continue to render through the shared shell.

## Out of scope
- Rewriting product queries, compatibility logic, import workflows or calculator calculations.
- Changing database schema or RLS.
- Redesigning individual page workflows beyond what is necessary to fit the shared shell.
- Claiming browser or build tests passed without running them.

## Baseline
- React + TypeScript + Vite.
- `src/App.tsx` is approximately 38 KB and contains navigation, Supabase queries, page state, product details, workbook import and page render branches.
- `src/styles.css` contains global styles and multiple accumulated page-specific style sections.
- Existing page components include RoomCalculator, SystemSelectorPanel and DataReviewPanel.
- `src/main.tsx` imports global and review workflow stylesheets.
- Sprint 0 documented the current data and security constraints.

## Implementation log
### 21 December 2026
- Created Sprint 1 record.
- Extracted the navigation section type and icon metadata into `src/app/navigation.ts`.
- Updated `src/App.tsx` to consume the extracted navigation metadata and added `aria-current` to the active navigation item.
- Added shared CSS custom properties in `src/styles.css` for brand colours, surfaces, borders, radii, spacing, typography and focus treatment.
- Extracted the persistent sidebar, navigation, page header and content frame into `src/components/layout/AppLayout.tsx`. `App.tsx` now supplies page state, title/eyebrow and navigation callbacks while existing page branches remain inside the shared layout.
- Improved narrow-screen navigation: it becomes a horizontally scrollable navigation strip rather than hiding all inactive page labels. Added visible keyboard focus treatment.
- No database schema, query, calculator formula or import workflow was intentionally changed.
- Cloudflare reports Worker version 64 deployed at 100% traffic, created 21 December 2026 at 12:21:30 UTC. The preceding deployment history shows the commits being deployed. This confirms a deployment occurred; it does not substitute for browser-level acceptance testing.

### User smoke test — 21 December 2026
- User reports that they have tested the deployed application and it seems to be working as expected.
- This is recorded as a positive manual smoke-test result. The specific pages, viewport sizes and test scenarios were not itemised, so it does not yet evidence every acceptance criterion or replace automated typecheck/build and accessibility checks.

### Test execution attempt — 21 December 2026
- Checked the latest GitHub Actions runs. The two previous deployment workflows both failed at the Node setup step before dependency installation or typecheck/build.
- The job log identifies the blocker: `actions/setup-node@v4` was configured with npm caching, but the repository has no `package-lock.json`, `npm-shrinkwrap.json` or `yarn.lock`. The install and typecheck/build steps were therefore skipped. These failures are infrastructure/configuration failures, not evidence of a source-code test failure.
- Attempted to obtain a local checkout to run the commands directly, but the execution environment could not resolve GitHub, so no local test was run.
- Result: automated typecheck and production build remain **not executed**. No pass is claimed. The user has separately reported a successful manual smoke test of the deployed app.

### Build pipeline repair and automated verification — 21 December 2026
- Added `.github/workflows/ci.yml` to run on pushes to `main`, pull requests targeting `main`, and manual dispatch.
- Removed the npm cache dependency that required a committed lockfile. The workflow uses Node.js 22, installs the declared dependencies with `npm install --no-audit --no-fund`, then runs the project's existing typecheck and production build scripts.
- GitHub Actions run **50801540775** completed successfully on commit `ddd7ce5a7075a09bb920f97c79e993a2b39d7d82`.
- Results: dependency installation **passed**; `npm run typecheck` **passed**; `npm run build` **passed**.
- This verifies TypeScript and the Vite production build in GitHub Actions. It does not constitute browser responsive/accessibility testing or prove every existing product workflow.

### Verification still required
- Automated `npm run typecheck` and `npm run build` both passed in GitHub Actions; no separate local command was executed in this session.
- The deployed Worker URL could not be inspected with the available browser retrieval tool, so page-by-page browser behaviour and mobile rendering remain unverified.
- Keyboard navigation and screen-reader behaviour have not been manually exercised.
- No regression test suite or end-to-end tests were run.

## Acceptance criteria
- Navigation section type and metadata are defined outside `App.tsx`.
- Shared design tokens are defined centrally and existing styling uses them for core shell elements.
- Sidebar/header/content shell is reusable and page content remains owned by existing page branches/components.
- Desktop and narrow viewport navigation remain usable.
- Existing page navigation and product flows are preserved.
- Typecheck and production build pass, or exact blockers are documented.
- Changes are committed and deployment status is recorded separately from test status.

## Current assessment
The main Sprint 1 shell implementation is in place and deployed. The automated typecheck and production build now pass. Sprint 1 remains **in progress** until detailed browser regression, responsive and accessibility checks are completed and any resulting defects addressed.

## Test and release record
Deployment: Cloudflare Worker version 64 is serving 100% traffic. Typecheck, production build output, detailed browser regression coverage, responsive visual inspection and keyboard/screen-reader checks remain pending; deployment status must not be confused with test status.

## Decisions / constraints
- Refactor in small commits; preserve existing behaviour.
- Do not force the proposed future folder architecture where it conflicts with actual code needs.
- Avoid changing business logic during shell extraction.
