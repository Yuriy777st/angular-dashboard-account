// @ts-check
// Vercel Serverless Function that serves the mock API in production.
// vercel.json rewrites /api/<path> to /api/server?__path=<path>; the original URL is restored
// here so json-server sees the same routes as locally. State is kept in memory per function
// instance, so writes are not persisted between cold starts.
const { createApp } = require('../mock-api/app');

const app = createApp();

/**
 * @param {import('http').IncomingMessage & { query?: unknown }} req
 * @param {import('http').ServerResponse} res
 */
module.exports = (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.searchParams.get('__path');
  if (path !== null) {
    url.searchParams.delete('__path');
    req.url = `/api/${path}${url.search}`;
  }
  // Let Express parse the query from the restored URL instead of Vercel's pre-parsed one.
  Object.defineProperty(req, 'query', { value: undefined, writable: true, configurable: true });
  return app(req, res);
};
