import { api, esc } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';

export async function renderSettings(el, owner, repoName) {
  const repo = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`);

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

  el.querySelector('#del-repo-btn').addEventListener('click', async () => {
    try {
      await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`, { method: 'DELETE' });
      toast('Repository deleted', 'info');
      window.location.hash = '#/';
    } catch (err) { toast(err.message, 'error'); }
  });
}
