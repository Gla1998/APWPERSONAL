export const ERROR_CODES = {
    INVALID_PARAMETER_CODE: 1,
    ITEM_NOT_FOUND_CODE: 2,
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
}