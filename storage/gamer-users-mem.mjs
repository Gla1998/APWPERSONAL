import { readFile, writeFile } from 'node:fs/promises';

const storageFileName = "user.json";

/***
  * Receives the username and token to store in memory
  */
export async function addUserToMem(userObj) {
    return readUsersFromFileSystem().then(users => {
        let usersClone = [...users, { id: users.length + 1, ...userObj }]
        return writeJSONInFile(storageFileName, usersClone)
    })
}

export async function getUserById(userId) {
    return readUsersFromFileSystem().
        then(users => users.find(user => user.id == userId) ?? undefined)
}

export async function getUserIdByToken(token) {
    return readUsersFromFileSystem().
        then(users => users.find(user => user.token === token) ?? undefined)
}

/***
  * Receives the username and token to store in memory
  */
export async function updateUserInMem(userId, userObj) {
    return readUsersFromFileSystem().then(users => {
        const updatedUsers = users.map(user => user.id == userId ? userObj : user);
        return writeJSONInFile(storageFileName, [...updatedUsers])
    })
}

/***
  * Receives the username and token to store in memory
  */
export async function deleteUserInMem(userId) {
    return readUsersFromFileSystem().then(users => {
        const updatedUsers = users.filter(user => user.id != userId);
        return writeJSONInFile(storageFileName, [...updatedUsers])
    })
}

/***
 * Fetches all Users info from the filesystem
 */
export async function readUsersFromFileSystem() {
    return readJSONFromFile(storageFileName)
}

/***
 * Fetches all Users info from the filesystem
 */
export function validatesTokenFromUser(token) {
    return readUsersFromFileSystem().then(users => {
        const userFound = users.find(user => user.token == token)
        return userFound
    })
}

export async function writeJSONInFile(filename, data) {
    return writeFile(`${filename}`, JSON.stringify(data))
}

export async function readJSONFromFile(filename) {
    return readFile(filename).then(data =>
        data.length > 0 ? JSON.parse(data) : []
    )
}   