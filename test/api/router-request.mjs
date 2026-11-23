import express from 'express';
import request from 'supertest';
import { errorMiddleware } from '../../middleware/middlewares.mjs';

export function routerRequest(path, router) {
    const app = express();
    app.use(path, router);
    app.use(errorMiddleware);
    return request(app);
}
