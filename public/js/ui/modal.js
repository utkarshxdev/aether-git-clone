import { api, esc, timeAgo } from '../core/api.js';

const STYLE_ID = 'gh-command-palette-styles';

const ICONS = {
  search: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z"></path></svg>`,
  repo: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"></path></svg>`,
  issueOpen: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"></path><path d="M8 0a8 8 0 1 1 0 16A8 8 0 0 1 8 0ZM1.5 8a6.5 6.5 0 1 0 13 0 6.5 6.5 0 0 0-13 0Z"></path></svg>`,
  issueClosed: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M11.28 6.78a.75.75 0 0 0-1.06-1.06L7.25 8.69 5.78 7.22a.75.75 0 0 0-1.06 1.06l2 2a.75.75 0 0 0 1.06 0l3.5-3.5Z"></path><path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0Zm-1.5 0a6.5 6.5 0 1 0-13 0 6.5 6.5 0 0 0 13 0Z"></path></svg>`,
  user: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M10.561 8.073a6.005 6.005 0 0 1 3.432 5.142.75.75 0 1 1-1.498.07 4.5 4.5 0 0 0-8.99 0 .75.75 0 0 1-1.498-.07 6.004 6.004 0 0 1 3.431-5.142 3.999 3.999 0 1 1 5.123 0ZM10.5 5a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z"></path></svg>`,
  arrowRight: `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8.22 2.97a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042l2.97-2.97H3.75a.75.75 0 0 1 0-1.5h7.44L8.22 4.03a.75.75 0 0 1 0-1.06Z"></path></svg>`,
  close: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.749.749 0 0 1 1.275.326.749.749 0 0 1-.215.734L9.06 8l3.22 3.22a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L8 9.06l-3.22 3.22a.751.751 0 0 1-1.042-.018.751.751 0 0 1-.018-1.042L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06Z"></path></svg>`,
  star: `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"></path></svg>`
};

const QUICK_LINKS = [
  { id: 'home', title: 'Dashboard', subtitle: 'Go to your home feed', href: '#/', badge: 'Page' },
  { id: 'explore', title: 'Explore repositories', subtitle: 'Browse trending projects and topics', href: '#/explore', badge: 'Page' },
  { id: 'new-repo', title: 'Create a new repository', subtitle: 'Start a new code repository', href: '#/new', badge: 'Action' },
  { id: 'notifications', title: 'Notifications', subtitle: 'View mentions, issues, and reviews', href: '#/notifications', badge: 'Page' },
  { id: 'gists', title: 'Gists', subtitle: 'Browse and manage code snippets', href: '#/gists', badge: 'Page' }
];

const state = {
  initialized: false,
  isOpen: false,
  query: '',
  loading: false,
  error: '',
  items: [],
  activeIndex: 0,
  debounceTimer: null,
  requestSeq: 0,
  abortController: null,
  previousFocus: null
};

