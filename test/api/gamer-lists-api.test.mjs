import { test } from 'node:test';
import { assert } from 'chai';
import createListsRouter from '../../api/gamer-lists-web-api.mjs';
import { routerRequest } from './router-request.mjs';

const list = { id: 'favorites', name: 'Favorites', description: 'My games', games: [] };
const listPath = '/lists/favorites';
const gamePath = `${listPath}/game/42`;

for (const [verb, path, payload, method, args, result] of [
    ['get', '/lists', undefined, 'getUsersList', [7], [list]],
    ['post', '/lists', { name: list.name, description: list.description }, 'createUserList', [7, list.name, list.description], list],
    ['get', listPath, undefined, 'getUserListById', [7, list.id], list],
    ['put', listPath, { name: list.name, description: list.description }, 'updateUserList', [7, list.id, list.name, list.description], list],
    ['patch', listPath, { description: list.description }, 'patchUserList', [7, list.id, undefined, list.description], list],
    ['delete', listPath, undefined, 'removeUserListById', [7, list.id], undefined],
    ['put', gamePath, undefined, 'addGameToUserList', [7, list.id, 42], { ...list, games: [{ id: 42 }] }],
    ['delete', gamePath, undefined, 'removeGameFromUserList', [7, list.id, 42], undefined],
]) {
    test(`${verb.toUpperCase()} ${path} authenticates and calls ${method}`, async (t) => {
        const fetchUserIdByToken = t.mock.fn(async () => ({ id: 7 }));
        const action = t.mock.fn(async () => result);
        const api = routerRequest('/lists', createListsRouter({ [method]: action }, { fetchUserIdByToken }));
        const req = api[verb](path).set('Authorization', 'Bearer user-token');
        if (payload) req.send(payload);

        const response = await req.expect(verb === 'delete' ? 204 : 200);

        assert.deepEqual(fetchUserIdByToken.mock.calls.map((call) => call.arguments), [['user-token']]);
        assert.deepEqual(action.mock.calls.map((call) => call.arguments), [args]);
        if (verb === 'delete') assert.strictEqual(response.text, '');
        else assert.deepEqual(response.body.data, result);
    });
}

for (const [header, status, title, tokenLookups] of [
    [undefined, 404, 'Not Found', []],
    ['Basic user-token', 401, 'Unauthorized', []],
    ['Bearer unknown-token', 401, 'Unauthorized', [['unknown-token']]],
]) {
    test(`GET /lists rejects ${header ?? 'a missing Authorization header'}`, async (t) => {
        const fetchUserIdByToken = t.mock.fn(async () => undefined);
        const getUsersList = t.mock.fn();
        const api = routerRequest('/lists', createListsRouter({ getUsersList }, { fetchUserIdByToken }));
        const req = api.get('/lists');
        if (header) req.set('Authorization', header);

        const response = await req.expect(status).expect('Content-Type', /application\/problem\+json/);

        assert.include(response.body, { status, title, instance: '/lists' });
        if (status === 401) assert.strictEqual(response.headers['www-authenticate'], 'Bearer');
        assert.deepEqual(fetchUserIdByToken.mock.calls.map((call) => call.arguments), tokenLookups);
        assert.strictEqual(getUsersList.mock.callCount(), 0);
    });
}

test('PATCH /lists/:id rejects unsupported fields before updating the list', async (t) => {
    const patchUserList = t.mock.fn();
    const api = routerRequest('/lists', createListsRouter(
        { patchUserList },
        { fetchUserIdByToken: async () => ({ id: 7 }) },
    ));

    const { body } = await api.patch(listPath).set('Authorization', 'Bearer user-token')
        .send({ games: [] }).expect(400);

    assert.include(body, { status: 400, title: 'Bad Request', instance: listPath });
    assert.include(body.detail, 'games');
    assert.strictEqual(patchUserList.mock.callCount(), 0);
});
