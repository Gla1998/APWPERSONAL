import Errors from "../errors/data-errors.mjs";
import { addListToMem, deleteListInMem, fetchListFromMem, fetchUserListsFromMem, updateListInMem } from "../storage/gamer-lists-mem.mjs";


/**
 * Creates a list owned by the supplied user.
 *
 * @param {number} userId - ID of the list owner.
 * @param {string} listName - Name of the new list.
 * @param {string} listDescription - Description of the new list.
 * @returns {Promise<void>} Resolves when the list has been persisted.
 */
export async function newUserList(userId, listName, listDescription) {
    return addListToMem(userId, { name: listName, description: listDescription });
}

/**
 * Updates the name and description of a list belonging to the supplied user.
 *
 * @param {number} userId - ID of the list owner.
 * @param {number} listId - ID of the list to update.
 * @param {string} listName - Replacement list name.
 * @param {string} listDescription - Replacement list description.
 * @returns {Promise<void>} Resolves when the lists file has been written.
 */
export async function updateUserListById(userId, listId, listName, listDescription) {
    return updateListInMem(userId, listId, { name: listName, description: listDescription });
}

/**
 * Removes a list belonging to the supplied user.
 *
 * @param {number} userId - ID of the list owner.
 * @param {number} listId - ID of the list to remove.
 * @returns {Promise<void>} Resolves when the lists file has been written.
 */
export async function removeUserListById(userId, listId) {
    return deleteListInMem(userId, listId);
}

/**
 * Retrieves a list by ID.
 *
 * @param {number} listId - ID of the list to retrieve.
 * @returns {Promise<Object|undefined>} Matching list, or undefined if absent.
 */
export async function getUserListById(listId) {
    return fetchListFromMem(listId).then(list => {
        if (list == undefined) throw Errors.ITEM_NOT_FOUND_CODE("Not Found", "Lista")
        return list
    })
}

/**
 * Retrieves the lists of a User.
 *
 * @param {number} userId - ID of the user
 * @returns {Promise<Object|undefined>} Matching lists, or undefined if absent.
 */
export async function getUsersList(userId) {
    return fetchUserListsFromMem(userId);
}