function ensureStyles() {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gh-cmd-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(1, 4, 9, 0.72);
      backdrop-filter: blur(2px);
      display: flex;
      align-items: flex-start;
      justify-content: center;
      padding: 10vh 16px 24px;
    }
    .gh-cmd-dialog {
      width: 100%;
      max-width: 640px;
      background: var(--bg-subtle, #161b22);
      color: var(--fg-default, #e6edf3);
      border: 1px solid var(--border-default, #30363d);
      border-radius: var(--radius-lg, 12px);
      box-shadow: 0 16px 48px rgba(1, 4, 9, 0.85);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      max-height: 75vh;
    }
    .gh-cmd-header {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      background: var(--bg-canvas, #0d1117);
      border-bottom: 1px solid var(--border-default, #30363d);
    }
    .gh-cmd-search-icon {
      color: var(--fg-muted, #8b949e);
      display: inline-flex;
      flex-shrink: 0;
    }
    .gh-cmd-input {
      flex: 1;
      min-width: 0;
      background: transparent;
      border: 0;
      outline: none;
      color: var(--fg-default, #e6edf3);
      font-size: 14px;
      line-height: 20px;
    }
    .gh-cmd-input::placeholder {
      color: var(--fg-muted, #8b949e);
    }
    .gh-cmd-clear,
    .gh-cmd-close {
      background: transparent;
      border: 1px solid transparent;
      border-radius: 6px;
      color: var(--fg-muted, #8b949e);
      padding: 4px 6px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 12px;
    }
    .gh-cmd-clear:hover,
    .gh-cmd-close:hover {
      color: var(--fg-default, #e6edf3);
      background: rgba(177, 186, 196, 0.12);
      border-color: var(--border-default, #30363d);
    }
    .gh-cmd-body {
      overflow-y: auto;
      padding: 8px;
      background: var(--bg-subtle, #161b22);
    }
    .gh-cmd-group-title {
      padding: 6px 10px 4px;
      font-size: 12px;
      font-weight: 600;
      color: var(--fg-muted, #8b949e);
      letter-spacing: 0.01em;
    }
    .gh-cmd-item {
      width: 100%;
      text-align: left;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 6px;
      padding: 8px 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      color: var(--fg-default, #e6edf3);
      transition: background 0.1s ease, border-color 0.1s ease;
    }
    .gh-cmd-item:hover,
    .gh-cmd-item.is-active {
      background: rgba(56, 139, 253, 0.12);
      border-color: rgba(88, 166, 255, 0.35);
    }
    .gh-cmd-item-main {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      flex: 1;
    }
    .gh-cmd-item-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      color: var(--fg-muted, #8b949e);
    }
    .gh-cmd-item-icon.is-open {
      color: var(--success-fg, #3fb950);
    }
    .gh-cmd-item-icon.is-closed {
      color: var(--danger-fg, #f85149);
    }
    .gh-cmd-item-icon.is-link {
      color: var(--accent-fg, #58a6ff);
    }
    .gh-cmd-avatar {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      object-fit: cover;
      border: 1px solid var(--border-default, #30363d);
      flex-shrink: 0;
    }
    .gh-cmd-item-text {
      min-width: 0;
      flex: 1;
    }
    .gh-cmd-item-title {
      font-size: 13px;
      font-weight: 600;
      color: var(--fg-default, #e6edf3);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .gh-cmd-item.is-active .gh-cmd-item-title {
      color: var(--accent-fg, #58a6ff);
    }
    .gh-cmd-item-sub {
      font-size: 12px;
      color: var(--fg-muted, #8b949e);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .gh-cmd-item-meta {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
      font-size: 12px;
      color: var(--fg-muted, #8b949e);
    }
    .gh-cmd-badge {
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 500;
      border: 1px solid var(--border-default, #30363d);
      background: var(--bg-canvas, #0d1117);
      color: var(--fg-muted, #8b949e);
    }
    .gh-cmd-badge.is-primary {
      background: rgba(35, 134, 54, 0.2);
      border-color: var(--success-emphasis, #238636);
      color: #3fb950;
    }
    .gh-cmd-badge.is-danger {
      background: rgba(248, 81, 73, 0.15);
      border-color: var(--danger-fg, #f85149);
      color: var(--danger-fg, #f85149);
    }
    .gh-cmd-status {
      padding: 20px 12px;
      text-align: center;
      color: var(--fg-muted, #8b949e);
      font-size: 13px;
    }
    .gh-cmd-status.is-error {
      color: var(--danger-fg, #f85149);
    }
    .gh-cmd-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 14px;
      background: var(--bg-canvas, #0d1117);
      border-top: 1px solid var(--border-default, #30363d);
      font-size: 12px;
      color: var(--fg-muted, #8b949e);
      flex-wrap: wrap;
    }
    .gh-cmd-hints {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .gh-cmd-kbd {
      display: inline-block;
      padding: 1px 5px;
      font-size: 11px;
      line-height: 14px;
      color: var(--fg-default, #e6edf3);
      background: var(--bg-subtle, #161b22);
      border: 1px solid var(--border-default, #30363d);
      border-radius: 4px;
      font-family: var(--font-mono, monospace);
    }
  `;
  document.head.appendChild(style);
}

function getModalRoot() {
  return document.getElementById('modal-root') || document.body;
}

function isEditableElement(el) {
  if (!el) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  return false;
}

function parseRepoSlug(item) {
  if (!item) return { owner: '', name: '' };
  if (item.full_name && String(item.full_name).includes('/')) {
    const [owner, name] = String(item.full_name).split('/');
    return { owner, name };
  }
  const owner = typeof item.owner === 'string' ? item.owner : (item.owner?.login || '');
  const name = item.name || item.repo || '';
  return { owner, name };
}

function normalizeIssueItem(issue) {
  const repoObj = typeof issue.repository === 'object' ? issue.repository
    : typeof issue.repo === 'object' ? issue.repo : null;
  let owner = typeof issue.owner === 'string' ? issue.owner : (issue.owner?.login || '');
  let repoName = typeof issue.repo === 'string' ? issue.repo : (issue.repoName || '');

  if (repoObj) {
    const parsed = parseRepoSlug(repoObj);
    owner = owner || parsed.owner;
    repoName = repoName || parsed.name;
  } else if (typeof issue.repo_full_name === 'string' && issue.repo_full_name.includes('/')) {
    const [o, r] = issue.repo_full_name.split('/');
    owner = owner || o;
    repoName = repoName || r;
  } else if (typeof issue.repository === 'string' && issue.repository.includes('/')) {
    const [o, r] = issue.repository.split('/');
    owner = owner || o;
    repoName = repoName || r;
  } else if (typeof issue.repo === 'string' && issue.repo.includes('/')) {
    const [o, r] = issue.repo.split('/');
    owner = owner || o;
    repoName = repoName || r;
  }

  const number = issue.number ?? issue.id;
  const isPull = Boolean(issue.is_pull || issue.pull_request || issue.type === 'pull');
  const routeSeg = isPull ? 'pull' : 'issues';
  const href = owner && repoName && number !== undefined
    ? `#/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/${routeSeg}/${encodeURIComponent(number)}`
    : `#/explore?q=${encodeURIComponent(issue.title || state.query)}`;

  const stateLabel = (issue.state || 'open').toLowerCase();
  const repoPrefix = owner && repoName ? `${owner}/${repoName}` : '';
  return {
    kind: 'issue',
    group: 'Issues',
    title: issue.title || `Issue #${number}`,
    subtitle: `${repoPrefix ? repoPrefix + ' ' : ''}#${number ?? ''} · ${timeAgo(issue.updated_at || issue.created_at)}`,
    href,
    state: stateLabel,
    badge: stateLabel === 'open' ? 'Open' : 'Closed'
  };
}

function normalizeSearchPayload(data, query) {
  const payload = data?.results && !Array.isArray(data.results) ? data.results : data || {};
  let rawRepos = payload.repos || payload.repositories || [];
  let rawIssues = payload.issues || [];
  let rawUsers = payload.users || [];

  if (Array.isArray(data)) {
    rawRepos = data.filter((x) => x.type === 'repo' || x.type === 'repository');
    rawIssues = data.filter((x) => x.type === 'issue' || x.type === 'pull');
    rawUsers = data.filter((x) => x.type === 'user' || x.type === 'org');
  }

  const items = [];

  for (const r of rawRepos.slice(0, 6)) {
    const { owner, name } = parseRepoSlug(r);
    if (!owner || !name) continue;
    items.push({
      kind: 'repo',
      group: 'Repositories',
      title: `${owner}/${name}`,
      subtitle: r.description || r.language || 'Repository',
      href: `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`,
      stars: r.stars ?? r.stargazers_count,
      language: r.language || '',
      badge: r.private ? 'Private' : 'Repo'
    });
  }

  for (const issue of rawIssues.slice(0, 6)) {
    items.push(normalizeIssueItem(issue));
  }

  for (const u of rawUsers.slice(0, 5)) {
    const login = u.login || u.username || '';
    if (!login) continue;
    const isOrg = String(u.type || '').toLowerCase() === 'organization' || Boolean(u.is_org);
    items.push({
      kind: 'user',
      group: 'Users',
      title: u.name ? `${u.name} (@${login})` : `@${login}`,
      subtitle: u.bio || (isOrg ? 'Organization' : 'User profile'),
      href: isOrg ? `#/orgs/${encodeURIComponent(login)}` : `#/${encodeURIComponent(login)}`,
      avatar: u.avatar_url || '',
      badge: isOrg ? 'Org' : 'User'
    });
  }

  if (query.trim()) {
    items.push({
      kind: 'search-all',
      group: 'Search',
      title: `Search all results for "${query.trim()}"`,
      subtitle: 'Open full search results page',
      href: `#/explore?q=${encodeURIComponent(query.trim())}`,
      badge: 'Explore'
    });
  }

  return items;
}

function buildQuickItems() {
  return QUICK_LINKS.map((item) => ({
    kind: 'nav',
    group: 'Jump to',
    title: item.title,
    subtitle: item.subtitle,
    href: item.href,
    badge: item.badge
  }));
}

function navigateToItem(item) {
  if (!item?.href) return;
  window.location.hash = item.href;
  closeModal();
}

function renderItemIcon(item) {
  if (item.kind === 'repo') {
    return `<span class="gh-cmd-item-icon">${ICONS.repo}</span>`;
  }
  if (item.kind === 'issue') {
    const isOpen = item.state === 'open';
    return `<span class="gh-cmd-item-icon ${isOpen ? 'is-open' : 'is-closed'}">${isOpen ? ICONS.issueOpen : ICONS.issueClosed}</span>`;
  }
  if (item.kind === 'user') {
    if (item.avatar) {
      return `<img class="gh-cmd-avatar" src="${esc(item.avatar)}" alt="" />`;
    }
    return `<span class="gh-cmd-item-icon">${ICONS.user}</span>`;
  }
  if (item.kind === 'search-all') {
    return `<span class="gh-cmd-item-icon is-link">${ICONS.search}</span>`;
  }
  return `<span class="gh-cmd-item-icon">${ICONS.arrowRight}</span>`;
}

function renderResults() {
  const body = document.getElementById('gh-cmd-body');
  if (!body) return;

  if (state.loading && state.items.length === 0) {
    body.innerHTML = `<div class="gh-cmd-status">Searching repositories, issues, and users...</div>`;
    return;
  }

  if (state.error) {
    body.innerHTML = `<div class="gh-cmd-status is-error">${esc(state.error)}</div>`;
    return;
  }

  if (state.items.length === 0) {
    body.innerHTML = `<div class="gh-cmd-status">No matching repositories, issues, or users found.</div>`;
    return;
  }

  let html = '';
  let lastGroup = '';
  state.items.forEach((item, idx) => {
    if (item.group !== lastGroup) {
      lastGroup = item.group;
      html += `<div class="gh-cmd-group-title">${esc(item.group)}</div>`;
    }
    const activeClass = idx === state.activeIndex ? ' is-active' : '';
    const badgeClass = item.kind === 'issue'
      ? (item.state === 'open' ? ' is-primary' : ' is-danger')
      : '';
    const starsHtml = item.kind === 'repo' && typeof item.stars === 'number'
      ? `<span class="flex items-center gap-1">${ICONS.star}<span>${item.stars}</span></span>`
      : '';

    html += `
      <button type="button" class="gh-cmd-item${activeClass}" data-cmd-index="${idx}" role="option" aria-selected="${idx === state.activeIndex}">
        <span class="gh-cmd-item-main">
          ${renderItemIcon(item)}
          <span class="gh-cmd-item-text">
            <div class="gh-cmd-item-title">${esc(item.title)}</div>
            <div class="gh-cmd-item-sub">${esc(item.subtitle)}</div>
          </span>
        </span>
        <span class="gh-cmd-item-meta">
          ${starsHtml}
          ${item.badge ? `<span class="gh-cmd-badge${badgeClass}">${esc(item.badge)}</span>` : ''}
        </span>
      </button>
    `;
  });

  body.innerHTML = html;

  body.querySelectorAll('[data-cmd-index]').forEach((btn) => {
    btn.addEventListener('mouseenter', () => {
      const idx = Number(btn.getAttribute('data-cmd-index'));
      if (!Number.isNaN(idx) && idx !== state.activeIndex) {
        state.activeIndex = idx;
        updateActiveItemUI();
      }
    });
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-cmd-index'));
      const item = state.items[idx];
      if (item) navigateToItem(item);
    });
  });
}

function updateActiveItemUI() {
  const body = document.getElementById('gh-cmd-body');
  if (!body) return;
  const buttons = body.querySelectorAll('[data-cmd-index]');
  buttons.forEach((btn) => {
    const idx = Number(btn.getAttribute('data-cmd-index'));
    const active = idx === state.activeIndex;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
    if (active) {
      btn.scrollIntoView({ block: 'nearest' });
    }
  });
}

async function runSearch(query) {
  const trimmed = query.trim();
  if (state.abortController) {
    state.abortController.abort();
    state.abortController = null;
  }

  if (!trimmed) {
    state.loading = false;
    state.error = '';
    state.items = buildQuickItems();
    state.activeIndex = 0;
    renderResults();
    return;
  }

  const seq = ++state.requestSeq;
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  state.abortController = controller;
  state.loading = true;
  state.error = '';
  renderResults();

  try {
    const data = await api(`/api/search?q=${encodeURIComponent(trimmed)}`, controller ? { signal: controller.signal } : {});
    if (seq !== state.requestSeq || !state.isOpen) return;
    state.loading = false;
    state.error = '';
    state.items = normalizeSearchPayload(data, trimmed);
    state.activeIndex = 0;
    renderResults();
  } catch (err) {
    if (err?.name === 'AbortError' || seq !== state.requestSeq || !state.isOpen) return;
    state.loading = false;
    state.error = err?.message || 'Search request failed';
    state.items = normalizeSearchPayload({}, trimmed);
    state.activeIndex = 0;
    renderResults();
  }
}

function scheduleSearch(query) {
  state.query = query;
  clearTimeout(state.debounceTimer);
  if (!query.trim()) {
    runSearch('');
    return;
  }
  state.debounceTimer = setTimeout(() => {
    runSearch(query);
  }, 150);
}

function renderModalShell() {
  const root = getModalRoot();
  root.innerHTML = `
    <div id="gh-cmd-backdrop" class="gh-cmd-backdrop" role="dialog" aria-modal="true" aria-label="Command palette">
      <div class="gh-cmd-dialog">
        <div class="gh-cmd-header">
          <span class="gh-cmd-search-icon">${ICONS.search}</span>
          <input
            id="gh-cmd-input"
            class="gh-cmd-input"
            type="text"
            value="${esc(state.query)}"
            placeholder="Search repositories, issues, users, or jump to pages..."
            autocomplete="off"
            spellcheck="false"
            aria-label="Search GitHub"
          />
          <button type="button" id="gh-cmd-clear" class="gh-cmd-clear" title="Clear query" ${state.query ? '' : 'hidden'}>Clear</button>
          <button type="button" id="gh-cmd-close" class="gh-cmd-close" title="Close (Esc)" aria-label="Close modal">${ICONS.close}</button>
        </div>
        <div id="gh-cmd-body" class="gh-cmd-body" role="listbox"></div>
        <div class="gh-cmd-footer">
          <div class="gh-cmd-hints">
            <span><kbd class="gh-cmd-kbd">↑</kbd> <kbd class="gh-cmd-kbd">↓</kbd> navigate</span>
            <span><kbd class="gh-cmd-kbd">↵</kbd> open</span>
            <span><kbd class="gh-cmd-kbd">esc</kbd> close</span>
          </div>
          <span><kbd class="gh-cmd-kbd">⌘K</kbd> / <kbd class="gh-cmd-kbd">/</kbd></span>
        </div>
      </div>
    </div>
  `;

  const backdrop = document.getElementById('gh-cmd-backdrop');
  const input = document.getElementById('gh-cmd-input');
  const clearBtn = document.getElementById('gh-cmd-clear');
  const closeBtn = document.getElementById('gh-cmd-close');

  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });

  closeBtn.addEventListener('click', () => closeModal());

  clearBtn.addEventListener('click', () => {
    input.value = '';
    clearBtn.hidden = true;
    scheduleSearch('');
    input.focus();
  });

  input.addEventListener('input', (e) => {
    const val = e.target.value;
    clearBtn.hidden = !val;
    scheduleSearch(val);
  });

  input.focus();
  input.select();
}

export function openSearchModal(initialQuery = '') {
  ensureStyles();
  if (!state.isOpen) {
    state.previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }
  state.isOpen = true;
  state.query = typeof initialQuery === 'string' ? initialQuery : '';
  state.error = '';
  state.activeIndex = 0;

  renderModalShell();
  runSearch(state.query);
}

export function closeModal() {
  if (!state.isOpen) return;
  state.isOpen = false;
  clearTimeout(state.debounceTimer);
  if (state.abortController) {
    state.abortController.abort();
    state.abortController = null;
  }
  const root = getModalRoot();
  if (root === document.body) {
    const backdrop = document.getElementById('gh-cmd-backdrop');
    if (backdrop) backdrop.remove();
  } else {
    root.innerHTML = '';
  }
  if (state.previousFocus && typeof state.previousFocus.focus === 'function') {
    state.previousFocus.focus();
  }
  state.previousFocus = null;
}

export function initModal() {
  ensureStyles();
  if (state.initialized) return;
  state.initialized = true;

  document.addEventListener('keydown', (e) => {
    const key = e.key || '';
    const lowerKey = key.toLowerCase();
    const isCmdOrCtrlK = (e.metaKey || e.ctrlKey) && !e.altKey && lowerKey === 'k';

    if (isCmdOrCtrlK) {
      e.preventDefault();
      if (state.isOpen) closeModal();
      else openSearchModal();
      return;
    }

    if (!state.isOpen) {
      if (key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey && !isEditableElement(document.activeElement)) {
        e.preventDefault();
        openSearchModal();
      }
      return;
    }

    if (key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }

    if (key === 'ArrowDown') {
      e.preventDefault();
      if (state.items.length > 0) {
        state.activeIndex = (state.activeIndex + 1) % state.items.length;
        updateActiveItemUI();
      }
      return;
    }

    if (key === 'ArrowUp') {
      e.preventDefault();
      if (state.items.length > 0) {
        state.activeIndex = (state.activeIndex - 1 + state.items.length) % state.items.length;
        updateActiveItemUI();
      }
      return;
    }

    if (key === 'Enter') {
      const target = state.items[state.activeIndex];
      if (target) {
        e.preventDefault();
        navigateToItem(target);
      } else if (state.query.trim()) {
        e.preventDefault();
        window.location.hash = `#/explore?q=${encodeURIComponent(state.query.trim())}`;
        closeModal();
      }
    }
  });
}
