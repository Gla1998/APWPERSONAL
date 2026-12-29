export const ERROR_CODES = {
    INVALID_PARAMETER_CODE: 1,
    ITEM_NOT_FOUND_CODE: 2,
    UNAUTHENTICATED_CODE: 3,
    FORBIDDEN_CODE: 4,
    RAWG_API_ERROR_CODE: 5,
};

export default {
    INVALID_PARAMETER: (name, description) => ({
        code: ERROR_CODES.INVALID_PARAMETER_CODE,
        message: `Invalid argument ${name}`,
        description
    }),
    UNSUPPORTED_DATA_STORE: (name, description) => ({
        code: ERROR_CODES.INVALID_PARAMETER_CODE,
        message: `Unsupported DATA_STORE enviroment entry ${name}`,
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
    ELASTIC_ERROR: (description) => ({
        code: ERROR_CODES.FORBIDDEN_CODE,
        message: "Elastic Search fetch failed",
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
