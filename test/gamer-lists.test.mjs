import { assert } from 'chai';

describe('Lists in memory', () => {
    let data;
    let version = 0;

    beforeEach(async () => {
        data = await import(`../storage/gamer-lists-mem.mjs?test=${++version}`);
    });

    it('inserts a list with an owner and empty games', async () => {
        const list = await data.addListToMem(1, { name: 'Favorites', description: 'My games' });

        assert.deepEqual(list, {
            id: list.id, userId: 1, games: [], name: 'Favorites', description: 'My games'
        });
        assert.deepEqual(await data.fetchListByIdFromMem(1, list.id), list);
    });

    it('retrieves only the lists belonging to a user', async () => {
        const first = await data.addListToMem(1, { name: 'Favorites' });
        const second = await data.addListToMem(1, { name: 'Wishlist' });
        await data.addListToMem(2, { name: 'Other user' });

        assert.notEqual(first.id, second.id);
        assert.deepEqual(await data.fetchUserListsFromMem(1), [first, second]);
        assert.isUndefined(await data.fetchListByIdFromMem(2, first.id));
    });

    it('updates a list while preserving other fields and lists', async () => {
        const first = await data.addListToMem(1, { name: 'Favorites', description: 'My games' });
        const second = await data.addListToMem(1, { name: 'Wishlist' });

        const updated = await data.updateListInMem(1, first.id, { name: 'Finished' });

        assert.deepEqual(updated, { ...first, name: 'Finished' });
        assert.deepEqual(await data.fetchListByIdFromMem(1, first.id), updated);
        assert.deepEqual(await data.fetchListByIdFromMem(1, second.id), second);
    });

    it('does not update or remove another user’s list', async () => {
        const list = await data.addListToMem(1, { name: 'Favorites' });

        await data.updateListInMem(2, list.id, { name: 'Changed' });
        await data.deleteListInMem(2, list.id);

        assert.deepEqual(await data.fetchListByIdFromMem(1, list.id), list);
    });

    it('adds a game only to the selected list', async () => {
        const first = await data.addListToMem(1, { name: 'Favorites' });
        const second = await data.addListToMem(1, { name: 'Wishlist' });
        const game = { id: 3498, name: 'Grand Theft Auto V' };

        await data.addNewGameToUserList(1, first.id, game);

        assert.deepEqual((await data.fetchListByIdFromMem(1, first.id)).games, [game]);
        assert.deepEqual((await data.fetchListByIdFromMem(1, second.id)).games, []);
    });

    it('removes only the selected list', async () => {
        const first = await data.addListToMem(1, { name: 'Favorites' });
        const second = await data.addListToMem(1, { name: 'Wishlist' });

        await data.deleteListInMem(1, first.id);

        assert.isUndefined(await data.fetchListByIdFromMem(1, first.id));
        assert.deepEqual(await data.fetchUserListsFromMem(1), [second]);
    });
});
