const crypto = require('crypto');
const defaultStore = require('../store');

function findRepo(db, owner, repoName) {
  const targetOwner = owner.toLowerCase();
  const targetName = repoName.toLowerCase();
  const targetFull = `${targetOwner}/${targetName}`;
  return (db.repos || []).find(r => {
    const rOwner = (r.owner || '').toLowerCase();
    const rName = (r.name || '').toLowerCase();
    const rFull = (r.fullName || `${rOwner}/${rName}`).toLowerCase();
    return (rOwner === targetOwner && rName === targetName) || rFull === targetFull;
  });
}

function getRepoWorkflows(repo, repoRuns) {
  const defaults = [
    `${repo.name} CI`,
    'Build & Verification',
    'Lint & Security Scan'
  ];
  const seen = new Set();
  const list = [];
  for (const run of repoRuns) {
    if (run.workflow && !seen.has(run.workflow)) {
      seen.add(run.workflow);
      list.push(run.workflow);
    }
  }
  for (const name of defaults) {
    if (!seen.has(name)) {
      seen.add(name);
      list.push(name);
    }
  }
  return list;
}

function pickLanguageToolchain(language) {
  const lang = (language || '').toLowerCase();
  if (lang === 'verilog' || lang === 'systemverilog') {
    return {
      setupCmd: 'iverilog -V | head -n 1 && gcc --version | head -n 1',
      setupOut: 'Icarus Verilog version 12.0 (stable)\ngcc (Ubuntu 13.2.0) 13.2.0',
      lintCmd: 'verilator --lint-only -Wall',
      buildCmd: 'make all',
      testCmd: 'make test-all',
      artifact: 'build/rtl-sim-bundle.tar.gz (1.42 MB)'
    };
  }
  if (lang === 'python') {
    return {
      setupCmd: 'python3 --version && pip --version',
      setupOut: 'Python 3.12.4\npip 24.1.2 from /opt/hostedtoolcache/Python/3.12.4/lib/python3.12/site-packages/pip',
      lintCmd: 'ruff check . && mypy .',
      buildCmd: 'python3 -m compileall -q .',
      testCmd: 'pytest -v --tb=short',
      artifact: 'dist/python-wheel-artifacts.tar.gz (418 KB)'
    };
  }
  if (lang === 'rust') {
    return {
      setupCmd: 'rustc --version && cargo --version',
      setupOut: 'rustc 1.80.1 (3f5fd8dd4 2024-08-06)\ncargo 1.80.1 (376290515 2024-07-16)',
      lintCmd: 'cargo clippy --all-targets -- -D warnings',
      buildCmd: 'cargo build --release',
      testCmd: 'cargo test --workspace',
      artifact: 'target/release/bundle.tar.gz (3.18 MB)'
    };
  }
  if (lang === 'go') {
    return {
      setupCmd: 'go version',
      setupOut: 'go version go1.23.0 linux/amd64',
      lintCmd: 'go vet ./...',
      buildCmd: 'go build ./...',
      testCmd: 'go test -race -v ./...',
      artifact: 'bin/server-linux-amd64 (8.74 MB)'
    };
  }
  return {
    setupCmd: 'node --version && npm --version',
    setupOut: 'v22.6.0\n10.8.2',
    lintCmd: 'eslint . --max-warnings=0',
    buildCmd: 'npm run build --if-present',
    testCmd: 'npm test -- --ci',
    artifact: 'dist/build-output.tar.gz (612 KB)'
  };
}

function buildSimulatedRun({ repo, workflow, branch, commit, author, inputs, simulateFailure, runId }) {
  const now = new Date();
  const ts = offsetSec => new Date(now.getTime() + offsetSec * 1000).toISOString();
  const filePaths = Object.keys(repo.files || {});
  const primaryFile = filePaths[0] || 'README.md';
  const codeFile = filePaths.find(f => !f.toLowerCase().endsWith('.md')) || primaryFile;
  const toolchain = pickLanguageToolchain(repo.language);
  const inputSummary = inputs && Object.keys(inputs).length > 0
    ? `\nDispatch inputs: ${JSON.stringify(inputs)}`
    : '';

  const steps = [
    {
      name: 'Checkout repository',
      status: 'success',
      log: [
        `[${ts(0)}] Syncing repository: ${repo.fullName}`,
        `[${ts(1)}] git fetch --depth=1 origin ${branch}`,
        `[${ts(1)}] git checkout -f ${commit}`,
        `[${ts(2)}] Checked out ${filePaths.length} tracked files (HEAD at ${commit})${inputSummary}`
      ].join('\n')
    },
    {
      name: `Set up ${repo.language || 'runtime'} toolchain`,
      status: 'success',
      log: [
        `[${ts(3)}] $ ${toolchain.setupCmd}`,
        toolchain.setupOut,
        `[${ts(5)}] Cache restored for ${repo.fullName}@${branch}`
      ].join('\n')
    },
    {
      name: 'Static analysis & lint',
      status: 'success',
      log: [
        `[${ts(6)}] $ ${toolchain.lintCmd}`,
        `[${ts(7)}] Inspecting ${codeFile} (${filePaths.length} files scanned)`,
        `[${ts(9)}] 0 errors, 0 warnings`
      ].join('\n')
    },
    {
      name: 'Build & package',
      status: 'success',
      log: [
        `[${ts(10)}] $ ${toolchain.buildCmd}`,
        `[${ts(12)}] Compiling targets for ${repo.name} on branch ${branch}...`,
        `[${ts(15)}] Build succeeded in 5.12s`
      ].join('\n')
    }
  ];

  if (simulateFailure) {
    steps.push({
      name: 'Run test suite',
      status: 'failure',
      log: [
        `[${ts(16)}] $ ${toolchain.testCmd}`,
        `[${ts(18)}] FAIL ${codeFile} :: assertion_check`,
        `[${ts(19)}] Error: Expected exit code 0, received 1 during simulated failure run`,
        `[${ts(19)}] Process completed with exit code 1.`
      ].join('\n')
    });
    steps.push({
      name: 'Upload build artifacts',
      status: 'skipped',
      log: `[${ts(20)}] Step skipped due to previous failure.`
    });
  } else {
    const passedCount = Math.max(4, filePaths.length * 3);
    steps.push({
      name: 'Run test suite',
      status: 'success',
      log: [
        `[${ts(16)}] $ ${toolchain.testCmd}`,
        `[${ts(18)}] Running ${passedCount} checks against ${codeFile}...`,
        `[${ts(21)}] [PASS] ${passedCount}/${passedCount} tests passed (0 skipped, 0 failed)`
      ].join('\n')
    });
    steps.push({
      name: 'Upload build artifacts',
      status: 'success',
      log: [
        `[${ts(22)}] Archiving ${toolchain.artifact}`,
        `[${ts(23)}] SHA256: ${crypto.createHash('sha256').update(runId).digest('hex').slice(0, 16)}...`,
        `[${ts(24)}] Run ${runId} completed cleanly.`
      ].join('\n')
    });
  }

  const totalSec = simulateFailure ? 19 : 24;
  return {
    id: runId,
    repo: repo.fullName,
    workflow,
    branch,
    commit,
    status: simulateFailure ? 'failure' : 'success',
    duration: `${totalSec}s`,
    author,
    createdAt: now.toISOString(),
    steps
  };
}

