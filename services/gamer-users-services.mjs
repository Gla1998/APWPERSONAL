export default function (userData) {
    return {
        fetchUser,
        fetchUserIdByToken,
        saveUser,
        updateUser,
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
        return userData.getUserById(userId)
    }

    /**
     * Retrieves the full user associated with a token, rather than just their ID.
     *
     * @param {string} token - Token to look up.
     * @returns {Promise<Object|undefined>} Matching user, or undefined if absent.
     */
    async function fetchUserIdByToken(token) {
        return userData.getUserIdByToken(token)
    }


    /**
     * Stores a new user with a generated ID.
     *
     * @param {string} userName - Name of the new user.
     * @param {string} token - Authentication token to store.
     * @returns {Promise<void>} Resolves when the user has been persisted.
     */
    async function saveUser(userName, token) {
        return userData.addUserToMem({ userName, token })
    }

    /**
     * Replaces a user with the supplied object.
     *
     * @param {number} userId - ID of the user to replace.
     * @param {Object} userObj - Complete replacement user object.
     * @returns {Promise<void>} Resolves when the users file has been written.
     */
    async function updateUser(userId, userObj) {
        return userData.updateUserInMem(userId, userObj)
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
        return userData.validatesTokenFromUser(token);
    }

}

