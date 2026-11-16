import { validateNumber, validateObj, validateText } from "../utils/utils.mjs"

export default function (gameData) {
    return {
        fetchGameById,
        saveGame,
        deleteGame,
        fetchRawgGameById,
        fetchRawgGameWithFilters,
    }

    /**
     * Retrieves a user by ID.
     *
     * @param {number} gameId - ID of the user to retrieve.
     * @returns {Promise<Object|undefined>} Matching user, or undefined if absent.
     */
    async function fetchGameById(gameId) {
        validateNumber(gameId, "gameId")
        return gameData.getGameById(gameId)
    }


    /**
     * Stores a new user with a generated ID.
     *
     * @param {string} userName - Name of the new user.
     * @param {string} [token] - Nonblank authentication token, when supplied.
     * @returns {Promise<void>} Resolves when the user has been persisted.
     */
    async function saveGame(gameObj) {
        validateObj(gameObj, "gameObj");

        return gameData.addGameToMem(gameObj)
    }

    /**
    * Starts a RAWG games request using the supplied query fragments.
   *
   * @param {string} [search=""] - Search query fragment appended to the URL.
   * @param {string} [genres=""] - Genre query fragment appended to the URL.
   * @param {string} [platforms=""] - Platform query fragment appended to the URL.
    * @param {number} [page=1] - Page number to request.
    * @param {number} [pageSize=30] - Number of games per page.
    * @returns {Promise<Object[]>} The fetch promise and response are not returned.
    */
    function fetchRawgGameWithFilters(search = "", genres = "", platforms = "", page = "", pageSize = "") {
        if (search) validateText(search, "search")
        if (genres) validateText(genres, "genres")
        if (platforms) validateText(platforms, "platforms")
        if (page) validateText(page, "page")
        if (pageSize) validateText(pageSize, "pageSize")

        let queryParams = [];
        if (search) queryParams.push(`search=${search}`)
        if (genres) queryParams.push(`genres=${genres}`)
        if (platforms) queryParams.push(`platforms=${platforms}`)
        if (page) queryParams.push(`page=${page ?? defaultPage}`)
        if (pageSize) queryParams.push(`page_size=${pageSize ?? defaultPageSize}`)

        return gameData.fetchRawgGameWithFilters(queryParams)
    }

    async function fetchRawgGameById(gameId) {
        validateNumber(gameId, "gameId");

        const game = await gameData.getGameById(gameId);
        if (game) return Promise.resolve(game)
        return gameData.fetchRawgGameById(gameId)
    }

    /**
     * Removes a user by ID.
     *
     * @param {number} userId - ID of the user to remove.
     * @returns {Promise<void>} Resolves when the users file has been written.
     */
    async function deleteGame(gameId) {
        validateNumber(gameId, "gameId")
        return gameData.deleteGameFromMem(gameId)
    }
}

