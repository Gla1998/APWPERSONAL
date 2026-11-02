import {
    addUserToMem,
    deleteUserInMem,
    getUserById,
    getUserIdByToken,
    readUsersFromFileSystem,
    updateUserInMem,
    validatesTokenFromUser
} from "../storage/gamer-users-mem.mjs";

/***
 * Receives the username and token to store in memory
 */
export async function fetchUser(userId) {
    return getUserById(userId)
}

/***
 * Receives the username and token to store in memory
 */
export async function fetchUserIdByToken(token) {
    return getUserIdByToken(token)
}


/***
 * Receives the username and token to store in memory
 */
export async function saveUser(userName, token) {
    return addUserToMem({ userName, token })
}

/***
 * Receives the username and token to store in memory
 */
export async function updateUser(userId, userObj) {
    return updateUserInMem(userId, userObj)
}

/***
 * Receives the username and token to store in memory
 */
export async function deleteUser(userId) {
    return deleteUserInMem(userId)
}

/***
 * Fetches all Users info from the filesystem
 */
export async function readUsers() {
    return readUsersFromFileSystem();
}

/***
 * Fetches all Users info from the filesystem
 */
export async function validatesToken(token) {
    return validatesTokenFromUser(token);
}