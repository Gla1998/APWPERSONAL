import errors from "../web/errors/errors.mjs";
import { validateText } from "../web/utils/utils.mjs"

/**
 * Creates the resource service functions.
 * @param {Object} userData - User data module.
 * @returns {Object} Service functions.
 */
export default function (userData) {
    return {
        fetchUser,
        fetchUserIdByToken,
        fetchUserIdByUsername,
        fetchUserIdByEmail,
        saveUser,
        updateUser,
        partialUpdateUser,
        deleteUser,
        readUsers,
    }

    /**
     * Finds a user; rejects if absent.
     * @param {string} userId - User ID.
     * @returns {Promise<Object>} Matching user.
     */
    async function fetchUser(userId) {
        validateText(userId, "userId");

        const user = await userData.getUserById(userId)
        if (!user) {
            throw errors.ITEM_NOT_FOUND_CODE(`User ${userId} does not exist.`,
                "User")
        }
        return user;
    }

    /**
     * Finds the full user associated with a token; rejects if absent.
     * @param {string} token - User token.
     * @returns {Promise<Object>} Matching user.
     */
    async function fetchUserIdByToken(token) {
        validateText(token, "token");
        const user = await userData.getUserByField("token", token)
        if (!user) {
            throw errors.ITEM_NOT_FOUND_CODE(`User does not exist.`,
                "User")
        }
        return user;
    }

    async function fetchUserIdByEmail(email) {
        validateText(email, "email");
        const user = await userData.getUserByField("email", email)
        if (!user) {
            throw errors.ITEM_NOT_FOUND_CODE(`User does not exist.`,
                "User")
        }
        return user;
    }
    
    async function fetchUserIdByUsername(username) {
        validateText(username, "username");
        const user = await userData.getUserByField("username", username)
        if (!user) {
            throw errors.ITEM_NOT_FOUND_CODE(`User does not exist.`,
                "User")
        }
        return user;
    }



    /**
     * Validates and adds a user to memory.
     * @param {string} username - Username.
     * @param {string} token - User token.
     * @returns {Promise<Object>} Created user.
     */
    async function saveUser(username, email) {
        validateText(username, "username");
        validateText(email, "email");

        const userObj = { id: crypto.randomUUID(), username, token: crypto.randomUUID(), email };
        return userData.addUserToMem(userObj)
    }

    /**
     * Updates a user's username and token.
     * @param {string} userId - User ID.
     * @param {string} username - New username.
     * @param {string} token - New token.
     * @returns {Promise<Object|undefined>} Updated user, or undefined.
    */
    async function updateUser(userId, username, token) {
        validateText(userId, "userId");
        validateText(username, "username");
        validateText(token, "token");
        validateText(email, "email");


        const userObj = { username, token, email };
        return userData.updateUserInMem(userId, userObj)
    }

    /**
     * Updates only supplied username and token fields after validating them.
     * @param {string} userId - ID of the user to update.
     * @param {string} [username] - Nonblank replacement username.
     * @param {string} [token] - Nonblank replacement token.
     * @returns {Promise<Object|undefined>} Updated user, or undefined if absent.
     */
    async function partialUpdateUser(userId, username, email, token) {
        validateText(userId, "userId");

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
        if (email !== undefined) {
            validateText(email, "email");
            userValuesObj.email = email;
        }


        return userData.updateUserInMem(userId, userValuesObj)
    }

    /**
     * Removes a user from memory.
     * @param {string} userId - User ID.
     * @returns {Promise<void>} Resolves after removal.
     */
    async function deleteUser(userId) {
        validateText(userId, "userId");

        const user = await userData.getUserById(userId)
        if (!user) {
            throw errors.ITEM_NOT_FOUND_CODE(`User does not exist.`, "User")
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

