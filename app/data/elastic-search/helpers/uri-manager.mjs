/**
 * Builds the Elasticsearch URLs for one index.
 * The base URL is a parameter (not read from the environment here) so that the caller
 * (gamer-data-elastic) stays the single place where configuration is resolved.
 */
export default function createUriManager(indexName, baseUrl) {
  const indexUrl = `${baseUrl.replace(/\/+$/, "")}/${encodeURIComponent(indexName)}`;

  return {
    createIndex: () => indexUrl,
    getAll: () => `${indexUrl}/_search`,
    get: (id) => `${indexUrl}/_doc/${encodeURIComponent(id)}`,
    create: (id) => `${indexUrl}/_doc/${encodeURIComponent(id)}?refresh=wait_for`,
    patch: (id) => `${indexUrl}/_update/${encodeURIComponent(id)}?refresh=wait_for`,
    put: (id) => `${indexUrl}/_doc/${encodeURIComponent(id)}?refresh=wait_for`,
    delete: (id) => `${indexUrl}/_doc/${encodeURIComponent(id)}?refresh=wait_for`,
  };
}
