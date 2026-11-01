const express = require('express');
const { createUser } = require('../services/gamer-services.mjs');
const { validatesTokenFromUser } = require('../storage/gamer-users-mem.mjs');
const app = express();

app.use(loggerMiddleware)
app.use(express.json())

const port = 3000;

const RESOURCES = {
    BASE: '/',
    LISTS: '/lists',
    LIST: '/lists/:id',
    USERS: '/users',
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

app.post(RESOURCES.USERS, createUser);


app.get(RESOURCES.BASE, (req, res) => {
    res.send('Hello World!');
});

app.get(RESOURCES.LISTS, (req, res) => {
    res.send('lists!');
});
app.post(RESOURCES.LISTS, (req, res) => {

    if (!req.body) {
        res.send('Error inserted');
    }
    const { name, description } = req.body
    console.log(name, description);
    res.send(`List inserted: ${name}, ${description}`);
});


app.get(RESOURCES.LIST_ITEM, (req, res) => {
    console.log(req.params);
    res.send(`Item! id: ${req.params.listId}`);
});

app.listen(port, (err) => {
    if (err) {
        console.log("Error starting server", err)
        return
    }
    console.log(`Example`);
    console.log(`Example app listening on port ${port}`);
});