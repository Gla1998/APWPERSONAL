import assert from "node:assert/strict";
import createServices from "../../services/gamer-services.mjs";
import createGamerData from "../../data/gamer-data-mem.mjs";

// Fake RAWG module, so the tests need no network or API key.
const fakeRawgData = {
  fetchRawgGames: async () => ({ results: [{ id: 1, name: "Game 1" }] }),
  fetchGameById: async (id) => ({
    id: Number(id),
    name: `Game ${id}`,
    releaseDate: "2020-01-01",
    backgroundImage: null,
  }),
};

describe("gamer services", () => {
  let services, token, listId;

  // A new user with one empty list before each test.
  beforeEach(async () => {
    services = createServices(fakeRawgData, createGamerData());
    token = (await services.createUser("ana")).token;
    listId = (await services.createList(token, { name: "Favourites" })).id;
  });

  it("creates a user with a token", async () => {
    const user = await services.createUser("bob");
    assert.equal(user.username, "bob");
    assert.ok(user.token);
  });

  it("rejects an empty username", async () => {
    await assert.rejects(services.createUser(""), { code: "INVALID_PARAMETER" });
  });

  it("rejects an invalid token", async () => {
    await assert.rejects(services.getUserLists("wrong"), { code: "UNAUTHENTICATED" });
  });

  it("lists and gets games", async () => {
    assert.equal((await services.getGames({})).results.length, 1);
    assert.equal((await services.getGameDetails(5)).name, "Game 5");
  });

  it("gets the user's lists", async () => {
    const lists = await services.getUserLists(token);
    assert.deepEqual(lists, [{ id: listId, name: "Favourites", description: "" }]);
  });

  it("edits a list", async () => {
    await services.editList(token, listId, { name: "New name", description: "New" });
    const list = await services.getListById(token, listId);
    assert.equal(list.name, "New name");
    assert.equal(list.description, "New");
  });

  it("deletes a list", async () => {
    await services.deleteList(token, listId);
    await assert.rejects(services.getListById(token, listId), { code: "NOT_FOUND" });
  });

  it("adds and removes a game", async () => {
    const list = await services.addGameToList(token, listId, 1);
    assert.equal(list.games[0].gameName, "Game 1");

    await services.removeGameFromList(token, listId, 1);
    assert.equal((await services.getListById(token, listId)).games.length, 0);
  });

  it("does not add the same game twice", async () => {
    await services.addGameToList(token, listId, 1);
    await assert.rejects(services.addGameToList(token, listId, 1), { code: "DUPLICATE_GAME" });
  });

  it("does not allow more than 10 games", async () => {
    for (let id = 1; id <= 10; id++) {
      await services.addGameToList(token, listId, id);
    }
    await assert.rejects(services.addGameToList(token, listId, 11), { code: "LIST_FULL" });
  });
});
