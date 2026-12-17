import { beforeEach, describe, it } from 'node:test';
import { assert } from 'chai';

describe('Games in memory', () => {
    let data;
    let version = 0;

    beforeEach(async () => {
        data = await import(`../data/memory/rawg-games-data.mjs?test=${++version}`);
    });

    it('inserts and retrieves games using their RAWG IDs', async () => {
        const first = { id: 3498, name: 'Grand Theft Auto V' };
        const second = { id: 4200, name: 'Portal 2' };

        assert.deepEqual(await data.addGameToMem(first), first);
        await data.addGameToMem(second);

        assert.deepEqual(await data.getGameById(first.id), first);
        assert.deepEqual(await data.getGameById(second.id), second);
    });

    it('replaces a game with the same ID without changing other games', async () => {
        await data.addGameToMem({ id: 3498, name: 'Old name' });
        const other = await data.addGameToMem({ id: 4200, name: 'Portal 2' });
        const updated = { id: 3498, name: 'Updated name', rating: 4.5 };

        await data.addGameToMem(updated);

        assert.deepEqual(await data.getGameById(updated.id), updated);
        assert.deepEqual(await data.getGameById(other.id), other);
    });

    it('removes only the selected game', async () => {
        await data.addGameToMem({ id: 3498, name: 'Grand Theft Auto V' });
        const other = await data.addGameToMem({ id: 4200, name: 'Portal 2' });

        await data.deleteGameFromMem(3498);

        assert.isUndefined(await data.getGameById(3498));
        assert.deepEqual(await data.getGameById(other.id), other);
    });

    it('returns undefined for an unknown game', async () => {
        assert.isUndefined(await data.getGameById(999));
    });
});
