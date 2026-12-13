import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { toast, emptyState } from '../ui/toast.js';
import { highlightCode } from '../ui/highlight.js';

const STYLE_ID = 'gh-explore-styles';

const LANGUAGE_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572a5',
  Verilog: '#b2b7f8',
  SystemVerilog: '#dae1c2',
  C: '#555555',
  'C++': '#f34b7d',
  Rust: '#dea584',
  Go: '#00add8',
  Java: '#b07219',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  Markdown: '#083fa1',
  Aether: '#58a6ff',
  Makefile: '#427819',
  JSON: '#292929',
  YAML: '#cb171e'
};

function ensureExploreStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gh-explore-hero {
      background: linear-gradient(180deg, #161b22 0%, #0d1117 100%);
      border-bottom: 1px solid #30363d;
      padding: 28px 0 22px;
      margin-bottom: 24px;
    }
    .gh-explore-hero-inner {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .gh-explore-heading-row {
      display: flex;
      align-items: flex-end;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 16px;
    }
    .gh-explore-title {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 24px;
      font-weight: 600;
      line-height: 1.25;
      color: #e6edf3;
    }
    .gh-explore-title svg {
      color: #f78166;
    }
    .gh-explore-subtitle {
      margin-top: 4px;
      font-size: 14px;
      color: #8b949e;
    }
    .gh-explore-search-form {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      max-width: 640px;
    }
    .gh-explore-search-input-wrap {
      position: relative;
      flex: 1;
      min-width: 0;
    }
    .gh-explore-search-icon {
      position: absolute;
      left: 12px;
      top: 50%;
      transform: translateY(-50%);
      color: #8b949e;
      pointer-events: none;
      display: inline-flex;
    }
    .gh-explore-search-input {
      width: 100%;
      height: 36px;
      padding: 6px 34px 6px 36px;
      background-color: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
      color: #e6edf3;
      font-size: 14px;
    }
    .gh-explore-search-input::placeholder {
      color: #8b949e;
    }
    .gh-explore-search-input:focus {
      outline: none;
      border-color: #58a6ff;
      box-shadow: 0 0 0 3px rgba(88, 166, 255, 0.25);
    }
    .gh-explore-clear-btn {
      position: absolute;
      right: 6px;
      top: 50%;
      transform: translateY(-50%);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 24px;
      height: 24px;
      border: 0;
      border-radius: 4px;
      background: transparent;
      color: #8b949e;
      cursor: pointer;
    }
    .gh-explore-clear-btn:hover {
      color: #e6edf3;
      background-color: rgba(177, 186, 196, 0.12);
    }
    .gh-explore-filter-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding: 12px 16px;
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
    }
    .gh-explore-pills {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .gh-filter-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
      color: #8b949e;
      background-color: #0d1117;
      border: 1px solid #30363d;
      border-radius: 2em;
      cursor: pointer;
      transition: color 0.12s ease, border-color 0.12s ease, background-color 0.12s ease;
    }
    .gh-filter-pill:hover {
      color: #e6edf3;
      border-color: #8b949e;
    }
    .gh-filter-pill.is-active {
      color: #58a6ff;
      background-color: rgba(56, 139, 253, 0.15);
      border-color: rgba(88, 166, 255, 0.5);
    }
    .gh-explore-repo-card {
      padding: 16px 20px;
      background-color: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
      transition: border-color 0.12s ease, background-color 0.12s ease;
    }
    .gh-explore-repo-card:hover {
      border-color: #484f58;
      background-color: #11161d;
    }
    .gh-explore-repo-top {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
    }
    .gh-explore-repo-title-wrap {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      min-width: 0;
    }
    .gh-explore-rank {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 22px;
      height: 20px;
      padding: 0 6px;
      border-radius: 999px;
      background-color: #161b22;
      border: 1px solid #30363d;
      color: #8b949e;
      font-size: 11px;
      font-weight: 600;
    }
    .gh-explore-repo-link {
      font-size: 16px;
      font-weight: 600;
      color: #58a6ff;
      word-break: break-word;
    }
    .gh-explore-repo-owner {
      font-weight: 400;
    }
    .gh-explore-repo-desc {
      margin-top: 8px;
      font-size: 14px;
      line-height: 1.5;
      color: #8b949e;
      max-width: 72ch;
    }
    .gh-explore-topics {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-top: 10px;
    }
    .gh-topic-chip {
      display: inline-flex;
      align-items: center;
      padding: 1px 9px;
      font-size: 12px;
      font-weight: 500;
      line-height: 20px;
      color: #58a6ff;
      background-color: rgba(56, 139, 253, 0.12);
      border: 1px solid rgba(56, 139, 253, 0.25);
      border-radius: 2em;
      text-decoration: none;
    }
    .gh-topic-chip:hover {
      background-color: rgba(56, 139, 253, 0.24);
      border-color: rgba(88, 166, 255, 0.6);
      text-decoration: none;
    }
    .gh-explore-repo-meta {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
      margin-top: 12px;
      font-size: 12px;
      color: #8b949e;
    }
    .gh-meta-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
    }
    .gh-star-btn.is-starred {
      border-color: rgba(210, 153, 34, 0.55);
      background-color: rgba(210, 153, 34, 0.1);
      color: #e6edf3;
    }
    .gh-star-btn.is-starred svg {
      color: #e3b341;
    }
    .gh-explore-dev-row {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 12px 16px;
      border-top: 1px solid #30363d;
      background-color: #0d1117;
    }
    .gh-explore-dev-row:first-child {
      border-top: none;
    }
    .gh-explore-dev-row:hover {
      background-color: #161b22;
    }
    .gh-explore-user-card {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 14px;
      padding: 16px 20px;
      background-color: #0d1117;
      border-top: 1px solid #30363d;
    }
    .gh-explore-user-card:first-child {
      border-top: none;
    }
    .gh-explore-user-card:hover {
      background-color: #161b22;
    }
    .gh-explore-user-main {
      display: flex;
      align-items: flex-start;
      gap: 14px;
      min-width: 0;
      flex: 1;
    }
    .gh-search-tabs-wrap {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
      border-bottom: 1px solid #30363d;
    }
    .gh-search-tabs-wrap .tab-bar {
      border-bottom: none;
    }
    .gh-code-match-row {
      background-color: rgba(210, 153, 34, 0.1);
    }
    .gh-code-match-row .line-num {
      color: #d29922;
      font-weight: 600;
    }
    @media (max-width: 640px) {
      .gh-explore-hero {
        padding: 20px 0 16px;
      }
      .gh-explore-search-form {
        flex-direction: column;
        align-items: stretch;
      }
      .gh-explore-repo-card {
        padding: 14px;
      }
    }
  `;
  document.head.appendChild(style);
}

function getRepoSlug(repo) {
  if (!repo) return { owner: '', name: '' };
  if (repo.fullName && String(repo.fullName).includes('/')) {
    const [owner, name] = String(repo.fullName).split('/');
    return { owner, name };
  }
  if (repo.full_name && String(repo.full_name).includes('/')) {
    const [owner, name] = String(repo.full_name).split('/');
    return { owner, name };
  }
  const owner = typeof repo.owner === 'string' ? repo.owner : (repo.owner?.login || '');
  const name = repo.name || '';
  return { owner, name };
}

function getLanguageColor(language, fallback) {
  if (fallback) return fallback;
  if (!language) return '#8b949e';
  if (LANGUAGE_COLORS[language]) return LANGUAGE_COLORS[language];
  const lower = String(language).toLowerCase();
  const match = Object.entries(LANGUAGE_COLORS).find(([k]) => k.toLowerCase() === lower);
  return match ? match[1] : '#58a6ff';
}

function formatCount(n) {
  const num = Number(n) || 0;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(num);
}

function safeExternalUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) ? trimmed : '';
}

function isRepoStarred(repo, currentLogin) {
  if (typeof repo?.starred === 'boolean') return repo.starred;
  if (!currentLogin || !Array.isArray(repo?.starredBy)) return false;
  const target = currentLogin.toLowerCase();
  return repo.starredBy.some((u) => String(u).toLowerCase() === target);
}

function renderAvatar(user, sizeClass = '') {
  const login = user?.login || 'user';
  const avatarUrl = user?.avatar || user?.avatar_url || '';
  const initials = (user?.name || login).trim().slice(0, 2).toUpperCase() || 'U';
  if (avatarUrl) {
    return `
      <span class="avatar ${sizeClass}">
        <img src="${esc(avatarUrl)}" alt="${esc(login)}" data-initials="${esc(initials)}" />
      </span>
    `;
  }
  return `<span class="avatar ${sizeClass}">${esc(initials)}</span>`;
}

function renderRepoCard(repo, currentLogin, rankIndex = null) {
  const { owner, name } = getRepoSlug(repo);
  if (!owner || !name) return '';
  const fullName = `${owner}/${name}`;
  const href = `#/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const ownerHref = `#/${encodeURIComponent(owner)}`;
  const isPrivate = repo.visibility === 'private' || Boolean(repo.private);
  const starred = isRepoStarred(repo, currentLogin);
  const stars = Number(repo.stars ?? repo.stargazers_count ?? 0);
  const forks = Number(repo.forks ?? repo.forks_count ?? 0);
  const langColor = getLanguageColor(repo.language, repo.languageColor);
  const topics = Array.isArray(repo.topics) ? repo.topics : [];

  return `
    <article class="gh-explore-repo-card" data-repo="${esc(fullName)}">
      <div class="gh-explore-repo-top">
        <div class="gh-explore-repo-title-wrap">
          ${rankIndex !== null ? `<span class="gh-explore-rank">#${rankIndex + 1}</span>` : ''}
          <span class="text-muted">${icon(isPrivate ? 'lock' : 'repo', 16)}</span>
          <a href="${href}" class="gh-explore-repo-link">
            <span class="gh-explore-repo-owner">${esc(owner)}</span>/<span>${esc(name)}</span>
          </a>
          <span class="badge badge-muted">${isPrivate ? 'Private' : 'Public'}</span>
        </div>

        <button
          type="button"
          class="btn btn-sm gh-star-btn ${starred ? 'is-starred' : ''}"
          data-star-owner="${esc(owner)}"
          data-star-repo="${esc(name)}"
          aria-pressed="${starred}"
        >
          ${icon('star', 14)}
          <span class="gh-star-label">${starred ? 'Starred' : 'Star'}</span>
          <span class="badge" data-star-count>${formatCount(stars)}</span>
        </button>
      </div>

      ${repo.description ? `<p class="gh-explore-repo-desc">${esc(repo.description)}</p>` : ''}

      ${topics.length > 0 ? `
        <div class="gh-explore-topics">
          ${topics.slice(0, 6).map((t) => `
            <a href="#/explore?q=${encodeURIComponent(t)}" class="gh-topic-chip">${esc(t)}</a>
          `).join('')}
        </div>
      ` : ''}

      <div class="gh-explore-repo-meta">
        ${repo.language ? `
          <span class="gh-meta-item">
            <span class="lang-dot" style="background-color:${esc(langColor)}"></span>
            <span>${esc(repo.language)}</span>
          </span>
        ` : ''}
        <a href="${href}" class="gh-meta-item text-muted" title="Stars">
          ${icon('star', 14)}
          <span data-meta-stars>${stars.toLocaleString()}</span>
        </a>
        <span class="gh-meta-item" title="Forks">
          ${icon('fork', 14)}
          <span>${forks.toLocaleString()}</span>
        </span>
        ${repo.license ? `
          <span class="gh-meta-item">${esc(repo.license)}</span>
        ` : ''}
        ${repo.updatedAt ? `
          <span class="gh-meta-item">Updated ${esc(timeAgo(repo.updatedAt))}</span>
        ` : ''}
        <a href="${ownerHref}" class="gh-meta-item text-muted">by @${esc(owner)}</a>
      </div>
    </article>
  `;
}

function renderCodeResult(item, query) {
  const owner = item.owner || (item.repo && item.repo.split('/')[0]) || '';
  const repoName = item.repoName || (item.repo && item.repo.split('/')[1]) || '';
  const filePath = item.path || 'file';
  const repoHref = owner && repoName ? `#/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}` : '#/explore';
  const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
  const blobHref = owner && repoName ? `${repoHref}/blob/${encodedPath}` : '#/explore';
  const qLower = query.trim().toLowerCase();

  let lines = [];
  if (Array.isArray(item.matches) && item.matches.length > 0) {
    lines = item.matches.map((m) => ({
      line: Number(m.line) || 1,
      text: String(m.text ?? ''),
      matched: true
    }));
  } else {
    const startLine = Number(item.line) || 1;
    const rawLines = String(item.snippet || '').split('\n');
    lines = rawLines.map((text, i) => ({
      line: startLine + i,
      text,
      matched: qLower ? text.toLowerCase().includes(qLower) : false
    }));
  }

  const rowsHtml = lines.map((entry) => {
    const highlighted = highlightCode(entry.text, filePath);
    return `
      <tr class="${entry.matched ? 'gh-code-match-row' : ''}">
        <td class="line-num">${entry.line}</td>
        <td class="line-code">${highlighted || '&nbsp;'}</td>
      </tr>
    `;
  }).join('');

  return `
    <div class="blob-box">
      <div class="blob-header">
        <div class="flex items-center gap-2" style="min-width:0;flex-wrap:wrap">
          ${icon('file', 14)}
          <a href="${repoHref}" style="color:#8b949e">${esc(item.repo || `${owner}/${repoName}`)}</a>
          <span class="text-muted">·</span>
          <a href="${blobHref}" class="blob-title" style="color:#58a6ff">${esc(filePath)}</a>
        </div>
        <div class="flex items-center gap-2">
          ${item.language ? `<span class="badge badge-muted">${esc(item.language)}</span>` : ''}
          ${item.branch ? `<span class="text-small text-muted mono">${esc(item.branch)}</span>` : ''}
        </div>
      </div>
      <div class="blob-table-wrap">
        <table class="blob-table">
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    </div>
  `;
}

