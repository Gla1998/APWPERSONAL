import express from 'express';
import hbs from 'hbs';
import path from 'node:path';

import { errorMiddleware, loggerMiddleware } from '../middleware/middlewares.mjs';
import * as usersData from '../data/gamer-users-mem.mjs';
import * as listsData from '../data/gamer-lists-mem.mjs';
import * as gamesData from '../data/rawg-games-data.mjs';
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

const app = express();

const SAVE_INTERVAL_MILIS = 1 * 60 * 1000;

// app.use(loggerMiddleware)

const port = 3000;

const RESOURCES = {
    GAMES: 'games',
    LISTS: 'lists',
    USERS: 'users',
}

const usersServices = usersService(usersData);
const gamesServices = rawgGamesService(gamesData);
const listServices = listsService(listsData, usersData, gamesData);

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
    await Promise.all([
        usersData.loadUsersFromFileSystem(),
        listsData.loadListsFromFileSystem(),
        gamesData.loadGamesFromFileSystem()
    ]);

    setInterval(async () => {
        try {
            Promise.all([
                usersData.saveUsersToFileSystem(),
                listsData.saveListsToFileSystem(),
                gamesData.saveGamesToFileSystem()
            ]);
            console.log("Lists and users have been stored in the filesystem");
        } catch (error) {
            console.error("Failed to save data:", error);
        }
    }, SAVE_INTERVAL_MILIS);

    console.log(`Example app listening on port ${port}`);
});
