import { test } from 'node:test';
import { assert } from 'chai';
import createUsersRouter from '../../web/api/gamer-user-web-api.mjs';
import { routerRequest } from './router-request.mjs';

const user = { id: '11111111-1111-4111-8111-111111111111', username: 'Alice' };

test('POST /users parses JSON and registers a user without authentication', async (t) => {
    const saveUser = t.mock.fn(async (username, token) => ({ id: user.id, username, token }));
    const api = routerRequest('/users', createUsersRouter({ saveUser }));

    const { body } = await api.post('/users').send({ username: 'Alice' }).expect(200);

    assert.match(body.data.token, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    assert.deepEqual(saveUser.mock.calls.map((call) => call.arguments), [['Alice', body.data.token]]);
    assert.deepEqual(body, { success: 200, statusCode: 200, data: { ...user, token: body.data.token } });
});

for (const [verb, payload, method, args] of [
    ['get', undefined, 'fetchUser', [user.id]],
    ['put', { username: 'Alice', token: 'new-token' }, 'updateUser', [user.id, 'Alice', 'new-token']],
    ['patch', { username: 'Alice' }, 'partialUpdateUser', [user.id, 'Alice', undefined]],
    ['delete', undefined, 'deleteUser', [user.id]],
]) {
    test(`${verb.toUpperCase()} /users/:id authenticates and calls ${method}`, async (t) => {
        const fetchUserIdByToken = t.mock.fn(async () => user);
        const action = t.mock.fn(async () => user);
        const api = routerRequest('/users', createUsersRouter({ fetchUserIdByToken, [method]: action }));
        const req = api[verb](`/users/${user.id}`).set('Authorization', 'Bearer user-token');
        if (payload) req.send(payload);

        const response = await req.expect(verb === 'delete' ? 204 : 200);

        assert.deepEqual(fetchUserIdByToken.mock.calls.map((call) => call.arguments), [['user-token']]);
        assert.deepEqual(action.mock.calls.map((call) => call.arguments), [args]);
        if (verb === 'delete') assert.strictEqual(response.text, '');
        else assert.deepEqual(response.body.data, user);
    });
}

test('GET /users/:id rejects an authenticated request for another user', async (t) => {
    const fetchUser = t.mock.fn();
    const api = routerRequest('/users', createUsersRouter({
        fetchUserIdByToken: async () => user,
        fetchUser,
    }));

    const { body } = await api.get('/users/22222222-2222-4222-8222-222222222222').set('Authorization', 'Bearer user-token')
        .expect(403).expect('Content-Type', /application\/problem\+json/);

    assert.include(body, { status: 403, title: 'Forbidden', instance: '/users/22222222-2222-4222-8222-222222222222' });
    assert.strictEqual(fetchUser.mock.callCount(), 0);
});

test('POST /users rejects a missing username before calling the service', async (t) => {
    const saveUser = t.mock.fn();
    const api = routerRequest('/users', createUsersRouter({ saveUser }));

    const { body } = await api.post('/users').send({}).expect(400);

    assert.include(body, { status: 400, title: 'Bad Request', instance: '/users' });
    assert.include(body.detail, 'username');
    assert.strictEqual(saveUser.mock.callCount(), 0);
});
