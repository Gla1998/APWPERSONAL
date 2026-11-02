import { getUserListById, getUsersList, newUserList, removeUserListById, updateUserListById } from "../services/gamer-lists-services.mjs";
import { validateFields } from "../utils/utils.mjs";

const listPossibleFields = ["id", "userId", "name", "description"];

export function fetchUserLists(req, res) {
    const { id } = req.user

    getUsersList(id)
        .then((lists) => {
            res.send(`Lists Fetched:\n${lists.map(l => `${l.id}: ${l.name}-${l.description}`).join("\n")}`);
        })
}

/**
 * Looks up a list and sends its details and games.
 *
 * @param {Request} req - Request containing params.id.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export function fetchUserListById(req, res) {
    if (!req.params) {
        res.send('No body inserted');
    }
    const { id } = req.params

    getUserListById(id).then((list) => {
        res.send(`List Fetched: ${list.id} ${list.name} ${list.description}. Games: ${list.games?.join('\n')}`);
    })
}

/**
 * Creates a list for the authenticated user and sends a confirmation.
 *
 * @param {Request} req - Request containing user.id, body.name and body.description.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export function createList(req, res) {
    if (!req.body) {
        res.send('No body inserted');
    }
    const { name, description } = req.body
    const userId = req.user.id;
    newUserList(userId, name, description).then(() => {
        res.send(`ListCreated: ${name}`);
    })
}

/**
 * Updates a list for the authenticated user and sends a confirmation.
 *
 * @param {Request} req - Request containing params.id, user.id, body.name and body.description.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export function modifyList(req, res) {
    if (!req.body) {
        res.send('No body inserted');
    }
    if (!req.params) {
        res.send('No Param found');
    }
    const invalidField = validateFields(req.body, listPossibleFields)
    if (invalidField) res.send(`Missing field in the body: ${invalidField}`);

    const { id } = req.params
    const { name, description } = req.body
    const userId = req.user.id;

    updateUserListById(userId, id, name, description).then(() => {
        res.send(`ListModified: ${id}->${name}`);
    })
}

/**
 * Deletes a list for the supplied owner and sends a confirmation.
 *
 * @param {Request} req - Request containing params.id and body.id as the owner ID.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export function deleteList(req, res) {
    if (!req.body) {
        res.send('No body inserted');
    }
    if (!req.params) {
        res.send('No Param found');
    }

    const { id } = req.params
    const userId = req.body.id;

    removeUserListById(userId, id).then(() => {
        res.send(`ListRemoved: ${id} from User: ${userId}`);
    })

}

export function addGameToList(req, res) {

}

export function removeGameFromList(req, res) {

}

export function listApiGames(req, res) {


}