import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderSidebar } from '../ui/sidebar.js';
import { toast, emptyState } from '../ui/toast.js';

const STYLE_ID = 'gh-home-page-styles';

const STAR_FILLED_SVG = `<svg class="octicon octicon-star-fill" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" style="display:inline-block;vertical-align:text-bottom;flex-shrink:0;"><path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/></svg>`;

const LANG_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Verilog: '#b2b7f8',
  C: '#555555',
  'C++': '#f34b7d',
  Rust: '#dea584',
  Go: '#00ADD8',
  Java: '#b07219',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  Markdown: '#083fa1',
  Aether: '#58a6ff'
};

function ensureHomeStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gh-home-wrap {
      background-color: #0d1117;
      color: #e6edf3;
    }
    .gh-home-sidebar-slot .gh-sidebar {
      background: transparent;
      border-right: 0;
      padding: 0;
      min-width: 0;
    }
    .gh-home-feed-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding-bottom: 4px;
    }
    .gh-home-title {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      line-height: 28px;
      color: #e6edf3;
    }
    .gh-home-head-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .gh-home-tabs {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .gh-home-tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 5px 12px;
      border-radius: 999px;
      border: 1px solid #30363d;
      background-color: #161b22;
      color: #8b949e;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
      cursor: pointer;
      transition: background-color 0.12s ease, border-color 0.12s ease, color 0.12s ease;
    }
    .gh-home-tab:hover {
      color: #e6edf3;
      border-color: #8b949e;
    }
    .gh-home-tab.is-active {
      color: #58a6ff;
      background-color: rgba(56, 139, 253, 0.14);
      border-color: rgba(88, 166, 255, 0.5);
    }
    .gh-home-create-card {
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 16px;
    }
    .gh-home-create-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-top: 12px;
    }
    .gh-home-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .gh-home-field.is-full {
      grid-column: 1 / -1;
    }
    .gh-home-label {
      font-size: 12px;
      font-weight: 600;
      color: #e6edf3;
    }
    .gh-home-card {
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 16px;
      transition: border-color 0.12s ease;
    }
    .gh-home-card:hover {
      border-color: #484f58;
    }
    .gh-home-activity-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }
    .gh-home-actor-row {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
      font-size: 13px;
      color: #8b949e;
      line-height: 1.45;
    }
    .gh-home-actor-link {
      color: #e6edf3;
      font-weight: 600;
      text-decoration: none;
    }
    .gh-home-actor-link:hover {
      color: #58a6ff;
      text-decoration: underline;
    }
    .gh-home-repo-panel {
      background-color: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .gh-home-repo-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .gh-home-repo-title {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      min-width: 0;
      font-size: 15px;
      font-weight: 600;
    }
    .gh-home-repo-link {
      color: #58a6ff;
      text-decoration: none;
      word-break: break-word;
    }
    .gh-home-repo-link:hover {
      text-decoration: underline;
    }
    .gh-home-repo-desc {
      font-size: 13px;
      line-height: 1.5;
      color: #8b949e;
      margin: 0;
    }
    .gh-home-topics {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .gh-home-topic {
      display: inline-flex;
      align-items: center;
      padding: 0 8px;
      font-size: 11px;
      font-weight: 500;
      line-height: 20px;
      color: #58a6ff;
      background-color: rgba(56, 139, 253, 0.14);
      border: 1px solid rgba(56, 139, 253, 0.35);
      border-radius: 999px;
      text-decoration: none;
    }
    .gh-home-topic:hover {
      background-color: rgba(56, 139, 253, 0.24);
      text-decoration: none;
    }
    .gh-home-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
      font-size: 12px;
      color: #8b949e;
    }
    .gh-home-meta-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .gh-home-meta-link {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      color: #8b949e;
      text-decoration: none;
    }
    .gh-home-meta-link:hover {
      color: #58a6ff;
      text-decoration: none;
    }
    .gh-home-commit-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 10px;
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      font-size: 12px;
    }
    .gh-home-commit-msg {
      color: #e6edf3;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      min-width: 0;
      flex: 1;
    }
    .gh-home-sha {
      font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
      font-size: 11px;
      padding: 2px 6px;
      border-radius: 4px;
      border: 1px solid #30363d;
      background-color: #0d1117;
      color: #58a6ff;
      text-decoration: none;
      flex-shrink: 0;
    }
    .gh-home-sha:hover {
      border-color: #58a6ff;
      text-decoration: none;
    }
    .gh-home-star-btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
      color: #e6edf3;
      background-color: #21262d;
      border: 1px solid #30363d;
      border-radius: 6px;
      cursor: pointer;
      white-space: nowrap;
      flex-shrink: 0;
      transition: background-color 0.12s ease, border-color 0.12s ease;
    }
    .gh-home-star-btn:hover:not(:disabled) {
      background-color: #30363d;
      border-color: #8b949e;
    }
    .gh-home-star-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .gh-home-star-btn.is-starred {
      border-color: rgba(227, 179, 65, 0.45);
      background-color: rgba(227, 179, 65, 0.1);
    }
    .gh-home-star-btn.is-starred svg {
      color: #e3b341;
    }
    .gh-home-star-count {
      padding: 0 5px;
      border-radius: 999px;
      background-color: rgba(110, 118, 129, 0.25);
      font-size: 11px;
      color: #e6edf3;
    }
    .gh-home-right-card {
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      overflow: hidden;
    }
    .gh-home-right-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 12px 16px;
      border-bottom: 1px solid #30363d;
      font-size: 14px;
      font-weight: 600;
      color: #e6edf3;
    }
    .gh-home-right-head-link {
      font-size: 12px;
      font-weight: 500;
      color: #58a6ff;
      text-decoration: none;
    }
    .gh-home-right-body {
      padding: 14px 16px;
      background-color: #0d1117;
    }
    .gh-home-timeline {
      display: flex;
      flex-direction: column;
      gap: 14px;
      position: relative;
      padding-left: 16px;
      border-left: 1px solid #30363d;
      margin-left: 4px;
    }
    .gh-home-timeline-item {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    .gh-home-timeline-dot {
      position: absolute;
      left: -21px;
      top: 5px;
      width: 9px;
      height: 9px;
      border-radius: 50%;
      background-color: #30363d;
      border: 2px solid #0d1117;
    }
    .gh-home-timeline-dot.is-release {
      background-color: #238636;
    }
    .gh-home-timeline-dot.is-commit {
      background-color: #58a6ff;
    }
    .gh-home-timeline-time {
      font-size: 11px;
      color: #8b949e;
    }
    .gh-home-timeline-title {
      font-size: 13px;
      color: #e6edf3;
      line-height: 1.4;
      word-break: break-word;
    }
    .gh-home-trending-list {
      display: flex;
      flex-direction: column;
    }
    .gh-home-trending-item {
      padding: 12px 16px;
      border-top: 1px solid #30363d;
      display: flex;
      flex-direction: column;
      gap: 6px;
      background-color: #0d1117;
      transition: background-color 0.12s ease;
    }
    .gh-home-trending-item:first-child {
      border-top: 0;
    }
    .gh-home-trending-item:hover {
      background-color: #161b22;
    }
    .gh-home-trending-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }
    .gh-home-trending-desc {
      margin: 0;
      font-size: 12px;
      line-height: 1.45;
      color: #8b949e;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .gh-home-builder-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 8px 0;
      border-top: 1px solid #21262d;
    }
    .gh-home-builder-row:first-child {
      border-top: 0;
      padding-top: 0;
    }
    .gh-home-builder-row:last-child {
      padding-bottom: 0;
    }
    .gh-home-error {
      background-color: rgba(248, 81, 73, 0.1);
      border: 1px solid rgba(248, 81, 73, 0.45);
      border-radius: 6px;
      padding: 16px;
      color: #e6edf3;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    @media (max-width: 640px) {
      .gh-home-create-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `;
  document.head.appendChild(style);
}

function getOwner(repo) {
  if (!repo) return '';
  if (typeof repo.owner === 'string') return repo.owner;
  return repo.owner?.login || repo.owner?.username || '';
}

function getRepoKey(repo) {
  return `${getOwner(repo).toLowerCase()}/${String(repo?.name || '').toLowerCase()}`;
}

function isRepoStarred(repo, login) {
  if (!repo) return false;
  if (typeof repo.starred === 'boolean') return repo.starred;
  if (!login || !Array.isArray(repo.starredBy)) return false;
  const target = login.toLowerCase();
  return repo.starredBy.some((u) => String(u).toLowerCase() === target);
}

function formatCount(n) {
  const num = Number(n) || 0;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(num);
}

function repoHref(repo) {
  return `#/${encodeURIComponent(getOwner(repo))}/${encodeURIComponent(repo.name || '')}`;
}

