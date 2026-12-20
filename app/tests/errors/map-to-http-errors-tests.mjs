import assert from "node:assert/strict";
import errors from "../../errors/errors.mjs";
import { notFoundHandler, errorHandler } from "../../errors/map-to-http-errors.mjs";

// A fake response that records what the handler sends.
function fakeRes() {
  return {
    headers: {},
    status(code) { this.statusCode = code; return this; },
    set(headers) { Object.assign(this.headers, headers); return this; },
    type(contentType) { this.contentType = contentType; return this; },
    json(body) { this.body = body; return this; },
  };
}

function handle(err) {
  const res = fakeRes();
  errorHandler(err, { path: "/test" }, res, () => {});
  return res;
}

describe("map-to-http-errors", () => {
  // The handler logs 5xx errors; keep the test output clean.
  const realLog = console.error;
  beforeEach(() => (console.error = () => {}));
  afterEach(() => (console.error = realLog));

  it("maps each application error to its status", () => {
    const cases = [
      [errors.INVALID_PARAMETER("name", "bad"), 400],
      [errors.UNAUTHENTICATED("bad token"), 401],
      [errors.NOT_FOUND("List"), 404],
      [errors.DUPLICATE_GAME("Game"), 409],
      [errors.LIST_FULL(10), 409],
      [errors.RAWG_ERROR(), 502],
      [errors.RAWG_UNAVAILABLE(), 503],
      [errors.RAWG_TIMEOUT(), 504],
    ];
    for (const [err, status] of cases) {
      assert.equal(handle(err).statusCode, status);
    }
  });

  it("answers with problem+json", () => {
    const res = handle(errors.NOT_FOUND("List"));
    assert.equal(res.contentType, "application/problem+json");
    assert.equal(res.body.status, 404);
    assert.equal(res.body.instance, "/test");
    assert.equal(res.body.detail, "List not found");
  });

  it("asks for a Bearer token on 401", () => {
    assert.equal(handle(errors.UNAUTHENTICATED("x")).headers["WWW-Authenticate"], "Bearer");
  });

  it("answers 500 without details for unexpected errors", () => {
    const res = handle(new Error("secret"));

    assert.equal(res.statusCode, 500);
    assert.equal(res.body.detail, undefined);
  });

  it("turns an unknown route into NOT_FOUND", () => {
    let error;
    notFoundHandler({}, {}, (err) => (error = err));
    assert.equal(error.code, "NOT_FOUND");
  });
});
