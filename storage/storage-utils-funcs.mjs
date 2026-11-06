import { readFile, writeFile } from 'node:fs/promises';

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
