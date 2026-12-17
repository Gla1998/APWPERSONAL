import assert from 'node:assert/strict';
import { test } from 'node:test';

test('Elasticsearch list writes preserve the status and reason of a rejected document', async (t) => {
    const previousPath = process.env.ELASTICSEARCH_PATH;
    process.env.ELASTICSEARCH_PATH = 'http://elastic.test';
    t.after(() => {
        if (previousPath === undefined) delete process.env.ELASTICSEARCH_PATH;
        else process.env.ELASTICSEARCH_PATH = previousPath;
    });

    const upstreamError = { error: { type: 'document_parsing_exception', reason: 'Too many mapped fields' } };
    const fetch = t.mock.method(globalThis, 'fetch', async (url) => {
        if (url === 'http://elastic.test/lists') return Response.json({ acknowledged: true });
        assert.equal(url, 'http://elastic.test/lists/_doc/list-1?refresh=wait_for');
        return Response.json(upstreamError, { status: 400 });
    });
    const { addListToMem } = await import('../../data/elastic/gamer-lists-elastic.mjs');
    const list = { id: 'list-1', userId: 'owner', name: 'Favorites', description: 'Saved games', games: [] };

    await assert.rejects(addListToMem(list), {
        status: 400,
        body: upstreamError
    });
    assert.equal(fetch.mock.callCount(), 2);
});
