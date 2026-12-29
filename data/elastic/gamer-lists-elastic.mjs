import errors from '../../web/errors/errors.mjs';
import { mapGamesResultsToList } from '../rawg-api.mjs';
import { get, post, del, put } from './fetch-wrapper.mjs';
import createUriManager from './uri-manager.mjs';

const uri = createUriManager('lists');

let indexReady;

async function ensureIndex() {
    if (!indexReady) {
        indexReady = put(uri.createIndex()).catch(error => {
            if (error.status === 400 && error.body?.error?.type === 'resource_already_exists_exception') return;
            indexReady = undefined;
            throw error;
        });
    }
    return indexReady;
}


/**
 * Indexes a new list and waits for it to be visible to search.
 * @param {{id: string, userId: string, name: string, description: string, games: object[]}} list - List to save.
 * @returns {Promise<object>} The saved list.
 */
export async function addListToMem(list) {
    await ensureIndex();
    await put(uri.create(list.id), { ...list, games: [] });
    return list;
}

/**
 * Searches for lists belonging to a user.
 * @param {string} userId - Owner's user ID.
 * @returns {Promise<object[]|undefined>} Matching lists, or undefined when no lists match.
 */
export async function fetchUserListsFromMem(userId) {
    await ensureIndex();
    const lists = await findList({ userId: userId });
    return lists;
}

/**
 * Loads a single list and verifies ownership.
 * @param {string} userId - Owner's user ID.
 * @param {string} listId - List document ID.
 * @returns {Promise<object>} The list document source.
 */
export async function fetchListByIdFromMem(userId, listId) {
    await ensureIndex();
    const list = await readList(userId, listId);
    return list;
}

/**
 * Applies a partial update to an owned list.
 * @param {string} userId - Owner's user ID.
 * @param {string} listId - List document ID.
 * @param {object} listValuesObj - Fields to merge into the saved list.
 * @returns {Promise<object>} The fields sent in the update.
 */
export async function updateListInMem(userId, listId, listValuesObj) {
    await ensureIndex();

    const list = await readList(userId, listId);
    if (!list) throw errors.ITEM_NOT_FOUND_CODE("Unable to find resource", "list");
    const response = await post(uri.patch(listId), { doc: listValuesObj });
    return listValuesObj;
}

/**
 * Deletes an owned list document.
 * @param {string} userId - Owner's user ID.
 * @param {string} listId - List document ID.
 * @returns {Promise<void>} Resolves after Elasticsearch confirms deletion.
 */
export async function deleteListInMem(userId, listId) {
    await ensureIndex();

    const list = await readList(userId, listId);
    if (!list) throw errors.ITEM_NOT_FOUND_CODE("Unable to find resource", "list");
    await del(uri.delete(listId));
    return;
}


async function readList(userId, listId) {
    const document = await readListDocument(userId, listId);
    return document._source;
}

/**
 * Loads an Elasticsearch document and verifies its owner.
 * @param {string} userId - Expected owner ID.
 * @param {string} listId - List document ID.
 * @returns {Promise<object>} Elasticsearch response envelope containing the document source.
 * @throws {object} A not-found error for a missing list or a list owned by another user.
 */
async function readListDocument(userId, listId) {
    await ensureIndex();
    let document;
    try {
        document = await get(uri.get(listId));
    } catch (error) {
        if (error.status === 404) throw errors.ITEM_NOT_FOUND_CODE(listId, "list");
        throw error;
    }
    if (!document.found || document._source?.userId !== userId) {
        throw errors.ITEM_NOT_FOUND_CODE(listId, "list");
    }
    return document;
}

async function findList(term) {
    await ensureIndex();
    const filters = Object.entries(term).map(([field, value]) => (`${field}:${value}`));
    const result = await get(`${uri.getAll()}?q=${filters.join("&")}`);

    if (result.hits.total.value > 0) {
        return result.hits.hits.map(hit => hit._source);
    }
    return undefined;
}

/**
 * Adds the game-card fields to a list after checking capacity and membership.
 * @param {string} userId - Owner's user ID.
 * @param {string} listId - List document ID.
 * @param {object} gameData - RAWG game record to add.
 * @returns {Promise<{games: object[]}>} The game array sent in the update.
 */
export async function addNewGameToUserList(userId, listId, gameData) {
    const userList = await fetchListByIdFromMem(userId, listId)
    if (!userList) throw errors.ITEM_NOT_FOUND_CODE("No user list found", "listId")

    let userGames = userList.games;
    if (userGames.length >= 10) throw errors.FORBIDDEN("List already has 10 games")

    const gameFound = userGames.find(game => game.id == gameData.id)
    if (gameFound) throw errors.FORBIDDEN("Game already in the List")

    userGames = [...userGames, mapGamesResultsToList(gameData)];
    return updateListInMem(userId, listId, { games: userGames })
}

/**
 * Removes one game from an owned list and replaces the list document.
 * @param {string} userId - Owner's user ID.
 * @param {string} listId - List document ID.
 * @param {number} gameId - RAWG ID of the saved game.
 * @returns {Promise<object>} The updated list.
 */
export async function removeNewGameToUserList(userId, listId, gameId) {
    const list = await readList(userId, listId);
    const gameToRemove = list.games.find(game => game.id == gameId)
    if (!gameToRemove) throw errors.FORBIDDEN("Game not on the list");

    list.games = list.games.filter(game => game.id != gameToRemove.id);

    await put(`${uri.put(listId)}`, list);
    return list;
}
