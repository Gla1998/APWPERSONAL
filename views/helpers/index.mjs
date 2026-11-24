import { checkIfListIsFull } from "./listHelpers.mjs";

export function registerHelpers(hbs) {
    hbs.registerHelper("isListFull", checkIfListIsFull);
}