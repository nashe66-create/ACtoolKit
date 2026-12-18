# ACtoolkit

ACtoolkit is an independent air-conditioning product intelligence platform.

## Product direction

The platform is built around manufacturer products, structured technical attributes, source documents, evidence, alternatives and explicitly evidenced compatibility. Initial manufacturer coverage includes Daikin and Midea, with a data model designed to expand.

## Current capabilities

- Live product catalogue backed by Supabase.
- Search and filter by manufacturer, model and data status.
- Product detail view with technical attributes.
- Import audit and technical review queue.
- Verification status retained alongside imported values.
- Public read-only catalogue interface.

## Technology

- React, TypeScript and Vite
- Supabase PostgreSQL
- Cloudflare Workers Static Assets

## Local setup

1. Install dependencies with npm install.
2. Copy .env.example to .env.local.
3. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.
4. Run npm run dev.

Never put a Supabase secret or service-role key in a Vite environment variable or browser code.

## Data integrity

- Manufacturer models are separate from merchant stock items.
- Technical values retain source provenance and verification status.
- Imported values are not automatically verified.
- Compatibility must be an explicit assertion supported by evidence.
- An accessory relationship does not automatically mean confirmed compatibility.
- Only reviewed and approved evidence should support technical recommendations.
- Product imagery must be linked to the correct model and an authorised source. Illustrative artwork must never be presented as an exact product photograph.

## Delivery roadmap

1. Manufacturer product catalogue and model-level imagery.
2. Technical attributes, source documents and evidence review.
3. Product alternatives and verified compatibility.
4. Advanced search, comparison and selection tools.
5. Role-based administration, audit history and AI assistance grounded in approved data.
