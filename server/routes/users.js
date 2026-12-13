const defaultStore = require('../store');

const EXT_LANGUAGES = {
  js: 'JavaScript',
  mjs: 'JavaScript',
  cjs: 'JavaScript',
  jsx: 'JavaScript',
  ts: 'TypeScript',
  tsx: 'TypeScript',
  py: 'Python',
  ae: 'Aether',
  v: 'Verilog',
  sv: 'SystemVerilog',
  c: 'C',
  h: 'C',
  cpp: 'C++',
  cc: 'C++',
  hpp: 'C++',
  rs: 'Rust',
  go: 'Go',
  java: 'Java',
  rb: 'Ruby',
  sh: 'Shell',
  bash: 'Shell',
  zsh: 'Shell',
  md: 'Markdown',
  json: 'JSON',
  html: 'HTML',
  css: 'CSS',
  sql: 'SQL',
  yaml: 'YAML',
  yml: 'YAML',
  txt: 'Text'
};

function inferLanguage(filename) {
  const parts = String(filename || '').split('.');
  if (parts.length < 2) return 'Text';
  const ext = parts[parts.length - 1].toLowerCase();
  return EXT_LANGUAGES[ext] || 'Text';
}

function normalizeUrl(req, url) {
  if (url && typeof url === 'object' && typeof url.pathname === 'string') {
    return url;
  }
  const raw = typeof url === 'string' ? url : (req.url || '/');
  return new URL(raw, 'http://localhost');
}

function avatarFallback(login) {
  return `https://api.dicebear.com/9.x/identicon/svg?seed=${encodeURIComponent(login)}`;
}

