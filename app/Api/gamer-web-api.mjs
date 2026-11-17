import express from 'express';
import errors from './errors/errors.mjs';

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

const RESOURCES = {
  USERS: '/users',
  GAMES: '/games',
  GAME: '/games/:gameId',
  GAME_LISTS: '/gameLists',
  GAME_LIST: '/gameLists/:listId',
  LIST_GAMES: '/gameLists/:listId/games',
  LIST_GAME: '/gameLists/:listId/games/:gameId',
};

export default function (services) {
  const router = express.Router();

  router.use(express.json());

  router.post(RESOURCES.USERS, requestHandler(createUser, 201));

  router.get(RESOURCES.GAMES, requestHandler(getGames));

  router.get(RESOURCES.GAME, requestHandler(getGame));

  router.use(RESOURCES.GAME_LISTS, bearerAuthMiddleware);
  router.get(RESOURCES.GAME_LISTS, requestHandler(getLists));
  router.post(RESOURCES.GAME_LISTS, requestHandler(createList, 201));

  router.get(RESOURCES.GAME_LIST, requestHandler(getList));
  router.put(RESOURCES.GAME_LIST, requestHandler(updateList));
  router.delete(RESOURCES.GAME_LIST, requestHandler(deleteList, 204));

  router.post(RESOURCES.LIST_GAMES, requestHandler(addGame, 201));

  router.delete(RESOURCES.LIST_GAME, requestHandler(removeGame, 204));

  return router;

  function createUser(req) {
    return services.createUser(req.body?.username);
  }

  function getGames(req) {
    return services.getGames(req.query);
  }

  function getGame(req) {
    return services.getGameDetails(req.params.gameId);
  }

  function getLists(req) {
    return services.getUserLists(bearerToken(req));
  }

  function createList(req) {
    return services.createList(bearerToken(req), req.body);
  }

  function getList(req) {
    return services.getListById(bearerToken(req), req.params.listId);
  }

  function updateList(req) {
    return services.editList(bearerToken(req), req.params.listId, req.body);
  }

  function deleteList(req) {
    return services.deleteList(bearerToken(req), req.params.listId);
  }

  function addGame(req) {
    return services.addGameToList(bearerToken(req), req.params.listId, req.body?.gameId);
  }

  function removeGame(req) {
    return services.removeGameFromList(bearerToken(req), req.params.listId, req.params.gameId);
  }

  async function bearerAuthMiddleware(req, res, next) {
    const token = req.get('Authorization')?.match(BEARER_PATTERN)?.[1];
    if (!token) return next(errors.UNAUTHENTICATED('Bearer token required'));

    try {
      req.user = await services.authenticate(token);
      req.token = token;
      next();
    } catch (err) {
      next(err);
    }
  }

  function bearerToken(req) {
    return req.token;
  }

  function requestHandler(handler, status = 200) {
    return async function (req, res, next) {
      try {
        const result = await handler(req);
        if (status === 204) res.status(204).end();
        else res.status(status).json(result);
      } catch (err) {
        next(err);
      }
    };
  }
}
