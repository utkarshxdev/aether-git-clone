const defaultStore = require('../store');

const EXT_LANGUAGE_MAP = {
  ae: 'Aether',
  c: 'C',
  cpp: 'C++',
  css: 'CSS',
  go: 'Go',
  h: 'C',
  html: 'HTML',
  js: 'JavaScript',
  json: 'JSON',
  md: 'Markdown',
  py: 'Python',
  rs: 'Rust',
  sh: 'Shell',
  swift: 'Swift',
  ts: 'TypeScript',
  v: 'Verilog',
  yml: 'YAML',
  yaml: 'YAML'
};

function includesCI(value, qLower) {
  return typeof value === 'string' && value.toLowerCase().includes(qLower);
}

function inferLanguage(filePath, fallback) {
  const base = String(filePath || '').split('/').pop() || '';
  if (base === 'Makefile') return 'Makefile';
  const dot = base.lastIndexOf('.');
  if (dot !== -1) {
    const ext = base.slice(dot + 1).toLowerCase();
    if (EXT_LANGUAGE_MAP[ext]) return EXT_LANGUAGE_MAP[ext];
  }
  return fallback || 'Text';
}

function extractQuery(req, url) {
  if (url && typeof url === 'object' && url.searchParams && typeof url.searchParams.get === 'function') {
    return url.searchParams.get('q') || '';
  }
  const rawUrl = typeof url === 'string' ? url : (req && req.url) || '';
  const qIdx = rawUrl.indexOf('?');
  if (qIdx === -1) return '';
  return new URLSearchParams(rawUrl.slice(qIdx + 1)).get('q') || '';
}

function extractPathname(req, url) {
  if (url && typeof url === 'object' && typeof url.pathname === 'string') {
    return url.pathname;
  }
  const rawUrl = typeof url === 'string' ? url : (req && req.url) || '';
  return rawUrl.split('?')[0];
}

function searchRepos(reposList, qLower) {
  return reposList.filter(repo => {
    if (!repo) return false;
    if (
      includesCI(repo.fullName, qLower) ||
      includesCI(repo.name, qLower) ||
      includesCI(repo.owner, qLower) ||
      includesCI(repo.description, qLower) ||
      includesCI(repo.language, qLower)
    ) {
      return true;
    }
    return Array.isArray(repo.topics) && repo.topics.some(t => includesCI(t, qLower));
  });
}

function searchCode(reposList, qLower) {
  const results = [];
  for (const repo of reposList) {
    if (!repo || !repo.files || typeof repo.files !== 'object') continue;
    for (const [filePath, rawContent] of Object.entries(repo.files)) {
      const content = typeof rawContent === 'string' ? rawContent : String(rawContent ?? '');
      const pathMatches = includesCI(filePath, qLower);
      const contentMatches = includesCI(content, qLower);
      if (!pathMatches && !contentMatches) continue;

      const lines = content.split('\n');
      const matches = [];
      for (let i = 0; i < lines.length; i++) {
        if (includesCI(lines[i], qLower)) {
          matches.push({ line: i + 1, text: lines[i] });
          if (matches.length >= 5) break;
        }
      }

      results.push({
        repo: repo.fullName || `${repo.owner}/${repo.name}`,
        owner: repo.owner,
        repoName: repo.name,
        branch: repo.defaultBranch || 'main',
        path: filePath,
        language: inferLanguage(filePath, repo.language),
        line: matches.length ? matches[0].line : 1,
        snippet: matches.length
          ? matches.map(m => m.text).join('\n')
          : lines.slice(0, 3).join('\n'),
        matches
      });
    }
  }
  return results;
}

function searchIssues(issuesList, qLower) {
  return issuesList.filter(issue => {
    if (!issue) return false;
    if (
      includesCI(issue.title, qLower) ||
      includesCI(issue.body, qLower) ||
      includesCI(issue.author, qLower) ||
      includesCI(issue.repo, qLower) ||
      includesCI(issue.state, qLower)
    ) {
      return true;
    }
    if (Array.isArray(issue.labels) && issue.labels.some(l => includesCI(l && l.name, qLower))) {
      return true;
    }
    if (
      Array.isArray(issue.comments) &&
      issue.comments.some(c => includesCI(c && c.body, qLower) || includesCI(c && c.author, qLower))
    ) {
      return true;
    }
    return false;
  });
}

function searchUsers(usersList, qLower) {
  return usersList.filter(user => {
    if (!user) return false;
    return (
      includesCI(user.login, qLower) ||
      includesCI(user.name, qLower) ||
      includesCI(user.bio, qLower) ||
      includesCI(user.company, qLower) ||
      includesCI(user.location, qLower)
    );
  });
}

/**
 * Handle GET /api/search?q=... requests across repos, code, issues, and users.
 */
async function handle(req, res, url, parts, store = defaultStore) {
  const activeStore = store && typeof store.loadDB === 'function' ? store : defaultStore;
  const { loadDB, sendJSON } = activeStore;

  const pathname = extractPathname(req, url).replace(/\/+$/, '') || '/';
  const isSearchRoute =
    pathname === '/api/search' ||
    (Array.isArray(parts) && (parts[0] === 'search' || (parts[0] === 'api' && parts[1] === 'search')));

  if (!isSearchRoute) return false;

  if (req.method !== 'GET') {
    sendJSON(res, 405, { error: 'Method not allowed' });
    return true;
  }

  const query = extractQuery(req, url).trim();
  if (!query) {
    sendJSON(res, 200, { repos: [], code: [], issues: [], users: [] });
    return true;
  }

  const qLower = query.toLowerCase();
  const db = loadDB() || {};

  const repos = searchRepos(Array.isArray(db.repos) ? db.repos : [], qLower);
  const code = searchCode(Array.isArray(db.repos) ? db.repos : [], qLower);
  const issues = searchIssues(Array.isArray(db.issues) ? db.issues : [], qLower);
  const users = searchUsers(Array.isArray(db.users) ? db.users : [], qLower);

  sendJSON(res, 200, { repos, code, issues, users });
  return true;
}

module.exports = { handle };
