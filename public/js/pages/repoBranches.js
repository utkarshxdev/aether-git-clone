import { api, esc } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';

export async function renderRepoBranches(el, owner, repoName) {
  const encOwner = encodeURIComponent(owner);
  const encRepo = encodeURIComponent(repoName);
  const repo = await api(`/api/repos/${encOwner}/${encRepo}`);
  const branchesRes = await api(`/api/repos/${encOwner}/${encRepo}/branches`);
  const branches = Array.isArray(branchesRes) ? branchesRes : (branchesRes.branches || repo.branches || []);
  const def = repo.defaultBranch || 'main';
  const protection = repo.branchProtection || {};

  el.innerHTML = `
    <div id="repo-header-mount"></div>
    <div class="gh-container mt-3">
      <div class="flex items-center justify-between mb-3" style="flex-wrap:wrap;gap:12px">
        <h2>${icon('branch', 18)} Branches (${branches.length})</h2>
        <form id="new-branch-form" class="flex gap-2" style="flex-wrap:wrap">
          <select class="select" id="new-branch-from" title="Source branch">
            ${branches.map(b => {
              const bn = typeof b === 'string' ? b : b.name;
              return `<option value="${esc(bn)}" ${bn === def ? 'selected' : ''}>from: ${esc(bn)}</option>`;
            }).join('')}
          </select>
          <input class="input" id="new-branch-name" placeholder="New branch name..." required />
          <button type="submit" class="btn btn-primary btn-sm">New branch</button>
        </form>
      </div>
      <div class="gh-box">
        ${branches.map(b => {
          const name = typeof b === 'string' ? b : b.name;
          const isDefault = name === def;
          const prot = protection[name];
          const isProtected = Boolean(prot && (prot.requirePullRequest || prot.requireReview));
          return `
            <div class="gh-box-row flex items-center justify-between" style="flex-wrap:wrap;gap:8px">
              <div class="flex items-center gap-2">
                <span class="label-pill mono">${esc(name)}</span>
                ${isDefault ? '<span class="badge">Default</span>' : ''}
                ${isProtected ? '<span class="badge" style="color:#3fb950;border-color:rgba(63,185,80,0.4)">Protected</span>' : ''}
              </div>
              <div class="flex items-center gap-2">
                ${!isDefault ? `<a class="btn btn-sm" href="#/${encOwner}/${encRepo}/compare/${encodeURIComponent(def)}...${encodeURIComponent(name)}">Compare</a>` : ''}
                <a class="btn btn-sm" href="#/${encOwner}/${encRepo}/code">Browse files</a>
                ${!isDefault ? `<button type="button" class="btn btn-danger btn-sm" data-del-branch="${esc(name)}" title="Delete branch">${icon('trash', 14)}</button>` : ''}
              </div>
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
    const from = el.querySelector('#new-branch-from')?.value || def;
    if (!name) return;
    try {
      await api(`/api/repos/${encOwner}/${encRepo}/branches`, {
        method: 'POST',
        body: { name, from }
      });
      toast(`Created branch ${name} from ${from}`, 'success');
      await renderRepoBranches(el, owner, repoName);
    } catch (err) {
      toast(err.message, 'error');
    }
  });

  el.querySelectorAll('[data-del-branch]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const name = btn.dataset.delBranch;
      try {
        await api(`/api/repos/${encOwner}/${encRepo}/branches/${encodeURIComponent(name)}`, {
          method: 'DELETE'
        });
        toast(`Deleted branch ${name}`, 'info');
        await renderRepoBranches(el, owner, repoName);
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  });
}
