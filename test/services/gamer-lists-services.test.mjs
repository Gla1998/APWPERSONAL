import { test } from 'node:test';
import { assert } from 'chai';
import createListsService from '../../services/gamer-lists-services.mjs';

const list = { id: '33333333-3333-4333-8333-333333333333', userId: '11111111-1111-4111-8111-111111111111', name: 'Favorites', description: 'My games', games: [] };
const game = { id: 42, name: 'Portal' };

test('Lists service creates a list with an ID, owner, and empty games', async (t) => {
    const validatesUserID = t.mock.fn(async () => true);
    const addListToMem = t.mock.fn(async (record) => record);
    const service = createListsService({ addListToMem }, { validatesUserID });

    const created = await service.createUserList(list.userId, list.name, list.description);
    const { id, ...fields } = created;

    assert.match(id, /^[0-9a-f-]{36}$/i);
    assert.deepEqual(fields, { userId: list.userId, name: list.name, description: list.description, games: [] });
    assert.deepEqual(validatesUserID.mock.calls.map(call => call.arguments), [[list.userId]]);
    assert.deepEqual(addListToMem.mock.calls.map(call => call.arguments), [[created]]);
});

for (const [action, args, method, dataArgs, result] of [
    ['updateUserList', [list.userId, list.id, 'Finished', 'Completed games'], 'updateListInMem', [list.userId, list.id, { name: 'Finished', description: 'Completed games' }], { ...list, name: 'Finished', description: 'Completed games' }],
    ['patchUserList', [list.userId, list.id, undefined, 'Completed games'], 'updateListInMem', [list.userId, list.id, { description: 'Completed games' }], { ...list, description: 'Completed games' }],
    ['removeUserListById', [list.userId, list.id], 'deleteListInMem', [list.userId, list.id], undefined],
    ['getUserListById', [list.userId, list.id], 'fetchListByIdFromMem', [list.userId, list.id], list],
    ['getUsersList', [list.userId], 'fetchUserListsFromMem', [list.userId], [list]],
    ['removeGameFromUserList', [list.userId, list.id, game.id], 'removeNewGameToUserList', [list.userId, list.id, game.id], undefined],
]) {
    test(`Lists service ${action} validates the owner and forwards the request`, async (t) => {
        const validatesUserID = t.mock.fn(async () => true);
        const call = t.mock.fn(async () => result);
        const service = createListsService({ [method]: call }, { validatesUserID });

        assert.strictEqual(await service[action](...args), result);
        assert.deepEqual(validatesUserID.mock.calls.map((call) => call.arguments), [[list.userId]]);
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

        assert.strictEqual(await service.addGameToUserList(list.userId, list.id, game.id), updatedList);
        assert.deepEqual(getGameById.mock.calls.map((call) => call.arguments), [[game.id]]);
        assert.deepEqual(fetchRawgGameById.mock.calls.map((call) => call.arguments), cached ? [] : [[game.id]]);
        assert.deepEqual(addNewGameToUserList.mock.calls.map((call) => call.arguments), [[list.userId, list.id, game]]);
    });
}

test('Lists service rejects an unknown owner before reading lists', async (t) => {
    const fetchUserListsFromMem = t.mock.fn();
    const service = createListsService({ fetchUserListsFromMem }, { validatesUserID: async () => false });

    const error = await service.getUsersList(list.userId).catch((error) => error);

    assert.include(error, { code: 2, message: 'User not found' });
    assert.strictEqual(fetchUserListsFromMem.mock.callCount(), 0);
});

test('Lists service reports a missing list for a valid owner', async () => {
    const service = createListsService(
        { fetchListByIdFromMem: async () => undefined },
        { validatesUserID: async () => true },
    );

    const error = await service.getUserListById(list.userId, '22222222-2222-4222-8222-222222222222').catch((error) => error);

    assert.include(error, { code: 2, message: 'Lista not found' });
});
