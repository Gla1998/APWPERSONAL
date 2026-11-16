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

export default function (gamesService) {
    const router = express.Router();
    router.use(express.json());
    router.get(RESOURCES.GAMES, fetchRawgGamesApi)
    router.get(RESOURCES.GAME, fetchGameById)

    return router;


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
     * Starts a RAWG request for an individual game.
     *
     * @param {number} gameId - RAWG game ID.
     * @returns {Promise<Object>} The fetch promise and response are not returned.
     */
    async function fetchGameById(req, res) {
        validateHeaderMethodParams(rawgGameObjectMethodInfo, req, HEADER_FIELDS.PARAM)
        console.log("request started")
        const { id } = req.params;

        const game = await gamesService.fetchRawgGameById(Number(id));

        return createResponseObject(res, game);
    }
}


