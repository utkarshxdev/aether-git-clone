import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';

export async function renderSettings(el, owner, repoName) {
  const encOwner = encodeURIComponent(owner);
  const encRepo = encodeURIComponent(repoName);
  const repo = await api(`/api/repos/${encOwner}/${encRepo}`);
  let hooks = [];
  try {
    hooks = await api(`/api/repos/${encOwner}/${encRepo}/webhooks`);
  } catch {}

  const branches = Array.isArray(repo.branches) ? repo.branches : [repo.defaultBranch || 'main'];
  const collaborators = Array.isArray(repo.collaborators) ? repo.collaborators : [];
  const protection = repo.branchProtection || {};

  el.innerHTML = `
    <div id="repo-header-mount"></div>
    <div class="gh-container mt-3">
      <h2 class="mb-3">${icon('gear', 18)} Repository Settings</h2>

      <form id="settings-form" class="gh-card mb-3">
        <div class="gh-card-header"><strong>General</strong></div>
        <div class="gh-card-body">
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px" class="mb-3">
            <div>
              <label class="text-small text-muted">Repository name</label>
              <input class="input w-full mt-2" id="set-name" value="${esc(repo.name || '')}" required />
            </div>
            <div>
              <label class="text-small text-muted">Default branch</label>
              <select class="select w-full mt-2" id="set-default-branch">
                ${branches.map(b => `<option value="${esc(b)}" ${b === repo.defaultBranch ? 'selected' : ''}>${esc(b)}</option>`).join('')}
              </select>
            </div>
          </div>
          <label class="text-small text-muted">Description</label>
          <input class="input w-full mt-2 mb-3" id="set-desc" value="${esc(repo.description || '')}" />
          <label class="text-small text-muted">Topics (comma-separated)</label>
          <input class="input w-full mt-2 mb-3" id="set-topics" value="${esc((repo.topics || []).join(', '))}" placeholder="e.g. git, javascript, serverless" />
          <label class="text-small text-muted">Visibility</label>
          <select class="select w-full mt-2 mb-3" id="set-vis">
            <option value="public" ${repo.visibility === 'public' ? 'selected' : ''}>Public</option>
            <option value="private" ${repo.visibility === 'private' ? 'selected' : ''}>Private</option>
          </select>
          <button type="submit" class="btn btn-primary btn-sm">Save general settings</button>
        </div>
      </form>

      <div class="gh-card mb-3">
        <div class="gh-card-header"><strong>Collaborators &amp; Push Access</strong></div>
        <div class="gh-card-body">
          <form id="collab-form" class="flex gap-2 mb-3">
            <input class="input w-full" id="collab-login" placeholder="Add collaborator username (e.g. alice)" required />
            <button type="submit" class="btn btn-primary btn-sm">Add collaborator</button>
          </form>
          <div class="gh-box">
            <div class="gh-box-row flex items-center justify-between">
              <div><strong>@${esc(repo.owner)}</strong> <span class="badge">Owner</span></div>
              <span class="text-small text-muted">Admin</span>
            </div>
            ${collaborators.map(c => `
              <div class="gh-box-row flex items-center justify-between">
                <div><a href="#/${esc(c)}"><strong>@${esc(c)}</strong></a> <span class="badge">Write</span></div>
                <button type="button" class="btn btn-danger btn-sm" data-del-collab="${esc(c)}">Remove</button>
              </div>
            `).join('') || '<div class="gh-box-row text-small text-muted">No external collaborators added yet.</div>'}
          </div>
        </div>
      </div>

      <div class="gh-card mb-3">
        <div class="gh-card-header"><strong>Branch Protection Rules</strong></div>
        <div class="gh-card-body">
          <div class="gh-box">
            ${branches.map(b => {
              const r = protection[b] || {};
              return `
                <div class="gh-box-row flex items-center justify-between" style="flex-wrap:wrap;gap:12px">
                  <div>
                    <span class="label-pill mono">${esc(b)}</span>
                    ${b === repo.defaultBranch ? '<span class="badge">Default</span>' : ''}
                  </div>
                  <div class="flex items-center gap-3" style="flex-wrap:wrap">
                    <label class="text-small"><input type="checkbox" data-prot-pr="${esc(b)}" ${r.requirePullRequest ? 'checked' : ''} /> Require PR (block direct pushes)</label>
                    <label class="text-small"><input type="checkbox" data-prot-rev="${esc(b)}" ${r.requireReview ? 'checked' : ''} /> Require approval to merge</label>
                    <button type="button" class="btn btn-sm" data-save-prot="${esc(b)}">Save rule</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>

      <div class="gh-card mb-3">
        <div class="gh-card-header"><strong>Webhooks (HMAC-SHA256)</strong></div>
        <div class="gh-card-body">
          <form id="webhook-form" class="flex gap-2 mb-3" style="flex-wrap:wrap">
            <input class="input" style="flex:2;min-width:220px" id="wh-url" type="url" placeholder="https://example.com/webhook" required />
            <input class="input" style="flex:1;min-width:140px" id="wh-secret" placeholder="Optional secret" />
            <button type="submit" class="btn btn-primary btn-sm">Add webhook</button>
          </form>
          <div class="gh-box">
            ${(hooks || []).map(h => `
              <div class="gh-box-row">
                <div class="flex items-center justify-between">
                  <div>
                    <strong class="mono">${esc(h.url)}</strong>
                    <span class="badge">${esc((h.events || []).join(', '))}</span>
                  </div>
                  <div class="flex gap-2">
                    <button type="button" class="btn btn-sm" data-wh-test="${esc(h.id)}">Test ping</button>
                    <button type="button" class="btn btn-danger btn-sm" data-wh-del="${esc(h.id)}">Delete</button>
                  </div>
                </div>
                ${(h.deliveries || []).slice(0, 3).map(d => `
                  <div class="text-small text-muted mt-2 mono">
                    [${d.ok ? 'OK' : 'ERR'} ${d.status || 0}] ${esc(d.event)} · ${d.latencyMs}ms · ${timeAgo(d.timestamp)} ${d.error ? `(${esc(d.error)})` : ''}
                  </div>
                `).join('')}
              </div>
            `).join('') || '<div class="gh-box-row text-muted text-small">No webhooks configured.</div>'}
          </div>
        </div>
      </div>

      <div class="gh-card" style="border-color:var(--danger-fg)">
        <div class="gh-card-header"><strong>Danger Zone</strong></div>
        <div class="gh-card-body" style="display:flex;flex-direction:column;gap:16px">
          <div class="flex items-center justify-between" style="flex-wrap:wrap;gap:12px">
            <div>
              <strong>${repo.archived ? 'Unarchive this repository' : 'Archive this repository'}</strong>
              <div class="text-small text-muted">${repo.archived ? 'Restore write access and allow pushes again.' : 'Mark as archived and read-only for all contributors.'}</div>
            </div>
            <button type="button" id="archive-repo-btn" class="btn btn-sm">${repo.archived ? 'Unarchive repository' : 'Archive repository'}</button>
          </div>
          <hr style="border:0;border-top:1px solid #30363d;margin:0" />
          <div class="flex items-center justify-between" style="flex-wrap:wrap;gap:12px">
            <div>
              <strong>Delete this repository</strong>
              <div class="text-small text-muted">Once deleted, it cannot be recovered.</div>
            </div>
            <button type="button" id="del-repo-btn" class="btn btn-danger btn-sm">${icon('trash', 14)} Delete repository</button>
          </div>
        </div>
      </div>
    </div>
  `;

  renderRepoHeader(el.querySelector('#repo-header-mount'), repo, 'settings');

  el.querySelector('#settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const nextName = el.querySelector('#set-name').value.trim();
      const topics = el.querySelector('#set-topics').value
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);
      const updated = await api(`/api/repos/${encOwner}/${encRepo}`, {
        method: 'PATCH',
        body: {
          name: nextName,
          defaultBranch: el.querySelector('#set-default-branch').value,
          description: el.querySelector('#set-desc').value.trim(),
          topics,
          visibility: el.querySelector('#set-vis').value
        }
      });
      toast('Repository settings updated', 'success');
      if (updated.name && updated.name !== repoName) {
        window.location.hash = `#/${encodeURIComponent(owner)}/${encodeURIComponent(updated.name)}/settings`;
      } else {
        await renderSettings(el, owner, repoName);
      }
    } catch (err) { toast(err.message, 'error'); }
  });

  el.querySelector('#collab-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/repos/${encOwner}/${encRepo}/collaborators`, {
        method: 'POST',
        body: { login: el.querySelector('#collab-login').value.trim() }
      });
      toast('Collaborator added', 'success');
      await renderSettings(el, owner, repoName);
    } catch (err) { toast(err.message, 'error'); }
  });

  el.querySelectorAll('[data-del-collab]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/repos/${encOwner}/${encRepo}/collaborators/${encodeURIComponent(btn.dataset.delCollab)}`, { method: 'DELETE' });
        toast('Collaborator removed', 'info');
        await renderSettings(el, owner, repoName);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  el.querySelectorAll('[data-save-prot]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const branch = btn.dataset.saveProt;
      const requirePullRequest = Boolean(el.querySelector(`[data-prot-pr="${CSS.escape(branch)}"]`)?.checked);
      const requireReview = Boolean(el.querySelector(`[data-prot-rev="${CSS.escape(branch)}"]`)?.checked);
      try {
        await api(`/api/repos/${encOwner}/${encRepo}/protection/${encodeURIComponent(branch)}`, {
          method: 'PUT',
          body: { requirePullRequest, requireReview }
        });
        toast(`Saved branch protection for ${branch}`, 'success');
        await renderSettings(el, owner, repoName);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  el.querySelector('#webhook-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/repos/${encOwner}/${encRepo}/webhooks`, {
        method: 'POST',
        body: {
          url: el.querySelector('#wh-url').value.trim(),
          secret: el.querySelector('#wh-secret').value.trim()
        }
      });
      toast('Webhook added', 'success');
      await renderSettings(el, owner, repoName);
    } catch (err) { toast(err.message, 'error'); }
  });

  el.querySelectorAll('[data-wh-test]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        const res = await api(`/api/repos/${encOwner}/${encRepo}/webhooks/${encodeURIComponent(btn.dataset.whTest)}/test`, { method: 'POST' });
        toast(res.ok ? `Ping delivered (${res.status})` : `Ping error: ${res.error || res.status}`, res.ok ? 'success' : 'error');
        await renderSettings(el, owner, repoName);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  el.querySelectorAll('[data-wh-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/repos/${encOwner}/${encRepo}/webhooks/${encodeURIComponent(btn.dataset.whDel)}`, { method: 'DELETE' });
        toast('Webhook removed', 'info');
        await renderSettings(el, owner, repoName);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  el.querySelector('#archive-repo-btn').addEventListener('click', async () => {
    try {
      await api(`/api/repos/${encOwner}/${encRepo}`, {
        method: 'PATCH',
        body: { archived: !repo.archived }
      });
      toast(repo.archived ? 'Repository unarchived' : 'Repository archived', 'info');
      await renderSettings(el, owner, repoName);
    } catch (err) { toast(err.message, 'error'); }
  });

  el.querySelector('#del-repo-btn').addEventListener('click', async () => {
    try {
      await api(`/api/repos/${encOwner}/${encRepo}`, { method: 'DELETE' });
      toast('Repository deleted', 'info');
      window.location.hash = '#/';
    } catch (err) { toast(err.message, 'error'); }
  });
}
