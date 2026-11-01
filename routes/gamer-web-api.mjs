import { deleteUser, fetchUser, saveUser, updateUser } from "../services/gamer-services.mjs";

const userPossibleFields = ["id", "username", "token"];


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

export function modifyUser(req, res) {

    if (!req.body) {
        res.send('No body inserted');
    }
    if (!req.params) {
        res.send('No Param found');
    }
    const invalidField = validateFields(req.body, userPossibleFields)
    if (invalidField) res.send(`Missing field in the body: ${invalidField}`);

    const { id } = req.params
    const { username } = req.body

    updateUser(id, { id: parseInt(id), username }).then(() => {
        res.send(`UserModified: ${id}->${username}`);
    })
}

export function removeUser(req, res) {

    if (!req.params && !req.params["id"]) {
        res.send('Error: Id not found');
    }
    const { id } = req.params

    deleteUser(id)
        .then(_ => {
            res.status(201);
            res.send(`UserRemoved`);
        })
}
export function getUserById(req, res) {

    if (!req.query) {
        res.send('Error inserted');
    }
    const { id } = req.params

    fetchUser(id).then((user) => {
        if (user) {
            res.send(`UserFetched: ${user.id} -> ${user.username}, ${user.token}`);
        }
        res.status(404)
        res.send(`User does not exist.`);
    })
}


function validateFields(objectFields, possibleFieldsArray) {
    for (const key in objectFields) {
        if (!Object.hasOwn(objectFields, key)) continue;

        if (!possibleFieldsArray.includes(key)) return key
    }
    return ""
}