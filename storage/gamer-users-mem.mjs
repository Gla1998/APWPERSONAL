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