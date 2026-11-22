import errors from "../errors/errors.mjs";
import { readJSONFromFile, writeJSONInFile } from "./storage-utils-funcs.mjs";

const listsStorageFileName = "lists.json";
let lists = [];

/**
 * Adds a list to memory with a generated ID.
 * @param {number} userId - Owner ID.
 * @param {Object} listObj - List fields.
 * @returns {Promise<Object>} Created list.
 */
async function addListToMem(userId, listObj) {
    const newListObj = { id: crypto.randomUUID(), userId, games: [], ...listObj };
    lists = [...lists, newListObj]
    return Promise.resolve(newListObj);
}

/**
 * Merges fields into a list matching the owner and list IDs.
 * @param {number} userId - Owner ID.
 * @param {number} listId - List ID.
 * @param {Object} listObj - Fields to update.
 * @returns {Promise<Object|undefined>} List with the supplied ID, or undefined.
 */
async function updateListInMem(userId, listId, listObj) {
    const updatedLists = lists.map(list =>
        (list.id == listId && list.userId == userId) ?
            { ...list, ...listObj } : list
    );
    lists = [...updatedLists]
    const updatedListItem = lists.find(list => list.id == listId && list.userId == userId)
    return Promise.resolve(updatedListItem);
}

/**
 * Removes a list matching the owner and list IDs.
 * @param {number} userId - Owner ID.
 * @param {number} listId - List ID.
 * @returns {Promise<void>} Resolves after removal.
 */
async function deleteListInMem(userId, listId) {
    const updatedLists = lists.filter(list => !(list.userId == userId && list.id == listId));
    lists = [...updatedLists]
    return Promise.resolve();
}


/**
 * Finds a list belonging to a user.
 * @param {number} userId - Owner ID.
 * @param {number} listId - List ID.
 * @returns {Promise<Object|undefined>} Matching list, or undefined.
 */
async function fetchListByIdFromMem(userId, listId) {
    const foundList = lists.find(list => list.userId == userId && list.id == listId);
    return Promise.resolve(foundList);
}

/**
 * Finds a user's lists; rejects if none exist.
 * @param {number} userId - Owner ID.
 * @returns {Promise<Object[]>} Matching lists.
 */
async function fetchUserListsFromMem(userId) {
    const foundUserLists = lists.filter(list => list.userId == userId);
    if (foundUserLists.length == 0) throw errors.FORBIDDEN("User does not have a valid list")

    return Promise.resolve(foundUserLists);
}


/**
 * Appends a game to a stored list.
 * @param {number} userId - User ID.
 * @param {number} listId - List ID.
 * @param {Object} gameData - Game data module or game fields.
 * @returns {Promise<Object>} Resulting game or list.
 */
async function addNewGameToUserList(userId, listId, gameData) {
    const userList = await fetchListByIdFromMem(userId, listId)
    if (!userList) throw errors.ITEM_NOT_FOUND_CODE("No user list found", "listId")

    let userGames = userList.games;
    if (userGames.length >= 10) throw errors.FORBIDDEN("List already has 10 games")

    if (!userGames.find(game => game.id == gameData.id)) {
        userList.games.push(gameData);
    }

    return Promise.resolve(userList);
}

/**
 * Appends a game to a stored list.
 * @param {number} userId - User ID.
 * @param {number} listId - List ID.
 * @param {Object} gameData - Game data module or game fields.
 * @returns {Promise<Object>} Resulting game or list.
 */
async function removeNewGameToUserList(userId, listId, gameId) {
    const userList = await fetchListByIdFromMem(userId, listId)
    if (!userList) throw errors.ITEM_NOT_FOUND_CODE("No user list found", "listId")

    let userGames = userList.games;
    if (userGames.length == 0) throw errors.FORBIDDEN("List already empty")

    let gameToDelete = userGames.find(game => game.id == gameId)
    if (!gameToDelete) throw errors.FORBIDDEN("Game not on the list")

    userList.games = userGames.filter(game => game.id != gameId)
    return Promise.resolve(userList.games);
}

/**
 * Reads all lists from lists.json.
 *
 * @returns {Promise<Object[]>} Stored lists, or an empty array for an empty file.
 */
async function loadListsFromFileSystem() {
    const loadedLists = await readJSONFromFile(listsStorageFileName) ?? []
    lists = loadedLists
    return Promise.resolve(lists)
}

/**
 * Writes in-memory lists to lists.json.
 * @returns {Promise<void>} Resolves after completion.
 */
async function saveListsToFileSystem() {
    await writeJSONInFile(listsStorageFileName, lists)
}



export {
    addListToMem,
    updateListInMem,
    deleteListInMem,
    fetchListByIdFromMem,
    fetchUserListsFromMem,
    addNewGameToUserList,
    removeNewGameToUserList,
    loadListsFromFileSystem,
    saveListsToFileSystem
};