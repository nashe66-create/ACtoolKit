# Architecture

- Frontend: React and TypeScript, built with Vite.
- Hosting/runtime: Cloudflare Workers with Workers Static Assets.
- Database: Supabase PostgreSQL.
- Document and image storage: secured object storage with source, licence, model association and version metadata.

## Trust boundaries

Keep credentials, private source files, supplier pricing, customer records and restricted commercial information in separately secured services. Public catalogue access is read-only. Administrative changes require authenticated, role-based access and an audit trail.

## Technical data principles

1. Preserve source values and normalized values separately.
2. Store provenance for each technical claim.
3. Track verification status and review history.
4. Treat compatibility as an explicit evidence-backed assertion.
5. Associate product images with the exact model where possible; record the image source and usage rights.
6. AI-generated text must not become approved technical data without review.

## Delivery sequence

Catalogue and product imagery; source documents and evidence; compatibility rules; search and comparison; access controls and audit; AI assistance after the data is reliable.
