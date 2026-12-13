import { esc } from '../core/api.js';

const HUNK_RE = /^@@\s*-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s*@@(.*)$/;

const STATUS_META = {
  added: { label: 'Added', cls: 'diff-badge-added' },
  modified: { label: 'Modified', cls: 'diff-badge-modified' },
  deleted: { label: 'Deleted', cls: 'diff-badge-deleted' },
  removed: { label: 'Deleted', cls: 'diff-badge-deleted' },
  renamed: { label: 'Renamed', cls: 'diff-badge-renamed' }
};

const DEFAULT_STYLES = `
.diff-viewer { display: flex; flex-direction: column; gap: 16px; color: var(--fg-default, #e6edf3); }
.diff-summary-bar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; padding: 10px 14px; background: var(--bg-subtle, #161b22); border: 1px solid var(--border-default, #30363d); border-radius: 6px; font-size: 13px; color: var(--fg-muted, #8b949e); }
.diff-summary-stats { display: flex; align-items: center; gap: 10px; font-family: var(--font-mono, ui-monospace, monospace); font-size: 12px; }
.diff-file { border: 1px solid var(--border-default, #30363d); border-radius: 6px; overflow: hidden; background: var(--bg-canvas, #0d1117); }
.diff-file-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 12px; background: var(--bg-subtle, #161b22); border-bottom: 1px solid var(--border-default, #30363d); font-size: 12px; }
.diff-file-info { display: flex; align-items: center; gap: 8px; min-width: 0; }
.diff-file-icon { color: var(--fg-muted, #8b949e); flex-shrink: 0; }
.diff-file-path { font-family: var(--font-mono, ui-monospace, monospace); color: var(--fg-default, #e6edf3); font-weight: 600; overflow-wrap: anywhere; }
.diff-badge { display: inline-block; padding: 1px 7px; border-radius: 999px; font-size: 11px; font-weight: 500; border: 1px solid transparent; flex-shrink: 0; }
.diff-badge-added { color: #3fb950; background: rgba(35, 134, 54, 0.2); border-color: rgba(63, 185, 80, 0.4); }
.diff-badge-modified { color: #d29922; background: rgba(187, 128, 9, 0.15); border-color: rgba(210, 153, 34, 0.4); }
.diff-badge-deleted { color: #f85149; background: rgba(248, 81, 73, 0.15); border-color: rgba(248, 81, 73, 0.4); }
.diff-badge-renamed { color: #58a6ff; background: rgba(88, 166, 255, 0.15); border-color: rgba(88, 166, 255, 0.4); }
.diff-file-stats { display: flex; align-items: center; gap: 8px; flex-shrink: 0; font-family: var(--font-mono, ui-monospace, monospace); font-size: 12px; }
.diff-stat-add { color: #3fb950; font-weight: 600; }
.diff-stat-del { color: #f85149; font-weight: 600; }
.diff-stat-blocks { display: inline-flex; gap: 2px; align-items: center; }
.diff-stat-block { width: 8px; height: 8px; border-radius: 1px; background: var(--border-default, #30363d); }
.diff-stat-block.is-add { background: #238636; }
.diff-stat-block.is-del { background: #f85149; }
.diff-file-body { overflow-x: auto; background: var(--bg-canvas, #0d1117); }
.diff-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-family: var(--font-mono, ui-monospace, monospace); font-size: 12px; line-height: 20px; }
.diff-num { width: 46px; min-width: 46px; padding: 0 8px; text-align: right; color: var(--fg-muted, #8b949e); user-select: none; vertical-align: top; }
.diff-sign { width: 20px; min-width: 20px; padding: 0 4px; text-align: center; user-select: none; vertical-align: top; }
.diff-code { padding: 0 12px 0 4px; white-space: pre-wrap; word-break: break-word; color: var(--fg-default, #e6edf3); vertical-align: top; }
.diff-hunk { background: rgba(56, 139, 253, 0.12); color: var(--fg-muted, #8b949e); }
.diff-hunk .diff-num { background: rgba(56, 139, 253, 0.08); color: #58a6ff; }
.diff-hunk .diff-code { color: var(--fg-muted, #8b949e); }
.diff-add { background: rgba(46, 160, 67, 0.15); }
.diff-add .diff-num { background: rgba(46, 160, 67, 0.22); color: #3fb950; }
.diff-add .diff-sign { color: #3fb950; }
.diff-del { background: rgba(248, 81, 73, 0.15); }
.diff-del .diff-num { background: rgba(248, 81, 73, 0.22); color: #f85149; }
.diff-del .diff-sign { color: #f85149; }
.diff-ctx { background: var(--bg-canvas, #0d1117); }
.diff-ctx .diff-sign { color: var(--fg-muted, #8b949e); }
.diff-empty-note { padding: 16px; color: var(--fg-muted, #8b949e); font-size: 13px; text-align: center; }
.diff-empty-state { padding: 24px 16px; border: 1px solid var(--border-default, #30363d); border-radius: 6px; background: var(--bg-subtle, #161b22); color: var(--fg-muted, #8b949e); text-align: center; font-size: 13px; }
`;

