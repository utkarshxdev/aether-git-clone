import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast } from '../ui/toast.js';
import { renderMarkdown } from '../ui/markdown.js';

const STYLE_ID = 'gh-issue-detail-styles';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .issue-detail-container {
      padding-top: 24px;
      padding-bottom: 48px;
    }
    .issue-detail-nav {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }
    .issue-back-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: #8b949e;
      text-decoration: none;
    }
    .issue-back-link:hover {
      color: #58a6ff;
      text-decoration: underline;
    }
    .issue-detail-header {
      padding-bottom: 16px;
      margin-bottom: 16px;
      border-bottom: 1px solid #30363d;
    }
    .issue-detail-title-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .issue-detail-title {
      margin: 0;
      font-size: 28px;
      font-weight: 400;
      line-height: 1.25;
      color: #e6edf3;
      word-break: break-word;
      flex: 1 1 auto;
      min-width: 0;
    }
    .issue-detail-number {
      color: #8b949e;
      font-weight: 300;
      margin-left: 6px;
    }
    .issue-detail-title-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }
    .issue-detail-edit-form {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      flex-wrap: wrap;
    }
    .issue-detail-edit-form .input {
      flex: 1 1 280px;
      font-size: 18px;
      min-height: 36px;
    }
    .issue-detail-status-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 10px;
      font-size: 14px;
      color: #8b949e;
    }
    .issue-detail-status-row a {
      color: #e6edf3;
      font-weight: 600;
      text-decoration: none;
    }
    .issue-detail-status-row a:hover {
      color: #58a6ff;
      text-decoration: underline;
    }
    .issue-avatar-circle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 15px;
      font-weight: 600;
      color: #e6edf3;
      text-transform: uppercase;
      user-select: none;
      text-decoration: none;
    }
    .issue-avatar-circle:hover {
      border-color: #58a6ff;
      text-decoration: none;
    }
    .issue-empty-body {
      color: #8b949e;
      font-style: italic;
      margin: 0;
    }
    .issue-comment-form-box {
      flex: 1;
      min-width: 0;
      background-color: #0d1117;
      border: 1px solid #30363d;
      border-radius: 6px;
      overflow: hidden;
    }
    .issue-comment-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 8px 12px 0;
      background-color: #161b22;
      border-bottom: 1px solid #30363d;
    }
    .issue-comment-tab {
      padding: 6px 12px;
      margin-bottom: -1px;
      background: transparent;
      border: 1px solid transparent;
      border-bottom: none;
      border-radius: 6px 6px 0 0;
      color: #8b949e;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    .issue-comment-tab:hover {
      color: #e6edf3;
    }
    .issue-comment-tab.is-active {
      color: #e6edf3;
      background-color: #0d1117;
      border-color: #30363d;
    }
    .issue-comment-editor {
      padding: 12px;
      background-color: #0d1117;
    }
    .issue-comment-preview {
      min-height: 112px;
      padding: 12px 16px;
      background-color: #0d1117;
      border-bottom: 1px solid #21262d;
    }
    .issue-comment-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 10px 12px;
      background-color: #161b22;
      border-top: 1px solid #30363d;
    }
    .issue-comment-hint {
      font-size: 12px;
      color: #8b949e;
    }
    .issue-comment-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-left: auto;
      flex-wrap: wrap;
    }
    .issue-sidebar-section {
      padding-bottom: 16px;
      border-bottom: 1px solid #30363d;
    }
    .issue-sidebar-section:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }
    .issue-sidebar-heading {
      margin: 0 0 8px;
      font-size: 12px;
      font-weight: 600;
      color: #8b949e;
    }
    .issue-labels-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .issue-participants-wrap {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .issue-participant-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 2px 8px 2px 2px;
      border: 1px solid #30363d;
      border-radius: 999px;
      background-color: #161b22;
      color: #e6edf3;
      font-size: 12px;
      text-decoration: none;
    }
    .issue-participant-chip:hover {
      border-color: #58a6ff;
      color: #58a6ff;
      text-decoration: none;
    }
    .issue-state-reopen-icon {
      color: #3fb950;
      display: inline-flex;
    }
    .issue-state-close-icon {
      color: #f85149;
      display: inline-flex;
    }
    .btn-danger:hover .issue-state-close-icon {
      color: #ffffff;
    }
    @media (max-width: 768px) {
      .issue-detail-title {
        font-size: 22px;
      }
      .issue-comment-hint {
        display: none;
      }
    }
  `;
  document.head.appendChild(style);
}

function safeColor(color) {
  const val = String(color || '').trim();
  return /^#[0-9a-fA-F]{3,8}$/.test(val) ? val : '#58a6ff';
}

function renderLabelPill(label) {
  const name = label?.name || String(label || '');
  const color = safeColor(label?.color);
  return `<span class="label-pill" style="color:${color};border-color:${color}66;background-color:${color}1f;">${esc(name)}</span>`;
}

function renderAvatar(author) {
  const name = String(author || 'user').trim() || 'user';
  const initial = name.slice(0, 1).toUpperCase();
  return `
    <a
      href="#/${encodeURIComponent(name)}"
      class="timeline-avatar issue-avatar-circle"
      title="${esc(name)}"
      aria-label="${esc(name)}"
    >${esc(initial)}</a>
  `;
}

function renderStateBadge(state) {
  const isClosed = String(state || 'open').toLowerCase() === 'closed';
  if (isClosed) {
    return `
      <span class="state-closed state-danger" data-issue-state="closed">
        ${icon('check', 14)}
        <span>Closed</span>
      </span>
    `;
  }
  return `
    <span class="state-open" data-issue-state="open">
      ${icon('issue', 14)}
      <span>Open</span>
    </span>
  `;
}

function renderCommentItem(entry, { isIssueBody, issueAuthor, repoOwner }) {
  const author = entry.author || 'unknown';
  const isAuthor = author === issueAuthor;
  const isRepoOwner = author === repoOwner;
  const roleLabel = isRepoOwner ? 'Owner' : (isAuthor ? 'Author' : '');
  const bodyHtml = entry.body && String(entry.body).trim()
    ? renderMarkdown(entry.body)
    : '<p class="issue-empty-body">No description provided.</p>';

  return `
    <article class="timeline-item" ${isIssueBody ? 'data-role="issue-body"' : `data-comment-id="${esc(entry.id || '')}"`}>
      ${renderAvatar(author)}
      <div class="comment-box ${isAuthor ? 'is-author' : ''}">
        <div class="comment-header">
          <div class="comment-header-left">
            <a href="#/${encodeURIComponent(author)}" class="comment-author">${esc(author)}</a>
            <span>commented ${esc(timeAgo(entry.createdAt))}</span>
          </div>
          <div class="comment-header-actions">
            ${roleLabel ? `<span class="comment-role-badge">${esc(roleLabel)}</span>` : ''}
          </div>
        </div>
        <div class="comment-body">
          ${bodyHtml}
        </div>
      </div>
    </article>
  `;
}

export async function renderIssueDetail(el, owner, repo, num) {
  if (!el) return;
  ensureStyles();

  const decodedOwner = decodeURIComponent(String(owner || ''));
  const decodedRepo = decodeURIComponent(String(repo || ''));
  const issueNum = decodeURIComponent(String(num || ''));

  el.innerHTML = `
    <div class="gh-repo-shell">
      <div id="issue-repo-header"></div>
      <div class="gh-container issue-detail-container">
        <div class="gh-card" style="padding:24px;color:#8b949e;">Loading issue #${esc(issueNum)}...</div>
      </div>
    </div>
  `;

  const repoPath = `/api/repos/${encodeURIComponent(decodedOwner)}/${encodeURIComponent(decodedRepo)}`;
  const issuePath = `${repoPath}/issues/${encodeURIComponent(issueNum)}`;

  let repoData;
  let issueData;
  let currentUser;

  try {
    const [r, iss, me] = await Promise.all([
      api(repoPath),
      api(issuePath),
      api('/api/me').catch(() => ({ login: decodedOwner || 'utkarsh' }))
    ]);
    repoData = r;
    issueData = iss;
    currentUser = me;
  } catch (err) {
    const msg = err?.message || 'Unable to load issue.';
    toast(msg, 'error');
    const issuesHref = `#/${encodeURIComponent(decodedOwner)}/${encodeURIComponent(decodedRepo)}/issues`;
    el.innerHTML = `
      <div class="gh-repo-shell">
        <div class="gh-container issue-detail-container">
          <div class="gh-card" style="padding:24px;">
            <h2 style="margin:0 0 8px;font-size:18px;color:#e6edf3;">Issue not found</h2>
            <p class="text-muted" style="margin:0 0 16px;">${esc(msg)}</p>
            <a href="${issuesHref}" class="btn">Back to issues</a>
          </div>
        </div>
      </div>
    `;
    return;
  }

  let issue = issueData;
  let draftComment = '';
  let activeEditorTab = 'write';
  let editingTitle = false;
  let busy = false;

  const canonicalOwner = repoData.owner || decodedOwner;
  const canonicalRepo = repoData.name || decodedRepo;
  const issuesListHref = `#/${encodeURIComponent(canonicalOwner)}/${encodeURIComponent(canonicalRepo)}/issues`;
  const newIssueHref = `${issuesListHref}/new`;
  const meLogin = currentUser?.login || 'utkarsh';

  function render() {
    const comments = Array.isArray(issue.comments) ? issue.comments : [];
    const labels = Array.isArray(issue.labels) ? issue.labels : [];
    const isClosed = String(issue.state || 'open').toLowerCase() === 'closed';
    const commentCountLabel = `${comments.length} ${comments.length === 1 ? 'comment' : 'comments'}`;

    const participantSet = new Set();
    if (issue.author) participantSet.add(issue.author);
    for (const c of comments) {
      if (c?.author) participantSet.add(c.author);
    }
    const participants = Array.from(participantSet);

    el.innerHTML = `
      <div class="gh-repo-shell">
        <div id="issue-repo-header"></div>
        <div class="gh-container issue-detail-container">
          <div class="issue-detail-nav">
            <a href="${issuesListHref}" class="issue-back-link">&larr; Back to issues</a>
            <a href="${newIssueHref}" class="btn btn-sm btn-primary">New issue</a>
          </div>

          <header class="issue-detail-header">
            <div class="issue-detail-title-row">
              ${editingTitle ? `
                <form class="issue-detail-edit-form" id="issue-title-edit-form">
                  <input
                    type="text"
                    class="input"
                    id="issue-title-edit-input"
                    value="${esc(issue.title)}"
                    aria-label="Issue title"
                    required
                  />
                  <button type="submit" class="btn btn-sm btn-primary" ${busy ? 'disabled' : ''}>Save</button>
                  <button type="button" class="btn btn-sm" id="issue-title-cancel-btn" ${busy ? 'disabled' : ''}>Cancel</button>
                </form>
              ` : `
                <h1 class="issue-detail-title">
                  <span>${esc(issue.title)}</span>
                  <span class="issue-detail-number">#${esc(String(issue.number))}</span>
                </h1>
                <div class="issue-detail-title-actions">
                  <button type="button" class="btn btn-sm" id="issue-title-edit-btn">
                    ${icon('edit', 14)}
                    <span>Edit</span>
                  </button>
                </div>
              `}
            </div>
            <div class="issue-detail-status-row">
              ${renderStateBadge(issue.state)}
              <span>
                <a href="#/${encodeURIComponent(issue.author || 'unknown')}">${esc(issue.author || 'unknown')}</a>
                opened this issue ${esc(timeAgo(issue.createdAt))} &middot; ${esc(commentCountLabel)}
              </span>
            </div>
          </header>

          <div class="gh-two-col">
            <div class="gh-two-col-main">
              <div class="timeline" id="issue-timeline">
                ${renderCommentItem(
                  { id: issue.id, author: issue.author, body: issue.body, createdAt: issue.createdAt },
                  { isIssueBody: true, issueAuthor: issue.author, repoOwner: canonicalOwner }
                )}
                ${comments.map((c) => renderCommentItem(c, {
                  isIssueBody: false,
                  issueAuthor: issue.author,
                  repoOwner: canonicalOwner
                })).join('')}
              </div>

              <div class="timeline-item" style="margin-top:8px;">
                ${renderAvatar(meLogin)}
                <form class="issue-comment-form-box" id="issue-add-comment-form">
                  <div class="issue-comment-tabs" role="tablist" aria-label="Comment editor mode">
                    <button
                      type="button"
                      role="tab"
                      aria-selected="${activeEditorTab === 'write'}"
                      class="issue-comment-tab ${activeEditorTab === 'write' ? 'is-active' : ''}"
                      data-editor-tab="write"
                    >Write</button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected="${activeEditorTab === 'preview'}"
                      class="issue-comment-tab ${activeEditorTab === 'preview' ? 'is-active' : ''}"
                      data-editor-tab="preview"
                    >Preview</button>
                  </div>

                  ${activeEditorTab === 'write' ? `
                    <div class="issue-comment-editor">
                      <textarea
                        class="textarea"
                        id="issue-comment-input"
                        name="body"
                        rows="5"
                        placeholder="Add your comment here..."
                        aria-label="Add a comment"
                        ${busy ? 'disabled' : ''}
                      >${esc(draftComment)}</textarea>
                    </div>
                  ` : `
                    <div class="issue-comment-preview">
                      ${draftComment.trim()
                        ? renderMarkdown(draftComment)
                        : '<p class="issue-empty-body">Nothing to preview.</p>'}
                    </div>
                  `}

                  <div class="issue-comment-footer">
                    <span class="issue-comment-hint">Markdown supported &middot; Ctrl+Enter to submit</span>
                    <div class="issue-comment-actions">
                      <button
                        type="button"
                        class="btn ${isClosed ? '' : 'btn-danger'}"
                        id="issue-toggle-state-btn"
                        data-action="toggle-state"
                        ${busy ? 'disabled' : ''}
                      >
                        ${isClosed
                          ? `<span class="issue-state-reopen-icon">${icon('issue', 16)}</span><span>Reopen issue</span>`
                          : `<span class="issue-state-close-icon">${icon('x', 16)}</span><span>Close issue</span>`}
                      </button>
                      <button
                        type="submit"
                        class="btn btn-primary"
                        id="issue-comment-submit-btn"
                        ${busy ? 'disabled' : ''}
                      >${icon('comment', 16)}<span>Comment</span></button>
                    </div>
                  </div>
                </form>
              </div>
            </div>

            <aside class="gh-two-col-aside" aria-label="Issue metadata">
              <div class="gh-card" style="padding:16px;display:flex;flex-direction:column;gap:16px;">
                <section class="issue-sidebar-section">
                  <h3 class="issue-sidebar-heading">Labels</h3>
                  ${labels.length > 0
                    ? `<div class="issue-labels-wrap">${labels.map(renderLabelPill).join('')}</div>`
                    : '<span class="text-small text-muted">None yet</span>'}
                </section>

                <section class="issue-sidebar-section">
                  <h3 class="issue-sidebar-heading">Participants (${participants.length})</h3>
                  <div class="issue-participants-wrap">
                    ${participants.map((user) => `
                      <a href="#/${encodeURIComponent(user)}" class="issue-participant-chip">
                        <span class="avatar avatar-sm">${esc(user.slice(0, 1).toUpperCase())}</span>
                        <span>${esc(user)}</span>
                      </a>
                    `).join('')}
                  </div>
                </section>

                <section class="issue-sidebar-section">
                  <h3 class="issue-sidebar-heading">Details</h3>
                  <div class="text-small text-muted" style="display:flex;flex-direction:column;gap:4px;">
                    <span>Issue #${esc(String(issue.number))}</span>
                    <span>Updated ${esc(timeAgo(issue.updatedAt || issue.createdAt))}</span>
                  </div>
                </section>
              </div>
            </aside>
          </div>
        </div>
      </div>
    `;

    renderRepoHeader(el.querySelector('#issue-repo-header'), repoData, 'issues');
    bindHandlers();
  }

  async function submitComment() {
    if (busy) return;
    const text = draftComment.trim();
    if (!text) {
      toast('Comment body cannot be empty', 'warning');
      el.querySelector('#issue-comment-input')?.focus();
      return;
    }

    busy = true;
    render();
    try {
      const created = await api(`${issuePath}/comments`, {
        method: 'POST',
        body: { body: text, author: meLogin }
      });
      if (!Array.isArray(issue.comments)) issue.comments = [];
      issue.comments.push(created);
      issue.updatedAt = created?.createdAt || new Date().toISOString();
      draftComment = '';
      activeEditorTab = 'write';
      toast('Comment added', 'success');
    } catch (err) {
      toast(err?.message || 'Failed to add comment', 'error');
    } finally {
      busy = false;
      render();
    }
  }

  async function toggleIssueState() {
    if (busy) return;
    const isClosed = String(issue.state || 'open').toLowerCase() === 'closed';
    const nextState = isClosed ? 'open' : 'closed';

    busy = true;
    render();
    try {
      const updated = await api(issuePath, {
        method: 'PATCH',
        body: { state: nextState }
      });
      issue = updated;
      toast(
        nextState === 'closed' ? `Closed issue #${issue.number}` : `Reopened issue #${issue.number}`,
        'success'
      );
    } catch (err) {
      toast(err?.message || `Failed to ${nextState === 'closed' ? 'close' : 'reopen'} issue`, 'error');
    } finally {
      busy = false;
      render();
    }
  }

  function bindHandlers() {
    el.querySelector('#issue-title-edit-btn')?.addEventListener('click', () => {
      editingTitle = true;
      render();
      el.querySelector('#issue-title-edit-input')?.focus();
    });

    el.querySelector('#issue-title-cancel-btn')?.addEventListener('click', () => {
      editingTitle = false;
      render();
    });

    el.querySelector('#issue-title-edit-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (busy) return;
      const nextTitle = el.querySelector('#issue-title-edit-input')?.value?.trim() || '';
      if (!nextTitle) {
        toast('Issue title cannot be empty', 'warning');
        return;
      }
      if (nextTitle === issue.title) {
        editingTitle = false;
        render();
        return;
      }
      busy = true;
      render();
      try {
        issue = await api(issuePath, {
          method: 'PATCH',
          body: { title: nextTitle }
        });
        editingTitle = false;
        toast('Issue title updated', 'success');
      } catch (err) {
        toast(err?.message || 'Failed to update issue title', 'error');
      } finally {
        busy = false;
        render();
      }
    });

    el.querySelectorAll('[data-editor-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-editor-tab');
        if (nextTab && nextTab !== activeEditorTab) {
          activeEditorTab = nextTab;
          render();
          if (activeEditorTab === 'write') {
            el.querySelector('#issue-comment-input')?.focus();
          }
        }
      });
    });

    const textarea = el.querySelector('#issue-comment-input');
    if (textarea) {
      textarea.addEventListener('input', (e) => {
        draftComment = e.target.value;
      });
      textarea.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault();
          submitComment();
        }
      });
    }

    el.querySelector('#issue-add-comment-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      submitComment();
    });

    el.querySelector('#issue-toggle-state-btn')?.addEventListener('click', () => {
      toggleIssueState();
    });
  }

  render();
}
