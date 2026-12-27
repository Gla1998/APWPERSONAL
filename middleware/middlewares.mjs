import { createErrorObject, HTTP_CODES } from "../web/utils/utils.mjs";
import dataErrors, { ERROR_CODES } from "../web/errors/errors.mjs";
import errors from "../web/errors/errors.mjs";

const applicationProblems = {
    [ERROR_CODES.INVALID_PARAMETER_CODE]: {
        status: HTTP_CODES.BAD_REQUEST,
        title: "Bad Request"
    },
    [ERROR_CODES.ITEM_NOT_FOUND_CODE]: {
        status: HTTP_CODES.NOT_FOUND,
        title: "Not Found"
    },
    [ERROR_CODES.UNAUTHENTICATED_CODE]: {
        status: HTTP_CODES.UNATHORIZED,
        title: "Unauthorized"
    },
    [ERROR_CODES.FORBIDDEN_CODE]: {
        status: HTTP_CODES.FORBIDDEN,
        title: "Forbidden"
    },
    [ERROR_CODES.RAWG_API_ERROR_CODE]: {
        status: HTTP_CODES.BAD_REQUEST,
        title: "Bad RAWG request"
    },
};

/**
 * Logs request headers, query, params and body.
 * @param {Request} req - Incoming request.
 * @param {Response} res - Response (unused).
 * @param {Function} next - Continues request processing.
 */
export function loggerMiddleware(req, res, next) {
    console.log(req.headers);
    console.log("query", req.query);
    console.log("params", req.params);
    console.log("body", req.body);
    next();
}

/**
 * Creates middleware that checks a Bearer token and sets req.user.id.
 * @param {Object} usersService - User service used to validate tokens.
 * @returns {Function} Async authentication middleware.
 */
export function createCookiesAuthenticationMiddleware(authState, usersService) {
    return async function (req, res, next) {
        //console.log(req.cookies)
        const sessionId = req.cookies?.sessionId;

        //If there isnt a valid token, jump to next middleware to handle the missing auth
        if (!sessionId) {
            console.log("session Id its not present in the cookies", sessionId);
            throw errors.UNAUTHENTICATED("session does not exist");
        }
        
        const session = authState.getSession(sessionId);
        if (!session || session.expireAt < new Date()) {
            console.log("session Id not found or expired", sessionId);
            throw errors.UNAUTHENTICATED("session Id not found");
        }
        
        const validationResult = await usersService.fetchUser(session.userId);
        if (validationResult == undefined) {
            throw dataErrors.UNAUTHENTICATED("The Session UserId is invalid.");
        }
        console.log("Authenticated");

        const { id, username } = validationResult;

        req.user = { id, username };

        next();
    }
}
/**
 * Creates middleware that checks a Bearer token and sets req.user.id.
 * @param {Object} usersService - User service used to validate tokens.
 * @returns {Function} Async authentication middleware.
 */
export function createAuthenticationMiddleWareFunc(usersService) {
    return async function (req, res, next) {

        const auth = req.headers.authorization
        if (!auth) throw dataErrors.ITEM_NOT_FOUND_CODE("Authorization Header not found")

        const [type, token, extra] = auth.trim().split(" ");

        if (type !== "Bearer" || !token || extra) {
            throw dataErrors.UNAUTHENTICATED("A valid Bearer token is required.");
        }
        const validationResult = await usersService.fetchUserIdByToken(token);
        if (validationResult == undefined) {
            throw dataErrors.UNAUTHENTICATED("The Bearer token is invalid.");
        }
        console.log("Authenticated");

        const { id, username } = validationResult;

        req.user = { id, username };

        next();
    }
}


/**
 * Sends known application errors and forwards other errors.
 * @param {Object|Error} err - Application error.
 * @param {Request} req - Incoming request.
 * @param {Response} res - Response to send.
 * @param {Function} next - Forwards unhandled errors.
 * @returns {*} Result of sending or forwarding the error.
 */
export function errorMiddleware(err, req, res, next) {
    const problem = applicationProblems[err?.code];
    if (problem && !res.headersSent) {
        if (problem.status === HTTP_CODES.UNATHORIZED) {
            res.set("WWW-Authenticate", "Bearer");
        }

        return createErrorObject(res, req.originalUrl, problem.status, problem.title, `${err.description}: ${err.message}`);
    }

    return next(err);
}

export function websiteErrorHandler(err, req, res, next) {
    if (res.headersSent) return next(err);

    const problem = applicationProblems[err?.code];
    if (problem?.status === HTTP_CODES.UNATHORIZED) {
        return res.redirect(HTTP_CODES.SEE_OTHER, '/login');
    }

    if (!problem) console.error(err);
    return res.status(problem?.status ?? HTTP_CODES.INTERNAL_SERVER_ERROR).render('error', {
        layout: false,
        message: problem ? (err.description ?? problem.title) : 'Something went wrong. Please try again.'
    });
}
