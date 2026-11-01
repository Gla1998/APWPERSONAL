import { fetchUser, saveUser } from "../services/gamer-services.mjs";

export function createUser(req, res) {

    if (!req.body) {
        res.send('No body inserted');
    }
    const { username } = req.body
    const token = crypto.randomUUID()

    saveUser(username, token).then(() => {
        res.send(`UserCreated: ${token}`);
    })
}

export function updateUser(req, res) {

    if (!req.body) {
        res.send('No body inserted');
    }
    if (!req.params) {
        res.send('No Param found');
    }
    const { id } = req.params
    const { username } = req.body
    const token = crypto.randomUUID()

    saveUser(username, token).then(() => {
        res.send(`UserCreated: ${token}`);
    })
}

export function getUserById(req, res) {

    if (!req.query) {
        res.send('Error inserted');
    }
    const { id } = req.params

    fetchUser(id).then((user) => {
        res.send(`UserFetched: ${user.userName}, ${user.token}`);
    })
}
