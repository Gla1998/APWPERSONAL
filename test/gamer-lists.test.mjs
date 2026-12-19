import { beforeEach, describe, it } from 'node:test';
import { assert } from 'chai';

describe('Lists in memory', () => {
    const ownerId = '11111111-1111-4111-8111-111111111111';
    const otherOwnerId = '22222222-2222-4222-8222-222222222222';
    let data;
    let version = 0;

    beforeEach(async () => {
        data = await import(`../data/memory/gamer-lists-mem.mjs?test=${++version}`);
    });

    const addList = (userId, fields) => data.addListToMem({ id: crypto.randomUUID(), userId, games: [], ...fields });

    it('inserts a list with an owner and empty games', async () => {
        const list = await addList(ownerId, { name: 'Favorites', description: 'My games' });

        assert.deepEqual(list, {
            id: list.id, userId: ownerId, games: [], name: 'Favorites', description: 'My games'
        });
        assert.deepEqual(await data.fetchListByIdFromMem(ownerId, list.id), list);
    });

    it('retrieves only the lists belonging to a user', async () => {
        const first = await addList(ownerId, { name: 'Favorites' });
        const second = await addList(ownerId, { name: 'Wishlist' });
        await addList(otherOwnerId, { name: 'Other user' });

        assert.notEqual(first.id, second.id);
        assert.deepEqual(await data.fetchUserListsFromMem(ownerId), [first, second]);
        assert.isUndefined(await data.fetchListByIdFromMem(otherOwnerId, first.id));
    });

    it('updates a list while preserving other fields and lists', async () => {
        const first = await addList(ownerId, { name: 'Favorites', description: 'My games' });
        const second = await addList(ownerId, { name: 'Wishlist' });

        const updated = await data.updateListInMem(ownerId, first.id, { name: 'Finished' });

        assert.deepEqual(updated, { ...first, name: 'Finished' });
        assert.deepEqual(await data.fetchListByIdFromMem(ownerId, first.id), updated);
        assert.deepEqual(await data.fetchListByIdFromMem(ownerId, second.id), second);
    });

    it('does not update or remove another user’s list', async () => {
        const list = await addList(ownerId, { name: 'Favorites' });

        await data.updateListInMem(otherOwnerId, list.id, { name: 'Changed' });
        await data.deleteListInMem(otherOwnerId, list.id);

        assert.deepEqual(await data.fetchListByIdFromMem(ownerId, list.id), list);
    });

    it('adds a game only to the selected list', async () => {
        const first = await addList(ownerId, { name: 'Favorites' });
        const second = await addList(ownerId, { name: 'Wishlist' });
        const game = { id: 3498, name: 'Grand Theft Auto V' };

        await data.addNewGameToUserList(ownerId, first.id, game);

        const games = (await data.fetchListByIdFromMem(ownerId, first.id)).games;
        assert.deepEqual(games[game.id], game);
        assert.deepEqual(Object.keys(games), [String(game.id)]);
        assert.deepEqual((await data.fetchListByIdFromMem(ownerId, second.id)).games, []);
    });

    it('removes a game by ID while preserving other games', async () => {
        const list = await addList(ownerId, { name: 'Favorites' });
        const first = { id: 3498, name: 'Grand Theft Auto V' };
        const second = { id: 4200, name: 'Portal 2' };
        await data.addNewGameToUserList(ownerId, list.id, first);
        await data.addNewGameToUserList(ownerId, list.id, second);

        await data.removeNewGameToUserList(ownerId, list.id, first.id);

        const games = (await data.fetchListByIdFromMem(ownerId, list.id)).games;
        assert.notProperty(games, String(first.id));
        assert.deepEqual(games[second.id], second);
        assert.deepEqual(Object.keys(games), [String(second.id)]);
    });

    it('removes only the selected list', async () => {
        const first = await addList(ownerId, { name: 'Favorites' });
        const second = await addList(ownerId, { name: 'Wishlist' });

        await data.deleteListInMem(ownerId, first.id);

        assert.isUndefined(await data.fetchListByIdFromMem(ownerId, first.id));
        assert.deepEqual(await data.fetchUserListsFromMem(ownerId), [second]);
    });
});
