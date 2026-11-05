import { deleteUser, fetchUser, saveUser, updateUser } from "../services/gamer-users-services.mjs";
import { HTTP_CODES, validateIfObjectFieldsAreValid } from "../utils/utils.mjs";

const userPossibleFields = ["id", "username", "token", "address"];


/**
 * Creates a user and sends the generated token after persistence.
 *
 * @param {Request} req - Request containing body.username.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export function createUser(req, res) {

    if (!req.body) {
        res.send('No body inserted');
    }
    const { username } = req.body
    const token = crypto.randomUUID()

    saveUser(username, token).then(() => {
        res.send(`UserCreated: ${token}`);
    })
}




/**
 * Replaces a user using the route ID and submitted username.
 *
 * @param {Request} req - Request containing params.id and body.username.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export function modifyUser(req, res) {

    if (!req.body) {
        res.send('No body inserted');
    }
    if (!req.params) {
        res.send('No Param found');
    }
    const invalidField = validateIfObjectFieldsAreValid(req.body, userPossibleFields)
    if (invalidField) res.send(`Missing field in the body: ${invalidField}`);

    const { id } = req.params
    const { username } = req.body

    updateUser(id, { id: parseInt(id), username }).then(() => {
        res.send(`UserModified: ${id}->${username}`);
    })
}

/**
 * Deletes the requested user and sends a confirmation with status 201.
 *
 * @param {Request} req - Request containing params.id.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export function removeUser(req, res) {

    if (!req.params && !req.params["id"]) {
        res.send('Error: Id not found');
    }
    const { id } = req.params

    deleteUser(id)
        .then(_ => {
            res.status(HTTP_CODES.OK_NO_CONTENT);
            res.send(`UserRemoved`);
        })
}
/**
 * Looks up a user and sends their details or a missing-user response.
 *
 * @param {Request} req - Request containing params.id.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export function getUserById(req, res) {

    if (!req.query) {
        res.send('Error inserted');
    }
    const { id } = req.params

    fetchUser(id).then((user) => {
        if (user) {
            res.send(`UserFetched: ${user.id} -> ${user.username}, ${user.token}`);
        }
        res.status(HTTP_CODES.NOT_FOUND)
        res.send(`User does not exist.`);
    })
}

