import { api, esc } from '../core/api.js';
import { icon } from '../ui/icons.js';

export async function renderOrg(el, login) {
  const org = await api(`/api/orgs/${encodeURIComponent(login)}`);
  const repos = org.repos || [];
  const members = org.members || [];

  el.innerHTML = `
    <div class="gh-container mt-3">
      <div class="gh-card mb-3">
        <div class="gh-card-body flex items-center gap-3">
          <div>${icon('org', 36)}</div>
          <div>
            <h2>${esc(org.name || org.login)}</h2>
            <p class="text-muted mt-2">${esc(org.description || '')}</p>
          </div>
        </div>
      </div>

      <div class="gh-two-col">
        <section>
          <h3 class="mb-2">Repositories (${repos.length})</h3>
          <div class="gh-box">
            ${repos.map(r => `
              <div class="gh-box-row flex items-center justify-between">
                <div>
                  <a href="#/${esc(r.owner)}/${esc(r.name)}"><strong>${esc(r.name)}</strong></a>
                  <div class="text-small text-muted mt-2">${esc(r.description || '')}</div>
                </div>
                <span class="text-small text-muted">${icon('star', 12)} ${r.stars || 0}</span>
              </div>
            `).join('') || '<div class="gh-box-row text-muted">No repositories.</div>'}
          </div>
        </section>
        <aside>
          <h3 class="mb-2">People (${members.length})</h3>
          <div class="gh-box">
            ${members.map(m => {
              const name = typeof m === 'string' ? m : m.login;
              return `<div class="gh-box-row"><a href="#/${esc(name)}"><strong>@${esc(name)}</strong></a></div>`;
            }).join('') || '<div class="gh-box-row text-muted">No members.</div>'}
          </div>
        </aside>
      </div>
    </div>
  `;
}
