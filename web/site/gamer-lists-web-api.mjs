import express from 'express';
import { createAuthenticationMiddleWareFunc, simualteAuthenticationMiddleware } from "../../middleware/middlewares.mjs";

const RESOURCES = {
    LISTS: '/',
    CREATE_LIST: '/create',
    EDIT_LIST: '/edit',
    LIST_CREATOR: '/create-list',
    LIST_DELETER: '/delete-list',
    LIST_EDITOR: '/edit-list',
    LIST_ADD_GAME: '/:id/add',
    LIST_REMOVE_GAME: '/:id/games/:gameId/remove',
}

/**
 * Creates the resource router.
 * @param {Object} listServices - List service functions.
 * @param {Object} usersServices - User service functions.
 * @returns {Router} Configured router.
 */
export default function (listServices, usersServices) {

    const authMiddleware = createAuthenticationMiddleWareFunc(usersServices);

    const router = express.Router();
    router.use(express.urlencoded());
    router.use(simualteAuthenticationMiddleware());
    router.use(RESOURCES.LISTS, authMiddleware);
    router.get(RESOURCES.LISTS, handleGetUserLists);
    router.post(RESOURCES.LIST_CREATOR, handlePostCreateUserList);
    router.post(RESOURCES.LIST_EDITOR, handlePostUpdateUserList);
    router.get(RESOURCES.CREATE_LIST, handleCreateUserList);
    router.get(RESOURCES.LIST_DELETER, handleRemoveUserList);
    router.get(RESOURCES.EDIT_LIST, handleEditUserList);
    router.post(RESOURCES.LIST_ADD_GAME, handlePostAddGameToList);
    router.post(RESOURCES.LIST_REMOVE_GAME, handlePostRemoveGameToList);

    return router;

    async function handleGetUserLists(req, res) {
        const lists = await listServices.getUsersList(req.user.id);
        try {
            res.render('lists', { layout: "layouts/main", user: req.user, lists: lists ?? [] });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }
    async function handleRemoveUserList(req, res) {
        const { id } = req.query;
        await listServices.removeUserListById(req.user.id, id)
        const lists = await listServices.getUsersList(req.user.id);
        try {
            res.render('lists', { layout: "layouts/main", user: req.user, lists: lists });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handleCreateUserList(req, res) {
        try {
            res.render('list-form', { layout: "layouts/main", action: '/create-list', user: req.user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handleEditUserList(req, res) {
        const { id } = req.query;
        const list = await listServices.getUserListById(req.user.id, id);
        try {
            res.render('list-form', { layout: "layouts/main", action: '/edit-list', user: req.user, list: list });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handlePostCreateUserList(req, res) {
        const { name, description } = req.body;
        await listServices.createUserList(req.user.id, name, description)
        const lists = await listServices.getUsersList(req.user.id);
        try {
            res.render('lists', { layout: "layouts/main", user: req.user, lists: lists });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handlePostUpdateUserList(req, res) {
        const { name, description, id } = req.body;
        await listServices.updateUserList(req.user.id, id, name, description)
        const lists = await listServices.getUsersList(req.user.id);
        try {
            res.render('lists', { layout: "layouts/main", user: req.user, lists: lists });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handlePostAddGameToList(req, res) {
        const { id } = req.params;
        const { gameId } = req.query;
        await listServices.addGameToUserList(req.user.id, id, Number(gameId));
        res.redirect(303, '/lists');
    }

    async function handlePostRemoveGameToList(req, res) {
        const { id, gameId } = req.params;

        await listServices.removeGameFromUserList(req.user.id, id, Number(gameId));
        res.redirect(303, '/lists');
    }

}
