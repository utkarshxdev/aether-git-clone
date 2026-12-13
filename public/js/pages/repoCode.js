import { api, esc } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast, emptyState } from '../ui/toast.js';
import { renderMarkdown } from '../ui/markdown.js';
import { renderFileTree } from '../ui/fileTree.js';

const STYLE_ID = 'gh-repo-code-styles';

const LAW_ICON = '<svg class="octicon octicon-law" viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true" style="display:inline-block;vertical-align:text-bottom;flex-shrink:0;"><path d="M8.75.75V2h.985c.304 0 .603.08.867.231l1.29.736c.038.022.08.033.124.033h2.234a.75.75 0 0 1 0 1.5h-.427l2.111 4.692a.75.75 0 0 1-.154.838l-.53-.53.529.531-.001.002-.002.002-.006.006-.006.005-.01.01-.045.04c-.21.176-.441.327-.686.45C14.556 10.78 13.88 11 13 11a4.498 4.498 0 0 1-2.023-.454 3.544 3.544 0 0 1-.686-.45l-.045-.04-.016-.015-.006-.006-.004-.004v-.001a.75.75 0 0 1-.154-.838L12.178 4.5h-.162c-.305 0-.604-.079-.868-.231l-1.29-.736a.245.245 0 0 0-.124-.033H8.75V13h2.5a.75.75 0 0 1 0 1.5h-6.5a.75.75 0 0 1 0-1.5h2.5V3.5h-.984a.245.245 0 0 0-.124.033l-1.289.737c-.265.15-.564.23-.869.23h-.162l2.112 4.692a.75.75 0 0 1-.154.838l-.53-.53.529.531-.001.002-.002.002-.006.006-.016.015-.045.04c-.21.176-.441.327-.686.45C4.556 10.78 3.88 11 3 11a4.498 4.498 0 0 1-2.023-.454 3.544 3.544 0 0 1-.686-.45l-.045-.04-.016-.015-.006-.006-.004-.004v-.001a.75.75 0 0 1-.154-.838L2.178 4.5H1.75a.75.75 0 0 1 0-1.5h2.234a.249.249 0 0 0 .125-.033l1.288-.737c.265-.15.564-.23.869-.23h.984V.75a.75.75 0 0 1 1.5 0Zm2.945 8.477c.285.135.718.273 1.305.273s1.02-.138 1.305-.273L13 6.327Zm-10 0c.285.135.718.273 1.305.273s1.02-.138 1.305-.273L3 6.327Z"/></svg>';

