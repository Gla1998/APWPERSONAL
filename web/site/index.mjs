import { Router } from 'express';
import { websiteErrorHandler } from '../../middleware/middlewares.mjs';
import createHomeRouter from './gamer-web.mjs';
import createListsRouter from './gamer-lists-web.mjs';
import createUsersRouter from './gamer-user-web.mjs';
import createGamesRouter from './gamer-rawg-web.mjs';

/**
 * Mounts the website routes and their HTML error handler.
 * @param {{lists: object, users: object, games: object}} services - Services injected into the website routes.
 * @returns {import('express').Router} Router for the server-rendered website.
 */
export default function createWebsiteRouter({ lists, users, games }) {
    const router = Router();

    router.use('/', createHomeRouter(users));
    router.use('/lists', createListsRouter(lists, users));
    router.use('/users', createUsersRouter(users));
    router.use('/games', createGamesRouter(games, users));
    router.use(websiteErrorHandler);

    return router;
}
