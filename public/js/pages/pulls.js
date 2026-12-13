import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast, emptyState } from '../ui/toast.js';

const STYLE_ID = 'gh-pulls-page-styles';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .pr-page-wrap {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .pr-action-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
    }
    .pr-search-wrap {
      position: relative;
      flex: 1 1 280px;
      max-width: 520px;
    }
    .pr-search-icon {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: #8b949e;
      display: inline-flex;
      pointer-events: none;
    }
    .pr-search-input {
      padding-left: 32px;
      background-color: #0d1117;
      border-color: #30363d;
      color: #e6edf3;
    }
    .pr-inline-modal {
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      overflow: hidden;
      box-shadow: 0 8px 24px rgba(1, 4, 9, 0.45);
    }
    .pr-inline-modal-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      background-color: #161b22;
      border-bottom: 1px solid #30363d;
    }
    .pr-inline-modal-title {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      font-weight: 600;
      color: #e6edf3;
    }
    .pr-inline-modal-body {
      padding: 16px;
      background-color: #0d1117;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .pr-compare-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      padding: 10px 12px;
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
    }
    .pr-compare-field {
      display: flex;
      align-items: center;
      gap: 6px;
      flex: 1 1 200px;
      min-width: 0;
    }
    .pr-compare-label {
      font-size: 12px;
      font-weight: 500;
      color: #8b949e;
      white-space: nowrap;
    }
    .pr-compare-arrow {
      color: #8b949e;
      font-size: 14px;
      font-weight: 600;
      user-select: none;
    }
    .pr-field-label {
      display: block;
      margin-bottom: 6px;
      font-size: 13px;
      font-weight: 600;
      color: #e6edf3;
    }
    .pr-form-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 12px;
    }
    .pr-inline-modal-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding-top: 4px;
    }
    .pr-list-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 10px 16px;
      background-color: #161b22;
      border-bottom: 1px solid #30363d;
    }
    .pr-filter-tabs {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
    }
    .pr-filter-tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border: 1px solid transparent;
      border-radius: 6px;
      background: transparent;
      color: #8b949e;
      font-size: 13px;
      font-weight: 500;
      line-height: 20px;
      cursor: pointer;
      transition: color 0.12s ease, background-color 0.12s ease, border-color 0.12s ease;
    }
    .pr-filter-tab:hover {
      color: #e6edf3;
      background-color: rgba(177, 186, 196, 0.1);
    }
    .pr-filter-tab.is-active {
      color: #e6edf3;
      font-weight: 600;
      background-color: #21262d;
      border-color: #30363d;
    }
    .pr-filter-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      padding: 0 6px;
      font-size: 11px;
      font-weight: 500;
      line-height: 18px;
      border-radius: 999px;
      background-color: rgba(110, 118, 129, 0.3);
      color: #e6edf3;
    }
    .pr-state-open {
      color: #3fb950;
    }
    .pr-state-merged {
      color: #a371f7;
    }
    .pr-state-closed {
      color: #f85149;
    }
    .pr-title-line {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .pr-branch-flow {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
      font-size: 12px;
      color: #8b949e;
    }
    .pr-branch-badge {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 0 6px;
      border-radius: 6px;
      font-family: var(--font-mono, ui-monospace, monospace);
      font-size: 11px;
      line-height: 18px;
      color: #58a6ff;
      background-color: rgba(56, 139, 253, 0.14);
      border: 1px solid rgba(88, 166, 255, 0.3);
      max-width: 180px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .pr-diffstat {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: var(--font-mono, ui-monospace, monospace);
      font-size: 12px;
      font-weight: 600;
      white-space: nowrap;
    }
    .pr-add {
      color: #3fb950;
    }
    .pr-del {
      color: #f85149;
    }
    .pr-diff-blocks {
      display: inline-flex;
      align-items: center;
      gap: 1px;
    }
    .pr-diff-block {
      width: 7px;
      height: 7px;
      border-radius: 1px;
      background-color: #30363d;
    }
    .pr-diff-block.is-add {
      background-color: #3fb950;
    }
    .pr-diff-block.is-del {
      background-color: #f85149;
    }
    .pr-comment-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      color: #8b949e;
      text-decoration: none;
      font-size: 12px;
    }
    .pr-comment-link:hover {
      color: #58a6ff;
      text-decoration: none;
    }
    .pr-form-error {
      padding: 8px 12px;
      border-radius: 6px;
      background-color: rgba(248, 81, 73, 0.14);
      border: 1px solid rgba(248, 81, 73, 0.45);
      color: #f85149;
      font-size: 13px;
    }
  `;
  document.head.appendChild(style);
}

function getPullState(pr) {
  const s = String(pr?.state || 'open').toLowerCase();
  if (s === 'merged' || pr?.mergedAt) return 'merged';
  if (s === 'closed') return 'closed';
  return 'open';
}

function renderStateIcon(prState) {
  if (prState === 'merged') {
    return `<span class="pr-state-merged" title="Merged pull request">${icon('pr', 16)}</span>`;
  }
  if (prState === 'closed') {
    return `<span class="pr-state-closed" title="Closed pull request">${icon('x', 16)}</span>`;
  }
  return `<span class="pr-state-open" title="Open pull request">${icon('pr', 16)}</span>`;
}

function renderDiffStat(additions, deletions) {
  const add = Math.max(0, Number(additions) || 0);
  const del = Math.max(0, Number(deletions) || 0);
  const total = add + del;
  const totalBlocks = 5;
  let addBlocks = 0;
  let delBlocks = 0;
  if (total > 0) {
    addBlocks = Math.round((add / total) * totalBlocks);
    if (add > 0 && addBlocks === 0) addBlocks = 1;
    delBlocks = Math.min(totalBlocks - addBlocks, Math.round((del / total) * totalBlocks));
    if (del > 0 && delBlocks === 0 && addBlocks < totalBlocks) delBlocks = 1;
  }
  const blocks = Array.from({ length: totalBlocks }, (_, idx) => {
    if (idx < addBlocks) return '<span class="pr-diff-block is-add"></span>';
    if (idx < addBlocks + delBlocks) return '<span class="pr-diff-block is-del"></span>';
    return '<span class="pr-diff-block"></span>';
  }).join('');

  return `
    <span class="pr-diffstat" title="${add} additions &amp; ${del} deletions">
      <span class="pr-add">+${add}</span>
      <span class="pr-del">-${del}</span>
      <span class="pr-diff-blocks" aria-hidden="true">${blocks}</span>
    </span>
  `;
}

export async function renderPulls(el, owner, repo) {
  if (!el) return;
  ensureStyles();

  const repoOwner = decodeURIComponent(owner || '');
  const repoName = decodeURIComponent(repo || '');
  const encodedOwner = encodeURIComponent(repoOwner);
  const encodedRepo = encodeURIComponent(repoName);
  const repoApiBase = `/api/repos/${encodedOwner}/${encodedRepo}`;

  el.innerHTML = `
    <div id="pr-repo-header"></div>
    <div class="gh-container">
      <div class="gh-card" style="padding:24px;color:#8b949e;">Loading pull requests...</div>
    </div>
  `;

  const [repoRes, pullsRes, openIssuesRes] = await Promise.all([
    api(repoApiBase),
    api(`${repoApiBase}/pulls`),
    api(`${repoApiBase}/issues?state=open`).catch(() => [])
  ]);

  const repoData = repoRes || { owner: repoOwner, name: repoName };
  const allPulls = Array.isArray(pullsRes) ? pullsRes : (Array.isArray(pullsRes?.pulls) ? pullsRes.pulls : []);
  const openIssuesCount = Array.isArray(openIssuesRes) ? openIssuesRes.length : 0;

  const state = {
    pulls: allPulls,
    tab: 'open',
    query: '',
    showNewForm: false,
    submitting: false,
    formError: ''
  };

  function getCounts() {
    let open = 0;
    let closed = 0;
    let merged = 0;
    for (const pr of state.pulls) {
      const s = getPullState(pr);
      if (s === 'open') open += 1;
      else if (s === 'merged') merged += 1;
      else closed += 1;
    }
    return { open, closed, merged };
  }

  function renderHeaderMount() {
    const headerMount = el.querySelector('#pr-repo-header');
    if (!headerMount) return;
    const { open } = getCounts();
    renderRepoHeader(headerMount, repoData, 'pulls', {
      issues: openIssuesCount,
      pulls: open
    });
  }

  function getFilteredPulls() {
    const q = state.query.trim().toLowerCase();
    return state.pulls
      .filter((pr) => getPullState(pr) === state.tab)
      .filter((pr) => {
        if (!q) return true;
        return (
          String(pr.title || '').toLowerCase().includes(q) ||
          String(pr.author || '').toLowerCase().includes(q) ||
          String(pr.head || '').toLowerCase().includes(q) ||
          String(pr.base || '').toLowerCase().includes(q) ||
          String(pr.number || '').includes(q)
        );
      })
      .slice()
      .sort((a, b) => (Number(b.number) || 0) - (Number(a.number) || 0));
  }

  function renderNewFormHtml() {
    if (!state.showNewForm) return '';
    const branches = Array.isArray(repoData.branches) && repoData.branches.length
      ? repoData.branches
      : [repoData.defaultBranch || 'main'];
    const defaultBase = repoData.defaultBranch || branches[0] || 'main';
    const defaultHead = branches.find((b) => b !== defaultBase) || 'patch-1';

    return `
      <section class="pr-inline-modal" id="pr-new-modal" aria-label="New pull request">
        <div class="pr-inline-modal-header">
          <div class="pr-inline-modal-title">
            <span class="pr-state-open">${icon('pr', 16)}</span>
            <span>Open a pull request</span>
          </div>
          <button type="button" class="btn btn-sm" id="pr-close-modal-btn" aria-label="Cancel new pull request">
            ${icon('x', 14)}
            <span>Cancel</span>
          </button>
        </div>
        <form id="pr-create-form" class="pr-inline-modal-body">
          ${state.formError ? `<div class="pr-form-error" role="alert">${esc(state.formError)}</div>` : ''}
          <div class="pr-compare-row">
            <div class="pr-compare-field">
              <label class="pr-compare-label" for="pr-base-select">base:</label>
              <select class="select" id="pr-base-select" name="base">
                ${branches.map((b) => `<option value="${esc(b)}" ${b === defaultBase ? 'selected' : ''}>${esc(b)}</option>`).join('')}
              </select>
            </div>
            <span class="pr-compare-arrow" aria-hidden="true">&larr;</span>
            <div class="pr-compare-field">
              <label class="pr-compare-label" for="pr-head-input">compare:</label>
              <input
                type="text"
                class="input mono"
                id="pr-head-input"
                name="head"
                list="pr-branch-suggestions"
                value="${esc(defaultHead)}"
                placeholder="feature-branch"
                required
              />
              <datalist id="pr-branch-suggestions">
                ${branches.map((b) => `<option value="${esc(b)}"></option>`).join('')}
              </datalist>
            </div>
          </div>

          <div>
            <label class="pr-field-label" for="pr-title-input">Title</label>
            <input
              type="text"
              class="input"
              id="pr-title-input"
              name="title"
              placeholder="Add a descriptive pull request title"
              required
            />
          </div>

          <div>
            <label class="pr-field-label" for="pr-body-input">Description</label>
            <textarea
              class="textarea"
              id="pr-body-input"
              name="body"
              rows="4"
              placeholder="Describe the changes introduced by this pull request..."
            ></textarea>
          </div>

          <div class="pr-form-grid">
            <div>
              <label class="pr-field-label" for="pr-file-input">Changed file path <span class="text-muted text-small">(optional)</span></label>
              <input
                type="text"
                class="input mono"
                id="pr-file-input"
                name="filePath"
                placeholder="src/index.js"
              />
            </div>
            <div>
              <label class="pr-field-label" for="pr-patch-input">Unified patch lines <span class="text-muted text-small">(optional)</span></label>
              <textarea
                class="textarea mono"
                id="pr-patch-input"
                name="filePatch"
                rows="2"
                placeholder="+ added line&#10;- removed line"
              ></textarea>
            </div>
          </div>

          <div class="pr-inline-modal-footer">
            <span class="text-small text-muted">Comparing changes into <code class="mono">${esc(repoOwner)}/${esc(repoName)}</code></span>
            <div class="flex items-center gap-2">
              <button type="button" class="btn" id="pr-cancel-form-btn">Cancel</button>
              <button type="submit" class="btn btn-primary" id="pr-submit-btn" ${state.submitting ? 'disabled' : ''}>
                ${state.submitting ? 'Creating...' : 'Create pull request'}
              </button>
            </div>
          </div>
        </form>
      </section>
    `;
  }

  function renderPullRow(pr) {
    const prState = getPullState(pr);
    const prNumber = Number(pr.number) || pr.id;
    const prHref = `#/${encodedOwner}/${encodedRepo}/pull/${encodeURIComponent(prNumber)}`;
    const head = pr.head || 'patch-1';
    const base = pr.base || repoData.defaultBranch || 'main';
    const commentCount = Array.isArray(pr.comments) ? pr.comments.length : 0;

    let subtitle = `#${esc(prNumber)} opened ${esc(timeAgo(pr.createdAt))} by `;
    if (prState === 'merged') {
      subtitle = `#${esc(prNumber)} by `;
    } else if (prState === 'closed') {
      subtitle = `#${esc(prNumber)} by `;
    }

    const authorLink = `<a href="#/${esc(encodeURIComponent(pr.author || 'unknown'))}">${esc(pr.author || 'unknown')}</a>`;
    const stateTimeText = prState === 'merged'
      ? ` was merged ${esc(timeAgo(pr.mergedAt || pr.updatedAt))}`
      : prState === 'closed'
        ? ` was closed ${esc(timeAgo(pr.updatedAt || pr.createdAt))}`
        : '';

    return `
      <div class="issue-row" data-pr-number="${esc(prNumber)}">
        <div class="issue-icon">
          ${renderStateIcon(prState)}
        </div>
        <div class="issue-main">
          <div class="pr-title-line">
            <a class="issue-title" href="${esc(prHref)}">${esc(pr.title || `Pull request #${prNumber}`)}</a>
            <span class="pr-branch-flow" title="Merging ${esc(head)} into ${esc(base)}">
              <span class="pr-branch-badge">${icon('branch', 12)} ${esc(head)}</span>
              <span aria-hidden="true">&rarr;</span>
              <span class="pr-branch-badge">${esc(base)}</span>
            </span>
          </div>
          <div class="issue-meta">
            <span>${subtitle}${authorLink}${stateTimeText}</span>
          </div>
        </div>
        <div class="issue-right">
          ${renderDiffStat(pr.additions, pr.deletions)}
          ${commentCount > 0 ? `
            <a class="pr-comment-link" href="${esc(prHref)}" title="${commentCount} comments">
              ${icon('comment', 14)}
              <span>${commentCount}</span>
            </a>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderBody() {
    const bodyMount = el.querySelector('#pr-page-body');
    if (!bodyMount) return;

    const counts = getCounts();
    const filtered = getFilteredPulls();

    bodyMount.innerHTML = `
      <div class="pr-page-wrap">
        <div class="pr-action-bar">
          <div class="pr-search-wrap">
            <span class="pr-search-icon">${icon('search', 16)}</span>
            <input
              type="search"
              class="input pr-search-input"
              id="pr-search-input"
              value="${esc(state.query)}"
              placeholder="Filter pull requests by title, branch, or author..."
              aria-label="Filter pull requests"
            />
          </div>
          <button type="button" class="btn btn-primary" id="pr-new-btn" aria-expanded="${state.showNewForm}">
            ${icon('pr', 16)}
            <span>New pull request</span>
          </button>
        </div>

        ${renderNewFormHtml()}

        <div class="gh-card">
          <div class="pr-list-header">
            <div class="pr-filter-tabs" role="tablist" aria-label="Pull request state filter">
              <button
                type="button"
                role="tab"
                class="pr-filter-tab ${state.tab === 'open' ? 'is-active' : ''}"
                data-pr-tab="open"
                aria-selected="${state.tab === 'open'}"
              >
                <span class="pr-state-open">${icon('pr', 15)}</span>
                <span>Open</span>
                <span class="pr-filter-count">${counts.open}</span>
              </button>
              <button
                type="button"
                role="tab"
                class="pr-filter-tab ${state.tab === 'closed' ? 'is-active' : ''}"
                data-pr-tab="closed"
                aria-selected="${state.tab === 'closed'}"
              >
                <span class="pr-state-closed">${icon('x', 15)}</span>
                <span>Closed</span>
                <span class="pr-filter-count">${counts.closed}</span>
              </button>
              <button
                type="button"
                role="tab"
                class="pr-filter-tab ${state.tab === 'merged' ? 'is-active' : ''}"
                data-pr-tab="merged"
                aria-selected="${state.tab === 'merged'}"
              >
                <span class="pr-state-merged">${icon('check', 15)}</span>
                <span>Merged</span>
                <span class="pr-filter-count">${counts.merged}</span>
              </button>
            </div>
            <span class="text-small text-muted">${filtered.length} ${filtered.length === 1 ? 'pull request' : 'pull requests'}</span>
          </div>

          <div id="pr-list-rows">
            ${filtered.length > 0
              ? filtered.map(renderPullRow).join('')
              : `<div style="padding:16px;">${emptyState(
                  `No ${state.tab} pull requests`,
                  state.query.trim()
                    ? `No ${state.tab} pull requests matched "${state.query.trim()}".`
                    : `There are currently no ${state.tab} pull requests in ${repoOwner}/${repoName}.`,
                  state.tab === 'open' && !state.showNewForm
                    ? `<button type="button" class="btn btn-primary btn-sm" id="pr-empty-new-btn">New pull request</button>`
                    : ''
                )}</div>`
            }
          </div>
        </div>
      </div>
    `;

    bindEvents(bodyMount);
  }

  function bindEvents(root) {
    const searchInput = root.querySelector('#pr-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const cursorPos = e.target.selectionStart;
        state.query = e.target.value;
        renderBody();
        const nextInput = el.querySelector('#pr-search-input');
        if (nextInput) {
          nextInput.focus();
          if (typeof cursorPos === 'number') {
            nextInput.setSelectionRange(cursorPos, cursorPos);
          }
        }
      });
    }

    const toggleForm = (open) => {
      state.showNewForm = open;
      state.formError = '';
      renderBody();
      if (open) {
        el.querySelector('#pr-title-input')?.focus();
      }
    };

    root.querySelector('#pr-new-btn')?.addEventListener('click', () => {
      toggleForm(!state.showNewForm);
    });
    root.querySelector('#pr-empty-new-btn')?.addEventListener('click', () => {
      toggleForm(true);
    });
    root.querySelector('#pr-close-modal-btn')?.addEventListener('click', () => {
      toggleForm(false);
    });
    root.querySelector('#pr-cancel-form-btn')?.addEventListener('click', () => {
      toggleForm(false);
    });

    root.querySelectorAll('[data-pr-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-pr-tab');
        if (nextTab && nextTab !== state.tab) {
          state.tab = nextTab;
          renderBody();
        }
      });
    });

    const form = root.querySelector('#pr-create-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (state.submitting) return;

        const base = form.querySelector('#pr-base-select')?.value?.trim() || 'main';
        const head = form.querySelector('#pr-head-input')?.value?.trim() || '';
        const title = form.querySelector('#pr-title-input')?.value?.trim() || '';
        const body = form.querySelector('#pr-body-input')?.value || '';
        const filePath = form.querySelector('#pr-file-input')?.value?.trim() || '';
        const filePatch = form.querySelector('#pr-patch-input')?.value || '';

        if (!title) {
          state.formError = 'Pull request title is required.';
          renderBody();
          return;
        }
        if (!head) {
          state.formError = 'Compare branch is required.';
          renderBody();
          return;
        }

        const filesChanged = filePath
          ? [{ path: filePath, patch: filePatch }]
          : [];

        state.submitting = true;
        state.formError = '';
        const submitBtn = form.querySelector('#pr-submit-btn');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Creating...';
        }

        try {
          const created = await api(`${repoApiBase}/pulls`, {
            method: 'POST',
            body: { title, body, head, base, filesChanged }
          });
          state.pulls = [created, ...state.pulls.filter((p) => p.id !== created.id)];
          state.showNewForm = false;
          state.tab = 'open';
          state.submitting = false;
          renderHeaderMount();
          renderBody();
          toast(`Created pull request #${created.number}`, 'success');
        } catch (err) {
          state.submitting = false;
          state.formError = err?.message || 'Failed to create pull request';
          renderBody();
          toast(state.formError, 'error');
        }
      });
    }
  }

  el.innerHTML = `
    <div id="pr-repo-header"></div>
    <div class="gh-container" id="pr-page-body"></div>
  `;

  renderHeaderMount();
  renderBody();
}
