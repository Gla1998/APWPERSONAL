import errors from "../errors/errors.mjs";
import { readJSONFromFile, writeJSONInFile } from "./storage-utils-funcs.mjs";

const rawgStorageFileName = "games.json";

const API_KEY = process.env.API_KEY;
const API_BASE_PATH = process.env.API_BASE_PATH;

let games = {};

/**
 * Stores or replaces a game in memory.
 * @param {Object} gameObj - Game fields, including its RAWG ID.
 * @returns {Promise<Object>} Stored game.
 */
export async function addGameToMem(gameObj) {
    const newGame = { id: games.length + 1, ...gameObj }
    games[newGame.id] = newGame;
    return Promise.resolve(newGame)
}


/**
 * Finds a game in memory.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object|undefined>} Matching game, or undefined.
 */
export async function getGameById(gameId) {
    const gameFound = games[gameId]
    return Promise.resolve(gameFound)
}

/**
 * Retrieves and stores games matching query parameters.
 * @param {string[]} [queryParams] - RAWG query fragments.
 * @returns {Promise<Object[]>} Retrieved games.
 */
export function fetchRawgGameWithFilters(queryParams = []) {
    let query = "";
    if (queryParams.length > 0) {
        query += `&${queryParams.join("&")}`;
    }
    return fetchRawgGames(`${API_BASE_PATH}/games?key=${API_KEY}${query}`);
}
/**
 * Retrieves a game by ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object>} Resulting game or list.
 */
export function fetchRawgGameById(gameId) {
    return fetchRawgGames(`${API_BASE_PATH}/games/${gameId}?key=${API_KEY}`)
}

/**
 * Fetches RAWG data and stores mapped games.
 * @param {string} fullPath - Complete RAWG URL.
 * @returns {Promise<Object|Object[]>} Stored game or games.
 */
function fetchRawgGames(fullPath) {
    return fetch(fullPath)
        .then(resp => {
            if (resp.status != 200) throw errors.RAWG_API_ERROR("Error connection to Rawg API")
            return resp.json()
        })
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



/**
 * Selects the game fields used by the application.
 * @param {Object} gamesResult - RAWG game data.
 * @returns {Object} Mapped game.
 */
function mapGamesResultsToList(gamesResult) {
    return {
        id: gamesResult.id,
        name: gamesResult.name,
        description: gamesResult.description,
        platforms: gamesResult.platforms,
        genres: gamesResult.genres,
        developers: gamesResult.developers,
        publishers: gamesResult.publishers,
        released: gamesResult.released,
        background_image: gamesResult.background_image,
        website: gamesResult.website,
        rating: gamesResult.rating,
    }
}


/**
 * Removes a game from memory.
 * @param {number} gameId - Game ID.
 * @returns {Promise<void>} Resolves after removal.
 */
export async function deleteGameFromMem(gameId) {
    delete games[gameId];
    return Promise.resolve()
}


/**
 * Loads games.json into memory.
 * @returns {Promise<Object|Object[]>} Loaded games, or an empty array for an empty file.
 */
export async function loadGamesFromFileSystem() {
    const loadedGames = await readJSONFromFile(rawgStorageFileName) ?? []
    games = loadedGames
    return Promise.resolve(games)
}

/**
 * Writes in-memory games to games.json.
 * @returns {Promise<void>} Resolves after completion.
 */
export async function saveGamesToFileSystem() {
    await writeJSONInFile(rawgStorageFileName, games)
}