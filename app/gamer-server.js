const express = require('express');

const { createUser, getUserById, removeUser, modifyUser } = require('../routes/gamer-user-web-api.mjs');
const { createList, fetchUserListById, deleteList, modifyList, fetchUserLists } = require('../routes/gamer-lists-web-api.mjs');
const { authenticationMiddleWare, loggerMiddleware } = require('../middleware/middlewares.mjs');

const app = express();

app.use(loggerMiddleware)
app.use(express.json())

const port = 3000;

const RESOURCES = {
    BASE: '/',
    LISTS: '/lists',
    LIST: '/list/:id',
    USERS: '/users',
    USER: '/user/:id',
}



app.use(RESOURCES.LISTS, authenticationMiddleWare);
app.use(RESOURCES.LIST, authenticationMiddleWare);

app.get(RESOURCES.BASE, (req, res) => {
    res.send("Hello World");
});

app.get(RESOURCES.USER, getUserById);
app.post(RESOURCES.USERS, createUser);
app.put(RESOURCES.USER, modifyUser);
app.patch(RESOURCES.USER, modifyUser);
app.delete(RESOURCES.USER, removeUser);


app.get(RESOURCES.LISTS, fetchUserLists)

app.get(RESOURCES.LIST, fetchUserListById)
app.post(RESOURCES.LIST, createList)
app.put(RESOURCES.LIST, modifyList)
app.patch(RESOURCES.LIST, modifyList)
app.delete(RESOURCES.LIST, deleteList)

app.listen(port, (err) => {
    if (err) {
        console.log("Error starting server", err)
        return
    }
    console.log(`Example`);
    console.log(`Example app listening on port ${port}`);
});