import errors from '../../web/errors/errors.mjs';
import { del, get, post, put } from './fetch-wrapper.mjs';
import createUriManager from './uri-manager.mjs';

const uri = createUriManager('users');

let indexReady;

async function ensureIndex() {
    if (!indexReady) {
        indexReady = put(uri.createIndex()).catch(error => {
            if (error.status === 400 && error.body?.error?.type === 'resource_already_exists_exception') return;
            indexReady = undefined;
            throw error;
        });
    }
    return indexReady;
}

/**
 * Looks up a stored user by ID.
 * @param {string} userId - User ID to look up.
 * @returns {Promise<object>} The matching user document.
 * @throws {object} A not-found error when the user is absent.
 */
export async function getUserById(userId) {
    const user = await findUser({ id: userId });
    if (!user) throw errors.ITEM_NOT_FOUND_CODE('User Not found', "user");
    return user;
}

/**
 * Applies a partial update to a user document.
 * @param {string} id - User document ID.
 * @param {object} userObj - Fields to update.
 * @returns {Promise<object>} The fields sent in the update.
 */
export async function updateUserInMem(id, userObj) {
    await ensureIndex();
    await post(uri.patch(id), { doc: { ...userObj } });
    return userObj;
}

/**
 * Checks that the user exists.
 * @param {string} id - User ID to look up.
 * @returns {Promise<object>} The user document if found.
 */
export async function validatesUserID(id) {
    return getUserById(id);
}

/**
 * Deletes a stored user document.
 * @param {string} id - User document ID.
 * @returns {Promise<void>} Resolves after Elasticsearch confirms deletion.
 */
export async function deleteUserInMem(id) {
    await ensureIndex();
    await del(uri.delete(id));
    return;
}

/**
 * Indexes a user document using the record's ID.
 * @param {{id: string, username: string, token: string}} hit - User record to save.
 * @returns {Promise<object>} The saved user record.
 */
export async function addUserToMem(hit) {
    await ensureIndex();
    await put(uri.get(hit.id), { ...hit });
    return hit;
}

async function findUser(term) {
    try {
        await ensureIndex();
        const filters = Object.entries(term).map(([field, value]) => (`${field}:${value}`));
        const result = await get(`${uri.getAll()}?q=${filters.join("&")}`);
        if (result.hits.total.value > 0) {
            const hit = result.hits.hits[0];
            return hit._source;
        }
    } catch (e) {
        console.log(e)
    }
    return undefined;
}

/**
 * Looks up the user associated with a bearer token.
 * @param {string} token - Submitted bearer token.
 * @returns {Promise<object>} The matching user document, including its ID.
 * @throws {object} A not-found error when no user matches.
 */
// export async function getUserIdByToken(token) {
//     const user = await findUser({ token: token });
//     if (!user) throw errors.ITEM_NOT_FOUND_CODE('Invalid token', "user");
//     return user;
// }

// export async function getUserIdByEmail(email) {
//     const user = await findUser({ email: email });
//     if (!user) throw errors.ITEM_NOT_FOUND_CODE('Invalid email', "user");
//     return user;
// }

export async function getUserByField(field, value) {
    const user = await findUser({ [field]: value });
    if (!user) throw errors.ITEM_NOT_FOUND_CODE('Invalid email', "user");
    return user;
}
