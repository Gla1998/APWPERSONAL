import errors from "../errors/errors.mjs";
import { validateNumber, validateText } from "../utils/utils.mjs"

/**
 * Creates the resource service functions.
 * @param {Object} userData - User data module.
 * @returns {Object} Service functions.
 */
export default function (userData) {
    return {
        fetchUser,
        fetchUserIdByToken,
        saveUser,
        updateUser,
        partialUpdateUser,
        deleteUser,
        readUsers,
    }

    /**
     * Finds a user; rejects if absent.
     * @param {number} userId - User ID.
     * @returns {Promise<Object>} Matching user.
     */
    async function fetchUser(userId) {
        validateNumber(userId, "userId");

        const user = await userData.getUserById(userId)
        if (!user) {
            throw errors.ITEM_NOT_FOUND_CODE(`User ${userId} does not exist.`,
                "User")
        }
        return Promise.resolve(user);
    }

    /**
     * Finds the full user associated with a token; rejects if absent.
     * @param {string} token - User token.
     * @returns {Promise<Object>} Matching user.
     */
    async function fetchUserIdByToken(token) {
        validateText(token, "token");
        const user = await userData.getUserIdByToken(token)
        if (!user) {
            throw errors.ITEM_NOT_FOUND_CODE(`User does not exist.`,
                "User")
        }
        return Promise.resolve(user);
    }


    /**
     * Validates and adds a user to memory.
     * @param {string} userName - Username.
     * @param {string} token - User token.
     * @returns {Promise<Object>} Created user.
     */
    async function saveUser(userName, token) {
        validateText(userName, "username");
        validateText(token, "token");

        const userObj = { username: userName, token };
        return userData.addUserToMem(userObj)
    }

    /**
     * Updates a user's username and token.
     * @param {number} userId - User ID.
     * @param {string} username - New username.
     * @param {string} token - New token.
     * @returns {Promise<Object|undefined>} Updated user, or undefined.
    */
    async function updateUser(userId, username, token) {
        validateNumber(userId, "userId");
        validateText(username, "username");
        validateText(token, "token");
        const userObj = { username, token };
        return userData.updateUserInMem(userId, userObj)
    }

    /**
     * Updates only supplied username and token fields after validating them.
     * @param {number} userId - ID of the user to update.
     * @param {string} [username] - Nonblank replacement username.
     * @param {string} [token] - Nonblank replacement token.
     * @returns {Promise<Object|undefined>} Updated user, or undefined if absent.
     */
    async function partialUpdateUser(userId, username, token) {
        validateNumber(userId, "userId");
        
        const user = await userData.getUserById(userId)
        if (!user) {
            throw errors.ITEM_NOT_FOUND_CODE(`User does not exist.`,
                "User")
        }

        let userValuesObj = {}
        if (username !== undefined) {
            validateText(username, "username");
            userValuesObj.username = username;
        }
        if (token !== undefined) {
            validateText(token, "token");
            userValuesObj.token = token;
        }
        validateNumber(userId, "userId");


        return userData.updateUserInMem(userId, userValuesObj)
    }

    /**
     * Removes a user from memory.
     * @param {number} userId - User ID.
     * @returns {Promise<void>} Resolves after removal.
     */
    async function deleteUser(userId) {
        validateNumber(userId, "userId");

        const user = await userData.getUserById(userId)
        if (!user) {
            throw errors.ITEM_NOT_FOUND_CODE(`User does not exist.`,
                "User")
        }
        return userData.deleteUserInMem(userId)
    }

    /**
     * Requests users from the data 
     * module's file reader.
     * @returns {Promise<Object[]>} Users returned by the file reader.
     */
    async function readUsers() {
        return userData.readUsersFromFileSystem();
    }
}

