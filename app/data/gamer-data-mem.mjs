import errors from './errors/errors.mjs';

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

  async function createUser(username) {
    const user = { id: crypto.randomUUID(), username, token: crypto.randomUUID() };
    usersByToken.set(user.token, user);
    return user;
  }

  async function getUserByToken(token) {
    return usersByToken.get(token);
  }

  async function createList(owner, { name, description }) {
    const list = { id: String(nextListId++), owner, name, description, games: [] };
    lists.set(list.id, list);
    return list;
  }

  async function getList(owner, listId) {
    return findOwnedList(owner, listId);
  }

  async function getLists(owner) {
    return [...lists.values()].filter((list) => list.owner === owner);
  }

  async function updateList(owner, listId, { name, description }) {
    const list = findOwnedList(owner, listId);
    if (!list) return undefined;
    if (name !== undefined) list.name = name;
    if (description !== undefined) list.description = description;
    return list;
  }

  async function deleteList(owner, listId) {
    if (!findOwnedList(owner, listId)) return false;
    return lists.delete(listId);
  }

  async function addGameToList(owner, listId, game, maxGames) {
    const list = findOwnedList(owner, listId);
    if (!list) return undefined;
    if (list.games.some((g) => g.gameId === game.gameId)) throw errors.DUPLICATE_GAME(game.gameId);
    if (list.games.length >= maxGames) throw errors.LIST_FULL(maxGames);
    list.games.push({ ...game });
    return list;
  }

  async function removeGameFromList(owner, listId, gameId) {
    const list = findOwnedList(owner, listId);
    if (!list) return undefined;
    const index = list.games.findIndex((g) => g.gameId === gameId);
    if (index === -1) return undefined;
    list.games.splice(index, 1);
    return list;
  }

//Helper-------------------------------------------------
  function findOwnedList(owner, listId) {
    const list = lists.get(listId);
    return list?.owner === owner ? list : undefined;
  }
}


