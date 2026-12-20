import express from "express";
import { HTTP_CODES } from "../utils/http-codes.mjs";
import { ERROR_CODES, isInternalError } from "../errors/errors.mjs";

const TOKEN_COOKIE = "gamer_token";
const USER_COOKIE = "gamer_username";
const COOKIE_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
const PAGE_SIZE = 12;
const MIN_DATE = "1900-01-01";
const MAX_DATE = "2099-12-31";

const CODE_TO_STATUS = {
  [ERROR_CODES.INVALID_PARAMETER]: HTTP_CODES.BAD_REQUEST,
  [ERROR_CODES.UNAUTHENTICATED]: HTTP_CODES.UNAUTHORIZED,
  [ERROR_CODES.NOT_FOUND]: HTTP_CODES.NOT_FOUND,
  [ERROR_CODES.DUPLICATE_GAME]: HTTP_CODES.CONFLICT,
  [ERROR_CODES.LIST_FULL]: HTTP_CODES.CONFLICT,
  [ERROR_CODES.RAWG_ERROR]: HTTP_CODES.BAD_GATEWAY,
  [ERROR_CODES.RAWG_UNAVAILABLE]: HTTP_CODES.SERVICE_UNAVAILABLE,
  [ERROR_CODES.RAWG_TIMEOUT]: HTTP_CODES.GATEWAY_TIMEOUT,
  [ERROR_CODES.ELASTIC_UNAVAILABLE]: HTTP_CODES.SERVICE_UNAVAILABLE,
  [ERROR_CODES.ELASTIC_TIMEOUT]: HTTP_CODES.GATEWAY_TIMEOUT,
};

/**
 * Server-side rendered web interface (Handlebars). The Web API keeps its own JSON routes.
 *
 * The user's token is kept in a cookie (set when the user is created) or, when there is no cookie,
 * taken from the statically configured `defaultToken`; users never type it.
 *
 * Page routes (all HTML):
 *   GET  /                          home
 *   GET  /browse                    catalogue (search, genre/platform filters, pagination)
 *   GET  /browse/:gameId            game details
 *   GET  /browse/list/:listId       catalogue, with "Add to list" buttons for that list
 *   GET  /register, POST /users/create-user, GET /users, POST /logout
 *   GET  /lists, /lists/create, /lists/:listId/edit
 *   POST /lists, /lists/:listId/edit, /lists/:listId/delete,
 *        /lists/:listId/games, /lists/:listId/games/:gameId/remove
 */
