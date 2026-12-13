import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { renderDiff } from '../ui/diffViewer.js';
import { toast } from '../ui/toast.js';

export async function renderCommitDetail(el, owner, repoName, sha) {
  const encOwner = encodeURIComponent(owner);
  const encRepo = encodeURIComponent(repoName);
  const [repo, data] = await Promise.all([
    api(`/api/repos/${encOwner}/${encRepo}`),
    api(`/api/repos/${encOwner}/${encRepo}/commits/${encodeURIComponent(sha)}`)
  ]);

  const commit = data.commit || {};
  const filesChanged = Array.isArray(data.filesChanged) ? data.filesChanged : [];
  const fullSha = commit.gitSha || commit.sha || sha;

  el.innerHTML = `
    <div id="repo-header-mount"></div>
    <div class="gh-container mt-3">
      <div class="gh-card mb-3">
        <div class="gh-card-header flex items-center justify-between" style="flex-wrap:wrap;gap:8px">
          <div>
            <h3 style="margin:0">${esc(commit.message || 'Commit')}</h3>
            <div class="text-small text-muted mt-1">
              <a href="#/${esc(commit.author || owner)}"><strong>@${esc(commit.author || owner)}</strong></a>
              committed ${timeAgo(commit.date)}
              ${commit.branch ? `on <span class="badge mono">${esc(commit.branch)}</span>` : ''}
            </div>
          </div>
          <div class="flex items-center gap-2">
            <span class="badge mono">${esc(fullSha)}</span>
            <button type="button" class="btn btn-sm" id="copy-commit-sha">${icon('copy', 14)} Copy SHA</button>
            <a class="btn btn-sm" href="#/${encOwner}/${encRepo}/code">Browse files</a>
          </div>
        </div>
      </div>

      ${renderDiff(filesChanged)}
    </div>
  `;

  renderRepoHeader(el.querySelector('#repo-header-mount'), repo, 'code');

  el.querySelector('#copy-commit-sha')?.addEventListener('click', () => {
    navigator.clipboard?.writeText(fullSha).catch(() => {});
    toast(`Copied ${fullSha}`, 'success');
  });
}
