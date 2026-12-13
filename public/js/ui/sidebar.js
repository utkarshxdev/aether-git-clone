import { esc } from '../core/api.js';

const STYLE_ID = 'gh-sidebar-styles';

const ICON_REPO = `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8ZM5 12.25a.25.25 0 0 1 .25-.25h3.5a.25.25 0 0 1 .25.25v3.25a.25.25 0 0 1-.4.2l-1.45-1.087a.249.249 0 0 0-.3 0L5.4 15.7a.25.25 0 0 1-.4-.2Z"></path></svg>`;

const ICON_LOCK = `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M4 4a4 4 0 0 1 8 0v2h.25c.966 0 1.75.784 1.75 1.75v5.5A1.75 1.75 0 0 1 12.25 15h-8.5A1.75 1.75 0 0 1 2 13.25v-5.5C2 6.784 2.784 6 3.75 6H4Zm8.25 3.5h-8.5a.25.25 0 0 0-.25.25v5.5c0 .138.112.25.25.25h8.5a.25.25 0 0 0 .25-.25v-5.5a.25.25 0 0 0-.25-.25ZM10.5 6V4a2.5 2.5 0 1 0-5 0v2Z"></path></svg>`;

const ICON_REPO_BOOK = `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8Z"></path></svg>`;

const ICON_SEARCH = `<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z"></path></svg>`;

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gh-sidebar {
      background: #0d1117;
      border-right: 1px solid #30363d;
      color: #e6edf3;
      padding: 20px 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      min-width: 260px;
      box-sizing: border-box;
    }
    .gh-sidebar-user {
      display: flex;
      align-items: center;
      gap: 8px;
      padding-bottom: 12px;
      border-bottom: 1px solid #30363d;
      font-size: 14px;
      font-weight: 600;
      color: #e6edf3;
    }
    .gh-sidebar-avatar {
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: #161b22;
      border: 1px solid #30363d;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 600;
      color: #e6edf3;
      flex-shrink: 0;
      overflow: hidden;
      text-transform: uppercase;
    }
    .gh-sidebar-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .gh-sidebar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .gh-sidebar-title {
      margin: 0;
      font-size: 14px;
      font-weight: 600;
      color: #e6edf3;
      line-height: 1.4;
    }
    .gh-sidebar-new-btn {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
      color: #ffffff;
      background-color: #238636;
      border: 1px solid rgba(240, 246, 252, 0.1);
      border-radius: 6px;
      text-decoration: none;
      cursor: pointer;
      white-space: nowrap;
      transition: background-color 0.12s ease;
    }
    .gh-sidebar-new-btn:hover {
      background-color: #2ea043;
      text-decoration: none;
    }
    .gh-sidebar-filter-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }
    .gh-sidebar-filter-icon {
      position: absolute;
      left: 10px;
      color: #8b949e;
      pointer-events: none;
      display: inline-flex;
    }
    .gh-sidebar-filter {
      width: 100%;
      box-sizing: border-box;
      padding: 6px 12px 6px 30px;
      font-size: 13px;
      line-height: 20px;
      color: #e6edf3;
      background-color: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
      outline: none;
      transition: border-color 0.12s ease, box-shadow 0.12s ease;
    }
    .gh-sidebar-filter::placeholder {
      color: #8b949e;
    }
    .gh-sidebar-filter:focus {
      border-color: #58a6ff;
      box-shadow: 0 0 0 3px rgba(88, 166, 255, 0.15);
    }
    .gh-sidebar-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .gh-sidebar-item-link {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 5px 8px;
      border-radius: 6px;
      color: #e6edf3;
      text-decoration: none;
      font-size: 14px;
      line-height: 20px;
      transition: background-color 0.12s ease;
    }
    .gh-sidebar-item-link:hover {
      background-color: #161b22;
      color: #58a6ff;
      text-decoration: none;
    }
    .gh-sidebar-item-link.is-active {
      background-color: #161b22;
      font-weight: 600;
      color: #58a6ff;
    }
    .gh-sidebar-repo-icon {
      color: #8b949e;
      display: inline-flex;
      flex-shrink: 0;
    }
    .gh-sidebar-repo-name {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1;
      min-width: 0;
    }
    .gh-sidebar-owner {
      color: #8b949e;
    }
    .gh-sidebar-badge {
      font-size: 11px;
      color: #8b949e;
      border: 1px solid #30363d;
      border-radius: 999px;
      padding: 0 6px;
      line-height: 16px;
      flex-shrink: 0;
    }
    .gh-sidebar-more {
      align-self: flex-start;
      background: none;
      border: none;
      padding: 4px 2px;
      font-size: 12px;
      color: #8b949e;
      cursor: pointer;
    }
    .gh-sidebar-more:hover {
      color: #58a6ff;
    }
    .gh-sidebar-empty {
      margin: 4px 0;
      padding: 10px 8px;
      font-size: 13px;
      color: #8b949e;
      background: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
    }
  `;
  document.head.appendChild(style);
}

function normalizeUser(user) {
  if (!user) return null;
  if (typeof user === 'string') return { username: user };
  return {
    username: user.username || user.login || user.name || '',
    avatarUrl: user.avatarUrl || user.avatar || ''
  };
}

function repoHref(repo) {
  const owner = encodeURIComponent(repo.owner || '');
  const name = encodeURIComponent(repo.name || '');
  return `#/${owner}/${name}`;
}

