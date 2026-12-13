import { api, esc, timeAgo } from '../core/api.js';
import { icon } from '../ui/icons.js';
import { renderRepoHeader } from '../ui/repoHeader.js';
import { toast, emptyState } from '../ui/toast.js';
import { highlightCode } from '../ui/highlight.js';
import { renderMarkdown } from '../ui/markdown.js';

const STYLE_ID = 'gh-repo-blob-styles';

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .blob-page-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
    }
    .blob-breadcrumb-wrap {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      min-width: 0;
    }
    .blob-branch-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      color: #e6edf3;
      font-size: 12px;
      font-weight: 500;
      line-height: 18px;
    }
    .blob-branch-pill svg {
      color: #8b949e;
    }
    .blob-breadcrumb {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      font-size: 16px;
      line-height: 24px;
      color: #8b949e;
      min-width: 0;
    }
    .blob-breadcrumb-link {
      color: #58a6ff;
      font-weight: 600;
      text-decoration: none;
    }
    .blob-breadcrumb-link:hover {
      text-decoration: underline;
    }
    .blob-breadcrumb-sep {
      color: #8b949e;
      user-select: none;
    }
    .blob-breadcrumb-current {
      color: #e6edf3;
      font-weight: 600;
      word-break: break-word;
    }
    .blob-commit-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px 16px;
      padding: 10px 16px;
      margin-bottom: 12px;
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      font-size: 13px;
      color: #8b949e;
    }
    .blob-commit-left {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      flex: 1 1 240px;
    }
    .blob-commit-avatar {
      width: 20px;
      height: 20px;
      border-radius: 50%;
      background-color: #1f6feb;
      color: #ffffff;
      font-size: 11px;
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      text-transform: uppercase;
      flex-shrink: 0;
    }
    .blob-commit-author {
      color: #e6edf3;
      font-weight: 600;
      white-space: nowrap;
    }
    .blob-commit-msg {
      color: #8b949e;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .blob-commit-right {
      display: flex;
      align-items: center;
      gap: 10px;
      font-size: 12px;
      white-space: nowrap;
    }
    .blob-commit-sha {
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
      padding: 2px 6px;
      border-radius: 4px;
      background-color: rgba(110, 118, 129, 0.16);
      color: #e6edf3;
    }
    .blob-header-left {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
      min-width: 0;
    }
    .blob-header-actions {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }
    .blob-meta-divider {
      color: #30363d;
      user-select: none;
    }
    .blob-table tr.is-highlighted-line {
      background-color: rgba(88, 166, 255, 0.14);
    }
    .blob-table tr.is-highlighted-line .line-num {
      color: #e6edf3;
      box-shadow: inset 2px 0 0 #58a6ff;
    }
    .blob-md-preview {
      padding: 24px 32px;
      background-color: #0d1117;
      color: #e6edf3;
      line-height: 1.6;
    }
    .blob-md-preview .md-body h1,
    .blob-md-preview .md-body h2 {
      padding-bottom: 0.3em;
      border-bottom: 1px solid #30363d;
      margin-top: 20px;
      margin-bottom: 12px;
    }
    .blob-md-preview .md-body h1:first-child,
    .blob-md-preview .md-body h2:first-child {
      margin-top: 0;
    }
    .blob-md-preview .md-body p,
    .blob-md-preview .md-body ul,
    .blob-md-preview .md-body blockquote,
    .blob-md-preview .md-body pre {
      margin-bottom: 12px;
    }
    .blob-md-preview .md-body ul {
      list-style: disc;
      padding-left: 24px;
    }
    .blob-md-preview .md-body pre {
      padding: 12px 16px;
      background-color: #161b22;
      border: 1px solid #30363d;
      border-radius: 6px;
      overflow-x: auto;
    }
    .blob-md-preview .md-body code {
      padding: 2px 5px;
      background-color: rgba(110, 118, 129, 0.22);
      border-radius: 4px;
      font-size: 85%;
    }
    .blob-md-preview .md-body pre code {
      padding: 0;
      background: transparent;
      font-size: 12px;
    }
    .blob-md-preview .md-body blockquote {
      padding: 0 16px;
      color: #8b949e;
      border-left: 3px solid #30363d;
    }
    .blob-editor-wrap {
      display: flex;
      flex-direction: column;
      background-color: #0d1117;
    }
    .blob-editor-textarea {
      width: 100%;
      min-height: 420px;
      padding: 16px;
      border: 0;
      border-bottom: 1px solid #30363d;
      background-color: #0d1117;
      color: #e6edf3;
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
      font-size: 13px;
      line-height: 20px;
      tab-size: 2;
      resize: vertical;
      outline: none;
    }
    .blob-editor-textarea:focus {
      box-shadow: inset 0 0 0 1px #58a6ff;
    }
    .blob-commit-panel {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding: 16px;
      background-color: #161b22;
    }
    .blob-commit-panel-title {
      font-size: 14px;
      font-weight: 600;
      color: #e6edf3;
    }
    .blob-commit-actions {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 8px;
      flex-wrap: wrap;
    }
    .blob-error-banner {
      padding: 10px 14px;
      border-radius: 6px;
      background-color: rgba(248, 81, 73, 0.12);
      border: 1px solid rgba(248, 81, 73, 0.45);
      color: #f85149;
      font-size: 13px;
    }
  `;
  document.head.appendChild(style);
}

function decodeSegment(seg) {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

function normalizeFilePath(rawPath) {
  return String(rawPath || '')
    .split('/')
    .filter(Boolean)
    .map(decodeSegment)
    .join('/');
}

function formatBytes(bytes) {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} Bytes`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1).replace(/\.0$/, '')} KB`;
  return `${(n / (1024 * 1024)).toFixed(2).replace(/\.00$/, '')} MB`;
}

function isMarkdownFile(filePath) {
  return /\.(md|markdown|mdx)$/i.test(String(filePath || ''));
}

function splitHighlightedLines(html) {
  if (!html) return [''];
  const rawLines = html.split('\n');
  const openTags = [];
  return rawLines.map((line) => {
    const prefix = openTags.join('');
    const tagRe = /<\/?span(?:\s[^>]*)?>/gi;
    let match;
    while ((match = tagRe.exec(line)) !== null) {
      const tag = match[0];
      if (tag.startsWith('</')) {
        openTags.pop();
      } else {
        openTags.push(tag);
      }
    }
    const suffix = openTags.map(() => '</span>').join('');
    return prefix + line + suffix;
  });
}

function renderHighlightedTable(content, filename, selectedLine = null) {
  const normalized = String(content ?? '').replace(/\r\n?/g, '\n');
  const highlighted = highlightCode(normalized, filename);
  const lines = splitHighlightedLines(highlighted);

  const rowsHtml = lines
    .map((lineHtml, idx) => {
      const num = idx + 1;
      const isActive = selectedLine === num;
      return `<tr class="${isActive ? 'is-highlighted-line' : ''}" data-line-row="${num}">
        <td class="line-num" data-line-num="${num}" role="button" tabindex="0" aria-label="Line ${num}">${num}</td>
        <td class="line-code">${lineHtml || ''}</td>
      </tr>`;
    })
    .join('');

  return `
    <div class="blob-table-wrap">
      <table class="blob-table" aria-label="File source code">
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;
}

