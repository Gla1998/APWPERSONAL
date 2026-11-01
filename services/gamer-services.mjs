import { addUserToMem } from "../storage/gamer-users-mem.mjs";

export function createUser(req, res) {

    if (!req.body) {
        res.send('Error inserted');
    }
    const { username } = req.body
    const token = crypto.randomUUID()

    addUserToMem({
        username,
        token
    }).then(() => {
        res.send(`List inserted: ${token}`);
    })
}