import express from 'express';
import createRawgData from './rawg-games-data.mjs';
import createGamerData from './gamer-data-mem.mjs';
import createServices from './gamer-services.mjs';
import createWebApi from './gamer-web-api.mjs';
import { notFoundHandler, errorHandler } from './errors/map-to-http-errors.mjs';

const PORT = Number(process.env.PORT) || 3000;

if (!process.env.API_KEY) {
  console.error('Missing configuration: set the API_KEY environment variable to your RAWG API key.');
  process.exit(1);
}

const rawgData = createRawgData(process.env.API_KEY);
const gamerData = createGamerData();
const services = createServices(rawgData, gamerData);
const webApi = createWebApi(services);

const app = express();

app.use(webApi);
app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`GAMER listening on port ${PORT}`);
});

server.on('error', (err) => {
  console.error('Error starting server', err);
  process.exit(1);
});