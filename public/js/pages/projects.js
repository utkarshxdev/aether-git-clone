import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast, emptyState } from '../ui/toast.js';

const STYLE_ID = 'gh-projects-page-styles';

const COLUMNS = [
  {
    id: 'todo',
    title: 'Todo',
    dotColor: '#3fb950',
    description: 'Open issues waiting to be started'
  },
  {
    id: 'in_progress',
    title: 'In Progress',
    dotColor: '#d29922',
    description: 'Active work and open pull requests'
  },
  {
    id: 'done',
    title: 'Done',
    dotColor: '#a371f7',
    description: 'Closed issues and merged or closed PRs'
  }
];

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .proj-toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px 16px;
      padding: 16px;
      margin-bottom: 16px;
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
    }
    .proj-title-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }
    .proj-heading {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 16px;
      font-weight: 600;
      color: #e6edf3;
    }
    .proj-heading svg {
      color: #8b949e;
    }
    .proj-progress-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      font-size: 12px;
      color: #8b949e;
    }
    .proj-progress-bar {
      width: 140px;
      height: 8px;
      border-radius: 999px;
      background-color: #21262d;
      border: 1px solid #30363d;
      overflow: hidden;
      display: flex;
    }
    .proj-progress-done {
      background-color: #8957e5;
      height: 100%;
      transition: width 0.2s ease;
    }
    .proj-progress-active {
      background-color: #d29922;
      height: 100%;
      transition: width 0.2s ease;
    }
    .proj-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .proj-search {
      width: 240px;
      max-width: 100%;
    }
    .proj-filter-group {
      display: inline-flex;
      border: 1px solid #30363d;
      border-radius: 6px;
      overflow: hidden;
      background-color: #0d1117;
    }
    .proj-filter-btn {
      padding: 5px 10px;
      font-size: 12px;
      font-weight: 500;
      line-height: 20px;
      border: 0;
      border-right: 1px solid #30363d;
      background: transparent;
      color: #8b949e;
      cursor: pointer;
      transition: background-color 0.12s ease, color 0.12s ease;
    }
    .proj-filter-btn:last-child {
      border-right: 0;
    }
    .proj-filter-btn:hover {
      color: #e6edf3;
      background-color: rgba(177, 186, 196, 0.1);
    }
    .proj-filter-btn.is-active {
      color: #e6edf3;
      background-color: #21262d;
      font-weight: 600;
    }
    .proj-col-title-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .proj-col-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex-shrink: 0;
    }
    .proj-col-desc {
      font-size: 12px;
      color: #8b949e;
      padding: 0 4px 4px;
    }
    .proj-col-cards {
      display: flex;
      flex-direction: column;
      gap: 10px;
      flex: 1;
      min-height: 180px;
    }
    .proj-col-empty {
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: 28px 12px;
      border: 1px dashed #30363d;
      border-radius: 6px;
      color: #8b949e;
      font-size: 12px;
      background-color: rgba(13, 17, 23, 0.45);
    }
    .proj-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      color: #8b949e;
    }
    .proj-card-ref {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .proj-card-num {
      font-family: var(--font-mono, ui-monospace, monospace);
      color: #8b949e;
    }
    .proj-card-labels {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .proj-card-branch {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 1px 6px;
      border-radius: 4px;
      background-color: rgba(88, 166, 255, 0.1);
      border: 1px solid rgba(88, 166, 255, 0.25);
      color: #58a6ff;
      font-family: var(--font-mono, ui-monospace, monospace);
      font-size: 11px;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .proj-card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 6px;
      border-top: 1px solid #21262d;
      font-size: 12px;
      color: #8b949e;
    }
    .proj-card-author {
      color: #8b949e;
      text-decoration: none;
    }
    .proj-card-author:hover {
      color: #58a6ff;
      text-decoration: underline;
    }
    .proj-move-select {
      width: auto;
      min-height: 24px;
      padding: 1px 22px 1px 8px;
      font-size: 11px;
      line-height: 18px;
      background-color: #161b22;
      border-color: #30363d;
      color: #8b949e;
    }
    .proj-move-select:hover,
    .proj-move-select:focus {
      color: #e6edf3;
    }
    .proj-state-open { color: #3fb950; }
    .proj-state-closed { color: #a371f7; }
    .proj-state-pr-closed { color: #f85149; }
    .proj-state-merged { color: #a371f7; }
    @media (max-width: 768px) {
      .proj-search {
        width: 100%;
      }
      .proj-controls {
        width: 100%;
      }
    }
  `;
  document.head.appendChild(style);
}

function safeHexColor(raw) {
  const s = String(raw || '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(s) ? s : '#58a6ff';
}

function hexToRgba(hex, alpha) {
  const clean = safeHexColor(hex).slice(1);
  let r = 88;
  let g = 166;
  let b = 255;
  if (clean.length === 3) {
    r = parseInt(clean[0] + clean[0], 16);
    g = parseInt(clean[1] + clean[1], 16);
    b = parseInt(clean[2] + clean[2], 16);
  } else if (clean.length >= 6) {
    r = parseInt(clean.slice(0, 2), 16);
    g = parseInt(clean.slice(2, 4), 16);
    b = parseInt(clean.slice(4, 6), 16);
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function storageKey(owner, repo) {
  return `gh_project_board:${String(owner).toLowerCase()}/${String(repo).toLowerCase()}`;
}

function loadColumnOverrides(owner, repo) {
  try {
    const raw = localStorage.getItem(storageKey(owner, repo));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveColumnOverrides(owner, repo, overrides) {
  try {
    if (!overrides || Object.keys(overrides).length === 0) {
      localStorage.removeItem(storageKey(owner, repo));
    } else {
      localStorage.setItem(storageKey(owner, repo), JSON.stringify(overrides));
    }
  } catch {
    // Ignore storage quota errors
  }
}

function defaultColumnForItem(item) {
  const state = String(item.state || 'open').toLowerCase();
  if (state === 'closed' || state === 'merged') {
    return 'done';
  }
  if (item.kind === 'pull') {
    return 'in_progress';
  }
  const labels = Array.isArray(item.labels) ? item.labels : [];
  const hasProgressLabel = labels.some((l) => {
    const name = String(l?.name || '').toLowerCase();
    return name === 'in progress' || name === 'wip' || name === 'in-progress' || name === 'review';
  });
  if (hasProgressLabel || (Array.isArray(item.comments) && item.comments.length > 0)) {
    return 'in_progress';
  }
  return 'todo';
}

function buildItems(issues, pulls, overrides) {
  const issueItems = (Array.isArray(issues) ? issues : []).map((iss) => ({
    ...iss,
    kind: 'issue',
    key: `issue:${iss.number}`,
    labels: Array.isArray(iss.labels) ? iss.labels : [],
    comments: Array.isArray(iss.comments) ? iss.comments : []
  }));

  const pullItems = (Array.isArray(pulls) ? pulls : []).map((pr) => ({
    ...pr,
    kind: 'pull',
    key: `pull:${pr.number}`,
    labels: Array.isArray(pr.labels) ? pr.labels : [],
    comments: Array.isArray(pr.comments) ? pr.comments : []
  }));

  const combined = [...issueItems, ...pullItems].sort((a, b) => {
    const timeDiff = new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
    if (timeDiff !== 0) return timeDiff;
    return (Number(b.number) || 0) - (Number(a.number) || 0);
  });

  return combined.map((item) => {
    const override = overrides[item.key];
    const validCol = COLUMNS.some((c) => c.id === override) ? override : null;
    const column = validCol || defaultColumnForItem(item);
    return { ...item, column };
  });
}

function renderCardIcon(item) {
  const state = String(item.state || 'open').toLowerCase();
  if (item.kind === 'pull') {
    if (state === 'merged') {
      return `<span class="proj-state-merged" title="Merged pull request">${icon('pr', 15)}</span>`;
    }
    if (state === 'closed') {
      return `<span class="proj-state-pr-closed" title="Closed pull request">${icon('pr', 15)}</span>`;
    }
    return `<span class="proj-state-open" title="Open pull request">${icon('pr', 15)}</span>`;
  }
  if (state === 'closed') {
    return `<span class="proj-state-closed" title="Closed issue">${icon('issue', 15)}</span>`;
  }
  return `<span class="proj-state-open" title="Open issue">${icon('issue', 15)}</span>`;
}

function renderCardBadge(item) {
  const state = String(item.state || 'open').toLowerCase();
  if (item.kind === 'pull') {
    if (state === 'merged') return `<span class="badge badge-merged">Merged</span>`;
    if (state === 'closed') return `<span class="badge badge-danger">Closed PR</span>`;
    return `<span class="badge badge-open">PR</span>`;
  }
  if (state === 'closed') return `<span class="badge badge-merged">Closed</span>`;
  return `<span class="badge badge-accent">Issue</span>`;
}

function renderLabelPills(labels) {
  if (!Array.isArray(labels) || labels.length === 0) return '';
  return `
    <div class="proj-card-labels">
      ${labels.map((label) => {
        const color = safeHexColor(label?.color);
        const bg = hexToRgba(color, 0.16);
        const border = hexToRgba(color, 0.45);
        return `<span class="label-pill" style="color:${esc(color)};background-color:${esc(bg)};border-color:${esc(border)};">${esc(label?.name || '')}</span>`;
      }).join('')}
    </div>
  `;
}

function renderCard(item, owner, repo) {
  const routeSegment = item.kind === 'pull' ? 'pull' : 'issues';
  const href = `#/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${routeSegment}/${encodeURIComponent(item.number)}`;
  const author = item.author || 'unknown';
  const authorHref = `#/${encodeURIComponent(author)}`;
  const commentCount = Array.isArray(item.comments) ? item.comments.length : 0;

  return `
    <article
      class="kanban-card"
      draggable="true"
      data-card-key="${esc(item.key)}"
      data-kind="${esc(item.kind)}"
      data-number="${esc(item.number)}"
    >
      <div class="proj-card-top">
        <span class="proj-card-ref">
          ${renderCardIcon(item)}
          <span class="proj-card-num">#${esc(item.number)}</span>
        </span>
        ${renderCardBadge(item)}
      </div>

      <div class="kanban-card-title">
        <a href="${esc(href)}">${esc(item.title || 'Untitled')}</a>
      </div>

      ${renderLabelPills(item.labels)}

      ${item.kind === 'pull' && item.head && item.base ? `
        <div>
          <span class="proj-card-branch" title="${esc(`${item.head} -> ${item.base}`)}">
            ${icon('branch', 12)}
            <span>${esc(item.head)} &rarr; ${esc(item.base)}</span>
          </span>
        </div>
      ` : ''}

      <div class="kanban-card-meta">
        <span>
          by <a class="proj-card-author" href="${esc(authorHref)}">${esc(author)}</a>
          &middot; ${esc(timeAgo(item.updatedAt || item.createdAt))}
        </span>
        ${commentCount > 0 ? `<span class="flex items-center gap-1" title="${esc(`${commentCount} comments`)}">${icon('comment', 13)}<span>${esc(commentCount)}</span></span>` : ''}
      </div>

      <div class="proj-card-footer">
        <span class="text-small text-muted">Column</span>
        <select
          class="select proj-move-select"
          data-move-key="${esc(item.key)}"
          aria-label="${esc(`Move #${item.number} to column`)}"
        >
          ${COLUMNS.map((col) => `
            <option value="${esc(col.id)}" ${item.column === col.id ? 'selected' : ''}>${esc(col.title)}</option>
          `).join('')}
        </select>
      </div>
    </article>
  `;
}

export async function renderProjects(el, owner, repo) {
  if (!el) return;
  ensureStyles();

  el.innerHTML = `
    <div id="repo-header-mount"></div>
    <div class="gh-container">
      <div class="gh-card" style="padding: 32px; text-align: center; color: #8b949e;">
        Loading project board...
      </div>
    </div>
  `;

  const base = `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  let repoData;
  let issues = [];
  let pulls = [];

  try {
    const [repoRes, issuesRes, pullsRes] = await Promise.all([
      api(base),
      api(`${base}/issues?state=all`),
      api(`${base}/pulls?state=all`).catch(() => [])
    ]);
    repoData = repoRes;
    issues = Array.isArray(issuesRes) ? issuesRes : [];
    pulls = Array.isArray(pullsRes) ? pullsRes : [];
  } catch (err) {
    el.innerHTML = `
      <div class="gh-container">
        ${emptyState(
          'Unable to load project board',
          err?.message || 'Repository or issues could not be fetched.',
          `<a class="btn" href="#/${esc(encodeURIComponent(owner))}/${esc(encodeURIComponent(repo))}">Back to repository</a>`
        )}
      </div>
    `;
    return;
  }

  const resolvedOwner = typeof repoData.owner === 'string'
    ? repoData.owner
    : (repoData.owner?.login || owner);
  const resolvedRepo = repoData.name || repo;

  const openIssuesCount = issues.filter((i) => String(i.state || 'open').toLowerCase() === 'open').length;
  const openPullsCount = pulls.filter((p) => String(p.state || 'open').toLowerCase() === 'open').length;

  const headerMount = el.querySelector('#repo-header-mount');
  renderRepoHeader(headerMount, repoData, 'projects', {
    issues: openIssuesCount,
    pulls: openPullsCount,
    projects: 1
  });

  const boardMount = document.createElement('div');
  boardMount.className = 'gh-container';
  el.innerHTML = '';
  el.appendChild(headerMount);
  el.appendChild(boardMount);

  const uiState = {
    query: '',
    kindFilter: 'all',
    labelFilter: '',
    overrides: loadColumnOverrides(resolvedOwner, resolvedRepo),
    dragKey: null
  };

  function getAllLabels(items) {
    const names = new Set();
    for (const item of items) {
      for (const lbl of item.labels || []) {
        if (lbl?.name) names.add(lbl.name);
      }
    }
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }

  function applyFilters(items) {
    const q = uiState.query.trim().toLowerCase();
    return items.filter((item) => {
      if (uiState.kindFilter !== 'all' && item.kind !== uiState.kindFilter) return false;
      if (uiState.labelFilter) {
        const hasLabel = (item.labels || []).some(
          (l) => String(l?.name || '').toLowerCase() === uiState.labelFilter.toLowerCase()
        );
        if (!hasLabel) return false;
      }
      if (q) {
        const numMatch = `#${item.number}`.includes(q) || String(item.number) === q;
        const titleMatch = String(item.title || '').toLowerCase().includes(q);
        const authorMatch = String(item.author || '').toLowerCase().includes(q);
        const labelMatch = (item.labels || []).some((l) => String(l?.name || '').toLowerCase().includes(q));
        if (!numMatch && !titleMatch && !authorMatch && !labelMatch) return false;
      }
      return true;
    });
  }

  async function moveItemToColumn(key, targetCol) {
    const allItems = buildItems(issues, pulls, uiState.overrides);
    const targetItem = allItems.find((it) => it.key === key);
    if (!targetItem || targetItem.column === targetCol) return;

    uiState.overrides[key] = targetCol;
    saveColumnOverrides(resolvedOwner, resolvedRepo, uiState.overrides);

    const colObj = COLUMNS.find((c) => c.id === targetCol);
    const currentState = String(targetItem.state || 'open').toLowerCase();
    const shouldClose = targetCol === 'done' && currentState === 'open';
    const shouldReopen = targetCol !== 'done' && currentState === 'closed';

    if (shouldClose || shouldReopen) {
      const nextState = shouldClose ? 'closed' : 'open';
      const endpoint = targetItem.kind === 'pull'
        ? `${base}/pulls/${encodeURIComponent(targetItem.number)}`
        : `${base}/issues/${encodeURIComponent(targetItem.number)}`;
      try {
        const updated = await api(endpoint, {
          method: 'PATCH',
          body: { state: nextState }
        });
        if (targetItem.kind === 'pull') {
          const idx = pulls.findIndex((p) => Number(p.number) === Number(targetItem.number));
          if (idx >= 0) pulls[idx] = { ...pulls[idx], ...updated };
        } else {
          const idx = issues.findIndex((i) => Number(i.number) === Number(targetItem.number));
          if (idx >= 0) issues[idx] = { ...issues[idx], ...updated };
        }
        toast(`Moved #${targetItem.number} to ${colObj?.title || targetCol} (${nextState})`, 'success');
      } catch (err) {
        toast(`Moved #${targetItem.number} locally; state sync failed: ${err?.message || 'error'}`, 'warning');
      }
    } else {
      toast(`Moved #${targetItem.number} to ${colObj?.title || targetCol}`, 'info');
    }

    const updatedOpenIssues = issues.filter((i) => String(i.state || 'open').toLowerCase() === 'open').length;
    const updatedOpenPulls = pulls.filter((p) => String(p.state || 'open').toLowerCase() === 'open').length;
    renderRepoHeader(headerMount, repoData, 'projects', {
      issues: updatedOpenIssues,
      pulls: updatedOpenPulls,
      projects: 1
    });

    renderBoard();
  }

  function renderBoard() {
    const allItems = buildItems(issues, pulls, uiState.overrides);
    const filteredItems = applyFilters(allItems);
    const allLabels = getAllLabels(allItems);

    const totalCount = allItems.length;
    const doneCount = allItems.filter((it) => it.column === 'done').length;
    const activeCount = allItems.filter((it) => it.column === 'in_progress').length;
    const donePct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
    const activePct = totalCount > 0 ? Math.round((activeCount / totalCount) * 100) : 0;
    const hasOverrides = Object.keys(uiState.overrides).length > 0;
    const newIssueHref = `#/${encodeURIComponent(resolvedOwner)}/${encodeURIComponent(resolvedRepo)}/issues/new`;

    boardMount.innerHTML = `
      <div class="proj-toolbar">
        <div class="proj-title-group">
          <div class="proj-heading">
            ${icon('table', 16)}
            <span>${esc(resolvedRepo)} Project Board</span>
            <span class="badge">${esc(totalCount)}</span>
          </div>
          <div class="proj-progress-wrap">
            <div class="proj-progress-bar" title="${esc(`${doneCount} done, ${activeCount} in progress of ${totalCount} items`)}">
              <div class="proj-progress-done" style="width:${donePct}%;"></div>
              <div class="proj-progress-active" style="width:${activePct}%;"></div>
            </div>
            <span>${esc(donePct)}% complete (${esc(doneCount)}/${esc(totalCount)})</span>
          </div>
        </div>

        <div class="proj-controls">
          <input
            type="search"
            id="proj-search-input"
            class="input proj-search"
            placeholder="Filter by title, #number, author..."
            value="${esc(uiState.query)}"
            aria-label="Filter project cards"
          />

          <div class="proj-filter-group" role="group" aria-label="Filter by item type">
            <button type="button" class="proj-filter-btn ${uiState.kindFilter === 'all' ? 'is-active' : ''}" data-kind-filter="all">All</button>
            <button type="button" class="proj-filter-btn ${uiState.kindFilter === 'issue' ? 'is-active' : ''}" data-kind-filter="issue">Issues</button>
            <button type="button" class="proj-filter-btn ${uiState.kindFilter === 'pull' ? 'is-active' : ''}" data-kind-filter="pull">Pull requests</button>
          </div>

          ${allLabels.length > 0 ? `
            <select id="proj-label-select" class="select" style="width:auto;" aria-label="Filter by label">
              <option value="">All labels</option>
              ${allLabels.map((name) => `
                <option value="${esc(name)}" ${uiState.labelFilter === name ? 'selected' : ''}>${esc(name)}</option>
              `).join('')}
            </select>
          ` : ''}

          ${hasOverrides ? `
            <button type="button" id="proj-reset-btn" class="btn btn-sm" title="Reset custom column placements">Reset board</button>
          ` : ''}

          <a href="${esc(newIssueHref)}" class="btn btn-primary btn-sm">
            ${icon('plus', 14)}
            <span>New issue</span>
          </a>
        </div>
      </div>

      ${totalCount === 0 ? `
        <div class="mb-3">
          ${emptyState(
            'No issues or pull requests yet',
            'Cards on this Kanban board are populated from repository issues and pull requests.',
            `<a class="btn btn-primary" href="${esc(newIssueHref)}">Create first issue</a>`
          )}
        </div>
      ` : ''}

      <div class="kanban-grid">
        ${COLUMNS.map((col) => {
          const colItems = filteredItems.filter((it) => it.column === col.id);
          return `
            <section class="kanban-col" data-col-id="${esc(col.id)}" aria-label="${esc(col.title)} column">
              <div class="kanban-col-header">
                <div class="proj-col-title-wrap">
                  <span class="proj-col-dot" style="background-color:${esc(col.dotColor)};"></span>
                  <span>${esc(col.title)}</span>
                </div>
                <span class="kanban-col-count">${esc(colItems.length)}</span>
              </div>
              <div class="proj-col-desc">${esc(col.description)}</div>
              <div class="proj-col-cards" data-col-drop="${esc(col.id)}">
                ${colItems.length > 0
                  ? colItems.map((item) => renderCard(item, resolvedOwner, resolvedRepo)).join('')
                  : `<div class="proj-col-empty">Drop cards here or move items into ${esc(col.title)}</div>`
                }
              </div>
            </section>
          `;
        }).join('')}
      </div>
    `;

    const searchInput = boardMount.querySelector('#proj-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const pos = e.target.selectionStart;
        uiState.query = e.target.value;
        renderBoard();
        const nextInput = boardMount.querySelector('#proj-search-input');
        if (nextInput) {
          nextInput.focus();
          if (typeof pos === 'number') nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    boardMount.querySelectorAll('[data-kind-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.kindFilter = btn.getAttribute('data-kind-filter') || 'all';
        renderBoard();
      });
    });

    const labelSelect = boardMount.querySelector('#proj-label-select');
    if (labelSelect) {
      labelSelect.addEventListener('change', (e) => {
        uiState.labelFilter = e.target.value;
        renderBoard();
      });
    }

    const resetBtn = boardMount.querySelector('#proj-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        uiState.overrides = {};
        saveColumnOverrides(resolvedOwner, resolvedRepo, {});
        toast('Board layout reset to issue & PR status', 'info');
        renderBoard();
      });
    }

    boardMount.querySelectorAll('[data-move-key]').forEach((selectEl) => {
      selectEl.addEventListener('change', (e) => {
        const key = selectEl.getAttribute('data-move-key');
        const nextCol = e.target.value;
        if (key && nextCol) moveItemToColumn(key, nextCol);
      });
    });

    boardMount.querySelectorAll('.kanban-card[draggable="true"]').forEach((cardEl) => {
      cardEl.addEventListener('dragstart', (e) => {
        const key = cardEl.getAttribute('data-card-key');
        uiState.dragKey = key;
        cardEl.classList.add('is-dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', key || '');
        }
      });

      cardEl.addEventListener('dragend', () => {
        uiState.dragKey = null;
        cardEl.classList.remove('is-dragging');
        boardMount.querySelectorAll('.kanban-col.is-drag-over').forEach((colEl) => {
          colEl.classList.remove('is-drag-over');
        });
      });
    });

    boardMount.querySelectorAll('.kanban-col[data-col-id]').forEach((colEl) => {
      const colId = colEl.getAttribute('data-col-id');

      colEl.addEventListener('dragover', (e) => {
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        colEl.classList.add('is-drag-over');
      });

      colEl.addEventListener('dragleave', (e) => {
        if (!colEl.contains(e.relatedTarget)) {
          colEl.classList.remove('is-drag-over');
        }
      });

      colEl.addEventListener('drop', (e) => {
        e.preventDefault();
        colEl.classList.remove('is-drag-over');
        const droppedKey = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || uiState.dragKey;
        if (droppedKey && colId) {
          moveItemToColumn(droppedKey, colId);
        }
      });
    });
  }

  renderBoard();
}
