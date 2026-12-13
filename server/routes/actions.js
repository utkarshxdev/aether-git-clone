const vm = require('vm');
const crypto = require('crypto');
const defaultStore = require('../store');
const gitEngine = require('../lib/gitEngine');

function findRepo(db, owner, repoName) {
  const targetOwner = owner.toLowerCase();
  const targetName = repoName.toLowerCase();
  return (db.repos || []).find(r =>
    r.owner.toLowerCase() === targetOwner && r.name.toLowerCase() === targetName
  );
}

function runRealRepoChecks(repo, workflow, branch, commit, author, runId) {
  const t0 = Date.now();
  const files = gitEngine.getBranchFiles(repo, branch);
  const paths = Object.keys(files).sort();

  const yamlWorkflows = paths.filter(p => p.startsWith('.github/workflows/') && (p.endsWith('.yml') || p.endsWith('.yaml')));
  const jsFiles = paths.filter(p => p.endsWith('.js') || p.endsWith('.mjs'));
  const jsonFiles = paths.filter(p => p.endsWith('.json'));

  const syntaxErrors = [];
  for (const p of jsFiles) {
    const code = String(files[p] || '');
    try {
      // Parse-only check (does NOT execute code!)
      new vm.Script(code, { filename: p });
    } catch (err) {
      if (/\b(export|import)\b/.test(code) && /Unexpected token '(export|import)'|Cannot use import statement/.test(err.message)) {
        try {
          const stripped = code
            .replace(/^\s*import\s+[^;\n]+;?/gm, '')
            .replace(/^\s*export\s+default\s+/gm, '')
            .replace(/^\s*export\s+/gm, '');
          new vm.Script(stripped, { filename: p });
          continue;
        } catch (err2) {
          syntaxErrors.push(`${p}: ${err2.message}`);
          continue;
        }
      }
      syntaxErrors.push(`${p}: ${err.message}`);
    }
  }
  for (const p of jsonFiles) {
    try {
      JSON.parse(String(files[p] || ''));
    } catch (err) {
      syntaxErrors.push(`${p}: ${err.message}`);
    }
  }

  let totalLines = 0;
  let totalBytes = 0;
  for (const p of paths) {
    const content = String(files[p] || '');
    totalBytes += Buffer.byteLength(content, 'utf8');
    totalLines += content ? content.split('\n').length : 0;
  }

  const hasReadme = paths.some(p => p.toLowerCase() === 'readme.md');
  const passed = syntaxErrors.length === 0;

  const steps = [
    {
      name: 'Checkout branch tree',
      status: 'success',
      log: [
        `Checked out ${repo.fullName}@${branch} (${commit})`,
        `Files tracked: ${paths.length} (${totalLines} lines, ${totalBytes} bytes)`,
        yamlWorkflows.length ? `Detected workflows: ${yamlWorkflows.join(', ')}` : 'Using default repository checks'
      ].join('\n')
    },
    {
      name: `Validate ${jsFiles.length} JS & ${jsonFiles.length} JSON files`,
      status: passed ? 'success' : 'failure',
      log: passed
        ? `OK: ${jsFiles.length} JS file(s) parsed cleanly with V8 parser, ${jsonFiles.length} JSON file(s) valid.`
        : `FAILED (${syntaxErrors.length} syntax error(s)):\n${syntaxErrors.join('\n')}`
    },
    {
      name: 'Repository health & README check',
      status: hasReadme ? 'success' : 'failure',
      log: hasReadme
        ? `README.md present. License: ${repo.license || 'None'}.`
        : 'Warning: README.md missing on this branch.'
    }
  ];

  const duration = `${Math.max(1, Date.now() - t0)}ms`;
  return {
    id: runId,
    repo: repo.fullName,
    workflow,
    branch,
    commit,
    status: passed ? 'success' : 'failure',
    duration,
    author,
    createdAt: new Date().toISOString(),
    steps
  };
}

async function handle(req, res, url, parts, store) {
  const s = store || defaultStore;
  const { loadDB, saveDB, sendJSON, readBody } = s;
  const segs = Array.isArray(parts) ? parts : url.pathname.split('/').filter(Boolean);

  if (segs[0] !== 'api' || segs[1] !== 'repos' || segs[4] !== 'actions') {
    return false;
  }

  const owner = decodeURIComponent(segs[2] || '');
  const repoName = decodeURIComponent(segs[3] || '');
  const method = (req.method || 'GET').toUpperCase();
  const db = loadDB();
  const repo = findRepo(db, owner, repoName);

  if (!repo) {
    sendJSON(res, 404, { error: 'Repository not found' });
    return true;
  }
  if (!Array.isArray(db.actions)) db.actions = [];

  if (segs.length === 5 && method === 'GET') {
    const runs = db.actions.filter(r => r.repo.toLowerCase() === repo.fullName.toLowerCase());
    const files = gitEngine.getBranchFiles(repo, repo.defaultBranch || 'main');
    const yamlWorkflows = Object.keys(files).filter(p => p.startsWith('.github/workflows/'));
    const workflows = Array.from(new Set([
      ...yamlWorkflows,
      `${repo.name} CI`,
      'Syntax & Health Check'
    ]));
    sendJSON(res, 200, { runs, workflows });
    return true;
  }

  if (segs.length === 6 && segs[5] === 'dispatch' && method === 'POST') {
    const body = await readBody(req);
    const branch = String(body.branch || repo.defaultBranch || 'main').trim();
    const workflow = String(body.workflow || `${repo.name} CI`).trim();
    const commit = (repo.commits && repo.commits[0] && repo.commits[0].sha) || crypto.randomBytes(4).toString('hex').slice(0, 7);
    const author = db.currentUser || repo.owner;
    const runId = 'run_' + crypto.randomBytes(4).toString('hex');

    const run = runRealRepoChecks(repo, workflow, branch, commit, author, runId);
    db.actions.unshift(run);
    saveDB(db);
    sendJSON(res, 201, run);
    return true;
  }

  return false;
}

module.exports = { handle };
