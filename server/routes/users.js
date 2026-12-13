const defaultStore = require('../store');
const { pushNotification } = require('../lib/notify');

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

    // Real 364-day contribution aggregation from commits, issues, PRs, and discussions
    const days = new Array(364).fill(0);
    const todayUtc = new Date();
    todayUtc.setUTCHours(0, 0, 0, 0);
    const todayMs = todayUtc.getTime();
    const recordDate = (iso) => {
      if (!iso) return;
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return;
      d.setUTCHours(0, 0, 0, 0);
      const diffDays = Math.floor((todayMs - d.getTime()) / 86400000);
      if (diffDays >= 0 && diffDays < 364) {
        days[363 - diffDays] += 1;
      }
    };
    const uname = user.login.toLowerCase();
    for (const r of (db.repos || [])) {
      for (const c of (r.commits || [])) {
        if ((c.author || '').toLowerCase() === uname) recordDate(c.date);
      }
    }
    for (const iss of (db.issues || [])) {
      if ((iss.author || '').toLowerCase() === uname) recordDate(iss.createdAt);
      for (const c of (iss.comments || [])) {
        if ((c.author || '').toLowerCase() === uname) recordDate(c.createdAt);
      }
    }
    for (const pr of (db.pulls || [])) {
      if ((pr.author || '').toLowerCase() === uname) recordDate(pr.createdAt);
      if ((pr.mergedBy || '').toLowerCase() === uname) recordDate(pr.mergedAt);
    }
    for (const d of (db.discussions || [])) {
      if ((d.author || '').toLowerCase() === uname) recordDate(d.createdAt);
    }
    const totalContributions = days.reduce((a, b) => a + b, 0);

    sendJSON(res, 200, {
      ...user,
      repos,
      starredRepos,
      orgs,
      isFollowing: Boolean(db.currentUser && Array.isArray(user.followerLogins) && user.followerLogins.includes(db.currentUser)),
      contributions: { total: totalContributions, days }
    });
    return true;
  }

  // POST /api/users/:login/follow
  if (method === 'POST' && segs[0] === 'users' && segs.length === 3 && segs[2] === 'follow') {
    const login = decodeURIComponent(segs[1]);
    const db = loadDB();
    const target = (db.users || []).find(u => u.login.toLowerCase() === login.toLowerCase());
    if (!target) {
      sendJSON(res, 404, { error: 'User not found' });
      return true;
    }
    const actorLogin = db.currentUser || 'utkarsh';
    const actorUser = (db.users || []).find(u => u.login.toLowerCase() === actorLogin.toLowerCase());
    if (!Array.isArray(target.followerLogins)) target.followerLogins = [];
    const idx = target.followerLogins.findIndex(x => x.toLowerCase() === actorLogin.toLowerCase());
    let following;
    if (idx >= 0) {
      target.followerLogins.splice(idx, 1);
      target.followers = Math.max(0, (target.followers || 1) - 1);
      if (actorUser) actorUser.following = Math.max(0, (actorUser.following || 1) - 1);
      following = false;
    } else {
      target.followerLogins.push(actorLogin);
      target.followers = (target.followers || 0) + 1;
      if (actorUser) actorUser.following = (actorUser.following || 0) + 1;
      following = true;
      pushNotification(db, {
        repoFullName: `@${target.login}`,
        title: `${actorLogin} started following you`,
        reason: 'follow',
        target: `#/${actorLogin}`,
        actor: actorLogin,
        recipients: [target.login]
      });
    }
    saveDB(db);
    sendJSON(res, 200, { following, followers: target.followers });
    return true;
  }

  // PUT /api/me/pinned -> Update current user's pinned repository names
  if (method === 'PUT' && segs[0] === 'me' && segs[1] === 'pinned') {
    const body = await readBody(req);
    const pinned = Array.isArray(body.pinned) ? body.pinned.slice(0, 6).map(String) : [];
    const db = loadDB();
    const user = (db.users || []).find(u => u.login.toLowerCase() === (db.currentUser || '').toLowerCase());
    if (!user) {
      sendJSON(res, 404, { error: 'User not found' });
      return true;
    }
    user.pinned = pinned;
    saveDB(db);
    sendJSON(res, 200, { pinned: user.pinned });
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
      files: Array.isArray(body.files)
        ? body.files.map(f => ({ filename: String(f.filename || filename), content: String(f.content ?? '') }))
        : [{ filename, content: String(content) }],
      visibility: body.visibility === 'secret' ? 'secret' : 'public',
      stars: 0,
      starredBy: [],
      createdAt: new Date().toISOString()
    };

    db.gists.unshift(newGist);
    saveDB(db);
    sendJSON(res, 201, newGist);
    return true;
  }

  // POST /api/gists/:id/star, PATCH /api/gists/:id, DELETE /api/gists/:id
  if (segs[0] === 'gists' && segs.length === 3 && segs[2] === 'star' && method === 'POST') {
    const db = loadDB();
    const gist = (db.gists || []).find(g => g.id === decodeURIComponent(segs[1]));
    if (!gist) { sendJSON(res, 404, { error: 'Gist not found' }); return true; }
    const actor = db.currentUser || 'utkarsh';
    gist.starredBy = Array.isArray(gist.starredBy) ? gist.starredBy : [];
    const idx = gist.starredBy.indexOf(actor);
    if (idx >= 0) {
      gist.starredBy.splice(idx, 1);
      gist.stars = Math.max(0, (gist.stars || 1) - 1);
    } else {
      gist.starredBy.push(actor);
      gist.stars = (gist.stars || 0) + 1;
    }
    saveDB(db);
    sendJSON(res, 200, { starred: idx < 0, stars: gist.stars });
    return true;
  }

  if (segs[0] === 'gists' && segs.length === 2 && (method === 'PATCH' || method === 'DELETE')) {
    const db = loadDB();
    const idx = (db.gists || []).findIndex(g => g.id === decodeURIComponent(segs[1]));
    if (idx === -1) { sendJSON(res, 404, { error: 'Gist not found' }); return true; }
    const gist = db.gists[idx];
    if (db.currentUser && gist.owner.toLowerCase() !== db.currentUser.toLowerCase()) {
      sendJSON(res, 403, { error: 'Forbidden: only the gist owner can modify it' });
      return true;
    }
    if (method === 'DELETE') {
      db.gists.splice(idx, 1);
      saveDB(db);
      sendJSON(res, 200, { deleted: true });
      return true;
    }
    const body = await readBody(req);
    if (typeof body.description === 'string') gist.description = body.description.trim();
    if (typeof body.filename === 'string' && body.filename.trim()) gist.filename = body.filename.trim();
    if (typeof body.content === 'string') {
      gist.content = body.content;
      gist.files = [{ filename: gist.filename, content: body.content }];
    }
    if (Array.isArray(body.files) && body.files.length > 0) {
      gist.files = body.files.map(f => ({ filename: String(f.filename || 'file.txt'), content: String(f.content ?? '') }));
      gist.filename = gist.files[0].filename;
      gist.content = gist.files[0].content;
    }
    saveDB(db);
    sendJSON(res, 200, gist);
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
