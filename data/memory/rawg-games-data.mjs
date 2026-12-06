import errors from "../../web/errors/errors.mjs";
import { readJSONFromFile, writeJSONInFile } from "./storage-utils-funcs.mjs";

const rawgStorageFileName = "games.json";

const API_KEY = process.env.API_KEY;
const API_BASE_PATH = process.env.API_BASE_PATH;

let games = {};
let platforms = [];
let genres = [];

/**
 * Stores or replaces a game in memory.
 * @param {Object} gameObj - Game fields, including its RAWG ID.
 * @returns {Promise<Object>} Stored game.
 */
export async function addGameToMem(gameObj) {
    games[gameObj.id] = gameObj;
    return games[gameObj.id];
}


/**
 * Finds a game in memory.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object|undefined>} Matching game, or undefined.
 */
export async function getGameById(gameId) {
    return games[gameId]
}

/**
 * Retrieves and stores games matching query parameters.
 * @param {string[]} [queryParams] - RAWG query fragments.
 * @returns {Promise<Object[]>} Retrieved games.
 */
export async function fetchRawgGameWithFilters(queryParams = []) {
    let query = "";
    if (queryParams.length > 0) {
        query += `&${queryParams.join("&")}`;
    }
    const reply = await fetchRawgGames(`${API_BASE_PATH}/games?key=${API_KEY}${query.toLocaleLowerCase()}`)
    await storeRawgGamesToCache(reply.results)
    return reply;
}

/**
 * Retrieves a game by ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object>} Resulting game or list.
 */
export function fetchRawgGameById(gameId) {
    return fetchRawgGames(`${API_BASE_PATH}/games/${gameId}?key=${API_KEY}`)
        .then(storeRawgGamesToCache);
}

/**
 * Retrieves a game by ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object>} Resulting game or list.
 */
export function getCachedPlatforms() {
    return platforms.length != 0 ? platforms : undefined
}

/**
 * Retrieves a game by ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object>} Resulting game or list.
 */
export function getCachedGenres() {
    return genres.length != 0 ? genres : undefined;
}
/**
 * Retrieves a game by ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object>} Resulting game or list.
 */
export function fetchRawgPlatforms() {
    return fetchRawgGames(`${API_BASE_PATH}/platforms?key=${API_KEY}`)
        .then(data => data.results).then(fetchedPlatform => {
            platforms = fetchedPlatform;
            return fetchedPlatform
        })
}

/**
 * Retrieves a game by ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object>} Resulting game or list.
 */
export function fetchRawgGenres() {
    return fetchRawgGames(`${API_BASE_PATH}/genres?key=${API_KEY}`)
        .then(data => data.results)
        .then(fetchedGenres => {
            genres = fetchedGenres;
            return fetchedGenres
        })
}

async function storeRawgGamesToCache(games) {
    if ("count" in games) { // its a collection of games
        const gamePromises = games.results.map(game =>
            addGameToMem(mapGamesResultsToList(game))
        )
        return Promise.all(gamePromises);;
    }
    else { // single game
        return addGameToMem(mapGamesResultsToList(games))
    }
}

/**
 * Fetches RAWG data and stores mapped games.
 * @param {string} fullPath - Complete RAWG URL.
 * @returns {Promise<Object|Object[]>} Stored game or games.
 */
function fetchRawgGames(fullPath) {
    return fetch(fullPath)
        .then(resp => {
            if (resp.status != 200) throw errors.RAWG_API_ERROR("Rawg API request failed.")
            return resp.json()
        })
        .catch(err => {
            throw errors.RAWG_API_ERROR("Error connecting to RAWG API");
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
        description_raw: gamesResult.description_raw,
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
    return
}


/**
 * Loads games.json into memory.
 * @returns {Promise<Object|Object[]>} Loaded games, or an empty array for an empty file.
 */
export async function loadGamesFromFileSystem() {
    const loadedGames = await readJSONFromFile(rawgStorageFileName) ?? []
    games = loadedGames
    return games
}

/**
 * Writes in-memory games to games.json.
 * @returns {Promise<void>} Resolves after completion.
 */
export async function saveGamesToFileSystem() {
    await writeJSONInFile(rawgStorageFileName, games)
}