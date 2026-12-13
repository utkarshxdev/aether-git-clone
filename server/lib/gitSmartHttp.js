const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const store = require('../store');
const gitEngine = require('./gitEngine');

const GIT_DATA_ROOT = path.join(__dirname, '..', '..', 'data', 'git-repos');

function syncBareRepoFromDB(repo) {
  gitEngine.ensureBranchTrees(repo);
  const bareDir = path.join(GIT_DATA_ROOT, repo.owner, `${repo.name}.git`);
  const workDir = path.join(GIT_DATA_ROOT, '_work', `${repo.owner}_${repo.name}`);

  if (!fs.existsSync(bareDir)) {
    fs.mkdirSync(path.dirname(bareDir), { recursive: true });
    execFileSync('git', ['init', '--bare', bareDir]);
  }
  if (!fs.existsSync(workDir)) {
    fs.mkdirSync(workDir, { recursive: true });
    execFileSync('git', ['init', workDir]);
    execFileSync('git', ['-C', workDir, 'config', 'user.name', repo.owner]);
    execFileSync('git', ['-C', workDir, 'config', 'user.email', `${repo.owner}@aethergit.local`]);
  }

  for (const branch of repo.branches) {
    // Skip sync if bare repo already has this branch ref
    let exists = false;
    try {
      execFileSync('git', ['-C', bareDir, 'rev-parse', '--verify', `refs/heads/${branch}`], { stdio: 'ignore' });
      exists = true;
    } catch {}
    if (exists) continue;

    execFileSync('git', ['-C', workDir, 'checkout', '--orphan', branch], { stdio: 'ignore' });
    // Clear worktree except .git
    for (const entry of fs.readdirSync(workDir)) {
      if (entry !== '.git') fs.rmSync(path.join(workDir, entry), { recursive: true, force: true });
    }
    const files = gitEngine.getBranchFiles(repo, branch);
    for (const [relPath, content] of Object.entries(files)) {
      const full = path.join(workDir, relPath);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, String(content), 'utf8');
    }
    execFileSync('git', ['-C', workDir, 'add', '-A']);
    try {
      execFileSync('git', ['-C', workDir, 'commit', '-m', `Sync ${branch} from AetherGit`], { stdio: 'ignore' });
      execFileSync('git', ['-C', workDir, 'push', bareDir, `HEAD:refs/heads/${branch}`], { stdio: 'ignore' });
    } catch {}
  }

  try {
    execFileSync('git', ['-C', bareDir, 'symbolic-ref', 'HEAD', `refs/heads/${repo.defaultBranch || 'main'}`]);
  } catch {}
  return bareDir;
}

function importBareRepoIntoDB(repo, bareDir) {
  try {
    const rawBranches = execFileSync('git', ['-C', bareDir, 'for-each-ref', '--format=%(refname:short)', 'refs/heads'], { encoding: 'utf8' })
      .split('\n').map(s => s.trim()).filter(Boolean);
    if (rawBranches.length === 0) return;

    repo.branches = rawBranches;
    repo.branchTrees = repo.branchTrees || {};

    for (const b of rawBranches) {
      const treeOut = execFileSync('git', ['-C', bareDir, 'ls-tree', '-r', '--name-only', b], { encoding: 'utf8' })
        .split('\n').map(s => s.trim()).filter(Boolean);
      const filesMap = {};
      for (const p of treeOut) {
        try {
          filesMap[p] = execFileSync('git', ['-C', bareDir, 'show', `${b}:${p}`], { encoding: 'utf8' });
        } catch {}
      }
      repo.branchTrees[b] = filesMap;
      if (b === (repo.defaultBranch || rawBranches[0])) {
        repo.files = filesMap;
      }
    }

    const def = repo.defaultBranch || rawBranches[0];
    const logOut = execFileSync('git', ['-C', bareDir, 'log', def, '-n', '20', '--format=%h%x09%s%x09%an%x09%aI'], { encoding: 'utf8' });
    const parsedCommits = logOut.split('\n').filter(Boolean).map(line => {
      const [sha, message, author, date] = line.split('\t');
      return { sha, message, author, branch: def, date };
    });
    if (parsedCommits.length > 0) repo.commits = parsedCommits;
    repo.updatedAt = new Date().toISOString();
  } catch {}
}

function pktLine(str) {
  const len = Buffer.byteLength(str, 'utf8') + 4;
  return len.toString(16).padStart(4, '0') + str;
}

async function handleGitSmartHttp(req, res, url) {
  const m = url.pathname.match(/^\/([^/]+)\/([^/]+)\.git\/(info\/refs|git-upload-pack|git-receive-pack)$/);
  if (!m) return false;

  const owner = decodeURIComponent(m[1]);
  const repoName = decodeURIComponent(m[2]);
  const action = m[3];

  const db = store.loadDB();
  const repo = (db.repos || []).find(
    r => r.owner.toLowerCase() === owner.toLowerCase() && r.name.toLowerCase() === repoName.toLowerCase()
  );
  if (!repo) {
    res.writeHead(404);
    res.end('Repository not found');
    return true;
  }

  const bareDir = syncBareRepoFromDB(repo);

  if (action === 'info/refs') {
    const service = url.searchParams.get('service');
    if (service !== 'git-upload-pack' && service !== 'git-receive-pack') {
      res.writeHead(403);
      res.end('Unsupported git service');
      return true;
    }
    const subCmd = service.replace('git-', '');
    res.writeHead(200, {
      'Content-Type': `application/x-${service}-advertisement`,
      'Cache-Control': 'no-cache'
    });
    res.write(pktLine(`# service=${service}\n`) + '0000');
    const child = spawn('git', [subCmd, '--stateless-rpc', '--advertise-refs', bareDir]);
    child.stdout.pipe(res);
    return true;
  }

  const subCmd = action.replace('git-', '');
  res.writeHead(200, {
    'Content-Type': `application/x-${action}-result`,
    'Cache-Control': 'no-cache'
  });

  const child = spawn('git', [subCmd, '--stateless-rpc', bareDir]);
  req.pipe(child.stdin);
  child.stdout.pipe(res);
  child.on('close', () => {
    if (action === 'git-receive-pack') {
      importBareRepoIntoDB(repo, bareDir);
      store.saveDB(db);
    }
  });
  return true;
}

module.exports = { handleGitSmartHttp };
