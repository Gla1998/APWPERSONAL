import express from "express"
import { createCookiesAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { HTTP_CODES, HEADER_FIELDS, validateHeaderMethodParams } from "../utils/utils.mjs";
import { ERROR_CODES } from "../errors/errors.mjs";
import authState from '../../data/auth-state-mem.mjs';

const usernameRequest = { POST: { body: ["username", "email"] } };

const RESOURCES = {
  USERS: "/",
  EDIT_USER: "/edit",
  USER_EDITOR: "/edit-user",
  USER_CREATOR: "/create-user",
  USER_DELETER: "/delete-user",
};

/**
 * Creates the resource router.
 * @param {Object} usersServices - User service functions.
 * @returns {Router} Configured router.
 */
export default function (usersServices) {
  const authMiddleware = createAuthenticationMiddleWareFunc(usersServices);

    const router = express.Router();
    router.use(express.urlencoded({ extended: false }));
    router.post(RESOURCES.USER_CREATOR, handlePostUserCreate, handleRegisterError);
    router.use(RESOURCES.USERS, createCookiesAuthenticationMiddleware(authState, usersServices));
    router.get(RESOURCES.USERS, handleGetUserInformation);
    router.get(RESOURCES.EDIT_USER, handleGetUserUpdateInformation);
    router.post(RESOURCES.USER_EDITOR, handlePostUserUpdate, handleEditProfileError);
    router.get(RESOURCES.USER_DELETER, handleConfirmUserDelete);
    router.post(RESOURCES.USER_DELETER, handlePostUserDelete);
    return router;

  async function handleGetUserUpdateInformation(req, res) {
    const { username } = await usersServices.fetchUser(req.user.id);
    res.render("user-form", {
      layout: "layouts/main",
      user: req.user,
      username,
    });
  }

    async function handleGetUserInformation(req, res) {
        const user = await usersServices.fetchUser(req.user.id);
        res.render('user', { layout: 'layouts/main', user: { ...req.user, ...user } });
    }

    async function handleGetUserUpdateInformation(req, res) {
        const user = await usersServices.fetchUser(req.user.id);
        res.render('user-form', { layout: 'layouts/main', user: req.user, ...user });
    }

    res.redirect(HTTP_CODES.FOUND, "/users");
  }

        const username = req.body?.username;
        const email = req.body?.email;
        await usersServices.partialUpdateUser(req.user.id, username, email);

    return res.status(HTTP_CODES.BAD_REQUEST).render("user-form", {
      layout: "layouts/main",
      user: req.user,
      username: req.body?.username,
      usernameError: err.description ?? err.message,
    });

  async function handlePostUserCreate(req, res) {
    validateHeaderMethodParams(usernameRequest, req, HEADER_FIELDS.BODY);
    const { username } = req.body;
    const token = crypto.randomUUID();

    await usersServices.saveUser(
      typeof username === "string" ? username.trim() : username,
      token,
    );

    async function handlePostUserCreate(req, res) {
        validateHeaderMethodParams(usernameRequest, req, HEADER_FIELDS.BODY);
        const { username, email } = req.body;

        const userCreated = await usersServices.saveUser(username, email);

        res.render('register', { layout: 'layouts/main', newToken: userCreated.token });
    }

    function handleConfirmUserDelete(req, res) {
        res.render('confirm-delete', {
            layout: 'layouts/main',
            user: req.user,
            id: req.user.id,
            title: 'Delete User',
            message: 'Permanently delete your user account?',
            action: '/users/delete-user',
            cancelUrl: '/users'
        });
    }

    async function handlePostUserDelete(req, res) {
        await usersServices.deleteUser(req.user.id);
        res.render('user', { layout: 'layouts/main', accountDeleted: true });
    }

    function handleRegisterError(err, req, res, next) {
        if (res.headersSent || err?.code !== ERROR_CODES.INVALID_PARAMETER_CODE) return next(err);

        return res.status(HTTP_CODES.BAD_REQUEST).render('register', {
            layout: 'layouts/main',
            username: req.body?.username,
            usernameError: err.description ?? err.message
        });
    }

    return res.status(HTTP_CODES.BAD_REQUEST).render("register", {
      layout: "layouts/main",
      username: req.body?.username,
      usernameError: err.description ?? err.message,
    });
  }
