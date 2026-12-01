# Ramen Witch backend (optional)

The app works without this. The backend adds three optional things (requirements in `.kiro/specs/bedrock-label-reader/`):

- `POST /v1/labels/analyze`: reads one label photo with Amazon Bedrock and returns suggestions for the user to confirm.
- `GET /v1/catalog`: the shared catalog of generic ingredients (no brand, product or shop names).
- `GET`/`PUT /v1/me/profiles`: sync for signed-in users. Off unless `enableUserSync` is true.

To deploy, follow [docs/deploy-aws.md](../docs/deploy-aws.md). This file is the reference for working on the code.

## Layout

```
schema/                       (repo root) shared with the browser
  label-analysis.v1.json      contract for label results: JSON Schema 2020-12, the source of truth
  label-analysis.v1.ts        TypeScript view, plus request shape and error codes
  ingredient-catalog.v1.*     contract for GET /v1/catalog and the seed file
backend/
  src/analyze/                label route: request checks, prompt, schema checks, handler
  src/bedrock/                LabelReader port and its Bedrock Converse adapter
  src/catalog/                catalog route, item checks, seed builder
  src/profiles/               optional sync route
  src/domain/contentRules.ts  health-word list (copy of src/ui/guards.test.tsx) and brand/product list
  src/shared/                 CORS and response helpers, the metadata-only logger
  seed/catalog.v1.json        built from src/data/tareIngredients.ts (npm run seed:build)
  infra/                      CDK app (cdk.json holds the deploy settings)
  scripts/                    build-seed.ts, seed-catalog.ts
  test/                       Vitest
```

## Commands (run inside `backend/`)

| Command | What it does |
|---|---|
| `npm ci` | Install. The backend has its own `package.json`; the root app does not depend on it. |
| `npm test` | All backend tests: schema, handlers with a fake Bedrock, log redaction, catalog seed, CDK/IAM. |
| `npm run typecheck` | `tsc --noEmit`. |
| `npm run synth:offline` | `cdk synth` with the settings in `infra/cdk.json`. Needs no AWS credentials. |
| `npm run seed:build` | Rebuild `seed/catalog.v1.json` after `src/data/tareIngredients.ts` changes. A test fails until you do. |
| `npm run seed -- --dry-run` | Check the seed and list it. Without `--dry-run` it writes to the deployed table. |
| `npm run deploy` / `npm run destroy` | `cdk deploy` / `cdk destroy`. See the deploy guide. |

The root `npm test` skips `backend/**` (see `vite.config.ts`), so the GitHub Pages build never needs these dependencies.

## HTTP contract

