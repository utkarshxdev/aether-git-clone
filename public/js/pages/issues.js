import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { emptyState, toast } from '../ui/toast.js';

const STYLE_ID = 'gh-issues-page-styles';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gh-issues-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    .gh-issues-search-wrap {
      position: relative;
      flex: 1 1 280px;
      min-width: 200px;
    }
    .gh-issues-search-icon {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: #8b949e;
      display: inline-flex;
      pointer-events: none;
    }
    .gh-issues-search-input {
      padding-left: 32px;
      padding-right: 72px;
      background-color: #0d1117;
      border-color: #30363d;
      color: #e6edf3;
    }
    .gh-issues-clear-btn {
      position: absolute;
      right: 6px;
      top: 50%;
      transform: translateY(-50%);
      padding: 2px 8px;
      font-size: 12px;
      line-height: 18px;
      color: #8b949e;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 4px;
    }
    .gh-issues-clear-btn:hover {
      color: #e6edf3;
      border-color: #8b949e;
    }
    .gh-issues-label-bar {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 16px;
    }
    .gh-issues-label-bar-title {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 12px;
      font-weight: 600;
      color: #8b949e;
      margin-right: 4px;
    }
    .gh-issues-box-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 10px 16px;
      background-color: #161b22;
      border-bottom: 1px solid #30363d;
    }
    .gh-issues-state-tabs {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }
    .gh-issues-state-tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 2px;
      background: transparent;
      border: 0;
      color: #8b949e;
      font-size: 14px;
      font-weight: 400;
      cursor: pointer;
      transition: color 0.12s ease;
    }
    .gh-issues-state-tab:hover {
      color: #e6edf3;
    }
    .gh-issues-state-tab.is-active {
      color: #e6edf3;
      font-weight: 600;
    }
    .gh-issues-state-tab.is-active .octicon-issue {
      color: #3fb950;
    }
    .gh-issues-state-tab.is-active .octicon-check {
      color: #a371f7;
    }
    .gh-issues-sort-select {
      width: auto;
      min-height: 28px;
      padding: 2px 26px 2px 10px;
      font-size: 12px;
      background-color: #21262d;
      border-color: #30363d;
      color: #e6edf3;
    }
    .gh-issue-row-clickable {
      cursor: pointer;
    }
    .gh-issue-title-line {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .gh-issue-label-btn {
      cursor: pointer;
      transition: filter 0.12s ease, box-shadow 0.12s ease;
    }
    .gh-issue-label-btn.is-selected {
      box-shadow: 0 0 0 2px #58a6ff;
    }
    .gh-issue-comment-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: #8b949e;
      text-decoration: none;
      font-size: 12px;
      font-weight: 500;
    }
    .gh-issue-comment-link:hover {
      color: #58a6ff;
      text-decoration: none;
    }
  `;
  document.head.appendChild(style);
}

function normalizeHex(rawColor) {
  const clean = String(rawColor || '').trim().replace(/^#/, '');
  if (/^[0-9a-f]{6}$/i.test(clean)) return `#${clean}`;
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return `#${clean.split('').map((ch) => ch + ch).join('')}`;
  }
  return '#58a6ff';
}

