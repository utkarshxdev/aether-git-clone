import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { toast } from '../ui/toast.js';

export async function renderNotifications(el) {
  const res = await api('/api/notifications');
  const items = Array.isArray(res) ? res : (res.notifications || []);

  el.innerHTML = `
    <div class="gh-container mt-3">
      <div class="flex items-center justify-between mb-3">
        <h2>${icon('bell', 18)} Notifications</h2>
        <button id="mark-read-btn" class="btn btn-sm">Mark all as read</button>
      </div>
      <div class="gh-box">
        ${items.map(n => `
          <div class="gh-box-row flex items-center justify-between">
            <div>
              <a href="${esc(n.target || '#/')}"><strong>${esc(n.title)}</strong></a>
              <div class="text-small text-muted mt-2">${esc(n.repo)} · ${esc(n.reason)} · ${timeAgo(n.createdAt)}</div>
            </div>
            ${n.unread ? '<span class="badge" style="color:var(--accent-fg)">Unread</span>' : '<span class="text-small text-muted">Done</span>'}
          </div>
        `).join('') || '<div class="gh-box-row text-muted">All caught up!</div>'}
      </div>
    </div>
  `;

  el.querySelector('#mark-read-btn').addEventListener('click', async () => {
    try {
      await api('/api/notifications/read-all', { method: 'POST' });
      toast('All notifications marked as read', 'success');
      await renderNotifications(el);
    } catch (err) { toast(err.message, 'error'); }
  });
}
