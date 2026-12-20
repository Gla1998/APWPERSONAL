import { HTTP_CODES } from "../utils/http-codes.mjs"
import errors, { ERROR_CODES, isInternalError } from "./errors.mjs";

const PROBLEM_JSON = "application/problem+json";

// Internal error code -> the RFC 9457 members that are fixed for each problem type
// (type, title, status), plus any extra response headers.
// The `type` host is a placeholder: replace it with your own, and don't change it afterwards,
// because clients compare it as an opaque string.
const PROBLEMS = {
  [ERROR_CODES.INVALID_PARAMETER]: {
    type: "https://gamer.example/problems/invalid-parameter",
    title: "Invalid parameter",
    status: HTTP_CODES.BAD_REQUEST,
  },
  [ERROR_CODES.UNAUTHENTICATED]: {
    type: "https://gamer.example/problems/unauthenticated",
    title: "Authentication required",
    status: HTTP_CODES.UNAUTHORIZED,
    headers: { "WWW-Authenticate": "Bearer" },
  },
  [ERROR_CODES.NOT_FOUND]: {
    type: "https://gamer.example/problems/not-found",
    title: "Resource not found",
    status: HTTP_CODES.NOT_FOUND,
  },
  [ERROR_CODES.DUPLICATE_GAME]: {
    type: "https://gamer.example/problems/duplicate-game",
    title: "Game already in list",
    status: HTTP_CODES.CONFLICT,
  },
  [ERROR_CODES.LIST_FULL]: {
    type: "https://gamer.example/problems/list-full",
    title: "List is full",
    status: HTTP_CODES.CONFLICT,
  },
  [ERROR_CODES.INTERNAL]: {
    type: "https://gamer.example/problems/internal-error",
    title: "Internal server error",
    status: HTTP_CODES.INTERNAL_SERVER_ERROR,
  },
  [ERROR_CODES.RAWG_ERROR]: {
    type: "https://gamer.example/problems/RAWG-error",
    title: "Game catalogue error",
    status: HTTP_CODES.BAD_GATEWAY,
  },
  [ERROR_CODES.RAWG_UNAVAILABLE]: {
    type: "https://gamer.example/problems/RAWG-unavailable",
    title: "Game catalogue unavailable",
    status: HTTP_CODES.SERVICE_UNAVAILABLE,
  },
  [ERROR_CODES.ELASTIC_UNAVAILABLE]: {
    type: "https://gamer.example/problems/store-unavailable",
    title: "Data store unavailable",
    status: HTTP_CODES.SERVICE_UNAVAILABLE,
  },
  [ERROR_CODES.ELASTIC_TIMEOUT]: {
    type: "https://gamer.example/problems/store-timeout",
    title: "Data store timeout",
    status: HTTP_CODES.GATEWAY_TIMEOUT,
  },
  [ERROR_CODES.RAWG_TIMEOUT]: {
    type: "https://gamer.example/problems/RAWG-timeout",
    title: "Game catalogue timeout",
    status: HTTP_CODES.GATEWAY_TIMEOUT,
  },
};

// Writes one RFC 9457 response. Only explicitly chosen members go out, never the error object itself.
function sendProblem(req, res, { type, title, status, headers }, detail) {
  res.status(status)
     .set(headers ?? {})
     .type(PROBLEM_JSON)
     .json({
      type,
      title,
      status,
      detail,
      instance: req.path,
    });
}

// Answers 404 when no route matched. Register it after all routes, before errorHandler.
export function notFoundHandler(req, res, next) {
  next(errors.NOT_FOUND("Route"));
}

// Turns anything passed to next(err) into a problem+json response. Register it last.
export function errorHandler(err, req, res, next) {
  // Response already started, so let Express close the connection.
  if (res.headersSent) return next(err);

  // An error we created on purpose and that has an entry in PROBLEMS.
  if (isInternalError(err) && PROBLEMS[err.code]) {
    const problem = PROBLEMS[err.code];

    // 5xx: log it. Node prints the `cause` chain, so the raw rawg related error shows up here.
    if (problem.status >= HTTP_CODES.INTERNAL_SERVER_ERROR) console.error(err);

    return sendProblem(req, res, problem, err.description ?? err.message);
  }

  // Anything else (a bug, or an error code missing from PROBLEMS): log the details, hide them from the client.
  console.error(err);
  sendProblem(req, res, PROBLEMS[ERROR_CODES.INTERNAL]);
}