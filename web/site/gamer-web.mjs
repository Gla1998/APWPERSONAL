import { randomInt } from 'node:crypto'
import express from 'express';
import { createAuthenticationMiddleWareFunc, cookiesAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import errors, { ERROR_CODES } from '../errors/errors.mjs';
import { HEADER_FIELDS, HTTP_CODES, validateHeaderMethodParams } from '../utils/utils.mjs';
import { clearAuthenticationCookies, setAuthenticationCookies } from '../auth/auth.mjs';
import { sendAuthEmail } from '../auth/brevo-api.mjs';

const loginRequest = { POST: { body: ["username", "token"] } };
const registerRequest = { POST: { body: ["username", "email"] } };

const RESOURCES = {
    BASE: '/',
    REGISTER: '/register',
    LOGIN: '/login',
    VERIFY_LOGIN: '/login/verify',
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
    router.get(RESOURCES.REGISTER, handleGetRegister);
    router.get(RESOURCES.LOGIN, handleGetLogin);
    router.get(RESOURCES.VERIFY_LOGIN, handleGetVerifyLogin);
    router.post(RESOURCES.VERIFY_LOGIN, handlePostVerifyLogin, handleLoginError);
    router.post(RESOURCES.LOGIN, handlePostLogin, handleLoginError);
    router.post(RESOURCES.LOGOUT, handlePostLogout);
    router.get(RESOURCES.BASE, cookiesAuthenticationMiddleware(), optionalAuthentication, handleGetHome);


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
        res.render('home', { layout: "layouts/main", user: req.user });
    }

    async function handleGetRegister(req, res) {
        res.render('register', { layout: "layouts/main", user: req.user });
    }

    async function handleGetLogin(req, res) {
        res.render('login', { layout: "layouts/main", user: req.user });
    }

    function handleGetVerifyLogin(req, res) {
        res.render('otp', { layout: 'layouts/main' });
    }

    async function handlePostVerifyLogin(req, res) {
        // if (!user || user.username !== username) {
        //     throw errors.UNAUTHENTICATED('The username or token is incorrect.');
        // }

        // await setAuthenticationCookies(req, res, user);
    }

    async function handlePostLogin(req, res) {
        const { username, email } = req.body;

        const user = await usersServices.fetchUserIdByEmail(email);

        if (!user) throw errors.FORBIDDEN("Email does not exist");

        const code = randomInt(0, 1_000_000);
        const otpCode = String(code).padStart(6, '0');
        const result = await sendAuthEmail(email, otpCode);
        console.log("res", result);


        res.redirect('/login/verify');
    }

    function handleLoginError(err, req, res, next) {
        const invalidInput = err?.code === ERROR_CODES.INVALID_PARAMETER_CODE;
        const invalidCredentials = err?.code === ERROR_CODES.UNAUTHENTICATED_CODE ||
            err?.code === ERROR_CODES.ITEM_NOT_FOUND_CODE;

        if (res.headersSent || (!invalidInput && !invalidCredentials)) return next(err);

        return res.status(invalidInput ? HTTP_CODES.BAD_REQUEST : HTTP_CODES.UNATHORIZED).render('login', {
            layout: 'layouts/main',
            username: req.body?.username,
            loginError: invalidInput ? 'Enter a valid username and token.' : 'The username or token is incorrect.'
        });
    }
}
