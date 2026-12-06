import errors from "../../web/errors/errors.mjs";

export async function get(uri) {
    return fetchInternal(uri);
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

async function fetchInternal(uri, options = {}, body) {
    const headers = { ...options.headers };
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }
    if (process.env.ELASTICSEARCH_API_KEY) {
        headers.Authorization = `ApiKey ${process.env.ELASTICSEARCH_API_KEY}`;
    }
    console.log("uri", uri);
    const response = await fetch(uri, { ...options, headers });
    console.log("body", body);
    const responseBody = await response.json().catch(() => ({}));
    if (!response.ok) {
        const error = errors.ELASTIC_ERROR(`Elasticsearch request failed (${response.status})`);
        error.status = response.status;
        error.body = responseBody;
        throw error;
    }
    return responseBody;
}