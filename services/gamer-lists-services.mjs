import {
    addUserToMem,
    deleteUserInMem,
    getUserById,
    readUsersFromFileSystem,
    updateUserInMem,
    validatesTokenFromUser
} from "../storage/gamer-users-mem.mjs";



/***
 * Fetches all Users info from the filesystem
 */
export async function newUserList(userId, listName, listDescription) {
    return validatesTokenFromUser(token);
}