import { randomInt } from 'node:crypto'
import express from 'express';
import { sendAuthEmail } from '../auth/brevo-api.mjs';
import { createCookiesAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import errors, { ERROR_CODES } from '../errors/errors.mjs';
import { HEADER_FIELDS, HTTP_CODES, validateHeaderMethodParams } from '../utils/utils.mjs';
import { clearAuthenticationCookies, setAuthenticationCookies } from '../auth/auth.mjs';
import authState from '../../data/auth-state-mem.mjs';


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
  const authMiddleware = createAuthenticationMiddleWareFunc(usersServices);

    const router = express.Router();
    const cookiesAuthenticationMiddleware = createCookiesAuthenticationMiddleware(authState, usersServices, { optional: true })
    router.use(express.urlencoded());
    router.get(RESOURCES.REGISTER, handleGetRegister);
    router.get(RESOURCES.LOGIN, handleGetLogin);
    router.get(RESOURCES.VERIFY_LOGIN, handleGetVerifyLogin);
    router.post(RESOURCES.VERIFY_LOGIN, handlePostVerifyLogin, handleLoginError);
    router.post(RESOURCES.LOGIN, handlePostLogin, handleLoginError);
    router.post(RESOURCES.LOGOUT, handlePostLogout);
    router.get(RESOURCES.BASE, cookiesAuthenticationMiddleware, handleGetHome);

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
        const sessionId = res.cookie('sessionId')
        authState.deleteSession(sessionId)
        clearAuthenticationCookies(res);
        res.redirect(HTTP_CODES.FOUND, RESOURCES.LOGIN);
    }

    res.redirect("/");
  }

  function handleLoginError(err, req, res, next) {
    const invalidInput = err?.code === ERROR_CODES.INVALID_PARAMETER_CODE;
    const invalidCredentials =
      err?.code === ERROR_CODES.UNAUTHENTICATED_CODE ||
      err?.code === ERROR_CODES.ITEM_NOT_FOUND_CODE;
    if (res.headersSent || (!invalidInput && !invalidCredentials))
      return next(err);

    async function handleGetLogin(req, res) {
        res.render('login', { layout: "layouts/main", user: req.user });
    }

    function handleGetVerifyLogin(req, res) {
        const otpCode = req.query?.otp;
        res.render('otp', { layout: 'layouts/main', otpCode });
    }

    async function handlePostVerifyLogin(req, res) {
        const { otp } = req.body;

        if (!otp) {
            throw errors.UNAUTHENTICATED('The username or token is incorrect.');
        }

        const user = authState.consumeOtp(otp);
        if (!user) throw errors.FORBIDDEN("OTP Request expired or invalid");

        const sessionId = authState.createSession(user);

        await setAuthenticationCookies(req, res, sessionId);
        res.redirect('/');
    }

    async function handlePostLogin(req, res) {
        const { username, email } = req.body;

        let user;
        if (email) {
            user = await usersServices.fetchUserIdByEmail(email);
        }
        if (!user && username) {
            user = await usersServices.fetchUserIdByUsername(username);
        }
        if (!user) {
            throw errors.FORBIDDEN("No valid inputs");
        }
        
        const code = randomInt(0, 1_000_000);
        const otpCode = String(code).padStart(6, '0');

        let result = true;
        let path = '/login/verify';
        if (process.env.APP_ENV == 'prod') {
            result = await sendAuthEmail(user.email, otpCode);
            console.log("res", result);
        } else {
            path += `?otp=${otpCode}`;
        }

        if (result) {
            authState.createOtp(user, otpCode);
            return res.redirect(path);
        }
        res.redirect('/login');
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
