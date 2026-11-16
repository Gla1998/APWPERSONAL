import errors from "../errors/errors.mjs";
import Errors from "../errors/errors.mjs";
import { validateNumber, validateText } from "../utils/utils.mjs";

/**
 * Creates the resource service functions.
 * @param {Object} listData - List data module.
 * @param {Object} userData - User data module.
 * @param {Object} rawgGamesData - Game data module.
 * @returns {Object} Service functions.
 */
export default function (listData, userData, rawgGamesData) {
    return {
        createUserList: withValidUser(createUserList),
        updateUserList: withValidUser(updateUserList),
        patchUserList: withValidUser(partialUpdateUserList),
        removeUserListById: withValidUser(removeUserListById),
        getUserListById: withValidUser(getUserListById),
        getUsersList: withValidUser(getUsersList),
        addGameToUserList: withValidUser(addGameToUserList),
        removeGameFromUserList: withValidUser(removeGameFromUserList),
    }

    /**
     * Validates and creates a user's list in memory.
     * @param {number} userId - Owner ID.
     * @param {string} listName - List name.
     * @param {string} listDescription - List description.
     * @returns {Promise<Object>} Created list.
     */
    async function createUserList(userId, listName, listDescription) {
        validateText(listName, "name");
        validateText(listDescription, "description");

        return listData.addListToMem(userId, { name: listName, description: listDescription });
    }

    /**
     * Updates a list's name and description; rejects if absent.
     * @param {number} userId - Owner ID.
     * @param {number} listId - List ID.
     * @param {string} listName - New name.
     * @param {string} listDescription - New description.
     * @returns {Promise<Object>} Updated list.
     */
    async function updateUserList(userId, listId, listName, listDescription) {
        validateText(listId, "listId");
        validateText(listName, "name");
        validateText(listDescription, "description");

        const list = await listData.updateListInMem(userId, listId, { name: listName, description: listDescription });

        if (!list) throw errors.ITEM_NOT_FOUND_CODE("List not found", "id");
        return Promise.resolve(list);
    }

    /**
     * Updates supplied list fields; rejects if absent.
     * @param {number} userId - User ID.
     * @param {number} listId - List ID.
     * @param {string} listName - List name.
     * @param {string} listDescription - List description.
     * @returns {Promise<Object>} Resulting game or list.
     */
    async function partialUpdateUserList(userId, listId, listName, listDescription) {
        validateText(listId, "listId");
        let listValuesObj = {}
        if (listName) {
            validateText(listName, "name");
            listValuesObj.name = listName;
        }
        if (listDescription) {
            validateText(listDescription, "description");
            listValuesObj.description = listDescription;
        }
        const list = await listData.updateListInMem(userId, listId, listValuesObj)
        if (!list) throw errors.ITEM_NOT_FOUND_CODE("List not found", "id");
        return Promise.resolve(list);
    }

    /**
     * Removes a user's list from memory.
     * @param {number} userId - Owner ID.
     * @param {number} listId - List ID.
     * @returns {Promise<void>} Resolves after removal.
     */
    async function removeUserListById(userId, listId) {
        validateText(listId, "listId");

        return listData.deleteListInMem(userId, listId);
    }

    /**
     * Finds a user's list; rejects if absent.
     * @param {number} userId - Owner ID.
     * @param {number} listId - List ID.
     * @returns {Promise<Object>} Matching list.
     */
    async function getUserListById(userId, listId) {
        validateText(listId, "listId");
        const list = await listData.fetchListByIdFromMem(userId, listId)
        if (list == undefined) throw Errors.ITEM_NOT_FOUND_CODE("Not Found", "Lista")
        return Promise.resolve(list)
    }

    /**
     * Finds a user's lists; rejects if none exist.
     * @param {number} userId - Owner ID.
     * @returns {Promise<Object[]>} Matching lists.
     */
    async function getUsersList(userId) {
        const lists = await listData.fetchUserListsFromMem(userId);
        if (lists == undefined) throw Errors.ITEM_NOT_FOUND_CODE("Not Found", "Lista")
        return Promise.resolve(lists)
    }

    /**
     * Wraps an action with user validation.
     * @param {Function} actionFunction - Action receiving a user ID first.
     * @returns {Function} Async action that validates the user before running.
     */
    function withValidUser(actionFunction) {

        return async function (userId, ...otherParams) {
            await validateUser(userId);
            return actionFunction(userId, ...otherParams);
        };
    }


    /**
     * Retrieves a game and adds it to a user list.
     * @param {number} userId - User ID.
     * @param {number} listId - List ID.
     * @param {number} gameId - Game ID.
     * @returns {Promise<Object>} Resulting game or list.
     */
    async function addGameToUserList(userId, listId, gameId) {
        validateNumber(userId, "userId");
        validateText(listId, "listId");
        validateNumber(gameId, "gameId");

        let gameData = await rawgGamesData.getGameById(gameId);
        if (gameData == undefined) {
            gameData = await rawgGamesData.fetchRawgGameById(gameId)
        }
        return listData.addNewGameToUserList(userId, listId, gameData);
    }

    /**
     * Requests removal of a game from a user list.
     * @param {number} userId - User ID.
     * @param {number} listId - List ID.
     * @param {number} gameId - Game ID.
     * @returns {Promise<void>} Resolves after completion.
     */
    async function removeGameFromUserList(userId, listId, gameId) {
        validateNumber(userId, "userId");
        validateText(listId, "listId");
        validateNumber(gameId, "gameId");

        return listData.removeNewGameToUserList(userId, listId, gameId);
    }


    /**
     * Checks a user ID and whether the user exists.
     * @param {number} userId - User ID.
     * @returns {Promise<void>} Resolves if the user exists.
     */
    async function validateUser(userId) {
        validateNumber(userId, "userId");
        const user = await userData.validatesUserID(userId);
        if (!user) {
            throw Errors.ITEM_NOT_FOUND_CODE(`User '${userId}' does not exist.`, "User");
        }
    }
}