function renderIssueResult(issue) {
  const repoSlug = String(issue.repo || '');
  const [owner, repoName] = repoSlug.split('/');
  const issueHref = owner && repoName
    ? `#/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/issues/${encodeURIComponent(issue.number)}`
    : '#/explore';
  const repoHref = owner && repoName
    ? `#/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`
    : '#/explore';
  const isOpen = String(issue.state || 'open').toLowerCase() === 'open';
  const labels = Array.isArray(issue.labels) ? issue.labels : [];
  const commentCount = Array.isArray(issue.comments) ? issue.comments.length : 0;
  const snippet = String(issue.body || '').trim().slice(0, 180);

  return `
    <div class="issue-row">
      <span class="issue-icon" title="${isOpen ? 'Open' : 'Closed'}">
        <span class="state-icon ${isOpen ? 'state-open' : 'state-closed'}">
          ${icon(isOpen ? 'issue' : 'check', 16)}
        </span>
      </span>
      <div class="issue-main">
        <div class="flex items-center gap-2" style="flex-wrap:wrap">
          ${repoSlug ? `<a href="${repoHref}" class="text-small text-muted">${esc(repoSlug)}</a>` : ''}
          <a href="${issueHref}" class="issue-title">${esc(issue.title || `Issue #${issue.number}`)}</a>
          ${labels.map((l) => {
            const color = l?.color || '#58a6ff';
            return `<span class="label-pill" style="color:${esc(color)};border-color:${esc(color)}66;background-color:${esc(color)}1f">${esc(l?.name || '')}</span>`;
          }).join('')}
        </div>
        ${snippet ? `<p class="text-small text-muted mt-2">${esc(snippet)}${issue.body && issue.body.length > 180 ? '…' : ''}</p>` : ''}
        <div class="issue-meta">
          <span>#${esc(issue.number)}</span>
          <span>${isOpen ? 'opened' : 'closed'} ${esc(timeAgo(issue.updatedAt || issue.createdAt))}</span>
          ${issue.author ? `<span>by <a href="#/${encodeURIComponent(issue.author)}">${esc(issue.author)}</a></span>` : ''}
        </div>
      </div>
      <div class="issue-right">
        <span class="badge ${isOpen ? 'badge-open' : 'badge-merged'}">${isOpen ? 'Open' : 'Closed'}</span>
        ${commentCount > 0 ? `
          <a href="${issueHref}" class="flex items-center gap-1 text-muted" title="${commentCount} comments">
            ${icon('comment', 14)}
            <span>${commentCount}</span>
          </a>
        ` : ''}
      </div>
    </div>
  `;
}

function renderUserResult(user) {
  const login = user?.login || '';
  if (!login) return '';
  const profileHref = `#/${encodeURIComponent(login)}`;
  const website = safeExternalUrl(user.website);

  return `
    <div class="gh-explore-user-card">
      <div class="gh-explore-user-main">
        <a href="${profileHref}" aria-label="${esc(login)}">${renderAvatar(user, 'avatar-lg')}</a>
        <div style="min-width:0;flex:1">
          <div class="flex items-center gap-2" style="flex-wrap:wrap">
            ${user.name ? `<a href="${profileHref}" style="font-size:16px;font-weight:600;color:#e6edf3">${esc(user.name)}</a>` : ''}
            <a href="${profileHref}" style="font-size:14px;color:#58a6ff">@${esc(login)}</a>
          </div>
          ${user.bio ? `<p class="mt-2" style="color:#e6edf3;font-size:14px">${esc(user.bio)}</p>` : ''}
          <div class="gh-explore-repo-meta" style="margin-top:8px">
            ${user.company ? `<span class="gh-meta-item">${icon('org', 14)}<span>${esc(user.company)}</span></span>` : ''}
            ${user.location ? `<span class="gh-meta-item">${icon('globe', 14)}<span>${esc(user.location)}</span></span>` : ''}
            ${typeof user.followers === 'number' ? `<span class="gh-meta-item">${icon('user', 14)}<span>${formatCount(user.followers)} followers</span></span>` : ''}
            ${website ? `<a href="${esc(website)}" target="_blank" rel="noopener noreferrer" class="gh-meta-item">${esc(website)}</a>` : ''}
          </div>
        </div>
      </div>
      <a href="${profileHref}" class="btn btn-sm">View profile</a>
    </div>
  `;
}

