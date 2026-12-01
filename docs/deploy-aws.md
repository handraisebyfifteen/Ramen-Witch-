# Deploying the Ramen Witch backend to AWS (Mac)

This guide sets up the optional AWS backend: label reading with Amazon Bedrock, the shared ingredient catalog, and (if you want it) sign-in and sync. Ramen Witch works without any of it. Skip this guide and the app stays fully local.

You need an AWS account, a Mac, and about an hour the first time. The commands go into **Terminal** (Applications → Utilities → Terminal). Type or paste one block at a time. Lines that start with `#` are comments.

What gets created: one API Gateway REST API with a WAF rate limit, two or three small Lambda functions, one or two DynamoDB tables, log groups that keep 14 days, and, only if you turn on sync, a Cognito user pool. No S3 bucket, and no place where photos could be stored.

---

## 1. Install the tools

```sh
# Homebrew, if you don't have it (see https://brew.sh)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

brew install node@22 awscli git
node --version    # v22 or later
aws --version     # aws-cli/2.x
```

If `node --version` still shows an old version, follow the "If you need to have node@22 first in your PATH" line that `brew` printed, then open a new Terminal window.

## 2. Give the AWS CLI your credentials

Use an IAM user for deploying, not the root account.

1. Sign in to the [AWS console](https://console.aws.amazon.com/) and open **IAM → Users → Create user**. Name it, for example, `ramen-witch-deployer`.
2. Choose **Attach policies directly**, then **AdministratorAccess**. CDK creates roles and needs broad rights to deploy. The app itself never uses these rights.
3. Open the new user, then **Security credentials → Create access key → Command Line Interface (CLI)**. Keep the window open.
4. In Terminal:

```sh
aws configure
# AWS Access Key ID:     paste from the console
# AWS Secret Access Key: paste from the console
# Default region name:   us-east-2          (Ohio)
# Default output format: json

aws sts get-caller-identity   # shows your account number: it works
```

The key is saved in `~/.aws/credentials` on your Mac only. Never paste it into the app, a chat, an issue, or any file in this repository. The browser never needs AWS keys: it only knows the API URL.

## 3. The Bedrock model, and turning it on

The model is a setting in `backend/infra/cdk.json`, not part of the code. It is already set to the owner's choice (2026-11-28): **Claude Sonnet 5.5**, Anthropic's current mid-size model, through the inference profile `global.anthropic.claude-sonnet-5-5`. It reads images and supports Structured Outputs, which the backend needs.

**Where the photo is processed.** The backend runs in **us-east-2 (Ohio)** (owner, 2026-12-01). There, Claude Sonnet 5.5 is offered through two profiles: `global.anthropic.claude-sonnet-5-5`, which may run each read in any AWS commercial Region, and `us.anthropic.claude-sonnet-5-5`, which keeps reads in US Regions. `cdk.json` uses the `global.` one. Bedrock keeps no copy of the photo or the answer as long as invocation logging stays off (section 7). If reads must stay in the US, set `bedrockModelId` to `us.anthropic.claude-sonnet-5-5` (step 4). It is the same model, so `bedrockRequestFields` stays as it is.

Check that the profile is available to your account:

```sh
aws bedrock get-inference-profile --region us-east-2 \
  --inference-profile-identifier global.anthropic.claude-sonnet-5-5 \
  --query "[inferenceProfileId, status]" --output text
# global.anthropic.claude-sonnet-5-5   ACTIVE
```

To see the other options later (`us.` profiles stay in the US, `global.` ones may not):

```sh
aws bedrock list-inference-profiles --region us-east-2 \
  --query "inferenceProfileSummaries[].[inferenceProfileId, inferenceProfileName]" --output table
```

**Turn it on.** In the console, open **Amazon Bedrock → Playgrounds → Chat**, choose **Claude Sonnet 5.5**, and send "hello". Do this before the app's first read:

- The first call subscribes your account to the model through AWS Marketplace, which needs your admin rights. The Lambda's role is not allowed to subscribe, so if the app goes first, its reads fail with `AccessDeniedException`.
- Claude Sonnet 5.5 asks for no use-case form. Only Anthropic models older than Claude Opus 4.7 do.
- Anthropic models are billed through AWS Marketplace. The charges are on your normal AWS bill, listed under the model provider rather than under "Amazon Bedrock".

## 4. Configure the backend

Get the code if you don't have it yet, and install the backend's packages:

```sh
git clone https://github.com/handraisebyfifteen/Ramen-Witch-.git
cd Ramen-Witch-/backend
npm ci
```

Open `backend/infra/cdk.json` in a text editor and edit the `context` block at the top:

| Setting | What to put |
|---|---|
| `bedrockModelId` | Already `global.anthropic.claude-sonnet-5-5` (step 3). Change it only to use another model. Deploy stops with a message if it is empty. |
| `bedrockRequestFields` | Settings only this model understands, sent with every read. Already `{ "thinking": { "type": "between_tools" } }`: Claude Sonnet 5.5 answers without thinking first. Reading a label is transcription, so this keeps reads fast (API Gateway waits only 29 seconds) and cheap. **Other models reject this value.** When you change `bedrockModelId`, delete this line, then test a read (section 9). |
| `allowedOrigins` | The web addresses allowed to call the API, comma-separated, with no paths. Already filled in: `https://handraisebyfifteen.github.io` (GitHub Pages) and `http://localhost:5173`, `http://localhost:4173` (`npm run dev` / `npm run preview`). Add your own domain if you move the app. |
| `enableUserSync` | `false` (default) or `true` for sign-in and profile sync (section 11). |
| `throttleRateLimit`, `throttleBurstLimit` | API-wide limit: 5 requests per second, bursts of 10. |
| `analyzeRateLimit`, `analyzeBurstLimit` | Label reads only: 1 per second, bursts of 2. Every read is a paid model call. |
| `wafRateLimitPer5Min` | Requests one IP address may make in 5 minutes before it gets "rate limited": 100. |
| `analyzeReservedConcurrency` | `0` (off). See "Usage limits" below before changing it. |

Check that everything is in order. Neither command contacts AWS:

```sh
npm test              # about 160 tests
npm run synth         # builds the CloudFormation template from your settings
```

## 5. Bootstrap CDK (once per account and Region)

```sh
npm run cdk -- bootstrap
```

This creates a stack named `CDKToolkit` with a small S3 bucket that CDK uses to upload the Lambda code. It holds program code only, never photos.

## 6. Deploy

```sh
npm run deploy
```

CDK lists the IAM changes and asks `Do you wish to deploy these changes (y/n)?`. Type `y`. The first deploy takes a few minutes. At the end it prints **Outputs**. Keep them:

```
RamenWitchBackend.LabelApiUrl      = https://abc123.execute-api.us-east-2.amazonaws.com
RamenWitchBackend.AnalyzeEndpoint  = https://abc123.execute-api.us-east-2.amazonaws.com/v1/labels/analyze
RamenWitchBackend.CatalogTableName = RamenWitchBackend-IngredientCatalog...
```

To see them again later: `aws cloudformation describe-stacks --stack-name RamenWitchBackend --query "Stacks[0].Outputs" --output table`.

## 7. Keep Bedrock invocation logging off

Bedrock can keep a copy of every request and answer. For Converse, that copy includes the **image** and the label text. Ramen Witch promises that photos are never stored or logged, so invocation logging must stay **off** in this account and Region. The stack never turns it on. Check that nobody else has:

```sh
aws bedrock get-model-invocation-logging-configuration --region us-east-2
```

No output, or `{}`, means it is off. If it shows a `loggingConfig`, it is on for every app in this account and Region. Turn it off with `aws bedrock delete-model-invocation-logging-configuration --region us-east-2`, or deploy Ramen Witch to an account or Region where it can stay off. Don't keep it on with image delivery excluded: the text log would still hold the label's contents.

## 8. Load the ingredient catalog

The catalog table starts empty. Load the 18 generic ingredients the app already knows (`backend/seed/catalog.v1.json`):

```sh
npm run seed -- --dry-run   # checks every item and lists it; writes nothing
npm run seed                # writes to the table from the stack outputs
```

The seed is checked first: it must match the schema, and no item may contain a brand, product or shop name or a health claim. Run `npm run seed` again whenever the seed file changes. It overwrites items with the same ID.

## 9. Try it

```sh
API=https://abc123.execute-api.us-east-2.amazonaws.com    # your LabelApiUrl

curl -s "$API/v1/catalog" | head -c 400; echo
```

To read a label, use a JPEG, PNG or WebP under 3.75 MB. A **screenshot** of a label is best for testing, because it carries no location data. This test sends the file as it is; the app itself strips that data before sending.

```sh
node -e 'const f=require("fs").readFileSync(process.argv[1]);process.stdout.write(JSON.stringify({imageBase64:f.toString("base64"),mediaType:"image/png",consent:true}))' label.png \
  | curl -s -X POST "$API/v1/labels/analyze" -H 'Content-Type: application/json' --data-binary @- ; echo
```

- **200** with `"schemaVersion":"label-analysis.v1"`: it works.
- **504 `manual_fallback` on the very first read**: normal. The first call with a new schema makes Bedrock prepare it, which can take up to about 90 seconds, and API Gateway stops waiting after 29. Wait two minutes and try again. Bedrock keeps the prepared schema for 24 hours, so this can happen again on the first read of a day.
- **422 `manual_fallback`**: the model failed or gave an invalid answer. Look up the log line (section 13) to see why.
- **504 on long ingredient lists, again and again**: the model needs more than 29 seconds to write the answer. `durationMs` in the log shows how long reads take. Raising the limit needs a code change on both sides (API Gateway's 29 seconds and the app's own 30-second wait), so report it rather than editing settings.

## 10. Connect the app

The browser needs only the API base URL, the `LabelApiUrl` output, with no trailing slash and no `/v1`.

**On your Mac**, create a file named `.env.local` in the repository root, the folder above `backend/`:

```
VITE_LABEL_API_URL=https://abc123.execute-api.us-east-2.amazonaws.com
```

Restart `npm run dev`. `.env.local` is ignored by git.

**On GitHub Pages**, open the repository on GitHub, then **Settings → Secrets and variables → Actions → Variables → New repository variable**. Set the name to `VITE_LABEL_API_URL` and the value to the same URL. The build step in `.github/workflows/pages.yml` passes it to Vite. Pages deploys only when you start it, so run it again afterwards: **Actions → Deploy to GitHub Pages → Run workflow**. Without the variable, the published app has no photo reading and stays fully local. The URL is not a secret, since it ends up in the published JavaScript anyway.

If the browser console says "CORS", the page's origin is missing from `allowedOrigins`, or is spelled differently (for example `https://handraisebyfifteen.github.io/` with a slash). Fix `cdk.json` and run `npm run deploy` again.

## 11. Optional: sign-in and sync

Set `"enableUserSync": true` in `cdk.json` and run `npm run deploy`. This adds a Cognito user pool (email sign-in), a `UserData` table keyed by each user's Cognito ID, and `GET`/`PUT /v1/me/profiles`, which need a signed-in user's ID token. New outputs: `UserPoolId`, `UserPoolClientId`, `UserDataTableName`. The app's sign-in screen will need the first two. Sync is local-first, and the app keeps working for people who never sign in.

## 12. Cost

Prices change; check [Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) for your model before relying on these numbers.

**Assumptions for one label read**

- Photo resized by the app to about 1600 × 1200 px. For Claude models that is about ⌈1600/28⌉ × ⌈1200/28⌉ ≈ 2,500 image tokens; Amazon Nova counts a similar amount.
- Instructions, catalog list and output schema: about 1,500 tokens. **Input ≈ 4,000 tokens.**
- Answer for a label with about 15 ingredients: **output ≈ 1,500 tokens**. The answer is capped at 8,000 tokens. Thinking is off (`bedrockRequestFields`), so no thinking tokens are billed on top.

**Model cost per 100 reads** = 100 × (4,000 × input price + 1,500 × output price) ÷ 1,000,000

| Model price per million tokens (input / output) | Typical, 100 reads | Worst case, 100 reads (8,000-token answers) |
|---|---|---|
| $2.00 / $10.00 (**Claude Sonnet 5.5, `global.` profile: the configured model**. From a third-party price list in Nov 2026; confirm on the AWS page) | **$2.30** | $8.80 |
| $0.11 / $0.55 (Claude Haiku 5.5, for comparison: the price seen for its Tokyo `jp.` profile; check the us-east-2 price) | $0.13 | $0.48 |

**Everything else**

| Item | Cost |
|---|---|
| API Gateway (REST): about 300 requests per 100 reads, at roughly $3.50–4.25 per million | under $0.01 |
| Lambda (arm64): 100 reads × 512 MB × about 15 s = 750 GB-seconds | $0.00 (the free tier covers 400,000 GB-seconds a month) |
| DynamoDB (on demand, point-in-time recovery, a few KB) | about $0.00 |
| CloudWatch Logs: one short line per request, kept 14 days | about $0.00 |
| **AWS WAF: fixed, whether or not anyone uses the app** | **$5 web ACL + $1 rule = $6/month** until 31 Jan 2027; from 1 Feb 2027 AWS charges about $7.30/month per protected resource instead, plus $0.60 per million requests |
| Cognito, only if sync is on | free up to 10,000 monthly active users |

So a month with 100 label reads costs about **$8–9**: about $6 for the WAF and $2.30 for the model.

**Usage limits, and why they matter.** The label endpoint is public: anyone who finds the URL can call it, and every call is a paid model call. The limits cap how fast money can be spent. They do not cap the total.

- Label reads are limited to 1 per second (burst 2) across all users, and each IP address to 100 requests per 5 minutes. A user who goes over gets `429 rate_limited`, and the app falls back to manual entry.
- Worst case at 1 read per second all day: 86,400 reads, about **$2,000 a day** at Claude Sonnet 5.5 prices. A single IP address alone could reach a third of that.
- To lower the ceiling, set `analyzeReservedConcurrency` to `1`, then redeploy. Only one read then runs at a time. A read takes roughly 10 seconds (the log's `durationMs` shows yours), so that allows about 8,600 reads a day, about $200. Don't set reserved concurrency on a new AWS account: new accounts have a total of only 10, and deploy then fails with "decreases account's UnreservedConcurrentExecution below its minimum value".

### Set a budget alarm (do this now)

1. Console → **Billing and Cost Management → Budgets → Create budget**.
2. Choose **Use a template → Monthly cost budget**. Set the amount to, for example, `10` USD, and enter your email.
3. Create it. AWS emails you when spending reaches 85% and 100% of the budget, and when the forecast goes over it.

A budget only warns you: it doesn't stop anything, and model charges can appear many hours late. If you get an unexpected alert, run `npm run destroy` (section 14) or lower the limits right away.

### For Kiroween: keep it running through judging

Ramen Witch is entered in Kiroween 2026. Third-party summaries of the rules say the following. The official Devpost page could not be read when this was written, so check it there.

- Entries close **2026-12-04 at 2:00 PM PT (2026-12-05 07:00 JST)**, and an entry must not change after that.
- The app must stay usable for the judges until judging ends. One listing gives the judging period as **2026-12-16 to 2027-01-29**.

So:

1. Before the deadline, deploy, connect GitHub Pages (section 10) and read a real label from the published app.
2. Before recording the demo video, read one label first. The first read of a day can end in 504 while Bedrock prepares the schema (section 9).
3. Don't run `npm run destroy` until judging has ended.
4. Plan for about two months of running costs: the WAF is about $12 for December and January, plus about $0.023 per read. Set the budget alarm to cover that, for example 30 USD a month.

If a read fails or takes too long while a judge is trying it, the app falls back to manual entry, so the app stays usable.

## 13. When something goes wrong

Logs: console → **CloudWatch → Log groups**, then the group whose name starts with **`RamenWitchBackend-AnalyzeLogs`** (`CatalogLogs` and `ProfilesLogs` belong to the other routes). Each request is one line, like this:

```json
{"requestId":"…","route":"POST /v1/labels/analyze","status":422,"durationMs":3120,"modelId":"global.anthropic.claude-sonnet-5-5","errorName":"AccessDeniedException"}
```

By design, the log never contains the photo, the label text, ingredient names or numbers. `errorName` is the only clue:

| errorName | Meaning and fix |
|---|---|
| `AccessDeniedException` | The model isn't enabled yet: send "hello" in the Playground as your admin user (step 3), because that first call subscribes the account. Or `bedrockModelId` names a profile your Region doesn't offer. |
| `ValidationException` | Often "on-demand throughput isn't supported": use the model's inference profile ID (`global.…` or `us.…`) instead of its plain ID. It can also mean that `bedrockRequestFields` doesn't suit the model (for example `between_tools` with a model other than Claude Sonnet 5.5), or that the model doesn't support images or Structured Outputs. |
| `MissingModelId`, `BadRequestFields` (status 500) | The Lambda's settings are missing or malformed. `npm run synth` normally catches this; fix `cdk.json` and run `npm run deploy`. |
| `ThrottlingException` | Bedrock's own per-account quota. Wait, or request a higher quota in Service Quotas. |
| `ResourceNotFoundException` | The model ID is misspelled. |
| `OutputSchemaMismatch`, `OutputNotJson`, `ModelReplyTruncated` | The model's answer was unusable. Try another model, or a sharper photo. |
| `OutputContentRejected` | The model put a brand or company name, or a health claim, in a generic name. Manual entry is the safe fallback. |

## 14. Delete everything

```sh
cd Ramen-Witch-/backend
npm run destroy     # type y when asked
```

This removes the API, the WAF, the Lambda functions, their logs and the catalog table. Some things are kept on purpose:

- **Only if you turned on sync:** the `UserData` table and the Cognito user pool. They hold people's own data, so CDK leaves them. Delete them when you are sure:

  ```sh
  aws dynamodb delete-table --table-name <UserDataTableName>
  aws cognito-idp delete-user-pool --user-pool-id <UserPoolId>
  ```

- **The CDK bootstrap stack**, if no other CDK app uses this account and Region. Open S3 in the console, find the bucket `cdk-hnb659fds-assets-<account>-us-east-2` and choose **Empty**, then run `aws cloudformation delete-stack --stack-name CDKToolkit`.
- **The budget** (Billing → Budgets), if you no longer want the emails.
- **The deploy key:** IAM → Users → `ramen-witch-deployer` → Security credentials → deactivate and delete the access key, or delete the user.

---

### Why a REST API and not an HTTP API

The plan was API Gateway's HTTP API. AWS WAF cannot be attached to HTTP APIs, only to REST APIs, CloudFront, load balancers and a few others. There were two ways to get a WAF:

1. **CloudFront in front of the HTTP API.** The WAF for CloudFront has to live in us-east-1, so this means a second stack in another Region. The HTTP API's own `execute-api` address would also stay reachable around the WAF, unless a shared secret header is added and checked.
2. **A REST API with a regional WAF attached directly.** One stack, one Region, and the WAF covers the only address. REST APIs also allow per-method throttling, which is how label reads get their stricter limit.

This backend uses option 2. The difference in price is about $2.50 per million requests, which is nothing at this scale.
