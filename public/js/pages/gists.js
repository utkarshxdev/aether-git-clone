import { api, esc, timeAgo } from '../core/api.js';
import { highlightCode } from '../ui/highlight.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/toast.js';

export async function renderGists(el) {
  const res = await api('/api/gists');
  const gists = Array.isArray(res) ? res : (res.gists || []);

  el.innerHTML = `
    <div class="gh-container mt-3">
      <h2 class="mb-3">${icon('gist', 18)} Gists</h2>
      <form id="new-gist-form" class="gh-card mb-3">
        <div class="gh-card-header"><strong>Create a new gist</strong></div>
        <div class="gh-card-body">
          <div class="flex gap-2 mb-2">
            <input class="input" id="g-file" placeholder="snippet.js" required />
            <input class="input w-full" id="g-desc" placeholder="Gist description..." />
          </div>
          <textarea class="textarea w-full mono mb-2" id="g-content" rows="5" placeholder="Paste code here..." required></textarea>
          <button class="btn btn-primary btn-sm" type="submit">Create gist</button>
        </div>
      </form>

      ${gists.map(g => `
        <div class="blob-box mb-3">
          <div class="blob-header flex items-center justify-between">
            <div><strong>${esc(g.owner)} / ${esc(g.filename)}</strong> <span class="text-small text-muted">${esc(g.description || '')}</span></div>
            <span class="text-small text-muted">${timeAgo(g.createdAt)}</span>
          </div>
          <pre style="margin:0;padding:12px;overflow-x:auto" class="mono">${highlightCode(g.content || '', g.filename || '')}</pre>
        </div>
      `).join('') || '<div class="gh-card"><div class="gh-card-body text-muted">No gists yet.</div></div>'}
    </div>
  `;

  el.querySelector('#new-gist-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/gists', {
        method: 'POST',
        body: {
          filename: el.querySelector('#g-file').value.trim(),
          description: el.querySelector('#g-desc').value.trim(),
          content: el.querySelector('#g-content').value
        }
      });
      toast('Gist created', 'success');
      await renderGists(el);
    } catch (err) { toast(err.message, 'error'); }
  });
}
