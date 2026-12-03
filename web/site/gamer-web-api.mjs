import express from 'express';
import { createAuthenticationMiddleWareFunc, simualteAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { handleRequest } from './gamer-rawg-web-api.mjs';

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
    router.get(RESOURCES.BASE, authMiddleware, handleRequest(handleGetHome));
    router.get(RESOURCES.REGISTER, handleRequest(handleGetRegister));


    return router;

    async function handleGetHome(req, res) {
        res.render('home', { layout: "layouts/main", user: req.user });
    }

    async function handleGetRegister(req, res) {
        res.render('register', { layout: "layouts/main" });
    }
}
