import { api, esc, timeAgo } from '../core/api.js';
import { highlightCode } from '../ui/highlight.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/toast.js';

export async function renderGists(el) {
  const [res, me] = await Promise.all([
    api('/api/gists'),
    api('/api/me').catch(() => ({ authenticated: false, login: null }))
  ]);
  const gists = Array.isArray(res) ? res : (res.gists || []);
  let extraFiles = [{ filename: '', content: '' }];

  const draw = () => {
    el.innerHTML = `
      <div class="gh-container mt-3">
        <h2 class="mb-3">${icon('gist', 18)} Gists</h2>
        <form id="new-gist-form" class="gh-card mb-3">
          <div class="gh-card-header flex items-center justify-between">
            <strong>Create a new gist</strong>
            <select class="select" id="g-vis" style="width:auto">
              <option value="public">Public gist</option>
              <option value="secret">Secret gist</option>
            </select>
          </div>
          <div class="gh-card-body">
            <input class="input w-full mb-2" id="g-desc" placeholder="Gist description..." />
            <div id="gist-files-inputs">
              ${extraFiles.map((f, idx) => `
                <div class="mb-2" data-gist-file-idx="${idx}">
                  <input class="input w-full mb-2 g-file-name" placeholder="Filename including extension (e.g. snippet.js)" value="${esc(f.filename)}" required />
                  <textarea class="textarea w-full mono g-file-content" rows="4" placeholder="Paste code here..." required>${esc(f.content)}</textarea>
                </div>
              `).join('')}
            </div>
            <div class="flex items-center justify-between mt-2">
              <button type="button" id="add-gist-file-btn" class="btn btn-sm">+ Add file</button>
              <button class="btn btn-primary btn-sm" type="submit">Create gist</button>
            </div>
          </div>
        </form>

        ${gists.map(g => {
          const filesList = Array.isArray(g.files) && g.files.length > 0
            ? g.files
            : [{ filename: g.filename, content: g.content }];
          const isOwner = me.login && g.owner && me.login.toLowerCase() === g.owner.toLowerCase();
          return `
            <div class="blob-box mb-3">
              <div class="blob-header flex items-center justify-between" style="flex-wrap:wrap;gap:8px">
                <div>
                  <a href="#/${esc(g.owner)}"><strong>${esc(g.owner)}</strong></a> / <strong>${esc(g.filename)}</strong>
                  ${g.visibility === 'secret' ? '<span class="badge">Secret</span>' : ''}
                  <span class="text-small text-muted">${esc(g.description || '')} · ${timeAgo(g.createdAt)}</span>
                </div>
                <div class="flex items-center gap-2">
                  <button type="button" class="btn btn-sm" data-gist-star="${esc(g.id)}">${icon('star', 12)} Star (${g.stars || 0})</button>
                  ${isOwner ? `<button type="button" class="btn btn-danger btn-sm" data-gist-del="${esc(g.id)}">${icon('trash', 12)}</button>` : ''}
                </div>
              </div>
              ${filesList.map(gf => `
                <div style="border-top:1px solid #30363d">
                  <div class="text-small mono text-muted" style="padding:6px 12px;background:#161b22;border-bottom:1px solid #30363d">${esc(gf.filename)}</div>
                  <pre style="margin:0;padding:12px;overflow-x:auto" class="mono">${highlightCode(gf.content || '', gf.filename || '')}</pre>
                </div>
              `).join('')}
            </div>
          `;
        }).join('') || '<div class="gh-card"><div class="gh-card-body text-muted">No gists yet.</div></div>'}
      </div>
    `;

    el.querySelector('#add-gist-file-btn')?.addEventListener('click', () => {
      extraFiles = Array.from(el.querySelectorAll('[data-gist-file-idx]')).map(box => ({
        filename: box.querySelector('.g-file-name').value,
        content: box.querySelector('.g-file-content').value
      }));
      extraFiles.push({ filename: '', content: '' });
      draw();
    });

    el.querySelector('#new-gist-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const files = Array.from(el.querySelectorAll('[data-gist-file-idx]')).map(box => ({
        filename: box.querySelector('.g-file-name').value.trim(),
        content: box.querySelector('.g-file-content').value
      })).filter(f => f.filename);
      if (!files.length) return;
      try {
        await api('/api/gists', {
          method: 'POST',
          body: {
            filename: files[0].filename,
            content: files[0].content,
            files,
            description: el.querySelector('#g-desc').value.trim(),
            visibility: el.querySelector('#g-vis').value
          }
        });
        toast('Gist created', 'success');
        await renderGists(el);
      } catch (err) { toast(err.message, 'error'); }
    });

    el.querySelectorAll('[data-gist-star]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/gists/${encodeURIComponent(btn.dataset.gistStar)}/star`, { method: 'POST' });
          await renderGists(el);
        } catch (err) { toast(err.message, 'error'); }
      });
    });

    el.querySelectorAll('[data-gist-del]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await api(`/api/gists/${encodeURIComponent(btn.dataset.gistDel)}`, { method: 'DELETE' });
          toast('Gist deleted', 'info');
          await renderGists(el);
        } catch (err) { toast(err.message, 'error'); }
      });
    });
  };

  draw();
}
