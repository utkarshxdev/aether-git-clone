import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast, emptyState } from '../ui/toast.js';
import { renderMarkdown } from '../ui/markdown.js';

const STYLE_ID = 'gh-releases-styles';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .gh-releases-wrap {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }
    .gh-releases-toolbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding-bottom: 16px;
      border-bottom: 1px solid #30363d;
    }
    .gh-releases-heading {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .gh-releases-heading h1 {
      font-size: 20px;
      font-weight: 600;
      line-height: 28px;
      color: #e6edf3;
    }
    .gh-releases-controls {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }
    .gh-releases-search {
      position: relative;
      width: 240px;
      max-width: 100%;
    }
    .gh-releases-search svg {
      position: absolute;
      left: 10px;
      top: 50%;
      transform: translateY(-50%);
      color: #8b949e;
      pointer-events: none;
    }
    .gh-releases-search .input {
      padding-left: 32px;
    }
    .gh-release-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    .gh-release-form-row {
      display: grid;
      grid-template-columns: minmax(180px, 240px) minmax(0, 1fr);
      gap: 12px;
    }
    .gh-release-field {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .gh-release-label {
      font-size: 13px;
      font-weight: 600;
      color: #e6edf3;
    }
    .gh-release-hint {
      font-size: 12px;
      color: #8b949e;
    }
    .gh-release-editor {
      border: 1px solid #30363d;
      border-radius: 6px;
      background-color: #0d1117;
      overflow: hidden;
    }
    .gh-release-editor-tabs {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 6px 12px 0;
      background-color: #161b22;
      border-bottom: 1px solid #30363d;
    }
    .gh-release-editor-body {
      padding: 12px;
    }
    .gh-release-editor-body .textarea {
      min-height: 150px;
      font-family: var(--font-mono);
      font-size: 13px;
    }
    .gh-release-preview {
      min-height: 150px;
      padding: 8px 4px;
    }
    .gh-release-check {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
      color: #e6edf3;
      cursor: pointer;
      user-select: none;
    }
    .gh-release-check input[type="checkbox"] {
      width: 15px;
      height: 15px;
      accent-color: #238636;
      cursor: pointer;
    }
    .gh-release-form-error {
      padding: 10px 12px;
      border-radius: 6px;
      border: 1px solid rgba(248, 81, 73, 0.45);
      background-color: rgba(248, 81, 73, 0.12);
      color: #f85149;
      font-size: 13px;
    }
    .gh-release-form-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      padding-top: 12px;
      border-top: 1px solid #30363d;
    }
    .gh-release-list {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }
    .gh-release-item {
      display: grid;
      grid-template-columns: 184px minmax(0, 1fr);
      gap: 20px;
      align-items: start;
    }
    .gh-release-aside {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding-top: 8px;
      font-size: 12px;
      color: #8b949e;
    }
    .gh-release-aside-row {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .gh-release-tag-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: var(--font-mono);
      font-size: 12px;
      color: #e6edf3;
      word-break: break-all;
    }
    .gh-release-tag-chip svg {
      color: #8b949e;
    }
    .gh-release-card-title-wrap {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      min-width: 0;
    }
    .gh-release-card-title {
      font-size: 20px;
      font-weight: 600;
      line-height: 1.3;
      color: #e6edf3;
      word-break: break-word;
    }
    .badge-prerelease {
      color: #d29922;
      background-color: rgba(187, 128, 9, 0.15);
      border-color: rgba(210, 153, 34, 0.45);
    }
    .gh-release-card-actions {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }
    .gh-release-card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      padding: 10px 16px;
      background-color: #161b22;
      border-top: 1px solid #30363d;
      font-size: 12px;
      color: #8b949e;
    }
    @media (max-width: 768px) {
      .gh-release-form-row,
      .gh-release-item {
        grid-template-columns: minmax(0, 1fr);
        gap: 12px;
      }
      .gh-release-aside {
        flex-direction: row;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px;
        padding-top: 0;
      }
      .gh-releases-search {
        width: 100%;
      }
    }
  `;
  document.head.appendChild(style);
}

function formatFullDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function initials(name) {
  const clean = String(name || 'U').trim();
  return clean ? clean[0].toUpperCase() : 'U';
}

function renderCreateForm(state) {
  if (!state.showCreateForm) return '';

  const previewHtml = state.draft.body.trim()
    ? renderMarkdown(state.draft.body)
    : '<p class="text-muted">Nothing to preview.</p>';

  return `
    <section class="gh-card" aria-label="Create a new release">
      <div class="gh-card-header">
        <span>Create a new release</span>
        <button type="button" class="btn btn-sm" data-action="close-create">Cancel</button>
      </div>
      <div class="gh-card-body">
        <form id="release-create-form" class="gh-release-form" novalidate>
          ${state.formError ? `<div class="gh-release-form-error" role="alert">${esc(state.formError)}</div>` : ''}

          <div class="gh-release-form-row">
            <div class="gh-release-field">
              <label class="gh-release-label" for="release-tag-input">Tag version <span style="color:#f85149">*</span></label>
              <input
                id="release-tag-input"
                name="tag"
                type="text"
                class="input mono"
                placeholder="v1.0.0"
                value="${esc(state.draft.tag)}"
                required
                autocomplete="off"
                ${state.submitting ? 'disabled' : ''}
              />
              <span class="gh-release-hint">Use semantic versioning (e.g. v1.0.0).</span>
            </div>

            <div class="gh-release-field">
              <label class="gh-release-label" for="release-name-input">Release title</label>
              <input
                id="release-name-input"
                name="name"
                type="text"
                class="input"
                placeholder="Release title (defaults to tag)"
                value="${esc(state.draft.name)}"
                autocomplete="off"
                ${state.submitting ? 'disabled' : ''}
              />
              <span class="gh-release-hint">Optional summary headline for this release.</span>
            </div>
          </div>

          <div class="gh-release-field">
            <span class="gh-release-label">Release notes</span>
            <div class="gh-release-editor">
              <div class="gh-release-editor-tabs">
                <div class="tab-bar" role="tablist" aria-label="Release notes mode" style="border-bottom:none;">
                  <button
                    type="button"
                    role="tab"
                    class="${state.previewMode ? '' : 'active'}"
                    aria-selected="${!state.previewMode}"
                    data-action="mode-write"
                  >Write</button>
                  <button
                    type="button"
                    role="tab"
                    class="${state.previewMode ? 'active' : ''}"
                    aria-selected="${state.previewMode}"
                    data-action="mode-preview"
                  >Preview</button>
                </div>
                <span class="text-small text-muted" style="padding-bottom:6px;">Markdown supported</span>
              </div>
              <div class="gh-release-editor-body">
                ${state.previewMode
                  ? `<div class="gh-release-preview">${previewHtml}</div>`
                  : `<textarea
                      id="release-body-input"
                      name="body"
                      class="textarea"
                      placeholder="Describe what's new, changed, or fixed in this release..."
                      ${state.submitting ? 'disabled' : ''}
                    >${esc(state.draft.body)}</textarea>`
                }
              </div>
            </div>
          </div>

          <div class="gh-release-form-footer">
            <label class="gh-release-check">
              <input
                id="release-prerelease-input"
                name="prerelease"
                type="checkbox"
                ${state.draft.prerelease ? 'checked' : ''}
                ${state.submitting ? 'disabled' : ''}
              />
              <span>This is a pre-release</span>
            </label>

            <div class="flex gap-2 items-center">
              <button type="button" class="btn" data-action="close-create" ${state.submitting ? 'disabled' : ''}>Cancel</button>
              <button type="submit" class="btn btn-primary" ${state.submitting ? 'disabled' : ''}>
                ${icon('tag', 16)}
                <span>${state.submitting ? 'Publishing...' : 'Publish release'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </section>
  `;
}

function renderReleaseCard(rel, latestId, state) {
  const isLatest = latestId && rel.id ? rel.id === latestId : rel.tag === latestId;
  const author = rel.author || 'unknown';
  const title = rel.name || rel.tag || 'Untitled release';
  const fullDate = formatFullDate(rel.date);
  const relNotes = rel.body && String(rel.body).trim()
    ? renderMarkdown(rel.body)
    : '<p class="text-muted">No release notes provided.</p>';
  const isConfirming = state.confirmDeleteTag === rel.tag;
  const isDeleting = state.deletingTag === rel.tag;

  return `
    <article class="gh-release-item" data-tag="${esc(rel.tag)}">
      <aside class="gh-release-aside">
        <div class="gh-release-aside-row" title="${esc(rel.date || '')}">
          <span>${esc(fullDate || timeAgo(rel.date))}</span>
        </div>
        <div class="gh-release-aside-row">
          <span class="avatar avatar-sm" aria-hidden="true">${esc(initials(author))}</span>
          <a href="#/${esc(encodeURIComponent(author))}">${esc(author)}</a>
          <span>released ${esc(timeAgo(rel.date))}</span>
        </div>
        <div class="gh-release-tag-chip">
          ${icon('tag', 14)}
          <span>${esc(rel.tag)}</span>
        </div>
      </aside>

      <div class="gh-card">
        <div class="gh-card-header">
          <div class="gh-release-card-title-wrap">
            <h2 class="gh-release-card-title">${esc(title)}</h2>
            ${isLatest ? '<span class="badge badge-open">Latest</span>' : ''}
            ${rel.prerelease ? '<span class="badge badge-prerelease">Pre-release</span>' : ''}
          </div>

          <div class="gh-release-card-actions">
            ${isConfirming ? `
              <button
                type="button"
                class="btn btn-sm btn-danger"
                data-action="confirm-delete"
                data-tag="${esc(rel.tag)}"
                ${isDeleting ? 'disabled' : ''}
              >${isDeleting ? 'Deleting...' : 'Confirm delete'}</button>
              <button
                type="button"
                class="btn btn-sm"
                data-action="cancel-delete"
                ${isDeleting ? 'disabled' : ''}
              >Cancel</button>
            ` : `
              <button
                type="button"
                class="btn btn-sm btn-danger"
                data-action="ask-delete"
                data-tag="${esc(rel.tag)}"
                title="Delete release ${esc(rel.tag)}"
              >
                ${icon('trash', 14)}
                <span>Delete</span>
              </button>
            `}
          </div>
        </div>

        <div class="gh-card-body">
          ${relNotes}
        </div>

        <div class="gh-release-card-footer">
          <span class="mono">Tag: ${esc(rel.tag)}</span>
          <span>Published ${esc(timeAgo(rel.date))}${fullDate ? ` (${esc(fullDate)})` : ''}</span>
        </div>
      </div>
    </article>
  `;
}

export async function renderReleases(el, owner, repo) {
  if (!el) return;
  ensureStyles();

  const repoBase = `/api/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  el.innerHTML = `
    <div class="gh-repo-shell">
      <div id="repo-header-mount"></div>
      <div class="gh-container">
        <div class="gh-card">
          <div class="gh-card-body text-muted">Loading releases...</div>
        </div>
      </div>
    </div>
  `;

  let repoData;
  let releases;
  try {
    const [fetchedRepo, fetchedReleases] = await Promise.all([
      api(repoBase),
      api(`${repoBase}/releases`)
    ]);
    repoData = fetchedRepo;
    releases = Array.isArray(fetchedReleases) ? fetchedReleases : [];
  } catch (err) {
    toast(err.message || 'Failed to load releases', 'error');
    el.innerHTML = `
      <div class="gh-repo-shell">
        <div class="gh-container">
          <div class="gh-card">
            <div class="gh-card-header">
              <span>Unable to load releases</span>
            </div>
            <div class="gh-card-body">
              <p class="text-muted mb-3">${esc(err.message || 'Repository or releases could not be fetched.')}</p>
              <div class="flex gap-2">
                <button type="button" class="btn btn-primary" id="releases-retry-btn">Retry</button>
                <a class="btn" href="#/${esc(encodeURIComponent(owner))}/${esc(encodeURIComponent(repo))}">Back to code</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
    const retryBtn = el.querySelector('#releases-retry-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => renderReleases(el, owner, repo));
    }
    return;
  }

  const state = {
    releases,
    filter: '',
    showCreateForm: false,
    previewMode: false,
    submitting: false,
    formError: '',
    confirmDeleteTag: null,
    deletingTag: null,
    draft: {
      tag: '',
      name: '',
      body: '',
      prerelease: false
    }
  };

  el.innerHTML = `
    <div class="gh-repo-shell">
      <div id="repo-header-mount"></div>
      <div class="gh-container">
        <div id="releases-content" class="gh-releases-wrap"></div>
      </div>
    </div>
  `;

  renderRepoHeader(el.querySelector('#repo-header-mount'), repoData, 'releases');
  const contentEl = el.querySelector('#releases-content');

  function syncDraftFromDom() {
    const tagEl = contentEl.querySelector('#release-tag-input');
    const nameEl = contentEl.querySelector('#release-name-input');
    const bodyEl = contentEl.querySelector('#release-body-input');
    const preEl = contentEl.querySelector('#release-prerelease-input');
    if (tagEl) state.draft.tag = tagEl.value;
    if (nameEl) state.draft.name = nameEl.value;
    if (bodyEl) state.draft.body = bodyEl.value;
    if (preEl) state.draft.prerelease = preEl.checked;
  }

  function renderBody() {
    const query = state.filter.trim().toLowerCase();
    const visible = query
      ? state.releases.filter((r) =>
          String(r.tag || '').toLowerCase().includes(query) ||
          String(r.name || '').toLowerCase().includes(query) ||
          String(r.body || '').toLowerCase().includes(query) ||
          String(r.author || '').toLowerCase().includes(query)
        )
      : state.releases;

    const latestRelease = state.releases.find((r) => !r.prerelease);
    const latestId = latestRelease ? (latestRelease.id || latestRelease.tag) : null;

    let listHtml;
    if (state.releases.length === 0) {
      const cta = state.showCreateForm
        ? ''
        : `<button type="button" class="btn btn-primary" data-action="open-create">${icon('plus', 16)}<span>Create a new release</span></button>`;
      listHtml = emptyState(
        'There aren’t any releases here',
        'Releases are powered by tags and let you package software versions with release notes.',
        cta
      );
    } else if (visible.length === 0) {
      listHtml = emptyState(
        'No matching releases',
        `No releases matched "${state.filter.trim()}".`,
        '<button type="button" class="btn" data-action="clear-filter">Clear filter</button>'
      );
    } else {
      listHtml = `<div class="gh-release-list">${visible.map((r) => renderReleaseCard(r, latestId, state)).join('')}</div>`;
    }

    contentEl.innerHTML = `
      <div class="gh-releases-toolbar">
        <div class="gh-releases-heading">
          ${icon('tag', 20)}
          <h1>Releases</h1>
          <span class="badge badge-muted">${state.releases.length}</span>
        </div>

        <div class="gh-releases-controls">
          <div class="gh-releases-search">
            ${icon('search', 14)}
            <input
              id="releases-filter-input"
              type="search"
              class="input"
              placeholder="Find a release..."
              value="${esc(state.filter)}"
              aria-label="Find a release"
            />
          </div>
          <button
            type="button"
            class="btn btn-primary"
            data-action="toggle-create"
          >
            ${icon('plus', 16)}
            <span>${state.showCreateForm ? 'Close form' : 'Draft a new release'}</span>
          </button>
        </div>
      </div>

      ${renderCreateForm(state)}
      ${listHtml}
    `;

    bindEvents();
  }

  function bindEvents() {
    const filterInput = contentEl.querySelector('#releases-filter-input');
    if (filterInput) {
      filterInput.addEventListener('input', (e) => {
        const pos = e.target.selectionStart;
        state.filter = e.target.value;
        renderBody();
        const nextInput = contentEl.querySelector('#releases-filter-input');
        if (nextInput) {
          nextInput.focus();
          if (typeof pos === 'number') nextInput.setSelectionRange(pos, pos);
        }
      });
    }

    contentEl.querySelectorAll('[data-action="open-create"], [data-action="toggle-create"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.showCreateForm && btn.dataset.action === 'toggle-create') {
          syncDraftFromDom();
          state.showCreateForm = false;
        } else {
          state.showCreateForm = true;
          state.formError = '';
        }
        renderBody();
        if (state.showCreateForm) {
          contentEl.querySelector('#release-tag-input')?.focus();
        }
      });
    });

    contentEl.querySelectorAll('[data-action="close-create"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        syncDraftFromDom();
        state.showCreateForm = false;
        state.formError = '';
        renderBody();
      });
    });

    const clearFilterBtn = contentEl.querySelector('[data-action="clear-filter"]');
    if (clearFilterBtn) {
      clearFilterBtn.addEventListener('click', () => {
        state.filter = '';
        renderBody();
      });
    }

    const writeBtn = contentEl.querySelector('[data-action="mode-write"]');
    const previewBtn = contentEl.querySelector('[data-action="mode-preview"]');
    if (writeBtn) {
      writeBtn.addEventListener('click', () => {
        if (!state.previewMode) return;
        syncDraftFromDom();
        state.previewMode = false;
        renderBody();
        contentEl.querySelector('#release-body-input')?.focus();
      });
    }
    if (previewBtn) {
      previewBtn.addEventListener('click', () => {
        if (state.previewMode) return;
        syncDraftFromDom();
        state.previewMode = true;
        renderBody();
      });
    }

    const form = contentEl.querySelector('#release-create-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (state.submitting) return;
        syncDraftFromDom();

        const tag = state.draft.tag.trim();
        const name = state.draft.name.trim() || tag;
        const body = state.draft.body;
        const prerelease = Boolean(state.draft.prerelease);

        if (!tag) {
          state.formError = 'Release tag is required.';
          renderBody();
          contentEl.querySelector('#release-tag-input')?.focus();
          toast('Release tag is required', 'error');
          return;
        }

        state.submitting = true;
        state.formError = '';
        renderBody();

        try {
          const created = await api(`${repoBase}/releases`, {
            method: 'POST',
            body: { tag, name, body, prerelease }
          });
          state.releases = [created, ...state.releases.filter((r) => r.tag !== created.tag)];
          state.draft = { tag: '', name: '', body: '', prerelease: false };
          state.showCreateForm = false;
          state.previewMode = false;
          state.submitting = false;
          toast(`Published release ${created.tag}`, 'success');
          renderBody();
        } catch (err) {
          state.submitting = false;
          state.formError = err.message || 'Failed to publish release.';
          toast(state.formError, 'error');
          renderBody();
          contentEl.querySelector('#release-tag-input')?.focus();
        }
      });
    }

    contentEl.querySelectorAll('[data-action="ask-delete"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.confirmDeleteTag = btn.dataset.tag || null;
        renderBody();
      });
    });

    contentEl.querySelectorAll('[data-action="cancel-delete"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.confirmDeleteTag = null;
        renderBody();
      });
    });

    contentEl.querySelectorAll('[data-action="confirm-delete"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const tag = btn.dataset.tag;
        if (!tag || state.deletingTag) return;
        state.deletingTag = tag;
        renderBody();

        try {
          await api(`${repoBase}/releases/${encodeURIComponent(tag)}`, {
            method: 'DELETE'
          });
          state.releases = state.releases.filter((r) => r.tag !== tag);
          state.confirmDeleteTag = null;
          state.deletingTag = null;
          toast(`Deleted release ${tag}`, 'success');
          renderBody();
        } catch (err) {
          state.deletingTag = null;
          toast(err.message || 'Failed to delete release', 'error');
          renderBody();
        }
      });
    });
  }

  renderBody();
}
