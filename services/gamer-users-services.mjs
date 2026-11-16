import errors from "../errors/errors.mjs";
import { validateText } from "../utils/utils.mjs"

export default function (userData) {
    return {
        fetchUser,
        fetchUserIdByToken,
        saveUser,
        updateUser,
        partialUpdateUser,
        deleteUser,
        readUsers,
        validatesToken
    }

    /**
     * Retrieves a user by ID.
     *
     * @param {number} userId - ID of the user to retrieve.
     * @returns {Promise<Object|undefined>} Matching user, or undefined if absent.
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
     * Retrieves the full user associated with a token, rather than just their ID.
    *
    * @param {string} token - Token to look up.
    * @returns {Promise<Object|undefined>} Matching user, or undefined if absent.
    */
    async function fetchUserIdByToken(token) {
        validateText(token, "token");
        const user = await userData.getUserIdByToken(token)
        if (!user) {
            throw errors.ITEM_NOT_FOUND_CODE(`User ${userId} does not exist.`,
                "User")
        }
        return Promise.resolve(user);
    }


    /**
     * Stores a new user with a generated ID.
     *
     * @param {string} userName - Name of the new user.
     * @param {string} [token] - Nonblank authentication token, when supplied.
     * @returns {Promise<void>} Resolves when the user has been persisted.
     */
    async function saveUser(userName, token) {
        validateText(userName, "username");
        validateText(token, "token");

        const userObj = { username: userName, token };
        return userData.addUserToMem(userObj)
    }

    /**
     * Replaces a user with the supplied object.
     *
     * @param {number} userId - ID of the user to replace.
     * @param {string} username - Nonblank username.
     * @param {string} [token] - Nonblank authentication token, when supplied.
     * @returns {Promise<void>} Resolves when the users file has been written.
     */
    async function updateUser(userId, username, token) {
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
        let userValuesObj = {}
        if (username !== undefined) {
            validateText(username, "username");
            userValuesObj.username = username;
        }
        if (token !== undefined) {
            validateText(token, "token");
            userValuesObj.token = token;
        }
        return userData.updateUserInMem(userId, userValuesObj)
    }

    /**
     * Removes a user by ID.
     *
     * @param {number} userId - ID of the user to remove.
     * @returns {Promise<void>} Resolves when the users file has been written.
     */
    async function deleteUser(userId) {
        return userData.deleteUserInMem(userId)
    }

    /**
     * Retrieves all stored users.
     *
     * @returns {Promise<Object[]>} Stored users, or an empty array for an empty file.
     */
    async function readUsers() {
        return userData.readUsersFromFileSystem();
    }

    /**
     * Looks up the user associated with an authentication token.
     *
     * @param {string} token - Token to validate.
     * @returns {Promise<Object|undefined>} Matching user, or undefined for an unknown token.
     */
    async function validatesToken(token) {
        validateText(token, "token");
        return userData.validatesTokenFromUser(token);
    }

}

