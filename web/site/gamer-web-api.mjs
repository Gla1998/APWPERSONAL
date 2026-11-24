import express from 'express';
import { createAuthenticationMiddleWareFunc, simualteAuthenticationMiddleware } from "../../middleware/middlewares.mjs";

const RESOURCES = {
    LISTS: '/',
    LIST: '/:id',
    CREATE_LIST: '/lists/create',
    EDIT_LIST: '/lists/edit',
    LIST_CREATOR: '/create-list',
    LIST_DELETER: '/delete-list',
    LIST_EDITOR: '/edit-list',
    LIST_GAME: '/:id/game/:game_id',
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
    router.use('/', authMiddleware);
    router.get('/', handleGetHome);

    return router;

    async function handleGetHome(req, res) {
        try {
            res.render('home', { layout: "layouts/main", user: req.user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }
}
