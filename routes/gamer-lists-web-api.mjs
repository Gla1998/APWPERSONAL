


export function getUserLists(req, res) {

}

export function getUserListById(req, res) {

}

export function createList(req, res) {
    if (!req.body) {
        res.send('No body inserted');
    }
    const { id, name, description } = req.body

    newUserList(id, name, description).then(() => {
        res.send(`ListCreated: ${name}`);
    })
}

export function modifyList(req, res) {

}

export function deleteList(req, res) {

}

export function addGameToList(req, res) {

}

export function removeGameFromList(req, res) {

}

export function listApiGames(req, res) {


}