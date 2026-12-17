import { fetchRawgGameById, fetchRawgGameWithFilters, fetchRawgGenres, fetchRawgPlatforms } from '../rawg-api.mjs';
import { get, put } from './fetch-wrapper.mjs';
import createUriManager from './uri-manager.mjs';


const gamesUri = createUriManager('rawg-games');
const platformsUri = createUriManager('platforms');
const genresUri = createUriManager('genres');

let indexReady;

async function ensureIndex(uri) {
    if (!indexReady) {
        indexReady = put(uri.createIndex()).catch(error => {
            if (error.status === 400 && error.body?.error?.type === 'resource_already_exists_exception') {
                return;
            }
            indexReady = undefined;
            throw error;
        });
    }
    return indexReady;
}


async function readValue(uri, id) {
    await ensureIndex(uri);
    let document;
    try {
        document = await get(uri.get(id));
    } catch (error) {
        return [];
    }
    return document._source;
}

async function readValues(uri) {
    await ensureIndex(uri);
    let document;
    try {
        document = await get(uri.getAll(), 500);
    } catch (error) {
        return [];
    }
    return document.hits.hits.map(hits => hits._source);
}


/**
 * Indexes a catalog record by its RAWG ID.
 * @param {object} uri - URI manager for the target index.
 * @param {{id: number}} object - RAWG record to index.
 * @returns {Promise<void>} Resolves after Elasticsearch acknowledges the write.
 */
export async function saveValue(uri, object) {
    await ensureIndex(uri);
    await put(uri.get(object.id), { ...object })
}

async function fetchValues(uri, action) {
    const data = await action()
    const fetchedData = data.results;
    if (!fetchedData) return [];
    fetchedData.forEach(async element => {
        await saveValue(uri, element)
    });
    return fetchedData
}





//
//  PLATFORMS
//
export async function fetchPlatforms() {
    return fetchValues(platformsUri, fetchRawgPlatforms);
}


/**
 * Reads the cached platform catalog.
 * @returns {Promise<object[]|undefined>} Cached platforms, or undefined when none are available.
 */
export async function getCachedPlatforms() {
    await ensureIndex(platformsUri);
    const platforms = await readValues(platformsUri);
    return platforms.length != 0 ? platforms : undefined
}


//
//  GENRES
//
export async function fetchGenres() {
    return fetchValues(genresUri, fetchRawgGenres);
}


/**
 * Reads the cached genre catalog.
 * @returns {Promise<object[]|undefined>} Cached genres, or undefined when none are available.
 */
export async function getCachedGenres() {
    await ensureIndex(genresUri);
    const genres = await readValues(genresUri)
    return genres.length != 0 ? genres : undefined
}


// GAMES

/**
 * Looks up a game in the Elasticsearch cache.
 * @param {number} gameId - RAWG game ID.
 * @returns {Promise<object|Array>} The stored game, or an empty array when the cache read fails.
 */
export async function getGameById(gameId) {
    return await readValue(gamesUri, gameId)
}


/**
 * Searches RAWG and indexes the games from the returned page.
 * @param {string[]} [queryParams] - RAWG query string fragments.
 * @returns {Promise<object>} The RAWG page, including its results and pagination fields.
 */
export async function fetchGameWithFilters(queryParams = []) {
    let query = "";
    if (queryParams.length > 0) {
        query += `&${queryParams.join("&")}`;
    }
    const reply = await fetchRawgGameWithFilters(queryParams)
    await storeRawgGamesToCache(reply.results)
    return reply;
}
export async function fetchGameById(gameId) {
    return fetchRawgGameById(gameId)
        .then(storeRawgGamesToCache);
}

async function storeRawgGamesToCache(games) {
    const gamePromises = games.map(game =>
        saveValue(gamesUri, game)
    )
    return Promise.all(gamePromises);;
}
