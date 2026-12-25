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
  await check('All 7 canonical roles authenticate with strict method & mode checks', async () => {
    const originHeaders = {
      Origin: 'https://naftal-service.vercel.app',
      'X-Forwarded-Host': 'naftal-service.vercel.app',
    };
    const creds = [
      ['ADM-2278', 'k.benali@naftal-service.dz', 'directeur', 'Naftal@2026', 'Administrateur'],
      ['EMP-2278', 'n.mansouri@naftal-service.dz', 'employe', 'Naftal@2026', 'Employé commercial'],
      ['LIV-01', 'y.boudjemaa@naftal-service.dz', 'employe', 'Naftal@2026', 'Livreur'],
      ['N7619', 'N7619', 'client', 'Naftal@2026', 'Client'],
      ['C3454', 'C3454', 'client', 'Naftal@2026', 'Client'],
      ['R2736', 'R2736', 'client', 'Naftal@2026', 'Client'],
      ['R3121', 'R3121', 'client', 'Naftal@2026', 'Client'],
    ];
    for (const [key, identifier, loginMode, password, expectedRole] of creds) {
      const r = await reqJson('POST', '/api/auth/login', {
        headers: originHeaders,
        body: { identifier, loginMode, password },
      });
      assert.equal(r.status, 200, `Login failed for ${key} (${identifier})`);
      assert.equal(r.data.user.role, expectedRole);
      assert.ok(!r.raw.includes('passwordHash'));
      tokens[key] = r.data.token;
    }

    // Directeur & Employé cannot log in with account codes (even if loginMode omitted)
    assert.equal(
      (await reqJson('POST', '/api/auth/login', { headers: originHeaders, body: { identifier: 'ADM-2278', loginMode: 'directeur', password: 'Naftal@2026' } })).status,
      400
    );
    assert.equal(
      (await reqJson('POST', '/api/auth/login', { headers: originHeaders, body: { identifier: 'ADM-2278', password: 'Naftal@2026' } })).status,
      400
    );
    assert.equal(
      (await reqJson('POST', '/api/auth/login', { headers: originHeaders, body: { identifier: 'EMP-2278', loginMode: 'employe', password: 'Naftal@2026' } })).status,
      400
    );
    // Client cannot log in with email
    assert.equal(
      (await reqJson('POST', '/api/auth/login', { headers: originHeaders, body: { identifier: 'n7619@pva-naftal.dz', loginMode: 'client', password: 'Naftal@2026' } })).status,
      400
    );
    assert.equal(
      (await reqJson('POST', '/api/auth/login', { headers: originHeaders, body: { identifier: 'n7619@pva-naftal.dz', password: 'Naftal@2026' } })).status,
      400
    );
    // Cross-mode mismatch rejected
    assert.equal(
      (await reqJson('POST', '/api/auth/login', { headers: originHeaders, body: { identifier: 'n.mansouri@naftal-service.dz', loginMode: 'directeur', password: 'Naftal@2026' } })).status,
      403
    );
    assert.equal(
      (await reqJson('POST', '/api/auth/login', { headers: originHeaders, body: { identifier: 'k.benali@naftal-service.dz', loginMode: 'employe', password: 'Naftal@2026' } })).status,
      403
    );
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

  await check('Catalog CRUD (add/edit/delete) works for Admin & Commercial and blocks Client/Livreur', async () => {
    const createRes = await reqJson('POST', '/api/products', {
      token: tokens['ADM-2278'],
      body: {
        ref: 'TEST-CRUD-99',
        nom: 'Produit Test CRUD',
        cat: 'Lubrifiants',
        sub: 'Huiles moteur',
        prix: 4500,
        unite: 'Bidon 5L',
        stock: 10,
        desc: 'Fiche temporaire de vérification CRUD.',
      },
    });
    assert.equal(createRes.status, 201);
    const createdId = createRes.data.product.id;

    assert.equal(
      (
        await reqJson('PATCH', `/api/products/${createdId}`, {
          token: tokens.N7619,
          body: { prix: 1 },
        })
      ).status,
      403
    );
    assert.equal(
      (
        await reqJson('DELETE', `/api/products/${createdId}`, {
          token: tokens['LIV-01'],
        })
      ).status,
      403
    );

    const patchRes = await reqJson('PATCH', `/api/products/${createdId}`, {
      token: tokens['EMP-2278'],
      body: {
        nom: 'Produit Test Modifié',
        cat: 'Liquides',
        sub: 'Refroidissement',
        prix: 5200,
        unite: 'Bidon 4L',
        desc: 'Fiche modifiée par agent commercial.',
      },
    });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.data.product.nom, 'Produit Test Modifié');
    assert.equal(patchRes.data.product.cat, 'Liquides');
    assert.equal(patchRes.data.product.sub, 'Refroidissement');
    assert.equal(patchRes.data.product.prix, 5200);

    const delRes = await reqJson('DELETE', `/api/products/${createdId}`, {
      token: tokens['ADM-2278'],
    });
    assert.equal(delRes.status, 200);
    assert.equal(delRes.data.deletedId, createdId);
    assert.equal(
      (
        await reqJson('DELETE', `/api/products/${createdId}`, {
          token: tokens['ADM-2278'],
        })
      ).status,
      404
    );
  });

  await check('Orders submit directly without OTP and /api/orders/otp/request is removed', async () => {
    const otpRes = await reqJson('POST', '/api/orders/otp/request', {
      token: tokens['N7619'],
      body: { email: 'n7619@pva-naftal.dz' },
    });
    assert.equal(otpRes.status, 404);

    const orderRes = await reqJson('POST', '/api/orders', {
      token: tokens['N7619'],
      body: {
        mode: 'Livraison à domicile',
        adresse: 'Route de Mazagran, Mostaganem',
        paymentMethod: 'Virement bancaire',
        items: [{ productId: 1, qty: 1 }],
      },
    });
    assert.equal(orderRes.status, 201);
    assert.equal(orderRes.data.ok, true);
    assert.ok(orderRes.data.order?.id?.startsWith('CMD-'));
    assert.equal(orderRes.data.order.statut, 'en_attente');
  });

  await check('Admin-only CRUD for localites and depots enforces RBAC', async () => {
    assert.equal(
      (
        await reqJson('POST', '/api/admin/localites', {
          body: { code: 'T9001', nom: 'TEST LOC', type: 'PVA' },
        })
      ).status,
      401
    );
    assert.equal(
      (
        await reqJson('POST', '/api/admin/localites', {
          token: tokens['EMP-2278'],
          body: { code: 'T9001', nom: 'TEST LOC', type: 'PVA' },
        })
      ).status,
      403
    );
    assert.equal(
      (
        await reqJson('POST', '/api/admin/depots', {
          token: tokens['N7619'],
          body: { code: 'R9001', raisonSociale: 'S/S TEST', region: 'Mostaganem' },
        })
      ).status,
      403
    );

    const locAdd = await reqJson('POST', '/api/admin/localites', {
      token: tokens['ADM-2278'],
      body: { code: 'T9001', nom: 'TEST PVA', type: 'PVA' },
    });
    assert.equal(locAdd.status, 201);
    const locId = locAdd.data.localite.id;
    const locPatch = await reqJson('PATCH', `/api/admin/localites/${locId}`, {
      token: tokens['ADM-2278'],
      body: { nom: 'TEST GL EDITED', type: 'GL' },
    });
    assert.equal(locPatch.status, 200);
    assert.equal(locPatch.data.localite.type, 'GL');
    const locDel = await reqJson('DELETE', `/api/admin/localites/${locId}`, {
      token: tokens['ADM-2278'],
    });
    assert.equal(locDel.status, 200);

    const depAdd = await reqJson('POST', '/api/admin/depots', {
      token: tokens['ADM-2278'],
      body: { code: 'R9001', raisonSociale: 'S/S GD R9001 TEST', region: 'Mostaganem', di: '222', secteur: '25', unite: '822' },
    });
    assert.equal(depAdd.status, 201);
    const depId = depAdd.data.depot.id;
    const depPatch = await reqJson('PATCH', `/api/admin/depots/${depId}`, {
      token: tokens['ADM-2278'],
      body: { region: 'Oran', unite: '831' },
    });
    assert.equal(depPatch.status, 200);
    assert.equal(depPatch.data.depot.region, 'Oran');
    assert.equal(depPatch.data.depot.unite, '831');
    const depDel = await reqJson('DELETE', `/api/admin/depots/${depId}`, {
      token: tokens['ADM-2278'],
    });
    assert.equal(depDel.status, 200);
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
