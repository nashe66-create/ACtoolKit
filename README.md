# ACtoolkit

An internal-first air conditioning and refrigeration product intelligence workspace.

## Current stage

The application now includes:
- Supabase email/password sign-in.
- Live product catalogue browsing.
- An XLSX importer for the `Raw Data` sheet in the SBS AC Quick Selector workbook.
- A server-side import function that preserves source rows, links evidence, and marks all imported data as unverified.
- Duplicate model-pair detection and exact-workbook re-import protection.

The importer is deployed as a Supabase Edge Function. Its source is tracked in `supabase/functions/import-ac-quick-selector/index.ts`.

## Stack

- React + TypeScript + Vite
- Supabase PostgreSQL, Auth and Edge Functions
- Cloudflare Workers Static Assets (hosting target)

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Start the app:
   ```bash
   npm run dev
   ```

Never put a Supabase secret or service-role key in a Vite environment variable or browser code.

## Initial access setup

Create an internal user in Supabase Authentication first. Then, in the Supabase SQL Editor, assign the first product administrator to that existing Auth user (replace the email):

```sql
insert into public.user_profiles (user_id, display_name, role, active)
select id, email, 'product_admin', true
from auth.users
where lower(email) = lower('YOUR_EMAIL')
on conflict (user_id) do update
set role = 'product_admin', active = true;
```

Only an existing trusted project administrator should run this statement. Do not allow users to promote themselves. Additional roles are `sales`, `technical`, `product_admin`, `commercial`, and `system_admin`.

The catalogue is readable by signed-in users. The import function requires an active `product_admin` or `system_admin` profile and uses its service credential only on the server.

## Workbook import

The importer reads only the `Raw Data` worksheet. It:
- Retains original row numbers and raw source values.
- Stores every source row in the import audit, including repeated model combinations.
- Creates one catalogue model per unique manufacturer + indoor + outdoor pairing.
- Stores technical attributes as imported/unverified and links the source evidence.
- Rejects re-importing the exact same workbook fingerprint.

The importer does not verify technical suitability. Imported values must be checked against current manufacturer documentation before approval. The original workbook remains an internal source and must not be committed to this public repository.

## Build and deploy

```bash
npm run build
npm run deploy
```

Deployment requires an authenticated Cloudflare account and project configuration. A successful deployment has not yet been verified.

## Product principles

- Manufacturer models and merchant stock items are separate concepts.
- An accessory relationship does not automatically mean confirmed compatibility.
- Technical values retain provenance and verification status.
- Only reviewed and approved evidence should support technical recommendations.
- Do not add SBS source workbooks, confidential product data, pricing, customer information or credentials.

See [docs/architecture.md](docs/architecture.md) and [docs/data-model.md](docs/data-model.md).
