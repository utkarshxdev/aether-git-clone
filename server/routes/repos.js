const crypto = require('crypto');
const defaultStore = require('../store');
const gitEngine = require('../lib/gitEngine');
const { scanRepository } = require('../lib/securityScanner');
const { pushNotification } = require('../lib/notify');

const LANGUAGE_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Verilog: '#b2b7f8',
  C: '#555555',
  'C++': '#f34b7d',
  Rust: '#dea584',
  Go: '#00ADD8',
  Java: '#b07219',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  Markdown: '#083fa1',
  Aether: '#58a6ff'
};

/**
 * Extract sub-path segments following `/api/repos` or `/repos`.
 * @param {URL} url
 * @param {string[]} parts
 * @returns {string[]}
 */
function getSubParts(url, parts) {
  const segs = Array.isArray(parts)
    ? parts
    : url.pathname.split('/').filter(Boolean);

  if (segs[0] === 'api' && segs[1] === 'repos') return segs.slice(2);
  if (segs[0] === 'repos') return segs.slice(1);
  return null;
}

/**
 * Sanitize a repository name into a valid GitHub-style slug.
 * @param {string} raw
 * @returns {string}
 */
function sanitizeRepoName(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Find a repository in db.repos by owner and name (case-insensitive).
 * @param {object} db
 * @param {string} owner
 * @param {string} name
 * @returns {{ repo: object | undefined, index: number }}
 */
function findRepo(db, owner, name) {
  const o = decodeURIComponent(owner).toLowerCase();
  const n = decodeURIComponent(name).toLowerCase();
  const index = (db.repos || []).findIndex(
    (r) => r.owner.toLowerCase() === o && r.name.toLowerCase() === n
  );
  return { repo: index >= 0 ? db.repos[index] : undefined, index };
}

/**
 * Update cross-references across db collections when a repository is renamed or deleted.
 * @param {object} db
 * @param {string} owner
 * @param {string} oldName
 * @param {string | null} newName Null indicates deletion.
 */
function syncRepoReferences(db, owner, oldName, newName) {
  const oldFull = `${owner}/${oldName}`;
  const newFull = newName ? `${owner}/${newName}` : null;

  for (const key of ['issues', 'pulls', 'actions', 'discussions', 'notifications']) {
    if (!Array.isArray(db[key])) continue;
    if (newFull) {
      for (const item of db[key]) {
        if (item.repo === oldFull) item.repo = newFull;
      }
    } else {
      db[key] = db[key].filter((item) => item.repo !== oldFull);
    }
  }

  for (const user of db.users || []) {
    if (!Array.isArray(user.pinned)) continue;
    if (newName) {
      user.pinned = user.pinned.map((p) => (p === oldName ? newName : p));
    } else {
      user.pinned = user.pinned.filter((p) => p !== oldName);
    }
  }

  for (const org of db.orgs || []) {
    if (org.login.toLowerCase() !== owner.toLowerCase() || !Array.isArray(org.repos)) continue;
    if (newName) {
      org.repos = org.repos.map((r) => (r === oldName ? newName : r));
    } else {
      org.repos = org.repos.filter((r) => r !== oldName);
    }
  }
}

/**
 * Generate a unique fork name for a target owner if a collision exists.
 * @param {object} db
 * @param {string} forkOwner
 * @param {string} baseName
 * @returns {string}
 */
function resolveForkName(db, forkOwner, baseName) {
  if (!findRepo(db, forkOwner, baseName).repo) return baseName;
  let candidate = `${baseName}-fork`;
  let counter = 2;
  while (findRepo(db, forkOwner, candidate).repo) {
    candidate = `${baseName}-fork-${counter}`;
    counter += 1;
  }
  return candidate;
}

/**
 * Handle repository API routes under `/api/repos`.
 * @param {import('http').IncomingMessage} req
 * @param {import('http').ServerResponse} res
 * @param {URL} url
 * @param {string[]} parts
 * @param {object} store
 * @returns {Promise<boolean>}
 */
async function handle(req, res, url, parts, store) {
  const { loadDB, saveDB, sendJSON, readBody, id } = store || defaultStore;
  const sub = getSubParts(url, parts);
  if (sub === null) return false;
  const method = (req.method || 'GET').toUpperCase();

  // GET /api/repos (?owner=)
  if (sub.length === 0 && method === 'GET') {
    const db = loadDB();
    let repos = [...(db.repos || [])];

    const ownerFilter = url.searchParams ? url.searchParams.get('owner') : (url.query && url.query.owner);
    if (ownerFilter) {
      const target = ownerFilter.toLowerCase();
      repos = repos.filter((r) => r.owner.toLowerCase() === target);
    }

    const query = url.searchParams ? url.searchParams.get('q') : (url.query && url.query.q);
    if (query) {
      const q = query.toLowerCase();
      repos = repos.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q) ||
          (r.topics || []).some((t) => t.toLowerCase().includes(q))
      );
    }

    repos.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    sendJSON(res, 200, repos);
    return true;
  }

  // POST /api/repos
  if (sub.length === 0 && method === 'POST') {
    const db = loadDB();
    const body = await readBody(req);
    const name = sanitizeRepoName(body.name);

    if (!name) {
      sendJSON(res, 400, { error: 'Repository name is required' });
      return true;
    }

    const authUser = store && store.getRequestAuth ? store.getRequestAuth().user : null;
    const owner = (authUser && authUser.login) || db.currentUser || 'utkarsh';
    if (findRepo(db, owner, name).repo) {
      sendJSON(res, 409, { error: `Repository ${owner}/${name} already exists` });
      return true;
    }

    const now = new Date().toISOString();
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    const visibility = body.visibility === 'private' ? 'private' : 'public';
    const defaultBranch = (typeof body.defaultBranch === 'string' && body.defaultBranch.trim()) || 'main';
    const language = (typeof body.language === 'string' && body.language.trim()) || 'Markdown';
    const languageColor = body.languageColor || LANGUAGE_COLORS[language] || '#8b949e';
    const license = typeof body.license === 'string' && body.license.trim() ? body.license.trim() : 'MIT';
    const readmeContent =
      typeof body.readme === 'string'
        ? body.readme
        : `# ${name}\n\n${description ? `${description}\n` : ''}`;

    const initialFiles = {
      'README.md': readmeContent,
      ...(body.files && typeof body.files === 'object' ? body.files : {})
    };

    const newRepo = {
      id: id('repo'),
      owner,
      name,
      fullName: `${owner}/${name}`,
      description,
      language,
      languageColor,
      visibility,
      defaultBranch,
      branches: [defaultBranch],
      stars: 0,
      forks: 0,
      watchers: 1,
      starredBy: [],
      topics: Array.isArray(body.topics) ? body.topics : [],
      updatedAt: now,
      createdAt: now,
      license,
      files: initialFiles,
      commits: [
        {
          sha: crypto.randomBytes(4).toString('hex').slice(0, 7),
          message: 'Initial commit',
          author: owner,
          date: now
        }
      ],
      languages: { [language]: 100 },
      releases: [],
      wiki: []
    };

    if (!Array.isArray(db.repos)) db.repos = [];
    db.repos.unshift(newRepo);

    const org = (db.orgs || []).find((o) => o.login.toLowerCase() === owner.toLowerCase());
    if (org) {
      if (!Array.isArray(org.repos)) org.repos = [];
      if (!org.repos.includes(name)) org.repos.push(name);
    }

    saveDB(db);
    sendJSON(res, 201, newRepo);
    return true;
  }

  // /:owner/:repo routes
  if (sub.length === 2) {
    const [ownerParam, repoParam] = sub;
    const db = loadDB();
    const { repo, index } = findRepo(db, ownerParam, repoParam);

    if (!repo) {
      sendJSON(res, 404, { error: 'Repository not found' });
      return true;
    }

    if (method === 'GET') {
      sendJSON(res, 200, repo);
      return true;
    }

    if (method === 'PATCH') {
      const body = await readBody(req);
      const oldName = repo.name;

      if (typeof body.name === 'string' && body.name.trim()) {
        const nextName = sanitizeRepoName(body.name);
        if (!nextName) {
          sendJSON(res, 400, { error: 'Invalid repository name' });
          return true;
        }
        const collision = findRepo(db, repo.owner, nextName).repo;
        if (collision && collision.id !== repo.id) {
          sendJSON(res, 409, { error: `Repository ${repo.owner}/${nextName} already exists` });
          return true;
        }
        if (nextName !== oldName) {
          repo.name = nextName;
          repo.fullName = `${repo.owner}/${nextName}`;
          syncRepoReferences(db, repo.owner, oldName, nextName);
        }
      }

      if (typeof body.description === 'string') {
        repo.description = body.description;
      }

      if (body.visibility === 'public' || body.visibility === 'private') {
        repo.visibility = body.visibility;
      }

      if (Array.isArray(body.topics)) {
        repo.topics = body.topics;
      }

      if (typeof body.defaultBranch === 'string' && (repo.branches || []).includes(body.defaultBranch)) {
        repo.defaultBranch = body.defaultBranch;
      }

      if (typeof body.archived === 'boolean') {
        repo.archived = body.archived;
      }

      repo.updatedAt = new Date().toISOString();
      saveDB(db);
      sendJSON(res, 200, repo);
      return true;
    }

    if (method === 'DELETE') {
      const [removed] = db.repos.splice(index, 1);
      syncRepoReferences(db, removed.owner, removed.name, null);
      saveDB(db);
      sendJSON(res, 200, { deleted: true, fullName: removed.fullName });
      return true;
    }

    return false;
  }

  // POST /api/repos/:owner/:repo/star
  if (sub.length === 3 && sub[2] === 'star' && method === 'POST') {
    const [ownerParam, repoParam] = sub;
    const db = loadDB();
    const { repo } = findRepo(db, ownerParam, repoParam);

    if (!repo) {
      sendJSON(res, 404, { error: 'Repository not found' });
      return true;
    }

    const body = await readBody(req);
    const actor = (typeof body.user === 'string' && body.user.trim()) || db.currentUser || 'utkarsh';
    if (!Array.isArray(repo.starredBy)) repo.starredBy = [];

    const existingIdx = repo.starredBy.indexOf(actor);
    let starred;
    if (existingIdx >= 0) {
      repo.starredBy.splice(existingIdx, 1);
      repo.stars = Math.max(0, (repo.stars || 0) - 1);
      starred = false;
    } else {
      repo.starredBy.push(actor);
      repo.stars = (repo.stars || 0) + 1;
      starred = true;
      pushNotification(db, {
        repoFullName: repo.fullName,
        title: `${actor} starred ${repo.fullName}`,
        reason: 'star',
        target: `#/${repo.owner}/${repo.name}`,
        actor,
        recipients: [repo.owner]
      });
    }

    saveDB(db);
    sendJSON(res, 200, {
      starred,
      stars: repo.stars,
      starredBy: repo.starredBy,
      fullName: repo.fullName
    });
    return true;
  }

  // POST /api/repos/:owner/:repo/watch
  if (sub.length === 3 && sub[2] === 'watch' && method === 'POST') {
    const [ownerParam, repoParam] = sub;
    const db = loadDB();
    const { repo } = findRepo(db, ownerParam, repoParam);
    if (!repo) {
      sendJSON(res, 404, { error: 'Repository not found' });
      return true;
    }
    const actor = db.currentUser || 'utkarsh';
    if (!Array.isArray(repo.watchedBy)) repo.watchedBy = [];
    const idx = repo.watchedBy.indexOf(actor);
    let watching;
    if (idx >= 0) {
      repo.watchedBy.splice(idx, 1);
      repo.watchers = Math.max(0, (repo.watchers || 1) - 1);
      watching = false;
    } else {
      repo.watchedBy.push(actor);
      repo.watchers = (repo.watchers || 0) + 1;
      watching = true;
    }
    saveDB(db);
    sendJSON(res, 200, { watching, watchers: repo.watchers, watchedBy: repo.watchedBy });
    return true;
  }

  // POST/DELETE /api/repos/:owner/:repo/collaborators
  if (sub.length >= 3 && sub.length <= 4 && sub[2] === 'collaborators') {
    const [ownerParam, repoParam] = sub;
    const db = loadDB();
    const { repo } = findRepo(db, ownerParam, repoParam);
    if (!repo) {
      sendJSON(res, 404, { error: 'Repository not found' });
      return true;
    }
    repo.collaborators = Array.isArray(repo.collaborators) ? repo.collaborators : [];
    if (method === 'GET') {
      sendJSON(res, 200, { collaborators: repo.collaborators });
      return true;
    }
    if (method === 'POST') {
      const body = await readBody(req);
      const login = typeof body.login === 'string' ? body.login.trim().replace(/^@/, '') : '';
      if (!login) {
        sendJSON(res, 400, { error: 'Collaborator username is required' });
        return true;
      }
      if (!repo.collaborators.some(c => c.toLowerCase() === login.toLowerCase())) {
        repo.collaborators.push(login);
        pushNotification(db, {
          repoFullName: repo.fullName,
          title: `${db.currentUser || repo.owner} added @${login} as a collaborator`,
          reason: 'invitation',
          target: `#/${repo.owner}/${repo.name}`,
          actor: db.currentUser || repo.owner,
          recipients: [login]
        });
      }
      saveDB(db);
      sendJSON(res, 200, { collaborators: repo.collaborators });
      return true;
    }
    if (method === 'DELETE' && sub[3]) {
      const target = decodeURIComponent(sub[3]).toLowerCase();
      repo.collaborators = repo.collaborators.filter(c => c.toLowerCase() !== target);
      saveDB(db);
      sendJSON(res, 200, { collaborators: repo.collaborators });
      return true;
    }
  }

  // PUT /api/repos/:owner/:repo/protection/:branch
  if (sub.length === 4 && sub[2] === 'protection' && method === 'PUT') {
    const [ownerParam, repoParam, , branchName] = sub;
    const db = loadDB();
    const { repo } = findRepo(db, ownerParam, repoParam);
    if (!repo) {
      sendJSON(res, 404, { error: 'Repository not found' });
      return true;
    }
    const body = await readBody(req);
    repo.branchProtection = repo.branchProtection || {};
    const branch = decodeURIComponent(branchName);
    repo.branchProtection[branch] = {
      requirePullRequest: Boolean(body.requirePullRequest),
      requireReview: Boolean(body.requireReview),
      updatedAt: new Date().toISOString()
    };
    saveDB(db);
    sendJSON(res, 200, { branch, rule: repo.branchProtection[branch], branchProtection: repo.branchProtection });
    return true;
  }

  // GET /api/repos/:owner/:repo/security & POST /security/dismiss & POST/PATCH /advisories
  if (sub.length >= 3 && sub[2] === 'security') {
    const [ownerParam, repoParam] = sub;
    const db = loadDB();
    const { repo } = findRepo(db, ownerParam, repoParam);
    if (!repo) {
      sendJSON(res, 404, { error: 'Repository not found' });
      return true;
    }
    if (method === 'GET' && sub.length === 3) {
      const report = scanRepository(repo);
      sendJSON(res, 200, { ...report, advisories: repo.advisories || [] });
      return true;
    }
    if (method === 'POST' && sub[3] === 'dismiss') {
      const body = await readBody(req);
      const alertId = String(body.alertId || '').trim();
      if (alertId) {
        repo.dismissedSecurityAlerts = Array.isArray(repo.dismissedSecurityAlerts) ? repo.dismissedSecurityAlerts : [];
        if (!repo.dismissedSecurityAlerts.includes(alertId)) repo.dismissedSecurityAlerts.push(alertId);
        saveDB(db);
      }
      sendJSON(res, 200, { dismissed: repo.dismissedSecurityAlerts || [] });
      return true;
    }
  }

  if (sub.length >= 3 && sub[2] === 'advisories') {
    const [ownerParam, repoParam] = sub;
    const db = loadDB();
    const { repo } = findRepo(db, ownerParam, repoParam);
    if (!repo) {
      sendJSON(res, 404, { error: 'Repository not found' });
      return true;
    }
    repo.advisories = Array.isArray(repo.advisories) ? repo.advisories : [];
    if (method === 'POST' && sub.length === 3) {
      const body = await readBody(req);
      const title = String(body.title || '').trim();
      if (!title) {
        sendJSON(res, 400, { error: 'Advisory title is required' });
        return true;
      }
      const adv = {
        id: `GHSA-${crypto.randomBytes(2).toString('hex')}-${crypto.randomBytes(2).toString('hex')}`,
        title,
        severity: ['critical', 'high', 'medium', 'low'].includes(body.severity) ? body.severity : 'medium',
        description: String(body.description || '').trim(),
        packageName: String(body.packageName || '').trim(),
        patchedVersions: String(body.patchedVersions || '').trim(),
        state: 'published',
        author: db.currentUser || repo.owner,
        createdAt: new Date().toISOString()
      };
      repo.advisories.unshift(adv);
      saveDB(db);
      sendJSON(res, 201, adv);
      return true;
    }
  }

  // POST /api/repos/:owner/:repo/fork
  if (sub.length === 3 && sub[2] === 'fork' && method === 'POST') {
    const [ownerParam, repoParam] = sub;
    const db = loadDB();
    const { repo } = findRepo(db, ownerParam, repoParam);

    if (!repo) {
      sendJSON(res, 404, { error: 'Repository not found' });
      return true;
    }

    const body = await readBody(req);
    const forkOwner = (typeof body.owner === 'string' && body.owner.trim()) || db.currentUser || 'utkarsh';
    const requestedName = sanitizeRepoName(body.name) || repo.name;
    const forkName = resolveForkName(db, forkOwner, requestedName);
    const now = new Date().toISOString();

    repo.forks = (repo.forks || 0) + 1;

    const forkedRepo = {
      id: id('repo'),
      owner: forkOwner,
      name: forkName,
      fullName: `${forkOwner}/${forkName}`,
      description: repo.description || '',
      language: repo.language || null,
      languageColor: repo.languageColor || null,
      visibility: 'public',
      defaultBranch: repo.defaultBranch || 'main',
      branches: [...(repo.branches || ['main'])],
      stars: 0,
      forks: 0,
      watchers: 1,
      starredBy: [],
      forkedFrom: repo.fullName,
      topics: [...(repo.topics || [])],
      updatedAt: now,
      createdAt: now,
      license: repo.license || null,
      files: { ...(repo.files || {}) },
      branchTrees: JSON.parse(JSON.stringify(repo.branchTrees || {})),
      branchBases: JSON.parse(JSON.stringify(repo.branchBases || {})),
      branchHeads: { ...(repo.branchHeads || {}) },
      gitObjects: repo.gitObjects ? JSON.parse(JSON.stringify(repo.gitObjects)) : undefined,
      commits: (repo.commits || []).map((c) => ({ ...c })),
      languages: { ...(repo.languages || {}) },
      releases: [],
      wiki: (repo.wiki || []).map((w) => ({ ...w }))
    };

    db.repos.unshift(forkedRepo);
    saveDB(db);
    sendJSON(res, 201, forkedRepo);
    return true;
  }

  return false;
}

module.exports = { handle };
