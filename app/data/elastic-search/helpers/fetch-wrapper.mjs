import errors from "../../../errors/errors.mjs";
import { HTTP_CODES } from "../../../utils/http-codes.mjs";

const DEFAULT_TIMEOUT_MS = 5000;

/**
 * Minimal JSON-over-HTTP client for Elasticsearch.
 *
 * - `fetchFn`, `headers` and `timeoutMs` are injected, so tests can pass a fake fetch and the
 *   caller decides how to authenticate.
 * - Bodies are plain objects: they are serialised here.
 * - Failures are reported as STORE_UNAVAILABLE (503) or STORE_TIMEOUT (504).
 *
 * Per-call options:
 *   allowNotFound       a 404 resolves to null instead of throwing
 *   allowAlreadyExists  a 400 `resource_already_exists_exception` resolves to null
 */
export default function createFetchWrapper({
  fetchFn = globalThis.fetch,
  headers = {},
  timeoutMs = DEFAULT_TIMEOUT_MS,
} = {}) {
  return {
    get: (uri, options) => request(uri, "GET", undefined, options),
    post: (uri, body, options) => request(uri, "POST", body, options),
    put: (uri, body, options) => request(uri, "PUT", body, options),
    del: (uri, options) => request(uri, "DELETE", undefined, options),
  };

  async function request(
    uri,
    method,
    body,
    { allowNotFound = false, allowAlreadyExists = false } = {},
  ) {
    let response;
    try {
      response = await fetchFn(uri, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      if (err.name === "TimeoutError") throw errors.STORE_TIMEOUT(err);
      throw errors.STORE_UNAVAILABLE(err);
    }

    if (response.status === HTTP_CODES.NOT_FOUND && allowNotFound) return null;

    if (!response.ok) {
      const text = await response.text().catch(() => "");
      if (
        allowAlreadyExists &&
        response.status === HTTP_CODES.BAD_REQUEST &&
        text.includes("resource_already_exists_exception")
      ) {
        return null;
      }
      throw errors.STORE_UNAVAILABLE(
        new Error(`Elasticsearch error ${response.status}: ${text}`),
      );
    }

    if (response.status === HTTP_CODES.NO_CONTENT) return null;
    try {
      return await response.json();
    } catch (err) {
      throw errors.STORE_UNAVAILABLE(err);
    }
  }
}