function renderSearchHero(query) {
  const trimmed = query.trim();
  return `
    <section class="gh-explore-hero">
      <div class="gh-container" style="padding-top:0;padding-bottom:0">
        <div class="gh-explore-hero-inner">
          <div class="gh-explore-heading-row">
            <div>
              <h1 class="gh-explore-title">
                ${icon(trimmed ? 'search' : 'flame', 22)}
                <span>${trimmed ? `Search results for "${esc(trimmed)}"` : 'Explore repositories'}</span>
              </h1>
              <p class="gh-explore-subtitle">
                ${trimmed
                  ? 'Showing matching repositories, source code, issues, and users.'
                  : 'Discover trending open-source projects, developers, and organizations.'}
              </p>
            </div>
            ${trimmed ? `<a href="#/explore" class="btn btn-sm">Back to Trending</a>` : ''}
          </div>

          <form class="gh-explore-search-form" id="gh-explore-search-form" role="search">
            <div class="gh-explore-search-input-wrap">
              <span class="gh-explore-search-icon">${icon('search', 16)}</span>
              <input
                type="search"
                id="gh-explore-search-input"
                class="gh-explore-search-input"
                value="${esc(trimmed)}"
                placeholder="Search repositories, code, issues, and users..."
                aria-label="Search GitHub Clone"
                autocomplete="off"
              />
              ${trimmed ? `
                <button type="button" id="gh-explore-clear-btn" class="gh-explore-clear-btn" aria-label="Clear search">
                  ${icon('x', 14)}
                </button>
              ` : ''}
            </div>
            <button type="submit" class="btn btn-primary">Search</button>
          </form>
        </div>
      </div>
    </section>
  `;
}

