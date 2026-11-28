# Bedrock label reader tasks

- [ ] 1. User-facing Broth/Tare/Oil/Soup terminology migration and tests
- [ ] 2. Pure label conversion engine and four-format tests
- [ ] 3. Existing salt-% "Calculate from label" UI and confirmation gate
- [ ] 4. Ingredient profile and tare-template reference model; density calibration
- [x] 5. AWS infrastructure (API Gateway, Lambda, Bedrock, DynamoDB, optional Cognito, WAF)
  - CDK in `backend/infra/`. REST API rather than HTTP API, because WAF cannot attach to HTTP APIs (`docs/deploy-aws.md`).
- [x] 6. Structured-output schema, Lambda validation/redacted logging and Bedrock adapter
  - `schema/label-analysis.v1.json` and `.ts`, `schema/ingredient-catalog.v1.*`, `backend/src/`.
- [ ] 7. Browser photo consent/crop/compress/upload/result-confirm/manual-fallback UI
- [ ] 8. Generic ingredient catalog sync/cache; no brands/products
- [ ] 9. Security/privacy/error/offline tests and AWS integration tests
  - [x] Backend: schema and range rejection, request refusal, manual fallback, log redaction, catalog has no brand words, analyze cannot reach the catalog, IAM least privilege (`backend/test/`, offline, with a fake Bedrock)
  - [ ] Browser: photo never stored, client-side schema check, offline
  - [ ] Against a deployed stack: real label reads with the configured model, Claude Sonnet 5.5 (owner, 2026-11-28; needs AWS credentials)
- [x] 10. Browser checks, cost/quotas, deploy documentation
  - `docs/deploy-aws.md`: deploy steps, cost per 100 reads, usage limits, budget alarm, `cdk destroy`. The browser checks belong to task 7.
