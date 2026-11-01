const express = require('express');
const { validatesTokenFromUser } = require('../storage/gamer-users-mem.mjs');
const { createUser, getUserById, removeUser, updateUser, modifyUser } = require('../routes/gamer-web-api.mjs');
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
    //console.log(req.body);
    next();
}

/***
 * Needs to check if the header has the Authenticatio property and a valid token
 */
function authenticationMiddleWare(req, res, next) {
    const auth = req.get("Authorization");
    const parts = auth.split(" ");

    const type = parts[0];
    const token = parts[1];

    if (type !== "Bearer") {
        console.log("Not a bearer");
    }

    if (validatesTokenFromUser(token) != undefined) {
        console.log("Authenticated");
    } else {
        console.log("Not Authenticated");
    }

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


app.listen(port, (err) => {
    if (err) {
        console.log("Error starting server", err)
        return
    }
    console.log(`Example`);
    console.log(`Example app listening on port ${port}`);
});