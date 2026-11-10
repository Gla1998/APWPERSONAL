import { beforeEach, describe, it, mock } from 'node:test';
import { assert } from 'chai';
import createListsServices from '../services/gamer-lists-services.mjs';
import { ERROR_CODES } from '../errors/errors.mjs';

const fictionalLists = [
    { id: 1, userId: 4, games: ['game-1'], name: 'Favorites', description: 'My games' },
    { id: 2, userId: 4, games: [], name: 'Wishlist', description: 'Wanted games' },
    { id: 3, userId: 5, games: [], name: 'Other', description: 'Other games' }
];

describe('List services', { concurrency: false }, () => {
    let lists;
    let data;
    let services;

    beforeEach(() => {
        lists = structuredClone(fictionalLists);
        data = {
            fetchListFromMem: mock.fn(async id => lists.find(list => list.id === id)),
            fetchUserListsFromMem: mock.fn(async userId => lists.filter(list => list.userId === userId)),
            addListToMem: mock.fn(async (userId, fields) => {
                const list = { id: lists.length + 1, userId, games: [], ...fields };
                lists.push(list);
                return list;
            }),
            updateListInMem: mock.fn(async (userId, id, fields) => {
                const list = lists.find(list => list.id === id && list.userId === userId);
                if (list) Object.assign(list, fields);
                return list;
            }),
            deleteListInMem: mock.fn(async (userId, id) => {
                lists = lists.filter(list => !(list.id === id && list.userId === userId));
            })
        };
        services = createListsServices(data);
    });

    describe('Retrievals', () => {
        it('passes the list ID to the data function and returns the matching list', async () => {
            assert.deepEqual(await services.getUserListById(2), fictionalLists[1]);
            assert.deepEqual(data.fetchListFromMem.mock.calls[0].arguments, [2]);
        });

        it('throws the application not-found error when a list does not exist', async () => {
            await services.getUserListById(99).then(
                () => assert.fail('Expected a not-found error'),
                error => {
                    assert.equal(error.code, ERROR_CODES.ITEM_NOT_FOUND_CODE);
                    assert.equal(error.message, 'Lista not found');
                }
            );
        });

        it('passes the owner ID and returns only their lists', async () => {
            assert.deepEqual(await services.getUsersList(4), fictionalLists.slice(0, 2));
            assert.deepEqual(data.fetchUserListsFromMem.mock.calls[0].arguments, [4]);
        });

        it('returns an empty array for a user without lists', async () => {
            assert.deepEqual(await services.getUsersList(99), []);
        });
    });

    describe('Inserts', () => {
        it('builds the list fields and returns the created list', async () => {
            const list = await services.newUserList(4, 'New', 'New games');
            assert.deepEqual(data.addListToMem.mock.calls[0].arguments, [4, { name: 'New', description: 'New games' }]);
            assert.deepEqual(list, { id: 4, userId: 4, games: [], name: 'New', description: 'New games' });
            assert.deepEqual(lists, [...fictionalLists, list]);
        });
    });

    describe('Updates', () => {
        it('passes the owner, ID and fields and returns the updated list', async () => {
            const list = await services.updateUserListById(4, 1, 'Updated', 'Updated games');
            assert.deepEqual(data.updateListInMem.mock.calls[0].arguments, [4, 1, { name: 'Updated', description: 'Updated games' }]);
            assert.deepEqual(list, { ...fictionalLists[0], name: 'Updated', description: 'Updated games' });
            assert.deepEqual(lists.slice(1), fictionalLists.slice(1));
        });

        it('returns the data result when no list matches the owner and ID', async () => {
            assert.isUndefined(await services.updateUserListById(5, 1, 'Changed', 'Changed games'));
            assert.deepEqual(lists, fictionalLists);
        });
    });

    describe('Deletes', () => {
        it('passes the owner and list ID to the data function', async () => {
            await services.removeUserListById(4, 1);
            assert.deepEqual(data.deleteListInMem.mock.calls[0].arguments, [4, 1]);
            assert.deepEqual(lists, fictionalLists.slice(1));
        });

        it('preserves lists when the supplied owner does not match', async () => {
            await services.removeUserListById(5, 1);
            assert.deepEqual(lists, fictionalLists);
        });

        it('preserves lists when deleting an unknown ID', async () => {
            await services.removeUserListById(4, 99);
            assert.deepEqual(lists, fictionalLists);
        });
    });

    it('propagates data errors unchanged', async () => {
        const error = new Error('Data failure');
        data.fetchListFromMem.mock.mockImplementation(async () => { throw error; });
        await services.getUserListById(1).then(
            () => assert.fail('Expected the data error to propagate'),
            actual => assert.strictEqual(actual, error)
        );
    });
});
