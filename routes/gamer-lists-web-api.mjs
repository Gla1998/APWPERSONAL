import { getUserListById, newUserList, removeUserListById, updateUserListById } from "../services/gamer-lists-services.mjs";
import { validateFields } from "../utils/utils.mjs";

const listPossibleFields = ["id", "name", "description"];

export function getUserList(req, res) {

}

export function fetchUserListById(req, res) {
    if (!req.params) {
        res.send('No body inserted');
    }
    const { id } = req.params

    getUserListById(id).then((list) => {
        res.send(`List Fetched: ${list.id} ${list.name} ${list.description}. Games: ${list.games?.join('\n')}`);
    })
}

export function createList(req, res) {
    if (!req.body) {
        res.send('No body inserted');
    }
    const { name, description } = req.body
    const userId = req.user.id;
    newUserList(userId, name, description).then(() => {
        res.send(`ListCreated: ${name}`);
    })
}

export function modifyList(req, res) {
    if (!req.body) {
        res.send('No body inserted');
    }
    if (!req.params) {
        res.send('No Param found');
    }
    const invalidField = validateFields(req.body, listPossibleFields)
    if (invalidField) res.send(`Missing field in the body: ${invalidField}`);

    const { id } = req.params
    const { name, description } = req.body
    const userId = req.user.id;

    updateUserListById(userId, id, name, description).then(() => {
        res.send(`ListModified: ${id}->${name}`);
    })
}

export function deleteList(req, res) {
    if (!req.body) {
        res.send('No body inserted');
    }
    if (!req.params) {
        res.send('No Param found');
    }

    const { id } = req.params
    const userId = req.body.id;

    removeUserListById(userId, id).then(() => {
        res.send(`ListRemoved: ${id} from User: ${userId}`);
    })

}

export function addGameToList(req, res) {

}

export function removeGameFromList(req, res) {

}

export function listApiGames(req, res) {


}