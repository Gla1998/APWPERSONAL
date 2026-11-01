export const API_BASE_PATH = "https://api.rawg.io/api/"

const defaultPage = 1
const defaultPageSize = 30

const API_KEY = process.env.API_KEY;


function fetchListGames(page = defaultPage, pageSize = defaultPageSize) {
    const fullPath = `${API_BASE_PATH}/games/?key=${API_KEY}&page=${page}&page_size=${pageSize}`;
    fetch(fullPath)
}

function searchGamesAPI(search = "", genres = "", platforms = "") {

    let params = [];
    if (search) params.push(search)
    if (genres) params.push(genres)
    if (platforms) params.push(platforms)

    const fullPath = `${API_BASE_PATH}/games/?key=${API_KEY}&${params.join("&")}`;
    fetch(fullPath)
}

function fetchGamesAPI(gameId) {

    const fullPath = `${API_BASE_PATH}/games/${gameId}/?key=${API_KEY}`;
    fetch(fullPath)
}