import { test } from 'node:test';
import { assert } from 'chai';
import createListsService from '../../services/gamer-lists-services.mjs';

const list = { id: 'favorites', userId: 1, name: 'Favorites', description: 'My games', games: [] };
const game = { id: 42, name: 'Portal' };

for (const [action, args, method, dataArgs, result] of [
    ['createUserList', [1, 'Favorites', 'My games'], 'addListToMem', [1, { name: 'Favorites', description: 'My games' }], list],
    ['updateUserList', [1, list.id, 'Finished', 'Completed games'], 'updateListInMem', [1, list.id, { name: 'Finished', description: 'Completed games' }], { ...list, name: 'Finished', description: 'Completed games' }],
    ['patchUserList', [1, list.id, undefined, 'Completed games'], 'updateListInMem', [1, list.id, { description: 'Completed games' }], { ...list, description: 'Completed games' }],
    ['removeUserListById', [1, list.id], 'deleteListInMem', [1, list.id], undefined],
    ['getUserListById', [1, list.id], 'fetchListByIdFromMem', [1, list.id], list],
    ['getUsersList', [1], 'fetchUserListsFromMem', [1], [list]],
    ['removeGameFromUserList', [1, list.id, game.id], 'removeNewGameToUserList', [1, list.id, game.id], undefined],
]) {
    test(`Lists service ${action} validates the owner and forwards the request`, async (t) => {
        const validatesUserID = t.mock.fn(async () => true);
        const call = t.mock.fn(async () => result);
        const service = createListsService({ [method]: call }, { validatesUserID });

        assert.strictEqual(await service[action](...args), result);
        assert.deepEqual(validatesUserID.mock.calls.map((call) => call.arguments), [[1]]);
        assert.deepEqual(call.mock.calls.map((call) => call.arguments), [dataArgs]);
    });
}

for (const cached of [true, false]) {
    test(`Lists service adds a game ${cached ? 'from cache' : 'from RAWG on a cache miss'}`, async (t) => {
        const updatedList = { ...list, games: [game] };
        const addNewGameToUserList = t.mock.fn(async () => updatedList);
        const getGameById = t.mock.fn(async () => cached ? game : undefined);
        const fetchRawgGameById = t.mock.fn(async () => game);
        const service = createListsService(
            { addNewGameToUserList },
            { validatesUserID: async () => true },
            { getGameById, fetchRawgGameById },
        );

        assert.strictEqual(await service.addGameToUserList(1, list.id, game.id), updatedList);
        assert.deepEqual(getGameById.mock.calls.map((call) => call.arguments), [[game.id]]);
        assert.deepEqual(fetchRawgGameById.mock.calls.map((call) => call.arguments), cached ? [] : [[game.id]]);
        assert.deepEqual(addNewGameToUserList.mock.calls.map((call) => call.arguments), [[1, list.id, game]]);
    });
}

test('Lists service rejects an unknown owner before reading lists', async (t) => {
    const fetchUserListsFromMem = t.mock.fn();
    const service = createListsService({ fetchUserListsFromMem }, { validatesUserID: async () => false });

    const error = await service.getUsersList(42).catch((error) => error);

    assert.include(error, { code: 2, message: 'User not found' });
    assert.strictEqual(fetchUserListsFromMem.mock.callCount(), 0);
});

test('Lists service reports a missing list for a valid owner', async () => {
    const service = createListsService(
        { fetchListByIdFromMem: async () => undefined },
        { validatesUserID: async () => true },
    );

    const error = await service.getUserListById(1, 'missing').catch((error) => error);

    assert.include(error, { code: 2, message: 'Lista not found' });
});
