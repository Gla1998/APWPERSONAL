import { MAX_GAMES_PER_LIST } from "../../utils/limits.mjs";

// Template helpers, passed to express-handlebars through its `helpers` option.
export const helpers = {
  isListFull: checkIfListIsFull,
  maxGames: () => MAX_GAMES_PER_LIST,
  safeUrl,
  isActive,
};

// Accepts the games of a list either as an array (service output) or as a map keyed by game id (stored shape).
export function checkIfListIsFull(games) {
  const count = Array.isArray(games) ? games.length : Object.keys(games ?? {}).length;
  return count >= MAX_GAMES_PER_LIST;
}

// Returns the URL only if it is an absolute http(s) URL, otherwise "" (blocks javascript: and data: links
// coming from the RAWG data). Templates test it with {{#if (safeUrl x)}}.
export function safeUrl(value) {
  if (typeof value !== "string") return "";
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:" ? value : "";
  } catch {
    return "";
  }
}

// True when the current request path is `target` or below it ("/" only matches itself).
export function isActive(currentPath, target) {
  if (typeof currentPath !== "string") return false;
  return target === "/"
    ? currentPath === "/"
    : currentPath === target || currentPath.startsWith(`${target}/`);
}
