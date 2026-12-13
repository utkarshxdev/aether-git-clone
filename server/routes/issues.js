const defaultStore = require('../store');
const { pushNotification } = require('../lib/notify');

const LABEL_COLORS = {
  bug: '#d73a4a',
  enhancement: '#a2eeef',
  documentation: '#0075ca',
  rtl: '#b2b7f8',
  question: '#d876e3',
  'help wanted': '#008672',
  'good first issue': '#7057ff',
  duplicate: '#cfd3d7',
  invalid: '#e4e669',
  wontfix: '#8b949e'
};

function normalizeLabels(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  const result = [];
  for (const item of input) {
    const rawName = typeof item === 'string' ? item : item && item.name;
    const name = typeof rawName === 'string' ? rawName.trim() : '';
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    const rawColor = typeof item === 'object' && item && typeof item.color === 'string'
      ? item.color.trim()
      : '';
    const color = rawColor || LABEL_COLORS[key] || '#58a6ff';
    result.push({ name, color });
  }
  return result;
}

function findRepo(db, owner, repoName) {
  const full = `${owner}/${repoName}`.toLowerCase();
  return (db.repos || []).find(
    r =>
      (r.fullName && r.fullName.toLowerCase() === full) ||
      (r.owner && r.name && r.owner.toLowerCase() === owner.toLowerCase() && r.name.toLowerCase() === repoName.toLowerCase())
  );
}

function nextIssueNumber(db, canonicalRepo) {
  const target = canonicalRepo.toLowerCase();
  const issueNums = (db.issues || [])
    .filter(i => i.repo && i.repo.toLowerCase() === target)
    .map(i => Number(i.number) || 0);
  const pullNums = (db.pulls || [])
    .filter(p => p.repo && p.repo.toLowerCase() === target)
    .map(p => Number(p.number) || 0);
  return Math.max(0, ...issueNums, ...pullNums) + 1;
}

function findIssue(db, canonicalRepo, num) {
  const target = canonicalRepo.toLowerCase();
  return (db.issues || []).find(
    i => i.repo && i.repo.toLowerCase() === target && Number(i.number) === num
  );
}

function parseRequestUrl(req, url, parts) {
  const parsedUrl = url && typeof url === 'object' && url.pathname !== undefined
    ? url
    : new URL(typeof url === 'string' ? url : req.url, 'http://localhost');
  const segments = Array.isArray(parts)
    ? parts
    : parsedUrl.pathname.split('/').filter(Boolean);
  const searchParams = parsedUrl.searchParams || new URL(req.url, 'http://localhost').searchParams;
  return { segments, searchParams };
}