function ensureStyles() {
  if (typeof document === 'undefined' || !document.head) return;
  if (document.getElementById('diff-viewer-styles')) return;
  const style = document.createElement('style');
  style.id = 'diff-viewer-styles';
  style.textContent = DEFAULT_STYLES;
  document.head.prepend(style);
}

function fileIconSvg() {
  return `<svg class="diff-file-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 1.75C2 .784 2.784 0 3.75 0h6.586c.464 0 .909.184 1.237.513l2.914 2.914c.329.328.513.773.513 1.237v9.586A1.75 1.75 0 0 1 13.25 16h-9.5A1.75 1.75 0 0 1 2 14.25Zm1.75-.25a.25.25 0 0 0-.25.25v12.5c0 .138.112.25.25.25h9.5a.25.25 0 0 0 .25-.25V6h-2.75A1.75 1.75 0 0 1 9 4.25V1.5Zm6.75.062V4.25c0 .138.112.25.25.25h2.688l-.011-.013-2.914-2.914-.013-.011Z"/></svg>`;
}

function parseRawDiffString(raw) {
  const lines = String(raw).replace(/\r\n/g, '\n').split('\n');
  const files = [];
  let current = null;

  for (const line of lines) {
    const gitMatch = line.match(/^diff --git a\/(.+?) b\/(.+)$/);
    if (gitMatch) {
      if (current) files.push(current);
      current = {
        oldPath: gitMatch[1],
        path: gitMatch[2],
        status: gitMatch[1] !== gitMatch[2] ? 'renamed' : 'modified',
        patchLines: []
      };
      continue;
    }

    if (!current) {
      if (line.startsWith('--- ') || line.startsWith('+++ ') || HUNK_RE.test(line)) {
        current = { path: 'patch', status: 'modified', patchLines: [] };
      } else {
        continue;
      }
    }

    if (line.startsWith('new file mode')) {
      current.status = 'added';
    } else if (line.startsWith('deleted file mode')) {
      current.status = 'deleted';
    } else if (line.startsWith('rename from ')) {
      current.oldPath = line.slice(12).trim();
      current.status = 'renamed';
    } else if (line.startsWith('rename to ')) {
      current.path = line.slice(10).trim();
      current.status = 'renamed';
    } else if (line.startsWith('--- ')) {
      const p = line.slice(4).trim();
      if (p !== '/dev/null' && !current.oldPath) {
        current.oldPath = p.replace(/^a\//, '');
      }
    } else if (line.startsWith('+++ ')) {
      const p = line.slice(4).trim();
      if (p !== '/dev/null') {
        current.path = p.replace(/^b\//, '');
      }
    } else if (line.startsWith('Binary files ')) {
      current.binary = true;
    } else if (
      HUNK_RE.test(line) ||
      current.patchLines.length > 0 ||
      line.startsWith('+') ||
      line.startsWith('-')
    ) {
      current.patchLines.push(line);
    }
  }

  if (current) files.push(current);
  return files.map((f) => ({ ...f, patch: f.patchLines.join('\n') }));
}

function buildPatchFromContents(oldText = '', newText = '') {
  const a = String(oldText).replace(/\r\n/g, '\n').split('\n');
  const b = String(newText).replace(/\r\n/g, '\n').split('\n');
  if (a.length === 1 && a[0] === '' && oldText === '') a.length = 0;
  if (b.length === 1 && b[0] === '' && newText === '') b.length = 0;

  let ops = [];
  if (a.length * b.length <= 250000) {
    const m = a.length;
    const n = b.length;
    const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        ops.push({ type: 'ctx', text: a[i], oldNum: i + 1, newNum: j + 1 });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ type: 'del', text: a[i], oldNum: i + 1, newNum: '' });
        i++;
      } else {
        ops.push({ type: 'add', text: b[j], oldNum: '', newNum: j + 1 });
        j++;
      }
    }
    while (i < m) {
      ops.push({ type: 'del', text: a[i], oldNum: i + 1, newNum: '' });
      i++;
    }
    while (j < n) {
      ops.push({ type: 'add', text: b[j], oldNum: '', newNum: j + 1 });
      j++;
    }
  } else {
    let start = 0;
    while (start < a.length && start < b.length && a[start] === b[start]) {
      ops.push({ type: 'ctx', text: a[start], oldNum: start + 1, newNum: start + 1 });
      start++;
    }
    let endA = a.length - 1;
    let endB = b.length - 1;
    const tail = [];
    while (endA >= start && endB >= start && a[endA] === b[endB]) {
      tail.unshift({ type: 'ctx', text: a[endA], oldNum: endA + 1, newNum: endB + 1 });
      endA--;
      endB--;
    }
    for (let i = start; i <= endA; i++) ops.push({ type: 'del', text: a[i], oldNum: i + 1, newNum: '' });
    for (let j = start; j <= endB; j++) ops.push({ type: 'add', text: b[j], oldNum: '', newNum: j + 1 });
    ops = ops.concat(tail);
  }

  const CTX = 3;
  const changedIndices = [];
  ops.forEach((op, idx) => {
    if (op.type !== 'ctx') changedIndices.push(idx);
  });
  if (changedIndices.length === 0) return [];

  const groups = [];
  let gStart = Math.max(0, changedIndices[0] - CTX);
  let gEnd = Math.min(ops.length - 1, changedIndices[0] + CTX);
  for (let k = 1; k < changedIndices.length; k++) {
    const s = Math.max(0, changedIndices[k] - CTX);
    const e = Math.min(ops.length - 1, changedIndices[k] + CTX);
    if (s <= gEnd + 1) {
      gEnd = e;
    } else {
      groups.push([gStart, gEnd]);
      gStart = s;
      gEnd = e;
    }
  }
  groups.push([gStart, gEnd]);

  const rows = [];
  for (const [s, e] of groups) {
    const slice = ops.slice(s, e + 1);
    const firstOld = slice.find((r) => r.oldNum !== '')?.oldNum ?? 1;
    const firstNew = slice.find((r) => r.newNum !== '')?.newNum ?? 1;
    const oldCount = slice.filter((r) => r.type !== 'add').length;
    const newCount = slice.filter((r) => r.type !== 'del').length;
    rows.push({
      type: 'hunk',
      text: `@@ -${firstOld},${oldCount} +${firstNew},${newCount} @@`
    });
    rows.push(...slice);
  }
  return rows;
}