function bindStarButtons(container, reposBySlug, currentLogin) {
  container.querySelectorAll('.gh-star-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const owner = btn.getAttribute('data-star-owner');
      const repoName = btn.getAttribute('data-star-repo');
      if (!owner || !repoName) return;

      btn.disabled = true;
      try {
        const res = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/star`, {
          method: 'POST',
          body: currentLogin ? { user: currentLogin } : {}
        });
        const starred = Boolean(res.starred);
        const stars = Number(res.stars ?? 0);

        const key = `${owner}/${repoName}`.toLowerCase();
        const cached = reposBySlug.get(key);
        if (cached) {
          cached.stars = stars;
          cached.starred = starred;
          if (Array.isArray(res.starredBy)) cached.starredBy = res.starredBy;
        }

        btn.classList.toggle('is-starred', starred);
        btn.setAttribute('aria-pressed', String(starred));
        const label = btn.querySelector('.gh-star-label');
        if (label) label.textContent = starred ? 'Starred' : 'Star';
        const countEl = btn.querySelector('[data-star-count]');
        if (countEl) countEl.textContent = formatCount(stars);
        const card = btn.closest('.gh-explore-repo-card');
        const metaStars = card?.querySelector('[data-meta-stars]');
        if (metaStars) metaStars.textContent = stars.toLocaleString();

        toast(starred ? `Starred ${owner}/${repoName}` : `Unstarred ${owner}/${repoName}`, 'success');
      } catch (err) {
        toast(err.message || 'Failed to update star', 'error');
      } finally {
        btn.disabled = false;
      }
    });
  });
}

function bindAvatarFallbacks(container) {
  container.querySelectorAll('img[data-initials]').forEach((img) => {
    img.addEventListener('error', () => {
      const initials = img.getAttribute('data-initials') || 'U';
      const span = document.createElement('span');
      span.textContent = initials;
      img.replaceWith(span);
    });
  });
}

function bindSearchForm(el, currentQuery) {
  const form = el.querySelector('#gh-explore-search-form');
  const input = el.querySelector('#gh-explore-search-input');
  const clearBtn = el.querySelector('#gh-explore-clear-btn');

  if (form && input) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const next = input.value.trim();
      const targetHash = next ? `#/explore?q=${encodeURIComponent(next)}` : '#/explore';
      if (window.location.hash === targetHash) {
        renderExplore(el, next);
      } else {
        window.location.hash = targetHash;
      }
    });
  }

  if (clearBtn && input) {
    clearBtn.addEventListener('click', () => {
      input.value = '';
      if (currentQuery) {
        window.location.hash = '#/explore';
      } else {
        input.focus();
      }
    });
  }
}

