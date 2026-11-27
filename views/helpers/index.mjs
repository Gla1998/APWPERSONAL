export function registerHelpers(hbs) {
    hbs.registerHelper("isListFull", checkIfListIsFull);
    hbs.registerHelper("isInArray", isItemInArray);
}

export function checkIfListIsFull(mapOfGames) {
    return Object.keys(mapOfGames).length >= 10;
}

export function isItemInArray(item, selectedItems) {
    const selections = Array.isArray(selectedItems) ? selectedItems : [selectedItems];
    return selections.some(selection => selection != null && String(selection) === String(item));
}
