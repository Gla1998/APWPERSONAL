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


//addUserToMem

//updateUserInMem
//deleteUserInMem
//validatesTokenFromUser
//validatesUserID

export async function getUserById(userId) {
    const user = await findUser({ id: userId });
    if (!user) throw errors.ITEM_NOT_FOUND_CODE('User Not found', "user");
    return user;
}

export async function updateUserInMem(id, userObj) {
    await ensureIndex();
    await post(uri.patch(id), { doc: { ...userObj } });
    return userObj;
}

export async function deleteUserInMem(id) {
    await ensureIndex();
    await del(uri.delete(id));
    return;
}

export async function addUserToMem(hit) {
    await ensureIndex();
    await put(uri.get(hit.id), { ...hit });
    return hit;
}

async function findUser(term) {
    await ensureIndex();
    const filters = Object.entries(term).map(([field, value]) => (`${field}:${value}`));
    const result = await get(`${uri.getAll()}?q=${filters.join("&")}`);
    if (result.hits.total.value > 0) {
        const hit = result.hits.hits[0];
        return hit._source;
    }
    return undefined;
}

export async function getUserIdByToken(token) {
    const user = await findUser({ token: token });
    if (!user) throw errors.ITEM_NOT_FOUND_CODE('Invalid token', "user");
    return user;
}