import { api } from '../core/api.js';
import { renderMarkdown } from '../ui/markdown.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';

export async function renderNewIssue(el, owner, repoName) {
  const repo = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`);

  el.innerHTML = `
    <div id="repo-header-mount"></div>
    <div class="gh-container mt-3" style="max-width:820px">
      <h2 class="mb-3">New Issue</h2>
      <form id="new-issue-form" class="gh-card">
        <div class="gh-card-body">
          <input class="input w-full mb-3" id="ni-title" placeholder="Title" required />
          <div class="tab-bar mb-2">
            <button type="button" class="btn btn-sm active" id="ni-tab-write">Write</button>
            <button type="button" class="btn btn-sm" id="ni-tab-preview">Preview</button>
          </div>
          <textarea class="textarea w-full mb-3" id="ni-body" rows="7" placeholder="Leave a comment (Markdown supported)..."></textarea>
          <div id="ni-preview" class="gh-box p-3 mb-3" style="display:none;padding:12px"></div>
          <div class="flex justify-between">
            <a class="btn btn-sm" href="#/${owner}/${repoName}/issues">Cancel</a>
            <button class="btn btn-primary" type="submit">Submit new issue</button>
          </div>
        </div>
      </form>
    </div>
  `;

  renderRepoHeader(el.querySelector('#repo-header-mount'), repo, 'issues');

  const bodyEl = el.querySelector('#ni-body');
  const prevEl = el.querySelector('#ni-preview');
  el.querySelector('#ni-tab-write').addEventListener('click', () => {
    bodyEl.style.display = 'block';
    prevEl.style.display = 'none';
  });
  el.querySelector('#ni-tab-preview').addEventListener('click', () => {
    prevEl.innerHTML = renderMarkdown(bodyEl.value || '*Nothing to preview*');
    bodyEl.style.display = 'none';
    prevEl.style.display = 'block';
  });

  el.querySelector('#new-issue-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const iss = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/issues`, {
        method: 'POST',
        body: {
          title: el.querySelector('#ni-title').value.trim(),
          body: bodyEl.value.trim()
        }
      });
      toast(`Opened issue #${iss.number}`, 'success');
      window.location.hash = `#/${owner}/${repoName}/issues/${iss.number}`;
    } catch (err) { toast(err.message, 'error'); }
  });
}
