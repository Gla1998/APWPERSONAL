// HTTP status codes used by this API, named as in the HTTP specification.
export const HTTP_CODES = {
  // 2xx: success
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,

  // 4xx: the client's mistake
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,

  // 5xx: the server's problem
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
};