export default function createWebSite(
  services,
  { defaultToken = process.env.GAMER_USER_TOKEN } = {},
) {
  if (!services) throw new Error("Web site requires services");

  const router = express.Router();

  router.use(express.urlencoded({ extended: false }));
  router.use(parseCookies);
  router.use(attachCurrentUser(services, defaultToken));

  // Home
  router.get("/", (req, res) => {
    res.render("home", { title: "GAMER - Home" });
  });

  // Catalogue & game details
  router.get(
    "/browse",
    asyncHandler(async (req, res) => {
      const viewModel = await buildCatalogueViewModel(services, req.query, {
        action: "/browse",
        showDetails: true,
      });
      res
        .status(viewModel.dateError ? HTTP_CODES.BAD_REQUEST : HTTP_CODES.OK)
        .render("game-page", { title: "Discover Games", ...viewModel });
    }),
  );

  router.get(
    "/browse/list/:listId",
    requireSiteAuth,
    asyncHandler(async (req, res) => {
      const list = await services.getListById(req.activeToken, req.params.listId);
      const viewModel = await buildCatalogueViewModel(services, req.query, {
        action: `/browse/list/${encodeURIComponent(list.id)}`,
        listId: list.id,
        listName: list.name,
        showDetails: false,
      });
      const inList = new Set(list.games.map((g) => String(g.gameId)));
      viewModel.games = viewModel.games.map((g) => ({
        ...g,
        inList: inList.has(String(g.id)),
      }));
      res
        .status(viewModel.dateError ? HTTP_CODES.BAD_REQUEST : HTTP_CODES.OK)
        .render("game-page", { title: `Add games to ${list.name}`, ...viewModel });
    }),
  );

  router.get(
    "/browse/:gameId",
    asyncHandler(async (req, res) => {
      const game = await services.getGameDetails(req.params.gameId);
      res.render("game-details", {
        title: game.name,
        game: toTemplateGame(game),
        description: game.description,
        website: game.website,
      });
    }),
  );

  // Users
  router.get("/register", (req, res) => {
    res.render("register", { title: "Register" });
  });

  router.post(
    "/users/create-user",
    asyncHandler(async (req, res) => {
      try {
        const created = await services.createUser(req.body.username);
        setUserCookies(res, created.token, created.username);
        res.render("register", {
          title: "Account created",
          created: true,
          username: created.username,
          token: created.token,
        });
      } catch (err) {
        if (!isInvalidParameter(err)) throw err;
        res.status(HTTP_CODES.BAD_REQUEST).render("register", {
          title: "Register",
          username: req.body.username ?? "",
          error: err.description || err.message,
        });
      }
    }),
  );

  router.get("/users", requireSiteAuth, (req, res) => {
    res.render("user", { title: "My profile" });
  });

  router.post("/logout", (req, res) => {
    clearUserCookies(res);
    res.redirect("/");
  });

  // Game Lists (every mutation is a POST form)
  router.get(
    "/lists",
    requireSiteAuth,
    asyncHandler(async (req, res) => {
      await renderLists(req, res);
    }),
  );

  router.get("/lists/create", requireSiteAuth, (req, res) => {
    res.render("list-form", {
      title: "New Game List",
      heading: "New Game List",
      action: "/lists",
    });
  });

  router.post(
    "/lists",
    requireSiteAuth,
    asyncHandler(async (req, res) => {
      try {
        await services.createList(req.activeToken, {
          name: req.body.name,
          description: req.body.description,
        });
        res.redirect("/lists");
      } catch (err) {
        if (!isInvalidParameter(err)) throw err;
        res.status(HTTP_CODES.BAD_REQUEST).render("list-form", {
          title: "New Game List",
          heading: "New Game List",
          action: "/lists",
          name: req.body.name,
          description: req.body.description,
          error: err.description || err.message,
        });
      }
    }),
  );

  router.get(
    "/lists/:listId/edit",
    requireSiteAuth,
    asyncHandler(async (req, res) => {
      const list = await services.getListById(req.activeToken, req.params.listId);
      res.render("list-form", {
        title: `Edit ${list.name}`,
        heading: `Edit list: ${list.name}`,
        action: `/lists/${encodeURIComponent(list.id)}/edit`,
        name: list.name,
        description: list.description,
      });
    }),
  );

  router.post(
    "/lists/:listId/edit",
    requireSiteAuth,
    asyncHandler(async (req, res) => {
      try {
        await services.editList(req.activeToken, req.params.listId, {
          name: req.body.name,
          description: req.body.description,
        });
        res.redirect("/lists");
      } catch (err) {
        if (!isInvalidParameter(err)) throw err;
        res.status(HTTP_CODES.BAD_REQUEST).render("list-form", {
          title: "Edit list",
          heading: "Edit list",
          action: `/lists/${encodeURIComponent(req.params.listId)}/edit`,
          name: req.body.name,
          description: req.body.description,
          error: err.description || err.message,
        });
      }
    }),
  );

  router.post(
    "/lists/:listId/delete",
    requireSiteAuth,
    asyncHandler(async (req, res) => {
      await services.deleteList(req.activeToken, req.params.listId);
      res.redirect("/lists");
    }),
  );

  router.post(
    "/lists/:listId/games",
    requireSiteAuth,
    asyncHandler(async (req, res) => {
      try {
        await services.addGameToList(
          req.activeToken,
          req.params.listId,
          req.body.gameId,
        );
        res.redirect("/lists");
      } catch (err) {
        // Rule violations are shown on the lists page instead of a bare error page.
        if (isInternalError(err) &&
            (err.code === ERROR_CODES.DUPLICATE_GAME || err.code === ERROR_CODES.LIST_FULL)) {
          return renderLists(req, res, {
            status: HTTP_CODES.CONFLICT,
            alert: err.description || err.message,
          });
        }
        throw err;
      }
    }),
  );

  router.post(
    "/lists/:listId/games/:gameId/remove",
    requireSiteAuth,
    asyncHandler(async (req, res) => {
      await services.removeGameFromList(
        req.activeToken,
        req.params.listId,
        req.params.gameId,
      );
      res.redirect("/lists");
    }),
  );

  router.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const known = isInternalError(err);
    const status = known
      ? (CODE_TO_STATUS[err.code] ?? HTTP_CODES.INTERNAL_SERVER_ERROR)
      : HTTP_CODES.INTERNAL_SERVER_ERROR;
    if (status >= HTTP_CODES.INTERNAL_SERVER_ERROR) console.error(err);
    res.status(status).render("error", {
      title: "Error",
      status,
      // Unexpected errors never leak their message to the page.
      message: known
        ? err.description || err.message
        : "Something went wrong. Please try again.",
    });
  });

  return router;

  // Renders "My lists" (with an optional alert and status).
  async function renderLists(req, res, { status = HTTP_CODES.OK, alert } = {}) {
    const summaries = await services.getUserLists(req.activeToken);
    const lists = await Promise.all(
      summaries.map(async (item) => {
        const details = await services.getListById(req.activeToken, item.id);
        return { ...details, games: details.games.map(toTemplateGame) };
      }),
    );
    res.status(status).render("lists", { title: "My Game Lists", lists, alert });
  }
}

