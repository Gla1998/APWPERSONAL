import assert from 'node:assert/strict';
import { test } from 'node:test';
import errors from '../../web/errors/errors.mjs';

test('Elasticsearch list writes report a rejected document as an application error', async (t) => {
    const previousPath = process.env.ELASTICSEARCH_PATH;
    process.env.ELASTICSEARCH_PATH = 'http://elastic.test';
    t.after(() => {
        if (previousPath === undefined) delete process.env.ELASTICSEARCH_PATH;
        else process.env.ELASTICSEARCH_PATH = previousPath;
    });

    const upstreamError = { error: { type: 'document_parsing_exception', reason: 'Too many mapped fields' } };
    const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(options.method, 'PUT');
        if (url === 'http://elastic.test/lists') return Response.json({ acknowledged: true });
        assert.equal(url, 'http://elastic.test/lists/_doc/list-1?refresh=wait_for');
        assert.equal(options.headers['Content-Type'], 'application/json');
        assert.deepEqual(JSON.parse(options.body), list);
        return Response.json(upstreamError, { status: 400 });
    });
    const { addListToMem } = await import('../../data/elastic/gamer-lists-elastic.mjs');
    const list = { id: 'list-1', userId: 'owner', name: 'Favorites', description: 'Saved games', games: [] };

    await assert.rejects(addListToMem(list), error => {
        assert.deepEqual(error, errors.ELASTIC_ERROR('Elasticsearch request failed (400)'));
        return true;
    });
    assert.equal(fetch.mock.callCount(), 2);
});
