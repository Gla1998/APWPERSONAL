const API_KEY = process.env.API_KEY;
const API_BASE_PATH = process.env.API_BASE_PATH;


/**
 * Fetches RAWG data and stores mapped games.
 * @param {string} fullPath - Complete RAWG URL.
 * @returns {Promise<Object|Object[]>} Stored game or games.
 */
export function fetchRawgGames(fullPath) {
    console.log("RAWG FETCH", fullPath);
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
    return fetchRawgGames(`${API_BASE_PATH}/platforms?key=${API_KEY}`);
}

export async function fetchRawgGenres() {
    return fetchRawgGames(`${API_BASE_PATH}/genres?key=${API_KEY}`)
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
    return fetchRawgGames(`${API_BASE_PATH}/games?key=${API_KEY}${query.toLocaleLowerCase()}`)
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
