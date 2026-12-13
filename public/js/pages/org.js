import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';

export async function renderOrg(el, login) {
  const org = await api(`/api/orgs/${encodeURIComponent(login)}`);
  const repos = Array.isArray(org.repos) ? org.repos : [];
  const members = Array.isArray(org.members) ? org.members : [];
  let activeTab = 'repos';
  let query = '';
  let lang = 'all';
  const langs = Array.from(new Set(repos.map(r => r.language).filter(Boolean))).sort();

  const draw = () => {
    const filteredRepos = repos.filter(r => {
      if (lang !== 'all' && (r.language || '') !== lang) return false;
      if (query && !(`${r.name} ${r.description || ''}`).toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });

    el.innerHTML = `
      <div class="gh-container mt-3">
        <div class="gh-card mb-3">
          <div class="gh-card-body flex items-center justify-between" style="flex-wrap:wrap;gap:16px">
            <div class="flex items-center gap-3">
              <div>${icon('org', 36)}</div>
              <div>
                <div class="flex items-center gap-2">
                  <h2 style="margin:0">${esc(org.name || org.login)}</h2>
                  <span class="badge" style="color:#3fb950;border-color:rgba(63,185,80,0.4)">Verified</span>
                </div>
                <p class="text-muted mt-1" style="margin-bottom:0">${esc(org.description || '')}</p>
              </div>
            </div>
            <div class="flex gap-2">
              <button type="button" class="btn btn-sm ${activeTab === 'repos' ? 'btn-primary' : ''}" data-org-tab="repos">Repositories <span class="badge">${repos.length}</span></button>
              <button type="button" class="btn btn-sm ${activeTab === 'people' ? 'btn-primary' : ''}" data-org-tab="people">People <span class="badge">${members.length}</span></button>
            </div>
          </div>
        </div>

        ${activeTab === 'repos' ? `
          <div class="flex gap-2 mb-3" style="flex-wrap:wrap">
            <input class="input" style="flex:1;min-width:200px" id="org-repo-q" placeholder="Find a repository..." value="${esc(query)}" />
            <select class="select" id="org-repo-lang">
              <option value="all">Language: All</option>
              ${langs.map(l => `<option value="${esc(l)}" ${lang === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}
            </select>
          </div>
          <div class="gh-box">
            ${filteredRepos.map(r => `
              <div class="gh-box-row flex items-center justify-between" style="flex-wrap:wrap;gap:8px">
                <div>
                  <a href="#/${esc(r.owner)}/${esc(r.name)}"><strong>${esc(r.name)}</strong></a>
                  <span class="badge">${esc(r.visibility || 'public')}</span>
                  <div class="text-small text-muted mt-2">${esc(r.description || '')}</div>
                  <div class="text-small text-muted flex gap-3 mt-2">
                    ${r.language ? `<span>${esc(r.language)}</span>` : ''}
                    ${r.updatedAt ? `<span>Updated ${timeAgo(r.updatedAt)}</span>` : ''}
                  </div>
                </div>
                <div class="text-small text-muted flex gap-3">
                  <span>${icon('star', 12)} ${r.stars || 0}</span>
                  <span>${icon('fork', 12)} ${r.forks || 0}</span>
                </div>
              </div>
            `).join('') || '<div class="gh-box-row text-muted">No matching repositories.</div>'}
          </div>
        ` : `
          <div class="gh-box">
            ${members.map(m => {
              const name = typeof m === 'string' ? m : m.login;
              const bio = typeof m === 'object' ? (m.bio || '') : '';
              return `
                <div class="gh-box-row flex items-center justify-between">
                  <div>
                    <a href="#/${esc(name)}"><strong>@${esc(name)}</strong></a>
                    ${bio ? `<div class="text-small text-muted mt-1">${esc(bio)}</div>` : ''}
                  </div>
                  <span class="badge">Member</span>
                </div>
              `;
            }).join('') || '<div class="gh-box-row text-muted">No members.</div>'}
          </div>
        `}
      </div>
    `;

    el.querySelectorAll('[data-org-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.orgTab;
        draw();
      });
    });
    el.querySelector('#org-repo-q')?.addEventListener('input', (e) => {
      query = e.target.value;
      draw();
      el.querySelector('#org-repo-q')?.focus();
    });
    el.querySelector('#org-repo-lang')?.addEventListener('change', (e) => {
      lang = e.target.value;
      draw();
    });
  };

  draw();
}
