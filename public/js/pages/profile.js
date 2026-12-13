import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/toast.js';

function buildRealHeatmap(contributions) {
  const days = Array.isArray(contributions?.days) && contributions.days.length === 364
    ? contributions.days
    : new Array(364).fill(0);
  const cells = days.map((count, idx) => {
    const lvl = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
    const daysAgo = 363 - idx;
    const d = new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
    return `<div class="heatmap-cell" data-level="${lvl}" title="${count} contribution${count === 1 ? '' : 's'} on ${d}"></div>`;
  });
  return `<div class="heatmap-grid">${cells.join('')}</div>`;
}

export async function renderProfile(el, login) {
  const [user, me] = await Promise.all([
    api(`/api/users/${encodeURIComponent(login)}`),
    api('/api/me').catch(() => ({ authenticated: false, login: null }))
  ]);

  const repos = Array.isArray(user.repos) ? user.repos : [];
  const starredRepos = Array.isArray(user.starredRepos) ? user.starredRepos : [];
  const orgs = Array.isArray(user.orgs) ? user.orgs : [];
  const isSelf = me.authenticated && me.login && me.login.toLowerCase() === user.login.toLowerCase();

  let activeTab = 'overview';
  let repoSearch = '';
  let repoLang = 'all';
  let editingPins = false;
  let following = Boolean(user.isFollowing);
  let followersCount = Number(user.followers || 0);

  const langs = Array.from(new Set(repos.map(r => r.language).filter(Boolean))).sort();

  const renderRepoCard = (r) => `
    <div class="gh-box-row flex items-center justify-between" style="flex-wrap:wrap;gap:8px">
      <div>
        <div class="flex items-center gap-2">
          <a href="#/${esc(r.owner)}/${esc(r.name)}"><strong>${esc(r.owner !== user.login ? `${r.owner}/${r.name}` : r.name)}</strong></a>
          <span class="badge">${esc(r.visibility || 'public')}</span>
          ${r.forkedFrom ? `<span class="text-small text-muted">Forked from ${esc(r.forkedFrom)}</span>` : ''}
        </div>
        <div class="text-small text-muted mt-2">${esc(r.description || '')}</div>
        <div class="text-small text-muted flex gap-3 mt-2">
          ${r.language ? `<span><span class="lang-dot" style="background:${esc(r.languageColor || '#58a6ff')}"></span>${esc(r.language)}</span>` : ''}
          <span>${icon('star', 12)} ${r.stars || 0}</span>
          <span>${icon('fork', 12)} ${r.forks || 0}</span>
          ${r.updatedAt ? `<span>Updated ${timeAgo(r.updatedAt)}</span>` : ''}
        </div>
      </div>
    </div>
  `;

  const draw = () => {
    const pinnedNames = Array.isArray(user.pinned) ? user.pinned : [];
    const pinned = pinnedNames.length
      ? repos.filter(r => pinnedNames.includes(r.name))
      : repos.slice(0, 4);
    const totalContribs = user.contributions?.total ?? 0;

    const filteredRepos = repos.filter(r => {
      if (repoLang !== 'all' && (r.language || '') !== repoLang) return false;
      if (repoSearch && !(`${r.name} ${r.description || ''}`).toLowerCase().includes(repoSearch.toLowerCase())) return false;
      return true;
    });

    let tabHtml = '';
    if (activeTab === 'overview') {
      tabHtml = `
        <div class="flex items-center justify-between mb-2">
          <h3>Pinned</h3>
          ${isSelf ? `<button type="button" class="btn btn-sm" id="toggle-pins-btn">${editingPins ? 'Close picker' : 'Customize your pins'}</button>` : ''}
        </div>
        ${editingPins ? `
          <form id="pins-form" class="gh-card mb-3">
            <div class="gh-card-header"><strong>Select up to 6 repositories to pin</strong></div>
            <div class="gh-card-body">
              <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px" class="mb-3">
                ${repos.map(r => `
                  <label class="text-small"><input type="checkbox" name="pin-repo" value="${esc(r.name)}" ${pinnedNames.includes(r.name) ? 'checked' : ''} /> ${esc(r.name)}</label>
                `).join('')}
              </div>
              <button type="submit" class="btn btn-primary btn-sm">Save pins</button>
            </div>
          </form>
        ` : ''}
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

        <h3 class="mb-2">${totalContribs} contribution${totalContribs === 1 ? '' : 's'} in the last year</h3>
        <div class="gh-card mb-3">
          <div class="gh-card-body" style="overflow-x:auto">
            ${buildRealHeatmap(user.contributions)}
          </div>
        </div>

        <h3 class="mb-2">Popular repositories</h3>
        <div class="gh-box">
          ${repos.slice(0, 6).map(renderRepoCard).join('') || '<div class="gh-box-row text-muted">No repositories yet.</div>'}
        </div>
      `;
    } else if (activeTab === 'repositories') {
      tabHtml = `
        <div class="flex gap-2 mb-3" style="flex-wrap:wrap">
          <input class="input" style="flex:1;min-width:200px" id="prof-repo-q" placeholder="Find a repository..." value="${esc(repoSearch)}" />
          <select class="select" id="prof-repo-lang">
            <option value="all">Language: All</option>
            ${langs.map(l => `<option value="${esc(l)}" ${repoLang === l ? 'selected' : ''}>${esc(l)}</option>`).join('')}
          </select>
          ${isSelf ? `<a class="btn btn-primary btn-sm" href="#/new">New</a>` : ''}
        </div>
        <div class="gh-box">
          ${filteredRepos.map(renderRepoCard).join('') || '<div class="gh-box-row text-muted">No matching repositories.</div>'}
        </div>
      `;
    } else if (activeTab === 'stars') {
      tabHtml = `
        <div class="gh-box">
          ${starredRepos.map(renderRepoCard).join('') || '<div class="gh-box-row text-muted">No starred repositories yet.</div>'}
        </div>
      `;
    }

    el.innerHTML = `
      <div class="gh-container mt-3">
        <div class="flex gap-2 mb-3" style="border-bottom:1px solid #30363d;padding-bottom:8px">
          <button type="button" class="btn btn-sm ${activeTab === 'overview' ? 'btn-primary' : ''}" data-prof-tab="overview">Overview</button>
          <button type="button" class="btn btn-sm ${activeTab === 'repositories' ? 'btn-primary' : ''}" data-prof-tab="repositories">Repositories <span class="badge">${repos.length}</span></button>
          <button type="button" class="btn btn-sm ${activeTab === 'stars' ? 'btn-primary' : ''}" data-prof-tab="stars">Stars <span class="badge">${starredRepos.length}</span></button>
        </div>

        <div class="gh-two-col">
          <aside>
            <img class="avatar avatar-lg mb-2" src="${esc(user.avatar || '')}" alt="${esc(user.login)}" />
            <h2>${esc(user.name || user.login)}</h2>
            <p class="text-muted mb-2">@${esc(user.login)}</p>
            ${user.bio ? `<p class="mb-2">${esc(user.bio)}</p>` : ''}
            ${isSelf
              ? `<a href="#/settings" class="btn btn-sm w-full mb-3">Edit profile &amp; tokens</a>`
              : `<button type="button" id="follow-user-btn" class="btn ${following ? '' : 'btn-primary'} btn-sm w-full mb-3">${following ? 'Unfollow' : 'Follow'}</button>`}
            <div class="text-small text-muted flex gap-2 mb-2">
              <span><strong>${followersCount}</strong> followers</span>
              <span>·</span>
              <span><strong>${user.following || 0}</strong> following</span>
            </div>
            ${user.company ? `<div class="text-small text-muted">${icon('org', 14)} ${esc(user.company)}</div>` : ''}
            ${user.location ? `<div class="text-small text-muted">${icon('globe', 14)} ${esc(user.location)}</div>` : ''}
            ${orgs.length ? `
              <div class="mt-3">
                <div class="text-small text-muted mb-2"><strong>Organizations</strong></div>
                <div class="flex gap-2" style="flex-wrap:wrap">
                  ${orgs.map(o => `<a class="badge" href="#/orgs/${esc(o.login)}">${icon('org', 12)} ${esc(o.login)}</a>`).join('')}
                </div>
              </div>
            ` : ''}
          </aside>
          <section>
            ${tabHtml}
          </section>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-prof-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.profTab;
        draw();
      });
    });

    el.querySelector('#follow-user-btn')?.addEventListener('click', async () => {
      try {
        const res = await api(`/api/users/${encodeURIComponent(user.login)}/follow`, { method: 'POST' });
        following = Boolean(res.following);
        followersCount = Number(res.followers ?? followersCount);
        toast(following ? `Following @${user.login}` : `Unfollowed @${user.login}`, 'success');
        draw();
      } catch (err) { toast(err.message, 'error'); }
    });

    el.querySelector('#toggle-pins-btn')?.addEventListener('click', () => {
      editingPins = !editingPins;
      draw();
    });

    el.querySelector('#pins-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const selected = Array.from(el.querySelectorAll('input[name="pin-repo"]:checked')).map(i => i.value).slice(0, 6);
      try {
        const res = await api('/api/me/pinned', { method: 'PUT', body: { pinned: selected } });
        user.pinned = res.pinned;
        editingPins = false;
        toast('Pinned repositories updated', 'success');
        draw();
      } catch (err) { toast(err.message, 'error'); }
    });

    el.querySelector('#prof-repo-q')?.addEventListener('input', (e) => {
      repoSearch = e.target.value;
      draw();
      el.querySelector('#prof-repo-q')?.focus();
    });

    el.querySelector('#prof-repo-lang')?.addEventListener('change', (e) => {
      repoLang = e.target.value;
      draw();
    });
  };

  draw();
}
