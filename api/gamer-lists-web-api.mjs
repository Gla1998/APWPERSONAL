import express from 'express';
import { RESOURCES } from "../app/gamer-server.mjs";
import { authenticationMiddleWare } from "../middleware/middlewares.mjs";
import { createErrorObject, createResponseObject, HTTP_CODES, validateHeaderMethodParams } from "../utils/utils.mjs";

const listObjectMethodInfo = {
    GET: {
        params: ["id"],
        body: []
    },
    POST: {
        params: [],
        body: ["name", "description"]
    },
    PUT: {
        params: ["id"],
        body: ["name", "description"]
    },
    PATCH: {
        params: ["id"],
        body: ["name", "description"]
    },
    DELETE: {
        params: ["id"],
        body: []
    }
}

const HEADER = {
    PARAM: "params",
    BODY: "body"
}

const listAllFields = ["id", "userId", "name", "description"];

export default function (listServices, usersServices) {
    const router = express.Router();
    router.use(express.json());
    //router.use(createBearerAuthApiMiddleware(usersServices));
    router.use(RESOURCES.LISTS, authenticationMiddleWare);
    router.get(RESOURCES.LISTS, fetchUserLists)
    router.post(RESOURCES.LISTS, createList)
    router.get(RESOURCES.LIST, fetchUserListById)
    router.put(RESOURCES.LIST, modifyList)
    router.patch(RESOURCES.LIST, modifyList)
    router.delete(RESOURCES.LIST, deleteList)
    
    return router;


    async function fetchUserLists(req, res) {
        const { id } = req.user
        const list = await listServices.getUsersList(id)
        return createResponseObject(res, list, HTTP_CODES.OK)
    }

    /**
     * Looks up a list and sends its details and games.
     *
     * @param {Request} req - Request containing params.id.
     * @param {Response} res - Express response used to send the result.
     * @returns {void} Does not return a value or a promise.
     */
    async function fetchUserListById(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER.PARAM);

        const { id } = req.params

        const list = await listServices.getUserListById(id)
        return createResponseObject(res, list, HTTP_CODES.OK)
    }

    /**
     * Creates a list for the authenticated user and sends a confirmation.
     *
     * @param {Request} req - Request containing user.id, body.name and body.description.
     * @param {Response} res - Express response used to send the result.
     * @returns {void} Does not return a value or a promise.
     */
    async function createList(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER.BODY);

        const { name, description } = req.body
        const userId = req.user.id;

        const newList = await listServices.newUserList(userId, name, description)
        return createResponseObject(res, newList, HTTP_CODES.OK);
    }

    /**
     * Updates a list for the authenticated user and sends a confirmation.
     *
     * @param {Request} req - Request containing params.id, user.id, body.name and body.description.
     * @param {Response} res - Express response used to send the result.
     * @returns {void} Does not return a value or a promise.
     */
    async function modifyList(req, res) {
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER.PARAM);
        validateHeaderMethodParams(listObjectMethodInfo, req, HEADER.BODY);

        const { id } = req.params
        const { name, description } = req.body
        const userId = req.user.id;

        const updatedObj = await listServices.updateUserListById(userId, id, name, description)
        return createResponseObject(res, updatedObj, HTTP_CODES.OK);
    }

    /**
     * Deletes a list for the supplied owner and sends a confirmation.
     *
     * @param {Request} req - Request containing params.id and body.id as the owner ID.
     * @param {Response} res - Express response used to send the result.
     * @returns {void} Does not return a value or a promise.
     */
    async function deleteList(req, res) {
        const { status, prop } = validateHeaderMethodParams(listObjectMethodInfo, req, HEADER.PARAM);
        if (!status) return createErrorObject(res, HTTP_CODES.BAD_REQUEST, `Missing query field: ${prop}`);

        const { id } = req.params
        const userId = req.user.id;

        await listServices.removeUserListById(userId, id)
        return createResponseObject(res, {}, 201);
    }

    function addGameToList(req, res) {

    }

    function removeGameFromList(req, res) {

    }
}