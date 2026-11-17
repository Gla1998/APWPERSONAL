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

export class AppError extends Error {
  constructor(code, message, { param, cause } = {}) {
    super(message, { cause });
    this.name = 'AppError';
    this.code = code;
    if (param) this.param = param;
  }
}

export const isAppError = (err) => err instanceof AppError;

const errors = Object.freeze({
  INVALID_PARAM: (param, message) =>
    new AppError(ERROR_CODES.INVALID_PARAMETER, message, { param }),

  UNAUTHENTICATED: (message = 'Authentication required') =>
    new AppError(ERROR_CODES.UNAUTHENTICATED, message),

  NOT_FOUND: (resource) =>
    new AppError(ERROR_CODES.NOT_FOUND, `${resource} not found`),

  DUPLICATE_GAME: (gameId) =>
    new AppError(ERROR_CODES.DUPLICATE_GAME, `Game ${gameId} is already in this list`),

  LIST_FULL: (max) =>
    new AppError(ERROR_CODES.LIST_FULL, `A list can contain at most ${max} games`),

  UPSTREAM_ERROR: (cause) =>
    new AppError(ERROR_CODES.UPSTREAM_ERROR, 'The game catalogue service returned an error', { cause }),

  UPSTREAM_UNAVAILABLE: (cause) =>
    new AppError(ERROR_CODES.UPSTREAM_UNAVAILABLE, 'The game catalogue service is temporarily unavailable, try again later', { cause }),

  UPSTREAM_TIMEOUT: (cause) =>
    new AppError(ERROR_CODES.UPSTREAM_TIMEOUT, 'The game catalogue service took too long to respond', { cause }),
});

export default errors;
