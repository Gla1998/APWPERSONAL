const express = require('express');
const app = express();

app.use(express.json())

const port = 3000;

const resources = {
    BASE: '/',
}

app.listen(port, (err) => {
    if (err) {
        console.log("Error starting server", err)
        return
    }
    console.log(`Example app listening on port ${port}`);
});