function renderAvatarHtml(login, avatarUrl, sizeClass = 'avatar-sm') {
  const safeLogin = login || 'user';
  const initials = safeLogin.slice(0, 2).toUpperCase();
  if (avatarUrl) {
    return `<span class="avatar ${sizeClass}"><img src="${esc(avatarUrl)}" alt="${esc(safeLogin)}" /></span>`;
  }
  return `<span class="avatar ${sizeClass}">${esc(initials)}</span>`;
}

function buildFeedItems(repos, usersMap, login) {
  const items = [];
  const seen = new Set();

  for (const repo of repos) {
    const owner = getOwner(repo);
    if (!owner || !repo?.name) continue;

    const latestRelease = Array.isArray(repo.releases) && repo.releases.length > 0 ? repo.releases[0] : null;
    const latestCommit = Array.isArray(repo.commits) && repo.commits.length > 0 ? repo.commits[0] : null;

    if (latestRelease) {
      const actor = latestRelease.author || owner;
      const key = `release:${getRepoKey(repo)}:${latestRelease.tag}`;
      if (!seen.has(key)) {
        seen.add(key);
        items.push({
          id: key,
          kind: 'release',
          actor,
          actorAvatar: usersMap.get(actor.toLowerCase())?.avatar || '',
          verb: `published release ${latestRelease.tag} in`,
          timestamp: latestRelease.date || repo.updatedAt,
          repo,
          release: latestRelease,
          commit: latestCommit
        });
      }
    }

    if (latestCommit) {
      const actor = latestCommit.author || owner;
      const key = `commit:${getRepoKey(repo)}:${latestCommit.sha || latestCommit.message}`;
      if (!seen.has(key)) {
        seen.add(key);
        items.push({
          id: key,
          kind: 'commit',
          actor,
          actorAvatar: usersMap.get(actor.toLowerCase())?.avatar || '',
          verb: owner.toLowerCase() === login.toLowerCase() ? 'pushed to' : 'updated',
          timestamp: latestCommit.date || repo.updatedAt,
          repo,
          commit: latestCommit
        });
      }
    }

    if (!latestRelease && !latestCommit) {
      const key = `repo:${getRepoKey(repo)}`;
      if (!seen.has(key)) {
        seen.add(key);
        items.push({
          id: key,
          kind: 'repo',
          actor: owner,
          actorAvatar: usersMap.get(owner.toLowerCase())?.avatar || '',
          verb: 'created repository',
          timestamp: repo.updatedAt || repo.createdAt,
          repo
        });
      }
    }
  }

  items.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
  return items;
}

