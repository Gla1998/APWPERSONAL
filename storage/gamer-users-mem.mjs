import { readFile, writeFile, appendFile } from 'node:fs/promises';


const storageFileName = "user.json";

/***
 * Receives the username and token to store in memory
 */
export function addUserToMem(userObj) {
    return readUsersFromFileSystem().then(users => {

        if (!users) {
            return writeFile(storageFileName, JSON.stringify([userObj]))
        }

        return appendFile(storageFileName, JSON.stringify(userObj))
    })
}

/***
 * Fetches all Users info from the filesystem
 */
export function readUsersFromFileSystem() {
    return readFile(storageFileName).then(data =>
        JSON.parse(data)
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




