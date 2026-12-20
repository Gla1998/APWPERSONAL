import { strict as assert } from 'node:assert';
import { describe, it } from 'mocha';
import createGamerDataElastic from '../../data/gamer-data-elastic.mjs';

const BASE_URL = 'http://elastic:9200';

describe('gamer-data-elastic', () => {
  it('stores and retrieves a user and their lists using Elasticsearch HTTP requests', async () => {
    const data = createGamerDataElastic({ baseUrl: BASE_URL, fetchFn: createFakeElastic().fetch });
    const user = await data.createUser('ana');
    assert.equal((await data.getUserByToken(user.token)).username, 'ana');
    assert.equal(await data.getUserByToken('unknown-token'), undefined);
    const list = await data.createList(user.id, { name: 'RPGs', description: '' });
    assert.equal((await data.getList(user.id, list.id)).name, 'RPGs');
    assert.equal((await data.getLists(user.id)).length, 1);
    assert.equal(await data.getList('another-user', list.id), undefined);
    assert.equal(await data.deleteList(user.id, list.id), true);
    assert.equal(await data.getList(user.id, list.id), undefined);
  });

  it('adds and removes games, rejecting duplicates', async () => {
    const data = createGamerDataElastic({ baseUrl: BASE_URL, fetchFn: createFakeElastic().fetch });
    const list = await data.createList('u1', { name: 'Favs', description: '' });
    const game = { gameId: 7, gameName: 'Celeste' };
    assert.equal((await data.addGameToList('u1', list.id, game, 5)).games[7].gameName, 'Celeste');
    await assert.rejects(() => data.addGameToList('u1', list.id, game, 5), { code: 'DUPLICATE_GAME' });
    assert.deepEqual((await data.removeGameFromList('u1', list.id, 7)).games, {});
  });

  it('sends the API key, or basic credentials, on every request', async () => {
    const seen = [];
    const spy = async (url, options) => {
      seen.push(options.headers.Authorization);
      return response(200, { found: false });
    };
    await createGamerDataElastic({ baseUrl: BASE_URL, apiKey: 'k', fetchFn: spy }).getUserByToken('t');
    await createGamerDataElastic({ baseUrl: BASE_URL, username: 'u', password: 'p', fetchFn: spy }).getUserByToken('t');
    assert.ok(seen.length >= 2);
    assert.ok(seen.slice(0, seen.length / 2).every((h) => h === 'ApiKey k'));
    assert.ok(seen.slice(seen.length / 2).every((h) => h === `Basic ${Buffer.from('u:p').toString('base64')}`));
  });

  it('turns Elasticsearch HTTP failures into STORE_UNAVAILABLE', async () => {
    const data = createGamerDataElastic({ baseUrl: BASE_URL, fetchFn: async () => response(503, {}) });
    await assert.rejects(() => data.createUser('ana'), { code: 'STORE_UNAVAILABLE' });
  });

  it('turns network failures into STORE_UNAVAILABLE and timeouts into STORE_TIMEOUT', async () => {
    const down = createGamerDataElastic({
      baseUrl: BASE_URL,
      fetchFn: async () => { throw new TypeError('fetch failed'); },
    });
    await assert.rejects(() => down.createUser('ana'), { code: 'STORE_UNAVAILABLE' });

    const slow = createGamerDataElastic({
      baseUrl: BASE_URL,
      fetchFn: async () => { throw Object.assign(new Error('timed out'), { name: 'TimeoutError' }); },
    });
    await assert.rejects(() => slow.createUser('ana'), { code: 'STORE_TIMEOUT' });
  });
});

// In-memory stand-in for the parts of Elasticsearch's HTTP API that the module uses.
function createFakeElastic() {
  const docs = new Map();
  const indices = new Set();
  async function fetch(url, options = {}) {
    const method = options.method ?? 'GET';
    const [, index, kind, id] = new URL(url).pathname.split('/');
    const key = `${index}/${decodeURIComponent(id ?? '')}`;
    if (!kind && method === 'PUT') {
      if (indices.has(index)) return response(400, { error: { type: 'resource_already_exists_exception' } });
      indices.add(index);
      return response(200, { acknowledged: true });
    }
    if (kind === '_doc' && method === 'PUT') {
      docs.set(key, JSON.parse(options.body));
      return response(201, { result: 'created' });
    }
    if (kind === '_doc' && method === 'GET') {
      const doc = docs.get(key);
      return doc ? response(200, { found: true, _source: doc }) : response(404, { found: false });
    }
    if (kind === '_doc' && method === 'DELETE') {
      return docs.delete(key) ? response(200, { result: 'deleted' }) : response(404, {});
    }
    if (kind === '_search') {
      const [{ term }] = JSON.parse(options.body).query.bool.should;
      const [field, value] = Object.entries(term)[0];
      const hits = [...docs.entries()]
        .filter(([k, doc]) => k.startsWith(`${index}/`) && doc[field] === value)
        .map(([, doc]) => ({ _source: doc }));
      return response(200, { hits: { hits } });
    }
    return response(500, {});
  }
  return { fetch };
}

function response(status, body) {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}
