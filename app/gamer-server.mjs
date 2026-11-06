import express from 'express';

import { authenticationMiddleWare, errorMiddleware, loggerMiddleware } from '../middleware/middlewares.mjs';
import * as usersData from '../storage/gamer-users-mem.mjs';
import * as listsData from '../storage/gamer-lists-mem.mjs';
import usersService from '../services/gamer-users-services.mjs'
import listsService from '../services/gamer-lists-services.mjs'
import listsApiRoutes from '../api/gamer-lists-web-api.mjs'
import usersApiRoutes from '../api/gamer-user-web-api.mjs'

const app = express();

app.use(loggerMiddleware)
app.use(express.json())

const port = 3000;

export const RESOURCES = {
    BASE: '/',
    GAMES: '/games',
    LISTS: '/lists',
    LIST: '/lists/:id',
    USERS: '/users',
    USER: '/users/:id',
}



app.use(RESOURCES.GAMES, authenticationMiddleWare);

app.get(RESOURCES.BASE, (req, res) => {
    res.send("Hello World");
});



//app.get(RESOURCES.GAMES, listApiGames);


const usersServices = usersService(usersData);
const listServices = listsService(listsData);

app.use(listsApiRoutes(listServices, usersServices))
app.use(usersApiRoutes(usersServices))
app.use(errorMiddleware);


app.listen(port, async (err) => {
    if (err) {
        console.log("Error starting server", err)
        return
    }
    await usersData.loadUsersFromFileSystem()
    await listsData.loadListsFromFileSystem()
    console.log(`Example app listening on port ${port}`);
});