function attachCurrentUser(services, defaultToken) {
  return async function (req, res, next) {
    const token = req.cookies[TOKEN_COOKIE] || defaultToken || "";
    req.activeToken = token || null;
    res.locals.user = null;
    if (!token) return next();

    try {
      const authUser = await services.authenticateUser(token);
      res.locals.user = { ...authUser };
    } catch (err) {
      // An unknown token means "not signed in"; a failing data store is a real error.
      if (!isInternalError(err) || err.code !== ERROR_CODES.UNAUTHENTICATED) {
        return next(err);
      }
      req.activeToken = null;
    }
    next();
  };
}

function requireSiteAuth(req, res, next) {
  if (!req.activeToken || !res.locals.user) {
    return res.status(HTTP_CODES.UNAUTHORIZED).render("error", {
      title: "Registration required",
      status: HTTP_CODES.UNAUTHORIZED,
      message: "You need a user to manage lists. Please register first.",
      showRegister: true,
    });
  }
  next();
}

async function buildCatalogueViewModel(services, query, extra) {
  const selectedGenres = toStringArray(query.genres);
  const selectedPlatforms = toStringArray(query.platforms);
  const dateFrom = query.dateFrom ?? "";
  const dateTo = query.dateTo ?? "";
  // Check the effective range (a blank end falls back to MIN_DATE / MAX_DATE).
  const dates = toDateRange(dateFrom, dateTo);
  const dateError =
    dates && dates.start > dates.end
      ? "The start date must be on or before the end date."
      : null;

  const [catalogue, genres, platforms] = await Promise.all([
    dateError
      ? { results: [], count: 0, page: 1, next: false, previous: false }
      : services.getGames({
          page: query.page,
          pageSize: PAGE_SIZE,
          search: query.search,
          genres: selectedGenres.join(","),
          platforms: selectedPlatforms.join(","),
          dates: dates && `${dates.start},${dates.end}`,
        }),
    // The filter controls are optional: if RAWG can't list them, the page still works.
    services.getGenres().catch(() => []),
    services.getPlatforms().catch(() => []),
  ]);

  const pageUrl = (page) => {
    const params = new URLSearchParams();
    if (query.search) params.set("search", query.search);
    for (const g of selectedGenres) params.append("genres", g);
    for (const p of selectedPlatforms) params.append("platforms", p);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    params.set("page", page);
    return `${extra.action}?${params}`;
  };

  return {
    action: extra.action,
    listId: extra.listId,
    listName: extra.listName,
    showDetails: extra.showDetails,
    search: query.search ?? "",
    genres,
    platforms,
    selectedGenres,
    selectedPlatforms,
    dateFrom,
    dateTo,
    dateError,
    games: (catalogue.results || []).map(toTemplateGame),
    count: catalogue.count,
    currPage: catalogue.page,
    prevUrl: catalogue.previous ? pageUrl(catalogue.page - 1) : null,
    nextUrl: catalogue.next ? pageUrl(catalogue.page + 1) : null,
  };
}

// The views use RAWG-style names; list entries (gameId, gameName, ...) are mapped to them.
function toTemplateGame(game) {
  return {
    ...game,
    id: game.id ?? game.gameId,
    name: game.name ?? game.gameName,
    background_image: game.background_image ?? game.backgroundImage ?? null,
    released: game.released ?? game.releaseDate ?? null,
  };
}

function isInvalidParameter(err) {
  return isInternalError(err) && err.code === ERROR_CODES.INVALID_PARAMETER;
}

function setUserCookies(res, token, username) {
  const options = { httpOnly: true, sameSite: "lax", maxAge: COOKIE_MAX_AGE_MS };
  res.cookie(TOKEN_COOKIE, token, options);
  res.cookie(USER_COOKIE, username, options);
}

function clearUserCookies(res) {
  res.clearCookie(TOKEN_COOKIE);
  res.clearCookie(USER_COOKIE);
}

// Returns { start, end } with blank ends filled in, or undefined when no date was chosen.
function toDateRange(from, to) {
  if (!from && !to) return undefined;
  return { start: from || MIN_DATE, end: to || MAX_DATE };
}

function toStringArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  return String(value).split(",").map((s) => s.trim()).filter(Boolean);
}

function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function parseCookies(req, res, next) {
  req.cookies = {};
  const header = req.get("Cookie");
  if (header) {
    for (const part of header.split(";")) {
      const idx = part.indexOf("=");
      if (idx <= 0) continue;
      const key = part.slice(0, idx).trim();
      const raw = part.slice(idx + 1).trim();
      try {
        req.cookies[key] = decodeURIComponent(raw);
      } catch {
        // malformed cookie value: ignore it
      }
    }
  }
  next();
}
