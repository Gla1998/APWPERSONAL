import errors from "../errors/errors.mjs";

const MAX_PAGE_SIZE = 40;
const POSITIVE_INT = /^\d+$/;
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const DATE_RANGE = /^(\d{4}-\d{2}-\d{2}),(\d{4}-\d{2}-\d{2})$/;
const RATING_RANGE = /^\d{1,3},\d{1,3}$/;

export function parseUsername(username) {
  return requireText(username, "username", "Username is required");
}

export function parseToken(token) {
  if (typeof token !== "string" || token.trim().length === 0) {
    throw errors.UNAUTHENTICATED("Bearer token required");
  }
  return token.trim();
}

export function parseListId(listId) {
  return requireText(listId, "listId", "List id is required");
}

export function parseGameId(gameId) {
  return parsePositiveInt(gameId, "gameId");
}

export function parseListFields(body) {
  const { name, description } = body ?? {};
  const parsedDescription =
    description === undefined || description === null
      ? ""
      : optionalText(description, "description") ?? "";

  return {
    name: requireText(name, "name", "List name is required"),
    description: parsedDescription,
  };
}

export function parseGameFilters({
  page,
  pageSize,
  search,
  genres,
  platforms,
  dates,
  rating,
} = {}) {
  return {
    page: optionalPositiveInt(page, "page"),
    pageSize: optionalPositiveInt(pageSize, "pageSize", MAX_PAGE_SIZE),
    search: optionalText(search, "search"),
    genres: optionalText(genres, "genres"),
    platforms: optionalText(platforms, "platforms"),
    dates: optionalDateRange(dates),
    rating: optionalRatingRange(rating),
  };
}

// --- Internal Input Helpers ---

function requireText(value, param, message) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw errors.INVALID_PARAMETER(param, message);
  }
  return value.trim();
}

function optionalText(value, param) {
  if (value === undefined || value === "") return undefined;
  if (typeof value !== "string") {
    throw errors.INVALID_PARAMETER(param, `${param} must be a text value`);
  }
  return value.trim() || undefined;
}

function parsePositiveInt(value, param, max) {
  const num =
    typeof value === "string" && POSITIVE_INT.test(value.trim())
      ? Number(value.trim())
      : value;

  const isValid =
    Number.isSafeInteger(num) && num >= 1 && (max === undefined || num <= max);

  if (!isValid) {
    const message =
      max !== undefined
        ? `${param} must be an integer between 1 and ${max}`
        : `${param} must be an integer greater than 0`;
    throw errors.INVALID_PARAMETER(param, message);
  }

  return num;
}

function optionalPositiveInt(value, param, max) {
  if (value === undefined || value === "") return undefined;
  return parsePositiveInt(value, param, max);
}

function optionalDateRange(value) {
  const dates = optionalText(value, "dates");
  if (dates === undefined) return undefined;

  const match = DATE_RANGE.exec(dates);
  if (!match) {
    throw errors.INVALID_PARAMETER(
      "dates",
      "Dates must be formatted as YYYY-MM-DD,YYYY-MM-DD",
    );
  }

  const [, startDate, endDate] = match;
  if (!isValidCalendarDate(startDate) || !isValidCalendarDate(endDate)) {
    throw errors.INVALID_PARAMETER(
      "dates",
      "Dates must be valid calendar dates in YYYY-MM-DD format",
    );
  }

  if (startDate > endDate) {
    throw errors.INVALID_PARAMETER(
      "dates",
      "Start date must not be after end date",
    );
  }

  return dates;
}

function isValidCalendarDate(value) {
  if (!DATE_ONLY.test(value)) return false;

  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function optionalRatingRange(value) {
  const rating = optionalText(value, "rating");
  if (rating === undefined) return undefined;
  if (!RATING_RANGE.test(rating)) {
    throw errors.INVALID_PARAMETER(
      "rating",
      "Rating must be formatted as MIN,MAX",
    );
  }
  return rating;
}