export const ERROR_CODES = {
  INVALID_PARAMETER: "INVALID_PARAMETER",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  NOT_FOUND: "NOT_FOUND",
  DUPLICATE_GAME: "DUPLICATE_GAME",
  LIST_FULL: "LIST_FULL",
  RAWG_ERROR: "RAWG_ERROR",
  RAWG_UNAVAILABLE: "RAWG_UNAVAILABLE",
  RAWG_TIMEOUT: "RAWG_TIMEOUT",
  ELASTIC_UNAVAILABLE: "ELASTIC_UNAVAILABLE",
  ELASTIC_TIMEOUT: "ELASTIC_TIMEOUT",
  INTERNAL: "INTERNAL",
};

// An error we created on purpose and know how to handle.
// `description` is safe to show to the client; `cause` is for the logs only.
export class GamerAppError extends Error {
  constructor(code, message, { description, cause } = {}) {
    super(message);
    this.name = "GamerAppError";
    this.code = code;
    this.description = description;
    this.cause = cause;
  }
}

// Tells whether a value is an GamerAppError (an expected error that we created and threw).
export const isGamerAppError = (err) => err instanceof GamerAppError;

export default {
  // 400 - a request parameter is missing or invalid.
  INVALID_PARAMETER: (param, description) =>
    new GamerAppError(
      ERROR_CODES.INVALID_PARAMETER,
      `Invalid parameter: ${param}`,
      { description },
    ),

  // 401 - missing or invalid Authentication.
  UNAUTHENTICATED: (description) =>
    new GamerAppError(
      ERROR_CODES.UNAUTHENTICATED,
      "Authentication required", {
      description,
    }),

  // 404 - the resource doesn't exist (or isn't visible to the user).
  NOT_FOUND: (resource) =>
    new GamerAppError(
      ERROR_CODES.NOT_FOUND,
      `${resource} not found`
    ),

  // 409 - the game is already in the list.
  DUPLICATE_GAME: (gameName) =>
    new GamerAppError(
      ERROR_CODES.DUPLICATE_GAME,
      `${gameName} is already in this list`,
    ),

  // 409 - the list already has the maximum number of games.
  LIST_FULL: (max) =>
    new GamerAppError(
      ERROR_CODES.LIST_FULL,
      "This list is full", {
      description: `A list can contain at most ${max} games`,
    }),

  // 502 - RAWG answered with an unexpected error; the cause is kept for the logs but never sent to the client.
  RAWG_ERROR: (cause) =>
    new GamerAppError(
      ERROR_CODES.RAWG_ERROR,
      "The game catalogue service returned an error",
      { cause },
    ),

  // 503 - RAWG is down or rate limiting us (429).
  RAWG_UNAVAILABLE: (cause) =>
    new GamerAppError(
      ERROR_CODES.RAWG_UNAVAILABLE,
      "The game catalogue service is temporarily unavailable, try again later",
      { cause },
    ),

  // 504 - RAWG didn't answer in time.
  RAWG_TIMEOUT: (cause) =>
    new GamerAppError(
      ERROR_CODES.RAWG_TIMEOUT,
      "The game catalogue service took too long to respond",
      { cause },
    ),

  // 503 - Elasticsearch can't be reached or answered with an error.
  ELASTIC_UNAVAILABLE: (cause) =>
    new GamerAppError(
      ERROR_CODES.ELASTIC_UNAVAILABLE,
      "The data store is temporarily unavailable, try again later",
      { cause },
    ),

  // 504 - elasticsearch didn't answer in time.
  ELASTIC_TIMEOUT: (cause) =>
    new GamerAppError(
      ERROR_CODES.ELASTIC_TIMEOUT,
      "The data store took too long to respond",
      { cause },
    ),
};
