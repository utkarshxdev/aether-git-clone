import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { emptyState } from '../ui/toast.js';

const STYLE_ID = 'gh-insights-styles';

const LANGUAGE_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Verilog: '#b2b7f8',
  SystemVerilog: '#dae1c2',
  C: '#555555',
  'C++': '#f34b7d',
  Rust: '#dea584',
  Go: '#00ADD8',
  Java: '#b07219',
  Swift: '#F05138',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Shell: '#89e051',
  Markdown: '#083fa1',
  JSON: '#292929',
  YAML: '#cb171e',
  Aether: '#58a6ff',
  Makefile: '#427819'
};

const EXT_TO_LANG = {
  js: 'JavaScript',
  mjs: 'JavaScript',
  cjs: 'JavaScript',
  ts: 'TypeScript',
  tsx: 'TypeScript',
  py: 'Python',
  v: 'Verilog',
  sv: 'SystemVerilog',
  c: 'C',
  h: 'C',
  cpp: 'C++',
  cc: 'C++',
  hpp: 'C++',
  rs: 'Rust',
  go: 'Go',
  java: 'Java',
  swift: 'Swift',
  html: 'HTML',
  htm: 'HTML',
  css: 'CSS',
  sh: 'Shell',
  bash: 'Shell',
  md: 'Markdown',
  json: 'JSON',
  yml: 'YAML',
  yaml: 'YAML',
  ae: 'Aether'
};

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .insights-shell {
      display: grid;
      grid-template-columns: 240px minmax(0, 1fr);
      gap: 24px;
      align-items: start;
    }
    .insights-nav {
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .insights-nav-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      padding: 8px 12px;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      color: #8b949e;
      font-size: 14px;
      font-weight: 500;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.12s ease, color 0.12s ease;
    }
    .insights-nav-item:hover {
      background-color: rgba(177, 186, 196, 0.1);
      color: #e6edf3;
    }
    .insights-nav-item.is-active {
      background-color: rgba(88, 166, 255, 0.12);
      border-color: rgba(88, 166, 255, 0.35);
      color: #e6edf3;
      font-weight: 600;
    }
    .insights-nav-label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .insights-main {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-width: 0;
    }
    .insights-section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding-bottom: 12px;
      border-bottom: 1px solid #30363d;
    }
    .insights-title {
      margin: 0;
      font-size: 20px;
      font-weight: 600;
      color: #e6edf3;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .insights-subtitle {
      font-size: 13px;
      color: #8b949e;
      margin-top: 2px;
    }
    .insights-period-wrap {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .insights-period-select {
      width: auto;
      min-width: 148px;
      background-color: #161b22;
      font-size: 13px;
    }
    .pulse-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 12px;
    }
    .pulse-card {
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .pulse-card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 12px;
      font-weight: 600;
      color: #8b949e;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .pulse-card-value {
      font-size: 28px;
      font-weight: 600;
      line-height: 1.15;
      color: #e6edf3;
    }
    .pulse-card-meta {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 12px;
      color: #8b949e;
    }
    .pulse-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
      flex-shrink: 0;
    }
    .pulse-overview-bar {
      display: flex;
      width: 100%;
      height: 10px;
      gap: 2px;
      border-radius: 6px;
      overflow: hidden;
      background-color: #0d1117;
      border: 1px solid #30363d;
    }
    .pulse-overview-seg {
      height: 100%;
      min-width: 3px;
    }
    .pulse-legend {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-top: 12px;
      font-size: 12px;
      color: #8b949e;
    }
    .pulse-narrative {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid #30363d;
      font-size: 13px;
      color: #8b949e;
      line-height: 1.5;
    }
    .pulse-narrative strong {
      color: #e6edf3;
    }
    .pulse-activity-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 16px;
    }
    .pulse-activity-item {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 16px;
      border-top: 1px solid #30363d;
      background-color: #0d1117;
    }
    .pulse-activity-item:first-child {
      border-top: none;
    }
    .pulse-activity-item:hover {
      background-color: #161b22;
    }
    .pulse-activity-main {
      min-width: 0;
      flex: 1;
    }
    .pulse-activity-title {
      display: block;
      color: #e6edf3;
      font-size: 13px;
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pulse-activity-title:hover {
      color: #58a6ff;
    }
    .pulse-activity-sub {
      font-size: 12px;
      color: #8b949e;
      margin-top: 2px;
    }
    .contributors-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .contributor-card {
      background-color: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      transition: border-color 0.12s ease, background-color 0.12s ease;
    }
    .contributor-card:hover {
      background-color: #161b22;
      border-color: #8b949e;
    }
    .contributor-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .contributor-user {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .contributor-name {
      font-size: 14px;
      font-weight: 600;
      color: #58a6ff;
      text-decoration: none;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .contributor-name:hover {
      text-decoration: underline;
    }
    .contributor-rank {
      font-size: 12px;
      color: #8b949e;
      font-family: ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, monospace;
      flex-shrink: 0;
    }
    .contributor-stats {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 12px;
      color: #8b949e;
    }
    .contributor-bar-track {
      width: 100%;
      height: 6px;
      border-radius: 4px;
      background-color: #21262d;
      overflow: hidden;
    }
    .contributor-bar-fill {
      height: 100%;
      border-radius: 4px;
      background-color: #238636;
      transition: width 0.2s ease;
    }
    .lang-card-bar {
      height: 12px;
      border-radius: 6px;
      margin-bottom: 16px;
    }
    .lang-legend-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 10px 16px;
    }
    .lang-legend-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 8px 10px;
      border: 1px solid #30363d;
      border-radius: 6px;
      background-color: #0d1117;
      font-size: 13px;
      transition: border-color 0.12s ease, background-color 0.12s ease;
    }
    .lang-legend-item:hover,
    .lang-legend-item.is-highlighted {
      background-color: #161b22;
      border-color: #58a6ff;
    }
    .lang-legend-left {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }
    .lang-legend-name {
      color: #e6edf3;
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .lang-legend-pct {
      color: #8b949e;
      font-family: ui-monospace, SFMono-Regular, SF Mono, Menlo, Consolas, monospace;
      font-size: 12px;
      flex-shrink: 0;
    }
    @media (max-width: 1012px) {
      .insights-shell {
        grid-template-columns: minmax(0, 1fr);
      }
      .insights-nav {
        flex-direction: row;
        overflow-x: auto;
      }
      .insights-nav-item {
        width: auto;
        white-space: nowrap;
      }
      .pulse-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 640px) {
      .pulse-grid,
      .pulse-activity-grid,
      .contributors-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `;
  document.head.appendChild(style);
}

function getLangColor(lang, repo) {
  if (repo && repo.language === lang && repo.languageColor) {
    return repo.languageColor;
  }
  return LANGUAGE_COLORS[lang] || '#8b949e';
}

function deriveLanguages(repo) {
  const raw = repo && repo.languages && typeof repo.languages === 'object' ? repo.languages : {};
  const entries = Object.entries(raw).filter(([, weight]) => Number(weight) > 0);

  if (entries.length === 0 && repo && repo.files && typeof repo.files === 'object') {
    const counts = {};
    for (const [filePath, content] of Object.entries(repo.files)) {
      const base = String(filePath).split('/').pop() || '';
      if (base === 'Makefile') {
        counts.Makefile = (counts.Makefile || 0) + Math.max(1, String(content || '').length);
        continue;
      }
      const ext = base.includes('.') ? base.split('.').pop().toLowerCase() : '';
      const lang = EXT_TO_LANG[ext];
      if (lang) {
        counts[lang] = (counts[lang] || 0) + Math.max(1, String(content || '').length);
      }
    }
    entries.push(...Object.entries(counts));
  }

  if (entries.length === 0 && repo && repo.language) {
    entries.push([repo.language, 100]);
  }

  const total = entries.reduce((sum, [, weight]) => sum + Number(weight), 0);
  if (total <= 0) return [];

  return entries
    .map(([name, weight]) => ({
      name,
      weight: Number(weight),
      percent: (Number(weight) / total) * 100,
      color: getLangColor(name, repo)
    }))
    .sort((a, b) => b.weight - a.weight);
}

function filterByPeriod(items, days, dateFields = ['createdAt', 'updatedAt', 'date']) {
  if (!days) return items;
  const cutoff = Date.now() - days * 86400 * 1000;
  return items.filter((item) => {
    if (!item) return false;
    for (const key of dateFields) {
      if (item[key]) {
        const ts = new Date(item[key]).getTime();
        if (!Number.isNaN(ts)) return ts >= cutoff;
      }
    }
    return true;
  });
}

function buildContributors(repo, commits, issues, pulls) {
  const map = new Map();

  function touch(login, ts) {
    const key = String(login || '').trim();
    if (!key) return null;
    if (!map.has(key)) {
      map.set(key, {
        login: key,
        commits: 0,
        pulls: 0,
        mergedPulls: 0,
        issues: 0,
        additions: 0,
        deletions: 0,
        score: 0,
        lastActive: null
      });
    }
    const entry = map.get(key);
    if (ts) {
      const nextTime = new Date(ts).getTime();
      const prevTime = entry.lastActive ? new Date(entry.lastActive).getTime() : 0;
      if (!Number.isNaN(nextTime) && nextTime >= prevTime) {
        entry.lastActive = ts;
      }
    }
    return entry;
  }

  for (const c of commits) {
    const entry = touch(c && c.author, c && c.date);
    if (entry) {
      entry.commits += 1;
      entry.score += 3;
    }
  }

  for (const pr of pulls) {
    const entry = touch(pr && pr.author, (pr && (pr.updatedAt || pr.createdAt)) || null);
    if (entry) {
      entry.pulls += 1;
      if (pr.state === 'merged') entry.mergedPulls += 1;
      entry.additions += Number(pr.additions) || 0;
      entry.deletions += Number(pr.deletions) || 0;
      entry.score += 2;
    }
  }

  for (const iss of issues) {
    const entry = touch(iss && iss.author, (iss && (iss.updatedAt || iss.createdAt)) || null);
    if (entry) {
      entry.issues += 1;
      entry.score += 1;
    }
  }

  if (map.size === 0 && repo && repo.owner) {
    touch(repo.owner, repo.updatedAt || repo.createdAt);
  }

  return Array.from(map.values()).sort(
    (a, b) => b.commits - a.commits || b.score - a.score || a.login.localeCompare(b.login)
  );
}

function renderPulseSection(repo, commits, issues, pulls, periodDays) {
  const scopedCommits = filterByPeriod(commits, periodDays, ['date', 'createdAt']);
  const scopedIssues = filterByPeriod(issues, periodDays, ['updatedAt', 'createdAt']);
  const scopedPulls = filterByPeriod(pulls, periodDays, ['updatedAt', 'createdAt', 'mergedAt']);

  const openPulls = scopedPulls.filter((p) => p.state === 'open');
  const mergedPulls = scopedPulls.filter((p) => p.state === 'merged');
  const closedPulls = scopedPulls.filter((p) => p.state === 'closed');
  const openIssues = scopedIssues.filter((i) => i.state === 'open');
  const closedIssues = scopedIssues.filter((i) => i.state === 'closed');

  const uniqueAuthors = new Set(scopedCommits.map((c) => c.author).filter(Boolean));
  const totalAdditions = scopedPulls.reduce((sum, p) => sum + (Number(p.additions) || 0), 0);
  const totalDeletions = scopedPulls.reduce((sum, p) => sum + (Number(p.deletions) || 0), 0);
  const branchCount = Array.isArray(repo.branches) && repo.branches.length > 0 ? repo.branches.length : 1;
  const releaseCount = Array.isArray(repo.releases) ? repo.releases.length : 0;
  const fileCount = repo.files && typeof repo.files === 'object' ? Object.keys(repo.files).length : 0;
  const latestCommit = scopedCommits[0] || commits[0] || null;

  const totalBarItems = mergedPulls.length + openPulls.length + closedIssues.length + openIssues.length;
  const pct = (n) => (totalBarItems > 0 ? ((n / totalBarItems) * 100).toFixed(2) : '0');

  const ownerEnc = encodeURIComponent(repo.owner);
  const repoEnc = encodeURIComponent(repo.name);

  return `
    <section class="gh-card" aria-label="Pulse summary">
      <div class="gh-card-header">
        <span class="flex items-center gap-2">${icon('flame')} <span>Pulse</span></span>
        <span class="text-small text-muted">${periodDays ? `Last ${periodDays} days` : 'All-time activity'}</span>
      </div>
      <div class="gh-card-body">
        <div class="pulse-grid">
          <div class="pulse-card">
            <div class="pulse-card-top">
              <span>Commits</span>
              <span style="color:#58a6ff;">${icon('commit')}</span>
            </div>
            <div class="pulse-card-value">${scopedCommits.length}</div>
            <div class="pulse-card-meta">
              <span class="pulse-pill"><span class="pulse-dot" style="background:#58a6ff;"></span>${uniqueAuthors.size} author${uniqueAuthors.size === 1 ? '' : 's'}</span>
              <span class="pulse-pill">${icon('branch', 12)} ${branchCount} branch${branchCount === 1 ? '' : 'es'}</span>
            </div>
          </div>

          <div class="pulse-card">
            <div class="pulse-card-top">
              <span>Pull requests</span>
              <span style="color:#a371f7;">${icon('pr')}</span>
            </div>
            <div class="pulse-card-value">${scopedPulls.length}</div>
            <div class="pulse-card-meta">
              <span class="pulse-pill"><span class="pulse-dot" style="background:#a371f7;"></span>${mergedPulls.length} merged</span>
              <span class="pulse-pill"><span class="pulse-dot" style="background:#238636;"></span>${openPulls.length} open</span>
              ${closedPulls.length > 0 ? `<span class="pulse-pill"><span class="pulse-dot" style="background:#f85149;"></span>${closedPulls.length} closed</span>` : ''}
            </div>
          </div>

          <div class="pulse-card">
            <div class="pulse-card-top">
              <span>Issues</span>
              <span style="color:#3fb950;">${icon('issue')}</span>
            </div>
            <div class="pulse-card-value">${scopedIssues.length}</div>
            <div class="pulse-card-meta">
              <span class="pulse-pill"><span class="pulse-dot" style="background:#238636;"></span>${openIssues.length} open</span>
              <span class="pulse-pill"><span class="pulse-dot" style="background:#f85149;"></span>${closedIssues.length} closed</span>
            </div>
          </div>

          <div class="pulse-card">
            <div class="pulse-card-top">
              <span>Repository</span>
              <span style="color:#e3b341;">${icon('star')}</span>
            </div>
            <div class="pulse-card-value">${Number(repo.stars) || 0}</div>
            <div class="pulse-card-meta">
              <span class="pulse-pill">${icon('fork', 12)} ${Number(repo.forks) || 0} forks</span>
              <span class="pulse-pill">${icon('file', 12)} ${fileCount} files</span>
              <span class="pulse-pill">${icon('tag', 12)} ${releaseCount} releases</span>
            </div>
          </div>
        </div>

        ${totalBarItems > 0 ? `
          <div class="mt-3">
            <div class="pulse-overview-bar" role="img" aria-label="Pull requests and issues distribution">
              ${mergedPulls.length > 0 ? `<div class="pulse-overview-seg" style="width:${pct(mergedPulls.length)}%;background:#a371f7;" title="${mergedPulls.length} merged pull requests"></div>` : ''}
              ${openPulls.length > 0 ? `<div class="pulse-overview-seg" style="width:${pct(openPulls.length)}%;background:#238636;" title="${openPulls.length} open pull requests"></div>` : ''}
              ${openIssues.length > 0 ? `<div class="pulse-overview-seg" style="width:${pct(openIssues.length)}%;background:#58a6ff;" title="${openIssues.length} open issues"></div>` : ''}
              ${closedIssues.length > 0 ? `<div class="pulse-overview-seg" style="width:${pct(closedIssues.length)}%;background:#f85149;" title="${closedIssues.length} closed issues"></div>` : ''}
            </div>
            <div class="pulse-legend">
              <span><span class="pulse-dot" style="background:#a371f7;margin-right:6px;"></span>Merged PRs (${mergedPulls.length})</span>
              <span><span class="pulse-dot" style="background:#238636;margin-right:6px;"></span>Open PRs (${openPulls.length})</span>
              <span><span class="pulse-dot" style="background:#58a6ff;margin-right:6px;"></span>Open issues (${openIssues.length})</span>
              <span><span class="pulse-dot" style="background:#f85149;margin-right:6px;"></span>Closed issues (${closedIssues.length})</span>
            </div>
          </div>
        ` : ''}

        <p class="pulse-narrative">
          <strong>${uniqueAuthors.size}</strong> author${uniqueAuthors.size === 1 ? '' : 's'} pushed
          <strong>${scopedCommits.length}</strong> commit${scopedCommits.length === 1 ? '' : 's'}
          to <strong>${esc(repo.defaultBranch || 'main')}</strong>${totalAdditions || totalDeletions
            ? `, with <span style="color:#3fb950;">+${totalAdditions}</span> additions and <span style="color:#f85149;">-${totalDeletions}</span> deletions across pull requests`
            : ''}.${latestCommit ? ` Latest commit <a href="#/${ownerEnc}/${repoEnc}/commits" class="mono">${esc(latestCommit.sha)}</a> ${esc(timeAgo(latestCommit.date))}.` : ''}
        </p>

        <div class="pulse-activity-grid mt-3">
          <div class="gh-box">
            <div class="gh-card-header" style="padding:10px 14px;font-size:13px;">
              <span>Recent commits</span>
              <a href="#/${ownerEnc}/${repoEnc}/commits" class="text-small">View all</a>
            </div>
            ${scopedCommits.length > 0
              ? scopedCommits.slice(0, 4).map((c) => `
                <div class="pulse-activity-item">
                  <div class="pulse-activity-main">
                    <a href="#/${ownerEnc}/${repoEnc}/commits" class="pulse-activity-title">${esc(c.message || 'Commit')}</a>
                    <div class="pulse-activity-sub">${esc(c.author || repo.owner)} committed ${esc(timeAgo(c.date))}</div>
                  </div>
                  <span class="badge mono">${esc((c.sha || '').slice(0, 7))}</span>
                </div>
              `).join('')
              : `<div class="pulse-activity-item"><span class="text-muted text-small">No commits in this period.</span></div>`}
          </div>

          <div class="gh-box">
            <div class="gh-card-header" style="padding:10px 14px;font-size:13px;">
              <span>Recent issues &amp; pull requests</span>
              <a href="#/${ownerEnc}/${repoEnc}/issues" class="text-small">Browse</a>
            </div>
            ${(() => {
              const combined = [
                ...scopedPulls.map((p) => ({ kind: 'pr', item: p, ts: p.updatedAt || p.createdAt })),
                ...scopedIssues.map((i) => ({ kind: 'issue', item: i, ts: i.updatedAt || i.createdAt }))
              ]
                .sort((a, b) => new Date(b.ts || 0) - new Date(a.ts || 0))
                .slice(0, 4);

              if (combined.length === 0) {
                return `<div class="pulse-activity-item"><span class="text-muted text-small">No issue or pull request activity in this period.</span></div>`;
              }

              return combined.map(({ kind, item }) => {
                const isPr = kind === 'pr';
                const href = isPr
                  ? `#/${ownerEnc}/${repoEnc}/pull/${encodeURIComponent(item.number)}`
                  : `#/${ownerEnc}/${repoEnc}/issues/${encodeURIComponent(item.number)}`;
                const badgeClass = item.state === 'merged'
                  ? 'badge-merged'
                  : item.state === 'closed'
                    ? 'badge-danger'
                    : 'badge-open';
                return `
                  <div class="pulse-activity-item">
                    <div class="pulse-activity-main">
                      <a href="${href}" class="pulse-activity-title">${isPr ? icon('pr', 13) : icon('issue', 13)} ${esc(item.title)}</a>
                      <div class="pulse-activity-sub">#${esc(item.number)} opened by ${esc(item.author || 'unknown')} ${esc(timeAgo(item.createdAt))}</div>
                    </div>
                    <span class="badge ${badgeClass}">${esc(item.state || 'open')}</span>
                  </div>
                `;
              }).join('');
            })()}
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderContributorsSection(contributors) {
  const maxCommits = Math.max(1, ...contributors.map((c) => c.commits || c.score || 1));

  return `
    <section class="gh-card" aria-label="Contributors">
      <div class="gh-card-header">
        <span class="flex items-center gap-2">${icon('user')} <span>Contributors</span></span>
        <span class="badge">${contributors.length}</span>
      </div>
      <div class="gh-card-body">
        ${contributors.length === 0
          ? emptyState('No contributors yet', 'Commits, pull requests, and issues will appear here once activity begins.')
          : `
            <div class="contributors-grid">
              ${contributors.map((c, idx) => {
                const metric = c.commits > 0 ? c.commits : c.score;
                const widthPct = Math.max(6, Math.round((metric / maxCommits) * 100));
                const avatarUrl = `https://api.dicebear.com/9.x/identicon/svg?seed=${encodeURIComponent(c.login)}`;
                return `
                  <article class="contributor-card">
                    <div class="contributor-head">
                      <div class="contributor-user">
                        <span class="avatar">
                          <img src="${esc(avatarUrl)}" alt="${esc(c.login)}" loading="lazy" />
                        </span>
                        <div style="min-width:0;">
                          <a class="contributor-name" href="#/${encodeURIComponent(c.login)}">${esc(c.login)}</a>
                          <div class="text-small text-muted">${c.lastActive ? `Active ${esc(timeAgo(c.lastActive))}` : 'Repository contributor'}</div>
                        </div>
                      </div>
                      <span class="contributor-rank">#${idx + 1}</span>
                    </div>
                    <div class="contributor-stats">
                      <span><strong style="color:#e6edf3;">${c.commits}</strong> commit${c.commits === 1 ? '' : 's'}</span>
                      <span><strong style="color:#e6edf3;">${c.pulls}</strong> PR${c.pulls === 1 ? '' : 's'}</span>
                      <span><strong style="color:#e6edf3;">${c.issues}</strong> issue${c.issues === 1 ? '' : 's'}</span>
                      ${(c.additions || c.deletions) ? `
                        <span><span style="color:#3fb950;">+${c.additions}</span> <span style="color:#f85149;">-${c.deletions}</span></span>
                      ` : ''}
                    </div>
                    <div class="contributor-bar-track" aria-label="${c.commits} commits">
                      <div class="contributor-bar-fill" style="width:${widthPct}%;"></div>
                    </div>
                  </article>
                `;
              }).join('')}
            </div>
          `}
      </div>
    </section>
  `;
}

function renderLanguagesSection(languages) {
  return `
    <section class="gh-card" aria-label="Languages">
      <div class="gh-card-header">
        <span class="flex items-center gap-2">${icon('code')} <span>Languages</span></span>
        <span class="badge">${languages.length}</span>
      </div>
      <div class="gh-card-body">
        ${languages.length === 0
          ? emptyState('No language data detected', 'Add source files to this repository to compute its language breakdown.')
          : `
            <div class="lang-bar lang-card-bar" role="img" aria-label="Repository language breakdown">
              ${languages.map((lang) => `
                <span
                  data-lang="${esc(lang.name)}"
                  style="width:${lang.percent.toFixed(2)}%;background-color:${esc(lang.color)};"
                  title="${esc(lang.name)} ${lang.percent.toFixed(1)}%"
                ></span>
              `).join('')}
            </div>
            <div class="lang-legend-grid">
              ${languages.map((lang) => `
                <div class="lang-legend-item" data-lang-legend="${esc(lang.name)}">
                  <span class="lang-legend-left">
                    <span class="lang-dot" style="background-color:${esc(lang.color)};"></span>
                    <span class="lang-legend-name">${esc(lang.name)}</span>
                  </span>
                  <span class="lang-legend-pct">${lang.percent.toFixed(1)}%</span>
                </div>
              `).join('')}
            </div>
          `}
      </div>
    </section>
  `;
}

export async function renderInsights(el, owner, repo) {
  if (!el) return;
  ensureStyles();

  el.innerHTML = `
    <div id="insights-repo-header"></div>
    <div class="gh-container">
      <div class="gh-card">
        <div class="gh-card-body text-muted">Loading repository insights...</div>
      </div>
    </div>
  `;

  const base = `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const [repoRes, commitsRes, issuesRes, pullsRes] = await Promise.allSettled([
    api(base),
    api(`${base}/commits`),
    api(`${base}/issues?state=all`),
    api(`${base}/pulls?state=all`)
  ]);

  if (repoRes.status === 'rejected') {
    throw repoRes.reason;
  }

  const repoData = repoRes.value;
  const commits = commitsRes.status === 'fulfilled'
    ? (Array.isArray(commitsRes.value) ? commitsRes.value : (commitsRes.value?.commits || []))
    : (Array.isArray(repoData.commits) ? repoData.commits : []);
  const issues = issuesRes.status === 'fulfilled' && Array.isArray(issuesRes.value)
    ? issuesRes.value
    : [];
  const pulls = pullsRes.status === 'fulfilled' && Array.isArray(pullsRes.value)
    ? pullsRes.value
    : [];

  const openIssuesCount = issues.filter((i) => i && i.state === 'open').length;
  const openPullsCount = pulls.filter((p) => p && p.state === 'open').length;

  renderRepoHeader(
    el.querySelector('#insights-repo-header'),
    repoData,
    'insights',
    { issues: openIssuesCount, pulls: openPullsCount }
  );

  const contributors = buildContributors(repoData, commits, issues, pulls);
  const languages = deriveLanguages(repoData);

  const state = {
    tab: 'all',
    periodDays: 0
  };

  const container = document.createElement('div');
  container.className = 'gh-container';
  el.appendChild(container);
  const loadingCard = el.querySelector('.gh-container');
  if (loadingCard && loadingCard !== container) {
    loadingCard.remove();
  }

  function renderContent() {
    const showPulse = state.tab === 'all' || state.tab === 'pulse';
    const showContributors = state.tab === 'all' || state.tab === 'contributors';
    const showLanguages = state.tab === 'all' || state.tab === 'languages';

    container.innerHTML = `
      <div class="insights-shell">
        <aside aria-label="Insights navigation">
          <nav class="insights-nav">
            <button type="button" class="insights-nav-item ${state.tab === 'all' ? 'is-active' : ''}" data-insights-tab="all">
              <span class="insights-nav-label">${icon('graph')} <span>Overview</span></span>
            </button>
            <button type="button" class="insights-nav-item ${state.tab === 'pulse' ? 'is-active' : ''}" data-insights-tab="pulse">
              <span class="insights-nav-label">${icon('flame')} <span>Pulse</span></span>
              <span class="badge">${commits.length + issues.length + pulls.length}</span>
            </button>
            <button type="button" class="insights-nav-item ${state.tab === 'contributors' ? 'is-active' : ''}" data-insights-tab="contributors">
              <span class="insights-nav-label">${icon('user')} <span>Contributors</span></span>
              <span class="badge">${contributors.length}</span>
            </button>
            <button type="button" class="insights-nav-item ${state.tab === 'languages' ? 'is-active' : ''}" data-insights-tab="languages">
              <span class="insights-nav-label">${icon('code')} <span>Languages</span></span>
              <span class="badge">${languages.length}</span>
            </button>
          </nav>
        </aside>

        <div class="insights-main">
          <div class="insights-section-head">
            <div>
              <h1 class="insights-title">${icon('graph', 20)} <span>Repository Insights</span></h1>
              <div class="insights-subtitle">Activity pulse, top contributors, and language composition for ${esc(repoData.fullName || `${owner}/${repo}`)}</div>
            </div>
            ${showPulse ? `
              <div class="insights-period-wrap">
                <label for="insights-period-select" class="text-small text-muted">Period:</label>
                <select id="insights-period-select" class="select insights-period-select">
                  <option value="0" ${state.periodDays === 0 ? 'selected' : ''}>All time</option>
                  <option value="30" ${state.periodDays === 30 ? 'selected' : ''}>Last 30 days</option>
                  <option value="7" ${state.periodDays === 7 ? 'selected' : ''}>Last 7 days</option>
                </select>
              </div>
            ` : ''}
          </div>

          ${showPulse ? renderPulseSection(repoData, commits, issues, pulls, state.periodDays) : ''}
          ${showContributors ? renderContributorsSection(contributors) : ''}
          ${showLanguages ? renderLanguagesSection(languages) : ''}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-insights-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tab = btn.getAttribute('data-insights-tab') || 'all';
        renderContent();
      });
    });

    const periodSelect = container.querySelector('#insights-period-select');
    if (periodSelect) {
      periodSelect.addEventListener('change', (e) => {
        state.periodDays = Number(e.target.value) || 0;
        renderContent();
      });
    }

    container.querySelectorAll('.lang-bar [data-lang]').forEach((seg) => {
      const lang = seg.getAttribute('data-lang');
      const legend = container.querySelector(`[data-lang-legend="${CSS.escape(lang || '')}"]`);
      if (!legend) return;
      seg.addEventListener('mouseenter', () => legend.classList.add('is-highlighted'));
      seg.addEventListener('mouseleave', () => legend.classList.remove('is-highlighted'));
    });
  }

  renderContent();
}
