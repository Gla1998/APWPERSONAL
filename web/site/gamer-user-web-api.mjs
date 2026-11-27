import express from "express"
import { createAuthenticationMiddleWareFunc } from "../../middleware/middlewares.mjs";

const RESOURCES = {
    USERS: '/',
    EDIT_USER: '/edit',
    USER_EDITOR: '/edit-user',
    USER_CREATOR: '/create-user',
}

/**
 * Creates the resource router.
 * @param {Object} usersServices - User service functions.
 * @returns {Router} Configured router.
 */
export default function (usersServices) {

    const authMiddleware = createAuthenticationMiddleWareFunc(usersServices);

    const router = express.Router();
    router.use(express.urlencoded({ extended: false }));
    router.use(RESOURCES.USERS, authMiddleware);
    router.get(RESOURCES.USERS, handleGetUserInformation);
    router.get(RESOURCES.EDIT_USER, handleGetUserUpdateInformation);
    router.get(RESOURCES.USER_EDITOR, handlePostUserUpdate);
    router.post(RESOURCES.USER_CREATOR, handlePostUserCreate);
    return router;


    async function handleGetUserInformation(req, res) {

        const user = await usersServices.fetchUser(req.user.id)
        try {
            res.render('user', { layout: "layouts/main", user: user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handleGetUserUpdateInformation(req, res) {

        const user = await usersServices.fetchUser(req.user.id)
        try {
            res.render('user-form', { layout: "layouts/main", action: '/edit-user', user: user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handlePostUserUpdate(req, res) {
        const { username } = req.body;

        await usersServices.partialUpdateUser(req.user.id, username);
        const user = await usersServices.fetchUser(req.user.id)

        try {
            res.render('user', { layout: "layouts/main", user: user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handlePostUserCreate(req, res) {
        
        const { username } = req.body
        const token = crypto.randomUUID()

        const user = await usersServices.saveUser(username, token);

        try {
            res.render('user', { layout: "layouts/main", user: user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

}
