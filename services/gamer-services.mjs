import { addUserToMem, readUsersFromFileSystem, validatesTokenFromUser } from "../storage/gamer-users-mem.mjs";




/***
 * Receives the username and token to store in memory
 */
export async function fetchUser(userId) {
    return readUsers().then(users => users.find(user => user.id == userId) ?? undefined)
}

/***
 * Receives the username and token to store in memory
 */
export async function saveUser(userName, token) {
    return addUserToMem({ userName, token })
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