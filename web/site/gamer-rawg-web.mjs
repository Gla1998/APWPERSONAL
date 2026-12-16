import express from 'express';
import { createAuthenticationMiddleWareFunc, cookiesAuthenticationMiddleware } from "../../middleware/middlewares.mjs";
import { HTTP_CODES, validateIfAllFieldsArePresent } from "../utils/utils.mjs";
import { ERROR_CODES } from '../errors/errors.mjs';

const RESOURCES = {
    GAMES: '/',
    GAME: '/:id',
    SEARCH_GAME: '/search',
    LIST_GAMES: '/list/:id',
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
    router.use(cookiesAuthenticationMiddleware());
    router.use(RESOURCES.GAMES, authMiddleware);
    router.get(RESOURCES.GAMES, handleGetRawgSearchPage);
    router.get(RESOURCES.SEARCH_GAME, handleGetRawgGames, handleSearchError);
    router.get(RESOURCES.LIST_GAMES, handleGetRawgGames);
    router.get(RESOURCES.GAME, handleGetGameDetails);

    return router;

    async function handleGetGameDetails(req, res) {
        validateIfAllFieldsArePresent(req.params, ["id"]);
        const game = await gamesServices.fetchRawgGameById(Number(req.params.id));
        const description = game.description_raw || game.description;

        const website = game.website;
        const screenshots = game.short_screenshots?.filter(({ image }) => image !== game.background_image);
        const tags = game.tags?.filter(({ language }) => !language || language === 'eng').slice(0, 12);

        res.render('game-details', { layout: 'layouts/main', game, description, website, screenshots, tags, user: req.user });
    }

    async function handleGetRawgSearchPage(req, res) {
        const platforms = await gamesServices.fetchRawgAllPlatforms();
        const genres = await gamesServices.fetchRawgAllGenres();

        res.render('game-page', {
            layout: "layouts/main",
            action: "/games/search",
            showDetails: true,
            genres,
            platforms,
            currPage: 1,
            user: req.user
        });
    }

    async function handleGetRawgGames(req, res) {
        const { search, genres, platforms, page, pageSize } = req.query;

        const { next, previous, results } = await gamesServices.fetchRawgGameWithFilters(search, genres, platforms, page, pageSize);

        const cachedPlatforms = await gamesServices.fetchRawgAllPlatforms();
        const cachedGenres = await gamesServices.fetchRawgAllGenres();

        const currPage = Number(page ?? 1);
        const nextPage = currPage + 1;
        const prevPage = Math.max(currPage - 1, 1);

        const { id: listId } = req.params;
        const viewBody = {
            layout: "layouts/main",
            games: results,
            listId,
            showDetails: !listId,
            search,
            genres: cachedGenres,
            selectedGenres: genres,
            platforms: cachedPlatforms,
            selectedPlatforms: platforms,
            currPage: currPage,
            next: next ? nextPage : undefined,
            prev: previous ? prevPage : undefined,
            user: req.user
        }
        res.render('game-page', viewBody);
    }

    async function handleSearchError(err, req, res, next) {
        console.log(err);
        if (res.headersSent || err?.code !== ERROR_CODES.INVALID_PARAMETER_CODE) return next(err);

        const platforms = await gamesServices.fetchRawgAllPlatforms();
        const genres = await gamesServices.fetchRawgAllGenres();

        return res.status(HTTP_CODES.BAD_REQUEST)
            .render('game-page', {
                layout: "layouts/main",
                action: "/games/search",
                showDetails: true,
                genres,
                platforms,
                currPage: 1,
                user: req.user,
                searchError: err.description ?? err.message
            });

    }

}
