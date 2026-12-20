import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import Handlebars from "handlebars";
import { engine } from "express-handlebars";
import createRawgData from "./data/rawg-games-data.mjs";
import createMemData from "./data/gamer-data-mem.mjs";
import createElasticData from "./data/elastic-search/gamer-data-elastic.mjs";
import createServices from "./services/gamer-services.mjs";
import createWebApi from "./api/gamer-web-api.mjs";
import createWebSite from "./api/gamer-web-site.mjs";
import { notFoundHandler, errorHandler } from "./errors/map-to-http-errors.mjs";
import { registerHelpers } from "./views/helpers/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PORT = 3000;
const PORT = Number(process.env.PORT) || DEFAULT_PORT;

if (!process.env.API_KEY) {
  console.error(
    "Missing configuration: set the API_KEY environment variable to your RAWG API key.",
  );
  process.exit(1);
}

const storeType = (process.env.DATA_STORE || "memory").toLowerCase();
const DATA_FACTORIES = {
  memory: createMemData,
  elastic: createElasticData,
};
if (!DATA_FACTORIES[storeType]) {
  console.error(
    `Invalid DATA_STORE "${storeType}": use "memory" (default) or "elastic".`,
  );
  process.exit(1);
}
const gamerData = DATA_FACTORIES[storeType]();

const rawgData = createRawgData(process.env.API_KEY);
const services = createServices(rawgData, gamerData);

const webApi = createWebApi(services);
const webSite = createWebSite(services, {
  defaultToken: process.env.GAMER_USER_TOKEN,
});

registerHelpers(Handlebars);

const app = express();

app.engine(
  "hbs",
  engine({
    handlebars: Handlebars,
    extname: ".hbs",
    defaultLayout: "main",
    layoutsDir: path.join(__dirname, "views/layouts"),
    partialsDir: path.join(__dirname, "views/partials"),
  }),
);
app.set("view engine", "hbs");
app.set("views", path.join(__dirname, "views"));

app.use(express.static(path.join(__dirname, "public")));
app.use(webApi);
app.use(webSite);

app.use(notFoundHandler);
app.use(errorHandler);

const server = app.listen(PORT, () => {
  console.log(`GAMER listening on port ${PORT} (store=${storeType})`);
});

server.on("error", (err) => {
  console.error("Error starting server", err);
  process.exit(1);
});
