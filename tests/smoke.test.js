const assert = require('assert');
const http = require('http');
const fs = require('fs');
const { spawn } = require('child_process');
const path = require('path');

const PORT = 3098;
const BASE = `http://127.0.0.1:${PORT}`;
const DB_FILE = path.join(__dirname, '..', 'data', 'db.json');

function req(method, urlPath, body = null, token = '') {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const opts = {
      method,
      headers: {
        ...(payload ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload) } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      }
    };
    const r = http.request(BASE + urlPath, opts, (res) => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    r.on('error', reject);
    if (payload) r.write(payload);
    r.end();
  });
}

async function waitForServer(retries = 25) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await req('GET', '/');
      if (r.status === 200) return;
    } catch {}
    await new Promise(r => setTimeout(r, 120));
  }
  throw new Error('Server failed to start');
}

(async () => {
  if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);

  const proc = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'index.js')], {
    env: { ...process.env, PORT: String(PORT), SUPABASE_URL: '', SUPABASE_KEY: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    await waitForServer();

    const publicGets = [
      '/',
      '/css/tokens.css',
      '/js/core/app.js',
      '/js/ui/authModal.js',
      '/api/me',
      '/api/repos',
      '/api/repos/utkarsh/aether-zero',
      '/api/repos/utkarsh/aether-zero/issues',
      '/api/repos/utkarsh/aether-zero/pulls',
      '/api/repos/utkarsh/aether-zero/commits',
      '/api/repos/utkarsh/aether-zero/branches',
      '/api/repos/utkarsh/aether-zero/actions',
      '/api/repos/utkarsh/aether-zero/releases',
      '/api/repos/utkarsh/aether-zero/discussions',
      '/api/search?q=aether',
      '/api/explore',
      '/api/gists',
      '/api/notifications',
      '/api/users/utkarsh',
      '/api/orgs/aether-labs'
    ];

    for (const ep of publicGets) {
      const r = await req('GET', ep);
      assert.strictEqual(r.status, 200, `Expected 200 for ${ep}, got ${r.status}: ${r.body}`);
      if (ep.startsWith('/api/')) JSON.parse(r.body);
      console.log(`OK 200 ${ep}`);
    }

    // 1. Unauthenticated write must be rejected (401)
    const unauthPost = await req('POST', '/api/repos', { name: 'unauth-repo' });
    assert.strictEqual(unauthPost.status, 401, `Expected 401, got ${unauthPost.status}`);
    console.log('OK 401 unauthenticated POST /api/repos blocked');

    // 2. Sign up Alice & Bob
    const sAlice = await req('POST', '/api/auth/signup', {
      email: 'alice@example.com', password: 'password123', username: 'alice'
    });
    assert.strictEqual(sAlice.status, 201);
    const aliceToken = JSON.parse(sAlice.body).access_token;
    assert(aliceToken, 'Missing alice token');

    const sBob = await req('POST', '/api/auth/signup', {
      email: 'bob@example.com', password: 'password123', username: 'bob'
    });
    assert.strictEqual(sBob.status, 201);
    const bobToken = JSON.parse(sBob.body).access_token;

    // 3. Alice creates a private repo
    const cRepo = await req('POST', '/api/repos', {
      name: 'secret-repo', visibility: 'private', description: 'Private test'
    }, aliceToken);
    assert.strictEqual(cRepo.status, 201, cRepo.body);

    // 4. Unauthenticated GET & Bob GET on private repo must be 404
    const anonGetPriv = await req('GET', '/api/repos/alice/secret-repo');
    assert.strictEqual(anonGetPriv.status, 404);
    const bobGetPriv = await req('GET', '/api/repos/alice/secret-repo', null, bobToken);
    assert.strictEqual(bobGetPriv.status, 404);
    console.log('OK 404 private repo hidden from guests & other users');

    // 5. Bob trying to delete Alice's public/owned repo must be 403
    const alicePub = await req('POST', '/api/repos', { name: 'pub-repo', visibility: 'public' }, aliceToken);
    assert.strictEqual(alicePub.status, 201);
    const bobDel = await req('DELETE', '/api/repos/alice/pub-repo', null, bobToken);
    assert.strictEqual(bobDel.status, 403, `Expected 403, got ${bobDel.status}`);
    console.log('OK 403 cross-user repo deletion blocked');

    // 6. Alice can delete her own repo (200)
    const aliceDel = await req('DELETE', '/api/repos/alice/pub-repo', null, aliceToken);
    assert.strictEqual(aliceDel.status, 200);
    console.log('OK 200 owner repo deletion succeeded');

    console.log('ALL AUTH + RBAC + API SMOKE TESTS PASS');
  } finally {
    proc.kill('SIGTERM');
    if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
  }
})().catch(err => {
  console.error('SMOKE TEST FAIL:', err);
  process.exit(1);
});
