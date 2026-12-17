import { test } from 'node:test';
import { assert } from 'chai';
import createUsersService from '../../services/gamer-users-services.mjs';

const userId = '11111111-1111-4111-8111-111111111111';
const user = { id: userId, username: 'Alice', token: 'alice-token' };

for (const [action, args, method, dataArgs, result] of [
    ['fetchUser', [userId], 'getUserById', [userId], user],
    ['fetchUserIdByToken', ['alice-token'], 'getUserIdByToken', ['alice-token'], user],
    ['saveUser', ['Alice', 'alice-token'], 'addUserToMem', [{ username: 'Alice', token: 'alice-token' }], user],
    ['updateUser', [userId, 'Alicia', 'new-token'], 'updateUserInMem', [userId, { username: 'Alicia', token: 'new-token' }], { id: userId, username: 'Alicia', token: 'new-token' }],
    ['partialUpdateUser', [userId, 'Alicia'], 'updateUserInMem', [userId, { username: 'Alicia' }], { ...user, username: 'Alicia' }],
    ['deleteUser', [userId], 'deleteUserInMem', [userId], undefined],
    ['readUsers', [], 'readUsersFromFileSystem', [], [user]],
]) {
    test(`Users service ${action} calls the data module and returns its result`, async (t) => {
        const call = t.mock.fn(async () => result);
        const service = createUsersService({
            getUserById: async () => user,
            [method]: call,
        });

        assert.strictEqual(await service[action](...args), result);
        const calls = call.mock.calls.map(call => call.arguments);
        if (action === 'saveUser') {
            assert.lengthOf(calls, 1);
            const [{ id, ...userFields }] = calls[0];
            assert.match(id, /^[0-9a-f-]{36}$/i);
            assert.deepEqual([userFields], dataArgs);
        } else {
            assert.deepEqual(calls, [dataArgs]);
        }
    });
}

test('Users service reports a missing user by ID', async () => {
    const service = createUsersService({ getUserById: async () => undefined });

    const error = await service.fetchUser(userId).catch((error) => error);

    assert.include(error, { code: 2, message: 'User not found' });
});

test('Users service rejects a blank username before saving', async (t) => {
    const addUserToMem = t.mock.fn();
    const service = createUsersService({ addUserToMem });

    const error = await service.saveUser(' ', 'alice-token').catch((error) => error);

    assert.include(error, { code: 1, message: 'Invalid argument username' });
    assert.strictEqual(addUserToMem.mock.callCount(), 0);
});
