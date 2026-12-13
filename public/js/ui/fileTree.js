import { esc, timeAgo } from '../core/api.js';

const STYLE_ID = 'gh-file-tree-styles';

const SVG = {
  branch: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M9.5 3.25a2.25 2.25 0 1 1 3 2.122V6A2.5 2.5 0 0 1 10 8.5H6a1 1 0 0 0-1 1v1.128a2.251 2.251 0 1 1-1.5 0V5.372a2.25 2.25 0 1 1 1.5 0v1.836A2.493 2.493 0 0 1 6 7h4a1 1 0 0 0 1-1v-.628A2.25 2.25 0 0 1 9.5 3.25Zm-6 0a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Zm8.25-.75a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5ZM4.25 12a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Z"/></svg>',
  caret: '<svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="m4.427 7.427 3.396 3.396a.25.25 0 0 0 .354 0l3.396-3.396A.25.25 0 0 0 11.396 7H4.604a.25.25 0 0 0-.177.427Z"/></svg>',
  search: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M10.68 11.74a6 6 0 0 1-7.922-8.982 6 6 0 0 1 8.982 7.922l3.04 3.04a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215ZM11.5 7a4.499 4.499 0 1 0-8.997 0A4.499 4.499 0 0 0 11.5 7Z"/></svg>',
  code: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="m11.28 3.22 4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.749.749 0 0 1-1.275-.326.749.749 0 0 1 .215-.734L13.94 8l-3.72-3.72a.749.749 0 0 1 .326-1.275.749.749 0 0 1 .734.215Zm-6.56 0a.751.751 0 0 1 1.042.018.751.751 0 0 1 .018 1.042L2.06 8l3.72 3.72a.749.749 0 0 1-.326 1.275.749.749 0 0 1-.734-.215L.47 8.53a.75.75 0 0 1 0-1.06Z"/></svg>',
  folder: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M1.75 1A1.75 1.75 0 0 0 0 2.75v10.5C0 14.216.784 15 1.75 15h12.5A1.75 1.75 0 0 0 16 13.25v-8.5A1.75 1.75 0 0 0 14.25 3H7.5a.25.25 0 0 1-.2-.1l-.9-1.2C6.07 1.26 5.55 1 5 1H1.75Z"/></svg>',
  file: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688l-.011-.013-2.914-2.914-.013-.011Z"/></svg>',
  history: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="m.427 1.927 1.215 1.215a8.002 8.002 0 1 1-1.6 5.685.75.75 0 1 1 1.493-.154 6.5 6.5 0 1 0 1.18-4.458l1.358 1.358A.25.25 0 0 1 3.896 6H.25A.25.25 0 0 1 0 5.75V2.104a.25.25 0 0 1 .427-.177ZM7.75 4a.75.75 0 0 1 .75.75v2.992l2.028.812a.75.75 0 0 1-.557 1.392l-2.5-1A.751.751 0 0 1 7 8.25v-3.5A.75.75 0 0 1 7.75 4Z"/></svg>',
  copy: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z"/><path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z"/></svg>',
  download: '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Z"/><path d="M7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06l1.97 1.969Z"/></svg>'
};

