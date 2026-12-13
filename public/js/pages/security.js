import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';

const SEV_COLOR = {
  critical: '#f85149',
  high: '#db6d28',
  medium: '#d29922',
  low: '#58a6ff'
};

export async function renderSecurity(el, owner, repoName) {
  const encOwner = encodeURIComponent(owner);
  const encRepo = encodeURIComponent(repoName);
  const [repo, sec] = await Promise.all([
    api(`/api/repos/${encOwner}/${encRepo}`),
    api(`/api/repos/${encOwner}/${encRepo}/security`)
  ]);

  const alerts = Array.isArray(sec.alerts) ? sec.alerts : [];
  const activeAlerts = alerts.filter(a => !a.dismissed);
  const advisories = Array.isArray(sec.advisories) ? sec.advisories : [];
  const deps = Array.isArray(sec.dependabotAlerts) ? sec.dependabotAlerts : [];

  el.innerHTML = `
    <div id="repo-header-mount"></div>
    <div class="gh-container mt-3">
      <div class="flex items-center justify-between mb-3" style="flex-wrap:wrap;gap:12px">
        <div>
          <h2>Security Overview</h2>
          <p class="text-small text-muted mt-1">Scanned ${sec.filesScanned || 0} files on branch <code>${esc(sec.branch || repo.defaultBranch)}</code> for leaked secrets, unsafe code sinks, and dependency risks.</p>
        </div>
        <span class="badge">${sec.openAlertCount || 0} open alert${sec.openAlertCount === 1 ? '' : 's'}</span>
      </div>

      <div class="gh-card mb-3">
        <div class="gh-card-header flex items-center justify-between">
          <strong>Security policy (SECURITY.md)</strong>
          ${sec.hasSecurityPolicy
            ? '<span class="badge" style="color:#3fb950;border-color:rgba(63,185,80,0.4)">Enabled</span>'
            : '<button type="button" id="sec-policy-btn" class="btn btn-sm btn-primary">Create SECURITY.md</button>'}
        </div>
        <div class="gh-card-body text-small text-muted">
          ${sec.hasSecurityPolicy
            ? `A security policy exists in <a href="#/${encOwner}/${encRepo}/blob/SECURITY.md">SECURITY.md</a>.`
            : 'Define instructions so contributors know how to responsibly report security vulnerabilities.'}
        </div>
      </div>

      <div class="gh-card mb-3">
        <div class="gh-card-header flex items-center justify-between">
          <strong>Code &amp; Secret Scanning Alerts (${activeAlerts.length} active)</strong>
          <span class="text-small text-muted">${alerts.length - activeAlerts.length} dismissed</span>
        </div>
        <div class="gh-box" style="border:0;border-radius:0">
          ${alerts.map(a => `
            <div class="gh-box-row flex items-center justify-between" style="gap:12px;opacity:${a.dismissed ? '0.55' : '1'}">
              <div style="min-width:0">
                <div class="flex items-center gap-2" style="flex-wrap:wrap">
                  <span class="badge" style="color:${SEV_COLOR[a.severity] || '#58a6ff'};border-color:${SEV_COLOR[a.severity] || '#58a6ff'}">${esc(a.severity)}</span>
                  <span class="badge">${esc(a.category)}</span>
                  <strong>${esc(a.title)}</strong>
                  ${a.dismissed ? '<span class="text-small text-muted">(dismissed)</span>' : ''}
                </div>
                <div class="text-small text-muted mt-2">
                  <a href="#/${encOwner}/${encRepo}/blob/${encodeURIComponent(a.path).replace(/%2F/g, '/')}"><code>${esc(a.path)}:${a.line}</code></a>
                  — <span>${esc(a.remediation)}</span>
                </div>
                ${a.snippet ? `<pre class="mono text-small mt-2" style="background:#0d1117;padding:6px 10px;border-radius:4px;overflow-x:auto">${esc(a.snippet)}</pre>` : ''}
              </div>
              ${!a.dismissed ? `<button type="button" class="btn btn-sm" data-dismiss-alert="${esc(a.id)}">Dismiss</button>` : ''}
            </div>
          `).join('') || '<div class="gh-box-row text-small" style="color:#3fb950">No hardcoded secrets or code-scanning issues detected in default branch files.</div>'}
        </div>
      </div>

      ${deps.length ? `
        <div class="gh-card mb-3">
          <div class="gh-card-header"><strong>Dependabot Alerts (${deps.length})</strong></div>
          <div class="gh-box" style="border:0">
            ${deps.map(d => `
              <div class="gh-box-row flex items-center justify-between">
                <div><strong>${esc(d.package)}</strong> <code>${esc(d.version)}</code> — ${esc(d.title)}</div>
                <span class="badge" style="color:#d29922">${esc(d.severity)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="gh-card">
        <div class="gh-card-header"><strong>Security Advisories (${advisories.length})</strong></div>
        <div class="gh-card-body">
          <form id="adv-form" class="mb-3">
            <div class="flex gap-2 mb-2" style="flex-wrap:wrap">
              <input class="input" style="flex:2;min-width:200px" id="adv-title" placeholder="Advisory title (e.g. Improper input sanitization)" required />
              <select class="select" id="adv-sev">
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium" selected>Medium</option>
                <option value="low">Low</option>
              </select>
              <input class="input" style="flex:1;min-width:140px" id="adv-pkg" placeholder="Affected package" />
            </div>
            <textarea class="textarea w-full mb-2" id="adv-desc" rows="2" placeholder="Impact and remediation details..."></textarea>
            <button type="submit" class="btn btn-primary btn-sm">Publish advisory</button>
          </form>
          <div class="gh-box">
            ${advisories.map(adv => `
              <div class="gh-box-row">
                <div class="flex items-center gap-2">
                  <span class="badge mono">${esc(adv.id)}</span>
                  <span class="badge" style="color:${SEV_COLOR[adv.severity] || '#58a6ff'}">${esc(adv.severity)}</span>
                  <strong>${esc(adv.title)}</strong>
                </div>
                <div class="text-small text-muted mt-2">${adv.packageName ? `Package: <code>${esc(adv.packageName)}</code> · ` : ''}Published by @${esc(adv.author)} · ${timeAgo(adv.createdAt)}</div>
                ${adv.description ? `<p class="mt-2 text-small">${esc(adv.description)}</p>` : ''}
              </div>
            `).join('') || '<div class="gh-box-row text-small text-muted">No security advisories published yet.</div>'}
          </div>
        </div>
      </div>
    </div>
  `;

  renderRepoHeader(el.querySelector('#repo-header-mount'), repo, 'security', { security: sec.openAlertCount });

  el.querySelector('#sec-policy-btn')?.addEventListener('click', async () => {
    try {
      await api(`/api/repos/${encOwner}/${encRepo}/blob`, {
        method: 'PUT',
        body: {
          path: 'SECURITY.md',
          branch: repo.defaultBranch || 'main',
          message: 'Add security policy (SECURITY.md)',
          content: `# Security Policy\n\n## Reporting a Vulnerability\n\nPlease report security vulnerabilities responsibly via a private Security Advisory on this repository rather than opening a public issue.\n`
        }
      });
      toast('Created SECURITY.md', 'success');
      await renderSecurity(el, owner, repoName);
    } catch (err) { toast(err.message, 'error'); }
  });

  el.querySelectorAll('[data-dismiss-alert]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await api(`/api/repos/${encOwner}/${encRepo}/security/dismiss`, {
          method: 'POST',
          body: { alertId: btn.dataset.dismissAlert }
        });
        toast('Alert dismissed', 'info');
        await renderSecurity(el, owner, repoName);
      } catch (err) { toast(err.message, 'error'); }
    });
  });

  el.querySelector('#adv-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await api(`/api/repos/${encOwner}/${encRepo}/advisories`, {
        method: 'POST',
        body: {
          title: el.querySelector('#adv-title').value.trim(),
          severity: el.querySelector('#adv-sev').value,
          packageName: el.querySelector('#adv-pkg').value.trim(),
          description: el.querySelector('#adv-desc').value.trim()
        }
      });
      toast('Security advisory published', 'success');
      await renderSecurity(el, owner, repoName);
    } catch (err) { toast(err.message, 'error'); }
  });
}
