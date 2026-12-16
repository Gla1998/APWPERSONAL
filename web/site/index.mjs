import { Router } from 'express';
import createHomeRouter from './gamer-web-api.mjs';
import createListsRouter from './gamer-lists-web-api.mjs';
import createUsersRouter from './gamer-user-web-api.mjs';
import createGamesRouter from './gamer-rawg-web-api.mjs';

export default function createWebsiteRouter({ lists, users, games }) {
    const router = Router();

    router.use('/', createHomeRouter(users));
    router.use('/lists', createListsRouter(lists, users));
    router.use('/users', createUsersRouter(users));
    router.use('/games', createGamesRouter(games, users));

    return router;
}
