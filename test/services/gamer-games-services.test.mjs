import { test } from 'node:test';
import { assert } from 'chai';
import createGamesService from '../../services/gamer-games-services.mjs';

const game = { id: 42, name: 'Portal' };

for (const [action, args, method, dataArgs, result] of [
    ['fetchGameById', [game.id], 'getGameById', [game.id], game],
    ['saveGame', [game], 'addGameToMem', [game], game],
    ['deleteGame', [game.id], 'deleteGameFromMem', [game.id], undefined],
    ['fetchRawgGameWithFilters', ['Portal', 'puzzle', '4', '2', '10'], 'fetchRawgGameWithFilters',
        [['search=Portal', 'genres=puzzle', 'platforms=4', 'page=2', 'page_size=10']], [game]],
    ['fetchRawgGameWithFilters', [], 'fetchRawgGameWithFilters', [[]], [game]],
]) {
    test(`Games service ${action}${args.length === 0 ? ' without filters' : ''} forwards the request`, async (t) => {
        const call = t.mock.fn(async () => result);
        const service = createGamesService({ [method]: call });

        assert.strictEqual(await service[action](...args), result);
        assert.deepEqual(call.mock.calls.map((call) => call.arguments), [dataArgs]);
    });
}

for (const cached of [true, false]) {
    test(`Games service returns a game ${cached ? 'from cache' : 'from RAWG on a cache miss'}`, async (t) => {
        const getGameById = t.mock.fn(async () => cached ? game : undefined);
        const fetchRawgGameById = t.mock.fn(async () => game);
        const service = createGamesService({ getGameById, fetchRawgGameById });

        assert.strictEqual(await service.fetchRawgGameById(game.id), game);
        assert.deepEqual(getGameById.mock.calls.map((call) => call.arguments), [[game.id]]);
        assert.deepEqual(fetchRawgGameById.mock.calls.map((call) => call.arguments), cached ? [] : [[game.id]]);
    });
}

test('Games service rejects an invalid ID before reading data', async (t) => {
    const getGameById = t.mock.fn();
    const service = createGamesService({ getGameById });

    const error = await service.fetchGameById('42').catch((error) => error);

    assert.include(error, { code: 1, message: 'Invalid argument gameId' });
    assert.strictEqual(getGameById.mock.callCount(), 0);
});
