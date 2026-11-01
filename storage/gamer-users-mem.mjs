import { readFile, writeFile } from 'node:fs/promises';

const storageFileName = "user.json";

/***
  * Receives the username and token to store in memory
  */
export async function addUserToMem(userObj) {
    return readUsersFromFileSystem().then(users => {

        if (users.length == 0) {
            return writeFile(storageFileName, JSON.stringify([{ id: users.length + 1, ...userObj }]))
        }

        return writeFile(storageFileName, JSON.stringify([...users, { id: users.length + 1, ...userObj }]))
    })
}

export async function getUserById(userId) {
    return readUsersFromFileSystem().
        then(users => users.find(user => user.id == userId) ?? undefined)
}

/***
  * Receives the username and token to store in memory
  */
export async function updateUserInMem(userId, userObj) {
    return readUsersFromFileSystem().then(users => {
        const updatedUsers = users.map(user => user.id == userId ? userObj : user);
        return writeFile(storageFileName, JSON.stringify([...updatedUsers]))
    })
}

/***
  * Receives the username and token to store in memory
  */
export async function deleteUserInMem(userId) {
    return readUsersFromFileSystem().then(users => {
        const updatedUsers = users.filter(user => user.id != userId);
        return writeFile(storageFileName, JSON.stringify([...updatedUsers]))
    })
}

/***
 * Fetches all Users info from the filesystem
 */
export async function readUsersFromFileSystem() {
    return readFile(storageFileName).then(data =>
        data.length > 0 ? JSON.parse(data) : []
    )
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