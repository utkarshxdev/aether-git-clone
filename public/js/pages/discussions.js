import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderMarkdown } from '../ui/markdown.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';

const CATEGORIES = ['All', 'Ideas', 'Q&A', 'General', 'Show and tell'];

export async function renderDiscussions(el, owner, repoName) {
  const encOwner = encodeURIComponent(owner);
  const encRepo = encodeURIComponent(repoName);
  const repo = await api(`/api/repos/${encOwner}/${encRepo}`);
  const list = await api(`/api/repos/${encOwner}/${encRepo}/discussions`);
  const discussions = Array.isArray(list) ? list : (list.discussions || []);
  let activeCategory = 'All';

  const draw = () => {
    const filtered = activeCategory === 'All'
      ? discussions
      : discussions.filter(d => (d.category || 'General').toLowerCase() === activeCategory.toLowerCase());

    el.innerHTML = `
      <div id="repo-header-mount"></div>
      <div class="gh-container mt-3">
        <div class="flex items-center justify-between mb-3" style="flex-wrap:wrap;gap:12px">
          <h2>${icon('comment', 18)} Discussions</h2>
          <div class="flex gap-2" style="flex-wrap:wrap">
            ${CATEGORIES.map(cat => `
              <button type="button" class="btn btn-sm ${activeCategory === cat ? 'btn-primary' : ''}" data-disc-cat="${esc(cat)}">${esc(cat)}</button>
            `).join('')}
          </div>
        </div>
        <form id="new-disc-form" class="gh-card mb-3">
          <div class="gh-card-header"><strong>Start a new discussion</strong></div>
          <div class="gh-card-body">
            <div class="flex gap-2 mb-2">
              <select class="select" id="disc-cat">
                <option>Ideas</option><option>Q&amp;A</option><option>General</option><option>Show and tell</option>
              </select>
              <input class="input w-full" id="disc-title" placeholder="Discussion title" required />
            </div>
            <textarea class="textarea w-full mb-2" id="disc-body" rows="3" placeholder="Share your thoughts (Markdown supported)..."></textarea>
            <button class="btn btn-primary btn-sm" type="submit">Start discussion</button>
          </div>
        </form>

        <div class="gh-box">
          ${filtered.map(d => `
            <div class="gh-box-row">
              <div class="flex items-center justify-between">
                <div>
                  <span class="badge">${esc(d.category || 'General')}</span>
                  <strong style="margin-left:6px">${esc(d.title)}</strong>
                  <div class="text-small text-muted mt-2"><a href="#/${esc(d.author)}">@${esc(d.author)}</a> · ${timeAgo(d.createdAt)}</div>
                </div>
                <button class="btn btn-sm" data-upvote="${esc(d.id)}">▲ ${d.upvotes || 0}</button>
              </div>
              <div class="mt-2 mb-2">${renderMarkdown(d.body || '')}</div>
              ${(d.replies || []).map(r => `
                <div class="comment-box mt-2">
                  <div class="comment-header"><a href="#/${esc(r.author)}"><strong>@${esc(r.author)}</strong></a> · ${timeAgo(r.createdAt)}</div>
                  <div class="comment-body">${renderMarkdown(r.body || '')}</div>
                </div>
              `).join('')}
              <form class="flex gap-2 mt-2" data-reply-form="${esc(d.id)}">
                <input class="input w-full" placeholder="Write a reply..." required />
                <button class="btn btn-sm" type="submit">Reply</button>
              </form>
            </div>
          `).join('') || '<div class="gh-box-row text-muted">No discussions in this category yet.</div>'}
        </div>
      </div>
    `;

    renderRepoHeader(el.querySelector('#repo-header-mount'), repo, 'discussions');

    el.querySelectorAll('[data-disc-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCategory = btn.dataset.discCat;
        draw();
      });
    });

    el.querySelector('#new-disc-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await api(`/api/repos/${encOwner}/${encRepo}/discussions`, {
          method: 'POST',
          body: {
            category: el.querySelector('#disc-cat').value,
            title: el.querySelector('#disc-title').value.trim(),
            body: el.querySelector('#disc-body').value.trim()
          }
        });
        toast('Discussion created', 'success');
        await renderDiscussions(el, owner, repoName);
      } catch (err) { toast(err.message, 'error'); }
    });

    el.querySelectorAll('[data-upvote]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/repos/${encOwner}/${encRepo}/discussions/${encodeURIComponent(btn.dataset.upvote)}/upvote`, { method: 'POST' });
          await renderDiscussions(el, owner, repoName);
        } catch (err) { toast(err.message, 'error'); }
      });
    });

    el.querySelectorAll('[data-reply-form]').forEach(form => {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = form.querySelector('input');
        try {
          await api(`/api/repos/${encOwner}/${encRepo}/discussions/${encodeURIComponent(form.dataset.replyForm)}/replies`, {
            method: 'POST',
            body: { body: input.value.trim() }
          });
          toast('Reply posted', 'success');
          await renderDiscussions(el, owner, repoName);
        } catch (err) { toast(err.message, 'error'); }
      });
    });
  };

  draw();
}
