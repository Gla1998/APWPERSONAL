import express from 'express';
import { createAuthenticationMiddleWareFunc, simualteAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { HTTP_CODES } from "../utils/utils.mjs";

const RESOURCES = {
    BASE: '/',
    REGISTER: '/register',
    LOGIN: '/register',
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
    router.use(simualteAuthenticationMiddleware());
    router.use(RESOURCES.BASE, authMiddleware);
    router.get(RESOURCES.BASE, handleGetHome);
    router.get(RESOURCES.REGISTER, handleGetRegister);

    return router;

    async function handleGetHome(req, res) {
        try {
            res.render('home', { layout: "layouts/main", user: req.user });
        } catch (err) {
            res.status(HTTP_CODES.INTERNAL_SERVER_ERROR).render('error', { message: 'Error loading home page', status: HTTP_CODES.INTERNAL_SERVER_ERROR });
        }
    }

    async function handleGetRegister(req, res) {
        try {
            res.render('register', { layout: "layouts/main" });
        } catch (err) {
            res.status(HTTP_CODES.INTERNAL_SERVER_ERROR).render('error', { message: 'Error loading home page', status: HTTP_CODES.INTERNAL_SERVER_ERROR });
        }
    }
}
