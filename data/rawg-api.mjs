import errors from "../web/errors/errors.mjs";

const API_KEY = process.env.API_KEY;
const API_BASE_PATH = process.env.API_BASE_PATH;


/**
 * Fetches and parses a JSON response from RAWG.
 * @param {string} fullPath - Complete RAWG URL.
 * @returns {Promise<object>} The RAWG response body.
 */
export function fetchRawgGamesAPI(fullPath) {
    return fetch(fullPath)
        .then(resp => {
            if (resp.status != 200) throw errors.RAWG_API_ERROR("Rawg API request failed.")
            return resp.json()
        })
        .catch(err => {
            throw errors.RAWG_API_ERROR("Error connecting to RAWG API");
        })
}

export async function fetchRawgPlatforms() {
    return fetchRawgGamesAPI(`${API_BASE_PATH}/platforms?key=${API_KEY}`);
}

export async function fetchRawgGenres() {
    return fetchRawgGamesAPI(`${API_BASE_PATH}/genres?key=${API_KEY}`)
}


/**
 * Searches the RAWG catalog.
 * @param {string[]} [queryParams] - RAWG query fragments.
 * @returns {Promise<{results: object[], count: number, next: string|null, previous: string|null}>} A page of matching games.
 */
export async function fetchRawgGameWithFilters(queryParams = []) {
    let query = "";
    if (queryParams.length > 0) {
        query += `&${queryParams.join("&")}`;
    }
    return fetchRawgGamesAPI(`${API_BASE_PATH}/games?key=${API_KEY}${query.toLocaleLowerCase()}`)
}

/**
 * Retrieves a game by ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<object>} The full RAWG game record.
 */
export function fetchRawgGameById(gameId) {
    return fetchRawgGamesAPI(`${API_BASE_PATH}/games/${gameId}?key=${API_KEY}`)
}

/**
 * Selects the game fields used by the application.
 * @param {Object} gamesResult - RAWG game data.
 * @returns {Object} Mapped game.
 */
export function mapGamesResultsToList(gamesResult) {
    return {
        id: gamesResult.id,
        name: gamesResult.name,
        platforms: gamesResult.platforms,
        genres: gamesResult.genres,
        developers: gamesResult.developers,
        publishers: gamesResult.publishers,
        released: gamesResult.released,
        background_image: gamesResult.background_image,
        website: gamesResult.website,
    }
}
