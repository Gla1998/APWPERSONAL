import errors from "../../web/errors/errors.mjs";
import { readJSONFromFile, writeJSONInFile } from "./storage-utils-funcs.mjs";

const listsStorageFileName = "lists.json";
let lists = [];

/**
 * Adds a list to memory with a generated ID.
 * @param {string} userId - Owner ID.
 * @param {Object} listObj - List fields.
 * @returns {Promise<Object>} Created list.
 */
async function addListToMem(newListObj) {
  lists = [...lists, { ...newListObj, games: {} }];
  return newListObj;
}

/**
 * Merges fields into a list matching the owner and list IDs.
 * @param {string} userId - Owner ID.
 * @param {string} listId - List ID.
 * @param {Object} listObj - Fields to update.
 * @returns {Promise<Object|undefined>} List with the supplied ID, or undefined.
 */
async function updateListInMem(userId, listId, listObj) {
  const updatedLists = lists.map((list) =>
    list.id == listId && list.userId == userId ? { ...list, ...listObj } : list,
  );
  lists = [...updatedLists];

  return lists.find((list) => list.id == listId && list.userId == userId);
}

/**
 * Removes a list matching the owner and list IDs.
 * @param {string} userId - Owner ID.
 * @param {string} listId - List ID.
 * @returns {Promise<void>} Resolves after removal.
 */
async function deleteListInMem(userId, listId) {
  const updatedLists = lists.filter(
    (list) => !(list.userId == userId && list.id == listId),
  );
  lists = [...updatedLists];
}

/**
 * Finds a list belonging to a user.
 * @param {string} userId - Owner ID.
 * @param {string} listId - List ID.
 * @returns {Promise<Object|undefined>} Matching list, or undefined.
 */
async function fetchListByIdFromMem(userId, listId) {
  return lists.find((list) => list.userId == userId && list.id == listId);
}

/**
 * Finds a user's lists; rejects if none exist.
 * @param {string} userId - Owner ID.
 * @returns {Promise<Object[]>} Matching lists.
 */
async function fetchUserListsFromMem(userId) {
  const foundUserLists = lists.filter((list) => list.userId == userId);
  return foundUserLists;
}

/**
 * Appends a game to a stored list.
 * @param {string} userId - User ID.
 * @param {string} listId - List ID.
 * @param {Object} gameData - Game data module or game fields.
 * @returns {Promise<Object>} Resulting game or list.
 */
async function addNewGameToUserList(userId, listId, gameData) {
  const userList = await fetchListByIdFromMem(userId, listId);
  if (!userList)
    throw errors.ITEM_NOT_FOUND_CODE("No user list found", "listId");

  let userGames = userList.games;
  if (Object.hasOwn(userGames, gameData.id))
    throw errors.FORBIDDEN("Game already on the list");
  if (Object.keys(userGames).length >= 10)
    throw errors.FORBIDDEN("List already has 10 games");

  userGames[gameData.id] = gameData;

  return userList;
}

/**
 * Removes a game from a stored list.
 * @param {string} userId - User ID.
 * @param {string} listId - List ID.
 * @param {number} gameId - Game ID.
 * @returns {Promise<Object>} Remaining games keyed by ID.
 */
async function removeNewGameToUserList(userId, listId, gameId) {
  const userList = await fetchListByIdFromMem(userId, listId);
  if (!userList)
    throw errors.ITEM_NOT_FOUND_CODE("No user list found", "listId");

  const userGames = userList.games;
  if (!Object.hasOwn(userGames, gameId))
    throw errors.FORBIDDEN("Game not on the list");

  delete userGames[gameId];
  return userGames;
}

/**
 * Reads all lists from lists.json.
 *
 * @returns {Promise<Object[]>} Stored lists, or an empty array for an empty file.
 */
async function loadListsFromFileSystem() {
  const loadedLists = (await readJSONFromFile(listsStorageFileName)) ?? [];
  lists = loadedLists.map((list) =>
    Array.isArray(list.games)
      ? {
          ...list,
          games: Object.fromEntries(
            list.games
              .filter(Boolean) //skips falsy elements -- undefined or null
              .map((game) => [game.id, game]),
          ),
        }
      : list,
  );
  return lists;
}

/**
 * Writes in-memory lists to lists.json.
 * @returns {Promise<void>} Resolves after completion.
 */
function saveListsToFileSystem() {
  return writeJSONInFile(listsStorageFileName, lists);
}

export {
  addListToMem,
  updateListInMem,
  deleteListInMem,
  fetchListByIdFromMem,
  fetchUserListsFromMem,
  addNewGameToUserList,
  removeNewGameToUserList,
  loadListsFromFileSystem,
  saveListsToFileSystem,
};
