// HTTP status codes used by this API, named as in the HTTP specification.
export const HTTP_CODES = {
  // 2xx: success
  OK: 200,
  OK_CREATED: 201,
  OK_NO_CONTENT: 204,

  // 3xx: redirect
  FOUND: 302,
  SEE_OTHER: 303,

  // 4xx: client errors
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,

  // 5xx: server errors
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
  GATEWAY_TIMEOUT: 504,
};

/**
 * Sends the standard JSON response.
 * @param {Response} res - Response to send.
 * @param {*} [data] - Response data.
 * @param {number} [status] - HTTP status code.
 */
export function createResponseObject(res, data = {}, status = HTTP_CODES.OK) {
  const response = {
    success: 200,
    statusCode: status,
    data,
  };

  res.status(status)
     .json(response);
}

/**
 * Sends a JSON problem response.
 * @param {Response} res - Response to send.
 * @param {string} instance - Request path.
 * @param {number} status - HTTP status code.
 * @param {string} title - Problem title.
 * @param {string} detail - Problem description.
 */
export function createErrorObject(res, instance, status, title, detail) {
  const response = { 
    title,
    status,
    detail,
    instance 
  };

  res.type("application/problem+json")
     .status(status)
     .json(response);
}
