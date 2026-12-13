import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast, emptyState } from '../ui/toast.js';

const STYLE_ID = 'gh-repo-commits-styles';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .commits-page {
      color: #e6edf3;
    }
    .commits-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
    }
    .commits-toolbar-left {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      min-width: 0;
    }
    .commits-toolbar-right {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      flex: 1 1 auto;
      justify-content: flex-end;
      min-width: 220px;
    }
    .commits-heading {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
      font-weight: 600;
      color: #e6edf3;
      margin: 0;
    }
    .commits-heading svg {
      color: #8b949e;
    }
    .commits-branch-select {
      width: auto;
      min-width: 120px;
      max-width: 220px;
      height: 32px;
      background-color: #161b22;
    }
    .commits-search-wrap {
      position: relative;
      display: flex;
      align-items: center;
      flex: 0 1 280px;
      width: 100%;
      max-width: 300px;
    }
    .commits-search-icon {
      position: absolute;
      left: 10px;
      color: #8b949e;
      pointer-events: none;
      display: inline-flex;
    }
    .commits-search-input {
      padding-left: 32px;
      background-color: #0d1117;
    }
    .commits-timeline {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .commits-group {
      position: relative;
      padding-left: 24px;
    }
    .commits-group::before {
      content: '';
      position: absolute;
      left: 7px;
      top: 22px;
      bottom: 0;
      width: 2px;
      background-color: #30363d;
    }
    .commits-group:last-child::before {
      bottom: 12px;
    }
    .commits-group-header {
      position: relative;
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
      font-size: 14px;
      font-weight: 500;
      color: #8b949e;
    }
    .commits-group-dot {
      position: absolute;
      left: -24px;
      top: 50%;
      transform: translateY(-50%);
      width: 16px;
      height: 16px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background-color: #0d1117;
      color: #8b949e;
    }
    .commits-card {
      background-color: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
      overflow: hidden;
    }
    .commit-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      padding: 12px 16px;
      border-top: 1px solid #30363d;
      background-color: #0d1117;
      transition: background-color 0.12s ease;
    }
    .commit-row:first-child {
      border-top: none;
    }
    .commit-row:hover {
      background-color: #161b22;
    }
    .commit-main {
      min-width: 0;
      flex: 1 1 auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .commit-title-row {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      min-width: 0;
    }
    .commit-title-link {
      color: #e6edf3;
      font-size: 14px;
      font-weight: 600;
      line-height: 1.4;
      text-decoration: none;
      word-break: break-word;
    }
    .commit-title-link:hover {
      color: #58a6ff;
      text-decoration: underline;
    }
    .commit-ellipsis-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 18px;
      padding: 0 6px;
      border: 1px solid #30363d;
      border-radius: 4px;
      background-color: #161b22;
      color: #8b949e;
      font-size: 12px;
      line-height: 1;
    }
    .commit-ellipsis-btn:hover {
      color: #e6edf3;
      background-color: #30363d;
    }
    .commit-body-pre {
      margin: 4px 0 2px;
      padding: 8px 10px;
      border-left: 2px solid #30363d;
      background-color: #161b22;
      border-radius: 0 4px 4px 0;
      color: #8b949e;
      font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      font-size: 12px;
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .commit-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 12px;
      color: #8b949e;
    }
    .commit-avatar {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background-color: #1f6feb;
      color: #ffffff;
      font-size: 10px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-transform: uppercase;
      flex-shrink: 0;
    }
    .commit-author-link {
      color: #e6edf3;
      font-weight: 600;
      text-decoration: none;
    }
    .commit-author-link:hover {
      color: #58a6ff;
      text-decoration: underline;
    }
    .commit-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .commit-sha-group {
      display: inline-flex;
      align-items: stretch;
      border: 1px solid #30363d;
      border-radius: 6px;
      overflow: hidden;
      background-color: #161b22;
    }
    .commit-sha-copy {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border: 0;
      background: transparent;
      color: #58a6ff;
      font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      font-size: 12px;
      font-weight: 500;
      line-height: 20px;
      transition: background-color 0.12s ease, color 0.12s ease;
    }
    .commit-sha-copy:hover {
      background-color: #21262d;
      color: #79c0ff;
    }
    .commit-sha-copy.is-copied {
      color: #3fb950;
    }
    .commit-sha-copy svg {
      color: #8b949e;
      flex-shrink: 0;
    }
    .commit-sha-copy.is-copied svg {
      color: #3fb950;
    }
    .commit-browse-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      height: 30px;
      padding: 0 10px;
      border: 1px solid #30363d;
      border-radius: 6px;
      background-color: #21262d;
      color: #e6edf3;
      font-size: 12px;
      font-weight: 500;
      text-decoration: none;
      transition: background-color 0.12s ease, border-color 0.12s ease;
    }
    .commit-browse-btn:hover {
      background-color: #30363d;
      border-color: #8b949e;
      color: #58a6ff;
      text-decoration: none;
    }
    .commits-error-box {
      padding: 20px;
      background-color: #161b22;
      border: 1px solid #f85149;
      border-radius: 6px;
      color: #e6edf3;
    }
    .commits-error-title {
      margin: 0 0 6px;
      font-size: 16px;
      font-weight: 600;
      color: #f85149;
    }
    .commits-error-msg {
      margin: 0 0 14px;
      color: #8b949e;
      font-size: 13px;
    }
    @media (max-width: 640px) {
      .commit-row {
        flex-direction: column;
        align-items: flex-start;
        gap: 10px;
      }
      .commit-actions {
        width: 100%;
        justify-content: flex-start;
      }
      .commits-group {
        padding-left: 16px;
      }
      .commits-group::before {
        left: 5px;
      }
      .commits-group-dot {
        left: -18px;
      }
    }
  `;
  document.head.appendChild(style);
}

function getCommitDateValue(commit) {
  return commit?.date || commit?.committedAt || commit?.createdAt || commit?.timestamp || '';
}

function formatDayHeading(iso) {
  if (!iso) return 'Unknown date';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Unknown date';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function dayKey(iso) {
  if (!iso) return 'unknown';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'unknown';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function splitCommitMessage(rawMessage) {
  const full = String(rawMessage || 'Update repository').trim();
  const lines = full.split(/\r?\n/);
  const subject = lines[0] || 'Update repository';
  const body = lines.slice(1).join('\n').trim();
  return { subject, body };
}

function getAuthorName(commit, fallbackOwner) {
  if (!commit) return fallbackOwner || 'unknown';
  if (typeof commit.author === 'string' && commit.author.trim()) return commit.author.trim();
  if (commit.author && typeof commit.author === 'object') {
    return commit.author.login || commit.author.name || fallbackOwner || 'unknown';
  }
  return commit.authorLogin || commit.committer || fallbackOwner || 'unknown';
}

function getInitials(name) {
  const clean = String(name || 'U').trim();
  const parts = clean.split(/[\s._-]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

async function copyText(value) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(value);
    return;
  }
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

function groupCommitsByDate(commits) {
  const groups = [];
  const byKey = new Map();

  for (const commit of commits) {
    const iso = getCommitDateValue(commit);
    const key = dayKey(iso);
    let group = byKey.get(key);
    if (!group) {
      group = {
        key,
        label: iso ? `Commits on ${formatDayHeading(iso)}` : 'Commits',
        items: []
      };
      byKey.set(key, group);
      groups.push(group);
    }
    group.items.push(commit);
  }

  return groups;
}

function normalizeCommitList(raw, fallbackCommits) {
  if (Array.isArray(raw)) return raw;
  if (raw && Array.isArray(raw.commits)) return raw.commits;
  if (Array.isArray(fallbackCommits)) return fallbackCommits;
  return [];
}

/**
 * Render the repository commit history page.
 * @param {HTMLElement} el
 * @param {string} owner
 * @param {string} repo
 */
export async function renderRepoCommits(el, owner, repo) {
  if (!el) return;
  ensureStyles();

  const safeOwner = decodeURIComponent(owner || '');
  const safeRepo = decodeURIComponent(repo || '');
  const baseApi = `/api/repos/${encodeURIComponent(safeOwner)}/${encodeURIComponent(safeRepo)}`;

  el.innerHTML = `
    <div id="repo-header-mount"></div>
    <div class="gh-container commits-page">
      <div class="gh-card" style="padding:20px;color:#8b949e;">Loading commit history...</div>
    </div>
  `;

  let repoData;
  let commitsData = [];

  try {
    const [repoResult, commitsResult] = await Promise.allSettled([
      api(baseApi),
      api(`${baseApi}/commits`)
    ]);

    if (repoResult.status === 'rejected') {
      throw repoResult.reason;
    }

    repoData = repoResult.value;
    if (commitsResult.status === 'fulfilled') {
      commitsData = normalizeCommitList(commitsResult.value, repoData?.commits);
    } else {
      commitsData = normalizeCommitList(null, repoData?.commits);
    }
  } catch (err) {
    const container = el.querySelector('.commits-page');
    if (container) {
      container.innerHTML = `
        <div class="commits-error-box">
          <h3 class="commits-error-title">Unable to load commits</h3>
          <p class="commits-error-msg">${esc(err?.message || 'Failed to load repository commits.')}</p>
          <a class="btn btn-sm" href="#/${esc(encodeURIComponent(safeOwner))}/${esc(encodeURIComponent(safeRepo))}">
            Back to repository
          </a>
        </div>
      `;
    }
    return;
  }

  const headerMount = el.querySelector('#repo-header-mount');
  renderRepoHeader(headerMount, repoData, 'commits');

  const resolvedOwner = typeof repoData.owner === 'string'
    ? repoData.owner
    : (repoData.owner?.login || safeOwner);
  const resolvedRepo = repoData.name || safeRepo;
  const repoHref = `#/${encodeURIComponent(resolvedOwner)}/${encodeURIComponent(resolvedRepo)}`;
  const branches = Array.isArray(repoData.branches) && repoData.branches.length > 0
    ? repoData.branches
    : [repoData.defaultBranch || 'main'];

  let selectedBranch = repoData.defaultBranch || branches[0] || 'main';
  let searchQuery = '';

  const allCommits = [...commitsData].sort((a, b) => {
    const ta = new Date(getCommitDateValue(a) || 0).getTime();
    const tb = new Date(getCommitDateValue(b) || 0).getTime();
    return tb - ta;
  });

  const container = el.querySelector('.commits-page');
  container.innerHTML = `
    <div class="commits-toolbar">
      <div class="commits-toolbar-left">
        <h2 class="commits-heading">
          ${icon('commit', 16)}
          <span>Commits</span>
        </h2>
        <span class="badge badge-muted" id="commits-count-badge"></span>
        <select class="select commits-branch-select" id="commits-branch-select" aria-label="Filter by branch">
          ${branches.map((b) => `<option value="${esc(b)}" ${b === selectedBranch ? 'selected' : ''}>${esc(b)}</option>`).join('')}
        </select>
      </div>

      <div class="commits-toolbar-right">
        <div class="commits-search-wrap">
          <span class="commits-search-icon">${icon('search', 14)}</span>
          <input
            type="search"
            id="commits-filter-input"
            class="input commits-search-input"
            placeholder="Filter commits by message, author, SHA..."
            aria-label="Filter commits"
          />
        </div>
        <a class="btn btn-sm" href="${esc(repoHref)}">
          ${icon('code', 14)}
          <span>Browse files</span>
        </a>
      </div>
    </div>

    <div id="commits-list-mount"></div>
  `;

  const countBadge = container.querySelector('#commits-count-badge');
  const branchSelect = container.querySelector('#commits-branch-select');
  const filterInput = container.querySelector('#commits-filter-input');
  const listMount = container.querySelector('#commits-list-mount');

  function getFilteredCommits() {
    const q = searchQuery.trim().toLowerCase();
    return allCommits.filter((commit) => {
      if (commit.branch && selectedBranch && commit.branch !== selectedBranch) {
        return false;
      }
      if (!q) return true;
      const sha = String(commit.sha || commit.id || '').toLowerCase();
      const msg = String(commit.message || '').toLowerCase();
      const author = getAuthorName(commit, resolvedOwner).toLowerCase();
      return sha.includes(q) || msg.includes(q) || author.includes(q);
    });
  }

  function renderCommitsList() {
    const filtered = getFilteredCommits();
    if (countBadge) {
      countBadge.textContent = `${filtered.length} ${filtered.length === 1 ? 'commit' : 'commits'}`;
    }

    if (filtered.length === 0) {
      const desc = allCommits.length === 0
        ? 'This repository does not have any commits yet.'
        : 'No commits match your current branch or filter.';
      listMount.innerHTML = emptyState(
        'No commits found',
        desc,
        `<a class="btn btn-primary btn-sm" href="${esc(repoHref)}">Return to repository code</a>`
      );
      return;
    }

    const groups = groupCommitsByDate(filtered);
    listMount.innerHTML = `
      <div class="commits-timeline">
        ${groups.map((group) => `
          <section class="commits-group" aria-label="${esc(group.label)}">
            <div class="commits-group-header">
              <span class="commits-group-dot">${icon('commit', 14)}</span>
              <span>${esc(group.label)}</span>
            </div>
            <div class="commits-card">
              ${group.items.map((commit, idx) => {
                const fullSha = String(commit.sha || commit.id || `c${idx}`).trim();
                const shortSha = fullSha.slice(0, 7);
                const author = getAuthorName(commit, resolvedOwner);
                const iso = getCommitDateValue(commit);
                const relTime = timeAgo(iso);
                const fullTime = iso ? new Date(iso).toLocaleString() : 'Unknown time';
                const { subject, body } = splitCommitMessage(commit.message);
                const browseHref = `#/${esc(encOwner)}/${esc(encRepo)}/commit/${encodeURIComponent(fullSha)}`;
                const authorHref = `#/${encodeURIComponent(author)}`;

                return `
                  <article class="commit-row" data-sha="${esc(fullSha)}">
                    <div class="commit-main">
                      <div class="commit-title-row">
                        <a class="commit-title-link" href="${esc(browseHref)}" title="${esc(subject)}">${esc(subject)}</a>
                        ${body ? `<button type="button" class="commit-ellipsis-btn" data-toggle-body aria-expanded="false" aria-label="Toggle commit description">&hellip;</button>` : ''}
                      </div>
                      ${body ? `<pre class="commit-body-pre" hidden>${esc(body)}</pre>` : ''}
                      <div class="commit-meta">
                        <span class="commit-avatar" aria-hidden="true">${esc(getInitials(author))}</span>
                        <a class="commit-author-link" href="${esc(authorHref)}">${esc(author)}</a>
                        <span>committed</span>
                        <time datetime="${esc(iso)}" title="${esc(fullTime)}">${esc(relTime)}</time>
                        ${commit.branch ? `<span class="badge badge-muted">${esc(commit.branch)}</span>` : ''}
                      </div>
                    </div>

                    <div class="commit-actions">
                      <div class="commit-sha-group">
                        <button
                          type="button"
                          class="commit-sha-copy"
                          data-copy-sha="${esc(fullSha)}"
                          title="Copy full SHA (${esc(fullSha)})"
                          aria-label="Copy SHA ${esc(fullSha)}"
                        >
                          <span class="commit-sha-icon">${icon('copy', 14)}</span>
                          <span>${esc(shortSha)}</span>
                        </button>
                      </div>
                      <a
                        class="commit-browse-btn"
                        href="${esc(browseHref)}"
                        title="Browse the repository at ${esc(shortSha)}"
                        aria-label="Browse repository files at ${esc(shortSha)}"
                      >
                        ${icon('code', 14)}
                        <span>Browse</span>
                      </a>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          </section>
        `).join('')}
      </div>
    `;
  }

  listMount.addEventListener('click', async (event) => {
    const toggleBtn = event.target.closest('[data-toggle-body]');
    if (toggleBtn) {
      const row = toggleBtn.closest('.commit-row');
      const pre = row ? row.querySelector('.commit-body-pre') : null;
      if (pre) {
        const nextHidden = !pre.hidden;
        pre.hidden = nextHidden;
        toggleBtn.setAttribute('aria-expanded', String(!nextHidden));
      }
      return;
    }

    const copyBtn = event.target.closest('[data-copy-sha]');
    if (!copyBtn) return;

    const sha = copyBtn.getAttribute('data-copy-sha') || '';
    if (!sha) return;

    try {
      await copyText(sha);
      copyBtn.classList.add('is-copied');
      const iconEl = copyBtn.querySelector('.commit-sha-icon');
      if (iconEl) iconEl.innerHTML = icon('check', 14);
      toast(`Copied SHA ${sha.slice(0, 7)}`, 'success');
      setTimeout(() => {
        copyBtn.classList.remove('is-copied');
        if (iconEl) iconEl.innerHTML = icon('copy', 14);
      }, 1600);
    } catch {
      toast('Failed to copy commit SHA', 'error');
    }
  });

  if (branchSelect) {
    branchSelect.addEventListener('change', () => {
      selectedBranch = branchSelect.value;
      renderCommitsList();
    });
  }

  if (filterInput) {
    filterInput.addEventListener('input', () => {
      searchQuery = filterInput.value;
      renderCommitsList();
    });
  }

  renderCommitsList();
}
