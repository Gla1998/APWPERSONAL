import { validateNumber, validateObj, validateText } from "../utils/utils.mjs"

export default function (gameData) {
    return {
        fetchGameById,
        saveGame,
        deleteGame,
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

