import * as elasticUsersData from '../elastic/gamer-users-elastic.mjs';
import * as elasticListsData from '../elastic/gamer-lists-elastic.mjs';
import * as elasticGamesData from '../elastic/gamer-rawg-elastic.mjs';

export default {
    lists: elasticListsData,
    users: elasticUsersData,
    games: elasticGamesData
}
