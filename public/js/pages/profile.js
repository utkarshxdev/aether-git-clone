import { api, esc } from '../core/api.js';
import { icon } from '../ui/icons.js';

function buildHeatmap(seedStr) {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  const cells = [];
  for (let i = 0; i < 52 * 7; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const lvl = (seed >>> 29) % 5;
    cells.push(`<div class="heatmap-cell" data-level="${lvl}" title="Contributions: ${lvl * 3}"></div>`);
  }
  return `<div class="heatmap-grid">${cells.join('')}</div>`;
}

export async function renderProfile(el, login) {
  const user = await api(`/api/users/${encodeURIComponent(login)}`);
  const repos = user.repos || [];
  const pinnedNames = user.pinned || [];
  const pinned = pinnedNames.length
    ? repos.filter(r => pinnedNames.includes(r.name))
    : repos.slice(0, 4);

  el.innerHTML = `
    <div class="gh-container mt-3">
      <div class="gh-two-col">
        <aside>
          <img class="avatar avatar-lg mb-2" src="${esc(user.avatar || '')}" alt="${esc(user.login)}" />
          <h2>${esc(user.name || user.login)}</h2>
          <p class="text-muted mb-2">@${esc(user.login)}</p>
          ${user.bio ? `<p class="mb-2">${esc(user.bio)}</p>` : ''}
          <div class="text-small text-muted flex gap-2 mb-2">
            <span><strong>${user.followers || 0}</strong> followers</span>
            <span>·</span>
            <span><strong>${user.following || 0}</strong> following</span>
          </div>
          ${user.company ? `<div class="text-small text-muted">${icon('org', 14)} ${esc(user.company)}</div>` : ''}
          ${user.location ? `<div class="text-small text-muted">${icon('globe', 14)} ${esc(user.location)}</div>` : ''}
        </aside>
        <section>
          <h3 class="mb-2">Pinned</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px" class="mb-3">
            ${pinned.map(r => `
              <div class="gh-card">
                <div class="gh-card-body">
                  <a href="#/${esc(r.owner)}/${esc(r.name)}"><strong>${icon('repo', 14)} ${esc(r.name)}</strong></a>
                  <p class="text-small text-muted mt-2 mb-2">${esc(r.description || '')}</p>
                  <div class="text-small text-muted flex gap-3">
                    <span><span class="lang-dot" style="background:${esc(r.languageColor || '#58a6ff')}"></span>${esc(r.language || 'Text')}</span>
                    <span>${icon('star', 12)} ${r.stars || 0}</span>
                    <span>${icon('fork', 12)} ${r.forks || 0}</span>
                  </div>
                </div>
              </div>
            `).join('') || '<div class="text-muted">No pinned repositories.</div>'}
          </div>

          <h3 class="mb-2">Contributions in the last year</h3>
          <div class="gh-card mb-3">
            <div class="gh-card-body" style="overflow-x:auto">
              ${buildHeatmap(user.login)}
            </div>
          </div>

          <h3 class="mb-2">Repositories (${repos.length})</h3>
          <div class="gh-box">
            ${repos.map(r => `
              <div class="gh-box-row flex items-center justify-between">
                <div>
                  <a href="#/${esc(r.owner)}/${esc(r.name)}"><strong>${esc(r.name)}</strong></a>
                  <span class="badge">${esc(r.visibility || 'public')}</span>
                  <div class="text-small text-muted mt-2">${esc(r.description || '')}</div>
                </div>
                <div class="text-small text-muted flex gap-3">
                  <span>${esc(r.language || '')}</span>
                  <span>${icon('star', 12)} ${r.stars || 0}</span>
                </div>
              </div>
            `).join('') || '<div class="gh-box-row text-muted">No repositories yet.</div>'}
          </div>
        </section>
      </div>
    </div>
  `;
}
