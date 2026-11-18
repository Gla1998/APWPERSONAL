import { STATUS_CODES } from 'node:http';
import errors, { ERROR_CODES, isAppError } from '../errors/errors.mjs';

export const PROBLEM_JSON = 'application/problem+json';

const PROBLEM_TYPE_PREFIX = 'urn:gamer:problem:';

// Table: application error code -> HTTP status, problem type slug, title (and extra headers).
const PROBLEMS = {
  [ERROR_CODES.INVALID_PARAMETER]: {
    status: 400,
    slug: 'invalid-parameter',
    title: 'Invalid parameter',
  },
  [ERROR_CODES.UNAUTHENTICATED]: {
    status: 401,
    slug: 'unauthenticated',
    title: 'Authentication required',
    headers: { 'WWW-Authenticate': 'Bearer' },
  },
  [ERROR_CODES.NOT_FOUND]: {
    status: 404,
    slug: 'not-found',
    title: 'Resource not found',
  },
  [ERROR_CODES.DUPLICATE_GAME]: {
    status: 409,
    slug: 'duplicate-game',
    title: 'Game already in list',
  },
  [ERROR_CODES.LIST_FULL]: {
    status: 409,
    slug: 'list-full',
    title: 'List is full',
  },
  [ERROR_CODES.INTERNAL]: {
    status: 500,
    slug: 'internal-error',
    title: 'Internal server error',
  },
  [ERROR_CODES.UPSTREAM_ERROR]: {
    status: 502,
    slug: 'upstream-error',
    title: 'Game catalogue error',
  },
  [ERROR_CODES.UPSTREAM_UNAVAILABLE]: {
    status: 503,
    slug: 'upstream-unavailable',
    title: 'Game catalogue unavailable',
  },
  [ERROR_CODES.UPSTREAM_TIMEOUT]: {
    status: 504,
    slug: 'upstream-timeout',
    title: 'Game catalogue timeout',
  },
};

const INTERNAL = PROBLEMS[ERROR_CODES.INTERNAL];

// Builds the { status, headers, problem } of one table entry; `problem` is the RFC 9457 body.
function toHttpError(definition, detail, extensions = {}) {
  return {
    status: definition.status,
    headers: definition.headers ?? {},
    problem: {
      type: `${PROBLEM_TYPE_PREFIX}${definition.slug}`,
      title: definition.title,
      status: definition.status,
      ...(detail && { detail }),
      ...extensions,
    },
  };
}

/**
 * Turns ANY thrown value into an HTTP error description.
 *
 * - AppError: uses its table entry (the message becomes `detail`, `param` is added).
 * - body-parser error: 400 on the "body" parameter.
 * - exposed 4xx error: keeps that status ("client-error").
 * - anything else: generic 500; the real message is never exposed.
 *
 * @example  mapToHttpError(errors.INVALID_PARAM('page', 'page must be greater than 0'))
 *           output: { status: 400, headers: {}, problem: { type: 'urn:gamer:problem:invalid-parameter', ..., param: 'page' } }
 */
export default function mapToHttpError(error) {
  if (isAppError(error)) {
    const definition = PROBLEMS[error.code] ?? INTERNAL;
    if (definition === INTERNAL) return toHttpError(INTERNAL);
    return toHttpError(definition, error.message, error.param ? { param: error.param } : {});
  }

  if (error?.type === 'entity.parse.failed') {
    return mapToHttpError(errors.INVALID_PARAM('body', 'Request body is not valid JSON'));
  }

  if (Number.isInteger(error?.status) && error.status >= 400 && error.status < 500 && error.expose) {
    return toHttpError(
      { status: error.status, slug: 'client-error', title: STATUS_CODES[error.status] ?? 'Client error' },
      error.message,
    );
  }

  return toHttpError(INTERNAL);
}

// Writes the error as application/problem+json (adding `instance`, the request URL); 5xx errors are also logged.
export function sendProblem(req, res, error) {
  const { status, headers, problem } = mapToHttpError(error);
  if (status >= 500) console.error(error);
  res
    .status(status)
    .set(headers)
    .type(PROBLEM_JSON)
    .json({ ...problem, instance: req.originalUrl });
}

// Answers 404 problem+json when no route matched.
export function notFoundHandler(req, res) {
  sendProblem(req, res, errors.NOT_FOUND('Route'));
}

// Turns any error passed to next(err) into a problem+json response; if the response already started, Express' default handler takes over.
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  sendProblem(req, res, err);
}
