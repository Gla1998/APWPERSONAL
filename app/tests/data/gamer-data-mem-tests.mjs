import assert from "node:assert/strict";
import createGamerData from "../../data/gamer-data-mem.mjs";

describe("gamer-data-mem", () => {
  let data, user;

  beforeEach(async () => {
    data = createGamerData();
    user = await data.createUser("ana");
  });

  it("creates a user and finds it by token", async () => {
    assert.equal(user.username, "ana");
    assert.equal((await data.getUserByToken(user.token)).id, user.id);
  });

  it("returns undefined for an unknown token", async () => {
    assert.equal(await data.getUserByToken("wrong"), undefined);
  });

  it("creates, gets and lists lists", async () => {
    const list = await data.createList(user.id, { name: "A", description: "d" });
    assert.equal((await data.getList(user.id, list.id)).name, "A");
    assert.equal((await data.getLists(user.id)).length, 1);
  });

  it("updates and deletes a list", async () => {
    const list = await data.createList(user.id, { name: "A", description: "d" });
    const updated = await data.updateList(user.id, list.id, { name: "B", description: "e" });
    assert.equal(updated.name, "B");

    assert.equal(await data.deleteList(user.id, list.id), true);
    assert.equal(await data.getList(user.id, list.id), undefined);
  });

  it("does not give a list to another user", async () => {
    const list = await data.createList(user.id, { name: "A", description: "" });
    assert.equal(await data.getList("someone-else", list.id), undefined);
    assert.equal(await data.deleteList("someone-else", list.id), false);
  });

  it("adds and removes a game", async () => {
    const list = await data.createList(user.id, { name: "A", description: "" });
    const game = { gameId: 1, gameName: "Game 1" };

    await data.addGameToList(user.id, list.id, game, 10);
    assert.equal((await data.getList(user.id, list.id)).games[1].gameName, "Game 1");

    await data.removeGameFromList(user.id, list.id, 1);
    assert.deepEqual((await data.getList(user.id, list.id)).games, {});
  });

  it("rejects a duplicate game and a full list", async () => {
    const list = await data.createList(user.id, { name: "A", description: "" });
    await data.addGameToList(user.id, list.id, { gameId: 1, gameName: "Game 1" }, 2);

    await assert.rejects(
      data.addGameToList(user.id, list.id, { gameId: 1, gameName: "Game 1" }, 2),
      { code: "DUPLICATE_GAME" },
    );

    await data.addGameToList(user.id, list.id, { gameId: 2, gameName: "Game 2" }, 2);
    await assert.rejects(
      data.addGameToList(user.id, list.id, { gameId: 3, gameName: "Game 3" }, 2),
      { code: "LIST_FULL" },
    );
  });
});
