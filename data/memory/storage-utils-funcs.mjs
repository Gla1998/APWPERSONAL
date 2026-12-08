import process from 'node:process';
import { readFile, writeFile } from 'node:fs/promises';

/**
 * Writes a value as JSON to a file.
 * @param {string} filename - Destination path.
 * @param {*} data - JSON-serializable value.
 * @returns {Promise<void>} Resolves after writing.
 */
export async function writeJSONInFile(filename, data) {
    return writeFile(`${filename}`, JSON.stringify(data))
}

/**
 * Reads and parses a JSON file.
 * @param {string} filename - File path.
 * @returns {Promise<*>} Parsed value, or an empty array for an empty file.
 */
export async function readJSONFromFile(filename) {
    return readFile(filename, "utf-8").then(data =>
        data.length > 0 ? JSON.parse(data) : []
    )
}


// process.on('exit', () => {
//     Promise.all([
//         data.users.saveUsersToFileSystem(),
//         data.lists.saveListsToFileSystem(),
//         data.games.saveGamesToFileSystem()
//     ]);
// });