const crypto = require('crypto');
const gitEngine = require('../lib/gitEngine');
const { buildZip } = require('../lib/zipBuilder');
const { triggerRepoWebhooks } = require('../lib/webhookEngine');
const { pushNotification } = require('../lib/notify');

const GIT_RESOURCES = new Set(['tree', 'blob', 'raw', 'archive', 'commits', 'branches', 'wiki', 'compare']);

function parseRoute(url, parts) {
  const rawParts = Array.isArray(parts)
    ? parts
    : (typeof url === 'string' ? url.split('?')[0] : url.pathname || '').split('/').filter(Boolean);

  if (rawParts[0] === 'api' && rawParts[1] === 'repos' && rawParts.length >= 5) {
    return {
      owner: decodeURIComponent(rawParts[2]),
      repoName: decodeURIComponent(rawParts[3]),
      resource: rawParts[4],
      rest: rawParts.slice(5)
    };
  }
  if (rawParts[0] === 'repos' && rawParts.length >= 4) {
    return {
      owner: decodeURIComponent(rawParts[1]),
      repoName: decodeURIComponent(rawParts[2]),
      resource: rawParts[3],
      rest: rawParts.slice(4)
    };
  }
  return null;
}

function getSearchParams(req, url) {
  if (url && url.searchParams) return url.searchParams;
  try { return new URL(req.url || '/', 'http://localhost').searchParams; }
  catch { return new URLSearchParams(); }
}

function normalizePath(rawPath) {
  return String(rawPath || '').trim().replace(/^\/+|\/+$/g, '');
}

function isSafeRepoPath(filePath) {
  if (!filePath) return false;
  return !filePath.split('/').some(seg => !seg || seg === '.' || seg === '..');
}

function buildTreeEntries(filesMap, dirPath, recursive) {
  const allPaths = Object.keys(filesMap).sort();
  if (recursive) {
    const prefix = dirPath ? `${dirPath}/` : '';
    const entries = allPaths
      .filter(p => !dirPath || p.startsWith(prefix))
      .map(p => ({
        name: p.split('/').pop(),
        path: p,
        type: 'file',
        size: Buffer.byteLength(String(filesMap[p] ?? ''), 'utf8')
      }));
    return { entries, allPaths };
  }

  const entryMap = new Map();
  const prefix = dirPath ? `${dirPath}/` : '';
  for (const filePath of allPaths) {
    if (dirPath && !filePath.startsWith(prefix)) continue;
    const rel = dirPath ? filePath.slice(prefix.length) : filePath;
    if (!rel) continue;
    const slashIdx = rel.indexOf('/');
    if (slashIdx !== -1) {
      const dirName = rel.slice(0, slashIdx);
      const subPath = dirPath ? `${dirPath}/${dirName}` : dirName;
      if (!entryMap.has(subPath)) {
        entryMap.set(subPath, { name: dirName, path: subPath, type: 'dir', size: 0 });
      }
    } else {
      entryMap.set(filePath, {
        name: rel,
        path: filePath,
        type: 'file',
        size: Buffer.byteLength(String(filesMap[filePath] ?? ''), 'utf8')
      });
    }
  }

  const entries = Array.from(entryMap.values()).sort((a, b) => {
    if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
    return a.name.localeCompare(b.name);
  });
  return { entries, allPaths };
}

