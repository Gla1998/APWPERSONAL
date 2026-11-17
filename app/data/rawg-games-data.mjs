const API_BASE_PATH = "https://api.rawg.io/api";
const REQUEST_TIMEOUT_MS = 5000

export default function (API_KEY) {
  if (!API_KEY) throw new Error("RAWG API key is required");

  return {
    fetchRawgGames,
    fetchGameById,
  }

  function mapGameSummary(gameData) {
    return {
      id: gameData.id,
      name: gameData.name,
      releaseDate: gameData.released ?? null,
      backgroundImage: gameData.background_image ?? null,
    };
  }

  async function fetchRawgGames(filters) {
    return (await fetchJson(rawgUrlBuilder("games", filters))).results.map(mapGameSummary);
  }

  function mapGameDetails(gameData) {
    return {
      ...mapGameSummary(gameData),
      description: gameData.description ?? null,
      platforms: extractNames(gameData.platforms),
      genres: extractNames(gameData.genres),
      developers: extractNames(gameData.developers),
      publishers: extractNames(gameData.publishers),
      rating: gameData.rating ?? null,
      website: gameData.website || null,
    };
  }

  async function fetchGameById(id) {
    return mapGameDetails(await fetchJson(rawgUrlBuilder(`games/${encodeURIComponent(id)}`)))
  }

  function rawgUrlBuilder(endpoint, { page, pageSize, search, genres, platforms, dates, rating } = {}) {
    const url = new URL(`${API_BASE_PATH}/${endpoint}`);
    const query = {
      key: API_KEY,
      page,
      page_size: pageSize,
      search,
      genres,
      platforms,
      dates,
      metacritic: rating,
    };

    for (const [name, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(name, value);
      }
    }
    return url;
  }

  async function fetchJson(url) {
    const resp = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    if (!resp.ok) {
      throw Object.assign(new Error(`RAWG request failed with status ${resp.status}`), { status: resp.status });
    }
    return resp.json();
  }

  function extractNames(items) {
    return (items ?? []).map((item) => item?.name ?? item?.platform?.name).filter(Boolean);
  }

}