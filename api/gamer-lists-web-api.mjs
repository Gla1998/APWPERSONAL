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

const listPossibleFields = ["name", "description"];

export default function (listServices, usersServices) {
    const router = express.Router();
    router.use(express.json());
    router.use(createAuthenticationMiddleWareFunc(usersServices));
    router.get("/", fetchUserLists)
    router.post("/", createList)
    router.get("/:id", fetchUserListById)
    router.put("/:id", modifyList)
    router.patch("/:id", patchList)
    router.delete("/:id", deleteList)
    router.put("/:id/game/:game_id", addGameToList)
    router.delete("/:id/game/:game_id", removeGameFromList)

    return router;


    async function fetchUserLists(req, res) {
        const { id } = req.user
        const list = await listServices.getUsersList(id)
        return createResponseObject(res, list)
    }

    /**
     * Looks up a list and sends its details and games.
     *
     * @param {Request} req - Request containing params.id.
     * @param {Response} res - Express response used to send the result.
     * @returns {void} Does not return a value or a promise.
     */
    async function fetchUserListById(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.PARAM);

        const { id } = req.params

        const list = await listServices.getUserListById(req.user.id, Number(id))
        return createResponseObject(res, list)
    }

    /**
     * Creates a list for the authenticated user and sends a confirmation.
     *
     * @param {Request} req - Request containing user.id, body.name and body.description.
     * @param {Response} res - Express response used to send the result.
     * @returns {void} Does not return a value or a promise.
     */
    async function createList(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.BODY);

        const { name, description } = req.body
        const userId = req.user.id;

        const newList = await listServices.createUserList(userId, name, description)
        return createResponseObject(res, newList);
    }

    /**
     * Updates a list for the authenticated user and sends a confirmation.
     *
     * @param {Request} req - Request containing params.id, user.id, body.name and body.description.
     * @param {Response} res - Express response used to send the result.
     * @returns {void} Does not return a value or a promise.
     */
    async function modifyList(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.PARAM);
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.BODY);

        validateIfObjectFieldsAreValid(req.body, listPossibleFields);
        validateIfAllFieldsArePresent(req.body, listPossibleFields);

        const { id } = req.params
        const { name, description } = req.body
        const userId = req.user.id;

        const updatedObj = await listServices.updateUserListById(userId, id, name, description)
        return createResponseObject(res, updatedObj);
    }

    async function patchList(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.PARAM);
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.BODY);


        validateIfObjectFieldsAreValid(req.body, listPossibleFields);

        const { id } = req.params
        const { name, description } = req.body
        const userId = req.user.id;

        const updatedObj = await listServices.patchUserList(userId, id, name, description)
        return createResponseObject(res, updatedObj);
    }

    /**
     * Deletes a list for the supplied owner and sends a confirmation.
     *
     * @param {Request} req - Request containing params.id and body.id as the owner ID.
     * @param {Response} res - Express response used to send the result.
     * @returns {void} Does not return a value or a promise.
     */
    async function deleteList(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER_FIELDS.PARAM);

        const { id } = req.params
        const userId = req.user.id;

        await listServices.removeUserListById(userId, id)
        return createResponseObject(res, "Lista removida com sucesso", HTTP_CODES.OK_NO_CONTENT);
    }

    async function addGameToList(req, res) {
        validateHeaderMethodParams(listGameObjectMethodInfo, req, HEADER_FIELDS.PARAM);

        const { id, game_id } = req.params
        const userId = req.user.id;

        const newListWithGame = await listServices.addGameToUserList(Number(userId), Number(id), Number(game_id))
        return createResponseObject(res, newListWithGame);
    }

    async function removeGameFromList(req, res) {
        validateHeaderMethodParams(listGameObjectMethodInfo, req, HEADER_FIELDS.PARAM);

        const { id, game_id } = req.params
        const userId = req.user.id;

        await listServices.removeGameFromUserList(userId, id, game_id)
        return createResponseObject(res, "Jogo removido com sucesso da lista", HTTP_CODES.OK_NO_CONTENT);

    }
}
