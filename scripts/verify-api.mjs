import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

process.env.VERCEL = '1';
process.env.NODE_ENV = 'production';
process.env.NAFTAL_AUTH_SECRET = 'verify-api-secret-key-0123456789abcdef';
const tmpDataDir = path.resolve(process.cwd(), '.tmp-verify-naftal');
process.env.NAFTAL_DATA_DIR = tmpDataDir;

const apiPath = path.resolve(process.cwd(), 'api', 'index.js');
if (!fs.existsSync(apiPath)) {
  console.error('api/index.js not found. Run "npm run build" first.');
  process.exit(1);
}

const { default: app } = await import(`file://${apiPath}`);
const server = http.createServer(app);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

async function reqJson(method, route, options = {}) {
  const headers = {
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers || {}),
  };
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${baseUrl}${route}`, {
    method,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const raw = await res.text();
  let data = null;
  try {
    data = JSON.parse(raw);
  } catch {
    data = raw;
  }
  return { status: res.status, data, raw };
}

let passed = 0;
async function check(name, fn) {
  await fn();
  passed += 1;
  console.log(`[PASS] ${name}`);
}

try {
  await check('GET /api/health returns ok:true', async () => {
    const r = await reqJson('GET', '/api/health');
    assert.equal(r.status, 200);
    assert.equal(r.data.ok, true);
  });

  await check('GET /api/bootstrap hides users, orders, and credentials', async () => {
    const r = await reqJson('GET', '/api/bootstrap');
    assert.equal(r.status, 200);
    assert.equal(r.data.ok, true);
    assert.ok(Array.isArray(r.data.products) && r.data.products.length > 0);
    assert.ok(!('users' in r.data));
    assert.ok(!('orders' in r.data));
    assert.ok(!r.raw.includes('passwordHash'));
  });

  await check('Unauthenticated protected and static DB routes are blocked', async () => {
    assert.equal((await reqJson('GET', '/api/portal/state')).status, 401);
    assert.equal((await reqJson('GET', '/api/admin/download/naftal_service_xampp.sql')).status, 401);
    assert.equal((await reqJson('GET', '/database/naftal_service_xampp.sql')).status, 403);
    assert.equal((await reqJson('GET', '/xampp-php82/connexion.php')).status, 403);
  });

  await check('Public order tracking masks address, total, and items', async () => {
    const r = await reqJson('GET', '/api/orders/track?ref=CMD-2026-0412');
    assert.equal(r.status, 200);
    assert.equal(r.data.order.adresse, undefined);
    assert.equal(r.data.order.total, undefined);
    assert.equal(r.data.order.items, undefined);
  });

  const tokens = {};
  await check('All 7 canonical roles authenticate from a .vercel.app origin', async () => {
    const creds = [
      ['ADM-2278', 'Admin@2278', 'Administrateur'],
      ['EMP-2278', 'Agent@2278', 'Employé commercial'],
      ['LIV-01', 'Livreur@01', 'Livreur'],
      ['N7619', 'Naftal@N7619', 'Client'],
      ['C3454', 'Naftal@C3454', 'Client'],
      ['R2736', 'Naftal@R2736', 'Client'],
      ['R3121', 'Naftal@R3121', 'Client'],
    ];
    for (const [identifier, password, expectedRole] of creds) {
      const r = await reqJson('POST', '/api/auth/login', {
        headers: {
          Origin: 'https://naftal-service.vercel.app',
          'X-Forwarded-Host': 'naftal-service.vercel.app',
        },
        body: { identifier, password },
      });
      assert.equal(r.status, 200, `Login failed for ${identifier}`);
      assert.equal(r.data.user.role, expectedRole);
      assert.ok(!r.raw.includes('passwordHash'));
      tokens[identifier] = r.data.token;
    }
  });

  await check('Client IDOR isolation blocks cross-account invoices', async () => {
    assert.equal(
      (await reqJson('GET', '/api/orders/CMD-2026-0412/document', { token: tokens.N7619 })).status,
      200
    );
    assert.equal(
      (await reqJson('GET', '/api/orders/CMD-2026-0411/document', { token: tokens.N7619 })).status,
      403
    );
  });

  await check('Driver BL mode strips prices and blocks unassigned orders/deliveries', async () => {
    const bl = await reqJson('GET', '/api/orders/CMD-2026-0410/document', { token: tokens['LIV-01'] });
    assert.equal(bl.status, 200);
    assert.equal(bl.data.docType, 'bl');
    assert.equal(bl.data.order.total, undefined);
    assert.ok(bl.data.order.items.every((it) => it.pu === undefined));
    assert.equal(
      (await reqJson('GET', '/api/orders/CMD-2026-0408/document', { token: tokens['LIV-01'] })).status,
      403
    );
    assert.equal(
      (await reqJson('PATCH', '/api/deliveries/3/complete', { token: tokens['LIV-01'] })).status,
      403
    );
  });

  await check('Forged role header rejected and SSRF host blocked on /api/db/test', async () => {
    const forged = await reqJson('POST', '/api/db/test', {
      headers: { 'X-Naftal-Admin-Role': 'Administrateur' },
      body: { host: '127.0.0.1', port: 3306 },
    });
    assert.equal(forged.status, 401);

    const ssrf = await reqJson('POST', '/api/db/test', {
      token: tokens['ADM-2278'],
      body: { host: '169.254.169.254', port: 3306 },
    });
    assert.equal(ssrf.status, 400);
  });

  await check('Authenticated Admin can download SQL schema', async () => {
    const dl = await reqJson('GET', '/api/admin/download/naftal_service_xampp.sql', {
      token: tokens['ADM-2278'],
    });
    assert.equal(dl.status, 200);
    assert.ok(dl.raw.includes('CREATE TABLE IF NOT EXISTS'));
  });

  await check('Built dist/ contains SPA entry and static assets', async () => {
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'dist', 'index.html')));
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'dist', 'favicon.ico')));
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'dist', 'assets', 'aistudio', 'loogo_79785eef.jpeg')));
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'dist', 'src', 'assets', 'images')));
  });

  console.log(`\nALL ${passed} VERIFICATION CHECKS PASSED.`);
} finally {
  await new Promise((resolve) => server.close(resolve));
  if (fs.existsSync(tmpDataDir)) {
    fs.rmSync(tmpDataDir, { recursive: true, force: true });
  }
}
