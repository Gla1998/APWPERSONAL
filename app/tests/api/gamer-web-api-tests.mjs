import assert from "node:assert/strict";
import express from "express";
import createWebApi from "../../api/gamer-web-api.mjs";
import createServices from "../../services/gamer-services.mjs";
import createGamerData from "../../data/gamer-data-mem.mjs";
import { notFoundHandler, errorHandler } from "../../errors/map-to-http-errors.mjs";

// Fake RAWG module, so the tests need no network or API key.
const fakeRawgData = {
  fetchRawgGames: async () => ({ results: [{ id: 1, name: "Game 1" }] }),
  fetchGameById: async (id) => ({ id: Number(id), name: `Game ${id}` }),
};

describe("gamer-web-api", () => {
  let server, baseUrl, token;

  // Starts the real app (with in-memory data and fake RAWG) on a free port.
  before((done) => {
    const app = express();
    app.use(createWebApi(createServices(fakeRawgData, createGamerData())));
    app.use(notFoundHandler);
    app.use(errorHandler);
    server = app.listen(0, () => {
      baseUrl = `http://localhost:${server.address().port}`;
      done();
    });
  });

  after((done) => server.close(done));

  function send(method, path, body, authToken) {
    return fetch(baseUrl + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(authToken && { Authorization: `Bearer ${authToken}` }),
      },
      body: body && JSON.stringify(body),
    });
  }

  it("creates a user", async () => {
    const res = await send("POST", "/users", { username: "ana" });
    assert.equal(res.status, 201);
    token = (await res.json()).token;
    assert.ok(token);
  });

  it("lists games and gets a game", async () => {
    assert.equal((await send("GET", "/games")).status, 200);
    const res = await send("GET", "/games/7");
    assert.equal((await res.json()).name, "Game 7");
  });

  it("rejects list requests without a valid token", async () => {
    assert.equal((await send("GET", "/gameLists")).status, 401);
    assert.equal((await send("GET", "/gameLists", null, "wrong")).status, 401);
  });

  it("creates, edits and gets a list", async () => {
    const created = await send("POST", "/gameLists", { name: "Favs" }, token);
    assert.equal(created.status, 201);
    const { id } = await created.json();

    const edited = await send("PUT", `/gameLists/${id}`, { name: "New", description: "d" }, token);
    assert.equal((await edited.json()).name, "New");

    const res = await send("GET", `/gameLists/${id}`, null, token);
    assert.equal((await res.json()).description, "d");
  });

  it("adds and removes a game, then deletes the list", async () => {
    const { id } = await (await send("POST", "/gameLists", { name: "Mine" }, token)).json();

    const added = await send("POST", `/gameLists/${id}/games`, { gameId: 1 }, token);
    assert.equal(added.status, 201);
    assert.equal((await added.json()).games[0].gameName, "Game 1");

    assert.equal((await send("DELETE", `/gameLists/${id}/games/1`, null, token)).status, 204);
    assert.equal((await send("DELETE", `/gameLists/${id}`, null, token)).status, 204);
    assert.equal((await send("GET", `/gameLists/${id}`, null, token)).status, 404);
  });

  it("answers errors as problem+json", async () => {
    const res = await send("GET", "/nothing");
    assert.equal(res.status, 404);
    assert.match(res.headers.get("content-type"), /application\/problem\+json/);
  });
});
