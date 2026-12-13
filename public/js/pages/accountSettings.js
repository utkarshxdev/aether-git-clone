import { api, esc, timeAgo } from '../core/api.js';
import { openAuthModal } from '../ui/authModal.js';
import { toast } from '../ui/toast.js';

export async function renderAccountSettings(el, currentUser) {
  if (!currentUser || !currentUser.authenticated) {
    el.innerHTML = `
      <div class="gh-container mt-3">
        <div class="gh-card" style="padding:24px">
          <h2>Account Settings</h2>
          <p class="text-muted mt-2 mb-3">Sign in to manage your profile, Personal Access Tokens, and SSH keys.</p>
          <button class="btn btn-primary" id="acct-signin-btn">Sign in</button>
        </div>
      </div>
    `;
    el.querySelector('#acct-signin-btn')?.addEventListener('click', () => openAuthModal('login'));
    return;
  }

  let tokens = [];
  let keys = [];
  try { tokens = await api('/api/tokens'); } catch {}
  try { keys = await api('/api/keys'); } catch {}

  el.innerHTML = `
    <div class="gh-container mt-3" style="max-width:860px">
      <h2 class="mb-3">Account Settings (@${esc(currentUser.login)})</h2>

      <form id="acct-profile-form" class="gh-card mb-3">
        <div class="gh-card-header"><strong>Public profile</strong></div>
        <div class="gh-card-body">
          <label class="text-small"><strong>Name</strong></label>
          <input class="input w-full mt-2 mb-2" id="ap-name" value="${esc(currentUser.name || '')}" />
          <label class="text-small"><strong>Bio</strong></label>
          <textarea class="textarea w-full mt-2 mb-2" id="ap-bio" rows="2">${esc(currentUser.bio || '')}</textarea>
          <div class="flex gap-2 mb-3">
            <input class="input" style="flex:1" id="ap-company" placeholder="Company" value="${esc(currentUser.company || '')}" />
            <input class="input" style="flex:1" id="ap-location" placeholder="Location" value="${esc(currentUser.location || '')}" />
          </div>
          <button type="submit" class="btn btn-primary btn-sm">Update profile</button>
        </div>
      </form>

      <div class="gh-card mb-3">
        <div class="gh-card-header"><strong>Personal access tokens (classic)</strong></div>
        <div class="gh-card-body">
          <form id="pat-form" class="flex gap-2 mb-3">
            <input class="input w-full" id="pat-name" placeholder="Token note (e.g. CLI deploy)" required />
            <button type="submit" class="btn btn-primary btn-sm">Generate token</button>
          </form>
          <div id="pat-created-banner"></div>
          <div class="gh-box">
            ${tokens.map(t => `
              <div class="gh-box-row flex items-center justify-between">
                <div>
                  <strong>${esc(t.name)}</strong> <span class="badge mono">${esc(t.prefix)}</span>
                  <div class="text-small text-muted">Created ${timeAgo(t.createdAt)}</div>
                </div>
                <button type="button" class="btn btn-danger btn-sm" data-pat-del="${esc(t.id)}">Revoke</button>
              </div>
            `).join('') || '<div class="gh-box-row text-muted text-small">No personal access tokens yet.</div>'}
          </div>
        </div>
      </div>

      <div class="gh-card">
        <div class="gh-card-header"><strong>SSH public keys</strong></div>
        <div class="gh-card-body">
          <form id="ssh-form" class="mb-3">
            <input class="input w-full mb-2" id="ssh-title" placeholder="Title (e.g. MacBook Air)" required />
            <textarea class="textarea w-full mono mb-2" id="ssh-key" rows="2" placeholder="ssh-ed25519 AAAAC3..." required></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Add SSH key</button>
          </form>
          <div class="gh-box">
            ${keys.map(k => `
              <div class="gh-box-row flex items-center justify-between">
                <div>
                  <strong>${esc(k.title)}</strong>
                  <div class="text-small text-muted mono">${esc(k.fingerprint)} · ${timeAgo(k.createdAt)}</div>
                </div>
                <button type="button" class="btn btn-danger btn-sm" data-ssh-del="${esc(k.id)}">Delete</button>
              </div>
            `).join('') || '<div class="gh-box-row text-muted text-small">No SSH keys added.</div>'}
          </div>
        </div>
      </div>
    </div>
  `;

  el.querySelector('#acct-profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/me', {
        method: 'PATCH',
        body: {
          name: el.querySelector('#ap-name').value.trim(),
          bio: el.querySelector('#ap-bio').value.trim(),
          company: el.querySelector('#ap-company').value.trim(),
          location: el.querySelector('#ap-location').value.trim()
        }
      });
      toast('Profile updated', 'success');
      window.dispatchEvent(new CustomEvent('gh-auth-changed'));
    } catch (err) { toast(err.message, 'error'); }
  });

  el.querySelector('#pat-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      const res = await api('/api/tokens', {
        method: 'POST',
        body: { name: el.querySelector('#pat-name').value.trim() }
      });
      toast('Token generated — copy it now!', 'success');
      const banner = el.querySelector('#pat-created-banner');
      banner.innerHTML = `<div class="gh-card mb-3" style="border-color:var(--success-fg);padding:10px"><strong>New token (shown once):</strong> <code class="mono">${esc(res.token)}</code></div>`;
      el.querySelector('#pat-name').value = '';
    } catch (err) { toast(err.message, 'error'); }
  });

  el.querySelectorAll('[data-pat-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await api(`/api/tokens/${encodeURIComponent(btn.dataset.patDel)}`, { method: 'DELETE' });
      toast('Token revoked', 'info');
      await renderAccountSettings(el, currentUser);
    });
  });

  el.querySelector('#ssh-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api('/api/keys', {
        method: 'POST',
        body: {
          title: el.querySelector('#ssh-title').value.trim(),
          key: el.querySelector('#ssh-key').value.trim()
        }
      });
      toast('SSH key added', 'success');
      await renderAccountSettings(el, currentUser);
    } catch (err) { toast(err.message, 'error'); }
  });

  el.querySelectorAll('[data-ssh-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      await api(`/api/keys/${encodeURIComponent(btn.dataset.sshDel)}`, { method: 'DELETE' });
      toast('SSH key removed', 'info');
      await renderAccountSettings(el, currentUser);
    });
  });
}
