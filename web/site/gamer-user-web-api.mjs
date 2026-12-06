import express from "express"
import { createAuthenticationMiddleWareFunc, cookiesAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { HTTP_CODES, HEADER_FIELDS, validateHeaderMethodParams } from "../utils/utils.mjs";
import { handleRequest } from "./gamer-rawg-web-api.mjs";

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
    router.post(RESOURCES.USER_CREATOR, handleRequest(handlePostUserCreate));
    router.use(RESOURCES.USERS, cookiesAuthenticationMiddleware(), authMiddleware);
    router.get(RESOURCES.USERS, handleRequest(handleGetUserInformation));
    router.get(RESOURCES.EDIT_USER, handleRequest(handleGetUserUpdateInformation));
    router.post(RESOURCES.USER_EDITOR, handleRequest(handlePostUserUpdate));
    router.post(RESOURCES.USER_DELETER, handleRequest(handlePostUserDelete));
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
        console.log("username", username);
        await usersServices.partialUpdateUser(req.user.id, typeof username === 'string' ? username.trim() : username);

        res.redirect(HTTP_CODES.FOUND, '/users');
    }

    async function handlePostUserCreate(req, res) {
        validateHeaderMethodParams(usernameRequest, req, HEADER_FIELDS.BODY);
        const { username } = req.body;
        const token = crypto.randomUUID();

        await usersServices.saveUser(typeof username === 'string' ? username.trim() : username, token);

        res.set('Cache-Control', 'no-store').render('register', { layout: 'layouts/main', newToken: token });
    }

    async function handlePostUserDelete(req, res) {
        await usersServices.deleteUser(req.user.id);
        res.render('user', { layout: 'layouts/main', accountDeleted: true });
    }

}
