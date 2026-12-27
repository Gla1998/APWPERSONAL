
function deleteResource(uri, id) {
    console.log(`${process.env.BASE_PATH}/${uri}?id=${id}`);
    return fetch(`${process.env.BASE_PATH}/${uri}?id=${id}`, {
        method: DELETE,
    }).then(response => {
        if (!response.ok || response.status != 201) {
            console.log("something went wrong deleting: ", uri)
        }
        return response.json()
    })
        .catch(err => {
            console.log("err", err);
        })
}
