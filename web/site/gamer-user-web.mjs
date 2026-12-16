import express from "express"
import { createAuthenticationMiddleWareFunc, cookiesAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { HTTP_CODES, HEADER_FIELDS, validateHeaderMethodParams } from "../utils/utils.mjs";
import { ERROR_CODES } from "../errors/errors.mjs";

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
    router.post(RESOURCES.USER_CREATOR, handlePostUserCreate, handleRegisterError);
    router.use(RESOURCES.USERS, cookiesAuthenticationMiddleware(), authMiddleware);
    router.get(RESOURCES.USERS, handleGetUserInformation);
    router.get(RESOURCES.EDIT_USER, handleGetUserUpdateInformation);
    router.post(RESOURCES.USER_EDITOR, handlePostUserUpdate, handleEditProfileError);
    router.get(RESOURCES.USER_DELETER, handleConfirmUserDelete);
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

        const username = req.body?.username;
        await usersServices.partialUpdateUser(req.user.id, typeof username === 'string' ? username.trim() : username);

        res.redirect(HTTP_CODES.FOUND, '/users');
    }

    function handleEditProfileError(err, req, res, next) {
        if (res.headersSent || err?.code !== ERROR_CODES.INVALID_PARAMETER_CODE) return next(err);

        return res.status(HTTP_CODES.BAD_REQUEST).render('user-form', {
            layout: 'layouts/main',
            user: req.user,
            username: req.body?.username,
            usernameError: err.description ?? err.message
        });
    }

    async function handlePostUserCreate(req, res) {
        validateHeaderMethodParams(usernameRequest, req, HEADER_FIELDS.BODY);
        const { username } = req.body;
        const token = crypto.randomUUID();

        await usersServices.saveUser(typeof username === 'string' ? username.trim() : username, token);

        res.set('Cache-Control', 'no-store').render('register', { layout: 'layouts/main', newToken: token });
    }

    function handleConfirmUserDelete(req, res) {
        res.render('confirm-delete', {
            layout: 'layouts/main',
            user: req.user,
            title: 'Delete User',
            message: 'Permanently delete your user account?',
            action: '/users/delete-user',
            cancelUrl: '/users'
        });
    }

    async function handlePostUserDelete(req, res) {
        await usersServices.deleteUser(req.user.id);
        res.render('user', { layout: 'layouts/main', accountDeleted: true });
    }

    function handleRegisterError(err, req, res, next) {
        if (res.headersSent || err?.code !== ERROR_CODES.INVALID_PARAMETER_CODE) return next(err);

        return res.status(HTTP_CODES.BAD_REQUEST).render('register', {
            layout: 'layouts/main',
            username: req.body?.username,
            usernameError: err.description ?? err.message
        });
    }

}