async function copyText(text) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(text);
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  if (!ok) {
    throw new Error('Clipboard copy is unavailable in this browser');
  }
}

function buildBreadcrumbHtml(owner, repoName, filePath) {
  const encOwner = encodeURIComponent(owner);
  const encRepo = encodeURIComponent(repoName);
  const repoHref = `#/${encOwner}/${encRepo}`;
  const segments = filePath.split('/').filter(Boolean);

  const parts = [
    `<a class="blob-breadcrumb-link" href="${esc(repoHref)}">${esc(repoName)}</a>`
  ];

  for (let i = 0; i < segments.length; i += 1) {
    parts.push('<span class="blob-breadcrumb-sep">/</span>');
    const seg = segments[i];
    if (i === segments.length - 1) {
      parts.push(`<span class="blob-breadcrumb-current">${esc(seg)}</span>`);
    } else {
      parts.push(`<a class="blob-breadcrumb-link" href="${esc(repoHref)}">${esc(seg)}</a>`);
    }
  }

  return parts.join('');
}

export async function renderRepoBlob(el, owner, repo, filePath) {
  if (!el) return;
  ensureStyles();

  const cleanOwner = decodeSegment(owner);
  const cleanRepo = decodeSegment(repo);
  const cleanPath = normalizeFilePath(filePath);
  const encOwner = encodeURIComponent(cleanOwner);
  const encRepo = encodeURIComponent(cleanRepo);
  const repoApiBase = `/api/repos/${encOwner}/${encRepo}`;

  el.innerHTML = `
    <div class="gh-repo-shell">
      <div data-blob-repo-header></div>
      <div class="gh-container">
        <div class="gh-card" style="padding:24px;color:#8b949e;">
          Loading file...
        </div>
      </div>
    </div>
  `;

  const isNewFileMode = cleanPath === '__new__';
  const [repoResult, blobResult] = await Promise.allSettled([
    api(repoApiBase),
    isNewFileMode
      ? Promise.resolve({ path: 'new-file.js', name: 'new-file.js', content: '', branch: null })
      : (cleanPath
          ? api(`${repoApiBase}/blob?path=${encodeURIComponent(cleanPath)}`)
          : Promise.reject(new Error('No file path specified')))
  ]);

  if (repoResult.status === 'rejected') {
    const container = el.querySelector('.gh-container');
    if (container) {
      container.innerHTML = emptyState(
        'Repository not found',
        repoResult.reason?.message || `Could not load ${cleanOwner}/${cleanRepo}.`,
        `<a class="btn" href="#/">Back to dashboard</a>`
      );
    }
    return;
  }

  const repoData = repoResult.value;
  const headerMount = el.querySelector('[data-blob-repo-header]');
  renderRepoHeader(headerMount, repoData, 'code');

  const container = el.querySelector('.gh-container');
  if (blobResult.status === 'rejected') {
    container.innerHTML = emptyState(
      'File not found',
      blobResult.reason?.message || `Unable to load "${cleanPath || 'file'}".`,
      `<a class="btn" href="#/${esc(encOwner)}/${esc(encRepo)}">Back to repository</a>`
    );
    return;
  }

  let blobData = blobResult.value;
  let currentContent = String(blobData.content ?? '');
  let currentPath = isNewFileMode ? 'new-file.js' : (blobData.path || cleanPath);
  let fileName = isNewFileMode ? 'new-file.js' : (blobData.name || currentPath.split('/').pop() || 'file');
  let currentBranch = blobData.branch || repoData.defaultBranch || 'main';
  let lastCommit = blobData.lastCommit || (Array.isArray(repoData.commits) ? repoData.commits[0] : null);
  let isEditing = isNewFileMode;
  let isPreview = false;
  let isSaving = false;
  let saveError = '';
  let selectedLine = null;
  let copyTimer = null;

  function renderView() {
    const normalizedText = currentContent.replace(/\r\n?/g, '\n');
    const lineCount = currentContent === '' ? 0 : normalizedText.split('\n').length;
    const byteSize = new TextEncoder().encode(currentContent).length;
    const showPreviewToggle = isMarkdownFile(currentPath);

    const commitAuthor = lastCommit?.author || repoData.owner || cleanOwner;
    const commitMsg = lastCommit?.message || 'Initial commit';
    const commitSha = String(lastCommit?.sha || '').slice(0, 7);
    const commitDate = lastCommit?.date || repoData.updatedAt;

    const commitStripHtml = lastCommit
      ? `
        <div class="blob-commit-strip">
          <div class="blob-commit-left">
            <span class="blob-commit-avatar" aria-hidden="true">${esc(String(commitAuthor).slice(0, 1))}</span>
            <span class="blob-commit-author">${esc(commitAuthor)}</span>
            <span class="blob-commit-msg">${esc(commitMsg)}</span>
          </div>
          <div class="blob-commit-right">
            ${commitSha ? `<span class="blob-commit-sha">${esc(commitSha)}</span>` : ''}
            <span>${esc(timeAgo(commitDate))}</span>
          </div>
        </div>
      `
      : '';

    const modeButtonsHtml = showPreviewToggle && !isEditing
      ? `
        <button type="button" class="btn btn-sm ${!isPreview ? 'is-active' : ''}" data-blob-mode="code" aria-pressed="${!isPreview}">
          ${icon('code', 14)}
          <span>Code</span>
        </button>
        <button type="button" class="btn btn-sm ${isPreview ? 'is-active' : ''}" data-blob-mode="preview" aria-pressed="${isPreview}">
          ${icon('book', 14)}
          <span>Preview</span>
        </button>
      `
      : '';

    const headerActionsHtml = isEditing
      ? `
        <button type="button" class="btn btn-sm" data-blob-cancel ${isSaving ? 'disabled' : ''}>
          ${icon('x', 14)}
          <span>Cancel</span>
        </button>
      `
      : `
        ${modeButtonsHtml}
        <a class="btn btn-sm" href="/api/repos/${esc(encOwner)}/${esc(encRepo)}/raw/${encodeURIComponent(currentBranch)}/${encodeURIComponent(currentPath).replace(/%2F/g, '/')}" target="_blank" rel="noopener">
          <span>Raw</span>
        </a>
        <button type="button" class="btn btn-sm" data-blob-copy title="Copy file contents">
          ${icon('copy', 14)}
          <span data-blob-copy-label>Copy</span>
        </button>
        <button type="button" class="btn btn-sm" data-blob-edit title="Edit this file">
          ${icon('edit', 14)}
          <span>Edit</span>
        </button>
        <button type="button" class="btn btn-danger btn-sm" data-blob-delete title="Delete this file">
          ${icon('trash', 14)}
        </button>
      `;

    let bodyHtml = '';
    if (isEditing) {
      bodyHtml = `
        <div class="blob-editor-wrap">
          ${isNewFileMode ? `
            <div style="padding:12px 16px;border-bottom:1px solid #30363d;background:#161b22;display:flex;align-items:center;gap:8px">
              <label class="text-small text-muted" for="blob-new-path">File path:</label>
              <input class="input mono" style="flex:1" id="blob-new-path" value="${esc(currentPath)}" placeholder="src/example.js" required />
            </div>
          ` : ''}
          <textarea
            class="blob-editor-textarea"
            data-blob-textarea
            aria-label="Edit file contents"
            spellcheck="false"
          ></textarea>
          <form class="blob-commit-panel" data-blob-save-form>
            <div class="blob-commit-panel-title">Commit changes</div>
            ${saveError ? `<div class="blob-error-banner" role="alert">${esc(saveError)}</div>` : ''}
            <input
              type="text"
              class="input"
              data-blob-commit-msg
              placeholder="${esc(`Update ${fileName}`)}"
              aria-label="Commit message"
              ${isSaving ? 'disabled' : ''}
            />
            <div class="blob-commit-actions">
              <button type="button" class="btn" data-blob-cancel ${isSaving ? 'disabled' : ''}>
                Cancel
              </button>
              <button type="submit" class="btn btn-primary" data-blob-save ${isSaving ? 'disabled' : ''}>
                ${icon('check', 14)}
                <span>${isSaving ? 'Saving...' : 'Save changes'}</span>
              </button>
            </div>
          </form>
        </div>
      `;
    } else if (isPreview && showPreviewToggle) {
      bodyHtml = `<div class="blob-md-preview">${renderMarkdown(currentContent)}</div>`;
    } else {
      bodyHtml = renderHighlightedTable(currentContent, fileName, selectedLine);
    }

    container.innerHTML = `
      <div class="blob-page-top">
        <div class="blob-breadcrumb-wrap">
          <span class="blob-branch-pill" title="Current branch">
            ${icon('branch', 14)}
            <span>${esc(currentBranch)}</span>
          </span>
          <nav class="blob-breadcrumb" aria-label="File path breadcrumb">
            ${buildBreadcrumbHtml(cleanOwner, repoData.name || cleanRepo, currentPath)}
          </nav>
        </div>
        <a class="btn btn-sm" href="#/${esc(encOwner)}/${esc(encRepo)}">
          ${icon('repo', 14)}
          <span>Back to files</span>
        </a>
      </div>

      ${commitStripHtml}

      <section class="blob-box" aria-label="${esc(fileName)}">
        <div class="blob-header">
          <div class="blob-header-left">
            ${icon('file', 14)}
            <span class="blob-title">${esc(isEditing ? `Editing ${fileName}` : fileName)}</span>
            <span class="blob-meta-divider">|</span>
            <span>${lineCount} ${lineCount === 1 ? 'line' : 'lines'}</span>
            <span class="blob-meta-divider">|</span>
            <span>${esc(formatBytes(byteSize))}</span>
          </div>
          <div class="blob-header-actions">
            ${headerActionsHtml}
          </div>
        </div>
        ${bodyHtml}
      </section>
    `;

    bindEvents();
  }

  function bindEvents() {
    const copyBtn = container.querySelector('[data-blob-copy]');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        try {
          await copyText(currentContent);
          const labelEl = copyBtn.querySelector('[data-blob-copy-label]');
          if (labelEl) labelEl.textContent = 'Copied!';
          if (copyTimer) clearTimeout(copyTimer);
          copyTimer = setTimeout(() => {
            const currentLabel = container.querySelector('[data-blob-copy-label]');
            if (currentLabel) currentLabel.textContent = 'Copy';
          }, 1800);
          toast('Copied file contents to clipboard', 'success');
        } catch (err) {
          toast(err.message || 'Failed to copy file contents', 'error');
        }
      });
    }

    const delBtn = container.querySelector('[data-blob-delete]');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        try {
          await api(`${repoApiBase}/blob?branch=${encodeURIComponent(currentBranch)}&path=${encodeURIComponent(currentPath)}`, {
            method: 'DELETE',
            body: { path: currentPath, branch: currentBranch, message: `Delete ${currentPath}` }
          });
          toast(`Deleted ${currentPath}`, 'info');
          window.location.hash = `#/${encOwner}/${encRepo}`;
        } catch (err) {
          toast(err.message || 'Failed to delete file', 'error');
        }
      });
    }

    const editBtn = container.querySelector('[data-blob-edit]');
    if (editBtn) {
      editBtn.addEventListener('click', () => {
        isEditing = true;
        saveError = '';
        renderView();
        const textarea = container.querySelector('[data-blob-textarea]');
        if (textarea) {
          textarea.focus();
        }
      });
    }

    container.querySelectorAll('[data-blob-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-blob-mode');
        isPreview = mode === 'preview';
        renderView();
      });
    });

    container.querySelectorAll('[data-blob-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (isSaving) return;
        isEditing = false;
        saveError = '';
        renderView();
      });
    });

    container.querySelectorAll('[data-line-num]').forEach((cell) => {
      const handleSelect = () => {
        const lineNum = Number(cell.getAttribute('data-line-num'));
        selectedLine = selectedLine === lineNum ? null : lineNum;
        container.querySelectorAll('[data-line-row]').forEach((row) => {
          const rowNum = Number(row.getAttribute('data-line-row'));
          row.classList.toggle('is-highlighted-line', rowNum === selectedLine);
        });
      };
      cell.addEventListener('click', handleSelect);
      cell.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleSelect();
        }
      });
    });

    const textarea = container.querySelector('[data-blob-textarea]');
    const commitInput = container.querySelector('[data-blob-commit-msg]');
    const saveForm = container.querySelector('[data-blob-save-form]');

    if (textarea) {
      textarea.value = currentContent;
      textarea.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
          e.preventDefault();
          saveForm?.requestSubmit();
        }
      });
    }

    if (commitInput) {
      commitInput.value = `Update ${fileName}`;
    }

    if (saveForm) {
      saveForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (isSaving) return;

        const nextContent = textarea ? textarea.value : currentContent;
        const targetPath = isNewFileMode ? (container.querySelector('#blob-new-path')?.value.trim() || currentPath) : currentPath;
        const message = (commitInput?.value || '').trim() || `${isNewFileMode ? 'Create' : 'Update'} ${targetPath}`;

        isSaving = true;
        saveError = '';
        const saveBtn = container.querySelector('[data-blob-save]');
        if (saveBtn) {
          saveBtn.disabled = true;
          const span = saveBtn.querySelector('span');
          if (span) span.textContent = 'Saving...';
        }

        try {
          const updated = await api(`${repoApiBase}/blob`, {
            method: 'PUT',
            body: {
              path: targetPath,
              content: nextContent,
              message,
              branch: currentBranch
            }
          });

          blobData = { ...blobData, ...updated };
          currentContent = typeof updated.content === 'string' ? updated.content : nextContent;
          currentPath = updated.path || targetPath;
          fileName = updated.name || currentPath.split('/').pop() || fileName;
          currentBranch = updated.branch || currentBranch;
          if (updated.commit) {
            lastCommit = updated.commit;
          }

          isEditing = false;
          isPreview = false;
          toast(`Saved ${fileName}`, 'success');
          if (isNewFileMode) {
            window.location.hash = `#/${encOwner}/${encRepo}/blob/${encodeURIComponent(currentPath).replace(/%2F/g, '/')}`;
            return;
          }
          renderView();
        } catch (err) {
          saveError = err.message || 'Failed to save file changes';
          toast(saveError, 'error');
          isSaving = false;
          renderView();
          const restoredTextarea = container.querySelector('[data-blob-textarea]');
          if (restoredTextarea) {
            restoredTextarea.value = nextContent;
          }
          const restoredMsg = container.querySelector('[data-blob-commit-msg]');
          if (restoredMsg) {
            restoredMsg.value = message;
          }
        } finally {
          isSaving = false;
        }
      });
    }
  }

  renderView();
}
