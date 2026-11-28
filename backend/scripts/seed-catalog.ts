/**
 * Writes backend/seed/catalog.v1.json into the IngredientCatalog table, with your own AWS
 * credentials (not the Lambda's, which can only read).
 *
 *   npm run seed                      # finds the table from the RamenWitchBackend stack outputs
 *   npm run seed -- --table <name>    # or name the table
 *   npm run seed -- --dry-run         # check and list the items, write nothing
 *
 * Every item is checked first (schema, no brand/product/shop names, no health wording);
 * one failing item stops the whole run before anything is written.
 */
import { CloudFormationClient, DescribeStacksCommand } from '@aws-sdk/client-cloudformation';
import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { BatchWriteCommand, DynamoDBDocumentClient } from '@aws-sdk/lib-dynamodb';
import seed from '../seed/catalog.v1.json';
import { isCatalogDocument, isPublishableItem } from '../src/catalog/catalogSchema';

const STACK_NAME = 'RamenWitchBackend';
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const tableFlag = args.indexOf('--table');

async function tableFromStack(): Promise<string> {
  const out = await new CloudFormationClient({}).send(new DescribeStacksCommand({ StackName: STACK_NAME }));
  const value = out.Stacks?.[0]?.Outputs?.find((o) => o.OutputKey === 'CatalogTableName')?.OutputValue;
  if (!value) throw new Error(`Stack ${STACK_NAME} has no CatalogTableName output. Deploy first, or pass --table <name>.`);
  return value;
}

async function main() {
  if (!isCatalogDocument(seed)) throw new Error('seed/catalog.v1.json does not match schema/ingredient-catalog.v1.json.');
  const bad = seed.items.filter((item) => !isPublishableItem(item)).map((item) => item.canonicalId);
  if (bad.length > 0) throw new Error(`These items fail the brand/health checks: ${bad.join(', ')}`);
  console.log(`${seed.items.length} items checked, catalog version ${seed.latestVersion}.`);
  if (dryRun) {
    for (const item of seed.items) console.log(`  ${item.canonicalId}: ${item.names.en} / ${item.names.ja}`);
    return;
  }

  const table = tableFlag >= 0 ? args[tableFlag + 1] : await tableFromStack();
  if (!table) throw new Error('--table needs a table name.');
  const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}));
  for (let i = 0; i < seed.items.length; i += 25) {
    let pending: Record<string, any[]> | undefined = {
      [table]: seed.items.slice(i, i + 25).map((Item) => ({ PutRequest: { Item } })),
    };
    for (let attempt = 0; pending && Object.keys(pending).length > 0; attempt++) {
      if (attempt > 5) throw new Error('DynamoDB kept some items unprocessed; run the seed again.');
      if (attempt > 0) await new Promise((r) => setTimeout(r, 200 * 2 ** attempt));
      const res = await doc.send(new BatchWriteCommand({ RequestItems: pending }));
      pending = res.UnprocessedItems as Record<string, any[]> | undefined;
    }
  }
  console.log(`Wrote ${seed.items.length} items to ${table}.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
