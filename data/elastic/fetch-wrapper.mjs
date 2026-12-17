import errors from "../../web/errors/errors.mjs";

export async function get(uri, limit = undefined) {
    const url = limit ? `${uri}?size=${limit}` : uri;
    return fetchInternal(url);
}

export async function del(uri) {
    return fetchInternal(uri, { method: 'DELETE' });
}

export async function put(uri, body) {
    return fetchInternal(uri, { method: 'PUT' }, body);
}

export async function post(uri, body) {
    return fetchInternal(uri, { method: 'POST' }, body);
}

/**
 * Sends an Elasticsearch request and parses its JSON response.
 * @param {string} uri - Elasticsearch endpoint URL.
 * @param {RequestInit} [options] - Fetch options, including the HTTP method.
 * @param {object} [body] - Request payload to serialize as JSON.
 * @returns {Promise<object>} Parsed response body.
 * @throws {object} An Elasticsearch error carrying the response status and parsed body.
 */
async function fetchInternal(uri, options = {}, body) {
    const headers = { ...options.headers };
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }
    if (process.env.ELASTICSEARCH_API_KEY) {
        headers.Authorization = `ApiKey ${process.env.ELASTICSEARCH_API_KEY}`;
    }
    console.log(uri, body);
    const response = await fetch(uri, { ...options, headers });
    const responseBody = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = errors.ELASTIC_ERROR(`Elasticsearch request failed (${response.status})`);
        error.status = response.status;
        error.body = responseBody;
        throw error;
    }
    return responseBody;
}