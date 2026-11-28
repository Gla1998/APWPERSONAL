import { validateNumber, validateObj, validateText } from "../web/utils/utils.mjs"

const defaultPage = 1
const defaultPageSize = 30

/**
 * Creates the resource service functions.
 * @param {Object} gameData - Game data module or game fields.
 * @returns {Object} Service functions.
 */
export default function (gameData) {
    return {
        fetchGameById,
        saveGame,
        deleteGame,
        fetchRawgGameById,
        fetchRawgGameWithFilters,
        fetchRawgAllPlatforms,
        fetchRawgAllGenres,
    }

    /**
     * Finds a game in memory.
     * @param {number} gameId - Game ID.
     * @returns {Promise<Object|undefined>} Matching game, or undefined.
     */
    async function fetchGameById(gameId) {
        validateNumber(gameId, "gameId")
        return gameData.getGameById(gameId)
    }


    /**
     * Validates and stores a game in memory.
     * @param {Object} gameObj - Game fields.
     * @returns {Promise<Object>} Stored game.
     */
    async function saveGame(gameObj) {
        validateObj(gameObj, "gameObj");

        return gameData.addGameToMem(gameObj)
    }

    /**
     * Validates filters and requests games from RAWG.
     * @param {string} [search=""] - Search text.
     * @param {string} [genres=""] - Genre filter.
     * @param {string} [platforms=""] - Platform filter.
     * @param {string} [page=""] - Page number.
     * @param {string} [pageSize=""] - Games per page.
     * @returns {Promise<Object[]>} Retrieved games.
     */
    function fetchRawgGameWithFilters(search, genres, platforms, page, pageSize) {
        if (search) validateText(search, "search")
        if (page) validateNumber(Number(page), "page")
        if (pageSize) validateNumber(Number(pageSize), "pageSize")

        let queryParams = [];
        if (search) queryParams.push(`search=${search}`)
        if (genres) queryParams.push(`genres=${genres}`)
        if (platforms) queryParams.push(`platforms=${platforms}`)
        if (page) queryParams.push(`page=${page ?? defaultPage}`)
        if (pageSize) queryParams.push(`page_size=${pageSize ?? defaultPageSize}`)

        return gameData.fetchRawgGameWithFilters(queryParams)
    }

    /**
     * Retrieves a game by ID.
     * @param {number} gameId - Game ID.
     * @returns {Promise<Object>} Resulting game or list.
     */
    async function fetchRawgGameById(gameId, { refresh = false } = {}) {
        validateNumber(gameId, "gameId");

        if (!refresh) {
            const game = await gameData.getGameById(gameId);
            if (game) return game;
        }

        return gameData.fetchRawgGameById(gameId)
    }

    /**
     * Retrieves all platforms in RAWG API
     * @returns {Promise<Object>} Resulting game or list.
     */
    async function fetchRawgAllPlatforms() {

        const platforms = await gameData.getCachedPlatforms(); // Object | undefined
        if (platforms) return platforms

        return gameData.fetchRawgPlatforms()
    }

    /**
     * Retrieves all genres in RAWG API
     * @returns {Promise<Object>} Resulting game or list.
     */
    async function fetchRawgAllGenres() {

        const genres = await gameData.getCachedGenres(); // Object | undefined
        if (genres) return genres

        return gameData.fetchRawgGenres()
    }


    /**
     * Removes a game from memory.
     * @param {number} gameId - Game ID.
     * @returns {Promise<void>} Resolves after removal.
     */
    async function deleteGame(gameId) {
        validateNumber(gameId, "gameId")
        return gameData.deleteGameFromMem(gameId)
    }
}

