import { test } from 'node:test';
import { assert } from 'chai';
import createUsersService from '../../services/gamer-users-services.mjs';

const user = { id: 1, username: 'Alice', token: 'alice-token' };

for (const [action, args, method, dataArgs, result] of [
    ['fetchUser', [1], 'getUserById', [1], user],
    ['fetchUserIdByToken', ['alice-token'], 'getUserIdByToken', ['alice-token'], user],
    ['saveUser', ['Alice', 'alice-token'], 'addUserToMem', [{ username: 'Alice', token: 'alice-token' }], user],
    ['updateUser', [1, 'Alicia', 'new-token'], 'updateUserInMem', [1, { username: 'Alicia', token: 'new-token' }], { id: 1, username: 'Alicia', token: 'new-token' }],
    ['partialUpdateUser', [1, 'Alicia'], 'updateUserInMem', [1, { username: 'Alicia' }], { ...user, username: 'Alicia' }],
    ['deleteUser', [1], 'deleteUserInMem', [1], undefined],
    ['readUsers', [], 'readUsersFromFileSystem', [], [user]],
]) {
    test(`Users service ${action} calls the data module and returns its result`, async (t) => {
        const call = t.mock.fn(async () => result);
        const service = createUsersService({
            getUserById: async () => user,
            [method]: call,
        });

        assert.strictEqual(await service[action](...args), result);
        assert.deepEqual(call.mock.calls.map(({ arguments: args }) => args), [dataArgs]);
    });
}

test('Users service reports a missing user by ID', async () => {
    const service = createUsersService({ getUserById: async () => undefined });

    const error = await service.fetchUser(42).catch((error) => error);

    assert.include(error, { code: 2, message: 'User not found' });
});

test('Users service rejects a blank username before saving', async (t) => {
    const addUserToMem = t.mock.fn();
    const service = createUsersService({ addUserToMem });

    const error = await service.saveUser(' ', 'alice-token').catch((error) => error);

    assert.include(error, { code: 1, message: 'Invalid argument username' });
    assert.strictEqual(addUserToMem.mock.callCount(), 0);
});
