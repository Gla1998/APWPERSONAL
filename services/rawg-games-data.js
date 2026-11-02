export const API_BASE_PATH = "https://api.rawg.io/api/"

const defaultPage = 1
const defaultPageSize = 30

const API_KEY = process.env.API_KEY;


/**
 * Starts a RAWG request for a page of games.
 *
 * @param {number} [page=1] - Page number to request.
 * @param {number} [pageSize=30] - Number of games per page.
 * @returns {void} The fetch promise and response are not returned.
 */
function fetchListGames(page = defaultPage, pageSize = defaultPageSize) {
    const fullPath = `${API_BASE_PATH}/games/?key=${API_KEY}&page=${page}&page_size=${pageSize}`;
    fetch(fullPath)
}

/**
 * Starts a RAWG games request using the supplied query fragments.
 *
 * @param {string} [search=""] - Search query fragment appended to the URL.
 * @param {string} [genres=""] - Genre query fragment appended to the URL.
 * @param {string} [platforms=""] - Platform query fragment appended to the URL.
 * @returns {void} The fetch promise and response are not returned.
 */
function searchGamesAPI(search = "", genres = "", platforms = "") {

    let params = [];
    if (search) params.push(search)
    if (genres) params.push(genres)
    if (platforms) params.push(platforms)

    const fullPath = `${API_BASE_PATH}/games/?key=${API_KEY}&${params.join("&")}`;
    fetch(fullPath)
}

/**
 * Starts a RAWG request for an individual game.
 *
 * @param {number} gameId - RAWG game ID.
 * @returns {void} The fetch promise and response are not returned.
 */
function fetchGamesAPI(gameId) {

    const fullPath = `${API_BASE_PATH}/games/${gameId}/?key=${API_KEY}`;
    fetch(fullPath)
}