function parseUrlInfo(url, parts) {
  if (url && typeof url === 'object' && typeof url.pathname === 'string') {
    return { pathname: url.pathname, searchParams: url.searchParams || new URLSearchParams() };
  }
  if (typeof url === 'string') {
    const parsed = new URL(url, 'http://localhost');
    return { pathname: parsed.pathname, searchParams: parsed.searchParams };
  }
  const pathname = Array.isArray(parts) ? `/${parts.join('/')}` : '/';
  return { pathname, searchParams: new URLSearchParams() };
}

async function handle(req, res, url, parts, store) {
  const { loadDB, saveDB, sendJSON, readBody, id } = store || defaultStore;
  const { pathname, searchParams } = parseUrlInfo(url, parts);

  const match = pathname.match(/^\/api\/repos\/([^/]+)\/([^/]+)\/actions(?:\/([^/]+))?\/?$/);
  if (!match) return false;

  const owner = decodeURIComponent(match[1]);
  const repoName = decodeURIComponent(match[2]);
  const sub = match[3] ? decodeURIComponent(match[3]) : null;

  const db = loadDB();
  const repo = findRepo(db, owner, repoName);
  if (!repo) {
    sendJSON(res, 404, { error: `Repository ${owner}/${repoName} not found` });
    return true;
  }

  const repoFullLower = (repo.fullName || `${repo.owner}/${repo.name}`).toLowerCase();
  const allActions = Array.isArray(db.actions) ? db.actions : [];
  const repoRuns = allActions
    .filter(run => (run.repo || '').toLowerCase() === repoFullLower)
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

  if (req.method === 'GET' && !sub) {
    const filterBranch = searchParams.get('branch');
    const filterWorkflow = searchParams.get('workflow');
    const filterStatus = searchParams.get('status');

    let filtered = repoRuns;
    if (filterBranch) {
      filtered = filtered.filter(r => r.branch === filterBranch);
    }
    if (filterWorkflow) {
      filtered = filtered.filter(r => r.workflow === filterWorkflow);
    }
    if (filterStatus) {
      filtered = filtered.filter(r => r.status === filterStatus);
    }

    const workflows = getRepoWorkflows(repo, repoRuns);
    sendJSON(res, 200, {
      runs: filtered,
      actions: filtered,
      workflows,
      total: filtered.length
    });
    return true;
  }

  if (req.method === 'GET' && sub && sub !== 'dispatch') {
    const found = repoRuns.find(r => r.id === sub);
    if (!found) {
      sendJSON(res, 404, { error: `Workflow run ${sub} not found` });
      return true;
    }
    sendJSON(res, 200, found);
    return true;
  }

  if (req.method === 'POST' && sub === 'dispatch') {
    const body = await readBody(req);
    const workflows = getRepoWorkflows(repo, repoRuns);
    const workflow = (body.workflow && String(body.workflow).trim()) || workflows[0];
    const branch = (body.branch && String(body.branch).trim()) || repo.defaultBranch || 'main';
    const latestCommit = Array.isArray(repo.commits) && repo.commits.length > 0
      ? repo.commits[0].sha
      : crypto.randomBytes(4).toString('hex').slice(0, 7);
    const commit = (body.commit && String(body.commit).trim()) || latestCommit;
    const author = (body.author && String(body.author).trim()) || db.currentUser || repo.owner;
    const simulateFailure = body.status === 'failure' || body.outcome === 'failure' || body.fail === true;

    const run = buildSimulatedRun({
      repo,
      workflow,
      branch,
      commit,
      author,
      inputs: body.inputs && typeof body.inputs === 'object' ? body.inputs : null,
      simulateFailure,
      runId: id('run')
    });

    if (!Array.isArray(db.actions)) db.actions = [];
    db.actions.unshift(run);
    saveDB(db);

    sendJSON(res, 201, { ...run, run });
    return true;
  }

  sendJSON(res, 405, { error: `Method ${req.method} not allowed` });
  return true;
}

module.exports = { handle };
