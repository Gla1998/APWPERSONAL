export const elasticSearchUrl = process.env.ELASTICSEARCH_PATH;

export default function createUriManager(indexName) {
  const indexUrl = `${elasticSearchUrl}/${encodeURIComponent(indexName)}`;

  return {
    createIndex: () => indexUrl,

    getAll: () => `${indexUrl}/_search`,

    get: (id) => `${indexUrl}/_doc/${encodeURIComponent(id)}`,

    create: (id) =>
      `${indexUrl}/_doc/${encodeURIComponent(id)}?refresh=wait_for`,
    
    patch: (id) =>
      `${indexUrl}/_update/${encodeURIComponent(id)}?refresh=wait_for`,
    
    put: (id) => `${indexUrl}/_doc/${encodeURIComponent(id)}?refresh=wait_for`,
    
    delete: (id) =>
      `${indexUrl}/_doc/${encodeURIComponent(id)}?refresh=wait_for`,
  };
}
