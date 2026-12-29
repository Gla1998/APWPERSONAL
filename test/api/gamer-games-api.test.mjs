import { test } from "node:test";
import { assert } from "chai";
import createGamesRouter from "../../web/api/gamer-rawg-api.mjs";
import errors from "../../web/errors/errors.mjs";
import { routerRequest } from "./router-request.mjs";

const game = { id: 42, name: "Portal" };

for (const [label, query, args] of [
  [
    "with filters",
    {
      search: "Portal 2",
      genres: "puzzle",
      platforms: "4",
      page: 2,
      pageSize: 10,
    },
    ["Portal 2", "puzzle", "4", "2", "10"],
  ],
  ["without filters", {}, ["", "", "", "", ""]],
]) {
  test(`GET /games ${label} calls the search service`, async (t) => {
    const fetchRawgGameWithFilters = t.mock.fn(async () => [game]);
    const api = routerRequest(
      "/games",
      createGamesRouter({ fetchRawgGameWithFilters }),
    );

    const { body } = await api.get("/games").query(query).expect(200);

    assert.deepEqual(
      fetchRawgGameWithFilters.mock.calls.map((call) => call.arguments),
      [args],
    );
    assert.deepEqual(body, { success: 200, statusCode: 200, data: [game] });
  });
}

test("GET /games/:id converts the route parameter to a number", async (t) => {
  const fetchRawgGameById = t.mock.fn(async () => game);
  const api = routerRequest("/games", createGamesRouter({ fetchRawgGameById }));

  const { body } = await api.get("/games/42").expect(200);

  assert.deepEqual(
    fetchRawgGameById.mock.calls.map((call) => call.arguments),
    [[42]],
  );
  assert.deepEqual(body.data, game);
});

test("GET /games rejects unsupported filters before searching", async (t) => {
  const fetchRawgGameWithFilters = t.mock.fn();
  const api = routerRequest(
    "/games",
    createGamesRouter({ fetchRawgGameWithFilters }),
  );

  const { body } = await api.get("/games?limit=5").expect(400);

  assert.include(body, {
    status: 400,
    title: "Bad Request",
    instance: "/games?limit=5",
  });
  assert.include(body.detail, "limit");
  assert.strictEqual(fetchRawgGameWithFilters.mock.callCount(), 0);
});

test("GET /games/:id formats an async service failure through the error middleware", async () => {
  const api = routerRequest(
    "/games",
    createGamesRouter({
      fetchRawgGameById: async () => {
        throw errors.RAWG_API_ERROR("Game lookup failed");
      },
    }),
  );

  const { body } = await api
    .get("/games/42")
    .expect(400)
    .expect("Content-Type", /application\/problem\+json/);

  assert.deepEqual(body, {
    status: 400,
    title: "Bad RAWG request",
    detail: "Game lookup failed: External Server Error",
    instance: "/games/42",
  });
});
