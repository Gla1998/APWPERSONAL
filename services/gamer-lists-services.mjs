import { addListToMem, deleteListInMem, fetchListFromMem, updateListInMem } from "../storage/gamer-lists-mem.mjs";


/***
 * Fetches all Users info from the filesystem
 */
export async function newUserList(userId, listName, listDescription) {
    return addListToMem(userId, { name: listName, description: listDescription });
}

/***
 * Fetches all Users info from the filesystem
 */
export async function updateUserListById(userId, listId, listName, listDescription) {
    return updateListInMem(userId, listId, { name: listName, description: listDescription });
}

/***
 * Fetches all Users info from the filesystem
 */
export async function removeUserListById(userId, listId) {
    return deleteListInMem(userId, listId);
}

export async function getUserListById(listId) {
    return fetchListFromMem(listId);
}