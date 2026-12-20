import { strict as assert } from 'node:assert';
import express from 'express';
import request from 'supertest';
import { describe, it } from 'mocha';
import createWebSite from '../../api/gamer-web-site.mjs';

describe('gamer web site', () => {
  it('creates a user and retains its token in an HttpOnly cookie', async () => {
    const app = express().use(createWebSite(serviceDouble()));
    const response = await request(app).post('/site/users').type('form').send({ username: 'ana' }).expect(303);
    assert.match(response.headers['set-cookie'][0], /gamerToken=test-token/);
    assert.match(response.headers['set-cookie'][0], /HttpOnly/);
  });

  it('renders the catalogue and submits list changes as POST requests', async () => {
    const services = serviceDouble();
    const app = express().use(createWebSite(services));
    await request(app).get('/site/games?search=zelda').expect(200).expect(/Zelda/);
    await request(app).post('/site/lists').set('Cookie', 'gamerToken=test-token').type('form').send({ name: 'Favorites', description: '' }).expect(303);
    assert.equal(services.createdList, true);
    await request(app).post('/site/lists/list-1/delete').set('Cookie', 'gamerToken=test-token').expect(303);
    assert.equal(services.deletedList, true);
  });
});
function serviceDouble() {
  return {
    async createUser(username) { return { id: 'user-1', username, token: 'test-token' }; },
    async authenticateUser(token) { if (token !== 'test-token') throw new Error('bad token'); return { id: 'user-1', username: 'ana' }; },
    async getGames() { return { page: 1, results: [{ id: 1, name: 'Zelda', releaseDate: '2026-01-01' }] }; },
    async getGameDetails(id) { return { id, name: 'Zelda', description: 'Adventure', games: [] }; },
    async getUserLists() { return [{ id: 'list-1', name: 'Favorites', description: '' }]; },
    async createList() { this.createdList = true; return { id: 'list-1', name: 'Favorites', description: '', games: [] }; },
    async editList() { return {}; },
    async getListById() { return { id: 'list-1', name: 'Favorites', description: '', games: [] }; },
    async deleteList() { this.deletedList = true; },
    async addGameToList() { return {}; },
    async removeGameFromList() { return {}; }
  };
}
