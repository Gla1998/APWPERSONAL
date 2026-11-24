import express from "express"
import { createResponseObject, HEADER_FIELDS, HTTP_CODES, validateHeaderMethodParams, validateIfObjectFieldsAreValid } from "../utils/utils.mjs";
import { createAuthenticationMiddleWareFunc } from "../../middleware/middlewares.mjs";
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
    router.use(express.urlencoded({ extended: false }));
    router.use('/lists', authMiddleware);
    return router;

    async function handleGetHome(req, res) {
        try {
            res.render('home', { user: req.user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }
}
