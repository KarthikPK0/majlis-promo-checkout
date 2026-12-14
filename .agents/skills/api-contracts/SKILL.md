---
name: api-contracts
description: Define and maintain stable, frontend-ready API contracts for the Majlis promo checkout system.
---

# API contracts

- Record each implemented endpoint in `docs/API_CONTRACT.md`: method and path, purpose, authentication and authorization, request schema, success response, error response codes, and relevant HTTP statuses.
- Use explicit TypeScript request and response interfaces or types. Keep shared types aligned with runtime Zod schemas and actual Route Handler behavior.
- Define consistent structured JSON responses and stable machine-readable error codes. Do not expose internal database errors or stack traces.
- Describe validation errors and authorization requirements so Google Antigravity can integrate without inferring backend behavior.
- Update the contract whenever an endpoint or shared type changes. Call out breaking changes and coordinate them with Google Antigravity before implementation where possible.
- Include safe examples with representative values only; never include credentials, personal data, or real secrets.
- Verify documentation against implementation and relevant API tests. Mark planned behavior as planned rather than presenting it as an implemented contract.
