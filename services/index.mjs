import createUsersService from './gamer-users-services.mjs';
import createListsService from './gamer-lists-services.mjs';
import createGamesService from './gamer-games-services.mjs';

export default function createServices(data) {
    return {
        users: createUsersService(data.users),
        lists: createListsService(data.lists, data.users, data.games),
        games: createGamesService(data.games),
    };
}
