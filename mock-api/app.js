// @ts-check
/**
 * Mock REST API built on json-server 0.17 (Express).
 * Used by `npm run start:api` locally and by the Vercel function in `api/server.js`.
 *
 * All routes live under `/api`:
 * - json-server resources: /accounts, /policies, /workQueue, /news, /messages, /winnability,
 *   /users, /me, /portfolioGoals. Filtering, sorting and pagination use json-server params
 *   (`_page`, `_limit`, `_sort`, `_order`, `q`, `field_like`, `field_gte`, ...); paginated
 *   responses carry the `X-Total-Count` header.
 * - GET /policies/check-unique?policyNo=...&excludeId=... -> { unique: boolean }
 *
 * Mock behaviour:
 * - every request needs `Authorization: Bearer mock-<role>`; `viewer` may only read (403 on writes);
 * - responses are delayed by MOCK_DELAY_MS (default 300 ms) or the `X-Mock-Delay` header;
 * - the `X-Mock-Fail: <status>` header forces an error response (used to demo rollback);
 * - writes to /policies are validated, and a duplicate policy number returns 409.
 * Data lives in memory and resets on restart; db.json itself is never modified.
 */
const jsonServer = require('json-server');
const seed = require('./db.json');

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const POLICY_NO_PATTERN = /^\d{7,8}$/;

/**
 * @param {{ delayMs?: number, logger?: boolean }} [options]
 */
function createApp(options = {}) {
  const delayMs = options.delayMs ?? Number(process.env.MOCK_DELAY_MS ?? 300);
  const app = jsonServer.create();
  const router = jsonServer.router(structuredClone(seed));
  const db = router.db;

  /** @param {import('express').Response} res @param {number} status @param {string} message */
  const fail = (res, status, message) => res.status(status).json({ message });

  if (options.logger) {
    app.use((req, res, next) => {
      const start = Date.now();
      res.on('finish', () =>
        console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`),
      );
      next();
    });
  }

  app.use(jsonServer.bodyParser);

  const api = jsonServer.create();

  api.use((req, _res, next) => {
    const header = Number(req.get('x-mock-delay'));
    const ms = Number.isFinite(header) && header >= 0 ? header : delayMs;
    if (ms > 0) setTimeout(next, ms);
    else next();
  });

  api.use((req, res, next) => {
    const status = Number(req.get('x-mock-fail'));
    if (status >= 400 && status <= 599)
      return fail(res, status, `Simulated server error (${status})`);
    next();
  });

  api.use((req, res, next) => {
    const match = /^Bearer mock-(underwriter|viewer)$/.exec(req.get('authorization') ?? '');
    if (!match) return fail(res, 401, 'Missing or invalid authorization token');
    if (match[1] === 'viewer' && WRITE_METHODS.has(req.method)) {
      return fail(res, 403, 'Your role does not allow changes');
    }
    next();
  });

  api.get('/policies/check-unique', (req, res) => {
    const policyNo = String(req.query['policyNo'] ?? '').trim();
    const excludeId = Number(req.query['excludeId']);
    if (!policyNo) return fail(res, 400, 'policyNo query parameter is required');
    const taken = db
      .get('policies')
      .some((p) => p.policyNo === policyNo && p.id !== excludeId)
      .value();
    res.json({ unique: !taken });
  });

  api.use('/policies', (req, res, next) => {
    if (req.method !== 'POST' && req.method !== 'PUT' && req.method !== 'PATCH') return next();
    const id = Number(req.path.split('/')[1]);
    const body = req.body ?? {};
    if (req.method !== 'PATCH' || 'policyNo' in body) {
      const policyNo = String(body.policyNo ?? '');
      if (!POLICY_NO_PATTERN.test(policyNo)) {
        return fail(res, 400, 'Policy number must contain 7 or 8 digits');
      }
      const duplicate = db
        .get('policies')
        .some((p) => p.policyNo === policyNo && p.id !== id)
        .value();
      if (duplicate) return fail(res, 409, `Policy number ${policyNo} already exists`);
    }
    if (req.method === 'POST' && !db.get('accounts').some({ id: body.accountId }).value()) {
      return fail(res, 400, 'Unknown account');
    }
    next();
  });

  api.use(router);
  app.use('/api', api);
  app.use((_req, res) => fail(res, 404, 'Not found'));

  return app;
}

module.exports = { createApp };
