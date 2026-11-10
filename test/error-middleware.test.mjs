import { after, before, describe, it } from 'node:test';
import { assert } from 'chai';
import express from 'express';
import errors from '../errors/errors.mjs';
import { authenticationMiddleWare, errorMiddleware } from '../middleware/middlewares.mjs';
import { validateHeaderMethodParams } from '../utils/utils.mjs';

describe('Global application error handling', () => {
    let server;
    let baseUrl;

    before(async () => {
        const app = express();
        
        app.use(express.json());
        const router = express.Router();
        router.get('/missing', async () => {
            throw errors.ITEM_NOT_FOUND_CODE('The requested list does not exist.', 'List');
        });
        router.post('/validate', async (req, res) => {
            validateHeaderMethodParams({ POST: { body: ['username'] } }, req, 'body');
            res.json({ ok: true });
        });
        router.get('/private', authenticationMiddleWare, (req, res) => res.json({ ok: true }));
        router.get('/forbidden', () => { throw errors.FORBIDDEN('This action is not allowed.'); });
        router.get('/unknown', () => { throw new Error('Unexpected failure'); });
        router.get('/unknown-code', () => { throw { code: 999, message: 'Unknown application code' }; });
        app.use(router);
        app.use(errorMiddleware);
        server = app.listen(0, '127.0.0.1');
        await new Promise(resolve => server.once('listening', resolve));
        baseUrl = `http://127.0.0.1:${server.address().port}`;
    });

    after(async () => {
        await new Promise((resolve, reject) => server.close(err => err ? reject(err) : resolve()));
    });

    it('converts an asynchronous known error to RFC 9457 Problem Details', async () => {
        const response = await fetch(`${baseUrl}/missing`);
        assert.equal(response.status, 404);
        assert.include(response.headers.get('content-type'), 'application/problem+json');
        assert.deepEqual(await response.json(), {
            type: 'about:blank',
            title: 'Not Found',
            status: 404,
            detail: 'The requested list does not exist.',
            instance: '/missing'
        });
    });

    it('handles a missing body and missing required properties as known errors', async () => {
        for (const body of [undefined, '{}']) {
            const response = await fetch(`${baseUrl}/validate`, {
                method: 'POST',
                ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body })
            });
            assert.equal(response.status, 400);
            const problem = await response.json();
            assert.equal(problem.title, 'Bad Request');
            assert.include(problem.detail, 'username');
        }
    });

    it('sends a 401 problem and Bearer challenge for missing or invalid credentials', async () => {
        for (const authorization of [undefined, 'Basic example', 'Bearer unknown-test-token']) {
            const response = await fetch(`${baseUrl}/private`, {
                headers: authorization ? { Authorization: authorization } : {}
            });
            assert.equal(response.status, 401);
            assert.equal(response.headers.get('www-authenticate'), 'Bearer');
            assert.equal((await response.json()).status, 401);
        }
    });

    it('maps a forbidden application error to 403', async () => {
        const response = await fetch(`${baseUrl}/forbidden`);
        assert.equal(response.status, 403);
        assert.equal((await response.json()).title, 'Forbidden');
    });

    it('lets Express handle unexpected errors and unknown codes', async () => {
        for (const path of ['/unknown', '/unknown-code']) {
            const response = await fetch(baseUrl + path);
            assert.equal(response.status, 500);
            assert.include(response.headers.get('content-type'), 'text/html');
            assert.include(await response.text(), 'Internal Server Error');
        }
    });

    it('lets Express handle malformed JSON instead of treating it as a known error', async () => {
        const response = await fetch(`${baseUrl}/validate`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{'
        });
        assert.equal(response.status, 400);
        assert.include(response.headers.get('content-type'), 'text/html');
        await response.text();
    });

    it('forwards the original error when headers have already been sent', () => {
        const error = errors.INVALID_PARAMETER('username', 'Missing username.');
        let forwarded;
        errorMiddleware(error, {}, { headersSent: true }, err => { forwarded = err; });
        assert.strictEqual(forwarded, error);
    });
});