function renderSearchView(el, query, data, currentLogin) {
  const repos = Array.isArray(data?.repos) ? data.repos : [];
  const code = Array.isArray(data?.code) ? data.code : [];
  const issues = Array.isArray(data?.issues) ? data.issues : [];
  const users = Array.isArray(data?.users) ? data.users : [];

  const tabs = [
    { id: 'repositories', label: 'Repositories', iconName: 'repo', count: repos.length },
    { id: 'code', label: 'Code', iconName: 'code', count: code.length },
    { id: 'issues', label: 'Issues', iconName: 'issue', count: issues.length },
    { id: 'users', label: 'Users', iconName: 'user', count: users.length }
  ];

  const firstPopulated = tabs.find((t) => t.count > 0);
  let activeTab = firstPopulated ? firstPopulated.id : 'repositories';

  const reposBySlug = new Map();
  repos.forEach((r) => {
    const { owner, name } = getRepoSlug(r);
    if (owner && name) reposBySlug.set(`${owner}/${name}`.toLowerCase(), r);
  });

  const totalCount = repos.length + code.length + issues.length + users.length;

  el.innerHTML = `
    ${renderSearchHero(query)}
    <div class="gh-container" style="padding-top:0">
      <div class="gh-search-tabs-wrap">
        <nav class="tab-bar" role="tablist" aria-label="Search categories">
          ${tabs.map((tab) => `
            <button
              type="button"
              role="tab"
              class="tab-item ${activeTab === tab.id ? 'active' : ''}"
              data-search-tab="${tab.id}"
              aria-selected="${activeTab === tab.id}"
            >
              ${icon(tab.iconName, 16)}
              <span>${esc(tab.label)}</span>
              <span class="badge">${tab.count}</span>
            </button>
          `).join('')}
        </nav>
        <span class="text-small text-muted">${totalCount} total result${totalCount === 1 ? '' : 's'}</span>
      </div>
      <div id="gh-search-panel"></div>
    </div>
  `;

  const panel = el.querySelector('#gh-search-panel');

  const renderActiveTab = () => {
    el.querySelectorAll('[data-search-tab]').forEach((btn) => {
      const isSelected = btn.getAttribute('data-search-tab') === activeTab;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });

    if (activeTab === 'repositories') {
      if (repos.length === 0) {
        panel.innerHTML = emptyState(
          'No repositories matched your search',
          `We could not find any repositories matching "${query}".`,
          '<a href="#/explore" class="btn btn-sm">Browse trending repositories</a>'
        );
      } else {
        panel.innerHTML = `<div class="flex" style="flex-direction:column;gap:12px">${repos.map((r) => renderRepoCard(r, currentLogin)).join('')}</div>`;
        bindStarButtons(panel, reposBySlug, currentLogin);
      }
      return;
    }

    if (activeTab === 'code') {
      if (code.length === 0) {
        panel.innerHTML = emptyState(
          'No code matched your search',
          `No file paths or source lines matched "${query}".`
        );
      } else {
        panel.innerHTML = `<div class="flex" style="flex-direction:column;gap:16px">${code.map((item) => renderCodeResult(item, query)).join('')}</div>`;
      }
      return;
    }

    if (activeTab === 'issues') {
      if (issues.length === 0) {
        panel.innerHTML = emptyState(
          'No issues matched your search',
          `No issues or comments matched "${query}".`
        );
      } else {
        panel.innerHTML = `<div class="gh-box">${issues.map((iss) => renderIssueResult(iss)).join('')}</div>`;
      }
      return;
    }

    if (users.length === 0) {
      panel.innerHTML = emptyState(
        'No users matched your search',
        `No user profiles matched "${query}".`
      );
    } else {
      panel.innerHTML = `<div class="gh-box">${users.map((u) => renderUserResult(u)).join('')}</div>`;
      bindAvatarFallbacks(panel);
    }
  };

  el.querySelectorAll('[data-search-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.getAttribute('data-search-tab');
      if (!next || next === activeTab) return;
      activeTab = next;
      renderActiveTab();
    });
  });

  bindSearchForm(el, query);
  renderActiveTab();
}

