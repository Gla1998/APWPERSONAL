import errors, { isAppError } from '../errors/errors.mjs';

const MAX_GAMES_PER_LIST = 10;
const MAX_PAGE_SIZE = 40;
const POSITIVE_INTEGER = /^\d+$/ // Digits only.
const DATE = /^\d{4}-\d{2}-\d{2}$/ // "YYYY-MM-DD"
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

  // Creates a user; returns { id, username, token }.
  async function createUser(username) {
    return gamerData.createUser(username);
  }

  // Validates a Bearer token; returns the user as { id, username }.
  async function authenticate(token) {
    const user = await gamerData.getUserByToken(token);
    if (!user) throw errors.UNAUTHENTICATED("Invalid Bearer token");
    return { id: user.id, username: user.username };
  }

  // Lists RAWG games with the (already validated) filters.
  async function getGames(filters) {
    return callRawg(() => rawgData.fetchRawgGames(filters), "Page");
  }

  // Gets the details of one game from RAWG.
  async function getGameDetails(gameId) {
    return callRawg(() => rawgData.fetchGameById(gameId), "Game");
  }

  // Creates a list for the authenticated user (the wrapper swaps the token for the user id).
  async function createList(userId, { name, description }) {
    return toListDetails(await gamerData.createList(userId, { name, description }));
  }

  // Replaces the name and description of one of the user's lists.
  async function editList(userId, listId, { name, description }) {
    const list = await gamerData.updateList(userId, listId, { name, description });
    return toListDetails(requireResource(list, "List"));
  }

  // Gets one list with its games.
  async function getListById(userId, listId) {
    return toListDetails(await requireList(userId, listId));
  }

  // Gets the user's lists as summaries (no games).
  async function getUserLists(userId) {
    const lists = await gamerData.getLists(userId);
    return lists.map(({ id, name, description }) => ({ id, name, description }));
  }

  // Deletes a list; fails with NOT_FOUND if it doesn't exist.
  async function deleteList(userId, listId) {
    const deleted = await gamerData.deleteList(userId, listId);
    if (!deleted) throw errors.NOT_FOUND("List");
  }

  // Throws if the game can't be added: DUPLICATE_GAME first, then LIST_FULL.
  function assertCanAdd(list, gameId) {
    if (list.games.some((game) => game.gameId === gameId)) throw errors.DUPLICATE_GAME(gameId);
    if (list.games.length >= MAX_GAMES_PER_LIST) throw errors.LIST_FULL(MAX_GAMES_PER_LIST);
  }

  /**
   * Adds a game to a list.
   * Checks the rules first (so RAWG isn't called needlessly), then validates the game against RAWG
   * and stores gameId, gameName, releaseDate and backgroundImage.
   */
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

  // Removes a game from a list; fails with NOT_FOUND if the list or the game in it doesn't exist.
  async function removeGameFromList(userId, listId, gameId) {
    const list = await requireList(userId, listId);
    if (!list.games.some((game) => game.gameId === gameId)) {
      throw errors.NOT_FOUND("Game in list");
    }
    requireResource(await gamerData.removeGameFromList(userId, listId, gameId), "Game in list");
  }

  /**
   * Wraps a service `(userId, ...args)` into one `(token, ...args)`: validates the token
   * and calls the service with the user's id in its place.
   * @example  requireAuthenticatedUser(createList)('9b2e...', { name: 'Favs' })  // runs createList('5f1c...', { name: 'Favs' })
   */
  function requireAuthenticatedUser(method) {
    return async function (token, ...otherArgs) {
      const user = await authenticate(token);
      return method(user.id, ...otherArgs);
    };
  }

  /**
   * Runs `parseArgs` on the raw arguments (validates and normalizes them, throwing INVALID_PARAMETER
   * on bad input) and calls `method` with the result.
   * @example  argumentParser(parseUsername, createUser)('  ana ')  // runs createUser('ana')
   */
  function argumentParser(parseArgs, method) {
    return async function (...args) {
      return method(...parseArgs(...args));
    };
  }

  // Validates the username and trims it.
  function parseUsername(username) {
    requireText(username, "username", "Username is required");
    return [username.trim()];
  }

  // Validates the token (UNAUTHENTICATED if it is missing).
  function parseToken(token) {
    requireToken(token);
    return [token];
  }

  /**
   * Validates the optional `dates` filter: "YYYY-MM-DD,YYYY-MM-DD", real calendar days, start not after end.
   * @example  parseDates('2020-01-01,2020-12-31')  ->  '2020-01-01,2020-12-31'
   *           parseDates('2020-02-30,2020-03-01')  ->  throws INVALID_PARAMETER (param: 'dates')
   */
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

  // Validates the optional Metacritic range "MIN,MAX" (0-100, MIN not above MAX).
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

  /**
   * Normalizes the query-string filters of GET /games: numbers parsed, texts trimmed, empty values become undefined.
   * pageSize is limited to 40.
   * @example  parseGameFilters({ page: '2', pageSize: '20', search: ' zelda ' })
   *           output: [ { page: 2, pageSize: 20, search: 'zelda', genres: undefined, ... } ]
   */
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

  // Validates the game id coming from the route.
  function parseGameIdArg(rawGameId) {
    return [parseGameId(rawGameId, "gameId")];
  }

  // Validates the token (same as parseToken).
  function parseUser(token) {
    requireToken(token);
    return [token];
  }

  // Validates the token and the list id.
  function parseUserList(token, listId) {
    requireToken(token);
    requireListId(listId);
    return [token, listId];
  }

  // Accepts a positive integer or a string of digits and returns it as a number.
  function parseGameId(value, name) {
    const id = typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value) : value;
    if (!Number.isSafeInteger(id) || id < 1) {
      throw errors.INVALID_PARAM(name, "Game id must be a positive integer");
    }
    return id;
  }

  // Validates the token, the list id and the game id.
  function parseUserListGame(token, listId, rawGameId) {
    const [user, list] = parseUserList(token, listId);
    return [user, list, parseGameId(rawGameId, "gameId")];
  }

  // Validates the token and the body of a new list.
  function parseNewList(token, body) {
    requireToken(token);
    return [token, parseListFields(body)];
  }

  // Validates the token, the list id and the new list fields.
  function parseListEdit(token, listId, body) {
    const [user, list] = parseUserList(token, listId);
    return [user, list, parseListFields(body)];
  }

  // Validates and trims the body of a list: name is required, description is optional.
  function parseListFields(body) {
    const { name, description } = body ?? {};
    requireText(name, "name", "List name is required");
    return {
      name: name.trim(),
      description: parseDescription(description),
    };
  }

  // Throws INVALID_PARAMETER unless the value is a non-blank string.
  function requireText(value, param, message) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw errors.INVALID_PARAM(param, message);
    }
  }

  // The description is optional: missing or null becomes ''; otherwise it must be a string (trimmed).
  function parseDescription(description) {
    if (description === undefined || description === null) return "";
    if (typeof description !== "string") {
      throw errors.INVALID_PARAM("description", "Description must be a string");
    }
    return description.trim();
  }

  // Throws UNAUTHENTICATED unless the token is a non-empty string.
  function requireToken(token) {
    if (typeof token !== "string" || token.length === 0) {
      throw errors.UNAUTHENTICATED("Bearer token required");
    }
  }

  // Throws INVALID_PARAMETER unless the list id is a non-blank string.
  function requireListId(listId) {
    if (typeof listId !== "string" || listId.trim().length === 0) {
      throw errors.INVALID_PARAM("listId", "List id is required");
    }
  }

  // Gets a list owned by the user, or throws NOT_FOUND.
  async function requireList(userId, listId) {
    return requireResource(await gamerData.getList(userId, listId), "List");
  }

  // Returns the resource, or throws NOT_FOUND when it is missing.
  function requireResource(resource, name) {
    if (!resource) throw errors.NOT_FOUND(name);
    return resource;
  }

  // Converts a stored list to its public shape: drops `owner` and copies the games so callers can't change the stored data.
  function toListDetails({ id, name, description, games }) {
    return {
      id,
      name,
      description,
      games: games.map((game) => ({ ...game })),
    };
  }

  // True only for real calendar days written as YYYY-MM-DD (leap years included).
  function isCalendarDate(text) {

    const isCorrectFormat = DATE.test(text);
    if (!isCorrectFormat) return false;

    const date = new Date(`${text}T00:00:00Z`);
    const isValidDate = !Number.isNaN(date.getTime());

    return isValidDate && date.toISOString().startsWith(text);
  }

  // Optional text filter: undefined or '' becomes undefined, trims, and rejects non-strings (e.g. a repeated query parameter arrives as an array).
  function optionalText(value, param) {

    if (value === undefined || value === "") return undefined;

    if (typeof value !== "string")
      throw errors.INVALID_PARAM(param, `${param} must be a single text value`);

    return value.trim() || undefined;
  }

    /**
     * Ensures the value chosen by the user has the correct properties.
     * Starts by checking that the value was actually given.
     * Follows that up by making sure it's a string and that it matches the regex (digits only).
     * If both are the case we then pass the value through the Number constructor,
     * which converts it from a string to a number.
     * Then makes sure it's a whole number and at least 1, and no more than the max value if there is one.
     *
     * - undefined or "" (not given): returns undefined.
     * - integer or string of digits within the range: returns it as a number.
     * - anything else: fails with INVALID_PARAMETER, naming `param`.
     *
     * @example  optionalPositiveInt('2', 'page')           ->  2
     *           optionalPositiveInt(undefined, 'page')     ->  undefined
     *           optionalPositiveInt('50', 'pageSize', 40)  ->  throws INVALID_PARAMETER (param: 'pageSize')
     */
  function optionalPositiveInt(value, param, max) {
    if (value === undefined || value === "") return undefined;

    let number = value;
    if (typeof value === "string" && POSITIVE_INTEGER.test(value)) {
      number = Number(value);
    }

    const hasMax = max !== undefined;
    const isValid = Number.isSafeInteger(number) && number >= 1 && (!hasMax || number <= max);

    if (!isValid && hasMax) {
      throw errors.INVALID_PARAM(param, `${param} must be an integer between 1 and ${max}`);
    }
    if (!isValid) {
      throw errors.INVALID_PARAM(param, `${param} must be an integer greater than 0`);
    }

    return number;
  }

  /**
  * Takes the error object from fetchJson and converts it into an internal error:
  *
  * - timeout -> 504 UPSTREAM_TIMEOUT.
  * - RAWG 404 -> 404 NOT_FOUND (named after `notFoundResource`).
  * - RAWG 429 api key allowance has been spent -> 503 UPSTREAM_UNAVAILABLE.
  * - anything else -> 502 UPSTREAM_ERROR.
  */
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
