import { validatesTokenFromUser } from "../storage/gamer-users-mem.mjs";
import { createErrorObject, HTTP_CODES } from "../utils/utils.mjs";
import dataErrors, { ERROR_CODES } from "../errors/errors.mjs";

const applicationProblems = new Map([
    [
        ERROR_CODES.INVALID_PARAMETER_CODE, {
            status: HTTP_CODES.BAD_REQUEST,
            title: "Bad Request"
        }
    ],
    [
        ERROR_CODES.ITEM_NOT_FOUND_CODE, {
            status: HTTP_CODES.NOT_FOUND,
            title: "Not Found"
        }
    ],
    [
        ERROR_CODES.UNAUTHENTICATED_CODE, {
            status: HTTP_CODES.UNATHORIZED,
            title: "Unauthorized"
        }
    ],
    [
        ERROR_CODES.FORBIDDEN_CODE, {
            status: HTTP_CODES.FORBIDDEN,
            title: "Forbidden"
        }
    ]
]);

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
 * @returns {Promise<void>} Continues on success; throws an application error on authentication failure.
 */
export async function authenticationMiddleWare(req, res, next) {
    const auth = req.headers.authorization

    const [type, token, extra] = (auth ?? "").trim().split(" ");

    if (type !== "Bearer" || !token || extra) {
        throw dataErrors.UNAUTHENTICATED("A valid Bearer token is required.");
    }
    const validationResult = await validatesTokenFromUser(token);
    if (validationResult == undefined) {
        throw dataErrors.UNAUTHENTICATED("The Bearer token is invalid.");
    }
    console.log("Authenticated");

    const userId = validationResult.id;

    req.user = { id: userId };

    next();

}


/**
 * Converts known application errors to RFC 9457 Problem Details.
 * @param {Object|Error} err - Error forwarded by Express.
 * @param {Request} req - Request identifying the problem occurrence.
 * @param {Response} res - Response used to send the problem.
 * @param {Function} next - Forwards unknown errors or errors after headers were sent.
 * @returns {*} The response, or the result of forwarding the original error.
 */
export function errorMiddleware(err, req, res, next) {
    const problem = applicationProblems.get(err?.code);
    if (problem && !res.headersSent) {
        if (problem.status === HTTP_CODES.UNATHORIZED) {
            res.set("WWW-Authenticate", "Bearer");
        }

        return createErrorObject(res, problem.status, problem.title);
    }

    return next(err);
}
