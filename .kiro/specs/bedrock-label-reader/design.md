# Bedrock label reader: design

## AWS
- Static frontend remains a browser app (later S3 + CloudFront; current Pages can remain during development).
- `POST /v1/labels/analyze`: API Gateway REST API with a regional AWS WAF → Lambda → Bedrock Converse with image + versioned structured-output schema. (Planned as an HTTP API; WAF cannot attach to HTTP APIs, so the build uses a REST API. Owner accepted, 2026-11-28.)
- DynamoDB `IngredientCatalog` for owner-curated generic data. Optional `UserData` for Cognito users; local-first app works anonymously.
- No S3 photo path in v1. Browser sends compressed bytes; Lambda holds them only in memory for the invocation.
- Disable Bedrock invocation body/image logging. Application logs contain metadata only.

## Analysis response
```
{
  schemaVersion,
  detectedLanguages[],
  label: { basis, servingG, sodiumMg, saltEquivalentG },
  ingredients: [{ sourceText, canonicalId?, genericName, roles[], crest?, confidence, evidence }],
  warnings[],
  requiresManualReview: true
}
```
The UI presents a diff/confirmation form; applying it calls existing pure salt/circle validation.

## Local-first
- Cache generic ingredient catalog as versioned JSON/IndexedDB for offline use.
- Saved Recipe Book remains local unless the user enables Cognito sync.
- Photos are held in component memory/object URL only and revoked after response/cancel.

## Model
Use Bedrock Converse and a configured multimodal model (Nova/Claude or later supported model), selected by benchmark on Japanese and other real labels. Do not bind domain logic to one model. Textract may be an optional helper for supported documents, not the primary multilingual semantic reader.

Configured model (owner, 2026-12-02): Kimi K3.1 through the inference profile `us.moonshotai.kimi-k3.1`, with reasoning effort low. It replaced Claude Sonnet 5.5 (owner, 2026-11-28), which the deploy account cannot use. Both are settings in `backend/infra/cdk.json`; the code stays model-agnostic. The backend runs in us-east-2 (owner, 2026-12-01), and the `us.` profile keeps reads in US Regions; nothing is stored.
