const express = require('express');

const { createUser, getUserById, removeUser, modifyUser } = require('../api/gamer-user-web-api.mjs');
const { createList, fetchUserListById, deleteList, modifyList, fetchUserLists, listApiGames } = require('../api/gamer-lists-web-api.mjs');
const { authenticationMiddleWare, loggerMiddleware } = require('../middleware/middlewares.mjs');
const { loadListsFromFileSystem } = require('../storage/gamer-lists-mem.mjs');
const { loadUsersFromFileSystem } = require('../storage/gamer-users-mem.mjs');

const app = express();

app.use(loggerMiddleware)
app.use(express.json())

const port = 3000;

const RESOURCES = {
    BASE: '/',
    GAMES: '/games',
    LISTS: '/lists',
    LIST: '/lists/:id',
    USERS: '/users',
    USER: '/users/:id',
}



app.use(RESOURCES.LISTS, authenticationMiddleWare);
app.use(RESOURCES.GAMES, authenticationMiddleWare);

app.get(RESOURCES.BASE, (req, res) => {
    res.send("Hello World");
});

app.get(RESOURCES.USER, getUserById);
app.post(RESOURCES.USERS, createUser);
app.put(RESOURCES.USER, modifyUser);
app.patch(RESOURCES.USER, modifyUser);
app.delete(RESOURCES.USER, removeUser);

app.get(RESOURCES.GAMES, listApiGames);

app.get(RESOURCES.LISTS, fetchUserLists)

app.post(RESOURCES.LISTS, createList)
app.get(RESOURCES.LIST, fetchUserListById)
app.put(RESOURCES.LIST, modifyList)
app.patch(RESOURCES.LIST, modifyList)
app.delete(RESOURCES.LIST, deleteList)

app.listen(port, async (err) => {
    if (err) {
        console.log("Error starting server", err)
        return
    }
    await loadUsersFromFileSystem()
    await loadListsFromFileSystem()
    console.log(`Example app listening on port ${port}`);
});