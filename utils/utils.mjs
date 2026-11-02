/**
 * Finds the first own enumerable field that is not allowed.
 *
 * @param {Object} objectFields - Object whose field names are checked.
 * @param {string[]} possibleFieldsArray - Allowed field names.
 * @returns {string} First disallowed field name, or an empty string if all fields are allowed.
 */
export function validateFields(objectFields, possibleFieldsArray) {
    for (const key in objectFields) {
        if (!Object.hasOwn(objectFields, key)) continue;

        if (!possibleFieldsArray.includes(key)) return key
    }
    return ""
}

export const HTTP_CODES = {
    OK_NO_CONTENT: 201,
    NOT_FOUND: 404,
    FORBIDDEN: 403,
    UNATHORIZED: 401
}