import express from 'express';
import { createAuthenticationMiddleWareFunc, simualteAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { createResponseObject, HEADER_FIELDS, HTTP_CODES, validateHeaderMethodParams, validateIfObjectFieldsAreValid } from "../utils/utils.mjs";

const listObjectMethodInfo = {
    GET: { params: ["id"], body: [] },
    POST: { params: [], body: ["name", "description"] },
    PUT: { params: ["id"], body: ["name", "description"] },
    PATCH: { params: ["id"], body: ["name", "description"] },
    DELETE: { params: ["id"], body: [] }
}

const listGameObjectMethodInfo = {
    PUT: { params: ["id", "game_id"], body: [] },
    DELETE: { params: ["id", "game_id"], body: [] }
}

const listPossibleFields = ["id", "name", "description"];

const RESOURCES = {
    LISTS: '/',
    LIST: '/:id',
    CREATE_LIST: '/lists/create',
    EDIT_LIST: '/lists/edit',
    LIST_CREATOR: '/list-creator',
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
export default function (listServices, usersServices) {

    const authMiddleware = createAuthenticationMiddleWareFunc(usersServices);

    const router = express.Router();
    router.use(express.urlencoded());
    router.use(simualteAuthenticationMiddleware());
    router.use('/', authMiddleware);
    router.get('/', handleGetHome);
    router.get('/lists', handleGetUserLists);
    router.post(RESOURCES.LIST_CREATOR, handlePostCreateUserList);
    router.get(RESOURCES.CREATE_LIST, handleCreateUserList);
    router.get(RESOURCES.LIST_DELETER, handleRemoveUserList);
    router.get(RESOURCES.EDIT_LIST, handleEditUserList);

    return router;

    async function handleGetHome(req, res) {
        try {
            res.render('home', { user: req.user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handleGetUserLists(req, res) {
        const lists = await listServices.getUsersList(req.user.id);
        try {
            res.render('lists', { user: req.user, lists: lists });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handleCreateUserList(req, res) {
        try {
            res.render('list-form', { user: req.user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handleRemoveUserList(req, res) {
        const { id } = req.query;
        await listServices.removeUserListById(req.user.id, id)
        const lists = await listServices.getUsersList(req.user.id);
        try {
            res.render('lists', { user: req.user, lists: lists });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handleEditUserList(req, res) {
        const { id } = req.query;
        const list = await listServices.getUserListById(req.user.id, id);
        try {
            res.render('list-form', { user: req.user, list: list });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handlePostCreateUserList(req, res) {
        const { name, description } = req.body;
        await listServices.createUserList(req.user.id, name, description)
        const lists = await listServices.getUsersList(req.user.id);
        try {
            res.render('lists', { user: req.user, lists: lists });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

}
