const API_BASE_PATH = "https://api.rawg.io/api";
const REQUEST_TIMEOUT_MS = 5000

export default function (API_KEY) {
  if (!API_KEY) throw new Error("RAWG API key is required");

  return {
    fetchRawgGames,
    fetchGameById,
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
    return (await fetchJson(rawgUrlBuilder("games", filters))).results.map(mapGameSummary);
  }

  //// Maps game data to the return format; missing values become null.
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


  //Gets the details of one game.
  async function fetchGameById(id) {
    return mapGameDetails(await fetchJson(rawgUrlBuilder(`games/${encodeURIComponent(id)}`)))
  }

  /**
   * Builds the RAWG URL: adds the key and only the filters that have a value.
   * @example  input:   rawgUrlBuilder('games', { page: 2, search: 'zelda', rating: '80,100' })
   *           output: 'https://api.rawg.io/api/games?key=...&page=2&search=zelda&metacritic=80%2C100'
   */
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

  //Helper-----------------------------------------

  /**
   * Wraps fetch and adds error handling.
   *
   * - If RAWG answers normally: returns the data.
   * - If RAWG answers with a problem (e.g. 404 "not found"): fails with an error
   *   that carries the problem number, e.g. { status: 404 }.
   * - If RAWG doesn't answer within the allotted time: fails with an error flagged
   *   { timeout: true }, which the services layer turns into a 504.
   */
async function fetchJson(url) {
    let response;

    try {
      response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    } catch (err) {
      if (err.name === "TimeoutError") {
        throw Object.assign(new Error("RAWG request timed out"), { timeout: true, cause: err });
      }
      throw err;
    }

    if (!response.ok) {
      throw Object.assign(new Error(`RAWG request failed with status ${response.status}`), { status: response.status });
    }

    return response.json();
  }

  /**
   * Turns a RAWG list of objects into a list of just their names.
   * It looks through all items, if it finds a valid name: then it pushes it to the return array.
   * if it doesnt find it after the first check, itll atempt to search for the name value inside of platform:, if it finds neither it skips it.
   * 
   * genres, developers, publishers: the name is on the item itself ({ name })
   * 
   * platforms: the name is one level deeper ({ platform: { name } })
   * 
   * Items with no name in either place are skipped, and a missing list returns [].
   */
  
  /*function extractNames(items) {
    return (items ?? []).map((item) => item?.name ?? item?.platform?.name).filter(Boolean);
  }*/

  function extractNames(items) {
    if (items === undefined || items === null) return [];

    const names = [];

    for (const item of items) {
      let name = item?.name;

      if (name === undefined || name === null) {
        name = item?.platform?.name;
      }

      if (name) names.push(name);
    }

    return names;
  }

}
