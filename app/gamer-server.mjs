import express from 'express';
import hbs from 'hbs';
import path from 'node:path';

import { errorMiddleware, loggerMiddleware } from '../middleware/middlewares.mjs';
import * as memoryUsersData from '../data/memory/gamer-users-mem.mjs';
import * as memoryListsData from '../data/memory/gamer-lists-mem.mjs';
import * as memoryGamesData from '../data/memory/rawg-games-data.mjs';
import * as elasticUsersData from '../data/elastic/gamer-users-elastic.mjs';
import * as elasticListsData from '../data/elastic/gamer-lists-elastic.mjs';
import * as elasticGamesData from '../data/elastic/gamer-rawg-elastic.mjs';
import usersService from '../services/gamer-users-services.mjs'
import listsService from '../services/gamer-lists-services.mjs'
import rawgGamesService from '../services/gamer-games-services.mjs'
import listsApiRoutes from '../web/api/gamer-lists-web-api.mjs'
import listsWebsiteRoutes from '../web/site/gamer-lists-web-api.mjs'
import usersWebsiteRoutes from '../web/site/gamer-user-web-api.mjs'
import gamesWebsiteRoutes from '../web/site/gamer-rawg-web-api.mjs'
import baseWebsiteRoutes from '../web/site/gamer-web-api.mjs'
import usersApiRoutes from '../web/api/gamer-user-web-api.mjs'
import rawgApiRoutes from '../web/api/gamer-rawg-api.mjs'
import { registerHelpers } from '../views/helpers/index.mjs';
import errors from '../web/errors/errors.mjs';
import cookieParser from 'cookie-parser';

const app = express();

const SAVE_INTERVAL_MILIS = 1 * 60 * 1000;

const dataImplementations = {
    memory: { lists: memoryListsData, users: memoryUsersData, games: memoryGamesData },
    elastic: { lists: elasticListsData, users: elasticUsersData, games: elasticGamesData }
};

const dataImplementationName = process.env.DATA_STORE || 'memory';
const data = dataImplementations[dataImplementationName];

if (!data) {
    throw errors.UNSUPPORTED_DATA_STORE(`Unsupported DATA_STORE "${dataImplementationName}". Use "memory" or "elastic".`);
}

app.use(cookieParser())
// app.use(loggerMiddleware)

const port = 3000;

const RESOURCES = {
    GAMES: 'games',
    LISTS: 'lists',
    USERS: 'users',
}

const usersServices = usersService(data.users);
const gamesServices = rawgGamesService(data.games);
const listServices = listsService(data.lists, data.users, data.games);

app.use(`/api/${RESOURCES.LISTS}`, listsApiRoutes(listServices, usersServices))
app.use(`/api/${RESOURCES.USERS}`, usersApiRoutes(usersServices))
app.use(`/api/${RESOURCES.GAMES}`, rawgApiRoutes(gamesServices))

app.use("/", baseWebsiteRoutes(usersServices))
app.use(`/${RESOURCES.LISTS}`, listsWebsiteRoutes(listServices, usersServices))
app.use(`/${RESOURCES.USERS}`, usersWebsiteRoutes(usersServices))
app.use(`/${RESOURCES.GAMES}`, gamesWebsiteRoutes(gamesServices, usersServices))



app.set('view engine', 'hbs');
const viewsDir = path.join(process.cwd(), 'views');
app.set('views', viewsDir);

app.use(express.static('public'));

hbs.registerPartials(path.join(viewsDir, 'partials'));

registerHelpers(hbs);


// The error middleware must be the last one on the list
app.use(errorMiddleware);

app.listen(port, async (err) => {
    if (err) {
        console.log("Error starting server", err)
        return
    }
    if (dataImplementationName == "memory") {
        await Promise.all([
            data.users.loadUsersFromFileSystem(),
            data.lists.loadListsFromFileSystem(),
            data.games.loadGamesFromFileSystem()
        ]);
    }

    if (dataImplementationName == "memory") {
        setInterval(async () => {
            try {
                Promise.all([
                    data.users.saveUsersToFileSystem(),
                    data.lists.saveListsToFileSystem(),
                    data.games.saveGamesToFileSystem()
                ]);
                console.log("Lists and users have been stored in the filesystem");
            } catch (error) {
                console.error("Failed to save data:", error);
            }
        }, SAVE_INTERVAL_MILIS);
    }

    console.log(`Example app listening on port ${port}`);
});