function parsePatchLines(patchText) {
  const rawLines = String(patchText).replace(/\r\n/g, '\n').split('\n');
  while (rawLines.length && rawLines[rawLines.length - 1] === '') {
    rawLines.pop();
  }

  const rows = [];
  let oldLine = 1;
  let newLine = 1;
  let inHunk = false;

  for (const line of rawLines) {
    const hunkMatch = line.match(HUNK_RE);
    if (hunkMatch) {
      oldLine = Number.parseInt(hunkMatch[1], 10);
      newLine = Number.parseInt(hunkMatch[3], 10);
      inHunk = true;
      rows.push({ type: 'hunk', text: line });
      continue;
    }

    if (!inHunk) {
      if (
        line.startsWith('diff --git ') ||
        line.startsWith('index ') ||
        line.startsWith('--- ') ||
        line.startsWith('+++ ') ||
        line.startsWith('new file ') ||
        line.startsWith('deleted file ') ||
        line.startsWith('similarity ') ||
        line.startsWith('rename ')
      ) {
        continue;
      }
      inHunk = true;
    }

    if (line.startsWith('+')) {
      rows.push({ type: 'add', text: line.slice(1), oldNum: '', newNum: newLine++ });
    } else if (line.startsWith('-')) {
      rows.push({ type: 'del', text: line.slice(1), oldNum: oldLine++, newNum: '' });
    } else if (line.startsWith('\\')) {
      rows.push({ type: 'ctx', text: line, oldNum: '', newNum: '', noSign: true });
    } else {
      const content = line.startsWith(' ') ? line.slice(1) : line;
      rows.push({ type: 'ctx', text: content, oldNum: oldLine++, newNum: newLine++ });
    }
  }

  return rows;
}

