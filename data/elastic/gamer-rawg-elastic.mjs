import { fetchRawgGenres, fetchRawgPlatforms } from '../rawg-api.mjs';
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
 * Retrieves a game by ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object>} Resulting game or list.
 */
export async function getCachedPlatforms() {
    await ensureIndex(platformsUri);
    const platforms = await readValues(platformsUri);
    return platforms.length != 0 ? platforms : undefined
}

/**
 * Retrieves a game by ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object>} Resulting game or list.
 */
export async function saveValue(uri, object) {
    await ensureIndex(uri);
    await put(uri.get(object.id), { ...object })
}

/**
 * Retrieves a game by ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object>} Resulting game or list.
 */
export async function getCachedGenres() {
    await ensureIndex(genresUri);
    const genres = await readValues(genresUri)
    return genres.length != 0 ? genres : undefined
}

export async function fetchPlatforms() {
    return fetchRawgPlatforms()
        .then(data => data.results).then(
            (fetchedPlatform) => {
                fetchedPlatform.forEach(async element => {
                    await saveValue(platformsUri, element)
                });
                return fetchedPlatform
            })
}

export async function fetchGenres() {
    return fetchRawgGenres()
        .then(data => data.results).then(
            (fetchedGenres) => {
                fetchedGenres.forEach(async element => {
                    await saveValue(genresUri, element)
                });
                return fetchedGenres
            })
}