function ensureStyles() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    .ft-wrapper { display: flex; flex-direction: column; gap: 12px; color: var(--fg-default, #e6edf3); }
    .ft-toolbar { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
    .ft-toolbar-left { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
    .ft-toolbar-right { display: flex; align-items: center; gap: 8px; flex: 1 1 auto; justify-content: flex-end; min-width: 220px; }
    .ft-dropdown { position: relative; display: inline-block; }
    .ft-btn {
      display: inline-flex; align-items: center; gap: 6px; padding: 5px 12px;
      font-size: 14px; font-weight: 500; line-height: 20px; border-radius: 6px;
      border: 1px solid var(--border-default, #30363d); background: var(--bg-subtle, #161b22);
      color: var(--fg-default, #e6edf3); cursor: pointer; white-space: nowrap;
    }
    .ft-btn:hover { background: #21262d; border-color: #8b949e; }
    .ft-btn-primary {
      background: var(--success-emphasis, #238636); border-color: rgba(240, 246, 252, 0.1);
      color: #ffffff;
    }
    .ft-btn-primary:hover { background: var(--success-emphasis-hover, #2ea043); border-color: rgba(240, 246, 252, 0.1); }
    .ft-count-pill {
      display: inline-flex; align-items: center; padding: 0 6px; font-size: 12px;
      border-radius: 999px; background: rgba(110, 118, 129, 0.25); color: var(--fg-muted, #8b949e);
    }
    .ft-search-box {
      position: relative; display: flex; align-items: center; flex: 0 1 280px; width: 100%; max-width: 320px;
    }
    .ft-search-icon {
      position: absolute; left: 10px; color: var(--fg-muted, #8b949e); pointer-events: none; display: inline-flex;
    }
    .ft-search-input {
      width: 100%; padding: 5px 28px 5px 32px; font-size: 14px; line-height: 20px;
      border-radius: 6px; border: 1px solid var(--border-default, #30363d);
      background: var(--bg-canvas, #0d1117); color: var(--fg-default, #e6edf3);
    }
    .ft-search-input::placeholder { color: var(--fg-muted, #8b949e); }
    .ft-search-input:focus { outline: none; border-color: var(--accent-fg, #58a6ff); box-shadow: 0 0 0 3px rgba(88, 166, 255, 0.2); }
    .ft-kbd-hint {
      position: absolute; right: 8px; padding: 0 5px; font-size: 11px; line-height: 16px;
      border: 1px solid var(--border-default, #30363d); border-radius: 4px;
      color: var(--fg-muted, #8b949e); background: var(--bg-subtle, #161b22); pointer-events: none;
    }
    .ft-menu {
      position: absolute; top: calc(100% + 6px); left: 0; z-index: 40; min-width: 260px;
      background: var(--bg-subtle, #161b22); border: 1px solid var(--border-default, #30363d);
      border-radius: 8px; box-shadow: var(--shadow-floating, 0 8px 24px rgba(1, 4, 9, 0.85));
      display: none; overflow: hidden;
    }
    .ft-menu-right { left: auto; right: 0; min-width: 330px; }
    .ft-dropdown.is-open .ft-menu { display: block; }
    .ft-menu-header {
      padding: 8px 12px; font-size: 12px; font-weight: 600; color: var(--fg-default, #e6edf3);
      border-bottom: 1px solid var(--border-default, #30363d); display: flex; justify-content: space-between; align-items: center;
    }
    .ft-menu-list { max-height: 240px; overflow-y: auto; }
    .ft-menu-item {
      width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 8px;
      padding: 8px 12px; border: 0; border-bottom: 1px solid var(--border-muted, #21262d);
      background: transparent; color: var(--fg-default, #e6edf3); text-align: left; font-size: 13px; cursor: pointer;
    }
    .ft-menu-item:last-child { border-bottom: 0; }
    .ft-menu-item:hover { background: var(--bg-hover, rgba(177, 186, 196, 0.12)); }
    .ft-menu-item-left { display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
    .ft-menu-check { width: 16px; color: var(--fg-default, #e6edf3); display: inline-flex; }
    .ft-default-badge {
      font-size: 11px; padding: 1px 6px; border-radius: 999px;
      border: 1px solid var(--border-default, #30363d); color: var(--fg-muted, #8b949e);
    }
    .ft-menu-footer {
      display: block; padding: 8px 12px; font-size: 12px; text-align: center;
      border-top: 1px solid var(--border-default, #30363d); color: var(--accent-fg, #58a6ff);
    }
    .ft-clone-tabs {
      display: flex; border-bottom: 1px solid var(--border-default, #30363d); padding: 0 12px; gap: 12px;
    }
    .ft-clone-tab {
      background: none; border: 0; border-bottom: 2px solid transparent; padding: 8px 2px;
      font-size: 12px; font-weight: 600; color: var(--fg-muted, #8b949e); cursor: pointer;
    }
    .ft-clone-tab.is-active { color: var(--fg-default, #e6edf3); border-bottom-color: #f78166; }
    .ft-clone-body { padding: 12px; display: flex; flex-direction: column; gap: 8px; }
    .ft-clone-input-row { display: flex; align-items: stretch; }
    .ft-clone-url {
      flex: 1; min-width: 0; padding: 5px 8px; font-size: 12px; font-family: var(--font-mono, monospace);
      background: var(--bg-canvas, #0d1117); color: var(--fg-default, #e6edf3);
      border: 1px solid var(--border-default, #30363d); border-radius: 6px 0 0 6px;
    }
    .ft-clone-copy {
      padding: 5px 10px; border: 1px solid var(--border-default, #30363d); border-left: 0;
      border-radius: 0 6px 6px 0; background: var(--bg-subtle, #161b22); color: var(--fg-muted, #8b949e);
      display: inline-flex; align-items: center; gap: 4px; font-size: 12px;
    }
    .ft-clone-copy:hover { color: var(--fg-default, #e6edf3); background: #21262d; }
    .ft-clone-action {
      display: flex; align-items: center; gap: 8px; width: 100%; padding: 8px 12px;
      border: 0; border-top: 1px solid var(--border-default, #30363d); background: transparent;
      color: var(--fg-default, #e6edf3); font-size: 13px; text-align: left;
    }
    .ft-clone-action:hover { background: var(--bg-hover, rgba(177, 186, 196, 0.12)); }
    .ft-breadcrumbs {
      display: none; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 14px; color: var(--fg-muted, #8b949e);
    }
    .ft-breadcrumbs.is-visible { display: flex; }
    .ft-crumb-btn {
      background: none; border: 0; padding: 0; color: var(--accent-fg, #58a6ff); font-weight: 600; cursor: pointer;
    }
    .ft-crumb-btn:hover { text-decoration: underline; }
    .ft-box {
      border: 1px solid var(--border-default, #30363d); border-radius: 6px;
      background: var(--bg-canvas, #0d1117); overflow: hidden;
    }
    .ft-commit-bar {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      padding: 10px 16px; background: var(--bg-subtle, #161b22);
      border-bottom: 1px solid var(--border-default, #30363d); font-size: 13px;
    }
    .ft-commit-left { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1 1 260px; }
    .ft-avatar {
      width: 20px; height: 20px; border-radius: 50%; flex-shrink: 0;
      background: #1f6feb; color: #ffffff; font-size: 11px; font-weight: 600;
      display: inline-flex; align-items: center; justify-content: center; text-transform: uppercase;
    }
    .ft-commit-author { font-weight: 600; color: var(--fg-default, #e6edf3); white-space: nowrap; }
    .ft-commit-msg {
      color: var(--fg-muted, #8b949e); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .ft-commit-right {
      display: flex; align-items: center; gap: 12px; color: var(--fg-muted, #8b949e); white-space: nowrap; font-size: 12px;
    }
    .ft-sha {
      font-family: var(--font-mono, monospace); color: var(--fg-muted, #8b949e);
      padding: 1px 6px; border-radius: 4px; background: rgba(110, 118, 129, 0.14);
    }
    .ft-commits-link {
      display: inline-flex; align-items: center; gap: 5px; color: var(--fg-default, #e6edf3); font-weight: 500;
    }
    .ft-commits-link:hover { color: var(--accent-fg, #58a6ff); text-decoration: none; }
    .ft-table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    .ft-table th {
      text-align: left; padding: 8px 16px; font-size: 12px; font-weight: 600;
      color: var(--fg-muted, #8b949e); background: var(--bg-subtle, #161b22);
      border-bottom: 1px solid var(--border-default, #30363d);
    }
    .ft-table td {
      padding: 8px 16px; border-top: 1px solid var(--border-muted, #21262d);
      font-size: 14px; vertical-align: middle;
    }
    .ft-table tbody tr:first-child td { border-top: 0; }
    .ft-table tbody tr:hover td { background: var(--bg-subtle, #161b22); }
    .ft-col-name { width: 42%; }
    .ft-col-msg { width: 40%; }
    .ft-col-time { width: 18%; text-align: right; color: var(--fg-muted, #8b949e); font-size: 12px; white-space: nowrap; }
    .ft-name-cell { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .ft-icon-dir { color: var(--accent-fg, #58a6ff); flex-shrink: 0; display: inline-flex; }
    .ft-icon-file { color: var(--fg-muted, #8b949e); flex-shrink: 0; display: inline-flex; }
    .ft-file-link, .ft-dir-link {
      color: var(--fg-default, #e6edf3); background: none; border: 0; padding: 0;
      text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px;
    }
    .ft-file-link:hover, .ft-dir-link:hover { color: var(--accent-fg, #58a6ff); text-decoration: underline; }
    .ft-row-msg {
      color: var(--fg-muted, #8b949e); font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .ft-empty { padding: 28px 16px; text-align: center; color: var(--fg-muted, #8b949e); font-size: 14px; }
    .ft-status-note { font-size: 12px; color: var(--fg-muted, #8b949e); }
    .ft-status-danger { color: var(--danger-fg, #f85149); }
    @media (max-width: 640px) {
      .ft-col-msg, .ft-th-msg { display: none; }
      .ft-col-name { width: 70%; }
      .ft-col-time { width: 30%; }
    }
  `;
  document.head.appendChild(style);
}

function encodeRepoPath(path) {
  return String(path || '')
    .split('/')
    .filter(Boolean)
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

function normalizeFiles(repo) {
  const raw = repo?.files ?? repo?.tree ?? [];
  const items = [];

  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (typeof entry === 'string') {
        const clean = entry.replace(/^\/+|\/+$/g, '');
        if (clean) items.push({ path: clean, type: 'file', message: '', updatedAt: '' });
      } else if (entry && typeof entry === 'object') {
        const clean = String(entry.path || entry.name || '').replace(/^\/+|\/+$/g, '');
        if (!clean) continue;
        const isDir = entry.type === 'dir' || entry.type === 'tree' || entry.type === 'folder' || entry.isDir === true;
        items.push({
          path: clean,
          type: isDir ? 'dir' : 'file',
          message: entry.message || entry.commitMessage || '',
          updatedAt: entry.updatedAt || entry.date || entry.timestamp || ''
        });
      }
    }
  } else if (raw && typeof raw === 'object') {
    for (const [key, val] of Object.entries(raw)) {
      const clean = String(key || '').replace(/^\/+|\/+$/g, '');
      if (!clean) continue;
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        const isDir = val.type === 'dir' || val.type === 'tree' || val.type === 'folder' || val.isDir === true;
        items.push({
          path: clean,
          type: isDir ? 'dir' : 'file',
          message: val.message || val.commitMessage || '',
          updatedAt: val.updatedAt || val.date || val.timestamp || ''
        });
      } else {
        items.push({ path: clean, type: 'file', message: '', updatedAt: '' });
      }
    }
  }

  return items;
}

function buildSortedEntries(items, prefix = '') {
  const dirs = new Map();
  const files = new Map();
  const cleanPrefix = prefix.replace(/^\/+|\/+$/g, '');

  for (const item of items) {
    const cleanPath = item.path.replace(/^\/+|\/+$/g, '');
    if (!cleanPath) continue;

    let rel = cleanPath;
    if (cleanPrefix) {
      if (!cleanPath.startsWith(cleanPrefix + '/')) continue;
      rel = cleanPath.slice(cleanPrefix.length + 1);
    }
    if (!rel) continue;

    const slashIndex = rel.indexOf('/');
    if (slashIndex !== -1) {
      const dirName = rel.slice(0, slashIndex);
      const dirPath = cleanPrefix ? `${cleanPrefix}/${dirName}` : dirName;
      if (!dirs.has(dirName)) {
        dirs.set(dirName, {
          name: dirName,
          path: dirPath,
          type: 'dir',
          message: item.message || '',
          updatedAt: item.updatedAt || ''
        });
      }
    } else if (item.type === 'dir') {
      if (!dirs.has(rel)) {
        dirs.set(rel, {
          name: rel,
          path: cleanPath,
          type: 'dir',
          message: item.message || '',
          updatedAt: item.updatedAt || ''
        });
      }
    } else if (!files.has(rel)) {
      files.set(rel, {
        name: rel,
        path: cleanPath,
        type: 'file',
        message: item.message || '',
        updatedAt: item.updatedAt || ''
      });
    }
  }

  const byName = (a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  const sortedDirs = Array.from(dirs.values()).sort(byName);
  const sortedFiles = Array.from(files.values()).sort(byName);
  return [...sortedDirs, ...sortedFiles];
}

function renderTableRows(entries, state, currentDir = '', isSearch = false) {
  const { owner, name, commitMessage, commitDate } = state;
  const encOwner = encodeURIComponent(owner);
  const encName = encodeURIComponent(name);
  const rows = [];

  if (currentDir && !isSearch) {
    const parent = currentDir.includes('/') ? currentDir.slice(0, currentDir.lastIndexOf('/')) : '';
    rows.push(`
      <tr>
        <td class="ft-col-name" colspan="3">
          <button type="button" class="ft-dir-link mono" data-ft-dir="${esc(parent)}">..</button>
        </td>
      </tr>
    `);
  }

  if (entries.length === 0) {
    rows.push(`
      <tr>
        <td colspan="3" class="ft-empty">${isSearch ? 'No matching files found.' : 'This repository has no files yet.'}</td>
      </tr>
    `);
    return rows.join('');
  }

  for (const entry of entries) {
    const rowMsg = entry.message || commitMessage || '';
    const rowTime = timeAgo(entry.updatedAt || commitDate);
    if (entry.type === 'dir') {
      rows.push(`
        <tr>
          <td class="ft-col-name">
            <div class="ft-name-cell">
              <span class="ft-icon-dir">${SVG.folder}</span>
              <button type="button" class="ft-dir-link" data-ft-dir="${esc(entry.path)}">${esc(entry.name)}</button>
            </div>
          </td>
          <td class="ft-col-msg"><div class="ft-row-msg">${esc(rowMsg)}</div></td>
          <td class="ft-col-time">${esc(rowTime)}</td>
        </tr>
      `);
    } else {
      const displayName = isSearch ? entry.path : entry.name;
      const href = `#/${encOwner}/${encName}/blob/${encodeRepoPath(entry.path)}`;
      rows.push(`
        <tr>
          <td class="ft-col-name">
            <div class="ft-name-cell">
              <span class="ft-icon-file">${SVG.file}</span>
              <a class="ft-file-link" href="${esc(href)}">${esc(displayName)}</a>
            </div>
          </td>
          <td class="ft-col-msg"><div class="ft-row-msg">${esc(rowMsg)}</div></td>
          <td class="ft-col-time">${esc(rowTime)}</td>
        </tr>
      `);
    }
  }

  return rows.join('');
}

function readWidgetState(wrapper) {
  const script = wrapper?.querySelector('.ft-state');
  if (!script) return null;
  try {
    return JSON.parse(script.textContent || '{}');
  } catch {
    return null;
  }
}

function updateBreadcrumbs(wrapper, state, dirPath) {
  const bar = wrapper.querySelector('[data-ft-breadcrumbs]');
  if (!bar) return;
  if (!dirPath) {
    bar.classList.remove('is-visible');
    bar.innerHTML = '';
    return;
  }
  const parts = dirPath.split('/').filter(Boolean);
  let acc = '';
  const crumbs = [
    `<button type="button" class="ft-crumb-btn" data-ft-dir="">${esc(state.name)}</button>`
  ];
  for (let i = 0; i < parts.length; i += 1) {
    acc = acc ? `${acc}/${parts[i]}` : parts[i];
    if (i === parts.length - 1) {
      crumbs.push(`<span>/</span><strong style="color:var(--fg-default,#e6edf3)">${esc(parts[i])}</strong>`);
    } else {
      crumbs.push(`<span>/</span><button type="button" class="ft-crumb-btn" data-ft-dir="${esc(acc)}">${esc(parts[i])}</button>`);
    }
  }
  bar.innerHTML = crumbs.join('');
  bar.classList.add('is-visible');
}

function bindGlobalHandlers() {
  if (typeof document === 'undefined' || typeof window === 'undefined' || window.__ghFileTreeBound) return;
  window.__ghFileTreeBound = true;

  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-ft-toggle]');
    if (toggle) {
      const dropdown = toggle.closest('.ft-dropdown');
      const wasOpen = dropdown?.classList.contains('is-open');
      document.querySelectorAll('.ft-dropdown.is-open').forEach((el) => el.classList.remove('is-open'));
      if (dropdown && !wasOpen) dropdown.classList.add('is-open');
      return;
    }

    const branchBtn = e.target.closest('[data-ft-branch]');
    if (branchBtn) {
      const branch = branchBtn.getAttribute('data-ft-branch') || 'main';
      const wrapper = branchBtn.closest('.ft-wrapper');
      const label = wrapper?.querySelector('[data-ft-current-branch]');
      if (label) label.textContent = branch;
      wrapper?.querySelectorAll('[data-ft-branch]').forEach((item) => {
        const check = item.querySelector('.ft-menu-check');
        if (check) check.innerHTML = item === branchBtn ? SVG.check : '';
      });
      branchBtn.closest('.ft-dropdown')?.classList.remove('is-open');
      wrapper?.dispatchEvent(new CustomEvent('branch-change', { bubbles: true, detail: { branch } }));
      return;
    }

    const cloneTab = e.target.closest('[data-ft-clone-tab]');
    if (cloneTab) {
      const url = cloneTab.getAttribute('data-ft-clone-url') || '';
      const menu = cloneTab.closest('.ft-menu');
      menu?.querySelectorAll('[data-ft-clone-tab]').forEach((t) => t.classList.remove('is-active'));
      cloneTab.classList.add('is-active');
      const input = menu?.querySelector('[data-ft-clone-input]');
      if (input) input.value = url;
      return;
    }

    const copyBtn = e.target.closest('[data-ft-copy-clone]');
    if (copyBtn) {
      const menu = copyBtn.closest('.ft-menu');
      const input = menu?.querySelector('[data-ft-clone-input]');
      const text = input?.value || '';
      if (text && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      const orig = copyBtn.innerHTML;
      copyBtn.innerHTML = `${SVG.check} <span>Copied</span>`;
      setTimeout(() => {
        copyBtn.innerHTML = orig;
      }, 1500);
      return;
    }

    const zipBtn = e.target.closest('[data-ft-download-zip]');
    if (zipBtn) {
      const wrapper = zipBtn.closest('.ft-wrapper');
      const state = readWidgetState(wrapper);
      if (state) {
        const curBranch = wrapper.querySelector('[data-ft-current-branch]')?.textContent?.trim() || state.defaultBranch || 'main';
        const url = `/api/repos/${encodeURIComponent(state.owner)}/${encodeURIComponent(state.name)}/archive/${encodeURIComponent(curBranch)}.zip`;
        const a = document.createElement('a');
        a.href = url;
        a.download = `${state.name}-${curBranch}.zip`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        const note = zipBtn.closest('.ft-menu')?.querySelector('[data-ft-clone-note]');
        if (note) note.textContent = `Downloading ${state.name}-${curBranch}.zip...`;
      }
      return;
    }

    const dirBtn = e.target.closest('[data-ft-dir]');
    if (dirBtn) {
      const dirPath = dirBtn.getAttribute('data-ft-dir') || '';
      const wrapper = dirBtn.closest('.ft-wrapper');
      const state = readWidgetState(wrapper);
      const tbody = wrapper?.querySelector('[data-ft-tbody]');
      if (!wrapper || !state || !tbody) return;
      const searchInput = wrapper.querySelector('[data-ft-search]');
      if (searchInput) searchInput.value = '';
      const entries = buildSortedEntries(state.items || [], dirPath);
      tbody.innerHTML = renderTableRows(entries, state, dirPath, false);
      updateBreadcrumbs(wrapper, state, dirPath);
      return;
    }

    if (!e.target.closest('.ft-dropdown')) {
      document.querySelectorAll('.ft-dropdown.is-open').forEach((el) => el.classList.remove('is-open'));
    }
  });

  document.addEventListener('input', (e) => {
    const input = e.target.closest('[data-ft-search]');
    if (!input) return;
    const wrapper = input.closest('.ft-wrapper');
    const state = readWidgetState(wrapper);
    const tbody = wrapper?.querySelector('[data-ft-tbody]');
    if (!wrapper || !state || !tbody) return;

    const q = input.value.trim().toLowerCase();
    if (!q) {
      const entries = buildSortedEntries(state.items || [], '');
      tbody.innerHTML = renderTableRows(entries, state, '', false);
      updateBreadcrumbs(wrapper, state, '');
      return;
    }

    const matches = (state.items || [])
      .filter((item) => item.type !== 'dir' && item.path.toLowerCase().includes(q))
      .sort((a, b) => a.path.localeCompare(b.path, undefined, { sensitivity: 'base' }));
    tbody.innerHTML = renderTableRows(matches, state, '', true);
    updateBreadcrumbs(wrapper, state, '');
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.ft-dropdown.is-open').forEach((el) => el.classList.remove('is-open'));
      return;
    }
    if (
      e.key === 't' &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')
    ) {
      const input = document.querySelector('[data-ft-search]');
      if (input) {
        e.preventDefault();
        input.focus();
      }
    }
  });
}

export function renderFileTree(repo = {}, latestCommit = null) {
  ensureStyles();
  bindGlobalHandlers();

  const owner = String(repo?.owner || 'owner');
  const name = String(repo?.name || 'repo');
  const defaultBranch = String(repo?.defaultBranch || repo?.default_branch || repo?.branch || 'main');

  const rawBranches = Array.isArray(repo?.branches) && repo.branches.length > 0 ? repo.branches : [defaultBranch];
  const branches = Array.from(
    new Set(rawBranches.map((b) => (typeof b === 'string' ? b : b?.name || defaultBranch)).filter(Boolean))
  );
  if (!branches.includes(defaultBranch)) branches.unshift(defaultBranch);

  const commitAuthor = String(latestCommit?.author || latestCommit?.committer || owner);
  const commitMessage = String(latestCommit?.message || latestCommit?.title || 'Initial commit');
  const commitSha = String(latestCommit?.sha || latestCommit?.hash || latestCommit?.id || 'a1b2c3d').slice(0, 7);
  const commitDate = latestCommit?.date || latestCommit?.createdAt || latestCommit?.timestamp || repo?.updatedAt || new Date().toISOString();
  const commitCount = repo?.commitsCount ?? repo?.commitCount ?? (Array.isArray(repo?.commits) ? repo.commits.length : null);

  const items = normalizeFiles(repo);
  const rootEntries = buildSortedEntries(items, '');

  const widgetState = {
    owner,
    name,
    defaultBranch,
    commitMessage,
    commitDate,
    items
  };

  const origin = typeof window !== 'undefined' && window.location ? window.location.origin : 'https://aether-git-clone.vercel.app';
  const host = typeof window !== 'undefined' && window.location ? window.location.hostname : 'aether-git-clone.vercel.app';
  const httpsUrl = `${origin}/${owner}/${name}.git`;
  const sshUrl = `git@${host}:${owner}/${name}.git`;
  const cliCmd = `git clone ${origin}/${owner}/${name}.git`;
  const encOwner = encodeURIComponent(owner);
  const encName = encodeURIComponent(name);

  const branchItemsHtml = branches
    .map((branch) => {
      const isActive = branch === defaultBranch;
      return `
        <button type="button" class="ft-menu-item" data-ft-branch="${esc(branch)}">
          <span class="ft-menu-item-left">
            <span class="ft-menu-check">${isActive ? SVG.check : ''}</span>
            <span>${esc(branch)}</span>
          </span>
          ${isActive ? '<span class="ft-default-badge">default</span>' : ''}
        </button>
      `;
    })
    .join('');

  const commitsLabel = commitCount !== null && commitCount !== undefined
    ? `${commitCount} ${Number(commitCount) === 1 ? 'commit' : 'commits'}`
    : 'History';

  const serializedState = JSON.stringify(widgetState).replace(/</g, '\\u003c');

  return `
    <section class="ft-wrapper" aria-label="Repository files">
      <div class="ft-toolbar">
        <div class="ft-toolbar-left">
          <div class="ft-dropdown">
            <button type="button" class="ft-btn" data-ft-toggle="branch" aria-haspopup="true">
              ${SVG.branch}
              <span data-ft-current-branch>${esc(defaultBranch)}</span>
              ${SVG.caret}
            </button>
            <div class="ft-menu" role="menu">
              <div class="ft-menu-header">
                <span>Switch branches</span>
                <span class="ft-count-pill">${branches.length}</span>
              </div>
              <div class="ft-menu-list">${branchItemsHtml}</div>
              <a class="ft-menu-footer" href="#/${esc(encOwner)}/${esc(encName)}/branches">View all branches</a>
            </div>
          </div>
          <span class="text-muted text-small">${branches.length} ${branches.length === 1 ? 'branch' : 'branches'}</span>
        </div>

        <div class="ft-toolbar-right">
          <div class="ft-search-box">
            <span class="ft-search-icon">${SVG.search}</span>
            <input
              type="search"
              class="ft-search-input"
              data-ft-search
              placeholder="Go to file"
              aria-label="Go to file"
            />
            <span class="ft-kbd-hint">t</span>
          </div>

          <a class="ft-btn" href="#/${esc(encOwner)}/${esc(encName)}/compare" title="Compare branches">${SVG.branch}<span>Compare</span></a>
          <a class="ft-btn" href="#/${esc(encOwner)}/${esc(encName)}/blob/__new__" title="Create new file">+ Add file</a>
          <div class="ft-dropdown">
            <button type="button" class="ft-btn ft-btn-primary" data-ft-toggle="code" aria-haspopup="true">
              ${SVG.code}
              <span>Code</span>
              ${SVG.caret}
            </button>
            <div class="ft-menu ft-menu-right" role="menu">
              <div class="ft-menu-header">
                <span>Clone</span>
              </div>
              <div class="ft-clone-tabs">
                <button type="button" class="ft-clone-tab is-active" data-ft-clone-tab data-ft-clone-url="${esc(httpsUrl)}">HTTPS</button>
                <button type="button" class="ft-clone-tab" data-ft-clone-tab data-ft-clone-url="${esc(sshUrl)}">SSH</button>
                <button type="button" class="ft-clone-tab" data-ft-clone-tab data-ft-clone-url="${esc(cliCmd)}">GitHub CLI</button>
              </div>
              <div class="ft-clone-body">
                <div class="ft-clone-input-row">
                  <input type="text" class="ft-clone-url" data-ft-clone-input value="${esc(httpsUrl)}" readonly aria-label="Clone URL" />
                  <button type="button" class="ft-clone-copy" data-ft-copy-clone title="Copy URL">
                    ${SVG.copy}
                  </button>
                </div>
                <span class="ft-status-note" data-ft-clone-note>Use real terminal <code>git clone</code> / <code>git push</code> over HTTPS.</span>
              </div>
              <button type="button" class="ft-clone-action" data-ft-download-zip>
                ${SVG.download}
                <span>Download ZIP</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <nav class="ft-breadcrumbs" data-ft-breadcrumbs aria-label="Directory path"></nav>

      <div class="ft-box">
        <div class="ft-commit-bar">
          <div class="ft-commit-left">
            <span class="ft-avatar" aria-hidden="true">${esc(commitAuthor.slice(0, 1))}</span>
            <span class="ft-commit-author">${esc(commitAuthor)}</span>
            <span class="ft-commit-msg">${esc(commitMessage)}</span>
          </div>
          <div class="ft-commit-right">
            <a class="ft-sha" href="#/${esc(encOwner)}/${esc(encName)}/commit/${esc(encodeURIComponent(commitSha))}">${esc(commitSha)}</a>
            <span>${esc(timeAgo(commitDate))}</span>
            <a class="ft-commits-link" href="#/${esc(encOwner)}/${esc(encName)}/commits">
              ${SVG.history}
              <span>${esc(commitsLabel)}</span>
            </a>
          </div>
        </div>

        <table class="ft-table">
          <thead>
            <tr>
              <th class="ft-col-name">Name</th>
              <th class="ft-col-msg ft-th-msg">Last commit message</th>
              <th class="ft-col-time">Last commit date</th>
            </tr>
          </thead>
          <tbody data-ft-tbody>
            ${renderTableRows(rootEntries, widgetState, '', false)}
          </tbody>
        </table>
      </div>

      <script type="application/json" class="ft-state">${serializedState}</script>
    </section>
  `;
}
