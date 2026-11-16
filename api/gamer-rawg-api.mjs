import express from "express";
import { createResponseObject, HEADER_FIELDS, validateHeaderMethodParams, validateIfObjectFieldsAreValid } from "../utils/utils.mjs";


const rawgGameObjectMethodInfo = {
    GET: { params: ["id"], body: [] },
}

const gamesPossibleFields = ["search",
    "genres",
    "platforms",
    "page",
    "pageSize"
]

const RESOURCES = {
    GAMES: '/',
    GAME: '/:id',
}

/**
 * Creates the resource router.
 * @param {Object} gamesService - Game service functions.
 * @returns {Router} Configured router.
 */
export default function (gamesService) {
    const router = express.Router();
    router.use(express.json());
    router.get(RESOURCES.GAMES, fetchRawgGamesApi)
    router.get(RESOURCES.GAME, fetchGameById)

    return router;


    /**
     * Sends games matching the request filters.
     * @param {Request} req - Incoming request.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function fetchRawgGamesApi(req, res) {
        validateIfObjectFieldsAreValid(req.query, gamesPossibleFields)
        
        const games = await gamesService.fetchRawgGameWithFilters(
            req.query.search ?? "",
            req.query.genres ?? "",
            req.query.platforms ?? "",
            req.query.page ?? "",
            req.query.pageSize ?? "",
        )
        
        return createResponseObject(res, games);
    }

    /**
     * Sends a game retrieved through the games service.
     * @param {Request} req - Request containing params.id.
     * @param {Response} res - Response to send.
     * @returns {Promise<void>} Resolves after sending the response.
     */
    async function fetchGameById(req, res) {
        validateHeaderMethodParams(rawgGameObjectMethodInfo, req, HEADER_FIELDS.PARAM)
        console.log("request started")
        const { id } = req.params;

        const game = await gamesService.fetchRawgGameById(Number(id));

        return createResponseObject(res, game);
    }
}


