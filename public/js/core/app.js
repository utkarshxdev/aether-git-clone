import { renderHeader } from '../ui/header.js';
import { renderHome } from '../pages/home.js';
import { renderRepoCode } from '../pages/repoCode.js';
import { renderRepoBlob } from '../pages/repoBlob.js';
import { renderRepoCommits } from '../pages/repoCommits.js';
import { renderCommitDetail } from '../pages/commitDetail.js';
import { renderRepoBranches } from '../pages/repoBranches.js';
import { renderCompare } from '../pages/compare.js';
import { renderSecurity } from '../pages/security.js';
import { renderIssues } from '../pages/issues.js';
import { renderIssueDetail } from '../pages/issueDetail.js';
import { renderPulls } from '../pages/pulls.js';
import { renderPullDetail } from '../pages/pullDetail.js';
import { renderActions } from '../pages/actions.js';
import { renderProjects } from '../pages/projects.js';
import { renderReleases } from '../pages/releases.js';
import { renderInsights } from '../pages/insights.js';
import { renderProfile } from '../pages/profile.js';
import { renderExplore } from '../pages/explore.js';
import { renderDiscussions } from '../pages/discussions.js';
import { renderWiki } from '../pages/wiki.js';
import { renderSettings } from '../pages/settings.js';
import { renderNotifications } from '../pages/notifications.js';
import { renderNewRepo } from '../pages/newRepo.js';
import { renderNewIssue } from '../pages/newIssue.js';
import { renderOrg } from '../pages/org.js';
import { renderGists } from '../pages/gists.js';
import { renderAccountSettings } from '../pages/accountSettings.js';
import { initModal } from '../ui/modal.js';
import { openAuthModal } from '../ui/authModal.js';
import { api } from './api.js';

const state = { user: null };

export function navigate(hash) {
  window.location.hash = hash;
}

async function refreshUser() {
  try {
    state.user = await api('/api/me');
  } catch {
    state.user = { authenticated: false, login: null, name: 'Guest' };
  }
}

async function route() {
  const app = document.getElementById('app');
  if (!state.user) await refreshUser();

  const raw = (window.location.hash || '#/').slice(1);
  const [pathPart, queryPart] = raw.split('?');
  const parts = pathPart.split('/').filter(Boolean);
  const query = new URLSearchParams(queryPart || '');

  app.innerHTML = `<div id="header-mount"></div><main id="main-mount" class="gh-main"></main>`;
  renderHeader(document.getElementById('header-mount'), state.user, parts);
  const main = document.getElementById('main-mount');

  try {
    if (parts[0] === 'login') {
      openAuthModal('login');
      return await renderHome(main, state.user);
    }
    if (parts[0] === 'signup') {
      openAuthModal('signup');
      return await renderHome(main, state.user);
    }
    if (parts.length === 0) return await renderHome(main, state.user);
    if (parts[0] === 'explore') return await renderExplore(main, query.get('q') || '');
    if (parts[0] === 'search') return await renderExplore(main, query.get('q') || '');
    if (parts[0] === 'notifications') return await renderNotifications(main);
    if (parts[0] === 'new') return await renderNewRepo(main);
    if (parts[0] === 'gists') return await renderGists(main);
    if (parts[0] === 'settings') return await renderAccountSettings(main, state.user);
    if (parts[0] === 'orgs' && parts[1]) return await renderOrg(main, parts[1]);
    if (parts.length === 1) return await renderProfile(main, parts[0]);

    const owner = parts[0], repo = parts[1], tab = parts[2] || 'code';
    if (tab === 'code' || parts.length === 2) return await renderRepoCode(main, owner, repo);
    if (tab === 'blob') return await renderRepoBlob(main, owner, repo, parts.slice(3).join('/'));
    if (tab === 'commits') return await renderRepoCommits(main, owner, repo);
    if (tab === 'commit' && parts[3]) return await renderCommitDetail(main, owner, repo, parts[3]);
    if (tab === 'branches') return await renderRepoBranches(main, owner, repo);
    if (tab === 'compare') return await renderCompare(main, owner, repo, parts.slice(3).join('/'));
    if (tab === 'security') return await renderSecurity(main, owner, repo);
    if (tab === 'issues' && parts[3] === 'new') return await renderNewIssue(main, owner, repo);
    if (tab === 'issues' && parts[3]) return await renderIssueDetail(main, owner, repo, parts[3]);
    if (tab === 'issues') return await renderIssues(main, owner, repo);
    if (tab === 'pull' && parts[3]) return await renderPullDetail(main, owner, repo, parts[3]);
    if (tab === 'pulls') return await renderPulls(main, owner, repo);
    if (tab === 'actions') return await renderActions(main, owner, repo);
    if (tab === 'projects') return await renderProjects(main, owner, repo);
    if (tab === 'releases') return await renderReleases(main, owner, repo);
    if (tab === 'insights') return await renderInsights(main, owner, repo);
    if (tab === 'discussions') return await renderDiscussions(main, owner, repo);
    if (tab === 'wiki') return await renderWiki(main, owner, repo);
    if (tab === 'settings') return await renderSettings(main, owner, repo);

    return await renderRepoCode(main, owner, repo);
  } catch (err) {
    main.innerHTML = `<div class="gh-container"><div class="gh-card" style="padding:24px;margin-top:24px"><h3>404 / Error</h3><p class="text-muted">${err.message}</p><a href="#/" class="btn mt-2">Go home</a></div></div>`;
  }
}

initModal();
window.addEventListener('gh-auth-changed', async () => {
  await refreshUser();
  route();
});
window.addEventListener('gh-auth-required', () => openAuthModal('login'));
window.addEventListener('hashchange', route);
window.addEventListener('DOMContentLoaded', route);
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
    const searchEl = document.querySelector('#header-mount input[type="search"], #header-mount input');
    if (searchEl) {
      e.preventDefault();
      searchEl.focus();
    }
  }
});
route();
