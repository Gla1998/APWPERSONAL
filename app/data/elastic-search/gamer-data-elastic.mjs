import crypto from "node:crypto";
import errors from "../../errors/errors.mjs";
import createFetchWrapper from "./helpers/fetch-wrapper.mjs";
import createUriManager from "./helpers/uri-manager.mjs";

const DEFAULT_ELASTIC_URL = "http://localhost:9200";
const USERS_INDEX = "gamer_users";
const LISTS_INDEX = "gamer_lists";
const REQUEST_TIMEOUT_MS = 5000;
const MAX_LISTS_PER_USER = 10000; // Elasticsearch's default `index.max_result_window`

// Explicit mappings. `games` is a map keyed by game id: without `enabled: false`, Elasticsearch
// would create one mapped field per game id ever stored (mapping explosion).
const INDEX_MAPPINGS = {
  [USERS_INDEX]: {
    properties: {
      id: { type: "keyword" },
      username: { type: "keyword" },
      token: { type: "keyword" },
    },
  },
  [LISTS_INDEX]: {
    properties: {
      id: { type: "keyword" },
      owner: { type: "keyword" },
      name: { type: "text" },
      description: { type: "text" },
      games: { type: "object", enabled: false },
    },
  },
};

/**
 * Elasticsearch data module for users and game lists.
 * Same asynchronous contract as gamer-data-mem.mjs; talks to Elasticsearch's HTTP API through
 * fetch-wrapper.mjs (transport, timeout, error mapping) and uri-manager.mjs (URLs).
 *
 * Failures of Elasticsearch are reported as STORE_UNAVAILABLE (503) or STORE_TIMEOUT (504).
 */
export default function createGamerElasticData({
  baseUrl = process.env.ELASTICSEARCH_URL || DEFAULT_ELASTIC_URL,
  apiKey = process.env.ELASTICSEARCH_API_KEY,
  username = process.env.ELASTICSEARCH_USERNAME,
  password = process.env.ELASTICSEARCH_PASSWORD,
  fetchFn = globalThis.fetch,
} = {}) {
  const headers = { "Content-Type": "application/json" };
  if (apiKey) {
    headers.Authorization = `ApiKey ${apiKey}`;
  } else if (username && password) {
    headers.Authorization = `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}`;
  }

  const http = createFetchWrapper({ fetchFn, headers, timeoutMs: REQUEST_TIMEOUT_MS });
  const uris = {
    [USERS_INDEX]: createUriManager(USERS_INDEX, baseUrl),
    [LISTS_INDEX]: createUriManager(LISTS_INDEX, baseUrl),
  };

  let indicesReady; // Promise, created on first use

  return {
    createUser,
    getUserByToken,
    createList,
    getList,
    getLists,
    updateList,
    deleteList,
    addGameToList,
    removeGameFromList,
  };

  async function createUser(userName) {
    const user = {
      id: crypto.randomUUID(),
      username: userName,
      token: crypto.randomUUID(),
    };
    await saveDoc(USERS_INDEX, user.token, user);
    return user;
  }

  async function getUserByToken(token) {
    if (!token) return undefined;
    const doc = await getDoc(USERS_INDEX, token);
    return doc?.found ? doc._source : undefined;
  }

  async function createList(owner, { name, description }) {
    const list = { id: crypto.randomUUID(), owner, name, description, games: {} };
    await saveDoc(LISTS_INDEX, list.id, list);
    return list;
  }

  async function getList(owner, listId) {
    const doc = await getDoc(LISTS_INDEX, listId);
    if (!doc?.found) return undefined;
    const list = doc._source;
    return list.owner === owner ? list : undefined;
  }

  async function getLists(owner) {
    const result = await http.post(
      uris[LISTS_INDEX].getAll(),
      {
        size: MAX_LISTS_PER_USER,
        query: {
          bool: {
            should: [
              { term: { owner } },
              { term: { "owner.keyword": owner } },
            ],
            minimum_should_match: 1,
          },
        },
      },
      { allowNotFound: true },
    );
    if (!result?.hits?.hits) return [];
    return result.hits.hits
      .map((hit) => hit._source)
      .filter((list) => list.owner === owner);
  }

  async function updateList(owner, listId, { name, description }) {
    const existing = await getList(owner, listId);
    if (!existing) return undefined;
    if (name !== undefined) existing.name = name;
    if (description !== undefined) existing.description = description;
    await saveDoc(LISTS_INDEX, listId, existing);
    return existing;
  }

  async function deleteList(owner, listId) {
    const existing = await getList(owner, listId);
    if (!existing) return false;
    await http.del(uris[LISTS_INDEX].delete(listId), { allowNotFound: true });
    return true;
  }

  async function addGameToList(owner, listId, game, maxGames) {
    const list = await getList(owner, listId);
    if (!list) return undefined;
    list.games ??= {};
    if (Object.hasOwn(list.games, game.gameId)) {
      throw errors.DUPLICATE_GAME(game.gameName);
    }
    if (Object.keys(list.games).length >= maxGames) {
      throw errors.LIST_FULL(maxGames);
    }
    list.games[game.gameId] = game;
    await saveDoc(LISTS_INDEX, listId, list);
    return list;
  }

  async function removeGameFromList(owner, listId, gameId) {
    const list = await getList(owner, listId);
    if (!list) return undefined;
    list.games ??= {};

    const key = String(gameId);
    if (!Object.hasOwn(list.games, key)) return undefined;
    delete list.games[key];
    
    await saveDoc(LISTS_INDEX, listId, list);
    return list;
  }

  // Helpers -----------------------------------------------------------------

  async function getDoc(index, id) {
    await ensureIndices();
    return http.get(uris[index].get(id), { allowNotFound: true });
  }

  async function saveDoc(index, id, payload) {
    await ensureIndices();
    return http.put(uris[index].put(id), payload);
  }

  // Creates the indices with their mappings once; an index that already exists is left as is.
  function ensureIndices() {
    indicesReady ??= Promise.all(
      Object.entries(INDEX_MAPPINGS).map(([index, mappings]) =>
        http.put(uris[index].createIndex(), { mappings }, { allowAlreadyExists: true }),
      ),
    ).catch((err) => {
      indicesReady = undefined; // try again on the next operation
      throw err;
    });
    return indicesReady;
  }
}