Base URL: the stack output `LabelApiUrl`, `https://{id}.execute-api.{region}.amazonaws.com` (the browser's `VITE_LABEL_API_URL`). `v1` is the API Gateway stage.

`POST /v1/labels/analyze`, `Content-Type: application/json`

```json
{ "imageBase64": "<standard base64, no data: prefix>", "mediaType": "image/jpeg", "consent": true }
```

- `mediaType` is `image/jpeg`, `image/png` or `image/webp`. The bytes must match it (the first bytes are checked).
- The decoded image may be at most 3,750,000 bytes: the Bedrock Converse limit of 3.75 MB per image, read as decimal MB to stay on the safe side. Any other key, or `consent` other than `true`, is refused.
- 200: a `label-analysis.v1` object, re-serialized from the validated value (never the model's own text). Request ID in `x-request-id`.
- Errors: `{ "error": "<code>", "requestId": "..." }`. 400 `invalid_request` or `consent_required`, 403 `origin_not_allowed`, 413 `image_too_large`, 415 `unsupported_media_type`, **422 `manual_fallback`** (anything that goes wrong on the model side), 429 `rate_limited`, 500 `internal_error`, 504 `manual_fallback` (API Gateway gave up after 29 s).

`GET /v1/catalog?since=<latestVersion>`: an `ingredient-catalog.v1` document. With no `since` (or 0) it returns every approved item. Otherwise it returns the items changed after that version, plus `removed` IDs. Cached for 5 minutes.

`GET /v1/me/profiles` and `PUT /v1/me/profiles` need `Authorization: <Cognito ID token>`. The PUT body is `{ "schemaVersion": "user-profiles.v1", "baseRevision": n, "profiles": [ {...} ] }`. A stale `baseRevision` gives 409 `conflict`. The profile objects themselves are opaque to the server until the browser's profile model (task 4) is fixed.

## How the label route works

1. `parseAnalyzeRequest` checks the body and decodes the image into a buffer. The image is never written anywhere.
2. `LabelReader.readLabel` is the port. `createConverseLabelReader` calls Bedrock Converse with the image bytes, a system prompt (`src/analyze/prompt.ts`), `maxTokens: 8000` and Structured Outputs (`outputConfig.textFormat`, `json_schema`). It sends no `temperature` or `topP`: current Claude models reject non-default sampling values. Model-specific fields (`additionalModelRequestFields`, only `thinking` and `output_config`) come from `bedrockRequestFields` in `infra/cdk.json` through `BEDROCK_REQUEST_FIELDS`. Only text blocks of the reply are read, so reasoning blocks from a thinking model are ignored. Another model or API can sit behind the same port.
3. Bedrock's Structured Outputs refuses `minimum`, `maximum`, `minLength` and `maxLength`, and does not document `maxItems` or `uniqueItems`. So the model gets `MODEL_OUTPUT_SCHEMA`: the v1 schema with those keywords removed (`src/analyze/schema.ts`). The server then checks the **full** schema with Ajv, ranges included.
4. `checkModelOutput` also refuses a `genericName` or `canonicalId` that reads like a brand, product or company, and a `genericName` that makes a health claim. A warning that makes a health claim is dropped.
5. Every failure is 422 `manual_fallback`. The buffer is zeroed, and one log line is written: `requestId`, `route`, `status`, `durationMs`, `modelId` and, for failures, the error's class name, such as `ThrottlingException`. Never a message, a body, label text or a number from the label.

The label Lambda's role can call `bedrock:InvokeModel` on the configured model and write to its own log group, and nothing else. It cannot reach DynamoDB, so label text cannot enter the shared catalog. `test/iam.test.ts` and the import-graph test in `test/analyze.test.ts` check this.

## Decisions made here

The owner accepted these on 2026-11-28 (`.kiro/specs/brief-v2-6/decisions.md`).

- **Model:** Kimi K3.1 (Moonshot AI) through `us.moonshotai.kimi-k3.1`, the owner's choice on 2026-12-02 after the deploy account turned out unable to use Marketplace-billed models (Claude, GPT, Grok). The backend runs in us-east-2 (Ohio), and the `us.` profile keeps reads in US Regions. `bedrockRequestFields` sets its reasoning effort to low (`{"reasoning":{"effort":"low"}}`): a 26-ingredient label reads in 8–10 s instead of 24–30 s, inside API Gateway's 29 seconds, with the same results in the tests. Change both settings together. The comparison is in `docs/deploy-aws.md`, step 3.
- **REST API, not HTTP API.** AWS WAF can be attached to API Gateway REST APIs but not to HTTP APIs. CloudFront in front of an HTTP API would also work, but its web ACL must be in us-east-1 (a second stack), and the HTTP API's own URL would stay open around the WAF. A REST API keeps one stack in one Region with the WAF on the only URL. It also gives per-method throttling. Requests cost about $3.50 per million instead of $1.00, which is nothing at this scale. Details in the deploy guide.
- **Three Lambda functions, three roles.** Each role has only its own grants, and none has a managed policy.
- **The image limit is 3,750,000 bytes** rather than 3.75 × 1024², so an image that Bedrock would refuse is never accepted.
- **Crest is an enum** of the app's six `Crest` values (or null), not free text, so the UI never has to handle an unknown crest.
- **Throttling:** 5 rps, burst 10 for the API (from the brief), and 1 rps, burst 2 for label reads, which cost money on every call. WAF allows 10 requests per IP per 5 minutes, and only one label read runs at a time (reserved concurrency 1): contest-sized, owner, 2026-12-02. All are settings in `infra/cdk.json`.
- **Not done here:** API Gateway access logs, which need an account-wide CloudWatch role. The Lambda line already has the request ID, status and duration. Also no X-Ray, no S3, and no Bedrock invocation logging.
- **Seed approval:** the 18 seed items are the app's built-in table (brief v3.0 §6.5) with `ownerApproved: true`. `density` and `saltFallbackPct` are null, because the brief has no per-ingredient values.
