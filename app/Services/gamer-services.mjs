import errors from "../errors/errors.mjs";
import * as parsers from "./parsers.mjs";

const MAX_GAMES_PER_LIST = 10;

export default function (rawgData, gamerData) {
  if (!rawgData || !gamerData) {
    throw new Error("One or more data modules are missing");
  }

  return {
    createUser,
    authenticateUser,

    getGames,
    getGameDetails,
    getGenres,
    getPlatforms,

    // List-related exports
    createList: authenticateUserWrapper(createList),
    editList: authenticateUserWrapper(editList),
    deleteList: authenticateUserWrapper(deleteList),
    getListById: authenticateUserWrapper(getListById),
    getUserLists: authenticateUserWrapper(getUserLists),

    // Items in list-related exports
    addGameToList: authenticateUserWrapper(addGameToList),
    removeGameFromList: authenticateUserWrapper(removeGameFromList),
  };

  // Creates a user; returns { id, username, token }.
  async function createUser(username) {
    username = parsers.parseUsername(username);
    return gamerData.createUser(username);
  }

  // Validates a user token; returns the user as { id, username }.
  async function authenticateUser(token) {
    token = parsers.parseToken(token);
    const user = await gamerData.getUserByToken(token);
    if (!user) throw errors.UNAUTHENTICATED("Invalid User token");
    return { id: user.id, username: user.username };
  }

  // Lists RAWG games with validated filters.
  async function getGames(filters) {
    filters = parsers.parseGameFilters(filters);
    return rawgData.fetchRawgGames(filters);
  }

  // Lists the genres ({ id, name }) that can be used to filter games.
  async function getGenres() {
    return rawgData.fetchGenres();
  }

  // Lists the platforms ({ id, name }) that can be used to filter games.
  async function getPlatforms() {
    return rawgData.fetchPlatforms();
  }

  // Gets the details of one game from RAWG.
  async function getGameDetails(gameId) {
    gameId = parsers.parseGameId(gameId);
    return rawgData.fetchGameById(gameId);
  }

  // Creates a list for the authenticated user (wrapper swaps token for userId).
  async function createList(userId, body) {
    const fields = parsers.parseListFields(body);
    return toListDetails(await gamerData.createList(userId, fields));
  }

  // Replaces the name and description of one of the user's lists.
  async function editList(userId, listId, body) {
    listId = parsers.parseListId(listId);
    const fields = parsers.parseListFields(body);
    const list = await gamerData.updateList(userId, listId, fields);
    return toListDetails(requireResource(list, "List"));
  }

  // Gets one list with its games.
  async function getListById(userId, listId) {
    listId = parsers.parseListId(listId);
    const list = await gamerData.getList(userId, listId);
    return toListDetails(requireResource(list, "List"));
  }

  // Gets the user's lists as summaries (no games).
  async function getUserLists(userId) {
    const lists = await gamerData.getLists(userId);
    return lists.map(({ id, name, description }) => ({
      id,
      name,
      description,
    }));
  }

  // Deletes a list; fails with NOT_FOUND if it doesn't exist.
  async function deleteList(userId, listId) {
    listId = parsers.parseListId(listId);
    const deleted = await gamerData.deleteList(userId, listId);
    if (!deleted) throw errors.NOT_FOUND("List");
  }

  /**
   * Adds a game to a list.
   * Checks list rules first, then fetches/validates the game via RAWG and stores summary fields.
   */
  async function addGameToList(userId, listId, gameId) {
    listId = parsers.parseListId(listId);
    gameId = parsers.parseGameId(gameId);

    const list = requireResource(
      await gamerData.getList(userId, listId),
      "List",
    );
    assertCanAdd(list, gameId);

    const game = await getGameDetails(gameId);

    const updatedList = await gamerData.addGameToList(
      userId,
      listId,
      {
        gameId: game.id,
        gameName: game.name,
        releaseDate: game.releaseDate,
        backgroundImage: game.backgroundImage,
      },
      MAX_GAMES_PER_LIST,
    );

    return toListDetails(requireResource(updatedList, "List"));
  }

  // Removes a game from a list; fails with NOT_FOUND if the list or game doesn't exist.
  async function removeGameFromList(userId, listId, gameId) {
    listId = parsers.parseListId(listId);
    gameId = parsers.parseGameId(gameId);

    const list = requireResource(
      await gamerData.getList(userId, listId),
      "List",
    );
    if (!Object.hasOwn(list.games, gameId)) {
      throw errors.NOT_FOUND("Game in list");
    }

    requireResource(
      await gamerData.removeGameFromList(userId, listId, gameId),
      "Game in list",
    );
  }

  function authenticateUserWrapper(method) {
    return async function (token, ...otherArgs) {
      const user = await authenticateUser(token);
      return method(user.id, ...otherArgs);
    };
  }

  // Returns the resource, or throws NOT_FOUND when it is missing.
  function requireResource(resource, name) {
    if (!resource) throw errors.NOT_FOUND(name);
    return resource;
  }

    // Throws if the game can't be added: DUPLICATE_GAME first, then LIST_FULL.
  function assertCanAdd(list, gameId) {
    const gameInList = list.games[gameId];
    if (gameInList) throw errors.DUPLICATE_GAME(gameInList.gameName);
    if (Object.keys(list.games).length >= MAX_GAMES_PER_LIST) {
      throw errors.LIST_FULL(MAX_GAMES_PER_LIST);
    }
  }

  // Converts a stored list to its public shape: drops `owner` and copies game entries.
  function toListDetails({ id, name, description, games }) {
    return {
      id,
      name,
      description,
      games: Object.values(games).map((game) => ({ ...game })),
    };
  }
}