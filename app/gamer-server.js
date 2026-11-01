const express = require('express');
const { validatesTokenFromUser } = require('../storage/gamer-users-mem.mjs');
const { createUser, getUserById, removeUser, updateUser, modifyUser } = require('../routes/gamer-user-web-api.mjs');
const { fetchUserIdByToken } = require('../services/gamer-users-services.mjs');
const { HTTP_CODES } = require('../utils/utils.mjs');
const { createList } = require('../routes/gamer-lists-web-api.mjs');
const app = express();

app.use(loggerMiddleware)
app.use(express.json())

const port = 3000;

const RESOURCES = {
    BASE: '/',
    LISTS: '/lists',
    LIST: '/lists/:id',
    USERS: '/users',
    USER: '/user/:id',
}


/***
 * Needs to check if the header has the Authenticatio property and a valid token
 */
function loggerMiddleware(req, res, next) {
    console.log(req.headers);
    next();
}

/***
 * Needs to check if the header has the Authenticatio property and a valid token
 */
function authenticationMiddleWare(req, res, next) {
    const auth = req.headers.authorization

    const [type, token] = auth.split(" ");

    if (type !== "Bearer") {
        console.log("Not a bearer");
        return res.status(HTTP_CODES.UNATHORIZED)
    }

    if (!validatesTokenFromUser(token) != undefined) {
        console.log("Not Authenticated");
        return res.status(HTTP_CODES.FORBIDDEN)
    }
    console.log("Authenticated");

    const userId = fetchUserIdByToken(token);

    req.user = { id: userId };

    next();

}

app.use(RESOURCES.LISTS, authenticationMiddleWare);

app.get(RESOURCES.BASE, (req, res) => {
    res.send("Hello World");
});

app.get(RESOURCES.USER, getUserById);
app.post(RESOURCES.USERS, createUser);
app.put(RESOURCES.USER, modifyUser);
app.patch(RESOURCES.USER, modifyUser);
app.delete(RESOURCES.USER, removeUser);


app.post(RESOURCES.LIST, createList)

app.listen(port, (err) => {
    if (err) {
        console.log("Error starting server", err)
        return
    }
    console.log(`Example`);
    console.log(`Example app listening on port ${port}`);
});