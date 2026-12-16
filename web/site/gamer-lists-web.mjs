import express from 'express';
import { createAuthenticationMiddleWareFunc, cookiesAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { HTTP_CODES, HEADER_FIELDS, validateHeaderMethodParams } from "../utils/utils.mjs";
import errors, { ERROR_CODES } from '../errors/errors.mjs';

const createListFields = ["name", "description"];
const editListFields = ["id", ...createListFields];

const listParams = {
    POST: { params: ["id"] },
    GET: { params: ["id"] }
};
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
    router.use(cookiesAuthenticationMiddleware());
    router.use(RESOURCES.LISTS, authMiddleware);
    router.get(RESOURCES.LISTS, handleGetUserLists);
    router.get(RESOURCES.CREATE_LIST, handleCreateUserList);
    router.get(RESOURCES.EDIT_LIST, handleEditUserList);
    router.get(RESOURCES.LIST_DELETER, handleConfirmListRemoval);
    router.post(RESOURCES.LIST_DELETER, handleRemoveUserList);
    router.post(RESOURCES.LIST_EDITOR, handlePostUpdateUserList, createHandleListFormError('edit-list'));
    router.post(RESOURCES.LIST_CREATOR, handlePostCreateUserList, createHandleListFormError('create-list'));
    router.post(RESOURCES.LIST_ADD_GAME, handlePostAddGameToList);
    router.get(RESOURCES.LIST_REMOVE_GAME, handleConfirmGameRemoval);
    router.post(RESOURCES.LIST_REMOVE_GAME, handlePostRemoveGameToList);

    return router;

    async function handleGetUserLists(req, res) {
        const lists = await listServices.getUsersList(req.user.id);
        res.render('lists', { layout: "layouts/main", user: req.user, lists: lists ?? [] });

    }
    async function handleConfirmListRemoval(req, res) {
        const { id } = req.params;
        const list = await listServices.getUserListById(req.user.id, id);

        res.render('confirm-delete', {
            layout: 'layouts/main',
            user: req.user,
            title: 'Delete list',
            message: `Permanently delete “${list.name}” and its saved games?`,
            action: `/lists/${encodeURIComponent(id)}/remove`,
            cancelUrl: '/lists'
        });
    }

    async function handleRemoveUserList(req, res) {
        validateHeaderMethodParams(listParams, req, HEADER_FIELDS.PARAM);
        const { id } = req.params;
        await listServices.removeUserListById(req.user.id, id)
        res.redirect(HTTP_CODES.FOUND, '/lists');
    }

    async function handleCreateUserList(req, res) {
        res.render('list-form', { layout: "layouts/main", action: '/lists/create-list', user: req.user });
    }

    async function handleEditUserList(req, res) {
        validateHeaderMethodParams(listParams, req, HEADER_FIELDS.PARAM);
        const { id } = req.params;
        const list = await listServices.getUserListById(req.user.id, id);
        res.render('list-form', { layout: "layouts/main", action: '/lists/edit-list', user: req.user, list: list });
    }

    async function handlePostCreateUserList(req, res) {
        validateHeaderMethodParams(createListRequest, req, HEADER_FIELDS.BODY);
        const { name, description } = req.body;

        await listServices.createUserList(req.user.id, name, description)

        res.redirect(HTTP_CODES.FOUND, '/lists');
    }

    async function handlePostUpdateUserList(req, res) {
        validateHeaderMethodParams(editListRequest, req, HEADER_FIELDS.BODY);
        const { name, description, id } = req.body;
        await listServices.updateUserList(req.user.id, id, name, description)
        res.redirect(HTTP_CODES.FOUND, '/lists');
    }

    async function handlePostAddGameToList(req, res) {
        validateHeaderMethodParams(listParams, req, HEADER_FIELDS.PARAM);
        const { id } = req.params;
        const { gameId } = req.query;
        await listServices.addGameToUserList(req.user.id, id, Number(gameId));
        res.redirect(HTTP_CODES.FOUND, '/lists');
    }

    async function handleConfirmGameRemoval(req, res) {
        const { id, gameId } = req.params;
        const list = await listServices.getUserListById(req.user.id, id);
        const game = Object.values(list.games ?? {}).find(game => String(game?.id) === gameId);
        if (!game) throw errors.ITEM_NOT_FOUND_CODE('Game is missing from this list.', 'Game');

        res.render('confirm-delete', {
            layout: 'layouts/main',
            user: req.user,
            title: 'Remove game',
            message: `Remove “${game.name}” from “${list.name}”?`,
            action: `/lists/${encodeURIComponent(id)}/games/${encodeURIComponent(gameId)}/remove`,
            cancelUrl: '/lists'
        });
    }

    async function handlePostRemoveGameToList(req, res) {
        validateHeaderMethodParams(removeGameRequest, req, HEADER_FIELDS.PARAM);
        const { id, gameId } = req.params;
        await listServices.removeGameFromUserList(req.user.id, id, Number(gameId));
        res.redirect(HTTP_CODES.FOUND, '/lists');
    }

    function createHandleListFormError(formAction) {
        return function handleListCreateError(err, req, res, next) {
            if (res.headersSent || err?.code !== ERROR_CODES.INVALID_PARAMETER_CODE) return next(err);

            return res.status(HTTP_CODES.BAD_REQUEST)
                .render('list-form', {
                    layout: 'layouts/main',
                    action: `/lists/${formAction}`,
                    user: req.user,
                    list: {
                        name: req.body?.name,
                        description: req.body?.description
                    },
                    listError: err.description ?? err.message
                });
        }
    }
}
