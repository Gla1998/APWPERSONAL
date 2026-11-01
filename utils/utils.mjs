export function validateFields(objectFields, possibleFieldsArray) {
    for (const key in objectFields) {
        if (!Object.hasOwn(objectFields, key)) continue;

        if (!possibleFieldsArray.includes(key)) return key
    }
    return ""
}

export const HTTP_CODES = {
    NOT_FOUND: 404,
    FORBIDDEN: 403,
    UNATHORIZED: 401
}