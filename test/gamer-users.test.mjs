import { beforeEach, describe, it, mock } from 'node:test';
import { assert } from 'chai';
import createUsersServices from '../services/gamer-users-services.mjs';
import { ERROR_CODES } from '../errors/errors.mjs';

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
            const changes = { username: 'alice-updated' };
            const user = await services.updateUser(1, changes.username);
            assert.deepEqual(data.updateUserInMem.mock.calls[0].arguments, [1, changes]);
            assert.deepEqual(user, { ...fictionalUsers[0], ...changes });
            assert.deepEqual(users[1], fictionalUsers[1]);
        });

        it('returns undefined when the data function cannot find the user', async () => {
            assert.isUndefined(await services.updateUser(99, 'missing'));
            assert.deepEqual(users, fictionalUsers);
        });
    });

    describe('Partial updates', () => {
        it('updates only the username when the token is omitted', async () => {
            const user = await services.partialUpdateUser(1, 'Updated');
            assert.deepEqual(data.updateUserInMem.mock.calls[0].arguments, [1, { username: 'Updated' }]);
            assert.equal(user.token, 'alice-token');
        });

        it('updates only the token when the username is omitted', async () => {
            const user = await services.partialUpdateUser(1, undefined, 'new-token');
            assert.deepEqual(data.updateUserInMem.mock.calls[0].arguments, [1, { token: 'new-token' }]);
            assert.equal(user.userName, 'alice');
            assert.equal(user.token, 'new-token');
        });

        it('updates both supplied fields', async () => {
            await services.partialUpdateUser(1, 'Updated', 'new-token');
            assert.deepEqual(data.updateUserInMem.mock.calls[0].arguments, [1, { username: 'Updated', token: 'new-token' }]);
        });
    });

    describe('Validation', () => {
        async function expectInvalid(action, field) {
            await action().then(
                () => assert.fail('Expected an application validation error'),
                error => {
                    assert.equal(error.code, ERROR_CODES.INVALID_PARAMETER_CODE);
                    assert.include(error.message, field);
                }
            );
            for (const method of Object.values(data)) assert.equal(method.mock.callCount(), 0);
            assert.deepEqual(users, fictionalUsers);
        }

        for (const action of ['save', 'update', 'partial update']) {
            it(`rejects blank and non-string usernames on ${action}`, async () => {
                for (const username of [null, '', '   ', '\t\n', 123, false, {}, []]) {
                    await expectInvalid(
                        () => action === 'save' ? services.saveUser(username)
                            : action === 'update' ? services.updateUser(1, username)
                            : services.partialUpdateUser(1, username),
                        'username'
                    );
                }
            });

            it(`rejects invalid supplied tokens on ${action}`, async () => {
                for (const token of [null, '', '   ', '\t\n', 123, false, {}, []]) {
                    await expectInvalid(
                        () => action === 'save' ? services.saveUser('Valid', token)
                            : action === 'update' ? services.updateUser(1, 'Valid', token)
                            : services.partialUpdateUser(1, 'Valid', token),
                        'token'
                    );
                }
            });
        }

        it('requires a username on create and full update', async () => {
            await expectInvalid(() => services.saveUser(undefined, 'token'), 'username');
            await expectInvalid(() => services.updateUser(1, undefined, 'token'), 'username');
        });

        for (const method of ['fetchUserIdByToken', 'validatesToken']) {
            it(`requires nonblank token text for ${method}`, async () => {
                for (const token of [undefined, null, '', '  ', 123, false, {}, []]) {
                    await expectInvalid(() => services[method](token), 'token');
                }
            });
        }

        it('allows an omitted token when creating a user', async () => {
            const user = await services.saveUser('carol');
            assert.deepEqual(data.addUserToMem.mock.calls[0].arguments, [{ userName: 'carol' }]);
            assert.notProperty(user, 'token');
        });

        it('validates and forwards a supplied token on full update', async () => {
            const user = await services.updateUser(1, 'Updated', 'new-token');
            assert.deepEqual(data.updateUserInMem.mock.calls[0].arguments, [1, { username: 'Updated', token: 'new-token' }]);
            assert.equal(user.token, 'new-token');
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
