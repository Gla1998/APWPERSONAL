export const ERROR_CODES = {
  INVALID_PARAMETER: 'INVALID_PARAMETER',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  NOT_FOUND: 'NOT_FOUND',
  DUPLICATE_GAME: 'DUPLICATE_GAME',
  LIST_FULL: 'LIST_FULL',
  UPSTREAM_ERROR: 'UPSTREAM_ERROR',
  UPSTREAM_UNAVAILABLE: 'UPSTREAM_UNAVAILABLE',
  UPSTREAM_TIMEOUT: 'UPSTREAM_TIMEOUT',
  INTERNAL: 'INTERNAL',
};

/**
 * An Error that also stores a `code` and, optionally, the `param` that was wrong.
 * the constructor creates the error and stores those fields,
 * and other modules read them (map-to-http-errors.mjs uses the `code` to pick the HTTP status).
 *
 * - code: one of ERROR_CODES.
 * - message: readable text, sent to the client as the problem `detail`.
 * - param (optional): name of the request parameter that was wrong, also sent to the client.
 * - cause (optional): the original error (e.g. from RAWG), kept for the logs and never sent to the client.
 *
 * @example  new AppError('NOT_FOUND', 'List not found', { param: 'listId' })
 */
export class AppError extends Error {
  constructor(code, message, { param, cause } = {}) {
    super(message, { cause });
    this.name = 'AppError';
    this.code = code;
    if (param) this.param = param;
  }
}

// Tells whether a value is an AppError (an expected error).
export const isAppError = (err) => err instanceof AppError;

// One factory per error code, so nobody builds AppErrors by hand. Frozen so it can't be changed at runtime.
const errors = Object.freeze({
  // 400 - a request parameter is missing or invalid.
  INVALID_PARAM: (param, message) =>
    new AppError(ERROR_CODES.INVALID_PARAMETER, message, { param }),

  // 401 - missing or invalid Bearer token.
  UNAUTHENTICATED: (message = 'Authentication required') =>
    new AppError(ERROR_CODES.UNAUTHENTICATED, message),

  // 404 - the resource doesn't exist (or isn't visible to the user).
  NOT_FOUND: (resource) =>
    new AppError(ERROR_CODES.NOT_FOUND, `${resource} not found`),

  // 409 - the game is already in the list.
  DUPLICATE_GAME: (gameId) =>
    new AppError(ERROR_CODES.DUPLICATE_GAME, `Game ${gameId} is already in this list`),

  // 409 - the list already has the maximum number of games.
  LIST_FULL: (max) =>
    new AppError(ERROR_CODES.LIST_FULL, `A list can contain at most ${max} games`),

  // 502 - RAWG answered with an unexpected error; the cause is kept for the logs but never sent to the client.
  UPSTREAM_ERROR: (cause) =>
    new AppError(ERROR_CODES.UPSTREAM_ERROR, 'The game catalogue service returned an error', { cause }),

  // 503 - RAWG is down or rate limiting us (429).
  UPSTREAM_UNAVAILABLE: (cause) =>
    new AppError(ERROR_CODES.UPSTREAM_UNAVAILABLE, 'The game catalogue service is temporarily unavailable, try again later', { cause }),

  // 504 - RAWG didn't answer in time.
  UPSTREAM_TIMEOUT: (cause) =>
    new AppError(ERROR_CODES.UPSTREAM_TIMEOUT, 'The game catalogue service took too long to respond', { cause }),
});

export default errors;
