import { afterEach, beforeEach, describe, it } from 'node:test';
import { assert } from 'chai';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readJSONFromFile, writeJSONInFile } from '../storage/storage-utils-funcs.mjs';

const users = [
    { id: 1, userName: 'alice', token: 'alice-token' },
    { id: 2, userName: 'bob', token: 'bob-token' }
];
const lists = [
    { id: 1, userId: 1, games: ['game-1'], name: 'Favorites', description: 'My games' },
    { id: 2, userId: 2, games: [], name: 'Wishlist', description: 'Wanted games' }
];
let instance = 0;

describe('File storage', { concurrency: false }, () => {
    let originalDirectory;
    let temporaryDirectory;

    beforeEach(async () => {
        originalDirectory = process.cwd();
        temporaryDirectory = await mkdtemp(join(tmpdir(), 'gamer-storage-test-'));
        process.chdir(temporaryDirectory);
    });

    afterEach(async () => {
        process.chdir(originalDirectory);
        await rm(temporaryDirectory, { recursive: true, force: true });
    });

    const resources = [
        {
            name: 'Users', filename: 'user.json', fixture: users,
            module: '../storage/gamer-users-mem.mjs',
            load: 'loadUsersFromFileSystem', save: 'saveUsersToFileSystem',
            seed: (data, user) => data.addUserToMem(user),
            fetch: (data, user) => data.getUserById(user.id)
        },
        {
            name: 'Lists', filename: 'lists.json', fixture: lists,
            module: '../storage/gamer-lists-mem.mjs',
            load: 'loadListsFromFileSystem', save: 'saveListsToFileSystem',
            seed: (data, list) => data.addListToMem(list.userId, list),
            fetch: (data, list) => data.fetchListFromMem(list.id)
        }
    ];

    for (const resource of resources) {
        describe(resource.name, () => {
            let data;

            beforeEach(async () => {
                data = await import(resource.module + '?storage-test=' + ++instance);
            });

            it('loads file contents into memory, replacing existing data', async () => {
                await resource.seed(data, { ...structuredClone(resource.fixture[0]), id: 99 });
                await writeFile(resource.filename, JSON.stringify(resource.fixture));

                assert.deepEqual(await data[resource.load](), resource.fixture);
                for (const item of resource.fixture) {
                    assert.deepEqual(await resource.fetch(data, item), item);
                }
                assert.isUndefined(await resource.fetch(data, { id: 99 }));
            });

            it('saves the current in-memory data as JSON, overwriting the file', async () => {
                for (const item of structuredClone(resource.fixture)) await resource.seed(data, item);
                await writeFile(resource.filename, '[{"id":99}]');

                await data[resource.save]();

                assert.deepEqual(JSON.parse(await readFile(resource.filename, 'utf8')), resource.fixture);
            });

            it('loads an empty file as an empty array and clears memory', async () => {
                await resource.seed(data, structuredClone(resource.fixture[0]));
                await writeFile(resource.filename, '');

                assert.deepEqual(await data[resource.load](), []);
                assert.isUndefined(await resource.fetch(data, resource.fixture[0]));
            });

            it('saves empty memory as a JSON array', async () => {
                await data[resource.save]();

                assert.deepEqual(JSON.parse(await readFile(resource.filename, 'utf8')), []);
            });

            it('restores saved data into a fresh module instance', async () => {
                for (const item of structuredClone(resource.fixture)) await resource.seed(data, item);
                await data[resource.save]();
                const restored = await import(resource.module + '?storage-test=' + ++instance);

                assert.deepEqual(await restored[resource.load](), resource.fixture);
                for (const item of resource.fixture) {
                    assert.deepEqual(await resource.fetch(restored, item), item);
                }
            });
        });
    }

    describe('JSON helpers', () => {
        it('round-trips JSON data', async () => {
            await writeJSONInFile('sample.json', users);

            assert.deepEqual(await readJSONFromFile('sample.json'), users);
        });

        it('rejects a missing file', async () => {
            await assertRejects(readJSONFromFile('missing.json'), 'ENOENT');
        });

        it('rejects malformed JSON', async () => {
            await writeFile('invalid.json', '{');

            try {
                await readJSONFromFile('invalid.json');
                assert.fail('Expected malformed JSON to be rejected');
            } catch (error) {
                assert.instanceOf(error, SyntaxError);
            }
        });
    });
});

async function assertRejects(promise, code) {
    try {
        await promise;
        assert.fail('Expected the file operation to be rejected');
    } catch (error) {
        assert.equal(error.code, code);
    }
}
