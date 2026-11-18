import errors from '../errors/errors.mjs';

/**
 * In-memory data module for users and game lists.
 *
 * Every operation returns a Promise, so a real database module can replace this one without
 * touching the services. Data only lives while the process runs.
 *
 * Lists belong to an `owner` (the user id): another user's list behaves as if it didn't exist.
 */
export default function () {
  const usersByToken = new Map();
  const lists = new Map();
  let nextListId = 1;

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

  // Creates a user with a random id and a random UUID token.
  async function createUser(username) {
    const user = { id: crypto.randomUUID(), username, token: crypto.randomUUID() };
    usersByToken.set(user.token, user);
    return user;
  }

  // Finds the user that owns the token; undefined if there is none.
  async function getUserByToken(token) {
    return usersByToken.get(token);
  }

  // Creates an empty list for the owner; list ids are sequential strings.
  async function createList(owner, { name, description }) {
    const list = { id: String(nextListId++), owner, name, description, games: [] };
    lists.set(list.id, list);
    return list;
  }

  // Gets one list, only if the owner owns it.
  async function getList(owner, listId) {
    return findOwnedList(owner, listId);
  }

  // Gets all the lists of the owner (empty array if none).
  async function getLists(owner) {
    return [...lists.values()].filter((list) => list.owner === owner);
  }

  // Updates name and/or description; fields left undefined are kept.
  async function updateList(owner, listId, { name, description }) {
    const list = findOwnedList(owner, listId);
    if (!list) return undefined;
    if (name !== undefined) list.name = name;
    if (description !== undefined) list.description = description;
    return list;
  }

  // Deletes a list; returns whether something was deleted.
  async function deleteList(owner, listId) {
    if (!findOwnedList(owner, listId)) return false;
    return lists.delete(listId);
  }

  /**
   * Adds a copy of the game to the list.
   *
   * - List doesn't exist: returns undefined.
   * - Already in the list: fails with DUPLICATE_GAME.
   * - List already has `maxGames`: fails with LIST_FULL.
   */
  async function addGameToList(owner, listId, game, maxGames) {
    const list = findOwnedList(owner, listId);
    if (!list) return undefined;
    if (list.games.some((g) => g.gameId === game.gameId)) throw errors.DUPLICATE_GAME(game.gameId);
    if (list.games.length >= maxGames) throw errors.LIST_FULL(maxGames);
    list.games.push({ ...game });
    return list;
  }

  /** Removes a game from a list. 
  * returns the list, or undefined if the list or the game in it doesn't exist.
  */
  async function removeGameFromList(owner, listId, gameId) {
    const list = findOwnedList(owner, listId);
    if (!list) return undefined;
    const index = list.games.findIndex((g) => g.gameId === gameId);
    if (index === -1) return undefined;
    list.games.splice(index, 1);
    return list;
  }


  //Helpers-----------------------------------------------------
  
  // Looks a list up by id and only returns it if the owner owns it.
  function findOwnedList(owner, listId) {
    const list = lists.get(listId);
    return list?.owner === owner ? list : undefined;
  }
}