function renderExploreView(el, data, currentLogin) {
  const allRepos = Array.isArray(data?.repos) ? data.repos : [];
  const users = Array.isArray(data?.users) ? data.users : [];
  const orgs = Array.isArray(data?.orgs) ? data.orgs : [];

  const languages = ['All'];
  const langSeen = new Set(['all']);
  for (const r of allRepos) {
    if (r?.language && !langSeen.has(r.language.toLowerCase())) {
      langSeen.add(r.language.toLowerCase());
      languages.push(r.language);
    }
  }

  const topicCounts = new Map();
  for (const r of allRepos) {
    if (!Array.isArray(r?.topics)) continue;
    for (const t of r.topics) {
      const key = String(t).trim();
      if (key) topicCounts.set(key, (topicCounts.get(key) || 0) + 1);
    }
  }
  const popularTopics = [...topicCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([topic]) => topic);

  const reposBySlug = new Map();
  allRepos.forEach((r) => {
    const { owner, name } = getRepoSlug(r);
    if (owner && name) reposBySlug.set(`${owner}/${name}`.toLowerCase(), r);
  });

  let activeLanguage = 'All';

  el.innerHTML = `
    ${renderSearchHero('')}
    <div class="gh-container" style="padding-top:0">
      <div class="gh-two-col">
        <div class="gh-two-col-main">
          <div class="gh-explore-filter-bar">
            <div class="flex items-center gap-2">
              <span style="color:#f78166;display:inline-flex">${icon('flame', 16)}</span>
              <strong style="font-size:14px">Trending repositories</strong>
              <span class="badge" id="gh-explore-repo-count">${allRepos.length}</span>
            </div>
            <div class="gh-explore-pills" id="gh-explore-lang-pills" role="group" aria-label="Filter by language">
              ${languages.map((lang) => {
                const isAll = lang === 'All';
                const dot = isAll ? '' : `<span class="lang-dot" style="background-color:${esc(getLanguageColor(lang))}"></span>`;
                return `
                  <button
                    type="button"
                    class="gh-filter-pill ${lang === activeLanguage ? 'is-active' : ''}"
                    data-lang="${esc(lang)}"
                  >
                    ${dot}
                    <span>${esc(lang)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>
          <div id="gh-explore-trending-list" class="flex" style="flex-direction:column;gap:12px"></div>
        </div>

        <aside class="gh-two-col-aside" aria-label="Discover developers and organizations">
          <div class="gh-card">
            <div class="gh-card-header">
              <span class="flex items-center gap-2">${icon('user', 16)}<span>Trending developers</span></span>
              <span class="badge">${users.length}</span>
            </div>
            <div>
              ${users.length === 0
                ? `<div class="gh-card-body text-small text-muted">No developers found.</div>`
                : users.map((u) => {
                    const login = u.login || '';
                    const href = `#/${encodeURIComponent(login)}`;
                    return `
                      <div class="gh-explore-dev-row">
                        <a href="${href}">${renderAvatar(u)}</a>
                        <div style="min-width:0;flex:1">
                          <div class="flex items-center justify-between gap-2">
                            <a href="${href}" style="font-weight:600;color:#e6edf3">${esc(u.name || login)}</a>
                            ${typeof u.followers === 'number' ? `<span class="text-small text-muted">${formatCount(u.followers)} followers</span>` : ''}
                          </div>
                          <div class="text-small"><a href="${href}" style="color:#58a6ff">@${esc(login)}</a></div>
                          ${u.bio ? `<p class="text-small text-muted mt-2">${esc(u.bio)}</p>` : ''}
                        </div>
                      </div>
                    `;
                  }).join('')}
            </div>
          </div>

          ${orgs.length > 0 ? `
            <div class="gh-card">
              <div class="gh-card-header">
                <span class="flex items-center gap-2">${icon('org', 16)}<span>Organizations</span></span>
                <span class="badge">${orgs.length}</span>
              </div>
              <div>
                ${orgs.map((org) => {
                  const orgHref = `#/orgs/${encodeURIComponent(org.login || '')}`;
                  const memberCount = Array.isArray(org.members) ? org.members.length : 0;
                  const repoCount = Array.isArray(org.repos) ? org.repos.length : 0;
                  return `
                    <div class="gh-explore-dev-row">
                      <span class="avatar" style="border-radius:6px">${icon('org', 16)}</span>
                      <div style="min-width:0;flex:1">
                        <a href="${orgHref}" style="font-weight:600;color:#58a6ff">${esc(org.name || org.login)}</a>
                        ${org.description ? `<p class="text-small text-muted mt-2">${esc(org.description)}</p>` : ''}
                        <div class="text-small text-muted mt-2">
                          ${repoCount} repos · ${memberCount} members
                        </div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          ${popularTopics.length > 0 ? `
            <div class="gh-card">
              <div class="gh-card-header">
                <span class="flex items-center gap-2">${icon('tag', 16)}<span>Popular topics</span></span>
              </div>
              <div class="gh-card-body">
                <div class="gh-explore-topics" style="margin-top:0">
                  ${popularTopics.map((t) => `
                    <a href="#/explore?q=${encodeURIComponent(t)}" class="gh-topic-chip">${esc(t)}</a>
                  `).join('')}
                </div>
              </div>
            </div>
          ` : ''}
        </aside>
      </div>
    </div>
  `;

  const listEl = el.querySelector('#gh-explore-trending-list');
  const countEl = el.querySelector('#gh-explore-repo-count');

  const renderTrendingList = () => {
    const filtered = activeLanguage === 'All'
      ? allRepos
      : allRepos.filter((r) => (r.language || '').toLowerCase() === activeLanguage.toLowerCase());

    if (countEl) countEl.textContent = String(filtered.length);

    el.querySelectorAll('#gh-explore-lang-pills [data-lang]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-lang') === activeLanguage);
    });

    if (filtered.length === 0) {
      listEl.innerHTML = emptyState(
        'No trending repositories',
        activeLanguage === 'All'
          ? 'Create a public repository to see it featured on Explore.'
          : `No trending public repositories found for ${activeLanguage}.`,
        activeLanguage === 'All'
          ? '<a href="#/new" class="btn btn-primary btn-sm">Create repository</a>'
          : '<button type="button" class="btn btn-sm" id="gh-explore-reset-lang">Show all languages</button>'
      );
      const resetBtn = listEl.querySelector('#gh-explore-reset-lang');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          activeLanguage = 'All';
          renderTrendingList();
        });
      }
      return;
    }

    listEl.innerHTML = filtered.map((r, idx) => renderRepoCard(r, currentLogin, idx)).join('');
    bindStarButtons(listEl, reposBySlug, currentLogin);
  };

  el.querySelectorAll('#gh-explore-lang-pills [data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextLang = btn.getAttribute('data-lang') || 'All';
      if (nextLang === activeLanguage) return;
      activeLanguage = nextLang;
      renderTrendingList();
    });
  });

  bindSearchForm(el, '');
  bindAvatarFallbacks(el);
  renderTrendingList();
}

