import { post, put } from './fetch-wrapper.mjs';
import createUriManager from './uri-manager.mjs';

const uri = createUriManager('rawg-games');

let indexReady;

async function ensureIndex() {
    if (!indexReady) {
        indexReady = put(uri.createIndex()).catch(error => {
            if (error.status === 400 && error.body?.error?.type === 'resource_already_exists_exception') {
                return;
            }
            indexReady = undefined;
            throw error;
        });
    }
    return indexReady;
}