function normalizeStructuredHunks(hunks) {
  const rows = [];
  for (const hunk of hunks) {
    let oldLine = Number.isFinite(hunk.oldStart) ? hunk.oldStart : 1;
    let newLine = Number.isFinite(hunk.newStart) ? hunk.newStart : 1;
    const headerText =
      hunk.header ||
      `@@ -${oldLine},${hunk.oldLines ?? 0} +${newLine},${hunk.newLines ?? 0} @@`;
    const m = headerText.match(HUNK_RE);
    if (m) {
      oldLine = Number.parseInt(m[1], 10);
      newLine = Number.parseInt(m[3], 10);
    }
    rows.push({ type: 'hunk', text: headerText });

    for (const entry of hunk.lines || []) {
      if (typeof entry === 'string') {
        if (entry.startsWith('+')) {
          rows.push({ type: 'add', text: entry.slice(1), oldNum: '', newNum: newLine++ });
        } else if (entry.startsWith('-')) {
          rows.push({ type: 'del', text: entry.slice(1), oldNum: oldLine++, newNum: '' });
        } else if (entry.startsWith('\\')) {
          rows.push({ type: 'ctx', text: entry, oldNum: '', newNum: '', noSign: true });
        } else {
          rows.push({
            type: 'ctx',
            text: entry.startsWith(' ') ? entry.slice(1) : entry,
            oldNum: oldLine++,
            newNum: newLine++
          });
        }
      } else if (entry && typeof entry === 'object') {
        const rawType = entry.type || entry.kind || 'ctx';
        const type =
          rawType === 'add' || rawType === 'added' || rawType === '+'
            ? 'add'
            : rawType === 'del' || rawType === 'delete' || rawType === 'deleted' || rawType === '-'
              ? 'del'
              : rawType === 'hunk'
                ? 'hunk'
                : 'ctx';
        const text = entry.content ?? entry.text ?? entry.line ?? '';
        if (type === 'hunk') {
          rows.push({ type: 'hunk', text });
        } else if (type === 'add') {
          rows.push({
            type: 'add',
            text,
            oldNum: '',
            newNum: entry.newLine ?? entry.newNum ?? newLine++
          });
        } else if (type === 'del') {
          rows.push({
            type: 'del',
            text,
            oldNum: entry.oldLine ?? entry.oldNum ?? oldLine++,
            newNum: ''
          });
        } else {
          rows.push({
            type: 'ctx',
            text,
            oldNum: entry.oldLine ?? entry.oldNum ?? oldLine++,
            newNum: entry.newLine ?? entry.newNum ?? newLine++
          });
        }
      }
    }
  }
  return rows;
}

function extractRows(file) {
  const patch = file.patch ?? file.diff ?? file.unified ?? file.content;
  if (typeof patch === 'string' && patch.trim()) {
    return parsePatchLines(patch);
  }
  if (Array.isArray(file.hunks) && file.hunks.length > 0) {
    return normalizeStructuredHunks(file.hunks);
  }
  if (Array.isArray(file.lines) && file.lines.length > 0) {
    if (typeof file.lines[0] === 'string') {
      return parsePatchLines(file.lines.join('\n'));
    }
    return normalizeStructuredHunks([{ header: '@@ -1 +1 @@', lines: file.lines }]);
  }
  if (file.oldContent !== undefined || file.newContent !== undefined || file.before !== undefined || file.after !== undefined) {
    return buildPatchFromContents(file.oldContent ?? file.before ?? '', file.newContent ?? file.after ?? '');
  }
  return [];
}

function renderDiffStatBlocks(additions, deletions) {
  const total = additions + deletions;
  const blocks = 5;
  if (total === 0) {
    return `<span class="diff-stat-blocks" aria-hidden="true">${'<span class="diff-stat-block"></span>'.repeat(blocks)}</span>`;
  }
  const addBlocks = Math.round((additions / total) * blocks);
  const delBlocks = Math.min(blocks - addBlocks, Math.round((deletions / total) * blocks));
  let html = '<span class="diff-stat-blocks" aria-hidden="true">';
  for (let i = 0; i < blocks; i++) {
    if (i < addBlocks) html += '<span class="diff-stat-block is-add"></span>';
    else if (i < addBlocks + delBlocks) html += '<span class="diff-stat-block is-del"></span>';
    else html += '<span class="diff-stat-block"></span>';
  }
  html += '</span>';
  return html;
}