export async function renderExplore(el, query = '') {
  if (!el) return;
  ensureExploreStyles();

  const trimmed = String(query || '').trim();
  el.innerHTML = `
    ${renderSearchHero(trimmed)}
    <div class="gh-container" style="padding-top:0">
      <div class="gh-card">
        <div class="gh-card-body text-muted">
          ${trimmed ? `Searching for "${esc(trimmed)}"…` : 'Loading trending repositories…'}
        </div>
      </div>
    </div>
  `;

  try {
    const endpoint = trimmed ? `/api/search?q=${encodeURIComponent(trimmed)}` : '/api/explore';
    const [data, me] = await Promise.all([
      api(endpoint),
      api('/api/me').catch(() => null)
    ]);
    const currentLogin = me?.login || '';

    if (trimmed) {
      renderSearchView(el, trimmed, data, currentLogin);
    } else {
      renderExploreView(el, data, currentLogin);
    }
  } catch (err) {
    el.innerHTML = `
      ${renderSearchHero(trimmed)}
      <div class="gh-container" style="padding-top:0">
        ${emptyState(
          'Unable to load Explore',
          err?.message || 'An unexpected error occurred while fetching results.',
          '<a href="#/" class="btn btn-sm">Go to Dashboard</a>'
        )}
      </div>
    `;
    bindSearchForm(el, trimmed);
    toast(err?.message || 'Failed to load explore data', 'error');
  }
}
