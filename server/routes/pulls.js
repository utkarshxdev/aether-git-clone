const crypto = require('crypto');
const defaultStore = require('../store');

function findRepo(db, owner, name) {
  const full = `${owner}/${name}`.toLowerCase();
  return (db.repos || []).find(
    (r) =>
      (r.fullName && r.fullName.toLowerCase() === full) ||
      (`${r.owner}/${r.name}`.toLowerCase() === full)
  );
}

function findPull(db, repoFullName, numStr) {
  const num = Number(numStr);
  if (!Number.isInteger(num) || num <= 0) return null;
  return (db.pulls || []).find(
    (p) => p.repo === repoFullName && Number(p.number) === num
  );
}

function countDiffStats(filesChanged) {
  let additions = 0;
  let deletions = 0;
  for (const file of filesChanged) {
    if (!file || typeof file.patch !== 'string') continue;
    const lines = file.patch.split('\n');
    for (const line of lines) {
      if (line.startsWith('+') && !line.startsWith('+++')) additions += 1;
      else if (line.startsWith('-') && !line.startsWith('---')) deletions += 1;
    }
  }
  return { additions, deletions };
}

function nextIssueOrPullNumber(db, repoFullName) {
  const issueNums = (db.issues || [])
    .filter((i) => i.repo === repoFullName)
    .map((i) => Number(i.number) || 0);
  const pullNums = (db.pulls || [])
    .filter((p) => p.repo === repoFullName)
    .map((p) => Number(p.number) || 0);
  return Math.max(0, ...issueNums, ...pullNums) + 1;
}

