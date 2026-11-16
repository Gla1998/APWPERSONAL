import errors from "../errors/errors.mjs";
import { readJSONFromFile, writeJSONInFile } from "./storage-utils-funcs.mjs";

const listsStorageFileName = "lists.json";
let lists = [];

/**
 * Appends a list with a generated ID, owner and initially empty games array.
 *
 * @param {number} userId - ID of the list owner.
 * @param {Object} listObj - List fields to store, such as name and description.
 * @returns {Promise<void>} Resolves when lists.json has been written.
 */
async function addListToMem(userId, listObj) {
    const newListObj = { id: lists.length + 1, userId, games: [], ...listObj };
    lists = [...lists, newListObj]
    return Promise.resolve(newListObj);
}

/**
 * Merges fields into the list matching both the list ID and owner ID.
 *
 * @param {number} userId - ID of the list owner.
 * @param {number} listId - ID of the list to update.
 * @param {Object} listObj - Fields to merge into the stored list.
 * @returns {Promise<void>} Resolves after writing the lists, even if no list matched.
 */
async function updateListInMem(userId, listId, listObj) {
    const updatedLists = lists.map(list =>
        (list.id == listId && list.userId == userId) ?
            { ...list, ...listObj } : list
    );
    lists = [...updatedLists]
    const updatedListItem = lists.find(list => list.id == listId)
    return Promise.resolve(updatedListItem);
}

/**
 * Removes the list matching both the list ID and owner ID.
 *
 * @param {number} userId - ID of the list owner.
 * @param {number} listId - ID of the list to remove.
 * @returns {Promise<void>} Resolves after writing the lists, even if no list matched.
 */
async function deleteListInMem(userId, listId) {
    const updatedLists = lists.filter(list => !(list.userId == userId && list.id == listId));
    lists = [...updatedLists]
    return Promise.resolve();
}


/**
 * Finds a stored list by ID.
 *
 * @param {number} listId - ID of the list to find.
 * @returns {Promise<Object|undefined>} Matching list, or undefined if absent.
 */
async function fetchListByIdFromMem(userId, listId) {
    const foundList = lists.find(list => list.userId == userId && list.id == listId);
    return Promise.resolve(foundList);
}

/**
 * Finds a stored list by ID.
 *
 * @param {number} listId - ID of the list to find.
 * @returns {Promise<Object|undefined>} Matching list, or undefined if absent.
 */
async function fetchUserListsFromMem(userId) {
    const foundUserLists = lists.filter(list => list.userId == userId);
    if (foundUserLists.length == 0) throw errors.FORBIDDEN("User does not have a valid list")

    return Promise.resolve(foundUserLists);
}


async function addNewGameToUserList(userId, listId, gameData) {
    const userList = await fetchListByIdFromMem(userId, listId)
    userList.games.push(gameData);
    
    return Promise.resolve(userList);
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
    loadListsFromFileSystem,
    saveListsToFileSystem
};