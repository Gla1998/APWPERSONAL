import dataErrors from "../errors/errors.mjs";

/**
 * Finds the first own enumerable field that is not allowed.
 *
 * @param {Object} objectFields - Object whose field names are checked.
 * @param {string[]} possibleFieldsArray - Allowed field names.
 * @returns {string} First disallowed field name, or an empty string if all fields are allowed.
 */
export function validateIfObjectFieldsAreValid(objectFields, possibleFieldsArray) {
    for (const key in objectFields) {
        if (!Object.hasOwn(objectFields, key)) continue;

        if (!possibleFieldsArray.includes(key)) return { status: false, key }
    }
    return { status: true, undefined };
}


export function validateHeaderMethodParams(object, req, field) {
    for (const prop of object[req.method][field]) {
        if (!(prop in req[field])) {
            throw dataErrors.INVALID_PARAMETER(prop, "Parametro em falta")
        }
    }
}

export function validateIfAllFieldsArePresent(objectFields, possibleFieldsArray) {
    for (const field of possibleFieldsArray) {
        if (!(field in objectFields)) return { status: false, field }
    }
    return { status: true, undefined };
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
        error: status,
        title,
        instance: res.originalUrl,
    };

    res.type('application/problem+json').status(status).json(response);
}