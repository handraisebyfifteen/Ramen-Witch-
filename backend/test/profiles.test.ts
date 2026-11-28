import { describe, expect, it } from 'vitest';
import { ConditionalCheckFailedException } from '@aws-sdk/client-dynamodb';
import { GetCommand, PutCommand } from '@aws-sdk/lib-dynamodb';
import {
  MAX_PROFILES_JSON_BYTES,
  createDynamoProfileStore,
  createProfilesHandler,
  type ProfileStore,
  type StoredProfiles,
} from '../src/profiles/handler';
import { CONTEXT, ORIGIN, eventFor, fakeNow, parseBody } from './helpers';

function memoryStore(): ProfileStore & { data: Map<string, StoredProfiles> } {
  const data = new Map<string, StoredProfiles>();
  return {
    data,
    async get(sub) {
      return data.get(sub);
    },
    async put(sub, baseRevision, next) {
      if ((data.get(sub)?.revision ?? 0) !== baseRevision) return false;
      data.set(sub, next);
      return true;
    },
  };
}

function signedIn(event: ReturnType<typeof eventFor>, sub = 'user-sub-0001') {
  (event.requestContext as any).authorizer = { claims: { sub } };
  return event;
}

const put = (body: unknown, sub?: string) => signedIn(eventFor(body, { method: 'PUT' }), sub);
const get = (sub?: string) => signedIn(eventFor(undefined, { method: 'GET' }), sub);
/** An object nested `depth` levels deep. */
const nested = (depth: number): Record<string, unknown> => (depth === 0 ? {} : { n: nested(depth - 1) });
const profile = { id: 'p1', name: 'my shoyu', saltPct: 16.0, densityGPerMl: 1.18 };

describe('/v1/me/profiles', () => {
  const setup = () => {
    const store = memoryStore();
    const handler = createProfilesHandler({ store, allowedOrigins: [ORIGIN], log: () => {}, now: fakeNow(), clock: () => new Date('2026-11-28T00:00:00Z') });
    return { store, handler };
  };

  it('needs a verified Cognito sub', async () => {
    const { handler } = setup();
    expect((await handler(eventFor(undefined, { method: 'GET' }), CONTEXT)).statusCode).toBe(401);
    expect((await handler(get('bad sub with spaces'), CONTEXT)).statusCode).toBe(401);
  });

  it('GET before any sync returns an empty list at revision 0', async () => {
    const { handler } = setup();
    const res = await handler(get(), CONTEXT);
    expect(res.statusCode).toBe(200);
    expect(parseBody(res)).toEqual({ schemaVersion: 'user-profiles.v1', revision: 0, updatedAt: null, profiles: [] });
  });

  it('PUT then GET round-trips, and each user sees only their own item', async () => {
    const { handler } = setup();
    const res = await handler(put({ schemaVersion: 'user-profiles.v1', baseRevision: 0, profiles: [profile] }), CONTEXT);
    expect(res.statusCode).toBe(200);
    expect(parseBody(res)).toEqual({ schemaVersion: 'user-profiles.v1', revision: 1, updatedAt: '2026-11-28T00:00:00.000Z' });
    expect(parseBody(await handler(get(), CONTEXT)).profiles).toEqual([profile]);
    expect(parseBody(await handler(get('user-sub-0002'), CONTEXT)).profiles).toEqual([]);
  });

  it('a PUT from a stale revision is a 409 conflict and changes nothing', async () => {
    const { handler, store } = setup();
    await handler(put({ schemaVersion: 'user-profiles.v1', baseRevision: 0, profiles: [profile] }), CONTEXT);
    const res = await handler(put({ schemaVersion: 'user-profiles.v1', baseRevision: 0, profiles: [] }), CONTEXT);
    expect(res.statusCode).toBe(409);
    expect(store.data.get('user-sub-0001')?.revision).toBe(1);
  });

  it('refuses bodies outside the envelope', async () => {
    const { handler } = setup();
    const bodies: unknown[] = [
      { baseRevision: 0, profiles: [] },
      { schemaVersion: 'user-profiles.v2', baseRevision: 0, profiles: [] },
      { schemaVersion: 'user-profiles.v1', baseRevision: -1, profiles: [] },
      { schemaVersion: 'user-profiles.v1', baseRevision: 0.5, profiles: [] },
      { schemaVersion: 'user-profiles.v1', baseRevision: 0, profiles: {} },
      { schemaVersion: 'user-profiles.v1', baseRevision: 0, profiles: ['text'] },
      { schemaVersion: 'user-profiles.v1', baseRevision: 0, profiles: Array.from({ length: 501 }, () => ({})) },
      { schemaVersion: 'user-profiles.v1', baseRevision: 0, profiles: [nested(9)] },
      { schemaVersion: 'user-profiles.v1', baseRevision: 0, profiles: [], extra: true },
    ];
    for (const body of bodies) expect((await handler(put(body), CONTEXT)).statusCode, JSON.stringify(body).slice(0, 80)).toBe(400);
    expect((await handler(signedIn(eventFor('{', { method: 'PUT', raw: true })), CONTEXT)).statusCode).toBe(400);
  });

  it('refuses a body over the size limit with 413', async () => {
    const { handler } = setup();
    const big = { schemaVersion: 'user-profiles.v1', baseRevision: 0, profiles: [{ note: 'x'.repeat(MAX_PROFILES_JSON_BYTES) }] };
    expect((await handler(put(big), CONTEXT)).statusCode).toBe(413);
  });

  it('the DynamoDB store keys by sub and writes conditionally', async () => {
    const sent: any[] = [];
    let fail = false;
    const doc = {
      send: async (command: any) => {
        sent.push(command);
        if (command instanceof PutCommand && fail) throw new ConditionalCheckFailedException({ message: 'no', $metadata: {} });
        return command instanceof GetCommand ? { Item: { sub: 's', revision: 2, updatedAt: 't', profilesJson: '[]' } } : {};
      },
    };
    const store = createDynamoProfileStore(doc as any, 'UserDataTable');
    expect(await store.get('s')).toEqual({ revision: 2, updatedAt: 't', profilesJson: '[]' });
    expect(sent[0].input).toEqual({ TableName: 'UserDataTable', Key: { sub: 's' }, ConsistentRead: true });
    expect(await store.put('s', 0, { revision: 1, updatedAt: 't', profilesJson: '[]' })).toBe(true);
    expect(sent[1].input.ConditionExpression).toBe('attribute_not_exists(#sub)');
    expect(await store.put('s', 2, { revision: 3, updatedAt: 't', profilesJson: '[]' })).toBe(true);
    expect(sent[2].input).toMatchObject({ ConditionExpression: '#revision = :base', ExpressionAttributeValues: { ':base': 2 } });
    fail = true;
    expect(await store.put('s', 2, { revision: 3, updatedAt: 't', profilesJson: '[]' })).toBe(false);
  });
});
