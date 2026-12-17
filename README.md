# ACtoolkit

An internal-first air conditioning and refrigeration product intelligence workspace.

## Current stage
The repository contains the first browser application scaffold. Demo product records are fictional and exist only to demonstrate the interface. Do not add SBS source workbooks, confidential product data, pricing, customer information or credentials.

## Stack
- React + TypeScript
- Vite
- Cloudflare Workers Static Assets

## Run locally
```bash
npm install
npm run dev
```

## Build and deploy
```bash
npm run build
npm run deploy
```
Deployment requires an authenticated Cloudflare account and project configuration.

## Product principles
- Manufacturer models and merchant stock items are separate concepts.
- An accessory relationship does not automatically mean confirmed compatibility.
- Technical values retain provenance and verification status.
- Only reviewed and approved evidence should support technical recommendations.

See [docs/architecture.md](docs/architecture.md) and [docs/data-model.md](docs/data-model.md).
