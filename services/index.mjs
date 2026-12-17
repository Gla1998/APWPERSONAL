import createUsersService from './gamer-users-services.mjs';
import createListsService from './gamer-lists-services.mjs';
import createGamesService from './gamer-games-services.mjs';

/**
 * Creates the user, list, and game services for the selected data store.
 * @param {object} data - Adapters supplied by the composition root.
 * @param {object} data.users - User storage adapter.
 * @param {object} data.lists - List storage adapter.
 * @param {object} data.games - Game catalog and cache adapter.
 * @returns {{users: object, lists: object, games: object}} Service instances.
 */
export default function createServices(data) {
    return {
        users: createUsersService(data.users),
        lists: createListsService(data.lists, data.users, data.games),
        games: createGamesService(data.games),
    };
}
