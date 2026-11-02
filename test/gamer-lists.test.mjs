import { afterEach, beforeEach, describe, it } from 'node:test';
import { assert } from 'chai';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getUserListById, newUserList, removeUserListById, updateUserListById } from '../services/gamer-lists-services.mjs';
import { readListsFromFileSystem } from '../storage/gamer-lists-mem.mjs';

describe('List management', () => {
    let originalDirectory;
    let temporaryDirectory;

    beforeEach(async () => {
        originalDirectory = process.cwd();
        temporaryDirectory = await mkdtemp(join(tmpdir(), 'gamer-lists-test-'));
        await writeFile(join(temporaryDirectory, 'lists.json'), '[]');
        process.chdir(temporaryDirectory);
    });

    afterEach(async () => {
        process.chdir(originalDirectory);
        await rm(temporaryDirectory, { recursive: true, force: true });
    });

    describe('Retrievals', () => {
        it('reads lists already stored in the file', async () => {
            const lists = [{ id: 1, userId: 4, games: [], name: 'Favorites', description: 'My games' }];
            await writeFile('lists.json', JSON.stringify(lists));

            assert.deepEqual(await readListsFromFileSystem(), lists);
        });

        it('gets the requested list by ID', async () => {
            const first = { id: 1, userId: 4, games: [], name: 'Favorites', description: 'My games' };
            const second = { id: 2, userId: 5, games: [], name: 'Wishlist', description: 'Wanted games' };
            await writeFile('lists.json', JSON.stringify([first, second]));

            assert.deepEqual(await getUserListById(2), second);
        });

        it('returns undefined when the requested list does not exist', async () => {
            await newUserList(4, 'Favorites', 'My games');

            assert.isUndefined(await getUserListById(99));
        });

        it('returns an empty list when the file is empty', async () => {
            await writeFile('lists.json', '');

            assert.deepEqual(await readListsFromFileSystem(), []);
        });
    });

    describe('Inserts', () => {
        it('stores a list with a generated ID, owner and empty games', async () => {
            await newUserList(4, 'Favorites', 'My games');

            const lists = JSON.parse(await readFile('lists.json', 'utf8'));
            assert.deepEqual(lists, [
                { id: 1, userId: 4, games: [], name: 'Favorites', description: 'My games' }
            ]);
        });

        it('creates another list without overwriting the existing list', async () => {
            await newUserList(4, 'Favorites', 'My games');
            await newUserList(5, 'Wishlist', 'Wanted games');

            assert.deepEqual(await readListsFromFileSystem(), [
                { id: 1, userId: 4, games: [], name: 'Favorites', description: 'My games' },
                { id: 2, userId: 5, games: [], name: 'Wishlist', description: 'Wanted games' }
            ]);
        });
    });

    describe('Updates', () => {
        it('updates the requested list without adding a list or changing other lists', async () => {
            const first = { id: 1, userId: 4, games: ['game-1'], name: 'Favorites', description: 'My games' };
            const second = { id: 2, userId: 4, games: [], name: 'Wishlist', description: 'Wanted games' };
            await writeFile('lists.json', JSON.stringify([first, second]));

            await updateUserListById(4, 1, 'Updated favorites', 'Updated description');

            const lists = JSON.parse(await readFile('lists.json', 'utf8'));
            assert.deepEqual(lists, [
                { ...first, name: 'Updated favorites', description: 'Updated description' },
                second
            ]);
        });
    });

    describe('Deletes', () => {
        it('deletes only the requested list and preserves other lists of the same owner', async () => {
            const first = { id: 1, userId: 4, games: [], name: 'Favorites', description: 'My games' };
            const second = { id: 2, userId: 4, games: [], name: 'Wishlist', description: 'Wanted games' };
            const third = { id: 3, userId: 5, games: [], name: 'Other', description: 'Other games' };
            await writeFile('lists.json', JSON.stringify([first, second, third]));

            await removeUserListById(4, 1);

            assert.deepEqual(await readListsFromFileSystem(), [second, third]);
        });

        it('stores an empty list after deleting the last list', async () => {
            await newUserList(4, 'Favorites', 'My games');

            await removeUserListById(4, 1);

            assert.deepEqual(await readListsFromFileSystem(), []);
        });

        it('preserves lists when deleting an ID that does not exist', async () => {
            const list = { id: 1, userId: 4, games: [], name: 'Favorites', description: 'My games' };
            await writeFile('lists.json', JSON.stringify([list]));

            await removeUserListById(4, 99);

            assert.deepEqual(await readListsFromFileSystem(), [list]);
        });

        it('preserves a list when the supplied user is not its owner', async () => {
            const list = { id: 1, userId: 4, games: [], name: 'Favorites', description: 'My games' };
            await writeFile('lists.json', JSON.stringify([list]));

            await removeUserListById(5, 1);

            assert.deepEqual(await readListsFromFileSystem(), [list]);
        });
    });
});
