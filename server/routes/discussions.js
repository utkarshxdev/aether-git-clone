const defaultStore = require('../store');

function getQueryParam(url, key) {
  if (!url) return '';
  if (typeof url === 'string') {
    try {
      return new URL(url, 'http://localhost').searchParams.get(key) || '';
    } catch {
      return '';
    }
  }
  if (url.searchParams && typeof url.searchParams.get === 'function') {
    return url.searchParams.get(key) || '';
  }
  if (url.query && url.query[key] != null) {
    return String(url.query[key]);
  }
  return '';
}

function getSegments(url, parts) {
  if (Array.isArray(parts) && parts.length > 0) return parts;
  const pathname = typeof url === 'string'
    ? new URL(url, 'http://localhost').pathname
    : (url && url.pathname) || '';
  return pathname.split('/').filter(Boolean);
}

function findRepo(db, owner, repoName) {
  const fullName = `${owner}/${repoName}`.toLowerCase();
  return (db.repos || []).find(
    (r) =>
      (r.fullName && r.fullName.toLowerCase() === fullName) ||
      (r.owner &&
        r.name &&
        r.owner.toLowerCase() === owner.toLowerCase() &&
        r.name.toLowerCase() === repoName.toLowerCase())
  );
}

async function handle(req, res, url, parts, store) {
  const segs = getSegments(url, parts);
  if (segs[0] !== 'api' || segs[1] !== 'repos' || segs[4] !== 'discussions') {
    return false;
  }

  const owner = decodeURIComponent(segs[2] || '');
  const repoName = decodeURIComponent(segs[3] || '');
  if (!owner || !repoName) {
    return false;
  }

  const { loadDB, saveDB, sendJSON, readBody, id } = store || defaultStore;
  const method = (req.method || 'GET').toUpperCase();
  const db = loadDB();
  if (!Array.isArray(db.discussions)) db.discussions = [];

  const repo = findRepo(db, owner, repoName);
  if (!repo) {
    sendJSON(res, 404, { error: 'Repository not found' });
    return true;
  }

  const repoFullName = repo.fullName || `${owner}/${repoName}`;

  if (segs.length === 5) {
    if (method === 'GET') {
      const category = getQueryParam(url, 'category').trim();
      const query = getQueryParam(url, 'q').trim().toLowerCase();
      const sort = getQueryParam(url, 'sort').trim().toLowerCase();

      let list = db.discussions.filter(
        (d) => d.repo && d.repo.toLowerCase() === repoFullName.toLowerCase()
      );

      if (category && category.toLowerCase() !== 'all') {
        list = list.filter(
          (d) => (d.category || '').toLowerCase() === category.toLowerCase()
        );
      }

      if (query) {
        list = list.filter((d) => {
          const haystack = `${d.title || ''} ${d.body || ''} ${d.author || ''} ${d.category || ''}`.toLowerCase();
          return haystack.includes(query);
        });
      }

      list = list.slice().sort((a, b) => {
        if (sort === 'top' || sort === 'upvotes') {
          return (b.upvotes || 0) - (a.upvotes || 0);
        }
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });

      sendJSON(res, 200, list);
      return true;
    }

    if (method === 'POST') {
      const body = await readBody(req);
      const title = String(body.title || '').trim();
      if (!title) {
        sendJSON(res, 400, { error: 'Discussion title is required' });
        return true;
      }

      const now = new Date().toISOString();
      const author = String(body.author || db.currentUser || 'utkarsh').trim() || 'utkarsh';
      const category = String(body.category || 'General').trim() || 'General';
      const text = String(body.body || '').trim();

      const discussion = {
        id: id('disc'),
        repo: repoFullName,
        category,
        title,
        author,
        body: text,
        upvotes: 0,
        upvotedBy: [],
        replies: [],
        createdAt: now,
        updatedAt: now
      };

      db.discussions.unshift(discussion);
      saveDB(db);
      sendJSON(res, 201, discussion);
      return true;
    }

    sendJSON(res, 405, { error: 'Method not allowed' });
    return true;
  }

  if (segs.length === 7 && (segs[6] === 'replies' || segs[6] === 'upvote')) {
    if (method !== 'POST') {
      sendJSON(res, 405, { error: 'Method not allowed' });
      return true;
    }

    const discId = decodeURIComponent(segs[5] || '');
    const discussion = db.discussions.find(
      (d) =>
        d.id === discId &&
        d.repo &&
        d.repo.toLowerCase() === repoFullName.toLowerCase()
    );

    if (!discussion) {
      sendJSON(res, 404, { error: 'Discussion not found' });
      return true;
    }

    if (segs[6] === 'replies') {
      const body = await readBody(req);
      const text = String(body.body || '').trim();
      if (!text) {
        sendJSON(res, 400, { error: 'Reply body is required' });
        return true;
      }

      const now = new Date().toISOString();
      const author = String(body.author || db.currentUser || 'utkarsh').trim() || 'utkarsh';
      const reply = {
        id: id('dr'),
        author,
        body: text,
        createdAt: now
      };

      if (!Array.isArray(discussion.replies)) discussion.replies = [];
      discussion.replies.push(reply);
      discussion.updatedAt = now;
      saveDB(db);
      sendJSON(res, 201, { ...reply, reply, discussion });
      return true;
    }

    if (segs[6] === 'upvote') {
      const body = await readBody(req);
      const user = String((body && body.author) || db.currentUser || 'utkarsh').trim() || 'utkarsh';
      if (!Array.isArray(discussion.upvotedBy)) discussion.upvotedBy = [];

      const existingIdx = discussion.upvotedBy.indexOf(user);
      if (existingIdx >= 0) {
        discussion.upvotedBy.splice(existingIdx, 1);
        discussion.upvotes = Math.max(0, (discussion.upvotes || 0) - 1);
      } else {
        discussion.upvotedBy.push(user);
        discussion.upvotes = (discussion.upvotes || 0) + 1;
      }

      discussion.updatedAt = new Date().toISOString();
      saveDB(db);
      sendJSON(res, 200, discussion);
      return true;
    }
  }

  sendJSON(res, 404, { error: 'Discussion endpoint not found' });
  return true;
}

module.exports = { handle };
