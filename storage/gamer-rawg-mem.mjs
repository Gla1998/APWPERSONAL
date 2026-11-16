import { readJSONFromFile, writeJSONInFile } from "./storage-utils-funcs.mjs";

const rawgStorageFileName = "games.json";
export const API_BASE_PATH = "https://api.rawg.io/api"

const defaultPage = 1
const defaultPageSize = 30

const API_KEY = process.env.API_KEY;

let games = {};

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

export function fetchRawgGameWithFilters(queryParams = []) {
    let query = "";
    if (queryParams.length > 0) {
        query += `&${queryParams.join("&")}`;
    }
    return fetchRawgGames(`${API_BASE_PATH}/games?key=${API_KEY}${query}`);
}
export function fetchRawgGameById(gameId) {
    return fetchRawgGames(`${API_BASE_PATH}/games/${gameId}?key=${API_KEY}`)
}

function fetchRawgGames(fullPath) {

    console.log(fullPath);

    console.log("Fetch Request started ")
    return fetch(fullPath)
        .then(resp => resp.json())
        .then(games => {
            if ("count" in games) { // its a collection of games
                const gamePromises = games.results.map(game =>
                    addGameToMem(mapGamesResultsToList(game))
                )
                return Promise.all(gamePromises);
            }
            else { // single game
                return addGameToMem(mapGamesResultsToList(games))
            }
        })
}



function mapGamesResultsToList(gamesResult) {
    return {
        id: gamesResult.id,
        name: gamesResult.name,
        description: gamesResult.description,
        platforms: gamesResult.platforms,
        released: gamesResult.released,
        background_image: gamesResult.background_image,
        website: gamesResult.website,
        rating: gamesResult.rating,
    }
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