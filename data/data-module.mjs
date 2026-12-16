import errors from "../web/errors/errors.mjs";

const dataImplementationName = process.env.DATA_STORE || "memory";

const implementations = {
    memory: "./memory/memory-module.mjs",
    elastic: "./elastic/elastic-module.mjs"
};

const modulePath = implementations[dataImplementationName];

if (!modulePath) {
    throw errors.UNSUPPORTED_DATA_STORE(`Unsupported DATA_STORE "${dataImplementationName}". Use "memory" or "elastic".`);
}

const { default: data } = await import(modulePath);

export default data;