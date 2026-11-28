# Bedrock label reader: design

## AWS
- Static frontend remains a browser app (later S3 + CloudFront; current Pages can remain during development).
- `POST /v1/labels/analyze`: API Gateway HTTP API → Lambda → Bedrock Converse with image + versioned structured-output schema.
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
