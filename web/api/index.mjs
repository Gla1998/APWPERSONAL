import { Router } from 'express';
import createListsRouter from './gamer-lists-web-api.mjs';
import createUsersRouter from './gamer-user-web-api.mjs';
import createGamesRouter from './gamer-rawg-api.mjs';

/**
 * Mounts the JSON routes relative to the API's base path.
 * @param {{lists: object, users: object, games: object}} services - Services injected into the API routes.
 * @returns {import('express').Router} Router for the JSON API.
 */
export default function createApiRouter({ lists, users, games }) {
    const router = Router();

    router.use('/lists', createListsRouter(lists, users));
    router.use('/users', createUsersRouter(users));
    router.use('/games', createGamesRouter(games));

    return router;
}
