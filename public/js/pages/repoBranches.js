import { api, esc } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';

export async function renderRepoBranches(el, owner, repoName) {
  const repo = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`);
  const branchesRes = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/branches`);
  const branches = Array.isArray(branchesRes) ? branchesRes : (branchesRes.branches || repo.branches || []);

  el.innerHTML = `
    <div id="repo-header-mount"></div>
    <div class="gh-container mt-3">
      <div class="flex items-center justify-between mb-3">
        <h2>${icon('branch', 18)} Branches</h2>
        <form id="new-branch-form" class="flex gap-2">
          <input class="input" id="new-branch-name" placeholder="New branch name..." required />
          <button type="submit" class="btn btn-primary btn-sm">New branch</button>
        </form>
      </div>
      <div class="gh-box">
        ${branches.map(b => {
          const name = typeof b === 'string' ? b : b.name;
          const isDefault = name === repo.defaultBranch;
          return `
            <div class="gh-box-row flex items-center justify-between">
              <div class="flex items-center gap-2">
                <span class="label-pill mono">${esc(name)}</span>
                ${isDefault ? '<span class="badge">Default</span>' : ''}
              </div>
              <a class="btn btn-sm" href="#/${esc(owner)}/${esc(repoName)}/code">Browse files</a>
            </div>
          `;
        }).join('') || '<div class="gh-box-row text-muted">No branches found.</div>'}
      </div>
    </div>
  `;

  renderRepoHeader(el.querySelector('#repo-header-mount'), repo, 'code');

  el.querySelector('#new-branch-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = el.querySelector('#new-branch-name');
    const name = input.value.trim();
    if (!name) return;
    try {
      await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/branches`, {
        method: 'POST',
        body: { name }
      });
      toast(`Created branch ${name}`, 'success');
      await renderRepoBranches(el, owner, repoName);
    } catch (err) {
      toast(err.message, 'error');
    }
  });
}
