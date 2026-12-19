export function registerHelpers(hbs) {
    hbs.registerHelper("isListFull", checkIfListIsFull);
}

export function checkIfListIsFull(mapOfGames) {
    return Object.keys(mapOfGames).length >= 10;
}