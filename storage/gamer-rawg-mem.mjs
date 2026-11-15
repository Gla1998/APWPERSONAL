import { readJSONFromFile, writeJSONInFile } from "./storage-utils-funcs.mjs";

const rawgStorageFileName = "games.json";

let games = {

};

/**
 * Appends a user to user.json with a generated ID.
 *
 * @param {Object} gameObj - User fields to store, including userName and token.
 * @returns {Promise<void>} Resolves when the users file has been written.
 */
export async function addGameToMem(gameObj) {
    const newGame = { id: games.length + 1, ...gameObj }
    games[newGame.id] = newGame;
    // const gamesClone = [...games, { id: newGame }]
    // games = [...gamesClone]
    return Promise.resolve(newGame)
}


/**
 * Finds a stored user by ID.
 *
 * @param {number} userId - ID of the user to find.
 * @returns {Promise<Object|undefined>} Matching user, or undefined if absent.
 */
export async function getGameById(gameId) {
    const gameFound = games[gameId]
    return Promise.resolve(gameFound)
}


/**
 * Removes the user matching the supplied ID from user.json.
 *
 * @param {number} gameId - ID of the game to remove.
 * @returns {Promise<void>} Resolves when the users file has been written.
 */
export async function deleteGameFromMem(gameId) {
    const updatedGames = games.filter(game => game.id != gameId);
    games = [...updatedGames]
    return Promise.resolve()
}


/**
 * Reads all lists from lists.json.
 *
 * @returns {Promise<Object[]>} Stored lists, or an empty array for an empty file.
 */
export async function loadGamesFromFileSystem() {
    const loadedGames = await readJSONFromFile(rawgStorageFileName) ?? []
    games = loadedGames
    return Promise.resolve(games)
}

export async function saveGamesToFileSystem() {
    await writeJSONInFile(rawgStorageFileName, games)
}