import { STATUS_CODES } from 'node:http';
import errors, { ERROR_CODES, isAppError } from './errors.mjs';

export const PROBLEM_JSON = 'application/problem+json';

const PROBLEM_TYPE_PREFIX = 'urn:gamer:problem:';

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

export function sendProblem(req, res, error) {
  const { status, headers, problem } = mapToHttpError(error);
  if (status >= 500) console.error(error);
  res
    .status(status)
    .set(headers)
    .type(PROBLEM_JSON)
    .json({ ...problem, instance: req.originalUrl });
}

export function notFoundHandler(req, res) {
  sendProblem(req, res, errors.NOT_FOUND('Route'));
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  sendProblem(req, res, err);
}