async function handle(req, res, url, parts, store) {
  const { loadDB, saveDB, sendJSON, readBody, id } = store || defaultStore;

  let parsedUrl = null;
  if (url && typeof url === 'object' && url.searchParams) {
    parsedUrl = url;
  } else if (typeof url === 'string') {
    parsedUrl = new URL(url, 'http://localhost');
  } else if (req && req.url) {
    parsedUrl = new URL(req.url, 'http://localhost');
  }

  const segs =
    Array.isArray(parts) && parts.length
      ? parts
      : parsedUrl
        ? parsedUrl.pathname.split('/').filter(Boolean)
        : [];

  if (segs[0] !== 'api' || segs[1] !== 'repos' || segs[4] !== 'pulls') {
    return false;
  }

  const method = (req.method || 'GET').toUpperCase();
  const owner = decodeURIComponent(segs[2] || '');
  const repoName = decodeURIComponent(segs[3] || '');

  try {
    const db = loadDB();
    const repoObj = findRepo(db, owner, repoName);
    if (!repoObj) {
      sendJSON(res, 404, { error: 'Repository not found' });
      return true;
    }

    // GET /api/repos/:owner/:repo/pulls (?state=)
    if (segs.length === 5 && method === 'GET') {
      const state = parsedUrl ? parsedUrl.searchParams.get('state') : null;
      let pulls = (db.pulls || []).filter((p) => p.repo === repoObj.fullName);
      if (state && state !== 'all') {
        pulls = pulls.filter((p) => p.state === state);
      }
      pulls = pulls.slice().sort((a, b) => (Number(b.number) || 0) - (Number(a.number) || 0));
      sendJSON(res, 200, pulls);
      return true;
    }

    // POST /api/repos/:owner/:repo/pulls
    if (segs.length === 5 && method === 'POST') {
      const body = await readBody(req);
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      if (!title) {
        sendJSON(res, 400, { error: 'Pull request title is required' });
        return true;
      }

      const now = new Date().toISOString();
      const head =
        typeof body.head === 'string' && body.head.trim()
          ? body.head.trim()
          : 'patch-1';
      const base =
        typeof body.base === 'string' && body.base.trim()
          ? body.base.trim()
          : repoObj.defaultBranch || 'main';
      const author =
        typeof body.author === 'string' && body.author.trim()
          ? body.author.trim()
          : db.currentUser || 'utkarsh';
      const filesChanged = Array.isArray(body.filesChanged)
        ? body.filesChanged
            .filter((f) => f && typeof f.path === 'string')
            .map((f) => ({
              path: f.path,
              patch: typeof f.patch === 'string' ? f.patch : ''
            }))
        : [];

      const computed = countDiffStats(filesChanged);
      const additions =
        typeof body.additions === 'number' && Number.isFinite(body.additions)
          ? body.additions
          : computed.additions;
      const deletions =
        typeof body.deletions === 'number' && Number.isFinite(body.deletions)
          ? body.deletions
          : computed.deletions;

      const pr = {
        id: id('pr'),
        number: nextIssueOrPullNumber(db, repoObj.fullName),
        repo: repoObj.fullName,
        title,
        body: typeof body.body === 'string' ? body.body : '',
        author,
        state: 'open',
        head,
        base,
        additions,
        deletions,
        filesChanged,
        comments: [],
        createdAt: now,
        updatedAt: now
      };

      if (!Array.isArray(db.pulls)) db.pulls = [];
      db.pulls.push(pr);
      saveDB(db);
      sendJSON(res, 201, pr);
      return true;
    }

    // GET /api/repos/:owner/:repo/pulls/:num
    if (segs.length === 6 && method === 'GET') {
      const pr = findPull(db, repoObj.fullName, segs[5]);
      if (!pr) {
        sendJSON(res, 404, { error: 'Pull request not found' });
        return true;
      }
      sendJSON(res, 200, pr);
      return true;
    }

    // PATCH /api/repos/:owner/:repo/pulls/:num
    if (segs.length === 6 && method === 'PATCH') {
      const pr = findPull(db, repoObj.fullName, segs[5]);
      if (!pr) {
        sendJSON(res, 404, { error: 'Pull request not found' });
        return true;
      }
      const body = await readBody(req);
      if (typeof body.title === 'string' && body.title.trim()) {
        pr.title = body.title.trim();
      }
      if (typeof body.body === 'string') {
        pr.body = body.body;
      }
      if (body.state === 'open' || body.state === 'closed') {
        if (pr.state === 'merged') {
          sendJSON(res, 400, { error: 'Merged pull request cannot change state' });
          return true;
        }
        pr.state = body.state;
      }
      pr.updatedAt = new Date().toISOString();
      saveDB(db);
      sendJSON(res, 200, pr);
      return true;
    }

    // POST /api/repos/:owner/:repo/pulls/:num/merge
    if (segs.length === 7 && segs[6] === 'merge' && method === 'POST') {
      const pr = findPull(db, repoObj.fullName, segs[5]);
      if (!pr) {
        sendJSON(res, 404, { error: 'Pull request not found' });
        return true;
      }
      if (pr.state === 'merged') {
        sendJSON(res, 400, { error: 'Pull request is already merged' });
        return true;
      }
      if (pr.state === 'closed') {
        sendJSON(res, 400, { error: 'Closed pull request cannot be merged' });
        return true;
      }

      const body = await readBody(req);
      const now = new Date().toISOString();
      const author =
        typeof body.author === 'string' && body.author.trim()
          ? body.author.trim()
          : db.currentUser || pr.author || 'utkarsh';
      const sha = crypto.randomBytes(4).toString('hex').slice(0, 7);
      const message =
        typeof body.message === 'string' && body.message.trim()
          ? body.message.trim()
          : `Merge pull request #${pr.number} from ${pr.author || repoObj.owner}/${pr.head}`;

      const commit = {
        sha,
        message,
        author,
        date: now
      };

      if (!Array.isArray(repoObj.commits)) repoObj.commits = [];
      repoObj.commits.unshift(commit);
      repoObj.updatedAt = now;

      pr.state = 'merged';
      pr.mergedAt = now;
      pr.mergedBy = author;
      pr.mergeCommitSha = sha;
      pr.updatedAt = now;

      saveDB(db);
      sendJSON(res, 200, pr);
      return true;
    }

    // POST /api/repos/:owner/:repo/pulls/:num/comments
    if (segs.length === 7 && segs[6] === 'comments' && method === 'POST') {
      const pr = findPull(db, repoObj.fullName, segs[5]);
      if (!pr) {
        sendJSON(res, 404, { error: 'Pull request not found' });
        return true;
      }

      const body = await readBody(req);
      const text = typeof body.body === 'string' ? body.body.trim() : '';
      if (!text) {
        sendJSON(res, 400, { error: 'Comment body is required' });
        return true;
      }

      const now = new Date().toISOString();
      const comment = {
        id: id('pc'),
        author:
          typeof body.author === 'string' && body.author.trim()
            ? body.author.trim()
            : db.currentUser || 'utkarsh',
        body: text,
        createdAt: now
      };

      if (!Array.isArray(pr.comments)) pr.comments = [];
      pr.comments.push(comment);
      pr.updatedAt = now;

      saveDB(db);
      sendJSON(res, 201, comment);
      return true;
    }

    sendJSON(res, 404, { error: 'Pull request route not found' });
    return true;
  } catch (err) {
    sendJSON(res, err.statusCode || 500, {
      error: err && err.message ? err.message : 'Internal server error'
    });
    return true;
  }
}

module.exports = { handle };
