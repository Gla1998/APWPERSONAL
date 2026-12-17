import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import express from 'express';
import hbs from 'hbs';
import request from 'supertest';
import createListsRouter from '../../web/site/gamer-lists-web.mjs';

test('the new list form creates a list for the signed-in user', async (t) => {
    const user = { id: 'test-user', username: 'Player' };
    const createUserList = t.mock.fn(async () => { });
    const usersServices = { fetchUserIdByToken: async () => user };
    const templates = hbs.create();
    templates.registerPartials(fileURLToPath(new URL('../../views/partials/', import.meta.url)));

    const app = express();
    app.engine('hbs', templates.__express);
    app.set('view engine', 'hbs');
    app.set('views', fileURLToPath(new URL('../../views/', import.meta.url)));
    app.use('/lists', createListsRouter({ createUserList }, usersServices));

    const browser = request.agent(app).set('Authorization', 'Bearer test-token');
    const page = await browser.get('/lists/create').expect(200);
    const form = page.text.match(/<form\s+action="([^"]+)"\s+method="post">/i);
    assert.ok(form, 'The new list page should render a POST form');

    await browser.post(form[1])
        .type('form')
        .send({ name: 'Co-op games', description: 'Games to play with friends' })
        .expect(302)
        .expect('Location', '/lists');

    assert.deepEqual(createUserList.mock.calls.map(call => call.arguments), [
        [user.id, 'Co-op games', 'Games to play with friends']
    ]);
});
