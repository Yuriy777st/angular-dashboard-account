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
 * - GET /accounts/check-unique?name=... -> { unique: boolean } (case-insensitive)
 * - GET /account-options -> { segments, lines, brokers, underwriters }, from the accounts
 * - POST /accounts takes the fields a user enters and fills the rest (account number, stage,
 *   compliance checklist, zero premiums, a neutral winnability record)
 *
 * Mock behaviour:
 * - every request needs `Authorization: Bearer mock-<role>`; `viewer` may only read (403 on writes);
 * - responses are delayed by MOCK_DELAY_MS (default 300 ms) or the `X-Mock-Delay` header;
 * - the `X-Mock-Fail: <status>` header forces an error response (used to demo rollback);
 * - writes to /policies and new accounts are validated; a duplicate policy number or account
 *   name returns 409.
 * Data lives in memory and resets on restart; db.json itself is never modified.
 */
const jsonServer = require('json-server');
const seed = require('./db.json');

const WRITE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const POLICY_NO_PATTERN = /^\d{7,8}$/;
const APPETITES = ['High', 'Medium', 'Cautious'];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ACCOUNT_NAME_MAX = 80;
/** The fields a user enters for a new account; the server fills the rest. */
const ACCOUNT_FIELDS = /** @type {const} */ ([
  'name',
  'segment',
  'line',
  'broker',
  'underwriter',
  'renewalDate',
  'appetite',
]);
const COMPLIANCE_CHECKLIST = [
  'KYC verification',
  'Required Documentation',
  'Regulatory approval',
  'Financial Verification',
];

/** @param {unknown} value */
const text = (value) => (typeof value === 'string' ? value.trim() : '');
/** @param {string} name */
const nameKey = (name) => name.trim().toLowerCase();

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

  /** @param {string} name */
  const accountNameTaken = (name) =>
    db
      .get('accounts')
      .some((a) => nameKey(a.name) === nameKey(name))
      .value();

  api.get('/accounts/check-unique', (req, res) => {
    const name = text(req.query['name']);
    if (!name) return fail(res, 400, 'name query parameter is required');
    res.json({ unique: !accountNameTaken(name) });
  });

  api.get('/account-options', (_req, res) => {
    /** @param {'segment' | 'line' | 'broker' | 'underwriter'} key @returns {string[]} */
    const distinct = (key) =>
      [...new Set(db.get('accounts').map(key).value())].sort((a, b) => a.localeCompare(b));
    res.json({
      segments: distinct('segment'),
      lines: distinct('line'),
      brokers: distinct('broker'),
      underwriters: distinct('underwriter'),
    });
  });

  api.post('/accounts', (req, res) => {
    const body = req.body ?? {};
    /** @type {Record<(typeof ACCOUNT_FIELDS)[number], string>} */
    const input = Object.fromEntries(ACCOUNT_FIELDS.map((key) => [key, text(body[key])]));
    const missing = ACCOUNT_FIELDS.filter((key) => !input[key]);
    if (missing.length) return fail(res, 400, `Missing fields: ${missing.join(', ')}`);
    if (input.name.length > ACCOUNT_NAME_MAX) return fail(res, 400, 'Account name is too long');
    if (!APPETITES.includes(input.appetite)) return fail(res, 400, 'Unknown appetite');
    if (!ISO_DATE.test(input.renewalDate)) return fail(res, 400, 'Renewal date must be yyyy-MM-dd');
    if (accountNameTaken(input.name)) {
      return fail(res, 409, `An account named "${input.name}" already exists`);
    }

    const accounts = db.get('accounts');
    const id = Math.max(0, ...accounts.map('id').value()) + 1;
    const numbers = new Set(accounts.map('accountNumber').value());
    let accountNumber = '';
    do accountNumber = String(10000 + Math.floor(Math.random() * 90000));
    while (numbers.has(accountNumber));

    const account = {
      id,
      ...input,
      premium: 0,
      ratedPremium: 0,
      lossRatio: 0,
      status: 'Pending',
      triage: 0,
      winnabilityScore: 50,
      accountNumber,
      address: { street: '', city: '', state: '', zip: '' },
      stage: 'Submitted',
      compliance: COMPLIANCE_CHECKLIST.map((label, index) => ({
        id: index + 1,
        label,
        done: false,
      })),
      needsAttention: [],
      performance: { lossRatioTarget: 45, premiumGrowthPct: 0, premiumActual: 0, premiumTarget: 0 },
    };
    accounts.push(account).write();
    // The account page loads it; a new account has no history or factors yet.
    db.get('winnability')
      .push({
        id,
        accountId: id,
        history: [{ label: 'Now', value: account.winnabilityScore }],
        position: { topCompetitor: null },
        increasing: [],
        decreasing: [],
        recommendations: [],
      })
      .write();
    res.status(201).json(account);
  });

  /**
   * Policy numbers of writes still in flight. The json-server router does not store a write
   * in the same tick as this check, so two requests at once would both pass it.
   * @type {Set<string>}
   */
  const policyNosInFlight = new Set();

  api.use('/policies', (req, res, next) => {
    if (req.method !== 'POST' && req.method !== 'PUT' && req.method !== 'PATCH') return next();
    const id = Number(req.path.split('/')[1]);
    const body = req.body ?? {};
    if (req.method === 'POST' && !db.get('accounts').some({ id: body.accountId }).value()) {
      return fail(res, 400, 'Unknown account');
    }
    if (req.method !== 'PATCH' || 'policyNo' in body) {
      const policyNo = String(body.policyNo ?? '');
      if (!POLICY_NO_PATTERN.test(policyNo)) {
        return fail(res, 400, 'Policy number must contain 7 or 8 digits');
      }
      const duplicate =
        policyNosInFlight.has(policyNo) ||
        db
          .get('policies')
          .some((p) => p.policyNo === policyNo && p.id !== id)
          .value();
      if (duplicate) return fail(res, 409, `Policy number ${policyNo} already exists`);
      policyNosInFlight.add(policyNo);
      res.on('close', () => policyNosInFlight.delete(policyNo));
    }
    next();
  });

  api.use(router);
  app.use('/api', api);
  app.use((_req, res) => fail(res, 404, 'Not found'));

  return app;
}

module.exports = { createApp };
