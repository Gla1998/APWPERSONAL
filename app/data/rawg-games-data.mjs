import errors from "../errors/errors.mjs";
import { HTTP_CODES } from "../utils/http-codes.mjs";

const API_BASE_PATH = "https://api.rawg.io/api";
const REQUEST_TIMEOUT_MS = 5000;

export default function (API_KEY) {
  if (!API_KEY) throw new Error("RAWG API key is required");

  // Genres and platforms rarely change, so they are fetched once and kept (saves RAWG quota).
  let genresCache;
  let platformsCache;

  return {
    fetchRawgGames,
    fetchGameById,

    fetchGenres,
    fetchPlatforms,
  };

  // Lists the genres as { id, name }.
  async function fetchGenres() {
    genresCache ??= fetchNamedList("genres").catch((err) => {
      genresCache = undefined;
      throw err;
    });
    return genresCache;
  }

  // Lists the (parent) platforms as { id, name }.
  async function fetchPlatforms() {
    platformsCache ??= fetchNamedList("platforms").catch((err) => {
      platformsCache = undefined;
      throw err;
    });
    return platformsCache;
  }

  async function fetchNamedList(endpoint) {
    const url = rawgUrlBuilder(endpoint);
    url.searchParams.set("page_size", "40");
    const page = await fetchJson(url, "Catalogue");
    return (page.results ?? []).map(({ id, name }) => ({ id, name }));
  }

  // Maps game data to the return format; missing values become null.
  function mapGameSummary(gameData) {
    return {
      id: gameData.id,
      name: gameData.name,
      releaseDate: gameData.released ?? null,
      backgroundImage: gameData.background_image ?? null,
    };
  }

  // Lists games from RAWG applying the (already validated) filters.
  async function fetchRawgGames(filters) {

    const gamePage = await fetchJson(rawgUrlBuilder("games", filters), "Page");
    
    return {
      count: gamePage.count,
      page: filters?.page ?? 1,
      next: gamePage.next !== null,
      previous: gamePage.previous !== null,
      results: gamePage.results.map(mapGameSummary),
    };
  }

  //Gets the details of one game.
  async function fetchGameById(id) {

    const gameData = await fetchJson(rawgUrlBuilder(`games/${encodeURIComponent(id)}`), "Game")
    
    return {
      ...mapGameSummary(gameData),
      description: gameData.description ?? null,
      platforms: gameData.platforms ?? null,
      genres: gameData.genres ?? null,
      developers: gameData.developers ?? null,
      publishers: gameData.publishers ?? null,
      rating: gameData.rating ?? null,
      website: gameData.website ?? null,
    };
  }

  /**
   * Builds the RAWG URL: adds the key and only the filters that have a value.
   * @example  input:   rawgUrlBuilder('games', { page: 2, search: 'zelda', rating: '80,100' })
   *           output: 'https://api.rawg.io/api/games?key=...&page=2&search=zelda&metacritic=80%2C100'
   */
  function rawgUrlBuilder(
    endpoint,
    { page, pageSize, search, genres, platforms, dates, rating } = {},
  ) {
    const url = new URL(`${API_BASE_PATH}/${endpoint}`);
    url.searchParams.set("key", API_KEY);

    const query = {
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

  //Helper-----------------------------------------

  /**
   * Wraps fetch and adds error handling.
   *
   * Fetches JSON from RAWG; every failure is thrown as an internal error.
   */
  async function fetchJson(url, resource) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
      if (response.ok) return await response.json();

      const failure = new Error(`RAWG request failed with status ${response.status}`);
      throw Object.assign(failure, { status: response.status });
    } catch (err) {

    if (err.name === "TimeoutError") throw errors.RAWG_TIMEOUT(err);
    if (err.status === HTTP_CODES.NOT_FOUND) throw errors.NOT_FOUND(resource);
    if (err.status === HTTP_CODES.TOO_MANY_REQUESTS) throw errors.RAWG_UNAVAILABLE(err);
    throw errors.RAWG_ERROR(err)
    }
  }
}