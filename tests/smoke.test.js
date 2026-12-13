const assert = require('assert');
const http = require('http');
const { spawn } = require('child_process');
const path = require('path');

const PORT = 3099;
const BASE = `http://127.0.0.1:${PORT}`;

function get(urlPath) {
  return new Promise((resolve, reject) => {
    http.get(BASE + urlPath, (res) => {
      let body = '';
      res.on('data', c => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, body, ct: res.headers['content-type'] || '' }));
    }).on('error', reject);
  });
}

async function waitForServer(retries = 25) {
  for (let i = 0; i < retries; i++) {
    try {
      const r = await get('/');
      if (r.status === 200) return;
    } catch {}
    await new Promise(r => setTimeout(r, 120));
  }
  throw new Error('Server failed to start');
}

(async () => {
  const proc = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'index.js')], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  try {
    await waitForServer();

    const endpoints = [
      '/',
      '/css/tokens.css',
      '/js/core/app.js',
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

    for (const ep of endpoints) {
      const r = await get(ep);
      assert.strictEqual(r.status, 200, `Expected 200 for ${ep}, got ${r.status}: ${r.body.slice(0, 120)}`);
      if (ep.startsWith('/api/')) {
        JSON.parse(r.body);
      }
      console.log(`OK 200 ${ep}`);
    }

    console.log('SMOKE TEST PASS');
  } finally {
    proc.kill('SIGTERM');
  }
})().catch(err => {
  console.error('SMOKE TEST FAIL:', err);
  process.exit(1);
});
