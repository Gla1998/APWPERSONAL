import express from "express"
import { RESOURCES } from "../app/gamer-server.mjs";
import { createResponseObject, HTTP_CODES, validateHeaderMethodParams, validateIfObjectFieldsAreValid } from "../utils/utils.mjs";

const userPossibleFields = ["id", "username", "token", "address"];

const userObjectMethodInfo = {
    GET: { params: ["id"], body: [] },
    POST: { params: [], body: ["username"] },
    PUT: { params: ["id"], body: ["username"] },
    PATCH: { params: ["id"], body: ["username"] },
    DELETE: { params: ["id"], body: [] }
};

const HEADER = {
    PARAM: "params",
    BODY: "body"
};


export default function (usersServices) {
    const router = express.Router();
    router.use(express.json());
    router.get(RESOURCES.USER, getUserById);
    router.post(RESOURCES.USERS, createUser);
    router.put(RESOURCES.USER, modifyUser);
    router.patch(RESOURCES.USER, modifyUser);
    router.delete(RESOURCES.USER, removeUser);

    return router;

    /**
     * Creates a user and sends the created user in the standard response format.
     *
     * @param {Request} req - Request containing body.username.
     * @param {Response} res - Express response used to send the result.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function createUser(req, res) {
        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER.BODY);
        const { username } = req.body
        const token = crypto.randomUUID()

        const user = await usersServices.saveUser(username, token);
        return createResponseObject(res, user, HTTP_CODES.OK);
    }

    /**
     * Replaces a user using the route ID and submitted username.
     *
     * @param {Request} req - Request containing params.id and body.username.
     * @param {Response} res - Express response used to send the result.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function modifyUser(req, res) {

        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER.PARAM);
        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER.BODY);

        validateIfObjectFieldsAreValid(req.body, userPossibleFields);

        const { id } = req.params
        const { username } = req.body

        const user = await usersServices.updateUser(id, { id: parseInt(id), username });
        return createResponseObject(res, user, HTTP_CODES.OK);
    }

    /**
     * Deletes the requested user and sends a confirmation with status 201.
     *
     * @param {Request} req - Request containing params.id.
     * @param {Response} res - Express response used to send the result.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function removeUser(req, res) {
        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER.PARAM);
        const { id } = req.params

        await usersServices.deleteUser(id);
        return createResponseObject(res, {}, HTTP_CODES.OK_NO_CONTENT);
    }
    /**
     * Looks up a user and sends their details or a missing-user response.
     *
     * @param {Request} req - Request containing params.id.
     * @param {Response} res - Express response used to send the result.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function getUserById(req, res) {
        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER.PARAM);
        const { id } = req.params

        const user = await usersServices.fetchUser(id);
        return createResponseObject(res, user, HTTP_CODES.OK);
    }
}



