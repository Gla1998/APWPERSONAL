import { readJSONFromFile, writeJSONInFile } from "./storage-utils-funcs.mjs";

const usersStorageFileName = "user.json";

let users = [];

/**
 * Adds a user to memory with a generated ID.
 * @param {Object} userObj - User fields.
 * @returns {Promise<Object>} Created user.
 */
export async function addUserToMem(userObj) {
    const newUser = { ...userObj }
    const usersClone = [...users, newUser]
    users = [...usersClone]
    return newUser
}

/**
 * Finds a stored user by ID.
 *
 * @param {string} userId - ID of the user to find.
 * @returns {Promise<Object|undefined>} Matching user, or undefined if absent.
 */
export async function getUserById(userId) {
    return users.find(user => user.id == userId)
}

/**
 * Finds a stored user by token. Returns the full user object despite the function name.
 *
 * @param {string} token - Token to look up.
 * @returns {Promise<Object|undefined>} Matching user, or undefined if absent.
*/
export async function getUserIdByToken(token) {
    return users.find(user => user.token == token)
}

export async function getUserIdByEmail(email) {
    return users.find(user => user.email == email)
}

/**
 * Merges fields into a stored user.
 * @param {string} userId - User ID.
 * @param {Object} userObj - Fields to update.
 * @returns {Promise<Object|undefined>} Updated user, or undefined.
 */
export async function updateUserInMem(userId, userObj) {
    const updatedUsers = users.map(user => user.id == userId ? { ...user, ...userObj } : user);
    users = [...updatedUsers]
    return users.find(user => user.id == userId)
}

/**
 * Removes a user from memory.
 * @param {string} userId - User ID.
 * @returns {Promise<void>} Resolves after removal.
 */
export async function deleteUserInMem(userId) {
    const updatedUsers = users.filter(user => user.id != userId);
    users = [...updatedUsers]
    return
}


/**
 * Finds the user associated with a token.
 *
 * @param {string} token - Token to validate.
 * @returns {Promise<Object|undefined>} Matching user, or undefined if the token is unknown.
 */
export async function validatesTokenFromUser(token) {
    return getUserIdByToken(token)
}

/**
 * Looks up a user by ID.
 * @param {string} userId - User ID.
 * @returns {Promise<Object|undefined>} Matching user, or undefined.
 */
export async function validatesUserID(userId) {
    return getUserById(userId)
}


/**
 * Loads user.json into memory.
 * @returns {Promise<Object[]>} Loaded users.
 */
export async function loadUsersFromFileSystem() {
    const loadedUsers = await readJSONFromFile(usersStorageFileName) ?? []
    users = loadedUsers
    console.log(users);
    return users
}

/**
 * Writes in-memory users to user.json.
 * @returns {Promise<void>} Resolves after completion.
 */
export async function saveUsersToFileSystem() {
    await writeJSONInFile(usersStorageFileName, users)
}