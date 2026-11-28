# Bedrock label reader and ingredient data: requirements

Owner decision: 2026-11-27. This supersedes the original "no server" rule only for explicit AI label reading and AWS data/sync. Browser-local use remains available.

## R1 Terms and manual label conversion
1. User-facing terms: Broth（だし）= pot extraction; Tare（タレ）= bowl seasoning; Oil（油）= finish; Soup（スープ）= broth + tare + oil in the bowl. Apply to screens/exports first; internal `SoupKey` rename is a separate safe migration.
2. Existing salt-% rows get "Calculate from label". The user selects one format: salt equivalent per 100 g; sodium per 100 g; salt equivalent per serving; sodium per serving.
3. Salt equivalent g = sodium g × 2.54. Per-serving salt % = salt-equivalent g ÷ serving g ×100. Result must be finite and 0%-100%.
4. Show all source values, units, formula and result. Apply only after explicit confirmation. Manual entry remains.
5. On circle placement: variable-salt ingredients (miso/pastes/seasoned salt) open this flow; other salty ingredients offer it optionally. OCR/AI suggestions never auto-apply.

## R2 Bedrock image reading
1. A clearly labeled optional action sends a label image only after explicit consent. Normal app use sends no image.
2. Client strips EXIF, rotates/crops/compresses locally, accepts image formats only, and never writes the photo to localStorage/IndexedDB.
3. API Gateway → Lambda → Amazon Bedrock Runtime Converse. No AWS key or Bedrock credential is shipped to the browser. Model ID is environment configuration.
4. Send image bytes directly. Do not persist photos in S3/DynamoDB. Disable Bedrock model-invocation image/body logging; Lambda/API logs contain request ID, timing/status only, never image, OCR text, ingredients or nutrition values.
5. Bedrock Structured Outputs must conform to a versioned JSON schema: language, salt label format/basis, sodium, salt equivalent, serving grams, ingredient text, normalized generic ingredient candidates, role/crest/color suggestions, evidence snippets, confidence and warnings.
6. Multilingual is best-effort, not "all languages guaranteed". Full-label reading is allowed. If uncertain/unsupported, return partial fields and manual fallback.
7. Every extracted value and role is shown for confirmation. Nothing enters salinity/circle/storage until confirmed. A result read from a photo never bypasses existing salinity validation.
8. No health/nutrition claim is generated; nutrition text may be transcribed only to calculate salt/taste roles.

## R3 Ingredient data
1. DynamoDB stores generic food/ingredient knowledge only: canonical ID/name, multilingual aliases, roles, crest, default color/icon, density candidate/range, optional salt fallback, source, checked date, owner approval and schema version.
2. No built-in brand, product or shop names. User label/product names are not added automatically to the shared catalog.
3. Unknown ingredients remain custom/nameless crest. Bedrock suggestions never mark them wrong.
4. Owner's three tare pages are templates. Each slot selects a saved ingredient profile; salinity/density come from that profile. Templates do not hard-code unconfirmed product values.
5. User ingredient profiles can be local-only or synced under a Cognito user. The app remains usable without login; cloud sync is optional and local-first.

## R4 Density and reproducibility
1. Current shoyu 1.15, shio 1.10, miso 1.20 g/ml remain fallback values, not universal facts.
2. Tare page offers calibration: enter known volume ml and measured weight g; density = g ÷ ml. Valid finite positive result wins over fallback and is stored with measurement date.
3. Every Bowl conversion uses the selected tare page's calibrated density when available.

## R5 Security, privacy and operations
1. Least-privilege Lambda role: `bedrock:InvokeModel` only for configured model and DynamoDB access only to required tables/actions. CORS allowlist, input size/type validation, throttling/quotas and WAF/rate limits.
2. No request/response body logs; no photos in traces; redact errors. Bedrock model invocation logging for images/documents stays disabled.
3. Shared exports still exclude personal/location info. AWS records use generic data or authenticated owner data only.
4. AI response is untrusted input: JSON-schema validation server-side and client-side; reject unknown enum/value/range; no prompt text becomes HTML.
5. Tests: every four manual conversions; round trips; confirmation gate; photo never stored; log redaction; invalid schema/range rejection; Bedrock error/manual fallback; generic catalog no brand keys; calibrated density equivalence.

Official AWS references:
- Bedrock Converse image bytes: https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_ImageSource.html
- Bedrock Structured Outputs: https://docs.aws.amazon.com/bedrock/latest/userguide/structured-output.html
- Bedrock Converse: https://docs.aws.amazon.com/bedrock/latest/APIReference/API_runtime_Converse.html
- Invocation logging warning for images/documents: https://docs.aws.amazon.com/bedrock/latest/userguide/model-invocation-logging.html
- Bedrock data protection: https://docs.aws.amazon.com/bedrock/latest/userguide/data-protection.html
