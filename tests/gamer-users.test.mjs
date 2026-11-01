import { afterEach, beforeEach, describe, it } from 'node:test';
import { assert } from 'chai';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { deleteUser, fetchUser, readUsers, saveUser, updateUser } from '../services/gamer-users-services.mjs';

describe('User management', { concurrency: false }, () => {
    let originalDirectory;
    let temporaryDirectory;

    beforeEach(async () => {
        originalDirectory = process.cwd();
        temporaryDirectory = await mkdtemp(join(tmpdir(), 'gamer-users-test-'));
        await writeFile(join(temporaryDirectory, 'user.json'), '[]');
        process.chdir(temporaryDirectory);
    });

    afterEach(async () => {
        process.chdir(originalDirectory);
        await rm(temporaryDirectory, { recursive: true, force: true });
    });

    describe('Retrievals', () => {
        it('reads users already stored in the file', async () => {
            const users = [{ id: 7, userName: 'alice', token: 'alice-token' }];
            await writeFile('user.json', JSON.stringify(users));

            assert.deepEqual(await readUsers(), users);
        });

        it('gets the requested user by ID from the file', async () => {
            const alice = { id: 1, userName: 'alice', token: 'alice-token' };
            const bob = { id: 2, userName: 'bob', token: 'bob-token' };
            await writeFile('user.json', JSON.stringify([alice, bob]));

            assert.deepEqual(await fetchUser(2), bob);
        });

        it('returns undefined when the requested user does not exist', async () => {
            await saveUser('alice', 'alice-token');

            assert.isUndefined(await fetchUser(99));
        });

        it('returns an empty list when the users file is empty', async () => {
            await writeFile('user.json', '');

            assert.deepEqual(await readUsers(), []);
        });
    });

    describe('Inserts', () => {
        it('creates a user and stores their name, token and generated ID in the file', async () => {
            await saveUser('alice', 'alice-token');

            const users = JSON.parse(await readFile('user.json', 'utf8'));
            assert.deepEqual(users, [{ id: 1, userName: 'alice', token: 'alice-token' }]);
        });

        it('creates another user without overwriting the existing user', async () => {
            await saveUser('alice', 'alice-token');
            await saveUser('bob', 'bob-token');

            assert.deepEqual(await readUsers(), [
                { id: 1, userName: 'alice', token: 'alice-token' },
                { id: 2, userName: 'bob', token: 'bob-token' }
            ]);
        });
    });

    describe('Updates', () => {
        it('updates the requested user in the file and preserves the other users', async () => {
            const alice = { id: 1, userName: 'alice', token: 'alice-token' };
            const bob = { id: 2, userName: 'bob', token: 'bob-token' };
            const updatedAlice = { id: 1, userName: 'alice-updated', token: 'new-alice-token' };
            await writeFile('user.json', JSON.stringify([alice, bob]));

            await updateUser(1, updatedAlice);

            const users = JSON.parse(await readFile('user.json', 'utf8'));
            assert.deepEqual(users, [updatedAlice, bob]);
            assert.lengthOf(users, 2);
        });
    });

    describe('Deletes', () => {
        it('deletes the requested user from the file and preserves the other users', async () => {
            const alice = { id: 1, userName: 'alice', token: 'alice-token' };
            const bob = { id: 2, userName: 'bob', token: 'bob-token' };
            await writeFile('user.json', JSON.stringify([alice, bob]));

            await deleteUser(1);

            const users = JSON.parse(await readFile('user.json', 'utf8'));
            assert.deepEqual(users, [bob]);
        });

        it('stores an empty list after deleting the last user', async () => {
            await saveUser('alice', 'alice-token');

            await deleteUser(1);

            assert.deepEqual(await readUsers(), []);
        });

        it('preserves existing users when deleting an ID that does not exist', async () => {
            const alice = { id: 1, userName: 'alice', token: 'alice-token' };
            await writeFile('user.json', JSON.stringify([alice]));

            await deleteUser(99);

            assert.deepEqual(await readUsers(), [alice]);
        });
    });
});
