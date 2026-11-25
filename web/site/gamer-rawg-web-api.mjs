import express from 'express';
import { createAuthenticationMiddleWareFunc, simualteAuthenticationMiddleware } from "../../middleware/middlewares.mjs";

const RESOURCES = {
    GAMES: '/',
    SEARCH_GAME: '/search',
}

/**
 * Creates the resource router.
 * @param {Object} listServices - List service functions.
 * @param {Object} usersServices - User service functions.
 * @returns {Router} Configured router.
 */
export default function (gamesServices, usersServices) {

    const authMiddleware = createAuthenticationMiddleWareFunc(usersServices);

    const router = express.Router();
    router.use(express.urlencoded());
    router.use(simualteAuthenticationMiddleware());
    router.use(RESOURCES.LISTS, authMiddleware);
    router.get(RESOURCES.GAMES, handleGetRawgSearchPage);
    router.get(RESOURCES.SEARCH_GAME, handleGetRawgGames);

    return router;

    async function handleGetRawgSearchPage(req, res) {
        const platforms = await gamesServices.fetchRawgAllPlatforms();
        const genres = await gamesServices.fetchRawgAllGenres();

        try {
            res.render('game-search', { layout: "layouts/main", action: "/games/search", genres, platforms, user: req.user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

    async function handleGetRawgGames(req, res) {
        const { search, genres, platforms, page, pageSize } = req.query;

        const games = await gamesServices.fetchRawgGameWithFilters(search, genres, platforms, page, pageSize);

        const cachedPlatforms = await gamesServices.fetchRawgAllPlatforms();
        const cachedGenres = await gamesServices.fetchRawgAllGenres();
        try {
            res.render('game-search', { layout: "layouts/main", games: games, genres: cachedGenres, platforms: cachedPlatforms, user: req.user });
        } catch (err) {
            res.status(500).render('error', { message: 'Error loading home page', status: 500 });
        }
    }

}
