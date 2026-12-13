import { api, esc } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { renderDiff } from '../ui/diffViewer.js';
import { toast, emptyState } from '../ui/toast.js';

export async function renderCompare(el, owner, repoName, rangeParam = '') {
  const encOwner = encodeURIComponent(owner);
  const encRepo = encodeURIComponent(repoName);
  const repo = await api(`/api/repos/${encOwner}/${encRepo}`);
  const branchesRes = await api(`/api/repos/${encOwner}/${encRepo}/branches`);
  const branches = Array.isArray(branchesRes.branches) ? branchesRes.branches : (repo.branches || [repo.defaultBranch || 'main']);

  let base = repo.defaultBranch || 'main';
  let head = branches.find(b => b !== base) || base;
  if (rangeParam && rangeParam.includes('...')) {
    const [b, h] = rangeParam.split('...');
    if (b) base = decodeURIComponent(b);
    if (h) head = decodeURIComponent(h);
  }

  const draw = async () => {
    const cmp = await api(`/api/repos/${encOwner}/${encRepo}/compare?base=${encodeURIComponent(base)}&head=${encodeURIComponent(head)}`);
    const filesChanged = Array.isArray(cmp.filesChanged) ? cmp.filesChanged : [];

    el.innerHTML = `
      <div id="repo-header-mount"></div>
      <div class="gh-container mt-3">
        <div class="flex items-center justify-between mb-3" style="flex-wrap:wrap;gap:12px">
          <div>
            <h2>${icon('pr', 18)} Comparing changes</h2>
            <p class="text-small text-muted mt-1">Choose two branches to see what’s changed or to start a new pull request.</p>
          </div>
          <a class="btn btn-sm" href="#/${encOwner}/${encRepo}/branches">${icon('branch', 14)} All branches</a>
        </div>

        <div class="gh-card mb-3">
          <div class="gh-card-body flex items-center gap-2" style="flex-wrap:wrap">
            <span class="text-small text-muted">base:</span>
            <select class="select" id="cmp-base">
              ${branches.map(b => `<option value="${esc(b)}" ${b === base ? 'selected' : ''}>${esc(b)}</option>`).join('')}
            </select>
            <span class="text-muted">←</span>
            <span class="text-small text-muted">compare:</span>
            <select class="select" id="cmp-head">
              ${branches.map(b => `<option value="${esc(b)}" ${b === head ? 'selected' : ''}>${esc(b)}</option>`).join('')}
            </select>
            ${filesChanged.length > 0 && base !== head
              ? `<span class="badge" style="color:#3fb950;border-color:rgba(63,185,80,0.4)">${icon('check', 12)} Able to merge · ${filesChanged.length} file${filesChanged.length === 1 ? '' : 's'} changed (+${cmp.additions || 0} / -${cmp.deletions || 0})</span>`
              : `<span class="text-small text-muted">No file differences between ${esc(base)} and ${esc(head)}</span>`}
          </div>
        </div>

        ${base !== head && filesChanged.length > 0 ? `
          <form id="cmp-pr-form" class="gh-card mb-3">
            <div class="gh-card-header"><strong>Open a pull request (${esc(head)} → ${esc(base)})</strong></div>
            <div class="gh-card-body">
              <input class="input w-full mb-2" id="cmp-pr-title" placeholder="Pull request title" value="Merge ${esc(head)} into ${esc(base)}" required />
              <textarea class="textarea w-full mb-2" id="cmp-pr-body" rows="3" placeholder="Describe these changes..."></textarea>
              <button type="submit" class="btn btn-primary btn-sm">Create pull request</button>
            </div>
          </form>
        ` : ''}

        ${filesChanged.length > 0
          ? renderDiff(filesChanged)
          : emptyState('There isn’t anything to compare.', `Branches ${base} and ${head} have identical file trees.`)}
      </div>
    `;

    renderRepoHeader(el.querySelector('#repo-header-mount'), repo, 'code');

    el.querySelector('#cmp-base')?.addEventListener('change', (e) => {
      base = e.target.value;
      draw();
    });
    el.querySelector('#cmp-head')?.addEventListener('change', (e) => {
      head = e.target.value;
      draw();
    });

    el.querySelector('#cmp-pr-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const created = await api(`/api/repos/${encOwner}/${encRepo}/pulls`, {
          method: 'POST',
          body: {
            title: el.querySelector('#cmp-pr-title').value.trim(),
            body: el.querySelector('#cmp-pr-body').value.trim(),
            base,
            head
          }
        });
        toast(`Pull request #${created.number} created`, 'success');
        window.location.hash = `#/${encOwner}/${encRepo}/pull/${created.number}`;
      } catch (err) {
        toast(err.message, 'error');
      }
    });
  };

  await draw();
}
