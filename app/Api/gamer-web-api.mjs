import express from "express";
import { HTTP_CODES } from "../utils/http-codes.mjs"
import errors from "../errors/errors.mjs";

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i; //token regex

const RESOURCES = {
  USERS: "/users",
  GAMES: "/games",
  GAME: "/games/:gameId",
  GAME_LISTS: "/gameLists",
  GAME_LIST: "/gameLists/:listId",
  LIST_GAMES: "/gameLists/:listId/games",
  LIST_GAME: "/gameLists/:listId/games/:gameId",
};

export default function (services) {
  const router = express.Router();

  router.use(express.json());

  // If express.json() couldn't parse the body, answer with our own 400 error.
  router.use((err, req, res, next) => {
    if (err.type === "entity.parse.failed") {
      return next(
        errors.INVALID_PARAMETER("body", "Request body is not valid JSON"),
      );
    }
    next(err); // any other error: pass it along untouched
  });

  //this is here to correct error handling, without it, empty body resolves as undefined,
  //and the server returns a 500 internal server error instead of a 400 missing parameter.
  router.use((req, res, next) => {
    req.body ??= {};
    next();
  });

  router.post(RESOURCES.USERS, requestHandler(createUser, HTTP_CODES.CREATED));

  router.get(RESOURCES.GAMES, requestHandler(getGames));

  router.get(RESOURCES.GAME, requestHandler(getGame));

  router.use(RESOURCES.GAME_LISTS, AuthMiddleware);
  router.get(RESOURCES.GAME_LISTS, requestHandler(getLists));
  router.post(RESOURCES.GAME_LISTS, requestHandler(createList, HTTP_CODES.CREATED));

  router.get(RESOURCES.GAME_LIST, requestHandler(getList));
  router.put(RESOURCES.GAME_LIST, requestHandler(updateList));
  router.delete(RESOURCES.GAME_LIST,requestHandler(deleteList, HTTP_CODES.NO_CONTENT));

  router.post(RESOURCES.LIST_GAMES, requestHandler(addGame, HTTP_CODES.CREATED));

  router.delete(RESOURCES.LIST_GAME, requestHandler(removeGame, HTTP_CODES.NO_CONTENT));

  return router;

  // POST /users - creates a user and returns its token.
  function createUser(req) {
    return services.createUser(req.body.username);
  }

  // GET /games - lists RAWG games; the filters come in the query string.
  function getGames(req) {
    return services.getGames(req.query);
  }

  // GET /games/:gameId - gets the details of one game.
  function getGame(req) {
    return services.getGameDetails(req.params.gameId);
  }

  // GET /gameLists - gets the user's lists (summaries, no games).
  function getLists(req) {
    return services.getUserLists(req.token);
  }

  // POST /gameLists - creates a list for the authenticated user.
  function createList(req) {
    return services.createList(req.token, req.body);
  }

  // GET /gameLists/:listId - gets one list with its games.
  function getList(req) {
    return services.getListById(req.token, req.params.listId);
  }

  // PUT /gameLists/:listId - replaces the name and description of a list.
  function updateList(req) {
    return services.editList(req.token, req.params.listId, req.body);
  }

  // DELETE /gameLists/:listId - deletes a list.
  function deleteList(req) {
    return services.deleteList(req.token, req.params.listId);
  }

  // POST /gameLists/:listId/games - adds a game to a list (validated against RAWG).
  function addGame(req) {
    return services.addGameToList(
      req.token,
      req.params.listId,
      req.body.gameId,
    );
  }

  // DELETE /gameLists/:listId/games/:gameId - removes a game from a list.
  function removeGame(req) {
    return services.removeGameFromList(
      req.token,
      req.params.listId,
      req.params.gameId,
    );
  }

  /**
   * Ensures the request comes from a known user.
   * Starts by reading the Authorization header and matching it against the Bearer pattern to get the token.
   * If there is no token it ends with a 401, otherwise it asks the services to authenticate it.
   * If the services accept it, the user and the token are stored in the request for the handlers that come next.
   *
   * - no header, or not a Bearer token: 401 UNAUTHENTICATED.
   * - unknown token: the error raised by the services.
   * - valid token: sets `req.user` and `req.token`, then moves on.
   *
   * @example  Authorization: Bearer 9b2e...  ->  req.user = { id: '5f1c...', username: 'ana' }
   */
  async function AuthMiddleware(req, res, next) {
    const token = req.get("Authorization")?.match(BEARER_PATTERN)?.[1];
    if (!token) return next(errors.UNAUTHENTICATED("Bearer token required"));

    try {

      req.user = await services.authenticateUser(token);
      req.token = token;
      next();
    
    } catch (err) {
      next(err);
    }
  }

  /**
   * Turns a function that calls a service into an Express handler.
   * firstly it calls the function with the request and waits for its result.
   * then if it goes through, replies with the given status and the result as JSON (a 204 replies with no body).
   * If it doesnt go through passes the error to next so the error handler answers with problem+json.
   *
   * - handler resolves: `status` (200 by default) and the result as JSON.
   * - status 204: empty response.
   * - handler fails: next(err).
   */
  function requestHandler(handler, status = HTTP_CODES.OK) {
    return async function (req, res, next) {
      try {
        const result = await handler(req);
        if (status === HTTP_CODES.NO_CONTENT) {
          res.status(HTTP_CODES.NO_CONTENT).end();
        } else res.status(status).json(result);
      } catch (err) {
        next(err);
      }
    };
  }
}
