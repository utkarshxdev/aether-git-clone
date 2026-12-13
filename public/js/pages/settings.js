import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';

export async function renderSettings(el, owner, repoName) {
  const repo = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`);
  let hooks = [];
  try {
    hooks = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/webhooks`);
  } catch {}

  el.innerHTML = `
    <div id="repo-header-mount"></div>
    <div class="gh-container mt-3">
      <h2 class="mb-3">${icon('gear', 18)} Settings</h2>
      <form id="settings-form" class="gh-card mb-3">
        <div class="gh-card-header"><strong>General</strong></div>
        <div class="gh-card-body">
          <label class="text-small text-muted">Description</label>
          <input class="input w-full mt-2 mb-3" id="set-desc" value="${esc(repo.description || '')}" />
          <label class="text-small text-muted">Visibility</label>
          <select class="select w-full mt-2 mb-3" id="set-vis">
            <option value="public" ${repo.visibility === 'public' ? 'selected' : ''}>Public</option>
            <option value="private" ${repo.visibility === 'private' ? 'selected' : ''}>Private</option>
          </select>
          <button type="submit" class="btn btn-primary btn-sm">Save changes</button>
        </div>
      </form>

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
        <div class="gh-card-body flex items-center justify-between">
          <div>
            <strong>Delete this repository</strong>
            <div class="text-small text-muted">Once deleted, it cannot be recovered.</div>
          </div>
          <button type="button" id="del-repo-btn" class="btn btn-danger btn-sm">${icon('trash', 14)} Delete repository</button>
        </div>
      </div>
    </div>
  `;

  renderRepoHeader(el.querySelector('#repo-header-mount'), repo, 'settings');

  el.querySelector('#settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`, {
        method: 'PATCH',
        body: {
          description: el.querySelector('#set-desc').value.trim(),
          visibility: el.querySelector('#set-vis').value
        }
      });
      toast('Repository settings updated', 'success');
    } catch (err) { toast(err.message, 'error'); }
  });

  el.querySelector('#webhook-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/webhooks`, {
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
        const res = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/webhooks/${encodeURIComponent(btn.dataset.whTest)}/test`, { method: 'POST' });
        toast(res.ok ? `Ping delivered (${res.status})` : `Ping error: ${res.error || res.status}`, res.ok ? 'success' : 'error');
        await renderSettings(el, owner, repoName);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  el.querySelectorAll('[data-wh-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/webhooks/${encodeURIComponent(btn.dataset.whDel)}`, { method: 'DELETE' });
        toast('Webhook removed', 'info');
        await renderSettings(el, owner, repoName);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  el.querySelector('#del-repo-btn').addEventListener('click', async () => {
    try {
      await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`, { method: 'DELETE' });
      toast('Repository deleted', 'info');
      window.location.hash = '#/';
    } catch (err) { toast(err.message, 'error'); }
  });
}
