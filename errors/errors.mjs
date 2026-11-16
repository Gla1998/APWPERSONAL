export const ERROR_CODES = {
    INVALID_PARAMETER_CODE: 1,
    ITEM_NOT_FOUND_CODE: 2,
    UNAUTHENTICATED_CODE: 3,
    FORBIDDEN_CODE: 4,
    RAWG_API_ERROR_CODE: 5,
};

/***
 * Template a segurir
 */
export default {
    INVALID_PARAMETER: (name, description) => ({
        code: ERROR_CODES.INVALID_PARAMETER_CODE,
        message: `Invalid argument ${name}`,
        description
    }),
    ITEM_NOT_FOUND_CODE: (description, item) => ({
        code: ERROR_CODES.ITEM_NOT_FOUND_CODE,
        message: `${item} not found`,
        description
    }),
    UNAUTHENTICATED: (description) => ({
        code: ERROR_CODES.UNAUTHENTICATED_CODE,
        message: "Authentication required",
        description
    }),
    FORBIDDEN: (description) => ({
        code: ERROR_CODES.FORBIDDEN_CODE,
        message: "Access forbidden",
        description
    }),
    RAWG_API_ERROR: (description) => ({
        code: ERROR_CODES.RAWG_API_ERROR_CODE,
        message: "External Server Error",
        description
    }),
}
