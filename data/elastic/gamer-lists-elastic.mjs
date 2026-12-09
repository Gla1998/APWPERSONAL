import errors from '../../web/errors/errors.mjs';
import { mapGamesResultsToList } from '../rawg-api.mjs';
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


export async function addListToMem(list) {
    await ensureIndex();
    await put(uri.get(list.id), { ...list });
    return list;
}

export async function fetchUserListsFromMem(userId) {
    await ensureIndex();
    const lists = await findList({ userId: userId });
    return lists;
}

export async function fetchListByIdFromMem(userId, listId) {
    await ensureIndex();
    const list = await readList(userId, listId);
    return list;
}

export async function updateListInMem(userId, listId, listValuesObj) {
    await ensureIndex();

    const list = await readList(userId, listId);
    if (!list) throw errors.ITEM_NOT_FOUND_CODE("Unable to find resource", "list");
    const response = await post(uri.patch(listId), { doc: { ...listValuesObj } });
    return listValuesObj;
}

export async function deleteListInMem(userId, listId) {
    await ensureIndex();

    const list = await readList(userId, listId);
    if (!list) throw errors.ITEM_NOT_FOUND_CODE("Unable to find resource", "list");
    await del(uri.delete(listId));
    return;
}


async function readList(userId, listId) {
    const document = await readListDocument(userId, listId);
    return document._source;
}

async function readListDocument(userId, listId) {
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
    return document;
}

function toPublicList({ userId, ...list }) {
    return list;
}

async function findList(term) {
    await ensureIndex();
    const filters = Object.entries(term).map(([field, value]) => (`${field}:${value}`));
    const result = await get(`${uri.getAll()}?q=${filters.join("&")}`);

    if (result.hits.total.value > 0) {
        return result.hits.hits.map(hit => hit._source);
    }
    return undefined;
}

export async function addNewGameToUserList(userId, listId, gameData) {
    const userList = await fetchListByIdFromMem(userId, listId)
    if (!userList) throw errors.ITEM_NOT_FOUND_CODE("No user list found", "listId")

    let userGames = userList.games;
    if (userGames.length >= 10) throw errors.FORBIDDEN("List already has 10 games")

    const gameFound = userGames.find(game => game.id == gameData.id)
    if (gameFound) throw errors.FORBIDDEN("Game already in the List")

    userGames = [...userGames, mapGamesResultsToList(gameData)];
    return updateListInMem(userId, listId, { games: userGames })
}

export async function removeNewGameToUserList(userId, listId, gameId) {
    const list = await readList(userId, listId);

    const gameToRemove = list.games.find(game => game.id == gameId)
    if (!gameToRemove) throw errors.FORBIDDEN("Game not on the list");

    list.games = list.games.filter(game => game.id != gameToRemove.id);

    await put(`${uri.put(listId)}`, list);
    return list;
}
