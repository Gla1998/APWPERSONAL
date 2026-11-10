import express from "express";
import { createResponseObject, HTTP_CODES } from "../utils/utils.mjs";

export const API_BASE_PATH = "https://api.rawg.io/api"

const defaultPage = 1
const defaultPageSize = 30

const API_KEY = process.env.API_KEY;

export default function () {
    const router = express.Router();
    router.use(express.json());
    router.get("/", fetchRawgGamesApi)
    router.get("/:id", fetchGameById)

    return router;

    /**
     * Starts a RAWG request for a page of games.
     *
     * @param {number} [page=1] - Page number to request.
     * @param {number} [pageSize=30] - Number of games per page.
     * @returns {Promise<Object[]>} The fetch promise and response are not returned.
     */
    function listRawgGames(page = defaultPage, pageSize = defaultPageSize) {
        const fullPath = `${API_BASE_PATH}/games/?key=${API_KEY}&page=${page}&page_size=${pageSize}`;
        return fetchRawgGames(fullPath)
    }

    function fetchRawgGames(fullPath) {
        return fetch(fullPath).then(resp => resp.json()).then(list => mapGamesResultsToList(list))
    }

    /**
     * Starts a RAWG games request using the supplied query fragments.
     *
     * @param {string} [search=""] - Search query fragment appended to the URL.
     * @param {string} [genres=""] - Genre query fragment appended to the URL.
     * @param {string} [platforms=""] - Platform query fragment appended to the URL.
     * @returns {Promise<Object[]>} The fetch promise and response are not returned.
     */
    function filterGamesAPI(search = "", genres = "", platforms = "") {

        let params = [];
        if (search) params.push(search)
        if (genres) params.push(genres)
        if (platforms) params.push(platforms)
        console.log(search, genres, platforms);

        const path = `${API_BASE_PATH}/games/?key=${API_KEY}`;

        if (params.length > 0) {
            path += `&${params.join("&")}`;
        }
        console.log("request", path)
        return fetchRawgGames(path)
    }

    /**
     * Starts a RAWG request for an individual game.
     *
     * @param {number} gameId - RAWG game ID.
     * @returns {Promise<Object>} The fetch promise and response are not returned.
     */
    function fetchGameById(gameId) {
        const fullPath = `${API_BASE_PATH}/games/${gameId}/?key=${API_KEY}`;
        return fetch(fullPath).then(resp => resp.json()).then(gameData => filterGameProperties(gameData))
    }

    function mapGamesResultsToList(gamesList) {
        gamesList.map(g => ({
            id: g.id,
            name: g.name,
            released: g.released,
            background_image: g.background_image
        }))
    }

    function filterGameProperties(gamesResult) {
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

    async function fetchRawgGamesApi(req, res) {
        console.log("request started")

        const games = await filterGamesAPI(
            req.params.search ?? "",
            req.params.genres ?? "",
            req.params.platforms ?? ""
        )
        console.log("request ended")
        console.log(games);
        return createResponseObject(res, games, HTTP_CODES.OK);
    }
}


