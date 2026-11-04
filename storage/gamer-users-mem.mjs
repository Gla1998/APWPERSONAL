import { readFile, writeFile } from 'node:fs/promises';

const usersStorageFileName = "user.json";

/**
 * Appends a user to user.json with a generated ID.
 *
 * @param {Object} userObj - User fields to store, including userName and token.
 * @returns {Promise<void>} Resolves when the users file has been written.
 */
export async function addUserToMem(userObj) {
    return readUsersFromFileSystem().then(users => {
        let usersClone = [...users, { id: users.length + 1, ...userObj }]
        return writeJSONInFile(usersStorageFileName, usersClone)
    })
}

/**
 * Finds a stored user by ID.
 *
 * @param {number} userId - ID of the user to find.
 * @returns {Promise<Object|undefined>} Matching user, or undefined if absent.
 */
export async function getUserById(userId) {
    return readUsersFromFileSystem().
        then(users => users.find(user => user.id == userId) ?? undefined)
}

/**
 * Finds a stored user by token. Returns the full user object despite the function name.
 *
 * @param {string} token - Token to look up.
 * @returns {Promise<Object|undefined>} Matching user, or undefined if absent.
 */
export async function getUserIdByToken(token) {
    return readUsersFromFileSystem().
        then(users => users.find(user => user.token == token) ?? undefined)
}

/**
 * Replaces the stored user matching the supplied ID.
 *
 * @param {number} userId - ID of the user to replace.
 * @param {Object} userObj - Complete replacement user object.
 * @returns {Promise<void>} Resolves when the users file has been written.
 */
export async function updateUserInMem(userId, userObj) {
    return readUsersFromFileSystem().then(users => {
        const updatedUsers = users.map(user => user.id == userId ? userObj : user);
        return writeJSONInFile(usersStorageFileName, [...updatedUsers])
    })
}

/**
 * Removes the user matching the supplied ID from user.json.
 *
 * @param {number} userId - ID of the user to remove.
 * @returns {Promise<void>} Resolves when the users file has been written.
 */
export async function deleteUserInMem(userId) {
    return readUsersFromFileSystem().then(users => {
        const updatedUsers = users.filter(user => user.id != userId);
        return writeJSONInFile(usersStorageFileName, [...updatedUsers])
    })
}

/**
 * Reads all users from user.json.
 *
 * @returns {Promise<Object[]>} Stored users, or an empty array for an empty file.
 */
export async function readUsersFromFileSystem() {
    return readJSONFromFile(usersStorageFileName)
}

/**
 * Finds the user associated with a token.
 *
 * @param {string} token - Token to validate.
 * @returns {Promise<Object|undefined>} Matching user, or undefined if the token is unknown.
 */
export async function validatesTokenFromUser(token) {
    return readUsersFromFileSystem()
        .then(users => users.find(user => user.token == token))
}

/**
 * Serializes data as JSON and writes it to a file.
 *
 * @param {string} filename - Path to the destination file.
 * @param {Object[]} data - JSON-serializable value to write.
 * @returns {Promise<void>} Resolves when the write completes; rejects on serialization or file errors.
 */
export async function writeJSONInFile(filename, data) {
    return writeFile(`${filename}`, JSON.stringify(data))
}

/**
 * Reads and parses a JSON file.
 *
 * @param {string} filename - Path to the JSON file.
 * @returns {Promise<Object[]>} Parsed JSON value, or an empty array for an empty file; rejects on read or parse errors.
 */
export async function readJSONFromFile(filename) {
    return readFile(filename, "utf-8").then(data =>
        data.length > 0 ? JSON.parse(data) : []
    )
}   