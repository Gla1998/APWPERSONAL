import { Router } from 'express';
import createListsRouter from './gamer-lists-web-api.mjs';
import createUsersRouter from './gamer-user-web-api.mjs';
import createGamesRouter from './gamer-rawg-api.mjs';

export default function createApiRouter({ lists, users, games }) {
    const router = Router();

    router.use('/lists', createListsRouter(lists, users));
    router.use('/users', createUsersRouter(users));
    router.use('/games', createGamesRouter(games));

    return router;
}