function buildLatestChanges(repos) {
  const changes = [];
  for (const repo of repos) {
    const owner = getOwner(repo);
    if (!owner || !repo?.name) continue;

    if (Array.isArray(repo.releases)) {
      for (const rel of repo.releases.slice(0, 2)) {
        changes.push({
          type: 'release',
          date: rel.date || repo.updatedAt,
          repo,
          title: `${rel.tag}: ${rel.name || 'New release'}`,
          href: `${repoHref(repo)}/releases`
        });
      }
    }

    if (Array.isArray(repo.commits)) {
      for (const c of repo.commits.slice(0, 2)) {
        changes.push({
          type: 'commit',
          date: c.date || repo.updatedAt,
          repo,
          title: c.message || 'Commit pushed',
          href: `${repoHref(repo)}/commits`
        });
      }
    }
  }

  changes.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
  return changes.slice(0, 6);
}

function renderStarButton(repo, login, compact = false) {
  const owner = getOwner(repo);
  const name = repo.name || '';
  const starred = isRepoStarred(repo, login);
  const count = Number(repo.stars ?? 0);

  return `
    <button
      type="button"
      class="gh-home-star-btn ${starred ? 'is-starred' : ''}"
      data-action="toggle-star"
      data-owner="${esc(owner)}"
      data-name="${esc(name)}"
      aria-pressed="${starred}"
      title="${starred ? 'Unstar' : 'Star'} ${esc(owner)}/${esc(name)}"
    >
      ${starred ? STAR_FILLED_SVG : icon('star', 14)}
      ${compact ? '' : `<span>${starred ? 'Starred' : 'Star'}</span>`}
      <span class="gh-home-star-count">${formatCount(count)}</span>
    </button>
  `;
}

