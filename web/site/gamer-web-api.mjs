import express from 'express';
import { createAuthenticationMiddleWareFunc, cookiesAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { ERROR_CODES } from '../errors/errors.mjs';
import { HEADER_FIELDS, HTTP_CODES, validateHeaderMethodParams } from '../utils/utils.mjs';
import { handleRequest } from './gamer-rawg-web-api.mjs';
import { clearAuthenticationCookies, setAuthenticationCookies } from '../auth/auth.mjs';

const loginRequest = { POST: { body: ["username", "token"] } };
const registerRequest = { POST: { body: ["username"] } };

const RESOURCES = {
    BASE: '/',
    REGISTER: '/register',
    LOGIN: '/login',
    LOGOUT: '/logout',
}

/**
 * Creates the resource router.
 * @param {Object} listServices - List service functions.
 * @param {Object} usersServices - User service functions.
 * @returns {Router} Configured router.
 */
export default function (usersServices) {

    ;
    const authMiddleware = createAuthenticationMiddleWareFunc(usersServices);
    const router = express.Router();

    router.use(express.urlencoded());
    router.get(RESOURCES.REGISTER, handleRequest(handleGetRegister));
    router.get(RESOURCES.LOGIN, handleRequest(handleGetLogin));
    router.post(RESOURCES.LOGIN, handlePostLogin);
    router.post(RESOURCES.LOGOUT, handlePostLogout);
    router.get(RESOURCES.BASE, cookiesAuthenticationMiddleware(), optionalAuthentication, handleRequest(handleGetHome));


    return router;

    async function optionalAuthentication(req, res, next) {

        if (!req.headers.authorization) return next();

        try {
            await authMiddleware(req, res, next);
        } catch (err) {
            clearAuthenticationCookies(res);
            next();
        }
    }

    function handlePostLogout(req, res) {
        clearAuthenticationCookies(res);
        res.redirect(HTTP_CODES.FOUND, RESOURCES.LOGIN);
    }

    async function handleGetHome(req, res) {
        console.log("home");
        res.render('home', { layout: "layouts/main", user: req.user });
    }

    async function handleGetRegister(req, res) {
        res.render('register', { layout: "layouts/main", user: req.user });
    }

    async function handleGetLogin(req, res) {
        res.render('login', { layout: "layouts/main", user: req.user });
    }

    async function handlePostLogin(req, res) {
        validateHeaderMethodParams(loginRequest, req, HEADER_FIELDS.BODY);

        const { username, token } = req.body;

        const user = await usersServices.fetchUserIdByToken(token);

        if (!user || user.username !== username) {
            return res.status(HTTP_CODES.UNATHORIZED)
                .render('login', {
                    layout: 'layouts/main',
                    username,
                    loginError: 'The username or token is incorrect.'
                });
        }

        await setAuthenticationCookies(req, res, user);

        res.redirect('/');
    }
}