function hexToRgb(hex) {
  const clean = normalizeHex(hex).slice(1);
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function labelStyle(rawColor) {
  const hex = normalizeHex(rawColor);
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const fg = lum < 0.38
    ? `rgb(${Math.min(255, r + 95)}, ${Math.min(255, g + 95)}, ${Math.min(255, b + 95)})`
    : hex;
  return `color:${fg};background-color:rgba(${r},${g},${b},0.16);border-color:rgba(${r},${g},${b},0.45);`;
}

function normalizeLabel(label) {
  if (!label) return null;
  if (typeof label === 'string') {
    const name = label.trim();
    return name ? { name, color: '#58a6ff' } : null;
  }
  const name = typeof label.name === 'string' ? label.name.trim() : '';
  if (!name) return null;
  return { name, color: normalizeHex(label.color) };
}

function getCommentCount(issue) {
  if (Array.isArray(issue?.comments)) return issue.comments.length;
  return Number(issue?.commentsCount ?? issue?.comments ?? 0) || 0;
}

function collectLabels(issues) {
  const map = new Map();
  for (const issue of issues) {
    for (const raw of issue.labels || []) {
      const label = normalizeLabel(raw);
      if (!label) continue;
      const key = label.name.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { ...label, count: 1 });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function renderLabelPill(label, selectedLabel) {
  const isSelected = selectedLabel && selectedLabel.toLowerCase() === label.name.toLowerCase();
  return `
    <button
      type="button"
      class="label-pill gh-issue-label-btn${isSelected ? ' is-selected' : ''}"
      data-label="${esc(label.name)}"
      style="${labelStyle(label.color)}"
      title="Filter by label: ${esc(label.name)}"
      aria-pressed="${isSelected ? 'true' : 'false'}"
    >${esc(label.name)}</button>
  `;
}

export async function renderIssues(el, owner, repo) {
  if (!el) return;
  ensureStyles();

  const repoPath = `${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const apiBase = `/api/repos/${repoPath}`;
  const newIssueHref = `#/${repoPath}/issues/new`;

  el.innerHTML = `
    <div class="gh-repo-shell">
      <div id="issues-repo-header"></div>
      <div class="gh-container">
        <div class="gh-card" style="padding:24px;color:#8b949e;">Loading issues...</div>
      </div>
    </div>
  `;

  let repoData;
  let allIssues;
  try {
    const [fetchedRepo, fetchedIssues] = await Promise.all([
      api(apiBase),
      api(`${apiBase}/issues?state=all`)
    ]);
    repoData = fetchedRepo;
    allIssues = Array.isArray(fetchedIssues)
      ? fetchedIssues
      : (Array.isArray(fetchedIssues?.issues) ? fetchedIssues.issues : []);
  } catch (err) {
    toast(err.message || 'Failed to load issues', 'error');
    el.innerHTML = `
      <div class="gh-container">
        ${emptyState(
          'Unable to load issues',
          err.message || 'The repository or its issues could not be retrieved.',
          `<a href="#/${repoPath}" class="btn">Back to repository</a>`
        )}
      </div>
    `;
    return;
  }

  const openTotal = allIssues.filter((i) => (i.state || 'open').toLowerCase() === 'open').length;
  const closedTotal = allIssues.filter((i) => (i.state || 'open').toLowerCase() === 'closed').length;
  const allLabels = collectLabels(allIssues);

  const state = {
    tab: 'open',
    query: '',
    label: '',
    sort: 'newest'
  };

  el.innerHTML = `
    <div class="gh-repo-shell">
      <div id="issues-repo-header"></div>
      <div class="gh-container">
        <div class="gh-issues-toolbar">
          <div class="gh-issues-search-wrap">
            <span class="gh-issues-search-icon">${icon('search', 16)}</span>
            <input
              type="search"
              id="issues-filter-input"
              class="input gh-issues-search-input"
              placeholder="Filter issues by title, #number, author, or label..."
              aria-label="Filter issues"
              autocomplete="off"
            />
            <button
              type="button"
              id="issues-clear-filters"
              class="gh-issues-clear-btn"
              hidden
            >Clear</button>
          </div>
          <a href="${newIssueHref}" class="btn btn-primary" id="new-issue-btn">
            ${icon('plus', 16)}
            <span>New issue</span>
          </a>
        </div>

        ${allLabels.length > 0 ? `
          <div class="gh-issues-label-bar" id="issues-label-bar" aria-label="Filter by label">
            <span class="gh-issues-label-bar-title">
              ${icon('tag', 14)}
              <span>Labels:</span>
            </span>
            ${allLabels.map((lbl) => renderLabelPill(lbl, state.label)).join('')}
          </div>
        ` : ''}

        <div class="gh-box">
          <div class="gh-issues-box-header">
            <div class="gh-issues-state-tabs" role="tablist" aria-label="Issue state">
              <button
                type="button"
                role="tab"
                class="gh-issues-state-tab is-active"
                data-state-tab="open"
                aria-selected="true"
              >
                ${icon('issue', 16)}
                <span><strong id="issues-open-count">${openTotal}</strong> Open</span>
              </button>
              <button
                type="button"
                role="tab"
                class="gh-issues-state-tab"
                data-state-tab="closed"
                aria-selected="false"
              >
                ${icon('check', 16)}
                <span><strong id="issues-closed-count">${closedTotal}</strong> Closed</span>
              </button>
            </div>

            <div class="flex items-center gap-2">
              <label for="issues-sort-select" class="text-muted text-small">Sort:</label>
              <select id="issues-sort-select" class="select gh-issues-sort-select" aria-label="Sort issues">
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="comments">Most commented</option>
              </select>
            </div>
          </div>

          <div id="issues-list-body"></div>
        </div>
      </div>
    </div>
  `;

  renderRepoHeader(el.querySelector('#issues-repo-header'), repoData, 'issues', { issues: openTotal });

  const filterInput = el.querySelector('#issues-filter-input');
  const clearBtn = el.querySelector('#issues-clear-filters');
  const sortSelect = el.querySelector('#issues-sort-select');
  const openTabBtn = el.querySelector('[data-state-tab="open"]');
  const closedTabBtn = el.querySelector('[data-state-tab="closed"]');
  const openCountEl = el.querySelector('#issues-open-count');
  const closedCountEl = el.querySelector('#issues-closed-count');
  const listBody = el.querySelector('#issues-list-body');
  const labelBar = el.querySelector('#issues-label-bar');

  function matchesFilters(issue, ignoreState = false) {
    const issueState = (issue.state || 'open').toLowerCase();
    if (!ignoreState && issueState !== state.tab) return false;

    if (state.label) {
      const targetLabel = state.label.toLowerCase();
      const hasLabel = (issue.labels || []).some((raw) => {
        const lbl = normalizeLabel(raw);
        return lbl && lbl.name.toLowerCase() === targetLabel;
      });
      if (!hasLabel) return false;
    }

    const q = state.query.trim().toLowerCase();
    if (q) {
      const numText = `#${issue.number ?? ''}`;
      const labelsText = (issue.labels || [])
        .map((raw) => normalizeLabel(raw)?.name || '')
        .join(' ')
        .toLowerCase();
      const haystack = [
        issue.title || '',
        issue.body || '',
        issue.author || '',
        numText,
        String(issue.number ?? ''),
        labelsText
      ].join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  }

  function sortIssues(items) {
    const copy = [...items];
    if (state.sort === 'oldest') {
      copy.sort((a, b) => (Number(a.number) || 0) - (Number(b.number) || 0));
    } else if (state.sort === 'comments') {
      copy.sort((a, b) => getCommentCount(b) - getCommentCount(a) || (Number(b.number) || 0) - (Number(a.number) || 0));
    } else {
      copy.sort((a, b) => (Number(b.number) || 0) - (Number(a.number) || 0));
    }
    return copy;
  }

  function syncToolbarState() {
    const hasFilter = Boolean(state.query.trim() || state.label);
    clearBtn.hidden = !hasFilter;

    openTabBtn.classList.toggle('is-active', state.tab === 'open');
    openTabBtn.setAttribute('aria-selected', state.tab === 'open' ? 'true' : 'false');
    closedTabBtn.classList.toggle('is-active', state.tab === 'closed');
    closedTabBtn.setAttribute('aria-selected', state.tab === 'closed' ? 'true' : 'false');

    if (labelBar) {
      labelBar.querySelectorAll('[data-label]').forEach((btn) => {
        const active = state.label && btn.dataset.label.toLowerCase() === state.label.toLowerCase();
        btn.classList.toggle('is-selected', Boolean(active));
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
  }

  function renderList() {
    syncToolbarState();

    const matchingAllStates = allIssues.filter((i) => matchesFilters(i, true));
    const filteredOpenCount = matchingAllStates.filter((i) => (i.state || 'open').toLowerCase() === 'open').length;
    const filteredClosedCount = matchingAllStates.filter((i) => (i.state || 'open').toLowerCase() === 'closed').length;
    openCountEl.textContent = String(filteredOpenCount);
    closedCountEl.textContent = String(filteredClosedCount);

    const visible = sortIssues(allIssues.filter((i) => matchesFilters(i, false)));

    if (visible.length === 0) {
      const hasActiveFilters = Boolean(state.query.trim() || state.label);
      listBody.innerHTML = `
        <div style="padding:16px;background:#0d1117;">
          ${emptyState(
            hasActiveFilters ? 'No results matched your search.' : `No ${state.tab} issues yet`,
            hasActiveFilters
              ? 'Try clearing your search query or selected label filter.'
              : state.tab === 'open'
                ? 'Issues are used to track bugs, tasks, and feature requests.'
                : 'Closed issues will appear here once resolved.',
            hasActiveFilters
              ? '<button type="button" class="btn" id="empty-clear-filters-btn">Clear filters</button>'
              : `<a href="${newIssueHref}" class="btn btn-primary">New issue</a>`
          )}
        </div>
      `;
      const emptyClearBtn = listBody.querySelector('#empty-clear-filters-btn');
      if (emptyClearBtn) {
        emptyClearBtn.addEventListener('click', () => {
          state.query = '';
          state.label = '';
          filterInput.value = '';
          renderList();
        });
      }
      return;
    }

    listBody.innerHTML = visible.map((issue) => {
      const isOpen = (issue.state || 'open').toLowerCase() === 'open';
      const issueHref = `#/${repoPath}/issues/${encodeURIComponent(issue.number)}`;
      const author = issue.author || 'unknown';
      const createdAt = issue.createdAt || issue.created_at;
      const updatedAt = issue.updatedAt || issue.updated_at;
      const commentCount = getCommentCount(issue);
      const labelsHtml = (issue.labels || [])
        .map(normalizeLabel)
        .filter(Boolean)
        .map((lbl) => renderLabelPill(lbl, state.label))
        .join('');

      return `
        <article class="issue-row gh-issue-row-clickable" data-issue-href="${issueHref}">
          <span class="issue-icon" title="${isOpen ? 'Open issue' : 'Closed issue'}">
            <span class="state-icon ${isOpen ? 'state-open' : 'state-closed'}">
              ${icon(isOpen ? 'issue' : 'check', 16)}
            </span>
          </span>
          <div class="issue-main">
            <div class="gh-issue-title-line">
              <a class="issue-title" href="${issueHref}">${esc(issue.title || `Issue #${issue.number}`)}</a>
              ${labelsHtml}
            </div>
            <div class="issue-meta">
              <span>#${esc(issue.number)}</span>
              <span>${isOpen ? `opened ${esc(timeAgo(createdAt))}` : `closed · updated ${esc(timeAgo(updatedAt || createdAt))}`}</span>
              <span>by <a href="#/${encodeURIComponent(author)}">${esc(author)}</a></span>
            </div>
          </div>
          ${commentCount > 0 ? `
            <div class="issue-right">
              <a class="gh-issue-comment-link" href="${issueHref}" title="${commentCount} comment${commentCount === 1 ? '' : 's'}">
                ${icon('comment', 16)}
                <span>${commentCount}</span>
              </a>
            </div>
          ` : ''}
        </article>
      `;
    }).join('');
  }

  openTabBtn.addEventListener('click', () => {
    if (state.tab === 'open') return;
    state.tab = 'open';
    renderList();
  });

  closedTabBtn.addEventListener('click', () => {
    if (state.tab === 'closed') return;
    state.tab = 'closed';
    renderList();
  });

  filterInput.addEventListener('input', (e) => {
    state.query = e.target.value;
    renderList();
  });

  clearBtn.addEventListener('click', () => {
    state.query = '';
    state.label = '';
    filterInput.value = '';
    renderList();
    filterInput.focus();
  });

  sortSelect.addEventListener('change', (e) => {
    state.sort = e.target.value;
    renderList();
  });

  const shell = el.querySelector('.gh-repo-shell');
  shell.addEventListener('click', (e) => {
    const labelBtn = e.target.closest('[data-label]');
    if (labelBtn) {
      e.preventDefault();
      e.stopPropagation();
      const clicked = labelBtn.dataset.label || '';
      state.label = state.label.toLowerCase() === clicked.toLowerCase() ? '' : clicked;
      renderList();
      return;
    }

    const row = e.target.closest('.gh-issue-row-clickable');
    if (row && !e.target.closest('a, button')) {
      const href = row.getAttribute('data-issue-href');
      if (href) window.location.hash = href;
    }
  });

  renderList();
}