function renderActivityCard(item, login) {
  const repo = item.repo;
  const owner = getOwner(repo);
  const name = repo.name || '';
  const href = repoHref(repo);
  const isPrivate = repo.visibility === 'private' || Boolean(repo.private);
  const langColor = repo.languageColor || LANG_COLORS[repo.language] || '#8b949e';
  const topics = Array.isArray(repo.topics) ? repo.topics.slice(0, 4) : [];

  return `
    <article class="gh-home-card" data-repo-key="${esc(getRepoKey(repo))}">
      <div class="gh-home-activity-head">
        <div class="gh-home-actor-row">
          ${renderAvatarHtml(item.actor, item.actorAvatar, 'avatar-sm')}
          <div>
            <a class="gh-home-actor-link" href="#/${encodeURIComponent(item.actor)}">${esc(item.actor)}</a>
            <span> ${esc(item.verb)} </span>
            <a class="gh-home-actor-link" href="${href}">${esc(owner)}/${esc(name)}</a>
            <span> · ${esc(timeAgo(item.timestamp))}</span>
          </div>
        </div>
        ${item.kind === 'release'
          ? `<a class="badge badge-success" href="${href}/releases">${icon('tag', 12)} <span>${esc(item.release.tag)}</span></a>`
          : item.kind === 'commit'
            ? `<span class="badge badge-muted">${icon('commit', 12)} <span>Update</span></span>`
            : `<span class="badge badge-accent">${icon('repo', 12)} <span>New</span></span>`}
      </div>

      <div class="gh-home-repo-panel">
        <div class="gh-home-repo-top">
          <div class="gh-home-repo-title">
            <span class="text-muted">${icon(isPrivate ? 'lock' : 'repo', 16)}</span>
            <a class="gh-home-repo-link" href="${href}">${esc(owner)}/${esc(name)}</a>
            <span class="badge badge-muted">${isPrivate ? 'Private' : 'Public'}</span>
          </div>
          ${renderStarButton(repo, login)}
        </div>

        ${repo.description ? `<p class="gh-home-repo-desc">${esc(repo.description)}</p>` : ''}

        ${item.release ? `
          <div class="gh-home-commit-box">
            <span class="gh-home-commit-msg">
              <strong>${esc(item.release.name || item.release.tag)}</strong>
              ${item.release.body ? ` — ${esc(item.release.body)}` : ''}
            </span>
            <a class="gh-home-sha" href="${href}/releases">${esc(item.release.tag)}</a>
          </div>
        ` : ''}

        ${item.commit ? `
          <div class="gh-home-commit-box">
            <span class="gh-home-commit-msg">${icon('commit', 13)} ${esc(item.commit.message || 'Committed changes')}</span>
            <a class="gh-home-sha" href="${href}/commits">${esc(String(item.commit.sha || 'HEAD').slice(0, 7))}</a>
          </div>
        ` : ''}

        ${topics.length > 0 ? `
          <div class="gh-home-topics">
            ${topics.map((t) => `<a class="gh-home-topic" href="#/explore?q=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}
          </div>
        ` : ''}

        <div class="gh-home-meta">
          ${repo.language ? `
            <span class="gh-home-meta-item">
              <span class="lang-dot" style="background-color:${esc(langColor)}"></span>
              <span>${esc(repo.language)}</span>
            </span>
          ` : ''}
          <a class="gh-home-meta-link" href="${href}">
            ${icon('fork', 14)}
            <span>${formatCount(repo.forks || 0)} forks</span>
          </a>
          <a class="gh-home-meta-link" href="${href}/branches">
            ${icon('branch', 14)}
            <span>${esc(repo.defaultBranch || 'main')}</span>
          </a>
          <span class="gh-home-meta-item">Updated ${esc(timeAgo(repo.updatedAt))}</span>
        </div>
      </div>
    </article>
  `;
}

function renderTrendingItem(repo, login) {
  const owner = getOwner(repo);
  const name = repo.name || '';
  const href = repoHref(repo);
  const langColor = repo.languageColor || LANG_COLORS[repo.language] || '#8b949e';

  return `
    <div class="gh-home-trending-item" data-repo-key="${esc(getRepoKey(repo))}">
      <div class="gh-home-trending-top">
        <div class="gh-home-repo-title" style="font-size:13px;">
          <span class="text-muted">${icon('repo', 14)}</span>
          <a class="gh-home-repo-link" href="${href}">${esc(owner)}/${esc(name)}</a>
        </div>
        ${renderStarButton(repo, login, true)}
      </div>
      ${repo.description ? `<p class="gh-home-trending-desc">${esc(repo.description)}</p>` : ''}
      <div class="gh-home-meta" style="font-size:11px;gap:12px;">
        ${repo.language ? `
          <span class="gh-home-meta-item">
            <span class="lang-dot" style="width:8px;height:8px;background-color:${esc(langColor)}"></span>
            <span>${esc(repo.language)}</span>
          </span>
        ` : ''}
        <span class="gh-home-meta-item">${icon('fork', 12)} ${formatCount(repo.forks || 0)}</span>
        <span class="gh-home-meta-item">${esc(timeAgo(repo.updatedAt))}</span>
      </div>
    </div>
  `;
}

export async function renderHome(el, user) {
  if (!el) return;
  ensureHomeStyles();

  const currentUser = user || { login: 'utkarsh', name: 'Utkarsh Bhatnagar' };
  const login = currentUser.login || currentUser.username || 'utkarsh';

  const state = {
    repos: [],
    exploreRepos: [],
    users: [],
    orgs: [],
    filter: 'all',
    showQuickCreate: false,
    creating: false,
    error: ''
  };

  el.innerHTML = `
    <div class="gh-home-wrap">
      <div class="gh-container-wide">
        <div class="gh-dash-grid">
          <div class="gh-dash-sidebar gh-home-sidebar-slot" data-role="sidebar-slot"></div>
          <section class="gh-dash-feed" data-role="feed-slot" aria-label="Home feed">
            <div class="gh-home-card">
              <p class="text-muted">Loading your dashboard feed...</p>
            </div>
          </section>
          <aside class="gh-dash-right" data-role="right-slot" aria-label="Trending and updates">
            <div class="gh-home-right-card">
              <div class="gh-home-right-head"><span>Explore repositories</span></div>
              <div class="gh-home-right-body"><p class="text-muted text-small">Loading trending repositories...</p></div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  `;

  renderSidebar(el.querySelector('[data-role="sidebar-slot"]'), [], currentUser);

  async function loadDashboard() {
    state.error = '';
    const [reposRes, exploreRes] = await Promise.allSettled([
      api('/api/repos'),
      api('/api/explore')
    ]);

    if (reposRes.status === 'fulfilled') {
      const data = reposRes.value;
      state.repos = Array.isArray(data) ? data : (Array.isArray(data?.repos) ? data.repos : []);
    }
    if (exploreRes.status === 'fulfilled') {
      const ex = exploreRes.value;
      state.exploreRepos = Array.isArray(ex) ? ex : (Array.isArray(ex?.repos) ? ex.repos : []);
      state.users = Array.isArray(ex?.users) ? ex.users : [];
      state.orgs = Array.isArray(ex?.orgs) ? ex.orgs : [];
    }

    if (reposRes.status === 'rejected' && exploreRes.status === 'rejected') {
      state.error = reposRes.reason?.message || exploreRes.reason?.message || 'Failed to load dashboard data.';
    } else if (state.exploreRepos.length === 0 && state.repos.length > 0) {
      state.exploreRepos = [...state.repos]
        .filter((r) => r.visibility !== 'private' && !r.private)
        .sort((a, b) => (b.stars || 0) - (a.stars || 0));
    }

    renderAll();
  }

  function syncRepoMutation(updatedRepo) {
    const targetKey = getRepoKey(updatedRepo);
    const applyPatch = (list) => list.map((r) => (getRepoKey(r) === targetKey ? { ...r, ...updatedRepo } : r));
    state.repos = applyPatch(state.repos);
    state.exploreRepos = applyPatch(state.exploreRepos);
  }

  function findRepoByOwnerName(owner, name) {
    const key = `${String(owner).toLowerCase()}/${String(name).toLowerCase()}`;
    return (
      state.repos.find((r) => getRepoKey(r) === key) ||
      state.exploreRepos.find((r) => getRepoKey(r) === key) ||
      null
    );
  }

  async function handleToggleStar(owner, name, btn) {
    const repo = findRepoByOwnerName(owner, name);
    if (!repo) return;
    if (btn) btn.disabled = true;

    try {
      const res = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/star`, {
        method: 'POST',
        body: { user: login }
      });

      const nextStarred = typeof res?.starred === 'boolean' ? res.starred : !isRepoStarred(repo, login);
      const nextStars = res?.stars !== undefined
        ? Number(res.stars)
        : Math.max(0, Number(repo.stars || 0) + (nextStarred ? 1 : -1));
      const nextStarredBy = Array.isArray(res?.starredBy)
        ? res.starredBy
        : (nextStarred
          ? Array.from(new Set([...(repo.starredBy || []), login]))
          : (repo.starredBy || []).filter((u) => String(u).toLowerCase() !== login.toLowerCase()));

      syncRepoMutation({
        ...repo,
        starred: nextStarred,
        stars: nextStars,
        starredBy: nextStarredBy
      });

      toast(nextStarred ? `Starred ${owner}/${name}` : `Unstarred ${owner}/${name}`, 'success');
      renderFeed();
      renderRightColumn();
    } catch (err) {
      toast(err?.message || 'Failed to update star status', 'error');
      if (btn) btn.disabled = false;
    }
  }

  async function handleQuickCreate(formEl) {
    if (state.creating) return;
    const nameInput = formEl.querySelector('[name="name"]');
    const descInput = formEl.querySelector('[name="description"]');
    const visSelect = formEl.querySelector('[name="visibility"]');
    const langSelect = formEl.querySelector('[name="language"]');

    const name = (nameInput?.value || '').trim();
    const description = (descInput?.value || '').trim();
    const visibility = visSelect?.value === 'private' ? 'private' : 'public';
    const language = langSelect?.value || 'JavaScript';

    if (!name) {
      toast('Repository name is required.', 'warning');
      nameInput?.focus();
      return;
    }

    state.creating = true;
    const submitBtn = formEl.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating...';
    }

    try {
      const created = await api('/api/repos', {
        method: 'POST',
        body: {
          owner: login,
          name,
          description,
          visibility,
          language
        }
      });

      state.repos = [created, ...state.repos];
      if (created.visibility !== 'private') {
        state.exploreRepos = [created, ...state.exploreRepos];
      }
      state.showQuickCreate = false;
      state.creating = false;
      toast(`Created repository ${created.fullName || `${login}/${name}`}`, 'success');
      renderAll();
    } catch (err) {
      state.creating = false;
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create repository';
      }
      toast(err?.message || 'Failed to create repository', 'error');
    }
  }

  function renderQuickCreateForm() {
    if (!state.showQuickCreate) return '';
    return `
      <form class="gh-home-create-card" data-role="quick-create-form">
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            ${icon('repo', 16)}
            <strong>Create a new repository</strong>
          </div>
          <a href="#/new" class="text-small">Full options</a>
        </div>
        <div class="gh-home-create-grid">
          <div class="gh-home-field">
            <label class="gh-home-label" for="gh-home-repo-name">Repository name</label>
            <input
              id="gh-home-repo-name"
              name="name"
              class="input"
              type="text"
              placeholder="e.g. neural-kernel"
              required
              autocomplete="off"
            />
          </div>
          <div class="gh-home-field">
            <label class="gh-home-label" for="gh-home-repo-lang">Primary language</label>
            <select id="gh-home-repo-lang" name="language" class="select">
              <option value="JavaScript">JavaScript</option>
              <option value="TypeScript">TypeScript</option>
              <option value="Python">Python</option>
              <option value="Rust">Rust</option>
              <option value="Go">Go</option>
              <option value="C">C</option>
              <option value="Verilog">Verilog</option>
              <option value="Markdown">Markdown</option>
            </select>
          </div>
          <div class="gh-home-field is-full">
            <label class="gh-home-label" for="gh-home-repo-desc">Description <span class="text-muted">(optional)</span></label>
            <input
              id="gh-home-repo-desc"
              name="description"
              class="input"
              type="text"
              placeholder="Short description of your repository"
            />
          </div>
          <div class="gh-home-field">
            <label class="gh-home-label" for="gh-home-repo-vis">Visibility</label>
            <select id="gh-home-repo-vis" name="visibility" class="select">
              <option value="public">Public</option>
              <option value="private">Private</option>
            </select>
          </div>
          <div class="gh-home-field" style="justify-content:flex-end;">
            <div class="flex items-center gap-2" style="justify-content:flex-end;">
              <button type="button" class="btn btn-sm" data-action="cancel-create">Cancel</button>
              <button type="submit" class="btn btn-primary btn-sm">Create repository</button>
            </div>
          </div>
        </div>
      </form>
    `;
  }

  function renderFeed() {
    const feedEl = el.querySelector('[data-role="feed-slot"]');
    if (!feedEl) return;

    if (state.error) {
      feedEl.innerHTML = `
        <div class="gh-home-error">
          <div>
            <strong>Could not load dashboard</strong>
            <div class="text-small text-muted">${esc(state.error)}</div>
          </div>
          <button type="button" class="btn btn-sm" data-action="retry-load">Retry</button>
        </div>
      `;
      feedEl.querySelector('[data-action="retry-load"]')?.addEventListener('click', loadDashboard);
      return;
    }

    const usersMap = new Map(
      state.users.map((u) => [String(u.login || '').toLowerCase(), u])
    );

    const combinedMap = new Map();
    for (const r of [...state.repos, ...state.exploreRepos]) {
      const k = getRepoKey(r);
      if (k !== '/' && !combinedMap.has(k)) combinedMap.set(k, r);
    }
    const allRepos = Array.from(combinedMap.values());
    const feedItems = buildFeedItems(allRepos, usersMap, login);

    const filteredItems = feedItems.filter((item) => {
      if (state.filter === 'mine') {
        return getOwner(item.repo).toLowerCase() === login.toLowerCase();
      }
      if (state.filter === 'updates') {
        return item.kind === 'release' || item.kind === 'commit';
      }
      if (state.filter === 'starred') {
        return isRepoStarred(item.repo, login);
      }
      return true;
    });

    const filters = [
      { id: 'all', label: 'All activity' },
      { id: 'mine', label: 'My repositories' },
      { id: 'updates', label: 'Releases & commits' },
      { id: 'starred', label: 'Starred' }
    ];

    const bodyHtml = filteredItems.length > 0
      ? filteredItems.map((item) => renderActivityCard(item, login)).join('')
      : emptyState(
          'No activity found',
          state.filter === 'starred'
            ? 'Star repositories in your feed or Explore to see their updates here.'
            : 'Create a new repository or explore trending projects to populate your feed.',
          `<a class="btn btn-primary btn-sm" href="#/new">Create repository</a><a class="btn btn-sm" href="#/explore">Explore repositories</a>`
        );

    feedEl.innerHTML = `
      <div class="gh-home-feed-head">
        <h1 class="gh-home-title">Home</h1>
        <div class="gh-home-head-actions">
          <button
            type="button"
            class="btn btn-primary btn-sm"
            data-action="toggle-quick-create"
            aria-expanded="${state.showQuickCreate}"
          >
            ${icon('plus', 14)}
            <span>New repository</span>
          </button>
          <a class="btn btn-sm" href="#/explore">
            ${icon('flame', 14)}
            <span>Explore</span>
          </a>
        </div>
      </div>

      <div class="gh-home-tabs" role="tablist" aria-label="Feed filter">
        ${filters.map((f) => `
          <button
            type="button"
            role="tab"
            class="gh-home-tab ${state.filter === f.id ? 'is-active' : ''}"
            aria-selected="${state.filter === f.id}"
            data-filter="${esc(f.id)}"
          >
            ${esc(f.label)}
          </button>
        `).join('')}
      </div>

      ${renderQuickCreateForm()}

      ${bodyHtml}
    `;

    feedEl.querySelector('[data-action="toggle-quick-create"]')?.addEventListener('click', () => {
      state.showQuickCreate = !state.showQuickCreate;
      renderFeed();
      if (state.showQuickCreate) {
        feedEl.querySelector('#gh-home-repo-name')?.focus();
      }
    });

    feedEl.querySelector('[data-action="cancel-create"]')?.addEventListener('click', () => {
      state.showQuickCreate = false;
      renderFeed();
    });

    feedEl.querySelector('[data-role="quick-create-form"]')?.addEventListener('submit', (e) => {
      e.preventDefault();
      handleQuickCreate(e.currentTarget);
    });

    feedEl.querySelectorAll('[data-filter]').forEach((tabBtn) => {
      tabBtn.addEventListener('click', () => {
        state.filter = tabBtn.getAttribute('data-filter') || 'all';
        renderFeed();
      });
    });

    feedEl.querySelectorAll('[data-action="toggle-star"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handleToggleStar(btn.getAttribute('data-owner'), btn.getAttribute('data-name'), btn);
      });
    });
  }

  function renderRightColumn() {
    const rightEl = el.querySelector('[data-role="right-slot"]');
    if (!rightEl) return;

    const latestChanges = buildLatestChanges(state.repos.length ? state.repos : state.exploreRepos);
    const trending = [...state.exploreRepos]
      .sort((a, b) => (b.stars || 0) - (a.stars || 0))
      .slice(0, 5);

    const changesHtml = latestChanges.length > 0
      ? `
        <div class="gh-home-timeline">
          ${latestChanges.map((ch) => `
            <div class="gh-home-timeline-item">
              <span class="gh-home-timeline-dot ${ch.type === 'release' ? 'is-release' : 'is-commit'}" aria-hidden="true"></span>
              <span class="gh-home-timeline-time">${esc(timeAgo(ch.date))}</span>
              <div class="gh-home-timeline-title">
                <a href="${esc(ch.href)}" style="color:#e6edf3;">${esc(ch.title)}</a>
              </div>
              <a class="text-small" href="${repoHref(ch.repo)}" style="color:#8b949e;">
                ${esc(getOwner(ch.repo))}/${esc(ch.repo.name)}
              </a>
            </div>
          `).join('')}
        </div>
      `
      : `<p class="text-muted text-small">No recent commits or releases yet.</p>`;

    const trendingHtml = trending.length > 0
      ? `<div class="gh-home-trending-list">${trending.map((r) => renderTrendingItem(r, login)).join('')}</div>`
      : `<div class="gh-home-right-body"><p class="text-muted text-small">No trending repositories available.</p></div>`;

    const buildersHtml = state.users.length > 0
      ? `
        <div class="gh-home-right-card">
          <div class="gh-home-right-head">
            <span>People to follow</span>
            <a class="gh-home-right-head-link" href="#/explore">View all</a>
          </div>
          <div class="gh-home-right-body">
            ${state.users.slice(0, 4).map((u) => `
              <div class="gh-home-builder-row">
                <a class="flex items-center gap-2" href="#/${encodeURIComponent(u.login)}" style="min-width:0;color:#e6edf3;">
                  ${renderAvatarHtml(u.login, u.avatar, 'avatar-sm')}
                  <div style="min-width:0;">
                    <div style="font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                      ${esc(u.name || u.login)}
                    </div>
                    <div class="text-small text-muted">@${esc(u.login)}</div>
                  </div>
                </a>
                <a class="btn btn-sm" href="#/${encodeURIComponent(u.login)}">Profile</a>
              </div>
            `).join('')}
          </div>
        </div>
      `
      : '';

    rightEl.innerHTML = `
      <div class="gh-home-right-card">
        <div class="gh-home-right-head">
          <span>Latest changes</span>
          <span class="badge badge-muted">${latestChanges.length}</span>
        </div>
        <div class="gh-home-right-body">
          ${changesHtml}
        </div>
      </div>

      <div class="gh-home-right-card">
        <div class="gh-home-right-head">
          <span class="flex items-center gap-2">${icon('flame', 14)} Trending repositories</span>
          <a class="gh-home-right-head-link" href="#/explore">Explore more →</a>
        </div>
        ${trendingHtml}
      </div>

      ${buildersHtml}
    `;

    rightEl.querySelectorAll('[data-action="toggle-star"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        handleToggleStar(btn.getAttribute('data-owner'), btn.getAttribute('data-name'), btn);
      });
    });
  }

  function renderAll() {
    renderSidebar(el.querySelector('[data-role="sidebar-slot"]'), state.repos, currentUser);
    renderFeed();
    renderRightColumn();
  }

  await loadDashboard();
}