function renderRow(row) {
  if (row.type === 'hunk') {
    return `<tr class="diff-hunk"><td class="diff-num">...</td><td class="diff-num">...</td><td class="diff-sign"></td><td class="diff-code">${esc(row.text)}</td></tr>`;
  }
  const cls = row.type === 'add' ? 'diff-add' : row.type === 'del' ? 'diff-del' : 'diff-ctx';
  const sign = row.noSign ? '' : row.type === 'add' ? '+' : row.type === 'del' ? '-' : ' ';
  const oldNum = row.oldNum !== '' && row.oldNum != null ? esc(row.oldNum) : '';
  const newNum = row.newNum !== '' && row.newNum != null ? esc(row.newNum) : '';
  return `<tr class="${cls}"><td class="diff-num diff-num-old">${oldNum}</td><td class="diff-num diff-num-new">${newNum}</td><td class="diff-sign">${sign}</td><td class="diff-code">${esc(row.text)}</td></tr>`;
}

function renderSingleFile(file, index, rows) {
  const rawStatus = String(file.status || file.changeType || 'modified').toLowerCase();
  const statusInfo = STATUS_META[rawStatus] || STATUS_META.modified;
  const filePath = file.path || file.filename || file.file || file.name || file.newPath || `file-${index + 1}`;
  const displayPath =
    rawStatus === 'renamed' && file.oldPath && file.oldPath !== filePath
      ? `${esc(file.oldPath)} &rarr; ${esc(filePath)}`
      : esc(filePath);

  const countedAdds = rows.filter((r) => r.type === 'add').length;
  const countedDels = rows.filter((r) => r.type === 'del').length;
  const additions = Number.isFinite(file.additions) ? file.additions : countedAdds;
  const deletions = Number.isFinite(file.deletions) ? file.deletions : countedDels;

  let bodyHtml;
  if (file.binary) {
    bodyHtml = '<div class="diff-empty-note">Binary file not shown.</div>';
  } else if (rows.length === 0) {
    const emptyMsg =
      rawStatus === 'renamed'
        ? 'File renamed without content changes.'
        : rawStatus === 'added'
          ? 'Empty file added.'
          : rawStatus === 'deleted'
            ? 'Empty file deleted.'
            : 'No diff lines available for this file.';
    bodyHtml = `<div class="diff-empty-note">${emptyMsg}</div>`;
  } else {
    bodyHtml = `<table class="diff-table"><tbody>${rows.map(renderRow).join('')}</tbody></table>`;
  }

  return {
    additions,
    deletions,
    html: `<div class="diff-file" id="diff-file-${index}" data-file="${esc(filePath)}">
  <div class="diff-file-header">
    <div class="diff-file-info">
      ${fileIconSvg()}
      <span class="diff-file-path">${displayPath}</span>
      <span class="diff-badge ${statusInfo.cls}">${statusInfo.label}</span>
    </div>
    <div class="diff-file-stats">
      <span class="diff-stat-add">+${additions}</span>
      <span class="diff-stat-del">-${deletions}</span>
      ${renderDiffStatBlocks(additions, deletions)}
    </div>
  </div>
  <div class="diff-file-body">${bodyHtml}</div>
</div>`
  };
}

export function renderDiff(filesChanged = []) {
  ensureStyles();

  const files = typeof filesChanged === 'string'
    ? parseRawDiffString(filesChanged)
    : Array.isArray(filesChanged)
      ? filesChanged.filter(Boolean)
      : [];

  if (files.length === 0) {
    return '<div class="diff-viewer"><div class="diff-empty-state">No changed files to display.</div></div>';
  }

  const fileHtml = [];
  let totalAdd = 0;
  let totalDel = 0;

  files.forEach((file, idx) => {
    const rows = file.binary ? [] : extractRows(file);
    const rendered = renderSingleFile(file, idx, rows);
    totalAdd += rendered.additions;
    totalDel += rendered.deletions;
    fileHtml.push(rendered.html);
  });

  const summary = `<div class="diff-summary-bar">
  <span>Showing <strong>${files.length}</strong> changed ${files.length === 1 ? 'file' : 'files'}</span>
  <span class="diff-summary-stats">
    <span class="diff-stat-add">+${totalAdd}</span>
    <span class="diff-stat-del">-${totalDel}</span>
  </span>
</div>`;

  return `<div class="diff-viewer">${summary}${fileHtml.join('')}</div>`;
}
