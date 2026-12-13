import { api, esc } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderMarkdown } from '../ui/markdown.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';

export async function renderWiki(el, owner, repoName) {
  const repo = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`);
  const res = await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/wiki`);
  const pages = Array.isArray(res) ? res : (res.pages || repo.wiki || []);
  let active = pages[0] || { title: 'Home', content: '# Wiki\n\nCreate your first page on the right.' };

  const draw = () => {
    el.innerHTML = `
      <div id="repo-header-mount"></div>
      <div class="gh-container mt-3">
        <div class="gh-two-col">
          <aside class="gh-card">
            <div class="gh-card-header"><strong>${icon('book', 14)} Pages</strong></div>
            <div class="gh-card-body">
              ${pages.map((p, i) => `
                <div class="mb-2"><a href="javascript:void(0)" data-wiki-idx="${i}"><strong>${esc(p.title)}</strong></a></div>
              `).join('') || '<div class="text-muted text-small">No pages yet.</div>'}
            </div>
          </aside>
          <section>
            <div class="gh-card mb-3">
              <div class="gh-card-header"><strong>${esc(active.title)}</strong></div>
              <div class="gh-card-body">${renderMarkdown(active.content || '')}</div>
            </div>
            <form id="wiki-form" class="gh-card">
              <div class="gh-card-header"><strong>Add / Update Wiki Page</strong></div>
              <div class="gh-card-body">
                <input class="input w-full mb-2" id="wiki-title" placeholder="Page title" value="${esc(active.title)}" required />
                <textarea class="textarea w-full mb-2 mono" id="wiki-content" rows="5">${esc(active.content || '')}</textarea>
                <button class="btn btn-primary btn-sm" type="submit">Save page</button>
              </div>
            </form>
          </section>
        </div>
      </div>
    `;
    renderRepoHeader(el.querySelector('#repo-header-mount'), repo, 'wiki');
    el.querySelectorAll('[data-wiki-idx]').forEach(a => {
      a.addEventListener('click', () => {
        active = pages[Number(a.dataset.wikiIdx)];
        draw();
      });
    });
    el.querySelector('#wiki-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}/wiki`, {
          method: 'POST',
          body: {
            title: el.querySelector('#wiki-title').value.trim(),
            content: el.querySelector('#wiki-content').value
          }
        });
        toast('Wiki page saved', 'success');
        await renderWiki(el, owner, repoName);
      } catch (err) { toast(err.message, 'error'); }
    });
  };
  draw();
}
