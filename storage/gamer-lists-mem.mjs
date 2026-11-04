import { readJSONFromFile, writeJSONInFile } from './gamer-users-mem.mjs';

const listsStorageFileName = "lists.json";

/**
 * Appends a list with a generated ID, owner and initially empty games array.
 *
 * @param {number} userId - ID of the list owner.
 * @param {Object} listObj - List fields to store, such as name and description.
 * @returns {Promise<void>} Resolves when lists.json has been written.
 */
export async function addListToMem(userId, listObj) {
    return readListsFromFileSystem().then(lists => {
        const newListObj = { id: lists.length + 1, userId, games: [], ...listObj };
        let listsClone = [...lists, newListObj]

        return writeJSONInFile(listsStorageFileName, listsClone).then(() => newListObj)

    })
}

/**
 * Merges fields into the list matching both the list ID and owner ID.
 *
 * @param {number} userId - ID of the list owner.
 * @param {number} listId - ID of the list to update.
 * @param {Object} listObj - Fields to merge into the stored list.
 * @returns {Promise<void>} Resolves after writing the lists, even if no list matched.
 */
export async function updateListInMem(userId, listId, listObj) {
    return readListsFromFileSystem().then(lists => {
        const updatedObj = { ...list, ...listObj }
        const updatedLists = lists.map(list =>
            (list.id == listId && list.userId == userId) ?
                updatedObj : list
        );
        return writeJSONInFile(listsStorageFileName, [...updatedLists]).then(() => updatedObj)
    })
}

/**
 * Removes the list matching both the list ID and owner ID.
 *
 * @param {number} userId - ID of the list owner.
 * @param {number} listId - ID of the list to remove.
 * @returns {Promise<void>} Resolves after writing the lists, even if no list matched.
 */
export async function deleteListInMem(userId, listId) {
    return readListsFromFileSystem().then(lists => {
        const updatedLists = lists.filter(list => !(list.userId == userId && list.id == listId));
        return writeJSONInFile(listsStorageFileName, [...updatedLists])
    })
}


/**
 * Finds a stored list by ID.
 *
 * @param {number} listId - ID of the list to find.
 * @returns {Promise<Object|undefined>} Matching list, or undefined if absent.
 */
export async function fetchListFromMem(listId) {
    return readListsFromFileSystem()
        .then(lists => {
            return lists.find(list => list.id == listId);
        })
}

/**
 * Finds a stored list by ID.
 *
 * @param {number} listId - ID of the list to find.
 * @returns {Promise<Object|undefined>} Matching list, or undefined if absent.
 */
export async function fetchUserListsFromMem(userId) {
    return readListsFromFileSystem()
        .then(lists => {
            return lists.filter(list => list.userId == userId);
        })
}

/**
 * Reads all lists from lists.json.
 *
 * @returns {Promise<Object[]>} Stored lists, or an empty array for an empty file.
 */
export async function readListsFromFileSystem() {
    return readJSONFromFile(listsStorageFileName)
}