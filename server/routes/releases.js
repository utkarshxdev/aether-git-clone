const defaultStore = require('../store');

/**
 * Handle repository release routes:
 * - GET    /api/repos/:owner/:repo/releases
 * - POST   /api/repos/:owner/:repo/releases
 * - GET    /api/repos/:owner/:repo/releases/:tag
 * - DELETE /api/repos/:owner/:repo/releases/:tag
 */
async function handle(req, res, url, parts, store) {
  const rawPathname = typeof url === 'string'
    ? url.split('?')[0]
    : (url && url.pathname) || (req.url || '').split('?')[0];

  const pathParts = Array.isArray(parts) && parts.length
    ? parts.filter(Boolean)
    : rawPathname.split('/').filter(Boolean);

  if (
    pathParts.length < 5 ||
    pathParts.length > 6 ||
    pathParts[0] !== 'api' ||
    pathParts[1] !== 'repos' ||
    pathParts[4] !== 'releases'
  ) {
    return false;
  }

  const s = store || defaultStore;
  const loadDB = s.loadDB || defaultStore.loadDB;
  const saveDB = s.saveDB || defaultStore.saveDB;
  const sendJSON = s.sendJSON || defaultStore.sendJSON;
  const readBody = s.readBody || defaultStore.readBody;
  const id = s.id || defaultStore.id;

  const owner = decodeURIComponent(pathParts[2]);
  const repoName = decodeURIComponent(pathParts[3]);
  const db = loadDB();

  const repo = (db.repos || []).find(
    r =>
      String(r.owner).toLowerCase() === owner.toLowerCase() &&
      String(r.name).toLowerCase() === repoName.toLowerCase()
  );

  if (!repo) {
    sendJSON(res, 404, { error: 'Repository not found' });
    return true;
  }

  if (!Array.isArray(repo.releases)) {
    repo.releases = [];
  }

  if (pathParts.length === 5) {
    if (req.method === 'GET') {
      sendJSON(res, 200, repo.releases);
      return true;
    }

    if (req.method === 'POST') {
      let payload;
      try {
        payload = await readBody(req);
      } catch (err) {
        sendJSON(res, 413, { error: err.message || 'Invalid request body' });
        return true;
      }

      const tag = String((payload && (payload.tag || payload.tag_name)) || '').trim();
      if (!tag) {
        sendJSON(res, 400, { error: 'Release tag is required' });
        return true;
      }

      if (repo.releases.some(r => String(r.tag).toLowerCase() === tag.toLowerCase())) {
        sendJSON(res, 409, { error: `Release '${tag}' already exists` });
        return true;
      }

      const name = String((payload && payload.name) || '').trim() || tag;
      const body = String((payload && payload.body) || '');
      const now = new Date().toISOString();
      const release = {
        id: id('rel'),
        tag,
        name,
        body,
        prerelease: Boolean(payload && payload.prerelease),
        author: String((payload && payload.author) || db.currentUser || 'utkarsh').trim(),
        date: now
      };

      repo.releases.unshift(release);
      repo.updatedAt = now;
      saveDB(db);

      sendJSON(res, 201, release);
      return true;
    }

    sendJSON(res, 405, { error: 'Method not allowed' });
    return true;
  }

  const tagParam = decodeURIComponent(pathParts[5]);
  const idx = repo.releases.findIndex(
    r => String(r.tag).toLowerCase() === tagParam.toLowerCase()
  );

  if (req.method === 'GET') {
    if (idx === -1) {
      sendJSON(res, 404, { error: 'Release not found' });
      return true;
    }
    sendJSON(res, 200, repo.releases[idx]);
    return true;
  }

  if (req.method === 'DELETE') {
    if (idx === -1) {
      sendJSON(res, 404, { error: 'Release not found' });
      return true;
    }
    const [removed] = repo.releases.splice(idx, 1);
    repo.updatedAt = new Date().toISOString();
    saveDB(db);
    sendJSON(res, 200, { ok: true, deleted: removed });
    return true;
  }

  sendJSON(res, 405, { error: 'Method not allowed' });
  return true;
}

module.exports = { handle };
