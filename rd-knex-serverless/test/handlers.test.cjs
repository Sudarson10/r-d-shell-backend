const {test} = require('node:test');
const assert = require('node:assert/strict');
const knex = require('knex');
const {createHandler} = require('../dist/handlers');
const {usersQuery} = require('../dist/orm/users.repository');
const {handler: initialize} = require('../dist/initializer');

test('GET /users returns demo data with HTTP 200', async () => {
  const rows = [{user_id: 1, username: 'demo_user_01'}];
  const res = await createHandler(async () => rows)({routeKey: 'GET /users'});
  assert.equal(res.statusCode, 200);
  assert.deepEqual(JSON.parse(res.body), rows);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('unknown route never queries the database', async () => {
  let called = false;
  const res = await createHandler(async () => {called = true; return []})({routeKey: 'POST /users'});
  assert.equal(res.statusCode, 404);
  assert.equal(called, false);
});

test('database failure returns a generic HTTP 500', async () => {
  const res = await createHandler(async () => {throw Object.assign(new Error('sensitive'), {code: 'TEST_ERROR'})})({routeKey: 'GET /users'});
  assert.equal(res.statusCode, 500);
  assert.equal(res.body.includes('sensitive'), false);
});

test('query explicitly selects two safe fields and limits result size', async () => {
  const db = knex({client: 'mysql2'});
  try {
    const query = usersQuery(db).toSQL();
    assert.equal(query.sql, 'select `user_id`, `username` from `users` order by `user_id` asc limit ?');
    assert.deepEqual(query.bindings, [100]);
  } finally { await db.destroy() }
});

test('initializer ignores any HTTP API request', async () => {
  assert.deepEqual(await initialize({action: 'initialize', routeKey: 'POST /initialize', version: '2.0'}), {
    status: 'ignored', message: 'Direct initialization event required'
  });
});

test('Knex loads the bundled RDS root CA file with certificate and host verification', async () => {
  const {createDb} = require('../dist/orm/db');
  const {createSecureContext} = require('node:tls');
  const {X509Certificate} = require('node:crypto');
  const vars = {
    DB_NAME: 'login_db',
    DB_HOST: 'example.ap-south-1.rds.amazonaws.com',
    DB_USER: 'login_reader',
    DB_PASSWORD: 'sample',
    NODE_EXTRA_CA_CERTS: '/nonexistent/legacy.pem'
  };
  const saved = Object.fromEntries([...Object.keys(vars), 'RDS_CA_PATH'].map(key => [key,process.env[key]]));
  let db;
  try {
    Object.assign(process.env, vars);
    delete process.env.RDS_CA_PATH;
    db = createDb();
    const ssl = db.client.connectionSettings.ssl;
    assert.equal(ssl.rejectUnauthorized, true);
    assert.equal(ssl.verifyIdentity, true);
    const first = new X509Certificate(ssl.ca);
    assert.match(first.subject,/Amazon RDS ap-south-1 Root CA/);
    assert.doesNotThrow(() => createSecureContext({ca:ssl.ca}));
  } finally {
    await db?.destroy();
    for (const [key,value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
