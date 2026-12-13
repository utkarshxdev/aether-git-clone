import { api, esc, setAuthToken } from '../core/api.js';
import { toast } from './toast.js';

export function openAuthModal(defaultMode = 'login') {
  const root = document.getElementById('modal-root') || document.body;
  let mode = defaultMode === 'signup' ? 'signup' : 'login';

  const render = (message = '', isError = false) => {
    root.innerHTML = `
      <div class="modal-backdrop" id="gh-auth-backdrop" style="z-index:1100">
        <div class="modal" style="max-width:420px;width:92vw;padding:24px">
          <div class="flex items-center justify-between mb-3">
            <h2 style="margin:0;font-size:18px">${mode === 'login' ? 'Sign in to GitHub Clone' : 'Create your account'}</h2>
            <button type="button" class="btn btn-sm" id="gh-auth-close">✕</button>
          </div>
          <div class="tab-bar mb-3">
            <button type="button" class="btn btn-sm ${mode === 'login' ? 'btn-primary' : ''}" id="gh-auth-tab-login">Sign in</button>
            <button type="button" class="btn btn-sm ${mode === 'signup' ? 'btn-primary' : ''}" id="gh-auth-tab-signup">Sign up</button>
          </div>
          ${message ? `<div class="gh-card mb-3" style="border-color:${isError ? 'var(--danger-fg)' : 'var(--success-fg)'};padding:10px;font-size:13px">${esc(message)}</div>` : ''}
          <form id="gh-auth-form">
            ${mode === 'signup' ? `
              <label class="text-small"><strong>Username *</strong></label>
              <input class="input w-full mt-2 mb-3" id="auth-username" placeholder="octocat" required />
            ` : ''}
            <label class="text-small"><strong>Email *</strong></label>
            <input class="input w-full mt-2 mb-3" type="email" id="auth-email" placeholder="you@example.com" required />
            <label class="text-small"><strong>Password *</strong></label>
            <input class="input w-full mt-2 mb-3" type="password" id="auth-password" minlength="6" placeholder="At least 6 characters" required />
            <button type="submit" class="btn btn-primary w-full">${mode === 'login' ? 'Sign in' : 'Create account'}</button>
          </form>
        </div>
      </div>
    `;

    root.querySelector('#gh-auth-close').addEventListener('click', () => { root.innerHTML = ''; });
    root.querySelector('#gh-auth-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'gh-auth-backdrop') root.innerHTML = '';
    });
    root.querySelector('#gh-auth-tab-login').addEventListener('click', () => { mode = 'login'; render(); });
    root.querySelector('#gh-auth-tab-signup').addEventListener('click', () => { mode = 'signup'; render(); });

    root.querySelector('#gh-auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = root.querySelector('#auth-email').value.trim();
      const password = root.querySelector('#auth-password').value;
      const username = root.querySelector('#auth-username')?.value.trim() || '';
      try {
        const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
        const res = await api(endpoint, {
          method: 'POST',
          body: mode === 'login' ? { email, password } : { email, password, username }
        });
        if (res.needsConfirmation) {
          render(res.message || 'Check your email to confirm your account, then sign in.', false);
          return;
        }
        if (res.access_token) {
          setAuthToken(res.access_token);
          root.innerHTML = '';
          toast(`Signed in as @${res.user?.login || 'user'}`, 'success');
        }
      } catch (err) {
        render(err.message || 'Authentication failed', true);
      }
    });
  };

  render();
}