function toSlug(title) {
  return String(title || '')
    .trim()
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

async function handle(req, res, url, parts, store) {
  const route = parseRoute(url, parts);
  if (!route || !GIT_RESOURCES.has(route.resource)) {
    return false;
  }

  const { loadDB, saveDB, sendJSON, readBody } = store || require('../store');
  const db = loadDB();
  const repo = (db.repos || []).find(
    r => r.owner.toLowerCase() === route.owner.toLowerCase() && r.name.toLowerCase() === route.repoName.toLowerCase()
  );

  if (!repo) {
    sendJSON(res, 404, { error: `Repository ${route.owner}/${route.repoName} not found` });
    return true;
  }

  gitEngine.ensureBranchTrees(repo);
  const searchParams = getSearchParams(req, url);
  const method = (req.method || 'GET').toUpperCase();
  const defaultBranch = repo.defaultBranch || 'main';
  const branches = repo.branches;

  if (route.resource === 'tree' && method === 'GET') {
    const rawPath = searchParams.get('path') || route.rest.map(decodeURIComponent).join('/');
    const dirPath = normalizePath(rawPath);
    const branch = searchParams.get('ref') || searchParams.get('branch') || defaultBranch;
    const recursive = searchParams.get('recursive') === '1' || searchParams.get('recursive') === 'true';
    const branchFiles = gitEngine.getBranchFiles(repo, branch);
    const { entries, allPaths } = buildTreeEntries(branchFiles, dirPath, recursive);

    sendJSON(res, 200, {
      owner: repo.owner,
      repo: repo.name,
      branch,
      defaultBranch,
      branches,
      path: dirPath,
      entries,
      files: allPaths,
      latestCommit: (repo.commits && repo.commits[0]) || null
    });
    return true;
  }

  if (route.resource === 'raw' && method === 'GET') {
    const branch = route.rest[0] ? decodeURIComponent(route.rest[0]) : (searchParams.get('branch') || defaultBranch);
    const filePath = normalizePath(route.rest.slice(1).map(decodeURIComponent).join('/') || searchParams.get('path') || '');
    const filesMap = gitEngine.getBranchFiles(repo, branch);
    if (!filePath || !Object.prototype.hasOwnProperty.call(filesMap, filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return true;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(String(filesMap[filePath]));
    return true;
  }

  if (route.resource === 'archive' && method === 'GET') {
    const rawRef = route.rest[0] ? decodeURIComponent(route.rest[0]) : `${defaultBranch}.zip`;
    const branch = rawRef.replace(/\.zip$/i, '') || defaultBranch;
    const filesMap = gitEngine.getBranchFiles(repo, branch);
    const prefix = `${repo.name}-${branch}`;
    const entries = Object.entries(filesMap).map(([p, content]) => ({
      path: `${prefix}/${p}`,
      content: String(content ?? '')
    }));
    const zipBuf = buildZip(entries);
    res.writeHead(200, {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${repo.name}-${branch}.zip"`,
      'Content-Length': String(zipBuf.length)
    });
    res.end(zipBuf);
    return true;
  }

  if (route.resource === 'blob' && method === 'GET') {
    const rawPath = searchParams.get('path') || route.rest.map(decodeURIComponent).join('/');
    const filePath = normalizePath(rawPath);
    if (!filePath) {
      sendJSON(res, 400, { error: 'Query parameter "path" is required' });
      return true;
    }
    const branch = searchParams.get('ref') || searchParams.get('branch') || defaultBranch;
    const filesMap = gitEngine.getBranchFiles(repo, branch);
    if (!Object.prototype.hasOwnProperty.call(filesMap, filePath)) {
      sendJSON(res, 404, { error: `File "${filePath}" not found on branch "${branch}"` });
      return true;
    }
    const content = String(filesMap[filePath]);
    sendJSON(res, 200, {
      owner: repo.owner,
      repo: repo.name,
      branch,
      path: filePath,
      name: filePath.split('/').pop(),
      content,
      size: Buffer.byteLength(content, 'utf8'),
      lines: content === '' ? 0 : content.split('\n').length,
      lastCommit: (repo.commits && repo.commits[0]) || null
    });
    return true;
  }

  if (route.resource === 'blob' && (method === 'PUT' || method === 'POST')) {
    if (repo.archived) {
      sendJSON(res, 403, { error: 'Repository is archived and read-only' });
      return true;
    }
    const body = await readBody(req);
    const rawPath = body.path || searchParams.get('path') || route.rest.map(decodeURIComponent).join('/');
    const filePath = normalizePath(rawPath);
    if (!isSafeRepoPath(filePath)) {
      sendJSON(res, 400, { error: 'A valid file "path" is required' });
      return true;
    }
    if (typeof body.content !== 'string') {
      sendJSON(res, 400, { error: 'Field "content" must be a string' });
      return true;
    }

    const branch = body.branch || searchParams.get('branch') || searchParams.get('ref') || defaultBranch;
    const protection = repo.branchProtection && repo.branchProtection[branch];
    if (protection && protection.requirePullRequest) {
      sendJSON(res, 409, { error: `Protected branch "${branch}": direct commits are blocked; open a pull request instead.` });
      return true;
    }

    const prevFiles = gitEngine.getBranchFiles(repo, branch);
    const existed = Object.prototype.hasOwnProperty.call(prevFiles, filePath);
    gitEngine.setBranchFile(repo, branch, filePath, body.content);

    const now = new Date().toISOString();
    const sha = crypto.randomBytes(4).toString('hex').slice(0, 7);
    const message = (body.message && String(body.message).trim()) || `${existed ? 'Update' : 'Create'} ${filePath}`;
    const author = (body.author && String(body.author).trim()) || db.currentUser || repo.owner;

    const commit = { sha, message, author, branch, path: filePath, date: now };
    repo.commits = Array.isArray(repo.commits) ? repo.commits : [];
    repo.commits.unshift(commit);
    repo.updatedAt = now;

    await triggerRepoWebhooks(repo, 'push', {
      ref: `refs/heads/${branch}`,
      repository: { full_name: repo.fullName },
      pusher: { name: author },
      head_commit: commit
    });
    pushNotification(db, {
      repoFullName: repo.fullName,
      title: `${author} committed ${sha}: ${message}`,
      reason: 'push',
      target: `#/${repo.owner}/${repo.name}/commit/${sha}`,
      actor: author,
      recipients: [repo.owner, ...(repo.watchedBy || [])]
    });
    saveDB(db);

    sendJSON(res, 200, {
      path: filePath,
      name: filePath.split('/').pop(),
      branch,
      content: body.content,
      size: Buffer.byteLength(body.content, 'utf8'),
      commit,
      commits: repo.commits,
      updatedAt: now
    });
    return true;
  }

  if (route.resource === 'blob' && method === 'DELETE') {
    if (repo.archived) {
      sendJSON(res, 403, { error: 'Repository is archived and read-only' });
      return true;
    }
    const body = await readBody(req).catch(() => ({}));
    const rawPath = (body && body.path) || searchParams.get('path') || route.rest.map(decodeURIComponent).join('/');
    const filePath = normalizePath(rawPath);
    const branch = (body && body.branch) || searchParams.get('branch') || searchParams.get('ref') || defaultBranch;
    const protection = repo.branchProtection && repo.branchProtection[branch];
    if (protection && protection.requirePullRequest) {
      sendJSON(res, 409, { error: `Protected branch "${branch}": direct file deletion requires a pull request.` });
      return true;
    }
    if (!isSafeRepoPath(filePath) || !gitEngine.deleteBranchFile(repo, branch, filePath)) {
      sendJSON(res, 404, { error: `File "${filePath}" not found on branch "${branch}"` });
      return true;
    }
    const now = new Date().toISOString();
    const sha = crypto.randomBytes(4).toString('hex').slice(0, 7);
    const author = db.currentUser || repo.owner;
    const message = (body && body.message && String(body.message).trim()) || `Delete ${filePath}`;
    const commit = { sha, message, author, branch, path: filePath, date: now };
    repo.commits = Array.isArray(repo.commits) ? repo.commits : [];
    repo.commits.unshift(commit);
    repo.updatedAt = now;
    saveDB(db);
    sendJSON(res, 200, { deleted: true, path: filePath, branch, commit });
    return true;
  }

  if (route.resource === 'compare' && method === 'GET') {
    const base = searchParams.get('base') || defaultBranch;
    const head = searchParams.get('head') || defaultBranch;
    const diff = gitEngine.compareBranches(repo, base, head);
    sendJSON(res, 200, { base, head, ...diff });
    return true;
  }

  if (route.resource === 'commits' && method === 'GET') {
    if (route.rest.length === 1) {
      const targetSha = decodeURIComponent(route.rest[0]).toLowerCase();
      const commitsList = Array.isArray(repo.commits) ? repo.commits : [];
      const commit = commitsList.find(c =>
        String(c.sha || '').toLowerCase() === targetSha ||
        String(c.gitSha || '').toLowerCase().startsWith(targetSha)
      );
      if (!commit) {
        sendJSON(res, 404, { error: `Commit "${targetSha}" not found` });
        return true;
      }
      const filesMap = gitEngine.getBranchFiles(repo, commit.branch || defaultBranch);
      const filesChanged = commit.path && filesMap[commit.path] !== undefined
        ? [{ path: commit.path, status: 'modified', ...gitEngine.computeUnifiedDiff('', String(filesMap[commit.path])) }]
        : Object.keys(filesMap).slice(0, 3).map(p => ({
            path: p,
            status: 'modified',
            ...gitEngine.computeUnifiedDiff('', String(filesMap[p]))
          }));
      sendJSON(res, 200, { owner: repo.owner, repo: repo.name, commit, filesChanged });
      return true;
    }

    const branch = searchParams.get('branch') || searchParams.get('ref') || defaultBranch;
    const pathFilter = normalizePath(searchParams.get('path') || '');
    const limitParam = parseInt(searchParams.get('limit') || '', 10);

    let commits = Array.isArray(repo.commits) ? [...repo.commits] : [];
    if (pathFilter) commits = commits.filter(c => c.path === pathFilter);
    if (branch && branch !== defaultBranch) {
      commits = commits.filter(c => !c.branch || c.branch === branch);
    }
    if (Number.isFinite(limitParam) && limitParam > 0) {
      commits = commits.slice(0, limitParam);
    }
    sendJSON(res, 200, { owner: repo.owner, repo: repo.name, branch, commits });
    return true;
  }

  if (route.resource === 'branches' && method === 'GET') {
    sendJSON(res, 200, { owner: repo.owner, repo: repo.name, defaultBranch, branches });
    return true;
  }

  if (route.resource === 'branches' && method === 'POST') {
    const body = await readBody(req);
    const branchName = String(body.name || body.branch || '').trim();
    if (
      !branchName ||
      branchName.includes('..') ||
      branchName.startsWith('/') ||
      branchName.endsWith('/') ||
      !/^[a-zA-Z0-9._/-]+$/.test(branchName)
    ) {
      sendJSON(res, 400, { error: 'Invalid branch name' });
      return true;
    }
    if (repo.branches.includes(branchName)) {
      sendJSON(res, 409, { error: `Branch "${branchName}" already exists` });
      return true;
    }

    const fromBranch = body.from || defaultBranch;
    gitEngine.createBranchFrom(repo, branchName, fromBranch);
    repo.updatedAt = new Date().toISOString();
    saveDB(db);

    sendJSON(res, 201, {
      name: branchName,
      from: fromBranch,
      defaultBranch,
      branches: repo.branches
    });
    return true;
  }

  if (route.resource === 'branches' && method === 'DELETE') {
    const branchName = decodeURIComponent(route.rest.join('/') || searchParams.get('name') || '');
    if (!branchName || branchName === defaultBranch) {
      sendJSON(res, 400, { error: 'Cannot delete default branch' });
      return true;
    }
    if (!gitEngine.deleteBranch(repo, branchName)) {
      sendJSON(res, 404, { error: `Branch "${branchName}" not found` });
      return true;
    }
    repo.updatedAt = new Date().toISOString();
    saveDB(db);
    sendJSON(res, 200, { deleted: true, name: branchName, branches: repo.branches });
    return true;
  }

  if (route.resource === 'wiki' && method === 'GET') {
    const pages = Array.isArray(repo.wiki) ? repo.wiki : [];
    const slug = searchParams.get('slug') || (route.rest[0] ? decodeURIComponent(route.rest[0]) : '');
    if (slug) {
      const page = pages.find(p => String(p.slug || '').toLowerCase() === slug.toLowerCase());
      if (!page) {
        sendJSON(res, 404, { error: `Wiki page "${slug}" not found` });
        return true;
      }
      sendJSON(res, 200, { owner: repo.owner, repo: repo.name, page, pages });
      return true;
    }
    sendJSON(res, 200, { owner: repo.owner, repo: repo.name, pages });
    return true;
  }

  if (route.resource === 'wiki' && method === 'POST') {
    const body = await readBody(req);
    const title = String(body.title || body.slug || '').trim();
    const slug = toSlug(body.slug || title);
    if (!title || !slug) {
      sendJSON(res, 400, { error: 'Field "title" is required' });
      return true;
    }
    if (typeof body.content !== 'string') {
      sendJSON(res, 400, { error: 'Field "content" must be a string' });
      return true;
    }

    repo.wiki = Array.isArray(repo.wiki) ? repo.wiki : [];
    const now = new Date().toISOString();
    const author = (body.author && String(body.author).trim()) || db.currentUser || repo.owner;
    const existingIdx = repo.wiki.findIndex(p => String(p.slug || '').toLowerCase() === slug.toLowerCase());
    const page = { slug, title, content: body.content, author, updatedAt: now };
    if (existingIdx !== -1) repo.wiki[existingIdx] = page;
    else repo.wiki.push(page);

    repo.updatedAt = now;
    saveDB(db);
    sendJSON(res, existingIdx !== -1 ? 200 : 201, { page, pages: repo.wiki });
    return true;
  }

  if (route.resource === 'wiki' && method === 'DELETE') {
    const slug = toSlug(decodeURIComponent(route.rest[0] || searchParams.get('slug') || ''));
    repo.wiki = Array.isArray(repo.wiki) ? repo.wiki : [];
    const before = repo.wiki.length;
    repo.wiki = repo.wiki.filter(p => String(p.slug || '').toLowerCase() !== slug.toLowerCase());
    if (repo.wiki.length === before) {
      sendJSON(res, 404, { error: 'Wiki page not found' });
      return true;
    }
    repo.updatedAt = new Date().toISOString();
    saveDB(db);
    sendJSON(res, 200, { deleted: true, pages: repo.wiki });
    return true;
  }

  sendJSON(res, 405, { error: `Method ${method} not allowed` });
  return true;
}

module.exports = { handle };
