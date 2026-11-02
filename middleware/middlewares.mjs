import { fetchUserIdByToken } from "../services/gamer-users-services.mjs";
import { validatesTokenFromUser } from "../storage/gamer-users-mem.mjs";
import { HTTP_CODES } from "../utils/utils.mjs";

/***
 * Needs to check if the header has the Authenticatio property and a valid token
 */
export function loggerMiddleware(req, res, next) {
    console.log(req.headers);
    next();
}

/***
 * Needs to check if the header has the Authenticatio property and a valid token
 */
export async function authenticationMiddleWare(req, res, next) {
    const auth = req.headers.authorization

    const [type, token] = auth.split(" ");

    if (type !== "Bearer") {
        console.log("Not a bearer");
        return res.status(HTTP_CODES.UNATHORIZED)
    }
    const vadiationResult = await validatesTokenFromUser(token);
    if (vadiationResult == undefined) {
        console.log("Not Authenticated");
        return res.status(HTTP_CODES.FORBIDDEN)
    }
    console.log("Authenticated");
    console.log(vadiationResult);

    const userId = vadiationResult.id;

    req.user = { id: userId };
    console.log(userId);

    next();

}