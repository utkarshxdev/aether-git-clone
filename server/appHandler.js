const store = require('./store');

const routes = [
  require('./routes/auth'),
  require('./routes/repos'),
  require('./routes/git'),
  require('./routes/issues'),
  require('./routes/pulls'),
  require('./routes/actions'),
  require('./routes/releases'),
  require('./routes/discussions'),
  require('./routes/search'),
  require('./routes/users'),
  require('./routes/webhooks')
];

const PUBLIC_POST_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/signup',
  '/api/auth/logout'
]);

function isRepoAdminOnlyMutation(method, parts) {
  if (parts[0] !== 'api' || parts[1] !== 'repos' || parts.length < 4) return false;
  if (parts.length === 4 && (method === 'PATCH' || method === 'DELETE')) return true;
  const sub = parts[4];
  if (sub === 'collaborators' && (method === 'POST' || method === 'DELETE')) return true;
  if (sub === 'protection' && (method === 'PUT' || method === 'POST' || method === 'DELETE')) return true;
  if (sub === 'webhooks' && (method === 'POST' || method === 'DELETE')) return true;
  if (sub === 'security' && method === 'POST') return true;
  if (sub === 'advisories' && (method === 'POST' || method === 'PATCH')) return true;
  return false;
}

function isRepoWriteMutation(method, parts) {
  if (parts[0] !== 'api' || parts[1] !== 'repos' || parts.length < 5) return false;
  const sub = parts[4];
  if (sub === 'blob' && (method === 'PUT' || method === 'POST' || method === 'DELETE')) return true;
  if (sub === 'branches' && (method === 'POST' || method === 'DELETE')) return true;
  if (sub === 'releases' && method === 'POST') return true;
  if (sub === 'wiki' && (method === 'POST' || method === 'DELETE')) return true;
  if (sub === 'pulls' && parts[6] === 'merge' && method === 'POST') return true;
  return false;
}

function isRepoOwnerOrCollaborator(repo, authUser) {
  if (!repo || !authUser) return false;
  if (repo.owner.toLowerCase() === authUser.login.toLowerCase()) return true;
  if (Array.isArray(repo.collaborators)) {
    return repo.collaborators.some(c => String(c).toLowerCase() === authUser.login.toLowerCase());
  }
  return false;
}

function canReadRepo(repo, authUser) {
  if (!repo) return false;
  if (repo.visibility !== 'private') return true;
  return isRepoOwnerOrCollaborator(repo, authUser);
}

async function handleApiRequest(req, res, url, parts) {
  await store.syncFromSupabase();

  const authHeader = String(req.headers.authorization || '');
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const authUser = bearer ? await store.verifyJwt(bearer) : null;
  store.setRequestAuth(bearer && authUser ? bearer : null, authUser);

  const method = (req.method || 'GET').toUpperCase();
  const pathname = url.pathname.length > 1 && url.pathname.endsWith('/')
    ? url.pathname.slice(0, -1)
    : url.pathname;

  // Enforce authentication on all mutating endpoints (except login/signup/logout)
  const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  if (isMutation && !PUBLIC_POST_PATHS.has(pathname) && !authUser) {
    return store.sendJSON(res, 401, { error: 'Authentication required. Please sign in.' });
  }

  const db = store.loadDB();
  if (authUser) {
    db.currentUser = authUser.login;
    store.ensureUserProfileInDB(db, authUser);
  } else {
    db.currentUser = null;
  }

  // Enforce private repo visibility and repo-owner authorization
  if (parts[0] === 'api' && parts[1] === 'repos' && parts.length >= 4) {
    const owner = decodeURIComponent(parts[2] || '').toLowerCase();
    const repoName = decodeURIComponent(parts[3] || '').toLowerCase();
    const targetRepo = (db.repos || []).find(
      r => r.owner.toLowerCase() === owner && r.name.toLowerCase() === repoName
    );
    if (targetRepo && !canReadRepo(targetRepo, authUser)) {
      return store.sendJSON(res, 404, { error: 'Repository not found' });
    }
    if (targetRepo && isRepoAdminOnlyMutation(method, parts)) {
      if (!authUser || targetRepo.owner.toLowerCase() !== authUser.login.toLowerCase()) {
        return store.sendJSON(res, 403, { error: `Forbidden: only @${targetRepo.owner} can manage repository settings` });
      }
    }
    if (targetRepo && isRepoWriteMutation(method, parts)) {
      if (!isRepoOwnerOrCollaborator(targetRepo, authUser)) {
        return store.sendJSON(res, 403, { error: `Forbidden: write access to @${targetRepo.owner}/${targetRepo.name} required` });
      }
    }
  }

  // Intercept response end to flush Supabase mutations and sanitize private repos
  const origEnd = res.end.bind(res);
  let ended = false;
  let capturedArgs = null;
  res.end = (...args) => {
    ended = true;
    capturedArgs = args;
    return res;
  };

  let handled = false;
  for (const r of routes) {
    handled = await r.handle(req, res, url, parts, store);
    if (handled) break;
  }

  if (!handled) {
    res.end = origEnd;
    return store.sendJSON(res, 404, { error: `API route not found: ${url.pathname}` });
  }

  // Filter private repos from list/search/explore payloads when unauthorized
  if (method === 'GET' && capturedArgs && typeof capturedArgs[0] === 'string') {
    try {
      const parsed = JSON.parse(capturedArgs[0]);
      if (Array.isArray(parsed) && (pathname === '/api/repos' || pathname === '/api/explore')) {
        capturedArgs[0] = JSON.stringify(parsed.filter(r => !r || !r.fullName || canReadRepo(r, authUser)));
      } else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.repos)) {
        parsed.repos = parsed.repos.filter(r => canReadRepo(r, authUser));
        capturedArgs[0] = JSON.stringify(parsed);
      }
    } catch {}
  }

  await store.flushPending();
  res.end = origEnd;
  if (ended) {
    return origEnd(...(capturedArgs || []));
  }
  return origEnd();
}

module.exports = { handleApiRequest };
