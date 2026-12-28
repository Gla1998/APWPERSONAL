import path from 'node:path';

import express from 'express';
import hbs from 'hbs';
import cookieParser from 'cookie-parser';

import data from '../data/data-module.mjs';
import createServices from '../services/index.mjs';
import createApiRouter from '../web/api/index.mjs';
import createWebsiteRouter from '../web/site/index.mjs';
import { registerHelpers } from '../views/helpers/index.mjs';
import { errorHandler } from '../middleware/middlewares.mjs';

const port = 3000;
const app = express();
const services = createServices(data);

// View engine
const viewsDir = path.join(process.cwd(), 'views');
app.set('view engine', 'hbs');
app.set('views', viewsDir);
hbs.registerPartials(path.join(viewsDir, 'partials'));
registerHelpers(hbs);

// Middleware
app.use(cookieParser());
app.use(express.static('public'));

// Routes
app.use('/api', createApiRouter(services));
app.use('/', createWebsiteRouter(services));

// Error handling, always last
app.use(errorHandler);

app.listen(port, (err) => {
    if (err) {
        console.log('Error starting server', err);
        return;
    }
    console.log(`Example app listening on port ${port}`);
});