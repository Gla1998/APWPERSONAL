import express from "express"
import { createAuthenticationMiddleWareFunc } from "../../middleware/middlewares.mjs";
import { ERROR_CODES } from "../errors/errors.mjs";
import { HTTP_CODES, HEADER_FIELDS, validateHeaderMethodParams } from "../utils/utils.mjs";

const usernameRequest = { POST: { body: ["username"] } };

const RESOURCES = {
    USERS: '/',
    EDIT_USER: '/edit',
    USER_EDITOR: '/edit-user',
    USER_CREATOR: '/create-user',
    USER_DELETER: '/delete-user',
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
    router.use(RESOURCES.USERS, authMiddleware);
    router.get(RESOURCES.USERS, handleGetUserInformation);
    router.get(RESOURCES.EDIT_USER, handleGetUserUpdateInformation);
    router.post(RESOURCES.USER_EDITOR, handlePostUserUpdate);
    router.post(RESOURCES.USER_CREATOR, handlePostUserCreate);
    router.post(RESOURCES.USER_DELETER, handlePostUserDelete);
    return router;


    async function handleGetUserInformation(req, res) {
        const { username } = await usersServices.fetchUser(req.user.id);
        res.render('user', { layout: 'layouts/main', user: { ...req.user, username } });
    }

    async function handleGetUserUpdateInformation(req, res) {
        const { username } = await usersServices.fetchUser(req.user.id);
        res.render('user-form', { layout: 'layouts/main', user: req.user, username });
    }

    async function handlePostUserUpdate(req, res) {
        validateHeaderMethodParams(usernameRequest, req, HEADER_FIELDS.BODY);
        try {
            const username = req.body?.username;
            await usersServices.partialUpdateUser(req.user.id, typeof username === 'string' ? username.trim() : username);
        } catch (err) {
            if (err.code !== ERROR_CODES.INVALID_PARAMETER_CODE) throw err;
            return res.status(HTTP_CODES.BAD_REQUEST).render('user-form', {
                layout: 'layouts/main',
                user: req.user,
                username,
                usernameError: err.description
            });
        }
        res.redirect(HTTP_CODES.SEE_OTHER, '/users');
    }

    async function handlePostUserCreate(req, res) {
        validateHeaderMethodParams(usernameRequest, req, HEADER_FIELDS.BODY);
        const { username } = req.body;
        const token = crypto.randomUUID()

        await usersServices.saveUser(username, token);

        res.redirect(HTTP_CODES.SEE_OTHER, '/users');
    }

    async function handlePostUserDelete(req, res) {
        await usersServices.deleteUser(req.user.id);
        res.render('user', { layout: 'layouts/main', accountDeleted: true });
    }

}