export function renderSidebar(el, repos = [], user = null) {
  if (!el) return;
  ensureStyles();

  const repoList = Array.isArray(repos) ? repos.filter((r) => r && r.owner && r.name) : [];
  const currentUser = normalizeUser(user);
  const INITIAL_LIMIT = 7;

  let query = '';
  let showAll = false;

  const userHtml = currentUser && currentUser.username
    ? `
      <div class="gh-sidebar-user">
        <span class="gh-sidebar-avatar">
          ${currentUser.avatarUrl
            ? `<img src="${esc(currentUser.avatarUrl)}" alt="${esc(currentUser.username)}" />`
            : esc(currentUser.username.slice(0, 1))}
        </span>
        <span class="gh-sidebar-username">${esc(currentUser.username)}</span>
      </div>
    `
    : '';

  el.innerHTML = `
    <aside class="gh-sidebar" aria-label="Dashboard sidebar">
      ${userHtml}
      <div class="gh-sidebar-header">
        <h2 class="gh-sidebar-title">Top Repositories</h2>
        <a class="gh-sidebar-new-btn" href="#/new">
          ${ICON_REPO_BOOK}
          <span>New</span>
        </a>
      </div>
      <div class="gh-sidebar-filter-wrap">
        <span class="gh-sidebar-filter-icon">${ICON_SEARCH}</span>
        <input
          type="search"
          class="gh-sidebar-filter"
          placeholder="Find a repository…"
          aria-label="Find a repository"
          autocomplete="off"
        />
      </div>
      <ul class="gh-sidebar-list" data-role="repo-list"></ul>
      <div data-role="repo-footer"></div>
    </aside>
  `;

  const inputEl = el.querySelector('.gh-sidebar-filter');
  const listEl = el.querySelector('[data-role="repo-list"]');
  const footerEl = el.querySelector('[data-role="repo-footer"]');

  function renderList() {
    const q = query.trim().toLowerCase();
    const currentHash = typeof window !== 'undefined' ? window.location.hash : '';

    const filtered = q
      ? repoList.filter((r) => {
          const full = `${r.owner}/${r.name}`.toLowerCase();
          const desc = (r.description || '').toLowerCase();
          return full.includes(q) || desc.includes(q);
        })
      : repoList;

    if (filtered.length === 0) {
      listEl.innerHTML = '';
      footerEl.innerHTML = `
        <p class="gh-sidebar-empty">
          ${q ? `No repositories matching "${esc(query.trim())}".` : 'No repositories yet.'}
        </p>
      `;
      return;
    }

    const visible = q || showAll ? filtered : filtered.slice(0, INITIAL_LIMIT);

    listEl.innerHTML = visible
      .map((r) => {
        const href = repoHref(r);
        const isActive = currentHash === href || currentHash.startsWith(`${href}/`);
        const isPrivate = Boolean(r.private || r.visibility === 'private');
        const icon = isPrivate ? ICON_LOCK : ICON_REPO;

        return `
          <li>
            <a class="gh-sidebar-item-link${isActive ? ' is-active' : ''}" href="${href}" title="${esc(r.owner)}/${esc(r.name)}">
              <span class="gh-sidebar-repo-icon">${icon}</span>
              <span class="gh-sidebar-repo-name">
                <span class="gh-sidebar-owner">${esc(r.owner)}/</span><span>${esc(r.name)}</span>
              </span>
              ${isPrivate ? '<span class="gh-sidebar-badge">Private</span>' : ''}
            </a>
          </li>
        `;
      })
      .join('');

    if (!q && filtered.length > INITIAL_LIMIT) {
      footerEl.innerHTML = `
        <button type="button" class="gh-sidebar-more" data-action="toggle-more">
          ${showAll ? 'Show less' : `Show more (${filtered.length - INITIAL_LIMIT})`}
        </button>
      `;
      const btn = footerEl.querySelector('[data-action="toggle-more"]');
      if (btn) {
        btn.addEventListener('click', () => {
          showAll = !showAll;
          renderList();
        });
      }
    } else {
      footerEl.innerHTML = '';
    }
  }

  inputEl.addEventListener('input', (e) => {
    query = e.target.value;
    renderList();
  });

  renderList();
}
