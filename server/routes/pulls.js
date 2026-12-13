const crypto = require('crypto');
const defaultStore = require('../store');
const gitEngine = require('../lib/gitEngine');
const { triggerRepoWebhooks } = require('../lib/webhookEngine');
const { pushNotification } = require('../lib/notify');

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
  return (db.pulls || []).find((p) => p.repo === repoFullName && Number(p.number) === num);
}

function countDiffStats(filesChanged) {
  let additions = 0;
  let deletions = 0;
  for (const file of filesChanged) {
    if (!file || typeof file.patch !== 'string') continue;
    for (const line of file.patch.split('\n')) {
      if (line.startsWith('+') && !line.startsWith('+++')) additions += 1;
      else if (line.startsWith('-') && !line.startsWith('---')) deletions += 1;
    }
  }
  return { additions, deletions };
}

function nextIssueOrPullNumber(db, repoFullName) {
  const issueNums = (db.issues || []).filter((i) => i.repo === repoFullName).map((i) => Number(i.number) || 0);
  const pullNums = (db.pulls || []).filter((p) => p.repo === repoFullName).map((p) => Number(p.number) || 0);
  return Math.max(0, ...issueNums, ...pullNums) + 1;
}

async function handle(req, res, url, parts, store) {
  const { loadDB, saveDB, sendJSON, readBody, id } = store || defaultStore;
  const parsedUrl = url && url.searchParams ? url : new URL(req.url || '/', 'http://localhost');
  const segs = Array.isArray(parts) && parts.length ? parts : parsedUrl.pathname.split('/').filter(Boolean);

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
    gitEngine.ensureBranchTrees(repoObj);

    if (segs.length === 5 && method === 'GET') {
      const state = parsedUrl.searchParams.get('state');
      let pulls = (db.pulls || []).filter((p) => p.repo === repoObj.fullName);
      if (state && state !== 'all') pulls = pulls.filter((p) => p.state === state);
      pulls = pulls.slice().sort((a, b) => (Number(b.number) || 0) - (Number(a.number) || 0));
      sendJSON(res, 200, pulls);
      return true;
    }

    if (segs.length === 5 && method === 'POST') {
      const body = await readBody(req);
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      if (!title) {
        sendJSON(res, 400, { error: 'Pull request title is required' });
        return true;
      }

      const now = new Date().toISOString();
      const head = (typeof body.head === 'string' && body.head.trim()) || 'patch-1';
      const base = (typeof body.base === 'string' && body.base.trim()) || repoObj.defaultBranch || 'main';
      const author = (typeof body.author === 'string' && body.author.trim()) || db.currentUser || repoObj.owner;

      let filesChanged;
      let additions = 0;
      let deletions = 0;

      if (Array.isArray(body.filesChanged) && body.filesChanged.length > 0) {
        filesChanged = body.filesChanged
          .filter((f) => f && typeof f.path === 'string')
          .map((f) => ({ path: f.path, patch: typeof f.patch === 'string' ? f.patch : '' }));
        const c = countDiffStats(filesChanged);
        additions = typeof body.additions === 'number' ? body.additions : c.additions;
        deletions = typeof body.deletions === 'number' ? body.deletions : c.deletions;
      } else {
        // Compute real branch diff between base and head!
        const diff = gitEngine.compareBranches(repoObj, base, head);
        filesChanged = diff.filesChanged;
        additions = diff.additions;
        deletions = diff.deletions;
      }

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
        reviews: [],
        createdAt: now,
        updatedAt: now
      };

      if (!Array.isArray(db.pulls)) db.pulls = [];
      db.pulls.push(pr);
      await triggerRepoWebhooks(repoObj, 'pull_request', { action: 'opened', pull_request: pr, repository: { full_name: repoObj.fullName } });
      pushNotification(db, {
        repoFullName: repoObj.fullName,
        title: `PR #${pr.number}: ${pr.title}`,
        reason: 'pull_request',
        target: `#/${repoObj.owner}/${repoObj.name}/pull/${pr.number}`,
        actor: author,
        recipients: [repoObj.owner, ...(repoObj.watchedBy || [])]
      });
      saveDB(db);
      sendJSON(res, 201, pr);
      return true;
    }

    if (segs.length === 6 && method === 'GET') {
      const pr = findPull(db, repoObj.fullName, segs[5]);
      if (!pr) {
        sendJSON(res, 404, { error: 'Pull request not found' });
        return true;
      }
      // Refresh live diff if branches exist and PR is still open
      if (pr.state === 'open' && repoObj.branchTrees && repoObj.branchTrees[pr.head] && repoObj.branchTrees[pr.base]) {
        const liveDiff = gitEngine.compareBranches(repoObj, pr.base, pr.head);
        if (liveDiff.filesChanged.length > 0) {
          pr.filesChanged = liveDiff.filesChanged;
          pr.additions = liveDiff.additions;
          pr.deletions = liveDiff.deletions;
        }
      }
      sendJSON(res, 200, pr);
      return true;
    }

    if (segs.length === 6 && method === 'PATCH') {
      const pr = findPull(db, repoObj.fullName, segs[5]);
      if (!pr) {
        sendJSON(res, 404, { error: 'Pull request not found' });
        return true;
      }
      const body = await readBody(req);
      if (typeof body.title === 'string' && body.title.trim()) pr.title = body.title.trim();
      if (typeof body.body === 'string') pr.body = body.body;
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

    // POST /api/repos/:owner/:repo/pulls/:num/merge -> Real 3-way merge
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

      const baseBranch = pr.base || 'main';
      const protection = repoObj.branchProtection && repoObj.branchProtection[baseBranch];
      if (protection && protection.requireReview) {
        const approved = (pr.reviews || []).some(r => r.state === 'APPROVED');
        if (!approved) {
          sendJSON(res, 409, {
            error: `Protected branch "${baseBranch}": at least 1 approving review is required before merging.`
          });
          return true;
        }
      }

      const mergeResult = gitEngine.threeWayMerge(repoObj, baseBranch, pr.head);
      if (!mergeResult.ok) {
        sendJSON(res, 409, {
          error: `Merge conflict in ${mergeResult.conflicts.map(c => c.path).join(', ')}`,
          conflicts: mergeResult.conflicts
        });
        return true;
      }

      const body = await readBody(req);
      const mergeMethod = ['merge', 'squash', 'rebase'].includes(body.method) ? body.method : 'merge';
      const now = new Date().toISOString();
      const author = (typeof body.author === 'string' && body.author.trim()) || db.currentUser || pr.author || 'utkarsh';
      const sha = crypto.randomBytes(4).toString('hex').slice(0, 7);
      const defaultMsg = mergeMethod === 'squash'
        ? `${pr.title} (#${pr.number})`
        : mergeMethod === 'rebase'
          ? `Rebase #${pr.number}: ${pr.title}`
          : `Merge pull request #${pr.number} from ${pr.author || repoObj.owner}/${pr.head}`;
      const message = (typeof body.message === 'string' && body.message.trim()) || defaultMsg;

      const commit = { sha, message, author, branch: baseBranch, date: now };
      if (!Array.isArray(repoObj.commits)) repoObj.commits = [];
      repoObj.commits.unshift(commit);
      repoObj.updatedAt = now;

      pr.state = 'merged';
      pr.mergeMethod = mergeMethod;
      pr.mergedAt = now;
      pr.mergedBy = author;
      pr.mergeCommitSha = sha;
      pr.updatedAt = now;

      await triggerRepoWebhooks(repoObj, 'pull_request', { action: 'merged', pull_request: pr, repository: { full_name: repoObj.fullName } });
      pushNotification(db, {
        repoFullName: repoObj.fullName,
        title: `${author} merged PR #${pr.number}: ${pr.title}`,
        reason: 'pull_request_merge',
        target: `#/${repoObj.owner}/${repoObj.name}/pull/${pr.number}`,
        actor: author,
        recipients: [repoObj.owner, pr.author, ...(repoObj.watchedBy || [])]
      });
      saveDB(db);
      sendJSON(res, 200, pr);
      return true;
    }

    // GET /api/repos/:owner/:repo/pulls/:num/patch -> Unified diff patch
    if (segs.length === 7 && segs[6] === 'patch' && method === 'GET') {
      const pr = findPull(db, repoObj.fullName, segs[5]);
      if (!pr) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Pull request not found');
        return true;
      }
      const files = (pr.filesChanged || []).map(f =>
        `diff --git a/${f.path} b/${f.path}\n--- a/${f.path}\n+++ b/${f.path}\n${f.patch || ''}`
      ).join('\n\n');
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(files || 'No diff changes\n');
      return true;
    }

    // POST /api/repos/:owner/:repo/pulls/:num/reviews
    if (segs.length === 7 && segs[6] === 'reviews' && method === 'POST') {
      const pr = findPull(db, repoObj.fullName, segs[5]);
      if (!pr) {
        sendJSON(res, 404, { error: 'Pull request not found' });
        return true;
      }
      const body = await readBody(req);
      const state = ['APPROVED', 'CHANGES_REQUESTED', 'COMMENTED'].includes(String(body.state || '').toUpperCase())
        ? String(body.state).toUpperCase()
        : 'COMMENTED';
      const now = new Date().toISOString();
      const author = db.currentUser || body.author || 'utkarsh';
      const review = {
        id: id('rev'),
        author,
        state,
        body: typeof body.body === 'string' ? body.body.trim() : '',
        path: typeof body.path === 'string' ? body.path : null,
        line: typeof body.line === 'number' ? body.line : null,
        createdAt: now
      };
      if (!Array.isArray(pr.reviews)) pr.reviews = [];
      pr.reviews.push(review);
      pr.updatedAt = now;
      pushNotification(db, {
        repoFullName: repoObj.fullName,
        title: `${author} reviewed PR #${pr.number} (${state.toLowerCase().replace('_', ' ')})`,
        reason: 'review_requested',
        target: `#/${repoObj.owner}/${repoObj.name}/pull/${pr.number}`,
        actor: author,
        recipients: [pr.author, repoObj.owner]
      });
      saveDB(db);
      sendJSON(res, 201, review);
      return true;
    }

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
        author: (typeof body.author === 'string' && body.author.trim()) || db.currentUser || 'utkarsh',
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
    sendJSON(res, err.statusCode || 500, { error: err?.message || 'Internal server error' });
    return true;
  }
}

module.exports = { handle };
