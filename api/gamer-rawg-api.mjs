import express from "express";
import { createResponseObject, HEADER_FIELDS, HTTP_CODES, validateHeaderMethodParams, validateIfObjectFieldsAreValid } from "../utils/utils.mjs";

export const API_BASE_PATH = "https://api.rawg.io/api"

const defaultPage = 1
const defaultPageSize = 30

const API_KEY = process.env.API_KEY;

const rawgGameObjectMethodInfo = {
    GET: { params: ["id"], body: [] },
}

const gamesPossibleFields = ["search",
    "genres",
    "platforms",
    "page",
    "pageSize"
]


export default function (gamesService) {
    const router = express.Router();
    router.use(express.json());
    router.get("/", fetchRawgGamesApi)
    router.get("/:id", fetchGameById)

    return router;


    async function fetchRawgGamesApi(req, res) {
        validateIfObjectFieldsAreValid(req.query, gamesPossibleFields)
        console.log("request started")
        console.log(req.query)

        const games = await filterGamesAPI(
            req.query.search ?? "",
            req.query.genres ?? "",
            req.query.platforms ?? "",
            req.query.page ?? "",
            req.query.pageSize ?? "",
        )
        console.log("request ended")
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
        console.log(req.params);
        const { id } = req.params;

        const fullPath = `${API_BASE_PATH}/games/${id}?key=${API_KEY}`;

        console.log("fullPath", fullPath)
        const game = await fetchRawgGames(fullPath);
        return createResponseObject(res, game);
    }

    function fetchRawgGames(fullPath) {
        return fetch(fullPath)
            .then(resp => resp.json())
            .then(games => {
                if ("count" in games) { // its a collection of games
                    const gamePromises = games.results.map(game =>
                        gamesService.saveGame(mapGamesResultsToList(game))
                    )
                    return Promise.all(gamePromises);
                }
                else { // single game
                    return gamesService.saveGame(mapGamesResultsToList(games))
                }
            })
    }

    /**
     * Starts a RAWG games request using the supplied query fragments.
    *
    * @param {string} [search=""] - Search query fragment appended to the URL.
    * @param {string} [genres=""] - Genre query fragment appended to the URL.
    * @param {string} [platforms=""] - Platform query fragment appended to the URL.
     * @param {number} [page=1] - Page number to request.
     * @param {number} [pageSize=30] - Number of games per page.
     * @returns {Promise<Object[]>} The fetch promise and response are not returned.
     */
    function filterGamesAPI(search = "", genres = "", platforms = "", page = "", pageSize = "") {

        let params = [];
        if (search) params.push(`search=${search}`)
        if (genres) params.push(`genres=${genres}`)
        if (platforms) params.push(`platforms=${platforms}`)
        if (page) params.push(`page=${page ?? defaultPage}`)
        if (pageSize) params.push(`page_size=${pageSize ?? defaultPageSize}`)

        let path = `${API_BASE_PATH}/games?key=${API_KEY}`;

        if (params.length > 0) {
            path += `&${params.join("&")}`;
        }
        console.log("request", path)
        return fetchRawgGames(path)
    }



    function mapGamesResultsToList(gamesResult) {
        return {
            id: gamesResult.id,
            name: gamesResult.name,
            description: gamesResult.description,
            platforms: gamesResult.platforms,
            released: gamesResult.released,
            background_image: gamesResult.background_image,
            website: gamesResult.website,
            rating: gamesResult.rating,
        }
    }

}


