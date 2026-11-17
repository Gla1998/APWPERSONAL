import errors, { isAppError } from "./errors/errors.mjs";

const MAX_GAMES_PER_LIST = 10;
const MAX_PAGE_SIZE = 40;
const POSITIVE_INTEGER = /^\d+$/ //strictly positive int
const DATE = /^\d{4}-\d{2}-\d{2}$/ // "YYYY-MM-DD
const DATES_RANGE = /^(\d{4}-\d{2}-\d{2}),(\d{4}-\d{2}-\d{2})$/; // "YYYY-MM-DD,YYYY-MM-DD"
const RATING_RANGE = /^(\d{1,3}),(\d{1,3})$/; // "min,max" Metacritic score

export default function (rawgData, gamerData) {
  if (!rawgData || !gamerData) throw new Error("Data module is required");
  return {
    createUser: argumentParser(parseUsername, createUser),
    authenticate: argumentParser(parseToken, authenticate),

    getGames: argumentParser(parseGameFilters, getGames),
    getGameDetails: argumentParser(parseGameIdArg, getGameDetails),

    createList: argumentParser(parseNewList, requireAuthenticatedUser(createList)),
    editList: argumentParser(parseListEdit, requireAuthenticatedUser(editList)),
    deleteList: argumentParser(parseUserList, requireAuthenticatedUser(deleteList)),
    getListById: argumentParser(parseUserList, requireAuthenticatedUser(getListById)),
    getUserLists: argumentParser(parseUser, requireAuthenticatedUser(getUserLists)),

    addGameToList: argumentParser(parseUserListGame, requireAuthenticatedUser(addGameToList)),
    removeGameFromList: argumentParser(parseUserListGame, requireAuthenticatedUser(removeGameFromList)),
  };

  //Services----------------------------------------------------------------

  // Returns { id, username, token }; the token is only ever shown here.
  async function createUser(username) {
    return gamerData.createUser(username);
  }

  // Returns the authenticated user as { id, username } (never the token).
  async function authenticate(token) {
    const user = await gamerData.getUserByToken(token);
    if (!user) throw errors.UNAUTHENTICATED("Invalid Bearer token");
    return { id: user.id, username: user.username };
  }

  async function getGames(filters) {
    return callRawg(() => rawgData.fetchRawgGames(filters), "Page");
  }

  async function getGameDetails(gameId) {
    return callRawg(() => rawgData.fetchGameById(gameId), "Game");
  }

  async function createList(userId, { name, description }) {
    return toListDetails(await gamerData.createList(userId, { name, description }));
  }

  async function editList(userId, listId, { name, description }) {
    const list = await gamerData.updateList(userId, listId, { name, description });
    return toListDetails(requireResource(list, "List"));
  }

  async function getListById(userId, listId) {
    return toListDetails(await requireList(userId, listId));
  }

  async function getUserLists(userId) {
    const lists = await gamerData.getLists(userId);
    return lists.map(({ id, name, description }) => ({ id, name, description }));
  }

  async function deleteList(userId, listId) {
    const deleted = await gamerData.deleteList(userId, listId);
    if (!deleted) throw errors.NOT_FOUND("List");
  }

  function assertCanAdd(list, gameId) {
    if (list.games.some((game) => game.gameId === gameId)) throw errors.DUPLICATE_GAME(gameId);
    if (list.games.length >= MAX_GAMES_PER_LIST) throw errors.LIST_FULL(MAX_GAMES_PER_LIST);
  }

  async function addGameToList(userId, listId, gameId) {

    assertCanAdd(await requireList(userId, listId), gameId);

    const game = await getGameDetails(gameId);

    const list = await gamerData.addGameToList(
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
    return toListDetails(requireResource(list, "List"));
  }

  async function removeGameFromList(userId, listId, gameId) {
    const list = await requireList(userId, listId);
    if (!list.games.some((game) => game.gameId === gameId)) {
      throw errors.NOT_FOUND("Game in list");
    }
    requireResource(await gamerData.removeGameFromList(userId, listId, gameId), "Game in list");
  }

  //Authentication----------------------------------------

  // Wraps a service whose first argument is the Bearer token: validates the token
  // and calls the service with the authenticated user's id in its place.
  function requireAuthenticatedUser(method) {
    return async function (token, ...otherArgs) {
      const user = await authenticate(token);
      return method(user.id, ...otherArgs);
    };
  }

  //Parser------------------------------------------------

  function argumentParser(parseArgs, method) {
    return async function (...args) {
      return method(...parseArgs(...args));
    };
  }

  function parseUsername(username) {
    requireText(username, "username", "Username is required");
    return [username.trim()];
  }

  function parseToken(token) {
    requireToken(token);
    return [token];
  }

  function parseDates(value) {
    const dates = optionalText(value, "dates");
    if (dates === undefined) return undefined;

    const match = DATES_RANGE.exec(dates);

    const isFormatValid = match !== null;

    const startDate = match?.[1];
    const endDate = match?.[2];

    const areValidCalendarDates = isFormatValid && isCalendarDate(startDate) && isCalendarDate(endDate);
    const isChronological = areValidCalendarDates && startDate <= endDate;

    if (!isChronological) {
      throw errors.INVALID_PARAM(
        "dates",
        "Dates must be a valid range formatted as YYYY-MM-DD,YYYY-MM-DD (start not after end)",
      );
    }

    return dates;
  }

  function parseRating(value) {
    const rating = optionalText(value, "rating");
    if (rating === undefined) return undefined;
    const match = RATING_RANGE.exec(rating);
    if (!match || Number(match[2]) > 100 || Number(match[1]) > Number(match[2])) {
      throw errors.INVALID_PARAM(
        "rating",
        "Rating must be a Metacritic score range formatted as MIN,MAX between 0 and 100 (e.g. 80,100)",
      );
    }
    return rating;
  }

  function parseGameFilters({ page, pageSize, search, genres, platforms, dates, rating } = {}) {
    return [
      {
        page: optionalPositiveInt(page, "page"),
        pageSize: optionalPositiveInt(pageSize, "pageSize", MAX_PAGE_SIZE),
        search: optionalText(search, "search"),
        genres: optionalText(genres, "genres"),
        platforms: optionalText(platforms, "platforms"),
        dates: parseDates(dates),
        rating: parseRating(rating),
      },
    ];
  }

  function parseGameIdArg(rawGameId) {
    return [parseGameId(rawGameId, "gameId")];
  }

  function parseUser(token) {
    requireToken(token);
    return [token];
  }

  function parseUserList(token, listId) {
    requireToken(token);
    requireListId(listId);
    return [token, listId];
  }

  function parseGameId(value, name) {
    const id = typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value) : value;
    if (!Number.isSafeInteger(id) || id < 1) {
      throw errors.INVALID_PARAM(name, "Game id must be a positive integer");
    }
    return id;
  }

  function parseUserListGame(token, listId, rawGameId) {
    const [user, list] = parseUserList(token, listId);
    return [user, list, parseGameId(rawGameId, "gameId")];
  }

  function parseNewList(token, body) {
    requireToken(token);
    return [token, parseListFields(body)];
  }

  function parseListEdit(token, listId, body) {
    const [user, list] = parseUserList(token, listId);
    return [user, list, parseListFields(body)];
  }

  function parseListFields(body) {
    const { name, description } = body ?? {};
    requireText(name, "name", "List name is required");
    return {
      name: name.trim(),
      description: parseDescription(description),
    };
  }

  function requireText(value, param, message) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw errors.INVALID_PARAM(param, message);
    }
  }

  function parseDescription(description) {
    if (description === undefined || description === null) return "";
    if (typeof description !== "string") {
      throw errors.INVALID_PARAM("description", "Description must be a string");
    }
    return description.trim();
  }

  //Helpers----------------------------------------------------------------

  function requireToken(token) {
    if (typeof token !== "string" || token.length === 0) {
      throw errors.UNAUTHENTICATED("Bearer token required");
    }
  }

  function requireListId(listId) {
    if (typeof listId !== "string" || listId.trim().length === 0) {
      throw errors.INVALID_PARAM("listId", "List id is required");
    }
  }

  async function requireList(userId, listId) {
    return requireResource(await gamerData.getList(userId, listId), "List");
  }

  function requireResource(resource, name) {
    if (!resource) throw errors.NOT_FOUND(name);
    return resource;
  }

  function toListDetails({ id, name, description, games }) {
    return {
      id,
      name,
      description,
      games: games.map((game) => ({ ...game })),
    };
  }

  function isCalendarDate(text) {

    const isCorrectFormat = DATE.test(text);
    if (!isCorrectFormat) return false;

    const date = new Date(`${text}T00:00:00Z`);
    const isValidDate = !Number.isNaN(date.getTime());

    return isValidDate && date.toISOString().startsWith(text);
  }

  function optionalText(value, param) {
    if (value === undefined || value === "") return undefined;
    if (typeof value !== "string")
      throw errors.INVALID_PARAM(param, `${param} must be a single text value`);
    return value.trim() || undefined;
  }

  function optionalPositiveInt(value, param, max = Infinity) {
    if (value === undefined || value === "") return undefined;
    const n = typeof value === "string" && POSITIVE_INTEGER.test(value) ? Number(value) : value;
    if (!Number.isSafeInteger(n) || n < 1 || n > max) {
      const limit = Number.isFinite(max) ? ` between 1 and ${max}` : " greater than 0";
      throw errors.INVALID_PARAM(param, `${param} must be an integer${limit}`);
    }
    return n;
  }

  async function callRawg(operation, notFoundResource) {
    try {
      return await operation();
    } catch (err) {
      if (isAppError(err)) throw err;
      if (err?.timeout) throw errors.UPSTREAM_TIMEOUT(err);
      if (err?.status === 404) throw errors.NOT_FOUND(notFoundResource);
      if (err?.status === 429) throw errors.UPSTREAM_UNAVAILABLE(err);
      throw errors.UPSTREAM_ERROR(err);
    }
  }
}
