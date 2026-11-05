import { getUserListById, getUsersList, newUserList, removeUserListById, updateUserListById } from "../services/gamer-lists-services.mjs";
import { searchGamesAPI } from "./gamer-rawg-data.mjs";
import { createErrorObject, createResponseObject, HTTP_CODES, validateHeaderMethodParams } from "../utils/utils.mjs";

const listObjectMethodInfo = {
    GET: {
        params: ["id"],
        body: []
    },
    POST: {
        params: [],
        body: ["name", "description"]
    },
    PUT: {
        params: ["id"],
        body: ["name", "description"]
    },
    PATCH: {
        params: ["id"],
        body: ["name", "description"]
    },
    DELETE: {
        params: ["id"],
        body: []
    }
}

const HEADER = {
    PARAM: "params",
    BODY: "body"
}

const listAllFields = ["id", "userId", "name", "description"];

export async function fetchUserLists(req, res) {
    const { id } = req.user

    return getUsersList(id)
        .then(list => createResponseObject(res, list, HTTP_CODES.OK))
        .catch(err => {
            console.log("Error", err);
            createErrorObject(res, HTTP_CODES.NOT_FOUND, err);
        })
}

/**
 * Looks up a list and sends its details and games.
 *
 * @param {Request} req - Request containing params.id.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export async function fetchUserListById(req, res) {
    const { status, prop } = validateHeaderMethodParams(listObjectMethodInfo, req, HEADER.PARAM);
    if (!status) return createErrorObject(res, HTTP_CODES.BAD_REQUEST, `Missing query field: ${prop}`);

    const { id } = req.params

    return getUserListById(id)
        .then(list => createResponseObject(res, list, HTTP_CODES.OK))
        .catch(err => {
            console.log("Error", err);
            createErrorObject(res, HTTP_CODES.NOT_FOUND, `Missing query field:`);
        })
}

/**
 * Creates a list for the authenticated user and sends a confirmation.
 *
 * @param {Request} req - Request containing user.id, body.name and body.description.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export function createList(req, res) {
    const { status, prop } = validateHeaderMethodParams(listObjectMethodInfo, req, HEADER.BODY);
    if (!status) return createErrorObject(res, HTTP_CODES.BAD_REQUEST, `Missing body field: ${prop}`);

    const { name, description } = req.body
    const userId = req.user.id;

    const newList = newUserList(userId, name, description)
    return createResponseObject(res, newList, HTTP_CODES.OK);
}

/**
 * Updates a list for the authenticated user and sends a confirmation.
 *
 * @param {Request} req - Request containing params.id, user.id, body.name and body.description.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export async function modifyList(req, res) {
    const { status, prop } = validateHeaderMethodParams(listObjectMethodInfo, req, HEADER.PARAM);
    if (!status) return createErrorObject(res, HTTP_CODES.BAD_REQUEST, `Missing query field: ${prop}`);

    const { status: statusBody, props: bodyMissingProp } = validateHeaderMethodParams(listObjectMethodInfo, req, HEADER.BODY);
    if (!statusBody) return createErrorObject(res, HTTP_CODES.BAD_REQUEST, `Missing body field: ${bodyMissingProp}`);

    const { id } = req.params
    const { name, description } = req.body
    const userId = req.user.id;

    const updatedObj = await updateUserListById(userId, id, name, description)
    return createResponseObject(res, updatedObj, HTTP_CODES.OK);
}

/**
 * Deletes a list for the supplied owner and sends a confirmation.
 *
 * @param {Request} req - Request containing params.id and body.id as the owner ID.
 * @param {Response} res - Express response used to send the result.
 * @returns {void} Does not return a value or a promise.
 */
export async function deleteList(req, res) {
    const { status, prop } = validateHeaderMethodParams(listObjectMethodInfo, req, HEADER.PARAM);
    if (!status) return createErrorObject(res, HTTP_CODES.BAD_REQUEST, `Missing query field: ${prop}`);

    const { id } = req.params
    const userId = req.user.id;

    await removeUserListById(userId, id)
    return createResponseObject(res, {}, 201);
}





export function addGameToList(req, res) {

}

export function removeGameFromList(req, res) {

}

export async function listApiGames(req, res) {
    console.log("request started")
    if (!req.params) createErrorObject(res, HTTP_CODES.BAD_REQUEST, `Missing query params`);


    const games = await searchGamesAPI(
        req.params.search ?? "",
        req.params.genres ?? "",
        req.params.platforms ?? ""
    )
    console.log("request ended")
    console.log(games);
    return createResponseObject(res, true, games, 200);
}