async function handle(req, res, url, parts, store) {
  const { loadDB, saveDB, sendJSON, readBody, id } = store || defaultStore;
  const method = (req.method || 'GET').toUpperCase();
  const parsedUrl = normalizeUrl(req, url);
  const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';
  const rawSegs = Array.isArray(parts) && parts.length > 0
    ? parts
    : pathname.split('/').filter(Boolean);
  const segs = rawSegs[0] === 'api' ? rawSegs.slice(1) : rawSegs;

  // GET /api/users/:login (with repos)
  if (method === 'GET' && segs[0] === 'users' && segs.length === 2) {
    const login = decodeURIComponent(segs[1]);
    const db = loadDB();
    const user = (db.users || []).find(u => u.login.toLowerCase() === login.toLowerCase());
    if (!user) {
      sendJSON(res, 404, { error: 'User not found' });
      return true;
    }

    const repos = (db.repos || []).filter(
      r => r.owner.toLowerCase() === user.login.toLowerCase()
    );
    const starredRepos = (db.repos || []).filter(
      r => Array.isArray(r.starredBy) && r.starredBy.some(s => s.toLowerCase() === user.login.toLowerCase())
    );
    const orgs = (db.orgs || []).filter(
      o => Array.isArray(o.members) && o.members.some(m => m.toLowerCase() === user.login.toLowerCase())
    );

    sendJSON(res, 200, {
      ...user,
      repos,
      starredRepos,
      orgs
    });
    return true;
  }

  // GET /api/orgs/:login (with repos & members)
  if (method === 'GET' && segs[0] === 'orgs' && segs.length === 2) {
    const login = decodeURIComponent(segs[1]);
    const db = loadDB();
    const org = (db.orgs || []).find(o => o.login.toLowerCase() === login.toLowerCase());
    if (!org) {
      sendJSON(res, 404, { error: 'Organization not found' });
      return true;
    }

    const repoKeys = new Set((org.repos || []).map(r => String(r).toLowerCase()));
    const seenRepoIds = new Set();
    const repos = [];
    for (const repo of (db.repos || [])) {
      const matchesOwner = repo.owner.toLowerCase() === org.login.toLowerCase();
      const matchesList =
        repoKeys.has(repo.name.toLowerCase()) ||
        repoKeys.has(repo.fullName.toLowerCase()) ||
        repoKeys.has(String(repo.id).toLowerCase());
      if ((matchesOwner || matchesList) && !seenRepoIds.has(repo.id || repo.fullName)) {
        seenRepoIds.add(repo.id || repo.fullName);
        repos.push(repo);
      }
    }

    const usersByLogin = new Map(
      (db.users || []).map(u => [u.login.toLowerCase(), u])
    );
    const members = (org.members || []).map(memberLogin => {
      const found = usersByLogin.get(String(memberLogin).toLowerCase());
      if (found) return found;
      return {
        login: memberLogin,
        name: memberLogin,
        avatar: avatarFallback(memberLogin)
      };
    });

    sendJSON(res, 200, {
      ...org,
      repos,
      members
    });
    return true;
  }

  // GET /api/notifications
  if (method === 'GET' && segs[0] === 'notifications' && segs.length === 1) {
    const db = loadDB();
    let notifications = [...(db.notifications || [])];
    if (parsedUrl.searchParams.get('unread') === 'true') {
      notifications = notifications.filter(n => Boolean(n.unread));
    }
    notifications.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    sendJSON(res, 200, notifications);
    return true;
  }

  // POST /api/notifications/read-all
  if (method === 'POST' && segs[0] === 'notifications' && segs[1] === 'read-all' && segs.length === 2) {
    const db = loadDB();
    db.notifications = (db.notifications || []).map(n => ({ ...n, unread: false }));
    saveDB(db);
    sendJSON(res, 200, { ok: true, unreadCount: 0, notifications: db.notifications });
    return true;
  }

  // POST /api/notifications/:id/read
  if (method === 'POST' && segs[0] === 'notifications' && segs.length === 3 && segs[2] === 'read') {
    const notifId = decodeURIComponent(segs[1]);
    const db = loadDB();
    const target = (db.notifications || []).find(n => n.id === notifId);
    if (!target) {
      sendJSON(res, 404, { error: 'Notification not found' });
      return true;
    }
    target.unread = false;
    saveDB(db);
    sendJSON(res, 200, target);
    return true;
  }

  // GET /api/gists
  if (method === 'GET' && segs[0] === 'gists' && segs.length === 1) {
    const db = loadDB();
    let gists = [...(db.gists || [])];
    const owner = parsedUrl.searchParams.get('owner');
    if (owner) {
      gists = gists.filter(g => g.owner.toLowerCase() === owner.toLowerCase());
    }
    gists.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    sendJSON(res, 200, gists);
    return true;
  }

  // POST /api/gists
  if (method === 'POST' && segs[0] === 'gists' && segs.length === 1) {
    const body = await readBody(req);
    let filename = typeof body.filename === 'string' ? body.filename.trim() : '';
    let content = body.content;

    if ((!filename || content === undefined) && body.files && typeof body.files === 'object') {
      const entries = Object.entries(body.files);
      if (entries.length > 0) {
        const [firstName, firstVal] = entries[0];
        if (!filename) filename = String(firstName).trim();
        if (content === undefined) {
          content = typeof firstVal === 'string' ? firstVal : firstVal && firstVal.content;
        }
      }
    }

    if (!filename) {
      sendJSON(res, 400, { error: 'filename is required' });
      return true;
    }
    if (content === undefined || content === null) {
      sendJSON(res, 400, { error: 'content is required' });
      return true;
    }

    const db = loadDB();
    if (!Array.isArray(db.gists)) db.gists = [];

    const newGist = {
      id: id('gist'),
      owner: (typeof body.owner === 'string' && body.owner.trim()) || db.currentUser || 'utkarsh',
      filename,
      description: typeof body.description === 'string' ? body.description.trim() : '',
      language: (typeof body.language === 'string' && body.language.trim()) || inferLanguage(filename),
      content: String(content),
      createdAt: new Date().toISOString()
    };

    db.gists.unshift(newGist);
    saveDB(db);
    sendJSON(res, 201, newGist);
    return true;
  }

  // GET /api/explore (trending repos sorted by stars + users)
  if (method === 'GET' && segs[0] === 'explore' && segs.length === 1) {
    const db = loadDB();
    const query = (parsedUrl.searchParams.get('q') || '').trim().toLowerCase();
    const language = (parsedUrl.searchParams.get('language') || '').trim().toLowerCase();

    let repos = (db.repos || []).filter(r => r.visibility !== 'private');
    if (language && language !== 'all') {
      repos = repos.filter(r => (r.language || '').toLowerCase() === language);
    }
    if (query) {
      repos = repos.filter(r =>
        (r.fullName || '').toLowerCase().includes(query) ||
        (r.description || '').toLowerCase().includes(query) ||
        (r.language || '').toLowerCase().includes(query) ||
        (Array.isArray(r.topics) && r.topics.some(t => t.toLowerCase().includes(query)))
      );
    }
    repos = [...repos].sort((a, b) => (b.stars || 0) - (a.stars || 0));

    let users = [...(db.users || [])];
    if (query) {
      users = users.filter(u =>
        (u.login || '').toLowerCase().includes(query) ||
        (u.name || '').toLowerCase().includes(query) ||
        (u.bio || '').toLowerCase().includes(query)
      );
    }

    sendJSON(res, 200, {
      repos,
      users,
      orgs: db.orgs || []
    });
    return true;
  }

  return false;
}

module.exports = { handle };
