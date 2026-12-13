const defaultStore = require('../store');

function resolvePathname(url, parts) {
  let raw = '';
  if (typeof url === 'string') {
    raw = url.split('?')[0];
  } else if (url && typeof url.pathname === 'string') {
    raw = url.pathname;
  } else if (Array.isArray(parts) && parts.length > 0) {
    raw = '/' + parts.join('/');
  }
  if (raw.length > 1 && raw.endsWith('/')) {
    return raw.slice(0, -1);
  }
  return raw;
}

/**
 * Handle authentication and current-user routes:
 * - GET /api/me: return the current user object from store.loadDB()
 * - POST /api/me/switch: switch db.currentUser and persist via store.saveDB()
 */
async function handle(req, res, url, parts, store) {
  const { loadDB, saveDB, sendJSON, readBody } = store || defaultStore;
  const method = (req.method || 'GET').toUpperCase();
  const pathname = resolvePathname(url, parts);

  if (method === 'GET' && pathname === '/api/me') {
    const db = loadDB();
    const users = Array.isArray(db.users) ? db.users : [];
    const current =
      users.find(u => u.login === db.currentUser) ||
      users[0] ||
      (db.currentUser ? { login: db.currentUser } : null);

    if (!current) {
      sendJSON(res, 404, { error: 'No current user configured' });
      return true;
    }

    sendJSON(res, 200, current);
    return true;
  }

  if (method === 'POST' && pathname === '/api/me/switch') {
    let body;
    try {
      body = await readBody(req);
    } catch (err) {
      sendJSON(res, 400, { error: err.message || 'Invalid request body' });
      return true;
    }

    const rawLogin = body && (body.login ?? body.username ?? body.user);
    const login = typeof rawLogin === 'string' ? rawLogin.trim() : '';
    if (!login) {
      sendJSON(res, 400, { error: 'Missing required field: login' });
      return true;
    }

    const db = loadDB();
    const users = Array.isArray(db.users) ? db.users : [];
    const target =
      users.find(u => u.login === login) ||
      users.find(u => u.login.toLowerCase() === login.toLowerCase());

    if (!target) {
      sendJSON(res, 404, { error: `User '${login}' not found` });
      return true;
    }

    db.currentUser = target.login;
    saveDB(db);
    sendJSON(res, 200, { ...target, currentUser: db.currentUser });
    return true;
  }

  return false;
}

module.exports = { handle };
