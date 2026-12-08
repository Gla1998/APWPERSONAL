import errors from '../../web/errors/errors.mjs';
import { get, post, del, put } from './fetch-wrapper.mjs';
import createUriManager from './uri-manager.mjs';

const uri = createUriManager('lists');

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

async function readList(userId, listId) {
    await ensureIndex();
    let document;
    try {
        document = await get(uri.get(listId));
    } catch (error) {
        if (error.status === 404) throw errors.ITEM_NOT_FOUND_CODE(listId, "list");
        throw error;
    }
    if (!document.found || document._source?.userId !== userId) {
        throw errors.ITEM_NOT_FOUND_CODE(listId, "list");
    }
    return document._source;
}

function toPublicList({ userId, ...list }) {
    return list;
}


async function addListToMem(list) {
    await ensureIndex();
    await put(uri.get(list.id), { ...list });
    return list;
}


async function saveList(list) {
    await ensureIndex();
    await put(uri.update(list.id), list);
    return list;
}

async function fetchUserListsFromMem(userId) {
    await ensureIndex();
    const result = await post(uri.getAll(), {
        size: 10000,
        query: { term: { userId } }
    });
    return result.hits.hits.map(hit => toPublicList(hit._source));
}

async function getListById(userId, listId) {
    return toPublicList(await readList(userId, listId));
}

async function createList(userId, name) {
    const list = { id: Date.now(), userId, name, items: [] };
    await ensureIndex();
    await put(uri.create(list.id), list);
    return toPublicList(list);
}

async function updateList(userId, listId, patch) {
    const list = await readList(userId, listId);
    if (patch?.name) list.name = String(patch.name);
    await saveList(list);
    return toPublicList(list);
}

async function deleteList(userId, listId) {
    await readList(userId, listId);
    await del(uri.delete(listId));
    return { success: true };
}

async function addItem(userId, listId, itemData) {
    const list = await readList(userId, listId);
    const item = { id: Date.now(), name: itemData.name, quantity: itemData.quantity, bought: false };
    list.items.push(item);
    await saveList(list);
    return item;
}

async function deleteItem(userId, listId, itemId) {
    const list = await readList(userId, listId);
    const index = list.items.findIndex(item => item.id === Number(itemId));
    if (index === -1) throw errors.ITEM_NOT_FOUND_CODE(itemId, "list");
    list.items.splice(index, 1);
    await saveList(list);
    return { success: true };
}

export { addListToMem, fetchUserListsFromMem, getListById, createList, updateList, deleteList, addItem, deleteItem };