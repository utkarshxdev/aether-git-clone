import { api, esc } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderMarkdown } from '../ui/markdown.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';

export async function renderWiki(el, owner, repoName) {
  const encOwner = encodeURIComponent(owner);
  const encRepo = encodeURIComponent(repoName);
  const repo = await api(`/api/repos/${encOwner}/${encRepo}`);
  const res = await api(`/api/repos/${encOwner}/${encRepo}/wiki`);
  const pages = Array.isArray(res) ? res : (res.pages || repo.wiki || []);
  let active = pages[0] || { title: 'Home', slug: 'Home', content: '# Wiki\n\nCreate your first page on the right.' };
  let isNew = pages.length === 0;

  const draw = () => {
    el.innerHTML = `
      <div id="repo-header-mount"></div>
      <div class="gh-container mt-3">
        <div class="gh-two-col">
          <aside class="gh-card">
            <div class="gh-card-header flex items-center justify-between">
              <strong>${icon('book', 14)} Pages (${pages.length})</strong>
              <button type="button" id="wiki-new-btn" class="btn btn-sm">+ New</button>
            </div>
            <div class="gh-card-body">
              ${pages.map((p, i) => `
                <div class="flex items-center justify-between mb-2">
                  <a href="javascript:void(0)" data-wiki-idx="${i}" style="${!isNew && active.title === p.title ? 'font-weight:700;color:#58a6ff' : ''}">${esc(p.title)}</a>
                  <button type="button" class="btn btn-sm" data-wiki-del="${esc(p.slug || p.title)}" title="Delete page">${icon('trash', 12)}</button>
                </div>
              `).join('') || '<div class="text-muted text-small">No pages yet.</div>'}
            </div>
          </aside>
          <section>
            <div class="gh-card mb-3">
              <div class="gh-card-header"><strong>${esc(isNew ? 'New Wiki Page' : active.title)}</strong></div>
              <div class="gh-card-body">${renderMarkdown(active.content || '')}</div>
            </div>
            <form id="wiki-form" class="gh-card">
              <div class="gh-card-header"><strong>${isNew ? 'Create Wiki Page' : 'Edit Wiki Page'}</strong></div>
              <div class="gh-card-body">
                <input class="input w-full mb-2" id="wiki-title" placeholder="Page title" value="${esc(active.title)}" required />
                <textarea class="textarea w-full mb-2 mono" id="wiki-content" rows="6">${esc(active.content || '')}</textarea>
                <button class="btn btn-primary btn-sm" type="submit">Save page</button>
              </div>
            </form>
          </section>
        </div>
      </div>
    `;
    renderRepoHeader(el.querySelector('#repo-header-mount'), repo, 'wiki');
    el.querySelector('#wiki-new-btn')?.addEventListener('click', () => {
      isNew = true;
      active = { title: '', slug: '', content: '# New Page\n\nWrite documentation here...' };
      draw();
    });
    el.querySelectorAll('[data-wiki-idx]').forEach(a => {
      a.addEventListener('click', () => {
        isNew = false;
        active = pages[Number(a.dataset.wikiIdx)];
        draw();
      });
    });
    el.querySelectorAll('[data-wiki-del]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/repos/${encOwner}/${encRepo}/wiki/${encodeURIComponent(btn.dataset.wikiDel)}`, { method: 'DELETE' });
          toast('Wiki page deleted', 'info');
          await renderWiki(el, owner, repoName);
        } catch (err) { toast(err.message, 'error'); }
      });
    });
    el.querySelector('#wiki-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(`/api/repos/${encOwner}/${encRepo}/wiki`, {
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