const LANGUAGE_COLORS = {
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
  Aether: '#58a6ff',
  Swift: '#F05138'
};

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .repo-code-loading {
      padding: 40px 24px;
      text-align: center;
      color: var(--fg-muted, #8b949e);
      background: var(--bg-subtle, #161b22);
      border: 1px solid var(--border-default, #30363d);
      border-radius: 6px;
      font-size: 14px;
    }
    .repo-readme-card {
      background-color: var(--bg-canvas, #0d1117);
      border: 1px solid var(--border-default, #30363d);
      border-radius: 6px;
      overflow: hidden;
    }
    .repo-readme-header {
      position: sticky;
      top: 0;
      z-index: 5;
      background-color: var(--bg-subtle, #161b22);
      border-bottom: 1px solid var(--border-default, #30363d);
      padding: 10px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .repo-readme-title {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      font-weight: 600;
      color: var(--fg-default, #e6edf3);
    }
    .repo-readme-title svg {
      color: var(--fg-muted, #8b949e);
    }
    .repo-readme-title a {
      color: var(--fg-default, #e6edf3);
      text-decoration: none;
    }
    .repo-readme-title a:hover {
      color: var(--accent-fg, #58a6ff);
      text-decoration: underline;
    }
    .repo-readme-body {
      padding: 24px 32px;
      background-color: var(--bg-canvas, #0d1117);
    }
    .repo-about-section {
      padding-bottom: 16px;
      border-bottom: 1px solid var(--border-default, #30363d);
    }
    .repo-about-section:last-child {
      padding-bottom: 0;
      border-bottom: 0;
    }
    .repo-about-heading {
      margin: 0 0 12px;
      font-size: 16px;
      font-weight: 600;
      color: var(--fg-default, #e6edf3);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .repo-about-heading a {
      color: var(--fg-default, #e6edf3);
      text-decoration: none;
    }
    .repo-about-heading a:hover {
      color: var(--accent-fg, #58a6ff);
    }
    .repo-about-desc {
      margin: 0 0 14px;
      font-size: 14px;
      line-height: 1.5;
      color: var(--fg-default, #e6edf3);
      word-break: break-word;
    }
    .repo-about-desc.is-empty {
      color: var(--fg-muted, #8b949e);
      font-style: italic;
    }
    .repo-about-topics {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 14px;
    }
    .repo-about-meta {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .repo-about-meta-row {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      line-height: 20px;
      color: var(--fg-muted, #8b949e);
    }
    .repo-about-meta-row svg {
      color: var(--fg-muted, #8b949e);
      flex-shrink: 0;
    }
    .repo-about-meta-row strong {
      color: var(--fg-default, #e6edf3);
      font-weight: 600;
    }
    .repo-about-meta-row a {
      color: var(--fg-muted, #8b949e);
      text-decoration: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .repo-about-meta-row a:hover {
      color: var(--accent-fg, #58a6ff);
      text-decoration: underline;
    }
    .repo-release-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: var(--fg-default, #e6edf3);
      text-decoration: none;
    }
    .repo-release-item:hover {
      color: var(--accent-fg, #58a6ff);
    }
    .repo-release-item svg {
      color: #3fb950;
      flex-shrink: 0;
    }
    .repo-lang-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      margin-top: 12px;
      padding: 0;
      list-style: none;
    }
    .repo-lang-item {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      line-height: 18px;
      color: var(--fg-muted, #8b949e);
    }
    .repo-lang-name {
      font-weight: 600;
      color: var(--fg-default, #e6edf3);
    }
    @media (max-width: 768px) {
      .repo-readme-body {
        padding: 16px;
      }
    }
  `;
  document.head.appendChild(style);
}

function safeDecode(str) {
  try {
    return decodeURIComponent(String(str || ''));
  } catch {
    return String(str || '');
  }
}

function encodePath(filePath) {
  return String(filePath || '')
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

function formatNumber(val) {
  const num = Number(val) || 0;
  return num.toLocaleString('en-US');
}

function extractReadme(repoData) {
  const files = repoData?.files;
  if (!files) return null;

  if (Array.isArray(files)) {
    const match =
      files.find((f) => String(f?.path || f?.name || '').toLowerCase() === 'readme.md') ||
      files.find((f) => /^readme(\.md|\.txt)?$/i.test(String(f?.path || f?.name || '')));
    if (!match) return null;
    const path = String(match.path || match.name || 'README.md');
    const content = typeof match.content === 'string' ? match.content : '';
    return { path, content };
  }

  if (typeof files === 'object') {
    const keys = Object.keys(files);
    const exactKey =
      keys.find((k) => k === 'README.md') ||
      keys.find((k) => k.toLowerCase() === 'readme.md') ||
      keys.find((k) => /^readme(\.md|\.txt)?$/i.test(k));
    if (!exactKey) return null;
    const rawVal = files[exactKey];
    const content = typeof rawVal === 'string'
      ? rawVal
      : (rawVal && typeof rawVal.content === 'string' ? rawVal.content : '');
    return { path: exactKey, content };
  }

  return null;
}

function buildLanguageBreakdown(repoData) {
  const raw = repoData?.languages && typeof repoData.languages === 'object'
    ? repoData.languages
    : {};
  let entries = Object.entries(raw)
    .map(([name, value]) => ({ name, value: Number(value) || 0 }))
    .filter((item) => item.value > 0);

  if (entries.length === 0 && repoData?.language) {
    entries = [{ name: repoData.language, value: 100 }];
  }

  const total = entries.reduce((sum, item) => sum + item.value, 0);
  if (total <= 0) return [];

  return entries
    .sort((a, b) => b.value - a.value)
    .map((item) => {
      const pct = (item.value / total) * 100;
      const color =
        (item.name === repoData?.language && repoData?.languageColor) ||
        LANGUAGE_COLORS[item.name] ||
        '#8b949e';
      return {
        name: item.name,
        pct,
        pctLabel: pct < 0.1 ? '<0.1%' : `${pct.toFixed(1).replace(/\.0$/, '')}%`,
        color
      };
    });
}

function renderAboutSidebar(repoData, owner, repoName, readmePath) {
  const encOwner = encodeURIComponent(owner);
  const encName = encodeURIComponent(repoName);
  const description = typeof repoData?.description === 'string' ? repoData.description.trim() : '';
  const topics = Array.isArray(repoData?.topics) ? repoData.topics.filter(Boolean) : [];
  const license = typeof repoData?.license === 'string' ? repoData.license.trim() : '';
  const website = typeof repoData?.website === 'string' ? repoData.website.trim() : '';
  const stars = Number(repoData?.stars ?? repoData?.stargazers_count ?? 0);
  const forks = Number(repoData?.forks ?? repoData?.forks_count ?? 0);
  const watchers = Number(repoData?.watchers ?? repoData?.watchers_count ?? 1);
  const releases = Array.isArray(repoData?.releases) ? repoData.releases : [];
  const languages = buildLanguageBreakdown(repoData);

  const topicsHtml = topics.length > 0
    ? `
      <div class="repo-about-topics" aria-label="Topics">
        ${topics
          .map(
            (topic) =>
              `<a class="label-pill" href="#/explore?q=${esc(encodeURIComponent(topic))}">${esc(topic)}</a>`
          )
          .join('')}
      </div>
    `
    : '';

  const releasesHtml = `
    <section class="repo-about-section" aria-label="Releases">
      <h2 class="repo-about-heading">
        <a href="#/${esc(encOwner)}/${esc(encName)}/releases">Releases</a>
        ${releases.length > 0 ? `<span class="badge">${releases.length}</span>` : ''}
      </h2>
      ${
        releases.length > 0
          ? `
            <a class="repo-release-item" href="#/${esc(encOwner)}/${esc(encName)}/releases">
              ${icon('tag', 16)}
              <span><strong>${esc(releases[0].tag || releases[0].name || 'Latest')}</strong></span>
              ${releases[0].name ? `<span class="badge badge-open">Latest</span>` : ''}
            </a>
          `
          : `<p class="text-muted text-small">No releases published</p>`
      }
    </section>
  `;

  const languagesHtml = languages.length > 0
    ? `
      <section class="repo-about-section" aria-label="Languages">
        <h2 class="repo-about-heading">Languages</h2>
        <div class="lang-bar" role="img" aria-label="Repository language breakdown">
          ${languages
            .map(
              (lang) =>
                `<span style="width:${lang.pct.toFixed(2)}%;background-color:${esc(lang.color)}" title="${esc(lang.name)} ${esc(lang.pctLabel)}"></span>`
            )
            .join('')}
        </div>
        <ul class="repo-lang-list">
          ${languages
            .map(
              (lang) => `
                <li class="repo-lang-item">
                  <span class="lang-dot" style="background-color:${esc(lang.color)}"></span>
                  <span class="repo-lang-name">${esc(lang.name)}</span>
                  <span>${esc(lang.pctLabel)}</span>
                </li>
              `
            )
            .join('')}
        </ul>
      </section>
    `
    : '';

  return `
    <aside class="gh-two-col-aside" aria-label="Repository details">
      <section class="repo-about-section">
        <h2 class="repo-about-heading">About</h2>
        <p class="repo-about-desc ${description ? '' : 'is-empty'}">
          ${description ? esc(description) : 'No description, website, or topics provided.'}
        </p>
        ${topicsHtml}
        <div class="repo-about-meta">
          ${
            website
              ? `
                <div class="repo-about-meta-row">
                  ${icon('globe', 16)}
                  <a href="${esc(website)}" target="_blank" rel="noopener noreferrer">${esc(website.replace(/^https?:\/\//i, ''))}</a>
                </div>
              `
              : ''
          }
          ${
            readmePath
              ? `
                <div class="repo-about-meta-row">
                  ${icon('book', 16)}
                  <a href="#/${esc(encOwner)}/${esc(encName)}/blob/${esc(encodePath(readmePath))}" data-scroll-readme>Readme</a>
                </div>
              `
              : ''
          }
          ${
            license
              ? `
                <div class="repo-about-meta-row">
                  ${LAW_ICON}
                  <span>${esc(license)} license</span>
                </div>
              `
              : ''
          }
          <div class="repo-about-meta-row">
            ${icon('star', 16)}
            <span><strong>${esc(formatNumber(stars))}</strong> ${stars === 1 ? 'star' : 'stars'}</span>
          </div>
          <div class="repo-about-meta-row">
            ${icon('eye', 16)}
            <span><strong>${esc(formatNumber(watchers))}</strong> watching</span>
          </div>
          <div class="repo-about-meta-row">
            ${icon('fork', 16)}
            <span><strong>${esc(formatNumber(forks))}</strong> ${forks === 1 ? 'fork' : 'forks'}</span>
          </div>
        </div>
      </section>
      ${releasesHtml}
      ${languagesHtml}
    </aside>
  `;
}

function renderReadmeSection(readme, owner, repoName) {
  const encOwner = encodeURIComponent(owner);
  const encName = encodeURIComponent(repoName);

  if (!readme) {
    return emptyState(
      'No README.md found',
      'Add a README file to help others understand what this repository does.'
    );
  }

  const blobHref = `#/${encOwner}/${encName}/blob/${encodePath(readme.path)}`;
  return `
    <article id="readme" class="repo-readme-card" aria-label="README">
      <div class="repo-readme-header">
        <div class="repo-readme-title">
          ${icon('book', 16)}
          <a href="${esc(blobHref)}">${esc(readme.path)}</a>
        </div>
        <a class="btn btn-sm" href="${esc(blobHref)}">
          ${icon('code', 14)}
          <span>View file</span>
        </a>
      </div>
      <div class="repo-readme-body">
        ${renderMarkdown(readme.content)}
      </div>
    </article>
  `;
}

export async function renderRepoCode(el, owner, repo) {
  if (!el) return;
  ensureStyles();

  const safeOwner = safeDecode(owner);
  const safeRepo = safeDecode(repo);

  el.innerHTML = `
    <div class="gh-repo-shell">
      <div class="gh-container">
        <div class="repo-code-loading">Loading ${esc(safeOwner)}/${esc(safeRepo)}…</div>
      </div>
    </div>
  `;

  let repoData;
  try {
    repoData = await api(
      `/api/repos/${encodeURIComponent(safeOwner)}/${encodeURIComponent(safeRepo)}`
    );
  } catch (err) {
    const msg = err?.message || 'Unable to load repository.';
    toast(msg, 'error');
    el.innerHTML = `
      <div class="gh-repo-shell">
        <div class="gh-container">
          ${emptyState(
            'Repository not found',
            msg,
            '<a class="btn btn-primary" href="#/">Return to dashboard</a>'
          )}
        </div>
      </div>
    `;
    return;
  }

  const resolvedOwner =
    typeof repoData.owner === 'string'
      ? repoData.owner
      : (repoData.owner?.login || safeOwner);
  const resolvedName = repoData.name || safeRepo;
  const commits = Array.isArray(repoData.commits) ? repoData.commits : [];
  const latestCommit = commits.length > 0 ? commits[0] : null;
  const readme = extractReadme(repoData);

  el.innerHTML = `
    <div class="gh-repo-shell">
      <div id="repo-header-mount"></div>
      <div class="gh-container">
        <div class="gh-two-col">
          <div class="gh-two-col-main">
            <div id="repo-file-tree-mount"></div>
            <div id="repo-readme-mount">
              ${renderReadmeSection(readme, resolvedOwner, resolvedName)}
            </div>
          </div>
          ${renderAboutSidebar(repoData, resolvedOwner, resolvedName, readme ? readme.path : '')}
        </div>
      </div>
    </div>
  `;

  const readmeLink = el.querySelector('[data-scroll-readme]');
  if (readmeLink) {
    readmeLink.addEventListener('click', (e) => {
      const target = el.querySelector('#readme');
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  const headerMount = el.querySelector('#repo-header-mount');
  renderRepoHeader(headerMount, repoData, 'code');

  const treeMount = el.querySelector('#repo-file-tree-mount');
  if (treeMount) {
    treeMount.innerHTML = renderFileTree(repoData, latestCommit);
    treeMount.addEventListener('branch-change', async (e) => {
      const branch = e?.detail?.branch;
      if (!branch) return;
      try {
        const treeRes = await api(
          `/api/repos/${encodeURIComponent(resolvedOwner)}/${encodeURIComponent(resolvedName)}/tree?branch=${encodeURIComponent(branch)}`
        );
        const branchFiles = {};
        const paths = Array.isArray(treeRes.files) ? treeRes.files : [];
        await Promise.all(
          paths.slice(0, 20).map(async (p) => {
            try {
              const b = await api(`/api/repos/${encodeURIComponent(resolvedOwner)}/${encodeURIComponent(resolvedName)}/blob?branch=${encodeURIComponent(branch)}&path=${encodeURIComponent(p)}`);
              branchFiles[p] = b.content;
            } catch {
              branchFiles[p] = '';
            }
          })
        );
        repoData.defaultBranch = branch;
        repoData.files = branchFiles;
        const newReadme = extractReadme(repoData);
        const readmeMount = el.querySelector('#repo-readme-mount');
        if (readmeMount) readmeMount.innerHTML = renderReadmeSection(newReadme, resolvedOwner, resolvedName);
        toast(`Switched branch to ${branch}`, 'info');
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  }
}
