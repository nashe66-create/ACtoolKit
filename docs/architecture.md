# Architecture

- Frontend: React and TypeScript, built with Vite.
- Hosting/runtime: Cloudflare Workers with Workers Static Assets.
- Database: not provisioned; Supabase PostgreSQL remains a proposed option.
- Document storage: secured object storage with version metadata is proposed.
- This public repository contains generic code and fictional demo data only.

## Trust boundaries
Do not commit internal workbooks, supplier pricing, margin data, customer records, credentials or private connection strings. Production data belongs in separately secured services. Access should be role-based and audited. Commercial data needs stricter permissions than general product attributes.

## Technical data principles
1. Preserve source values and normalized values separately.
2. Store provenance for each technical claim.
3. Track verification status and review history.
4. Treat compatibility as an explicit evidence-backed assertion.
5. AI-generated text must not become approved technical data without review.

## Delivery sequence
Catalogue; source documents and evidence; compatibility rules; search and comparison; access controls and audit; AI assistance after the data is reliable.