async function handle(req, res, url, parts, store) {
  const { loadDB, saveDB, sendJSON, readBody, id } = store || defaultStore;
  const { segments, searchParams } = parseRequestUrl(req, url, parts);

  if (
    segments.length < 5 ||
    segments[0] !== 'api' ||
    segments[1] !== 'repos' ||
    segments[4] !== 'issues'
  ) {
    return false;
  }

  const isCollection = segments.length === 5;
  const isSingle = segments.length === 6;
  const isComments = segments.length === 7 && segments[6] === 'comments';
  if (!isCollection && !isSingle && !isComments) {
    return false;
  }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return true;
  }

  const owner = decodeURIComponent(segments[2]);
  const repoName = decodeURIComponent(segments[3]);
  const db = loadDB();
  if (!Array.isArray(db.issues)) db.issues = [];

  const repo = findRepo(db, owner, repoName);
  if (!repo) {
    sendJSON(res, 404, { error: 'Repository not found' });
    return true;
  }
  const canonicalRepo = repo.fullName || `${repo.owner}/${repo.name}`;

  if (isCollection) {
    if (req.method === 'GET') {
      const state = (searchParams.get('state') || 'open').toLowerCase();
      if (!['open', 'closed', 'all'].includes(state)) {
        sendJSON(res, 400, { error: 'Invalid state parameter. Expected open, closed, or all.' });
        return true;
      }

      const labelFilter = (searchParams.get('label') || '').trim().toLowerCase();
      const queryFilter = (searchParams.get('q') || '').trim().toLowerCase();

      const items = db.issues
        .filter(i => i.repo && i.repo.toLowerCase() === canonicalRepo.toLowerCase())
        .filter(i => state === 'all' || i.state === state)
        .filter(i => !labelFilter || (i.labels || []).some(l => l.name && l.name.toLowerCase() === labelFilter))
        .filter(i => !queryFilter || (
          (i.title && i.title.toLowerCase().includes(queryFilter)) ||
          (i.body && i.body.toLowerCase().includes(queryFilter)) ||
          (i.author && i.author.toLowerCase().includes(queryFilter))
        ))
        .sort((a, b) => (Number(b.number) || 0) - (Number(a.number) || 0));

      sendJSON(res, 200, items);
      return true;
    }

    if (req.method === 'POST') {
      const body = await readBody(req);
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      if (!title) {
        sendJSON(res, 400, { error: 'Issue title is required' });
        return true;
      }

      const now = new Date().toISOString();
      const issue = {
        id: id('iss'),
        number: nextIssueNumber(db, canonicalRepo),
        repo: canonicalRepo,
        title,
        body: typeof body.body === 'string' ? body.body : '',
        author: (typeof body.author === 'string' && body.author.trim()) || db.currentUser || 'utkarsh',
        state: 'open',
        labels: normalizeLabels(body.labels),
        comments: [],
        createdAt: now,
        updatedAt: now
      };

      db.issues.push(issue);
      pushNotification(db, {
        repoFullName: canonicalRepo,
        title: `Issue #${issue.number}: ${issue.title}`,
        reason: 'author',
        target: `#/${repo.owner}/${repo.name}/issues/${issue.number}`,
        actor: issue.author,
        recipients: [repo.owner, ...(repo.watchedBy || [])]
      });
      saveDB(db);
      sendJSON(res, 201, issue);
      return true;
    }

    sendJSON(res, 405, { error: 'Method not allowed' });
    return true;
  }

  const num = Number(segments[5]);
  if (!Number.isInteger(num) || num <= 0) {
    sendJSON(res, 400, { error: 'Invalid issue number' });
    return true;
  }

  const issue = findIssue(db, canonicalRepo, num);
  if (!issue) {
    sendJSON(res, 404, { error: 'Issue not found' });
    return true;
  }

  if (isSingle) {
    if (req.method === 'GET') {
      sendJSON(res, 200, issue);
      return true;
    }

    if (req.method === 'PATCH') {
      const body = await readBody(req);

      if (body.state !== undefined) {
        const nextState = String(body.state).toLowerCase();
        if (nextState !== 'open' && nextState !== 'closed') {
          sendJSON(res, 400, { error: 'State must be open or closed' });
          return true;
        }
        issue.state = nextState;
      }

      if (body.title !== undefined) {
        const nextTitle = typeof body.title === 'string' ? body.title.trim() : '';
        if (!nextTitle) {
          sendJSON(res, 400, { error: 'Issue title cannot be empty' });
          return true;
        }
        issue.title = nextTitle;
      }

      if (body.body !== undefined) {
        issue.body = typeof body.body === 'string' ? body.body : String(body.body || '');
      }

      if (body.labels !== undefined) {
        if (!Array.isArray(body.labels)) {
          sendJSON(res, 400, { error: 'Labels must be an array' });
          return true;
        }
        issue.labels = normalizeLabels(body.labels);
      }

      issue.updatedAt = new Date().toISOString();
      saveDB(db);
      sendJSON(res, 200, issue);
      return true;
    }

    sendJSON(res, 405, { error: 'Method not allowed' });
    return true;
  }

  if (isComments) {
    if (req.method === 'POST') {
      const body = await readBody(req);
      const commentBody = typeof body.body === 'string' ? body.body.trim() : '';
      if (!commentBody) {
        sendJSON(res, 400, { error: 'Comment body is required' });
        return true;
      }

      const now = new Date().toISOString();
      const comment = {
        id: id('c'),
        author: (typeof body.author === 'string' && body.author.trim()) || db.currentUser || 'utkarsh',
        body: commentBody,
        createdAt: now
      };

      if (!Array.isArray(issue.comments)) issue.comments = [];
      issue.comments.push(comment);
      issue.updatedAt = now;
      saveDB(db);
      sendJSON(res, 201, comment);
      return true;
    }

    sendJSON(res, 405, { error: 'Method not allowed' });
    return true;
  }

  return false;
}

module.exports = { handle };
