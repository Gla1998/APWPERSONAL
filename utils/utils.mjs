import dataErrors from "../errors/errors.mjs";

/**
 * Finds the first own enumerable field that is not allowed.
 *
 * @param {Object} objectFields - Object whose field names are checked.
 * @param {string[]} possibleFieldsArray - Allowed field names.
 * @returns {Object} Success result; throws an application error for a disallowed field.
 */
export function validateIfObjectFieldsAreValid(objectFields, possibleFieldsArray) {
    for (const key in objectFields) {
        if (!Object.hasOwn(objectFields, key)) continue;

        if (!possibleFieldsArray.includes(key)) throw dataErrors.INVALID_PARAMETER(key, `Field '${key}' is not allowed.`);
    }
    return { status: true, undefined };
}


export function validateHeaderMethodParams(object, req, field) {
    for (const prop of object[req.method][field]) {
        if (!req[field] || typeof req[field] !== "object" || !Object.hasOwn(req[field], prop)) {
            throw dataErrors.INVALID_PARAMETER(prop, `Required ${field} field '${prop}' is missing.`)
        }
    }
}

export function validateIfAllFieldsArePresent(objectFields, possibleFieldsArray) {
    for (const field of possibleFieldsArray) {
        if (!objectFields || typeof objectFields !== "object" || !Object.hasOwn(objectFields, field)) {
            throw dataErrors.INVALID_PARAMETER(field, `Required field '${field}' is missing.`);
        }
    }
    return { status: true, undefined };
}

export const HEADER_FIELDS = {
    PARAM: "params",
    BODY: "body"
}

export const HTTP_CODES = {
    OK: 200,
    OK_NO_CONTENT: 201,
    BAD_REQUEST: 400,
    NOT_FOUND: 404,
    FORBIDDEN: 403,
    UNATHORIZED: 401
}


export function createResponseObject(res, data = {}, status = HTTP_CODES.OK) {
    const response = {
        success: 200,
        statusCode: status,
        data
    };

    res.status(status).json(response);
}


export function createErrorObject(res, status, title) {
    const response = {
        title,
        status: status,
        detail: err.description || err.message,
        instance: res.originalUrl,
    };

    res.type('application/problem+json').status(status).json(response);
}
