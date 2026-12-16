import dataErrors from "../errors/errors.mjs";

/**
 * Rejects fields that are not allowed.
 * @param {Object} objectFields - Object to check.
 * @param {string[]} possibleFieldsArray - Allowed field names.
 */
export function validateIfObjectFieldsAreValid(objectFields, possibleFieldsArray) {
    for (const key in objectFields) {
        if (!Object.hasOwn(objectFields, key)) continue;

        if (!possibleFieldsArray.includes(key)) throw dataErrors.INVALID_PARAMETER(key, `Field '${key}' is not allowed.`);
    }
}


/**
 * Checks required request fields for the HTTP method.
 * @param {Object} object - Required fields by HTTP method.
 * @param {Request} req - Incoming request.
 * @param {string} field - Request property to check.
 */
export function validateHeaderMethodParams(object, req, field) {
    for (const prop of object[req.method][field]) {
        if (!req[field] || typeof req[field] !== "object" || !Object.hasOwn(req[field], prop)) {
            throw dataErrors.INVALID_PARAMETER(prop, `Required ${field} field '${prop}' is missing.`)
        }
    }
}

/**
 * Checks that all required fields are present.
 * @param {Object} objectFields - Object to check.
 * @param {string[]} possibleFieldsArray - Required field names.
 */
export function validateIfAllFieldsArePresent(objectFields, possibleFieldsArray) {
    for (const field of possibleFieldsArray) {
        if (!objectFields || typeof objectFields !== "object" || !Object.hasOwn(objectFields, field)) {
            throw dataErrors.INVALID_PARAMETER(field, `Required field '${field}' is missing.`);
        }
    }
}

/** Validates an ID without coercing booleans, whitespace or fractional values. */
export function validateNumber(value, name) {
    if (typeof value !== "number" || !Number.isSafeInteger(Number(value)) || Number(value) <= 0) {
        throw dataErrors.INVALID_PARAMETER(name, `${name} must be a positive integer.`);
    }
}
/** Requires a nonblank string while preserving the caller's original value. */
export function validateText(value, name) {
    if (typeof value !== "string" || value.trim().length === 0) {
        throw dataErrors.INVALID_PARAMETER(name, `${name} must be a non-empty string.`);
    }
}

/**
 * Checks that a value is a nonempty object.
 * @param {*} value - Value to check.
 * @param {string} name - Field name used in errors.
 */
export function validateObj(value, name) {
    if (typeof value !== "object" || Object.keys(value).length === 0) {
        throw dataErrors.INVALID_PARAMETER(name, `${name} must be a non-empty object.`);
    }
}

export const HEADER_FIELDS = {
    PARAM: "params",
    BODY: "body"
}

export const HTTP_CODES = {
    OK: 200,
    OK_CREATED: 201,
    OK_NO_CONTENT: 204,
    FOUND: 302,
    SEE_OTHER: 303,
    BAD_REQUEST: 400,
    NOT_FOUND: 404,
    FORBIDDEN: 403,
    UNATHORIZED: 401,
    INTERNAL_SERVER_ERROR: 500
}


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
        data
    };

    res.status(status).json(response);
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
    const response = { title, status, detail, instance };

    res.type('application/problem+json').status(status).json(response);
}
