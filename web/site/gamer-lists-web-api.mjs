import express from 'express';
import { createAuthenticationMiddleWareFunc, simualteAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { HTTP_CODES, HEADER_FIELDS, validateHeaderMethodParams } from "../utils/utils.mjs";

const createListFields = ["name", "description"];
const editListFields = ["id", ...createListFields];

const listParams = { POST: { params: ["id"] } };
const createListRequest = { POST: { body: createListFields } };
const editListRequest = { POST: { body: editListFields } };
const removeGameRequest = { POST: { params: ["id", "gameId"] } };


const RESOURCES = {
    LISTS: '/',
    CREATE_LIST: '/create',
    EDIT_LIST: '/:id/edit',
    LIST_CREATOR: '/create-list',
    LIST_DELETER: '/:id/remove',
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
    router.post(RESOURCES.LIST_DELETER, handleRemoveUserList);
    router.post(RESOURCES.EDIT_LIST, handleEditUserList);
    router.post(RESOURCES.LIST_ADD_GAME, handlePostAddGameToList);
    router.post(RESOURCES.LIST_REMOVE_GAME, handlePostRemoveGameToList);

    return router;

    async function handleGetUserLists(req, res) {
        const lists = await listServices.getUsersList(req.user.id);
        try {
            res.render('lists', { layout: "layouts/main", user: req.user, lists: lists ?? [] });
        } catch (err) {
            res.status(HTTP_CODES.INTERNAL_SERVER_ERROR).render('error', { message: 'Error loading home page', status: HTTP_CODES.INTERNAL_SERVER_ERROR });
        }
    }
    async function handleRemoveUserList(req, res) {
        validateHeaderMethodParams(listParams, req, HEADER_FIELDS.PARAM);
        const { id } = req.params;
        await listServices.removeUserListById(req.user.id, id)
        res.redirect(HTTP_CODES.SEE_OTHER, '/lists');
    }

    async function handleCreateUserList(req, res) {
        try {
            res.render('list-form', { layout: "layouts/main", action: '/lists/create-list', user: req.user });
        } catch (err) {
            res.status(HTTP_CODES.INTERNAL_SERVER_ERROR).render('error', { message: 'Error loading home page', status: HTTP_CODES.INTERNAL_SERVER_ERROR });
        }
    }

    async function handleEditUserList(req, res) {
        validateHeaderMethodParams(listParams, req, HEADER_FIELDS.PARAM);
        const { id } = req.params;
        const list = await listServices.getUserListById(req.user.id, id);
        try {
            res.render('list-form', { layout: "layouts/main", action: '/lists/edit-list', user: req.user, list: list });
        } catch (err) {
            res.status(HTTP_CODES.INTERNAL_SERVER_ERROR).render('error', { message: 'Error loading home page', status: HTTP_CODES.INTERNAL_SERVER_ERROR });
        }
    }

    async function handlePostCreateUserList(req, res) {
        validateHeaderMethodParams(createListRequest, req, HEADER_FIELDS.BODY);
        const { name, description } = req.body;
        await listServices.createUserList(req.user.id, name, description)
        res.redirect(HTTP_CODES.SEE_OTHER, '/lists');
    }

    async function handlePostUpdateUserList(req, res) {
        validateHeaderMethodParams(editListRequest, req, HEADER_FIELDS.BODY);
        const { name, description, id } = req.body;
        await listServices.updateUserList(req.user.id, id, name, description)
        res.redirect(HTTP_CODES.SEE_OTHER, '/lists');
    }

    async function handlePostAddGameToList(req, res) {
        validateHeaderMethodParams(listParams, req, HEADER_FIELDS.PARAM);
        const { id } = req.params;
        const { gameId } = req.query;
        await listServices.addGameToUserList(req.user.id, id, Number(gameId));
        res.redirect(HTTP_CODES.SEE_OTHER, '/lists');
    }

    async function handlePostRemoveGameToList(req, res) {
        validateHeaderMethodParams(removeGameRequest, req, HEADER_FIELDS.PARAM);
        const { id, gameId } = req.params;
        await listServices.removeGameFromUserList(req.user.id, id, Number(gameId));
        res.redirect(HTTP_CODES.SEE_OTHER, '/lists');
    }

}
