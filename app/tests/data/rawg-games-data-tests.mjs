import assert from "node:assert/strict";
import createRawgData from "../../data/rawg-games-data.mjs";

describe("rawg-games-data", () => {
  const realFetch = globalThis.fetch;
  const rawgData = createRawgData("test-key");

  // Replace fetch with a fake that answers with the given status and body.
  function fakeFetch(status, body = {}) {
    globalThis.fetch = async (url) => {
      fakeFetch.lastUrl = url;
      return new Response(JSON.stringify(body), { status });
    };
  }

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it("needs an API key", () => {
    assert.throws(() => createRawgData());
  });

  it("lists games with the key and filters in the URL", async () => {
    fakeFetch(200, {
      count: 1,
      next: null,
      previous: null,
      results: [{ id: 1, name: "Game 1", released: "2020-01-01", background_image: "img.jpg" }],
    });

    const page = await rawgData.fetchRawgGames({ search: "zelda", pageSize: 5 });

    assert.equal(fakeFetch.lastUrl.searchParams.get("key"), "test-key");
    assert.equal(fakeFetch.lastUrl.searchParams.get("search"), "zelda");
    assert.equal(fakeFetch.lastUrl.searchParams.get("page_size"), "5");
    assert.deepEqual(page.results, [
      { id: 1, name: "Game 1", releaseDate: "2020-01-01", backgroundImage: "img.jpg" },
    ]);
  });

  it("gets the details of a game", async () => {
    fakeFetch(200, { id: 3, name: "Game 3", rating: 4.5 });
    const game = await rawgData.fetchGameById(3);
    assert.equal(game.name, "Game 3");
    assert.equal(game.rating, 4.5);
  });

  it("turns RAWG failures into application errors", async () => {
    const cases = [
      [404, "NOT_FOUND"],
      [429, "RAWG_UNAVAILABLE"],
      [500, "RAWG_ERROR"],
    ];
    for (const [status, code] of cases) {
      fakeFetch(status);
      await assert.rejects(rawgData.fetchGameById(1), { code });
    }
  });

  it("turns a timeout into RAWG_TIMEOUT", async () => {
    globalThis.fetch = async () => {
      throw new DOMException("timed out", "TimeoutError");
    };
    await assert.rejects(rawgData.fetchGameById(1), { code: "RAWG_TIMEOUT" });
  });
});
