import { assert } from 'chai';

describe('Users in memory', () => {
    let data;
    let version = 0;

    beforeEach(async () => {
        // A fresh module gives each test its own empty collection, without file access.
        data = await import(`../data/gamer-users-mem.mjs?test=${++version}`);
    });

    it('inserts users with different IDs and retrieves them', async () => {
        const first = await data.addUserToMem({ userName: 'Alice', token: 'alice-token' });
        const second = await data.addUserToMem({ userName: 'Bob', token: 'bob-token' });

        assert.notEqual(first.id, second.id);
        assert.deepEqual(await data.getUserById(first.id), first);
        assert.deepEqual(await data.getUserById(second.id), second);
        assert.deepEqual(await data.getUserIdByToken('alice-token'), first);
    });

    it('updates a user while preserving other fields and users', async () => {
        const first = await data.addUserToMem({ userName: 'Alice', token: 'alice-token' });
        const second = await data.addUserToMem({ userName: 'Bob' });

        const updated = await data.updateUserInMem(first.id, { userName: 'Alicia' });

        assert.deepEqual(updated, { ...first, userName: 'Alicia' });
        assert.deepEqual(await data.getUserById(first.id), updated);
        assert.deepEqual(await data.getUserById(second.id), second);
    });

    it('removes only the selected user', async () => {
        const first = await data.addUserToMem({ userName: 'Alice' });
        const second = await data.addUserToMem({ userName: 'Bob' });

        await data.deleteUserInMem(first.id);

        assert.isUndefined(await data.getUserById(first.id));
        assert.deepEqual(await data.getUserById(second.id), second);
    });

    it('returns undefined for an unknown user or token', async () => {
        assert.isUndefined(await data.getUserById('22222222-2222-4222-8222-222222222222'));
        assert.isUndefined(await data.getUserIdByToken('unknown'));
    });
});
