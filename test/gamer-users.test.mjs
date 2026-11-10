import { beforeEach, describe, it, mock } from 'node:test';
import { assert } from 'chai';
import createUsersServices from '../services/gamer-users-services.mjs';

const fictionalUsers = [
    { id: 1, userName: 'alice', token: 'alice-token' },
    { id: 2, userName: 'bob', token: 'bob-token' }
];

describe('User services', { concurrency: false }, () => {
    let users;
    let data;
    let services;

    beforeEach(() => {
        users = structuredClone(fictionalUsers);
        data = {
            getUserById: mock.fn(async id => users.find(user => user.id === id)),
            getUserIdByToken: mock.fn(async token => users.find(user => user.token === token)),
            validatesTokenFromUser: mock.fn(async token => users.find(user => user.token === token)),
            readUsersFromFileSystem: mock.fn(async () => users),
            addUserToMem: mock.fn(async fields => {
                const user = { id: users.length + 1, ...fields };
                users.push(user);
                return user;
            }),
            updateUserInMem: mock.fn(async (id, fields) => {
                const user = users.find(user => user.id === id);
                if (user) Object.assign(user, fields);
                return user;
            }),
            deleteUserInMem: mock.fn(async id => { users = users.filter(user => user.id !== id); })
        };
        services = createUsersServices(data);
    });

    describe('Retrievals', () => {
        it('passes the requested ID to the data function and returns its user', async () => {
            assert.deepEqual(await services.fetchUser(2), fictionalUsers[1]);
            assert.deepEqual(data.getUserById.mock.calls[0].arguments, [2]);
        });

        it('returns undefined for a missing user', async () => {
            assert.isUndefined(await services.fetchUser(99));
        });

        it('looks up a user by token', async () => {
            assert.deepEqual(await services.fetchUserIdByToken('alice-token'), fictionalUsers[0]);
            assert.deepEqual(data.getUserIdByToken.mock.calls[0].arguments, ['alice-token']);
        });

        it('reads users from the injected array without filesystem access', async () => {
            assert.deepEqual(await services.readUsers(), fictionalUsers);
            assert.equal(data.readUsersFromFileSystem.mock.callCount(), 1);
        });

        it('validates known and unknown tokens through the data function', async () => {
            assert.deepEqual(await services.validatesToken('bob-token'), fictionalUsers[1]);
            assert.isUndefined(await services.validatesToken('unknown-token'));
            assert.deepEqual(data.validatesTokenFromUser.mock.calls[0].arguments, ['bob-token']);
        });
    });

    describe('Inserts', () => {
        it('builds the user object and returns the created user', async () => {
            const user = await services.saveUser('carol', 'carol-token');
            assert.deepEqual(data.addUserToMem.mock.calls[0].arguments, [{ userName: 'carol', token: 'carol-token' }]);
            assert.deepEqual(user, { id: 3, userName: 'carol', token: 'carol-token' });
            assert.deepEqual(users, [...fictionalUsers, user]);
        });
    });

    describe('Updates', () => {
        it('passes the ID and changes to the data function and returns its result', async () => {
            const changes = { userName: 'alice-updated' };
            const user = await services.updateUser(1, changes);
            assert.deepEqual(data.updateUserInMem.mock.calls[0].arguments, [1, changes]);
            assert.deepEqual(user, { ...fictionalUsers[0], ...changes });
            assert.deepEqual(users[1], fictionalUsers[1]);
        });

        it('returns undefined when the data function cannot find the user', async () => {
            assert.isUndefined(await services.updateUser(99, { userName: 'missing' }));
            assert.deepEqual(users, fictionalUsers);
        });
    });

    describe('Deletes', () => {
        it('passes the user ID to the data function', async () => {
            await services.deleteUser(1);
            assert.deepEqual(data.deleteUserInMem.mock.calls[0].arguments, [1]);
            assert.deepEqual(users, [fictionalUsers[1]]);
        });

        it('preserves users when deleting an unknown ID', async () => {
            await services.deleteUser(99);
            assert.deepEqual(users, fictionalUsers);
        });
    });

    it('propagates data errors unchanged', async () => {
        const error = new Error('Data failure');
        data.getUserById.mock.mockImplementation(async () => { throw error; });
        await services.fetchUser(1).then(
            () => assert.fail('Expected the data error to propagate'),
            actual => assert.strictEqual(actual, error)
        );
    });
});
