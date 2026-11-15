import Errors from "../errors/errors.mjs";
import { validateNumber, validateText } from "../utils/utils.mjs";

export default function (listData, userData, rawgGamesData) {
    return {
        createUserList: withValidUser(createUserList),
        updateUserList: withValidUser(updateUserList),
        patchUserList: withValidUser(partialUpdateUserList),
        removeUserList: withValidUser(removeUserListById),
        getUserListById: withValidUser(getUserListById),
        getUsersList: withValidUser(getUsersList),
        addGameToUserList: withValidUser(addGameToUserList),
        removeGameFromUserList: withValidUser(removeGameFromUserList),
    }

    /**
     * Creates a list owned by the supplied user.
     *
     * @param {number} userId - ID of the list owner.
     * @param {string} listName - Name of the new list.
     * @param {string} listDescription - Description of the new list.
     * @returns {Promise<void>} Resolves when the list has been persisted.
     */
    async function createUserList(userId, listName, listDescription) {
        validateText(listName, "name");
        validateText(listDescription, "description");

        return listData.addListToMem(userId, { name: listName, description: listDescription });
    }

    /**
     * Updates the name and description of a list belonging to the supplied user.
     *
     * @param {number} userId - ID of the list owner.
     * @param {number} listId - ID of the list to update.
     * @param {string} listName - Replacement list name.
     * @param {string} listDescription - Replacement list description.
     * @returns {Promise<void>} Resolves when the lists file has been written.
     */
    async function updateUserList(userId, listId, listName, listDescription) {
        validateNumber(listId, "listId");
        validateText(listName, "name");
        validateText(listDescription, "description");

        return listData.updateListInMem(userId, listId, { name: listName, description: listDescription });
    }

    async function partialUpdateUserList(userId, listId, listName, listDescription) {
        validateNumber(listId, "listId");

        let listValuesObj = {}
        if (listName) {
            validateText(listName, "name");
            listValuesObj.name = listValuesObj;
        }
        if (listDescription) {
            validateText(listDescription, "description");
            listValuesObj.description = listDescription;
        }

        return listData.updateListInMem(userId, listId, listValuesObj);
    }

    /**
     * Removes a list belonging to the supplied user.
     *
     * @param {number} userId - ID of the list owner.
     * @param {number} listId - ID of the list to remove.
     * @returns {Promise<void>} Resolves when the lists file has been written.
     */
    async function removeUserListById(userId, listId) {
        validateNumber(listId, "listId");

        return listData.deleteListInMem(userId, listId);
    }

    /**
     * Retrieves a list by ID.
     *
     * @param {number} userId - ID of the user validated by the service wrapper.
     * @param {number} listId - ID of the list to retrieve.
     * @returns {Promise<Object|undefined>} Matching list, or undefined if absent.
     */
    async function getUserListById(userId, listId) {
        validateNumber(listId, "listId");
        return listData.fetchListFromMem(userId, listId).then(list => {
            if (list == undefined) throw Errors.ITEM_NOT_FOUND_CODE("Not Found", "Lista")
            return list
        })
    }

    /**
     * Retrieves the lists of a User.
     *
     * @param {number} userId - ID of the user
     * @returns {Promise<Object|undefined>} Matching lists, or undefined if absent.
     */
    async function getUsersList(userId) {
        return listData.fetchUserListsFromMem(userId);
    }

    /** Validates the first argument before executing a list service action. */
    function withValidUser(actionFunction) {

        return async function (userId, ...otherParams) {
            await validateUser(userId);
            return actionFunction(userId, ...otherParams);
        };
    }


    async function addGameToUserList(userId, listId, gameId) {
        validateNumber(userId, "userId");
        validateNumber(listId, "listId");
        validateNumber(gameId, "gameId");

        const gameData = await rawgGamesData.getGameById(gameId);
        return listData.addNewGameToUserList(userId, listId, gameData);
    }

    async function removeGameFromUserList(userId, listId, gameId) {
        validateNumber(userId, "userId");
        validateNumber(listId, "listId");
        validateNumber(gameId, "gameId");

        return listData.removeGameFromList(userId, listId, gameId);
    }


    /** Checks both the format and existence of the supplied user ID. */
    async function validateUser(userId) {
        validateNumber(userId, "userId");
        const user = await userData.validatesUserID(userId);
        if (!user) {
            throw Errors.ITEM_NOT_FOUND_CODE(`User '${userId}' does not exist.`, "User");
        }
    }
}
