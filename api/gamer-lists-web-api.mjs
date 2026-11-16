import express from 'express';
import { createAuthenticationMiddleWareFunc } from "../middleware/middlewares.mjs";
import { createResponseObject, HEADER_FIELDS, HTTP_CODES, validateHeaderMethodParams, validateIfAllFieldsArePresent, validateIfObjectFieldsAreValid } from "../utils/utils.mjs";

const listObjectMethodInfo = {
    GET: { params: ["id"], body: [] },
    POST: { params: [], body: ["name", "description"] },
    PUT: { params: ["id"], body: ["name", "description"] },
    PATCH: { params: ["id"], body: ["name", "description"] },
    DELETE: { params: ["id"], body: [] }
}

const listGameObjectMethodInfo = {
    PUT: { params: ["id", "game_id"], body: [] },
    DELETE: { params: ["id", "game_id"], body: [] }
}

const listPossibleFields = ["id", "name", "description"];

const RESOURCES = {
    LISTS: '/',
    LIST: '/:id',
    LIST_GAME: '/:id/game/:game_id',
}

/**
 * Creates the resource router.
 * @param {Object} listServices - List service functions.
 * @param {Object} usersServices - User service functions.
 * @returns {Router} Configured router.
 */
export default function (listServices, usersServices) {
    const router = express.Router();
    router.use(express.json());
    router.use(createAuthenticationMiddleWareFunc(usersServices));
    router.get(RESOURCES.LISTS, fetchUserLists)
    router.post(RESOURCES.LISTS, createList)
    router.get(RESOURCES.LIST, fetchUserListById)
    router.put(RESOURCES.LIST, modifyList)
    router.patch(RESOURCES.LIST, patchList)
    router.delete(RESOURCES.LIST, deleteList)
    router.put(RESOURCES.LIST_GAME, addGameToList)
    router.delete(RESOURCES.LIST_GAME, removeGameFromList)

    return router;


    /**
     * Sends the authenticated user lists.
     * @param {Request} req - Incoming request.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function fetchUserLists(req, res) {
        const { id } = req.user
        const list = await listServices.getUsersList(id)
        return createResponseObject(res, list)
    }

    /**
     * Sends a list belonging to the authenticated user.
     * @param {Request} req - Request containing user.id and params.id.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function fetchUserListById(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.PARAM);

        const { id } = req.params

        const list = await listServices.getUserListById(req.user.id, Number(id))
        return createResponseObject(res, list)
    }

    /**
     * Creates and sends a list for the authenticated user.
     * @param {Request} req - Request containing user.id, body.name and body.description.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function createList(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.BODY);

        const { name, description } = req.body
        const userId = req.user.id;

        const newList = await listServices.createUserList(userId, name, description)
        return createResponseObject(res, newList);
    }

    /**
     * Updates and sends the authenticated user's list.
     * @param {Request} req - Request containing user.id, params.id, body.name and body.description.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function modifyList(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.PARAM);
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.BODY);

        validateIfObjectFieldsAreValid(req.body, listPossibleFields);

        const { id } = req.params
        const { name, description } = req.body
        const userId = req.user.id;

        const updatedObj = await listServices.updateUserList(Number(userId), Number(id), name, description)
        return createResponseObject(res, updatedObj);
    }

    /**
     * Partual updates and sends the authenticated user's list.
     * @param {Request} req - Request containing user.id, params.id, body params.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
    */
    async function patchList(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.PARAM);

        validateIfObjectFieldsAreValid(req.body, listPossibleFields);

        const { id } = req.params
        const { name, description } = req.body
        const userId = req.user.id;

        const updatedObj = await listServices.patchUserList(Number(userId), Number(id), name, description)
        return createResponseObject(res, updatedObj);
    }

    /**
     * Deletes the authenticated user's list and sends confirmation.
     * @param {Request} req - Request containing user.id and params.id.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function deleteList(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.PARAM);

        const { id } = req.params
        const userId = req.user.id;

        await listServices.removeUserListById(Number(userId), Number(id))
        return createResponseObject(res, "Lista removida com sucesso", HTTP_CODES.OK_NO_CONTENT);
    }

    /**
     * Adds a game to a list and sends the result.
     * @param {Request} req - Incoming request.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function addGameToList(req, res) {
        validateHeaderMethodParams(listGameObjectMethodInfo, req, HEADER_FIELDS.PARAM);

        const { id, game_id } = req.params
        const userId = req.user.id;

        const newListWithGame = await listServices.addGameToUserList(Number(userId), Number(id), Number(game_id))
        return createResponseObject(res, newListWithGame);
    }

    /**
     * Removes a game from a list and sends confirmation.
     * @param {Request} req - Incoming request.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function removeGameFromList(req, res) {
        validateHeaderMethodParams(listGameObjectMethodInfo, req, HEADER_FIELDS.PARAM);

        const { id, game_id } = req.params
        const userId = req.user.id;

        await listServices.removeGameFromUserList(Number(userId), Number(id), Number(game_id))
        return createResponseObject(res, "Jogo removido com sucesso da lista", HTTP_CODES.OK_NO_CONTENT);

    }
}
