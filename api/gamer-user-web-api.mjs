import express from "express"
import { createResponseObject, HEADER_FIELDS, HTTP_CODES, validateHeaderMethodParams, validateIfAllFieldsArePresent, validateIfObjectFieldsAreValid } from "../utils/utils.mjs";
import { createAuthenticationMiddleWareFunc } from "../middleware/middlewares.mjs";
import errors from "../errors/errors.mjs";

const userPossibleFields = ["id", "username", "token"];

const userObjectMethodInfo = {
    GET: { params: ["id"], body: [] },
    POST: { params: [], body: ["username"] },
    PUT: { params: ["id"], body: ["username"] },
    PATCH: { params: ["id"], body: ["username"] },
    DELETE: { params: ["id"], body: [] }
};


const RESOURCES = {
    USERS: '/',
    USER: '/:id',
}

/**
 * Creates the resource router.
 * @param {Object} usersServices - User service functions.
 * @returns {Router} Configured router.
 */
export default function (usersServices) {

    const authMiddleware = createAuthenticationMiddleWareFunc(usersServices);

    const router = express.Router();
    router.use(express.json());
    router.post(RESOURCES.USERS, createUser);
    router.get(RESOURCES.USER, authMiddleware, getUserById);
    router.put(RESOURCES.USER, authMiddleware, modifyUser);
    router.patch(RESOURCES.USER, authMiddleware, patchUser);
    router.delete(RESOURCES.USER, authMiddleware, removeUser);

    return router;

    /**
     * Creates a user and sends the created user in the standard response format.
     *
     * @param {Request} req - Request containing body.username.
     * @param {Response} res - Express response used to send the result.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function createUser(req, res) {
        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER_FIELDS.BODY);
        const { username } = req.body
        const token = crypto.randomUUID()

        const user = await usersServices.saveUser(username, token);
        return createResponseObject(res, user);
    }

    /**
     * Updates a user's username and token.
     * @param {Request} req - Request containing params.id, body.username and body.token.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function modifyUser(req, res) {

        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER_FIELDS.PARAM);
        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER_FIELDS.BODY);

        validateIfObjectFieldsAreValid(req.body, userPossibleFields);

        const { id } = req.params
        const { username, token } = req.body

        const authenticatedUserId = req.user.id

        if (id != authenticatedUserId) throw errors.FORBIDDEN("The user is not authenticated to modify this list")

        const user = await usersServices.updateUser(Number(id), username, token);
        return createResponseObject(res, user);
    }

    /**
     * Updates supplied user fields and sends the result.
     * @param {Request} req - Incoming request.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function patchUser(req, res) {

        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER_FIELDS.PARAM);
        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER_FIELDS.BODY);

        validateIfObjectFieldsAreValid(req.body, userPossibleFields);

        const { id } = req.params
        const { username, token } = req.body
        const authenticatedUserId = req.user.id

        if (id != authenticatedUserId) throw errors.FORBIDDEN("The user is not authenticated to modify this list")

        const user = await usersServices.partialUpdateUser(Number(id), username, token);
        return createResponseObject(res, user);
    }

    /**
     * Deletes the requested user and sends a confirmation with status 201.
     *
     * @param {Request} req - Request containing params.id.
     * @param {Response} res - Express response used to send the result.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function removeUser(req, res) {
        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER_FIELDS.PARAM);

        const { id } = req.params

        const authenticatedUserId = req.user.id

        if (id != authenticatedUserId) throw errors.FORBIDDEN("The user is not authenticated to modify this list")

        await usersServices.deleteUser(Number(id));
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
        validateHeaderMethodParams(userObjectMethodInfo, req, HEADER_FIELDS.PARAM);
        const { id } = req.params

        const authenticatedUserId = req.user.id

        if (id != authenticatedUserId) throw errors.FORBIDDEN("The user is not authenticated to modify this list")

        const user = await usersServices.fetchUser(Number(id));
        return createResponseObject(res, user);
    }
}
