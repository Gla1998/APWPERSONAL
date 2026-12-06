import express from 'express';
import { createAuthenticationMiddleWareFunc, cookiesAuthenticationMiddleware as simulateAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { ERROR_CODES } from '../errors/errors.mjs';
import { HEADER_FIELDS, HTTP_CODES, validateHeaderMethodParams } from '../utils/utils.mjs';
import { handleRequest } from './gamer-rawg-web-api.mjs';
import { setAuthenticationCookies } from '../auth/auth.mjs';

const loginRequest = { POST: { body: ["username", "token"] } };
const registerRequest = { POST: { body: ["username"] } };

const RESOURCES = {
    BASE: '/',
    REGISTER: '/register',
    LOGIN: '/login',
}

/**
 * Creates the resource router.
 * @param {Object} listServices - List service functions.
 * @param {Object} usersServices - User service functions.
 * @returns {Router} Configured router.
 */
export default function (usersServices) {

    const authMiddleware = createAuthenticationMiddleWareFunc(usersServices);

    const router = express.Router();
    router.use(express.urlencoded());
    router.get(RESOURCES.REGISTER, handleRequest(handleGetRegister));
    router.get(RESOURCES.LOGIN, handleRequest(handleGetLogin));
    router.post(RESOURCES.LOGIN, handlePostLogin);
    router.get(RESOURCES.BASE, handleRequest(handleGetHome));


    return router;

    async function handleGetHome(req, res) {
        res.render('home', { layout: "layouts/main", user: req.user });
    }

    async function handleGetRegister(req, res) {
        res.render('register', { layout: "layouts/main" });
    }

    async function handleGetLogin(req, res) {
        res.render('login', { layout: "layouts/main" });
    }

    async function handlePostLogin(req, res) {
        validateHeaderMethodParams(loginRequest, req, HEADER_FIELDS.BODY);

        const { username, token } = req.body;

        const user = await usersServices.fetchUserIdByToken(token);

        if (!user || user.username !== username) {
            return res.status(HTTP_CODES.UNATHORIZED).render('login', {
                layout: 'layouts/main',
                username,
                loginError: 'The username or token is incorrect.'
            });
        }

        await setAuthenticationCookies(req, res, user);

        res.redirect('/');
    }
}
