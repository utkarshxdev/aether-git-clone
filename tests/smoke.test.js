const assert = require('assert');
const http = require('http');
const fs = require('fs');
const { spawn, execFileSync } = require('child_process');
const path = require('path');

const PORT = 3098;
const BASE = `http://127.0.0.1:${PORT}`;
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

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
      const chunks = [];
      res.on('data', c => { chunks.push(c); });
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        resolve({ status: res.statusCode, body: buf.toString('utf8'), buf });
      });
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
      '/', '/css/tokens.css', '/js/core/app.js', '/js/ui/authModal.js',
      '/js/pages/accountSettings.js', '/api/me', '/api/repos',
      '/api/repos/utkarsh/aether-zero', '/api/repos/utkarsh/aether-zero/issues',
      '/api/repos/utkarsh/aether-zero/pulls', '/api/repos/utkarsh/aether-zero/commits',
      '/api/repos/utkarsh/aether-zero/branches', '/api/repos/utkarsh/aether-zero/actions',
      '/api/repos/utkarsh/aether-zero/releases', '/api/repos/utkarsh/aether-zero/discussions',
      '/api/search?q=aether', '/api/explore', '/api/gists',
      '/api/notifications', '/api/users/utkarsh', '/api/orgs/aether-labs'
    ];
    for (const ep of publicGets) {
      const r = await req('GET', ep);
      assert.strictEqual(r.status, 200, `Expected 200 for ${ep}, got ${r.status}`);
    }
    console.log('OK 21/21 public GET routes');

    // Auth + RBAC
    assert.strictEqual((await req('POST', '/api/repos', { name: 'x' })).status, 401);
    const sAlice = await req('POST', '/api/auth/signup', { email: 'alice@example.com', password: 'password123', username: 'alice' });
    assert.strictEqual(sAlice.status, 201);
    const aliceToken = JSON.parse(sAlice.body).access_token;

    const sBob = await req('POST', '/api/auth/signup', { email: 'bob@example.com', password: 'password123', username: 'bob' });
    const bobToken = JSON.parse(sBob.body).access_token;

    // PAT + SSH + Profile update
    const patRes = await req('POST', '/api/tokens', { name: 'CI Token' }, aliceToken);
    assert.strictEqual(patRes.status, 201);
    const ghp = JSON.parse(patRes.body).token;
    assert(ghp.startsWith('ghp_'));
    const meViaPat = await req('GET', '/api/me', null, ghp);
    assert.strictEqual(JSON.parse(meViaPat.body).login, 'alice');
    assert.strictEqual((await req('PATCH', '/api/me', { bio: 'Systems builder' }, aliceToken)).status, 200);
    assert.strictEqual((await req('POST', '/api/keys', { title: 'MacBook', key: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAITestKey' }, aliceToken)).status, 201);
    console.log('OK PAT (ghp_), SSH key, and profile update');

    // Create repo + branch + per-branch edit + real LCS diff + 3-way merge
    assert.strictEqual((await req('POST', '/api/repos', { name: 'engine', visibility: 'public' }, aliceToken)).status, 201);
    assert.strictEqual((await req('DELETE', '/api/repos/alice/engine', null, bobToken)).status, 403);
    assert.strictEqual((await req('POST', '/api/repos/alice/engine/branches', { name: 'feat-math', from: 'main' }, aliceToken)).status, 201);
    assert.strictEqual((await req('PUT', '/api/repos/alice/engine/blob?branch=feat-math', {
      path: 'math.js', content: 'export const add = (a, b) => a + b;\n'
    }, aliceToken)).status, 200);

    // main must NOT have math.js yet
    assert.strictEqual((await req('GET', '/api/repos/alice/engine/blob?branch=main&path=math.js')).status, 404);

    // Compare returns real diff
    const cmp = JSON.parse((await req('GET', '/api/repos/alice/engine/compare?base=main&head=feat-math')).body);
    assert.strictEqual(cmp.filesChanged.length, 1);
    assert(cmp.additions >= 1);

    // Open PR without manual patch -> auto-computed diff -> merge updates main!
    const prRes = await req('POST', '/api/repos/alice/engine/pulls', { title: 'Add math.js', head: 'feat-math', base: 'main' }, aliceToken);
    assert.strictEqual(prRes.status, 201);
    const prNum = JSON.parse(prRes.body).number;
    const mergeRes = await req('POST', `/api/repos/alice/engine/pulls/${prNum}/merge`, {}, aliceToken);
    assert.strictEqual(mergeRes.status, 200);
    assert.strictEqual((await req('GET', '/api/repos/alice/engine/blob?branch=main&path=math.js')).status, 200);
    console.log('OK Per-branch trees, real LCS diff, and 3-way PR merge');

    // Real merge conflict detection (409)
    assert.strictEqual((await req('POST', '/api/repos/alice/engine/branches', { name: 'conflict-b', from: 'main' }, aliceToken)).status, 201);
    await req('PUT', '/api/repos/alice/engine/blob?branch=main', { path: 'math.js', content: 'export const add = (a,b) => a+b+1;\n' }, aliceToken);
    await req('PUT', '/api/repos/alice/engine/blob?branch=conflict-b', { path: 'math.js', content: 'export const add = (a,b) => a+b+2;\n' }, aliceToken);
    const pr2 = JSON.parse((await req('POST', '/api/repos/alice/engine/pulls', { title: 'Conflict test', head: 'conflict-b', base: 'main' }, aliceToken)).body);
    const conflictMerge = await req('POST', `/api/repos/alice/engine/pulls/${pr2.number}/merge`, {}, aliceToken);
    assert.strictEqual(conflictMerge.status, 409);
    console.log('OK 409 real 3-way merge conflict detection');

    // Real Actions syntax validator (pass on valid JS, fail on invalid JS)
    const runPass = JSON.parse((await req('POST', '/api/repos/alice/engine/actions/dispatch', { branch: 'main' }, aliceToken)).body);
    assert.strictEqual(runPass.status, 'success');
    await req('PUT', '/api/repos/alice/engine/blob?branch=main', { path: 'broken.js', content: 'const x = ;' }, aliceToken);
    const runFail = JSON.parse((await req('POST', '/api/repos/alice/engine/actions/dispatch', { branch: 'main' }, aliceToken)).body);
    assert.strictEqual(runFail.status, 'failure');
    console.log('OK Real Actions JS/JSON validator (pass & failure)');

    // Real contribution count check
    const aliceProf = JSON.parse((await req('GET', '/api/users/alice')).body);
    assert(aliceProf.contributions && aliceProf.contributions.total >= 4);
    console.log(`OK Real profile contributions=${aliceProf.contributions.total}`);

    // Real local git clone & push over pure-JS Smart HTTP!
    const gitEnv = { ...process.env, http_proxy: '', https_proxy: '', HTTP_PROXY: '', HTTPS_PROXY: '', ALL_PROXY: '', all_proxy: '' };
    const cloneDest = path.join(DATA_DIR, 'tmp-clone');
    fs.rmSync(cloneDest, { recursive: true, force: true });
    execFileSync('git', ['clone', `http://localhost:${PORT}/utkarsh/aether-zero.git`, cloneDest], { stdio: 'pipe', env: gitEnv });
    assert(fs.existsSync(path.join(cloneDest, 'README.md')), 'Cloned README.md missing!');
    console.log('OK Real `git clone` over pure-JS Smart HTTP succeeded');

    // Clone alice/engine, add commits, push over HTTP, and re-clone into a fresh dir
    const engineClone = path.join(DATA_DIR, 'tmp-engine-clone');
    const engineClone2 = path.join(DATA_DIR, 'tmp-engine-clone-2');
    fs.rmSync(engineClone, { recursive: true, force: true });
    fs.rmSync(engineClone2, { recursive: true, force: true });

    execFileSync('git', ['clone', `http://localhost:${PORT}/alice/engine.git`, engineClone], { stdio: 'pipe', env: gitEnv });
    assert(fs.existsSync(path.join(engineClone, 'math.js')), 'Cloned math.js missing!');

    fs.writeFileSync(path.join(engineClone, 'cli-pushed.js'), 'export const mul = (a, b) => a * b;\n', 'utf8');
    fs.writeFileSync(path.join(engineClone, 'math.js'), 'export const add = (a, b) => a + b;\nexport const sub = (a, b) => a - b;\n', 'utf8');
    execFileSync('git', ['-C', engineClone, 'config', 'user.name', 'alice'], { stdio: 'pipe', env: gitEnv });
    execFileSync('git', ['-C', engineClone, 'config', 'user.email', 'alice@test.local'], { stdio: 'pipe', env: gitEnv });
    execFileSync('git', ['-C', engineClone, 'add', '.'], { stdio: 'pipe', env: gitEnv });
    execFileSync('git', ['-C', engineClone, 'commit', '-m', 'Push from terminal CLI'], { stdio: 'pipe', env: gitEnv });
    execFileSync('git', ['-C', engineClone, 'push', `http://alice:${encodeURIComponent(ghp)}@localhost:${PORT}/alice/engine.git`, 'HEAD:main'], { stdio: 'pipe', env: gitEnv });

    const pushedBlob = await req('GET', '/api/repos/alice/engine/blob?branch=main&path=cli-pushed.js');
    assert.strictEqual(pushedBlob.status, 200);
    assert(JSON.parse(pushedBlob.body).content.includes('a * b'), 'Pushed file missing in API blob!');

    const pushedCommits = JSON.parse((await req('GET', '/api/repos/alice/engine/commits?branch=main')).body);
    assert((pushedCommits.commits || []).some(c => c.message.includes('Push from terminal CLI')), 'Pushed commit missing in API commits!');

    execFileSync('git', ['clone', `http://localhost:${PORT}/alice/engine.git`, engineClone2], { stdio: 'pipe', env: gitEnv });
    assert(fs.existsSync(path.join(engineClone2, 'cli-pushed.js')), 'Re-cloned cli-pushed.js missing!');
    assert(fs.readFileSync(path.join(engineClone2, 'math.js'), 'utf8').includes('a - b'), 'Updated math.js missing in re-clone!');

    // Edit via Web UI API and verify `git pull` fast-forwards cleanly
    assert.strictEqual((await req('PUT', '/api/repos/alice/engine/blob?branch=main', {
      path: 'web-edited.txt', content: 'from web ui\n', message: 'Web UI edit'
    }, aliceToken)).status, 200);
    execFileSync('git', ['-C', engineClone, 'pull', '--ff-only', 'origin', 'main'], { stdio: 'pipe', env: gitEnv });
    assert(fs.existsSync(path.join(engineClone, 'web-edited.txt')), 'Pulled web-edited.txt missing!');
    console.log('OK Real `git commit` + `git push` + fresh re-clone + `git pull` over pure-JS Smart HTTP succeeded');

    // Archive ZIP download & Raw endpoint & Commit detail
    const zipRes = await req('GET', '/api/repos/alice/engine/archive/main.zip');
    assert.strictEqual(zipRes.status, 200);
    assert.strictEqual(zipRes.buf.subarray(0, 2).toString('ascii'), 'PK', 'Archive must start with PK zip signature');
    const rawRes = await req('GET', '/api/repos/alice/engine/raw/main/math.js');
    assert.strictEqual(rawRes.status, 200);
    assert(rawRes.body.includes('a - b'), 'Raw file mismatch');
    const latestSha = pushedCommits.commits[0].sha;
    const commitDetRes = await req('GET', `/api/repos/alice/engine/commits/${latestSha}`);
    assert.strictEqual(commitDetRes.status, 200);

    // Security Scanner + Advisory
    assert.strictEqual((await req('PUT', '/api/repos/alice/engine/blob?branch=main', {
      path: 'leak.js', content: 'const k = "ghp_" + "AbCdEfGhIjKlMnOpQrStUvWx";\nconst direct = "ghp_AbCdEfGhIjKlMnOpQrStUvWxYz";\n'
    }, aliceToken)).status, 200);
    const secRes = JSON.parse((await req('GET', '/api/repos/alice/engine/security')).body);
    assert(secRes.openAlertCount >= 1, 'Security scanner should detect exposed ghp_ token');
    assert.strictEqual((await req('POST', '/api/repos/alice/engine/advisories', {
      title: 'Test Advisory', severity: 'high', packageName: 'engine'
    }, aliceToken)).status, 201);

    // Watch, Follow, Pins, Gists
    assert.strictEqual((await req('POST', '/api/repos/alice/engine/watch', {}, bobToken)).status, 200);
    const folRes = await req('POST', '/api/users/alice/follow', {}, bobToken);
    assert.strictEqual(folRes.status, 200);
    assert.strictEqual(JSON.parse(folRes.body).following, true);
    assert.strictEqual((await req('PUT', '/api/me/pinned', { pinned: ['engine'] }, aliceToken)).status, 200);
    const gistRes = await req('POST', '/api/gists', {
      filename: 'a.js', content: 'console.log(1);',
      files: [{ filename: 'a.js', content: 'console.log(1);' }, { filename: 'b.txt', content: 'hi' }]
    }, aliceToken);
    assert.strictEqual(gistRes.status, 201);
    const gid = JSON.parse(gistRes.body).id;
    assert.strictEqual((await req('POST', `/api/gists/${gid}/star`, {}, bobToken)).status, 200);

    // Collaborator + Branch Protection + PR Review + Squash Merge
    assert.strictEqual((await req('POST', '/api/repos/alice/engine/collaborators', { login: 'bob' }, aliceToken)).status, 200);
    assert.strictEqual((await req('PUT', '/api/repos/alice/engine/blob?branch=main', { path: 'collab.txt', content: 'bob was here\n' }, bobToken)).status, 200);
    assert.strictEqual((await req('POST', '/api/repos/alice/engine/branches', { name: 'prot-pr', from: 'main' }, aliceToken)).status, 201);
    assert.strictEqual((await req('PUT', '/api/repos/alice/engine/blob?branch=prot-pr', { path: 'prot.txt', content: 'safe\n' }, aliceToken)).status, 200);
    assert.strictEqual((await req('PUT', '/api/repos/alice/engine/protection/main', { requirePullRequest: true, requireReview: true }, aliceToken)).status, 200);
    assert.strictEqual((await req('PUT', '/api/repos/alice/engine/blob?branch=main', { path: 'blocked.txt', content: 'nope' }, aliceToken)).status, 409);

    const protPr = JSON.parse((await req('POST', '/api/repos/alice/engine/pulls', { title: 'Protected PR', head: 'prot-pr', base: 'main' }, aliceToken)).body);
    assert.strictEqual((await req('POST', `/api/repos/alice/engine/pulls/${protPr.number}/merge`, { method: 'squash' }, aliceToken)).status, 409);
    assert.strictEqual((await req('POST', `/api/repos/alice/engine/pulls/${protPr.number}/reviews`, { state: 'APPROVED', body: 'LGTM!' }, bobToken)).status, 201);
    assert.strictEqual((await req('POST', `/api/repos/alice/engine/pulls/${protPr.number}/merge`, { method: 'squash' }, aliceToken)).status, 200);
    console.log('OK ZIP archive, raw, commit view, security scan, follow/watch/pins, gists, collaborators, branch protection & PR reviews');

    console.log('ALL FULL-FEATURE GITHUB CLONE TESTS PASS');
  } finally {
    proc.kill('SIGTERM');
    fs.rmSync(path.join(DATA_DIR, 'tmp-clone'), { recursive: true, force: true });
    fs.rmSync(path.join(DATA_DIR, 'tmp-engine-clone'), { recursive: true, force: true });
    fs.rmSync(path.join(DATA_DIR, 'tmp-engine-clone-2'), { recursive: true, force: true });
    fs.rmSync(path.join(DATA_DIR, 'git-repos'), { recursive: true, force: true });
    if (fs.existsSync(DB_FILE)) fs.unlinkSync(DB_FILE);
  }
})().catch(err => {
  console.error('SMOKE TEST FAIL:', err);
  process.exit(1);
});
