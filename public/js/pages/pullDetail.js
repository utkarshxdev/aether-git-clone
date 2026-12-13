import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast, emptyState } from '../ui/toast.js';
import { renderMarkdown } from '../ui/markdown.js';
import { renderDiff } from '../ui/diffViewer.js';

const STYLE_ID = 'gh-pull-detail-styles';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .pr-detail-wrap {
      padding-top: 20px;
      padding-bottom: 48px;
    }
    .pr-back-row {
      margin-bottom: 12px;
    }
    .pr-back-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: #8b949e;
      text-decoration: none;
    }
    .pr-back-link:hover {
      color: #58a6ff;
      text-decoration: underline;
    }
    .pr-header {
      padding-bottom: 16px;
      border-bottom: 1px solid #30363d;
      margin-bottom: 16px;
    }
    .pr-title-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 10px;
    }
    .pr-title-heading {
      font-size: 26px;
      font-weight: 600;
      line-height: 1.25;
      color: #e6edf3;
      margin: 0;
      word-break: break-word;
    }
    .pr-title-num {
      font-weight: 400;
      color: #8b949e;
      margin-left: 6px;
    }
    .pr-title-edit-form {
      display: flex;
      align-items: center;
      gap: 8px;
      flex: 1;
      min-width: 260px;
    }
    .pr-meta-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px 16px;
    }
    .pr-meta-left {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-size: 14px;
      color: #8b949e;
    }
    .pr-meta-left strong {
      color: #e6edf3;
      font-weight: 600;
    }
    .pr-branch-pill {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 1px 7px;
      border-radius: 6px;
      background-color: rgba(56, 139, 253, 0.15);
      color: #58a6ff;
      font-family: var(--font-mono, ui-monospace, monospace);
      font-size: 12px;
      line-height: 18px;
    }
    .pr-diffstat-summary {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-mono, ui-monospace, monospace);
      font-size: 12px;
      font-weight: 600;
    }
    .pr-diffstat-add {
      color: #3fb950;
    }
    .pr-diffstat-del {
      color: #f85149;
    }
    .pr-tabs {
      margin-bottom: 20px;
    }
    .pr-tab-counter {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 999px;
      background-color: rgba(110, 118, 129, 0.3);
      color: #e6edf3;
      font-size: 12px;
      font-weight: 500;
    }
    .pr-avatar-fallback {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      border: 1px solid #30363d;
      background-color: #161b22;
      color: #e6edf3;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      font-weight: 600;
      text-transform: uppercase;
      flex-shrink: 0;
    }
    .pr-merge-card {
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      overflow: hidden;
      margin-top: 16px;
      margin-bottom: 16px;
    }
    .pr-merge-card.is-open {
      border-color: rgba(46, 160, 67, 0.5);
    }
    .pr-merge-card.is-merged {
      border-color: rgba(163, 113, 247, 0.5);
    }
    .pr-merge-status {
      display: flex;
      align-items: flex-start;
      gap: 12px;
      padding: 16px;
      background-color: #0d1117;
      border-bottom: 1px solid #30363d;
    }
    .pr-merge-icon {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .pr-merge-icon.is-open {
      background-color: rgba(35, 134, 54, 0.2);
      color: #3fb950;
    }
    .pr-merge-icon.is-merged {
      background-color: rgba(137, 87, 229, 0.22);
      color: #a371f7;
    }
    .pr-merge-icon.is-closed {
      background-color: rgba(248, 81, 73, 0.18);
      color: #f85149;
    }
    .pr-merge-title {
      font-size: 14px;
      font-weight: 600;
      color: #e6edf3;
      margin: 0 0 2px;
    }
    .pr-merge-sub {
      font-size: 13px;
      color: #8b949e;
      margin: 0;
    }
    .pr-merge-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
      padding: 14px 16px;
      background-color: #161b22;
    }
    .pr-merge-btn-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
    }
    .pr-composer {
      display: flex;
      align-items: flex-start;
      gap: 16px;
      margin-top: 16px;
    }
    .pr-composer-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
    }
    .pr-composer-tab {
      background: transparent;
      border: 1px solid transparent;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 13px;
      font-weight: 500;
      color: #8b949e;
      cursor: pointer;
    }
    .pr-composer-tab.is-active {
      background-color: #0d1117;
      border-color: #30363d;
      color: #e6edf3;
    }
    .pr-composer-body {
      padding: 12px 16px 14px;
      background-color: #0d1117;
      border-bottom-left-radius: 6px;
      border-bottom-right-radius: 6px;
    }
    .pr-composer-footer {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }
    .pr-composer-preview {
      min-height: 96px;
      padding: 10px 12px;
      border: 1px solid #30363d;
      border-radius: 6px;
      background-color: #0d1117;
    }
    .pr-sidebar-section {
      padding-bottom: 16px;
      border-bottom: 1px solid #30363d;
    }
    .pr-sidebar-section:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }
    .pr-sidebar-heading {
      font-size: 12px;
      font-weight: 600;
      color: #8b949e;
      margin: 0 0 8px;
    }
    .pr-sidebar-value {
      font-size: 13px;
      color: #e6edf3;
    }
    .pr-participant-list {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .pr-participant-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 8px;
      border-radius: 999px;
      background-color: #161b22;
      border: 1px solid #30363d;
      font-size: 12px;
      color: #e6edf3;
      text-decoration: none;
    }
    .pr-participant-chip:hover {
      border-color: #58a6ff;
      color: #58a6ff;
      text-decoration: none;
    }
    .pr-sha-badge {
      display: inline-block;
      padding: 1px 6px;
      border-radius: 4px;
      background-color: #161b22;
      border: 1px solid #30363d;
      font-family: var(--font-mono, ui-monospace, monospace);
      font-size: 12px;
      color: #e6edf3;
    }
    @media (max-width: 768px) {
      .pr-title-heading {
        font-size: 20px;
      }
      .pr-composer {
        gap: 10px;
      }
      .pr-avatar-fallback {
        width: 32px;
        height: 32px;
        font-size: 12px;
      }
    }
  `;
  document.head.appendChild(style);
}

function renderAvatar(username) {
  const name = String(username || 'user').trim();
  const initial = (name[0] || 'U').toUpperCase();
  return `<div class="pr-avatar-fallback" title="${esc(name)}" aria-hidden="true">${esc(initial)}</div>`;
}

function renderStateBadge(state) {
  if (state === 'merged') {
    return `<span class="state-merged">${icon('pr', 14)}<span>Merged</span></span>`;
  }
  if (state === 'closed') {
    return `<span class="state-closed state-danger">${icon('x', 14)}<span>Closed</span></span>`;
  }
  return `<span class="state-open">${icon('pr', 14)}<span>Open</span></span>`;
}

function computeDiffCounts(pr) {
  const files = Array.isArray(pr?.filesChanged) ? pr.filesChanged : [];
  let adds = Number.isFinite(pr?.additions) ? pr.additions : 0;
  let dels = Number.isFinite(pr?.deletions) ? pr.deletions : 0;
  if (!Number.isFinite(pr?.additions) && !Number.isFinite(pr?.deletions) && files.length > 0) {
    for (const f of files) {
      if (typeof f?.patch !== 'string') continue;
      for (const line of f.patch.split('\n')) {
        if (line.startsWith('+') && !line.startsWith('+++')) adds += 1;
        else if (line.startsWith('-') && !line.startsWith('---')) dels += 1;
      }
    }
  }
  return { adds, dels, fileCount: files.length };
}

function renderCommentCard(entry, prAuthor, isDescription = false) {
  const author = entry.author || 'unknown';
  const isAuthor = author === prAuthor;
  const created = timeAgo(entry.createdAt);
  const bodyMd = entry.body && String(entry.body).trim()
    ? entry.body
    : (isDescription ? '_No description provided._' : '');

  return `
    <div class="timeline-item">
      ${renderAvatar(author)}
      <div class="comment-box${isAuthor ? ' is-author' : ''}">
        <div class="comment-header">
          <div class="comment-header-left">
            <a href="#/${encodeURIComponent(author)}" class="comment-author">${esc(author)}</a>
            <span>commented ${esc(created)}</span>
          </div>
          <div class="comment-header-actions">
            ${isAuthor ? '<span class="comment-role-badge">Author</span>' : ''}
          </div>
        </div>
        <div class="comment-body">
          ${renderMarkdown(bodyMd)}
        </div>
      </div>
    </div>
  `;
}

function renderMergePanel(pr, owner, repo, mergeDraftMsg) {
  if (pr.state === 'merged') {
    const mergedBy = pr.mergedBy || pr.author || 'utkarsh';
    const sha = pr.mergeCommitSha || '';
    return `
      <div class="pr-merge-card is-merged">
        <div class="pr-merge-status">
          <span class="pr-merge-icon is-merged">${icon('pr', 16)}</span>
          <div style="flex:1;min-width:0;">
            <p class="pr-merge-title">Pull request successfully merged and closed</p>
            <p class="pr-merge-sub">
              <strong>${esc(mergedBy)}</strong> merged into <code>${esc(pr.base || 'main')}</code>
              ${sha ? `with commit <span class="pr-sha-badge">${esc(sha)}</span>` : ''}
              ${pr.mergedAt ? ` · ${esc(timeAgo(pr.mergedAt))}` : ''}
            </p>
          </div>
          <a href="#/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/commits" class="btn btn-sm">View commits</a>
        </div>
      </div>
    `;
  }

  if (pr.state === 'closed') {
    return `
      <div class="pr-merge-card">
        <div class="pr-merge-status">
          <span class="pr-merge-icon is-closed">${icon('x', 16)}</span>
          <div style="flex:1;min-width:0;">
            <p class="pr-merge-title">This pull request is closed</p>
            <p class="pr-merge-sub">You can reopen this pull request if you want to continue work or merge it.</p>
          </div>
          <button type="button" class="btn btn-sm" data-action="reopen-pr">Reopen pull request</button>
        </div>
      </div>
    `;
  }

  const defaultMergeMsg = mergeDraftMsg ?? `Merge pull request #${pr.number} from ${pr.author || owner}/${pr.head || 'patch-1'}`;
  return `
    <div class="pr-merge-card is-open">
      <div class="pr-merge-status">
        <span class="pr-merge-icon is-open">${icon('check', 16)}</span>
        <div>
          <p class="pr-merge-title">This branch has no conflicts with the base branch</p>
          <p class="pr-merge-sub">Merging can be performed automatically into <code>${esc(pr.base || 'main')}</code>.</p>
        </div>
      </div>
      <div class="pr-merge-actions">
        <input
          type="text"
          id="pr-merge-message"
          class="input"
          value="${esc(defaultMergeMsg)}"
          placeholder="Merge commit message"
          aria-label="Merge commit message"
        />
        <div class="pr-merge-btn-row">
          <select class="select" id="pr-merge-method" aria-label="Merge method">
            <option value="merge">Create a merge commit</option>
            <option value="squash">Squash and merge</option>
            <option value="rebase">Rebase and merge</option>
          </select>
          <a class="btn btn-sm" href="${esc(`/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(pr.repo?.split('/')[1] || '')}/pulls/${pr.number}/patch`)}" target="_blank" rel="noopener">.patch</a>
          <button type="button" class="btn btn-primary" id="pr-merge-btn" data-action="merge-pr">
            ${icon('pr', 16)}
            <span>Merge pull request</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export async function renderPullDetail(el, owner, repo, num) {
  if (!el) return;
  ensureStyles();

  el.innerHTML = `
    <div class="gh-container pr-detail-wrap">
      <div class="gh-card" style="padding:24px;">
        <p class="text-muted">Loading pull request #${esc(num)}...</p>
      </div>
    </div>
  `;

  const encodedOwner = encodeURIComponent(owner);
  const encodedRepo = encodeURIComponent(repo);
  const encodedNum = encodeURIComponent(num);
  const repoBase = `/api/repos/${encodedOwner}/${encodedRepo}`;
  const prBase = `${repoBase}/pulls/${encodedNum}`;

  let repoData;
  let pr;
  let currentUser;

  try {
    [repoData, pr, currentUser] = await Promise.all([
      api(repoBase),
      api(prBase),
      api('/api/me').catch(() => ({ login: 'utkarsh' }))
    ]);
  } catch (err) {
    el.innerHTML = `
      <div class="gh-container pr-detail-wrap">
        ${emptyState(
          'Pull request not found',
          err?.message || `Could not load pull request #${num}.`,
          `<a class="btn" href="#/${encodedOwner}/${encodedRepo}/pulls">Back to pull requests</a>`
        )}
      </div>
    `;
    return;
  }

  let activeTab = 'conversation';
  let composerMode = 'write';
  let commentDraft = '';
  let mergeMsgDraft = `Merge pull request #${pr.number} from ${pr.author || owner}/${pr.head || 'patch-1'}`;
  let editingTitle = false;

  const actorLogin = currentUser?.login || currentUser?.username || 'utkarsh';

  function render() {
    const comments = Array.isArray(pr.comments) ? pr.comments : [];
    const filesChanged = Array.isArray(pr.filesChanged) ? pr.filesChanged : [];
    const { adds, dels, fileCount } = computeDiffCounts(pr);

    const participants = Array.from(
      new Set([pr.author, pr.mergedBy, ...comments.map((c) => c.author)].filter(Boolean))
    );

    let tabBodyHtml = '';
    if (activeTab === 'files') {
      tabBodyHtml = `
        <div class="pr-files-panel">
          ${pr.state === 'open' ? `
            <form id="pr-review-form" class="gh-card mb-3">
              <div class="gh-card-header flex items-center justify-between">
                <strong>Review changes</strong>
                <a class="text-small" href="${esc(prBase)}/patch" target="_blank" rel="noopener">View raw .diff</a>
              </div>
              <div class="gh-card-body">
                <textarea class="textarea w-full mb-2" id="pr-review-body" rows="2" placeholder="Leave a review summary..."></textarea>
                <div class="flex items-center gap-3" style="flex-wrap:wrap">
                  <label class="text-small"><input type="radio" name="pr-rev-state" value="COMMENTED" checked /> Comment</label>
                  <label class="text-small" style="color:#3fb950"><input type="radio" name="pr-rev-state" value="APPROVED" /> Approve</label>
                  <label class="text-small" style="color:#f85149"><input type="radio" name="pr-rev-state" value="CHANGES_REQUESTED" /> Request changes</label>
                  <button type="submit" class="btn btn-primary btn-sm" style="margin-left:auto">Submit review</button>
                </div>
              </div>
            </form>
          ` : ''}
          ${renderDiff(filesChanged)}
        </div>
      `;
    } else {
      const reviews = Array.isArray(pr.reviews) ? pr.reviews : [];
      const reviewItems = reviews.map(r => {
        const badgeColor = r.state === 'APPROVED' ? '#238636' : r.state === 'CHANGES_REQUESTED' ? '#da3633' : '#30363d';
        const label = r.state === 'APPROVED' ? 'approved these changes' : r.state === 'CHANGES_REQUESTED' ? 'requested changes' : 'reviewed';
        return `
          <div class="timeline-item timeline-item--event">
            <span class="timeline-badge" style="background:${badgeColor};color:#ffffff;border-color:#0d1117;">${icon(r.state === 'APPROVED' ? 'check' : 'comment', 14)}</span>
            <div style="flex:1">
              <a href="#/${encodeURIComponent(r.author || '')}"><strong>@${esc(r.author || 'reviewer')}</strong></a> ${label} <span>${esc(timeAgo(r.createdAt))}</span>
              ${r.body ? `<div class="comment-box mt-2"><div class="comment-body">${renderMarkdown(r.body)}</div></div>` : ''}
            </div>
          </div>
        `;
      });
      const timelineItems = [
        renderCommentCard(
          { author: pr.author, body: pr.body, createdAt: pr.createdAt },
          pr.author,
          true
        ),
        ...comments.map((c) => renderCommentCard(c, pr.author, false)),
        ...reviewItems
      ];

      if (pr.state === 'merged') {
        timelineItems.push(`
          <div class="timeline-item timeline-item--event">
            <span class="timeline-badge" style="background:#8957e5;color:#ffffff;border-color:#0d1117;">${icon('pr', 14)}</span>
            <div>
              <a href="#/${encodeURIComponent(pr.mergedBy || pr.author || '')}">${esc(pr.mergedBy || pr.author || 'utkarsh')}</a>
              merged commit
              ${pr.mergeCommitSha ? `<span class="pr-sha-badge">${esc(pr.mergeCommitSha)}</span>` : ''}
              into <code>${esc(pr.base || 'main')}</code>
              <span>${esc(timeAgo(pr.mergedAt || pr.updatedAt))}</span>
            </div>
          </div>
        `);
      } else if (pr.state === 'closed') {
        timelineItems.push(`
          <div class="timeline-item timeline-item--event">
            <span class="timeline-badge" style="background:#da3633;color:#ffffff;border-color:#0d1117;">${icon('x', 14)}</span>
            <div>
              Closed this pull request <span>${esc(timeAgo(pr.updatedAt))}</span>
            </div>
          </div>
        `);
      }

      const composerContent = composerMode === 'preview'
        ? `<div class="pr-composer-preview">${
            commentDraft.trim()
              ? renderMarkdown(commentDraft)
              : '<span class="text-muted text-small">Nothing to preview</span>'
          }</div>`
        : `<textarea
            id="pr-comment-input"
            class="textarea"
            rows="4"
            placeholder="Leave a comment"
            aria-label="Leave a comment"
          >${esc(commentDraft)}</textarea>`;

      const stateActionBtn = pr.state === 'open'
        ? `<button type="button" class="btn btn-danger" data-action="close-pr">Close pull request</button>`
        : pr.state === 'closed'
          ? `<button type="button" class="btn" data-action="reopen-pr">Reopen pull request</button>`
          : '';

      tabBodyHtml = `
        <div class="gh-two-col">
          <div class="gh-two-col-main">
            <div class="timeline">
              ${timelineItems.join('')}
            </div>

            ${renderMergePanel(pr, owner, repo, mergeMsgDraft)}

            <form id="pr-comment-form" class="pr-composer">
              ${renderAvatar(actorLogin)}
              <div class="comment-box" style="flex:1;">
                <div class="comment-header">
                  <div class="pr-composer-tabs" role="tablist">
                    <button
                      type="button"
                      class="pr-composer-tab ${composerMode === 'write' ? 'is-active' : ''}"
                      data-composer-mode="write"
                      role="tab"
                      aria-selected="${composerMode === 'write'}"
                    >Write</button>
                    <button
                      type="button"
                      class="pr-composer-tab ${composerMode === 'preview' ? 'is-active' : ''}"
                      data-composer-mode="preview"
                      role="tab"
                      aria-selected="${composerMode === 'preview'}"
                    >Preview</button>
                  </div>
                  <span class="text-small text-muted">Markdown supported</span>
                </div>
                <div class="pr-composer-body">
                  ${composerContent}
                  <div class="pr-composer-footer">
                    ${stateActionBtn}
                    <button type="submit" class="btn btn-primary" id="pr-comment-submit">Comment</button>
                  </div>
                </div>
              </div>
            </form>
          </div>

          <aside class="gh-two-col-aside gh-card" style="padding:16px;">
            <div class="pr-sidebar-section">
              <h3 class="pr-sidebar-heading">Branches</h3>
              <div class="pr-sidebar-value">
                <span class="pr-branch-pill">${esc(pr.head || 'patch-1')}</span>
                <span class="text-muted"> &rarr; </span>
                <span class="pr-branch-pill">${esc(pr.base || 'main')}</span>
              </div>
            </div>
            <div class="pr-sidebar-section">
              <h3 class="pr-sidebar-heading">Changes</h3>
              <div class="pr-sidebar-value pr-diffstat-summary">
                <span class="pr-diffstat-add">+${adds}</span>
                <span class="pr-diffstat-del">-${dels}</span>
                <span class="text-muted" style="font-weight:400;">(${fileCount} ${fileCount === 1 ? 'file' : 'files'})</span>
              </div>
            </div>
            <div class="pr-sidebar-section">
              <h3 class="pr-sidebar-heading">Author</h3>
              <div class="pr-sidebar-value">
                <a href="#/${encodeURIComponent(pr.author || '')}">${esc(pr.author || 'unknown')}</a>
              </div>
            </div>
            <div class="pr-sidebar-section">
              <h3 class="pr-sidebar-heading">Participants (${participants.length})</h3>
              <div class="pr-participant-list">
                ${participants.map((p) => `
                  <a href="#/${encodeURIComponent(p)}" class="pr-participant-chip">
                    <span>${esc(p)}</span>
                  </a>
                `).join('')}
              </div>
            </div>
          </aside>
        </div>
      `;
    }

    const titleSection = editingTitle
      ? `
        <form id="pr-title-edit-form" class="pr-title-edit-form">
          <input type="text" id="pr-title-edit-input" class="input" value="${esc(pr.title)}" aria-label="Pull request title" />
          <button type="submit" class="btn btn-primary btn-sm">Save</button>
          <button type="button" class="btn btn-sm" id="pr-title-edit-cancel">Cancel</button>
        </form>
      `
      : `
        <h1 class="pr-title-heading">
          ${esc(pr.title)}<span class="pr-title-num">#${esc(pr.number)}</span>
        </h1>
        <button type="button" class="btn btn-sm" id="pr-title-edit-btn">Edit</button>
      `;

    const actionSummary = pr.state === 'merged'
      ? `<strong>${esc(pr.mergedBy || pr.author || 'utkarsh')}</strong> merged into <span class="pr-branch-pill">${esc(pr.base || 'main')}</span> from <span class="pr-branch-pill">${esc(pr.head || 'patch-1')}</span> · ${esc(timeAgo(pr.mergedAt || pr.updatedAt))}`
      : `<strong>${esc(pr.author || 'unknown')}</strong> wants to merge into <span class="pr-branch-pill">${esc(pr.base || 'main')}</span> from <span class="pr-branch-pill">${esc(pr.head || 'patch-1')}</span> · opened ${esc(timeAgo(pr.createdAt))}`;

    el.innerHTML = `
      <div class="gh-repo-shell">
        <div id="pr-repo-header"></div>
        <div class="gh-container pr-detail-wrap">
          <div class="pr-back-row">
            <a class="pr-back-link" href="#/${encodedOwner}/${encodedRepo}/pulls">
              &larr; Back to pull requests
            </a>
          </div>

          <header class="pr-header">
            <div class="pr-title-row">
              ${titleSection}
            </div>
            <div class="pr-meta-row">
              <div class="pr-meta-left">
                ${renderStateBadge(pr.state)}
                <span>${actionSummary}</span>
              </div>
              <div class="pr-diffstat-summary">
                <span class="pr-diffstat-add">+${adds}</span>
                <span class="pr-diffstat-del">-${dels}</span>
                <span class="text-muted" style="font-weight:400;">${fileCount} ${fileCount === 1 ? 'file' : 'files'} changed</span>
              </div>
            </div>
          </header>

          <nav class="tab-bar pr-tabs" role="tablist" aria-label="Pull request sections">
            <button
              type="button"
              class="tab-item ${activeTab === 'conversation' ? 'active' : ''}"
              data-pr-tab="conversation"
              role="tab"
              aria-selected="${activeTab === 'conversation'}"
            >
              ${icon('comment', 16)}
              <span>Conversation</span>
              <span class="pr-tab-counter">${comments.length}</span>
            </button>
            <button
              type="button"
              class="tab-item ${activeTab === 'files' ? 'active' : ''}"
              data-pr-tab="files"
              role="tab"
              aria-selected="${activeTab === 'files'}"
            >
              ${icon('code', 16)}
              <span>Files changed</span>
              <span class="pr-tab-counter">${fileCount}</span>
            </button>
          </nav>

          <section id="pr-tab-panel">
            ${tabBodyHtml}
          </section>
        </div>
      </div>
    `;

    renderRepoHeader(el.querySelector('#pr-repo-header'), repoData, 'pulls');
    bindEvents();
  }

  function bindEvents() {
    el.querySelectorAll('[data-pr-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-pr-tab');
        if (nextTab && nextTab !== activeTab) {
          activeTab = nextTab;
          render();
        }
      });
    });

    const editBtn = el.querySelector('#pr-title-edit-btn');
    if (editBtn) {
      editBtn.addEventListener('click', () => {
        editingTitle = true;
        render();
        el.querySelector('#pr-title-edit-input')?.focus();
      });
    }

    const cancelEditBtn = el.querySelector('#pr-title-edit-cancel');
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener('click', () => {
        editingTitle = false;
        render();
      });
    }

    const editForm = el.querySelector('#pr-title-edit-form');
    if (editForm) {
      editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const input = el.querySelector('#pr-title-edit-input');
        const nextTitle = input?.value?.trim() || '';
        if (!nextTitle) {
          toast('Pull request title cannot be empty', 'error');
          return;
        }
        try {
          pr = await api(prBase, {
            method: 'PATCH',
            body: { title: nextTitle }
          });
          editingTitle = false;
          toast('Pull request title updated', 'success');
          render();
        } catch (err) {
          toast(err?.message || 'Failed to update title', 'error');
        }
      });
    }

    const mergeMsgInput = el.querySelector('#pr-merge-message');
    if (mergeMsgInput) {
      mergeMsgInput.addEventListener('input', (e) => {
        mergeMsgDraft = e.target.value;
      });
    }

    const mergeBtn = el.querySelector('[data-action="merge-pr"]');
    if (mergeBtn) {
      mergeBtn.addEventListener('click', async () => {
        mergeBtn.disabled = true;
        const label = mergeBtn.querySelector('span');
        if (label) label.textContent = 'Merging...';
        try {
          const message = (el.querySelector('#pr-merge-message')?.value || mergeMsgDraft || '').trim();
          const method = el.querySelector('#pr-merge-method')?.value || 'merge';
          pr = await api(`${prBase}/merge`, {
            method: 'POST',
            body: { message, method }
          });
          toast(`Pull request #${pr.number} merged!`, 'success');
          render();
        } catch (err) {
          toast(err?.message || 'Failed to merge pull request', 'error');
          mergeBtn.disabled = false;
          if (label) label.textContent = 'Merge pull request';
        }
      });
    }

    el.querySelectorAll('[data-action="close-pr"], [data-action="reopen-pr"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const nextState = btn.getAttribute('data-action') === 'close-pr' ? 'closed' : 'open';
        btn.disabled = true;
        try {
          pr = await api(prBase, {
            method: 'PATCH',
            body: { state: nextState }
          });
          toast(nextState === 'closed' ? 'Pull request closed' : 'Pull request reopened', 'success');
          render();
        } catch (err) {
          toast(err?.message || 'Failed to update pull request state', 'error');
          btn.disabled = false;
        }
      });
    });

    el.querySelectorAll('[data-composer-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-composer-mode');
        if (mode && mode !== composerMode) {
          composerMode = mode;
          render();
        }
      });
    });

    const commentInput = el.querySelector('#pr-comment-input');
    if (commentInput) {
      commentInput.addEventListener('input', (e) => {
        commentDraft = e.target.value;
      });
    }

    const reviewForm = el.querySelector('#pr-review-form');
    if (reviewForm) {
      reviewForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const revState = reviewForm.querySelector('input[name="pr-rev-state"]:checked')?.value || 'COMMENTED';
        const revBody = reviewForm.querySelector('#pr-review-body')?.value.trim() || '';
        try {
          const created = await api(`${prBase}/reviews`, {
            method: 'POST',
            body: { state: revState, body: revBody }
          });
          if (!Array.isArray(pr.reviews)) pr.reviews = [];
          pr.reviews.push(created);
          activeTab = 'conversation';
          toast(`Submitted review (${revState.toLowerCase().replace('_', ' ')})`, 'success');
          render();
        } catch (err) {
          toast(err?.message || 'Failed to submit review', 'error');
        }
      });
    }

    const commentForm = el.querySelector('#pr-comment-form');
    if (commentForm) {
      commentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const body = commentDraft.trim();
        if (!body) {
          toast('Please enter a comment before submitting', 'warning');
          el.querySelector('#pr-comment-input')?.focus();
          return;
        }

        const submitBtn = el.querySelector('#pr-comment-submit');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Commenting...';
        }

        try {
          const created = await api(`${prBase}/comments`, {
            method: 'POST',
            body: { body }
          });
          if (!Array.isArray(pr.comments)) pr.comments = [];
          pr.comments.push(created);
          commentDraft = '';
          composerMode = 'write';
          toast('Comment posted', 'success');
          render();
        } catch (err) {
          toast(err?.message || 'Failed to post comment', 'error');
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Comment';
          }
        }
      });
    }
  }

  render();
}
