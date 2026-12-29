import express from 'express';
import hbs from 'hbs';
import path from 'node:path';

import cookieParser from 'cookie-parser';
import { errorMiddleware } from '../middleware/middlewares.mjs';
import { registerHelpers } from '../views/helpers/index.mjs';

import data from '../data/data-module.mjs';

import createServices from '../services/index.mjs';
import createApiRouter from '../web/api/index.mjs';
import createWebsiteRouter from '../web/site/index.mjs';

const app = express();
app.use(cookieParser());

const port = 3000;

const services = createServices(data);
app.use('/api', createApiRouter(services));
app.use('/', createWebsiteRouter(services));

app.set('view engine', 'hbs');
const viewsDir = path.join(process.cwd(), 'views');
app.set('views', viewsDir);

app.use(express.static('public'));

hbs.registerPartials(path.join(viewsDir, 'partials'));
registerHelpers(hbs);


// The error middleware must be the last one on the list
app.use(errorMiddleware);

app.listen(port, async (err) => {
    if (err) {
        console.log("Error starting server", err)
        return
    }

    console.log(`Example app listening on port ${port}`);
});

