import { readJSONFromFile, writeJSONInFile } from './gamer-users-mem.mjs';

const listsStorageFileName = "lists.json";

/***
  * Receives the username and token to store in memory
  */
export async function addListToMem(userId, listObj) {
    return readListsFromFileSystem().then(lists => {
        let listsClone = [...lists, { id: lists.length + 1, userId, games: [], ...listObj }]
        return writeJSONInFile(listsStorageFileName, listsClone)
    })
}

/***
  * Receives the username and token to store in memory
  */
export async function updateListInMem(userId, listId, listObj) {
    return readListsFromFileSystem().then(lists => {
        const updatedLists = lists.map(list =>
            (list.id == listId && list.userId == userId) ?
                { ...list, ...listObj } : list
        );
        return writeJSONInFile(listsStorageFileName, [...updatedLists])
    })
}

export async function deleteListInMem(userId, listId) {
    return readListsFromFileSystem().then(lists => {
        const updatedLists = lists.filter(list => !(list.userId == userId && list.id == listId));
        return writeJSONInFile(listsStorageFileName, [...updatedLists])
    })
}


/***
  * Receives the username and token to store in memory
  */
export async function fetchListFromMem(listId) {
    return readListsFromFileSystem()
        .then(lists => {
            return lists.find(list => list.id == listId);
        })
}

/***
 * Fetches all Users info from the filesystem
 */
export async function readListsFromFileSystem() {
    return readJSONFromFile(listsStorageFileName)
}