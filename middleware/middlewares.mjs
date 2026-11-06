import { validatesTokenFromUser } from "../storage/gamer-users-mem.mjs";
import { HTTP_CODES } from "../utils/utils.mjs";

/**
 * Logs request headers and passes control to the next middleware.
 *
 * @param req - Incoming request whose headers are logged.
 * @param res - Express response object (unused).
 * @param next - Callback that continues request processing.
 * @returns {void} Calls next without returning a value.
 */
export function loggerMiddleware(req, res, next) {
    console.log(req.headers);
    next();
}

/**
 * Checks the Bearer token and attaches the matching user ID to req.user.
 *
 * @param req - Request with an Authorization header; receives user.id on success.
 * @param res - Response whose status is set for an invalid scheme or unknown token.
 * @param next - Called after successful authentication.
 * @returns {Promise<Response|undefined>} Response with status 401 or 403 on rejection (not sent), or undefined after next; rejects if the header is missing or lookup fails.
 */
export async function authenticationMiddleWare(req, res, next) {
    const auth = req.headers.authorization

    const [type, token] = auth.split(" ");

    if (type !== "Bearer") return res.status(HTTP_CODES.UNATHORIZED)
    const validationResult = await validatesTokenFromUser(token);
    if (validationResult == undefined) return res.status(HTTP_CODES.FORBIDDEN)
    console.log("Authenticated");

    const userId = validationResult.id;

    req.user = { id: userId };

    next();

}


export async function errorMiddleware(err, req, res, next) {

    if (err) {
        console.log("Error", err);
        createErrorObject(res, HTTP_CODES.NOT_FOUND, err);
    }
    next();
}