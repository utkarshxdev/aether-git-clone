const crypto = require('crypto');
const defaultStore = require('../store');

function resolvePathname(url, parts) {
  let raw = '';
  if (typeof url === 'string') raw = url.split('?')[0];
  else if (url && typeof url.pathname === 'string') raw = url.pathname;
  else if (Array.isArray(parts) && parts.length > 0) raw = '/' + parts.join('/');
  if (raw.length > 1 && raw.endsWith('/')) return raw.slice(0, -1);
  return raw;
}

function hashPassword(pw, salt) {
  return crypto.scryptSync(String(pw), String(salt), 32).toString('hex');
}

async function handle(req, res, url, parts, store) {
  const s = store || defaultStore;
  const {
    loadDB, saveDB, sendJSON, readBody, id,
    HAS_SUPABASE, SUPABASE_URL, SUPABASE_KEY,
    signLocalToken, sanitizeLogin, ensureUserProfileInDB,
    setRequestAuth, getRequestAuth
  } = s;

  const method = (req.method || 'GET').toUpperCase();
  const pathname = resolvePathname(url, parts);

  if (method === 'GET' && pathname === '/api/me') {
    const { user } = getRequestAuth();
    if (!user) {
      sendJSON(res, 200, { authenticated: false, login: null, name: 'Guest' });
      return true;
    }
    const db = loadDB();
    const profile = ensureUserProfileInDB(db, user) || user;
    sendJSON(res, 200, { authenticated: true, ...profile, email: user.email || '' });
    return true;
  }

  if (method === 'PATCH' && pathname === '/api/me') {
    const { user } = getRequestAuth();
    if (!user) { sendJSON(res, 401, { error: 'Sign in required' }); return true; }
    const body = await readBody(req);
    const db = loadDB();
    const profile = ensureUserProfileInDB(db, user);
    if (typeof body.name === 'string') profile.name = body.name.trim().slice(0, 80);
    if (typeof body.bio === 'string') profile.bio = body.bio.trim().slice(0, 240);
    if (typeof body.company === 'string') profile.company = body.company.trim().slice(0, 80);
    if (typeof body.location === 'string') profile.location = body.location.trim().slice(0, 80);
    if (typeof body.website === 'string') profile.website = body.website.trim().slice(0, 160);
    saveDB(db);
    sendJSON(res, 200, { authenticated: true, ...profile, email: user.email || '' });
    return true;
  }

  // Personal Access Tokens (PATs)
  if (pathname === '/api/tokens' && method === 'GET') {
    const { user } = getRequestAuth();
    if (!user) { sendJSON(res, 401, { error: 'Sign in required' }); return true; }
    const db = loadDB();
    const list = (db.tokens || [])
      .filter(t => t.owner === user.login)
      .map(t => ({ id: t.id, name: t.name, prefix: t.prefix, createdAt: t.createdAt, lastUsedAt: t.lastUsedAt || null }));
    sendJSON(res, 200, list);
    return true;
  }

  if (pathname === '/api/tokens' && method === 'POST') {
    const { user } = getRequestAuth();
    if (!user) { sendJSON(res, 401, { error: 'Sign in required' }); return true; }
    const body = await readBody(req);
    const name = String(body.name || 'API Token').trim().slice(0, 60);
    const rawToken = 'ghp_' + crypto.randomBytes(20).toString('hex');
    const hash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const db = loadDB();
    if (!Array.isArray(db.tokens)) db.tokens = [];
    const rec = {
      id: id('pat'),
      name,
      prefix: rawToken.slice(0, 10) + '...',
      hash,
      owner: user.login,
      userId: user.id,
      email: user.email || '',
      createdAt: new Date().toISOString(),
      lastUsedAt: null
    };
    db.tokens.push(rec);
    saveDB(db);
    sendJSON(res, 201, { id: rec.id, name: rec.name, token: rawToken, prefix: rec.prefix, createdAt: rec.createdAt });
    return true;
  }

  if (pathname.startsWith('/api/tokens/') && method === 'DELETE') {
    const { user } = getRequestAuth();
    if (!user) { sendJSON(res, 401, { error: 'Sign in required' }); return true; }
    const tid = decodeURIComponent(pathname.slice('/api/tokens/'.length));
    const db = loadDB();
    db.tokens = (db.tokens || []).filter(t => !(t.id === tid && t.owner === user.login));
    saveDB(db);
    sendJSON(res, 200, { deleted: true, id: tid });
    return true;
  }

  // SSH Public Keys
  if (pathname === '/api/keys' && method === 'GET') {
    const { user } = getRequestAuth();
    if (!user) { sendJSON(res, 401, { error: 'Sign in required' }); return true; }
    const db = loadDB();
    sendJSON(res, 200, (db.sshKeys || []).filter(k => k.owner === user.login));
    return true;
  }

  if (pathname === '/api/keys' && method === 'POST') {
    const { user } = getRequestAuth();
    if (!user) { sendJSON(res, 401, { error: 'Sign in required' }); return true; }
    const body = await readBody(req);
    const title = String(body.title || '').trim();
    const key = String(body.key || '').trim();
    if (!title || !key.startsWith('ssh-')) {
      sendJSON(res, 400, { error: 'Title and valid SSH public key (starting with ssh-) are required' });
      return true;
    }
    const db = loadDB();
    if (!Array.isArray(db.sshKeys)) db.sshKeys = [];
    const fp = 'SHA256:' + crypto.createHash('sha256').update(key).digest('base64').slice(0, 22);
    const rec = { id: id('key'), title, fingerprint: fp, owner: user.login, createdAt: new Date().toISOString() };
    db.sshKeys.push(rec);
    saveDB(db);
    sendJSON(res, 201, rec);
    return true;
  }

  if (pathname.startsWith('/api/keys/') && method === 'DELETE') {
    const { user } = getRequestAuth();
    if (!user) { sendJSON(res, 401, { error: 'Sign in required' }); return true; }
    const kid = decodeURIComponent(pathname.slice('/api/keys/'.length));
    const db = loadDB();
    db.sshKeys = (db.sshKeys || []).filter(k => !(k.id === kid && k.owner === user.login));
    saveDB(db);
    sendJSON(res, 200, { deleted: true, id: kid });
    return true;
  }

  if (method === 'POST' && pathname === '/api/auth/signup') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const rawUsername = String(body.username || (email ? email.split('@')[0] : '')).trim();
    const login = sanitizeLogin(rawUsername);
    const name = String(body.name || rawUsername || login).trim();

    if (!email || !email.includes('@')) {
      sendJSON(res, 400, { error: 'Valid email is required' });
      return true;
    }
    if (password.length < 6) {
      sendJSON(res, 400, { error: 'Password must be at least 6 characters' });
      return true;
    }

    if (HAS_SUPABASE) {
      const r = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          data: { username: login, name }
        })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) {
        sendJSON(res, r.status, { error: data.msg || data.error_description || data.error || 'Signup failed' });
        return true;
      }

      const accessToken = data.access_token || (data.session && data.session.access_token) || null;
      const userObj = data.user || (data.session && data.session.user) || null;
      if (!accessToken || !userObj) {
        sendJSON(res, 200, {
          needsConfirmation: true,
          email,
          message: 'Account created! Please check your email to confirm, then sign in.'
        });
        return true;
      }

      const authUser = {
        id: userObj.id,
        email: userObj.email || email,
        login,
        name,
        avatar: `https://api.dicebear.com/9.x/identicon/svg?seed=${encodeURIComponent(login)}`
      };
      const db = loadDB();
      const profile = ensureUserProfileInDB(db, authUser);
      setRequestAuth(accessToken, authUser);
      saveDB(db);
      sendJSON(res, 201, {
        access_token: accessToken,
        refresh_token: data.refresh_token || (data.session && data.session.refresh_token) || '',
        user: { authenticated: true, ...profile, email: authUser.email }
      });
      return true;
    }

    // Local fallback auth (for offline/test mode)
    const db = loadDB();
    if (!db.localCredentials) db.localCredentials = {};
    if (db.localCredentials[email] || (db.users || []).some(u => u.login.toLowerCase() === login.toLowerCase())) {
      sendJSON(res, 409, { error: 'Account with that email or username already exists' });
      return true;
    }
    const uid = id('usr');
    const salt = crypto.randomBytes(8).toString('hex');
    db.localCredentials[email] = { id: uid, email, login, name, salt, hash: hashPassword(password, salt) };
    const authUser = {
      id: uid, email, login, name,
      avatar: `https://api.dicebear.com/9.x/identicon/svg?seed=${encodeURIComponent(login)}`
    };
    const profile = ensureUserProfileInDB(db, authUser);
    saveDB(db);
    const token = signLocalToken(authUser);
    sendJSON(res, 201, {
      access_token: token,
      user: { authenticated: true, ...profile, email }
    });
    return true;
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) {
      sendJSON(res, 400, { error: 'Email and password are required' });
      return true;
    }

    if (HAS_SUPABASE) {
      const r = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok || !data.access_token || !data.user) {
        sendJSON(res, 401, { error: data.error_description || data.msg || 'Invalid email or password' });
        return true;
      }
      const meta = data.user.user_metadata || {};
      const login = sanitizeLogin(meta.username || email.split('@')[0]);
      const authUser = {
        id: data.user.id,
        email: data.user.email || email,
        login,
        name: meta.name || login,
        avatar: `https://api.dicebear.com/9.x/identicon/svg?seed=${encodeURIComponent(login)}`
      };
      const db = loadDB();
      const profile = ensureUserProfileInDB(db, authUser);
      setRequestAuth(data.access_token, authUser);
      saveDB(db);
      sendJSON(res, 200, {
        access_token: data.access_token,
        refresh_token: data.refresh_token || '',
        user: { authenticated: true, ...profile, email: authUser.email }
      });
      return true;
    }

    const db = loadDB();
    const cred = db.localCredentials && db.localCredentials[email];
    if (!cred || hashPassword(password, cred.salt) !== cred.hash) {
      sendJSON(res, 401, { error: 'Invalid email or password' });
      return true;
    }
    const authUser = {
      id: cred.id, email: cred.email, login: cred.login, name: cred.name,
      avatar: `https://api.dicebear.com/9.x/identicon/svg?seed=${encodeURIComponent(cred.login)}`
    };
    const profile = ensureUserProfileInDB(db, authUser);
    const token = signLocalToken(authUser);
    sendJSON(res, 200, {
      access_token: token,
      user: { authenticated: true, ...profile, email: authUser.email }
    });
    return true;
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    sendJSON(res, 200, { ok: true });
    return true;
  }

  return false;
}

module.exports = { handle };
